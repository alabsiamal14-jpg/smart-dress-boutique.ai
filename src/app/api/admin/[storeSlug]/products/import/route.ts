import { randomBytes } from "crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { requireAdmin, requireAdminMutation } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { slugify } from "@/lib/format";
import { jsonDb } from "@/lib/json-db";
import {
  IMPORT_FIELDS,
  formatOptionList,
  formatSpecList,
  normalizeHeader,
  parseBool,
  parseImages,
  parseOptionList,
  parseSegment,
  parseSpecList,
  readImportCsv,
  toNumber,
  type ImportField,
} from "@/lib/product-import";
import { JSON_MODE } from "@/lib/runtime";
import type { Category, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_ROWS = 1000;

const positive = (value: string | undefined, fallback: number): number => {
  const parsed = toNumber(value);
  return parsed !== null && parsed > 0 ? parsed : fallback;
};

const optionalPositive = (value: string | undefined): number | null => {
  const parsed = toNumber(value);
  return parsed !== null && parsed > 0 ? parsed : null;
};

/** GET ?template=1 → sample CSV, ?export=1 → all products as CSV. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  const { storeSlug } = await params;
  const { store } = await requireAdmin(storeSlug);
  const mode = request.nextUrl.searchParams.get("export") === "1" ? "export" : "template";
  const storeCategories = JSON_MODE
    ? ((await jsonDb.categories(store.id)) as unknown as Category[])
    : await db.select().from(categories).where(eq(categories.storeId, store.id));
  const categoryName = new Map(storeCategories.map((category) => [category.id, category.name]));

  const csvFile = (rows: (string | number | null)[][]) =>
    new NextResponse(toCsv(rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${store.slug}-products-${mode}.csv"`,
      },
    });

  if (mode === "template") {
    const example: Record<ImportField, string> = {
      name: "منتج جديد",
      nameEn: "New Product",
      shortDescription: "وصف مختصر للمنتج",
      shortDescriptionEn: "Short product description",
      description: "وصف تفصيلي للمنتج",
      descriptionEn: "Full product description",
      category: storeCategories[0]?.name ?? "عام",
      brand: "العلامة التجارية",
      segment: "mid",
      price: "890",
      compareAtPrice: "1190",
      wholesalePrice: "690",
      wholesaleMinQty: "5",
      bulkPrice: "590",
      bulkMinQty: "50",
      moq: "1",
      stock: "20",
      sku: "",
      slug: "",
      images: "https://example.com/product-1.jpg;https://example.com/product-2.jpg",
      options: "المقاس:S|M|L;اللون:أسود|أبيض",
      specs: "الخامة:قطن|الضمان:سنة",
      badge: "",
      isFeatured: "0",
      isDeal: "0",
      isActive: "1",
    };
    return csvFile([IMPORT_FIELDS, IMPORT_FIELDS.map((field) => example[field])]);
  }

  const rows = JSON_MODE
    ? ((await jsonDb.allProducts(store.id)) as unknown as Product[])
    : await db.select().from(products).where(eq(products.storeId, store.id));
  return csvFile([
    IMPORT_FIELDS,
    ...rows.map((product) => {
      const record: Record<ImportField, string> = {
        name: product.name,
        nameEn: product.nameEn,
        shortDescription: product.shortDescription,
        shortDescriptionEn: product.shortDescriptionEn,
        description: product.description,
        descriptionEn: product.descriptionEn,
        category: categoryName.get(product.categoryId) ?? "",
        brand: product.brand,
        segment: product.segment,
        price: String(product.price),
        compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : "",
        wholesalePrice: product.wholesalePrice ? String(product.wholesalePrice) : "",
        wholesaleMinQty: String(product.wholesaleMinQty),
        bulkPrice: product.bulkPrice ? String(product.bulkPrice) : "",
        bulkMinQty: String(product.bulkMinQty),
        moq: String(product.moq),
        stock: String(product.stock),
        sku: product.sku,
        slug: product.slug,
        images: product.images.join(";"),
        options: formatOptionList(product.options),
        specs: formatSpecList(product.specs),
        badge: product.badge ?? "",
        isFeatured: product.isFeatured ? "1" : "0",
        isDeal: product.isDeal ? "1" : "0",
        isActive: product.isActive ? "1" : "0",
      };
      return IMPORT_FIELDS.map((field) => record[field]);
    }),
  ]);
}

/** POST { csv } → creates or updates products (matched by SKU, then slug). */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  const { storeSlug } = await params;
  const auth = await requireAdminMutation(storeSlug);
  if (!auth) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { store } = auth;
  const body = await request.json().catch(() => null);
  const text = typeof body?.csv === "string" ? body.csv : "";
  if (!text.trim()) return Response.json({ error: "EMPTY_FILE" }, { status: 400 });

  const storeCategories = JSON_MODE
    ? ((await jsonDb.categories(store.id)) as unknown as Category[])
    : await db.select().from(categories).where(eq(categories.storeId, store.id));
  const { rows, fields } = readImportCsv(
    text,
    storeCategories.flatMap((c) => [c.name, c.nameEn, c.slug]),
  );
  if (rows.length === 0) return Response.json({ error: "NO_ROWS" }, { status: 400 });
  if (rows.length > MAX_ROWS) return Response.json({ error: "TOO_MANY_ROWS" }, { status: 400 });

  const existingProducts = JSON_MODE
    ? ((await jsonDb.allProducts(store.id)) as unknown as Product[])
    : null;
  const takenSlugs = new Set(
    existingProducts
      ? existingProducts.map((row) => row.slug)
      : (await db.select({ slug: products.slug }).from(products).where(eq(products.storeId, store.id))).map(
          (row) => row.slug,
        ),
  );
  const uniqueSlug = (base: string): string => {
    let candidate = base;
    let counter = 2;
    while (takenSlugs.has(candidate)) candidate = `${base}-${counter++}`;
    takenSlugs.add(candidate);
    return candidate;
  };

  let created = 0;
  let updated = 0;
  const failed: { line: number; errors: string[] }[] = [];

  for (const row of rows) {
    if (row.errors.length > 0) {
      failed.push({ line: row.line, errors: row.errors });
      continue;
    }
    const data = row.data;
    const category = storeCategories.find((entry) =>
      [entry.name, entry.nameEn, entry.slug].some(
        (key) => normalizeHeader(key) === normalizeHeader(data.category ?? ""),
      ),
    );
    if (!category) {
      failed.push({ line: row.line, errors: ["category"] });
      continue;
    }

    const price = toNumber(data.price) as number;
    const name = data.name as string;
    const values = {
      name,
      nameEn: data.nameEn ?? "",
      shortDescription: data.shortDescription || name,
      shortDescriptionEn: data.shortDescriptionEn ?? "",
      description: data.description || name,
      descriptionEn: data.descriptionEn ?? "",
      categoryId: category.id,
      brand: data.brand || "—",
      segment: parseSegment(data.segment) ?? "mid",
      price,
      compareAtPrice: optionalPositive(data.compareAtPrice),
      wholesalePrice: optionalPositive(data.wholesalePrice),
      wholesaleMinQty: Math.max(2, positive(data.wholesaleMinQty, 10)),
      bulkPrice: optionalPositive(data.bulkPrice),
      bulkMinQty: Math.max(3, positive(data.bulkMinQty, 50)),
      moq: Math.max(1, positive(data.moq, 1)),
      stock: Math.max(0, toNumber(data.stock) ?? 0),
      images: parseImages(data.images),
      options: parseOptionList(data.options),
      specs: parseSpecList(data.specs),
      badge: data.badge || null,
      isFeatured: parseBool(data.isFeatured),
      isDeal: parseBool(data.isDeal),
      isActive: data.isActive === undefined || data.isActive === "" ? true : parseBool(data.isActive),
    };

    const existing = existingProducts
      ? existingProducts.find((p) =>
          data.sku ? p.sku === data.sku : p.slug === (slugify(data.slug ?? "") || "—"),
        )
      : (
          await db
            .select({ id: products.id, slug: products.slug })
            .from(products)
            .where(
              and(
                eq(products.storeId, store.id),
                data.sku ? eq(products.sku, data.sku) : eq(products.slug, slugify(data.slug ?? "") || "—"),
              ),
            )
            .limit(1)
        )[0];

    if (existing) {
      // Only columns present in the file with a non-empty cell are overwritten,
      // so a partial row never wipes images, options or stock by accident.
      const present = new Set<string>(
        fields.map((field) => (field === "category" ? "categoryId" : field)),
      );
      const patch = Object.fromEntries(
        Object.entries(values).filter(([key]) => {
          if (!present.has(key)) return false;
          const field = (key === "categoryId" ? "category" : key) as ImportField;
          return (data[field] ?? "") !== "";
        }),
      );
      if (JSON_MODE) {
        await jsonDb.saveProduct(store.id, existing.id, patch);
      } else {
        await db
          .update(products)
          .set(patch)
          .where(and(eq(products.id, existing.id), eq(products.storeId, store.id)));
      }
      updated++;
    } else {
      const baseSlug =
        slugify(data.slug || data.nameEn || name) || `item-${randomBytes(3).toString("hex")}`;
      const newProduct = {
        slug: uniqueSlug(baseSlug),
        sku: data.sku || `SKU-${randomBytes(3).toString("hex").toUpperCase()}`,
        ...values,
      };
      if (JSON_MODE) {
        await jsonDb.saveProduct(store.id, 0, newProduct);
      } else {
        await db.insert(products).values({
          storeId: store.id,
          ...newProduct,
        });
      }
      created++;
    }
  }

  revalidatePath("/", "layout");
  return Response.json({ created, updated, failed });
}
