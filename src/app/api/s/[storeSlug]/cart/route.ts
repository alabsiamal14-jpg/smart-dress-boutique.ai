import { and, eq, inArray } from "drizzle-orm";
import { NextRequest } from "next/server";
import { db } from "@/db";
import { carts, products } from "@/db/schema";
import { makeItemKey, orderMinimum, tiersFor, type CartItem, type PriceMode } from "@/lib/pricing";
import { localEnabled } from "@/lib/local-products";
import { getStoreByKey } from "@/lib/tenant";
import { JSON_MODE } from "@/lib/runtime";
import { jsonDb, pricingMode } from "@/lib/json-db";

export const dynamic = "force-dynamic";

type StoredItem = { productId: number; quantity: number; options: Record<string, string> };

function isValidSession(sessionId: unknown): sessionId is string {
  return typeof sessionId === "string" && sessionId.length >= 8 && sessionId.length <= 100;
}

function sanitizeItems(raw: unknown): StoredItem[] {
  if (!Array.isArray(raw)) return [];
  const items: StoredItem[] = [];
  for (const entry of raw.slice(0, 100)) {
    const productId = Number(entry?.productId);
    const quantity = Math.floor(Number(entry?.quantity));
    if (!Number.isInteger(productId) || productId <= 0) continue;
    if (!Number.isInteger(quantity) || quantity <= 0) continue;

    const options: Record<string, string> = {};
    if (entry?.options && typeof entry.options === "object") {
      for (const [key, value] of Object.entries(entry.options).slice(0, 5)) {
        if (typeof value === "string") options[String(key).slice(0, 40)] = value.slice(0, 60);
      }
    }
    items.push({ productId, quantity: Math.min(quantity, 9999), options });
  }
  return items;
}

function modeOf(priceMode: string): PriceMode {
  return priceMode === "retail" || priceMode === "wholesale" ? priceMode : "both";
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await params;
    const store = await getStoreByKey(storeSlug);
    if (!store || !store.isActive) return Response.json({ items: [] });

    const sessionId = request.nextUrl.searchParams.get("sessionId");
    if (!isValidSession(sessionId)) return Response.json({ items: [] });

    if (JSON_MODE) {
      const record = await jsonDb.cart(store.id, sessionId);
      const stored = sanitizeItems(record?.items ?? []);
      const items: CartItem[] = [];
      for (const entry of stored) {
        const product = await jsonDb.productById(store.id, entry.productId);
        if (!product || product.isActive === false) continue;
        const tiers = tiersFor(product as never, pricingMode(store));
        items.push({
          key: makeItemKey(entry.productId, entry.options),
          productId: Number(product.id),
          slug: String(product.slug),
          name: String(product.name),
          image: String((product.images as string[])?.[0] ?? ""),
          brand: String(product.brand ?? "—"),
          basePrice: Number(product.price),
          tiers,
          moq: orderMinimum(Number(product.moq ?? 1), tiers, pricingMode(store)),
          stock: Number(product.stock ?? 0),
          options: entry.options,
          quantity: Math.min(entry.quantity, Math.max(Number(product.stock ?? 0), 1)),
        });
      }
      return Response.json({ items });
    }

    const [cart] = await db
      .select()
      .from(carts)
      .where(and(eq(carts.storeId, store.id), eq(carts.sessionId, sessionId)))
      .limit(1);
    const stored = sanitizeItems(cart?.items ?? []);
    if (stored.length === 0) return Response.json({ items: [] });

    const ids = [...new Set(stored.map((item) => item.productId))];
    const rows = await db
      .select()
      .from(products)
      .where(and(eq(products.storeId, store.id), inArray(products.id, ids)));
    const byId = new Map<number, (typeof rows)[number]>(rows.map((row) => [row.id, row]));
    if (localEnabled()) {
      const { localCartProduct } = await import("@/lib/local-products");
      for (const id of ids) {
        if (byId.has(id)) continue;
        const local = await localCartProduct(store.slug, id);
        if (local) byId.set(id, local as unknown as (typeof rows)[number]);
      }
    }
    const mode = modeOf(store.priceMode);

    const items: CartItem[] = [];
    for (const entry of stored) {
      const product = byId.get(entry.productId);
      if (!product || !product.isActive) continue;
      const tiers = tiersFor(product, mode);
      items.push({
        key: makeItemKey(product.id, entry.options),
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.images[0] ?? "",
        brand: product.brand,
        basePrice: product.price,
        tiers,
        moq: orderMinimum(product.moq, tiers, mode),
        stock: product.stock,
        options: entry.options,
        quantity: Math.min(entry.quantity, Math.max(product.stock, 1)),
      });
    }

    return Response.json({ items });
  } catch (error) {
    console.error("GET /api/s/[storeSlug]/cart failed", error);
    return Response.json({ items: [] });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await params;
    const store = await getStoreByKey(storeSlug);
    if (!store || !store.isActive) {
      return Response.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const body = await request.json();
    if (!isValidSession(body?.sessionId)) {
      return Response.json({ error: "INVALID_SESSION" }, { status: 400 });
    }

    const items = sanitizeItems(body.items);
    if (JSON_MODE) {
      await jsonDb.saveCart(store.id, body.sessionId, items);
      return Response.json({ ok: true, count: items.length });
    }
    await db
      .insert(carts)
      .values({ storeId: store.id, sessionId: body.sessionId, items, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: [carts.storeId, carts.sessionId],
        set: { items, updatedAt: new Date() },
      });

    return Response.json({ ok: true, count: items.length });
  } catch (error) {
    console.error("PUT /api/s/[storeSlug]/cart failed", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
