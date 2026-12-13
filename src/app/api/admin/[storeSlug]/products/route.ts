import { randomBytes } from "crypto";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { bool, lines, num, optionalNum, parseOptions, parseSpecs, str } from "@/lib/admin-forms";
import { requireAdminMutation } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { jsonDb } from "@/lib/json-db";
import { redirectTo } from "@/lib/redirect";
import { JSON_MODE } from "@/lib/runtime";
import { saveUpload } from "@/lib/upload";

export const dynamic = "force-dynamic";

const SEGMENTS = new Set(["economy", "mid", "premium"]);

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  const { storeSlug } = await params;
  const auth = await requireAdminMutation(storeSlug);
  if (!auth) return redirectTo(request, `/admin/${storeSlug}/login`, 303);
  const { store } = auth;
  const form = await request.formData();
  const actions = form.getAll("_action").map(String);
  const id = Number(str(form, "id")) || 0;
  const listUrl = `/admin/${storeSlug}/products`;
  const back = (path: string) => redirectTo(request, path, 303);

  if (actions.includes("delete")) {
    if (id) {
      if (JSON_MODE) await jsonDb.deleteProduct(store.id, id);
      else await db.delete(products).where(and(eq(products.id, id), eq(products.storeId, store.id)));
      revalidatePath("/", "layout");
    }
    return back(`${listUrl}?saved=1`);
  }

  if (actions.includes("duplicate")) {
    if (JSON_MODE) {
      const copy = id ? await jsonDb.duplicateProduct(store.id, id) : null;
      if (!copy) return back(`${listUrl}?saved=1`);
      revalidatePath("/", "layout");
      return back(`${listUrl}/${copy.id}?duplicated=1`);
    }
    const [source] = id
      ? await db
          .select()
          .from(products)
          .where(and(eq(products.id, id), eq(products.storeId, store.id)))
          .limit(1)
      : [];
    if (!source) return back(`${listUrl}?saved=1`);

    const { id: _id, createdAt: _createdAt, ...fields } = source;
    const [copy] = await db
      .insert(products)
      .values({
        ...fields,
        slug: `${source.slug}-copy-${randomBytes(2).toString("hex")}`,
        sku: `SKU-${randomBytes(3).toString("hex").toUpperCase()}`,
        name: `${source.name} (نسخة)`,
        nameEn: source.nameEn ? `${source.nameEn} (Copy)` : "",
        isActive: false,
        soldCount: 0,
        rating: 0,
        reviewCount: 0,
      })
      .returning({ id: products.id });

    revalidatePath("/", "layout");
    return back(`${listUrl}/${copy.id}?duplicated=1`);
  }

  const formUrl = id ? `${listUrl}/${id}` : `${listUrl}/new`;
  const fail = (error: string) => back(`${formUrl}?error=${error}`);

  const name = str(form, "name");
  const price = num(form, "price", -1);
  const categoryId = Number(str(form, "categoryId"));
  if (name.length < 2) return fail("name");
  if (!(price > 0)) return fail("price");

  const slug = slugify(str(form, "slug") || name) || `item-${randomBytes(3).toString("hex")}`;

  if (JSON_MODE) {
    const storeCats = await jsonDb.categories(store.id);
    if (!storeCats.some((c) => Number(c.id) === categoryId)) return fail("category");
    const storeProds = await jsonDb.allProducts(store.id);
    if (storeProds.some((p) => p.slug === slug && Number(p.id) !== (id || 0))) return fail("slug");
  } else {
    const [category] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.id, categoryId), eq(categories.storeId, store.id)))
      .limit(1);
    if (!category) return fail("category");

    const [clash] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.storeId, store.id), eq(products.slug, slug), ne(products.id, id || 0)))
      .limit(1);
    if (clash) return fail("slug");
  }

  const images = lines(str(form, "images"));
  const uploaded: string[] = [];
  for (const value of form.getAll("imageFile")) {
    if (!(value instanceof File) || value.size === 0) continue;
    try {
      uploaded.push(await saveUpload(store.id, value));
    } catch {
      // skip files that are rejected (wrong type or too large)
    }
  }
  if (uploaded.length > 0) images.unshift(...uploaded);

  const segment = str(form, "segment");
  const values = {
    name,
    nameEn: str(form, "nameEn"),
    shortDescription: str(form, "shortDescription") || name,
    shortDescriptionEn: str(form, "shortDescriptionEn"),
    description: str(form, "description") || name,
    descriptionEn: str(form, "descriptionEn"),
    categoryId,
    brand: str(form, "brand") || "—",
    segment: SEGMENTS.has(segment) ? segment : "mid",
    price,
    compareAtPrice: optionalNum(form, "compareAtPrice"),
    wholesalePrice: optionalNum(form, "wholesalePrice"),
    wholesaleMinQty: Math.max(2, num(form, "wholesaleMinQty", 10)),
    bulkPrice: optionalNum(form, "bulkPrice"),
    bulkMinQty: Math.max(3, num(form, "bulkMinQty", 50)),
    moq: Math.max(1, num(form, "moq", 1)),
    stock: Math.max(0, num(form, "stock", 0)),
    images: images.length > 0 ? images : ["/images/hero.jpg"],
    options: parseOptions(str(form, "options")),
    specs: parseSpecs(str(form, "specs")),
    badge: str(form, "badge") || null,
    isFeatured: bool(form, "isFeatured"),
    isDeal: bool(form, "isDeal"),
    isActive: bool(form, "isActive"),
  };

  if (JSON_MODE) {
    if (id) {
      const saved = await jsonDb.saveProduct(store.id, id, { ...values, slug });
      if (!saved) return fail("name");
    } else {
      await jsonDb.saveProduct(store.id, 0, {
        slug,
        sku: str(form, "sku") || `SKU-${randomBytes(3).toString("hex").toUpperCase()}`,
        ...values,
      });
    }
  } else if (id) {
    const [existing] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, id), eq(products.storeId, store.id)))
      .limit(1);
    if (!existing) return fail("name");
    await db
      .update(products)
      .set({ ...values, slug })
      .where(and(eq(products.id, id), eq(products.storeId, store.id)));
  } else {
    await db.insert(products).values({
      storeId: store.id,
      slug,
      sku: str(form, "sku") || `SKU-${randomBytes(3).toString("hex").toUpperCase()}`,
      ...values,
    });
  }

  revalidatePath("/", "layout");
  return back(`${listUrl}?saved=1`);
}
