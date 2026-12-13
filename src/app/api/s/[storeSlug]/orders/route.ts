import { randomBytes } from "crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { NextRequest } from "next/server";
import { db } from "@/db";
import { orderItems, orders, products } from "@/db/schema";
import { getOrderByNumber } from "@/lib/orders";
import {
  computeCart,
  makeItemKey,
  orderMinimum,
  round2,
  tiersFor,
  type CartItem,
  type PriceMode,
} from "@/lib/pricing";
import { validatePromo } from "@/lib/promos";
import { LOCAL_ID_START, localEnabled, updateLocalProduct } from "@/lib/local-products";
import { getStoreByKey } from "@/lib/tenant";
import { JSON_MODE } from "@/lib/runtime";
import { jsonDb, pricingMode } from "@/lib/json-db";

export const dynamic = "force-dynamic";

const PAYMENT_METHODS = new Set(["mada", "card", "applepay", "cod", "bank"]);
const PHONE_PATTERN = /^(05\d{8}|\+?9665\d{8})$/;

function generateOrderNumber(slug: string): string {
  const now = new Date();
  const year = String(now.getFullYear()).slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const letters = slug.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 3);
  const prefix = letters.length >= 2 ? letters : "ORD";
  const suffix = randomBytes(3).toString("hex").toUpperCase().slice(0, 5);
  return `${prefix}-${year}${month}-${suffix}`;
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
    if (!store || !store.isActive) return Response.json({ error: "NOT_FOUND" }, { status: 404 });

    const orderNumber = request.nextUrl.searchParams.get("orderNumber");
    if (!orderNumber) return Response.json({ error: "MISSING_ORDER_NUMBER" }, { status: 400 });

    const result = await getOrderByNumber(store.id, orderNumber);
    if (!result) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
    return Response.json(result);
  } catch (error) {
    console.error("GET /api/s/[storeSlug]/orders failed", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await params;
    const store = await getStoreByKey(storeSlug);
    if (!store || !store.isActive) return Response.json({ error: "NOT_FOUND" }, { status: 404 });

    const body = await request.json();
    const customer = body?.customer ?? {};
    const customerName = String(customer.name ?? "").trim();
    const phone = String(customer.phone ?? "").replace(/[\s-]/g, "");
    const email = String(customer.email ?? "").trim();
    const city = String(customer.city ?? "").trim();
    const address = String(customer.address ?? "").trim();
    const notes = String(customer.notes ?? "").trim();
    const paymentMethod = String(body?.paymentMethod ?? "");
    const rawItems = Array.isArray(body?.items) ? body.items : [];

    if (customerName.length < 3 || !PHONE_PATTERN.test(phone) || !city || address.length < 5) {
      return Response.json({ error: "INVALID_CUSTOMER" }, { status: 400 });
    }
    if (!PAYMENT_METHODS.has(paymentMethod)) {
      return Response.json({ error: "INVALID_PAYMENT" }, { status: 400 });
    }

    type RequestedItem = { productId: number; quantity: number; options: Record<string, string> };
    const requested: RequestedItem[] = [];
    for (const entry of rawItems as { productId?: unknown; quantity?: unknown; options?: unknown }[]) {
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
      requested.push({ productId, quantity, options });
    }
    if (requested.length === 0) return Response.json({ error: "EMPTY_CART" }, { status: 400 });

    const ids: number[] = [...new Set(requested.map((entry) => entry.productId))];
    const rows = JSON_MODE
      ? await jsonDb.products(store.id)
      : await db
          .select()
          .from(products)
          .where(and(eq(products.storeId, store.id), inArray(products.id, ids)));
    type LookupProduct = {
      id: number; slug: string; name: string; image?: string; images: string[]; brand: string;
      price: number; stock: number; moq: number; isActive: boolean;
      wholesalePrice: number | null; wholesaleMinQty: number;
      bulkPrice: number | null; bulkMinQty: number;
    };
    const byId = new Map<number, LookupProduct>(
      rows.map((row) => [Number(row.id), row as unknown as LookupProduct]),
    );
    if (localEnabled()) {
      const { localCartProduct } = await import("@/lib/local-products");
      for (const id of ids) {
        if (byId.has(id)) continue;
        const local = await localCartProduct(store.slug, id);
        if (local) byId.set(id, local as unknown as LookupProduct);
      }
    }
    const mode = JSON_MODE ? pricingMode(store) : modeOf(store.priceMode);

    const cartItems: CartItem[] = [];
    for (const entry of requested) {
      const product = byId.get(entry.productId);
      if (!product || !product.isActive) {
        return Response.json({ error: "PRODUCT_UNAVAILABLE" }, { status: 400 });
      }
      const tiers = tiersFor(product, mode);
      const minimum = orderMinimum(product.moq, tiers, mode);
      const quantity = Math.max(minimum, entry.quantity);
      if (quantity > product.stock) {
        return Response.json({ error: "INSUFFICIENT_STOCK", product: product.name, stock: product.stock }, { status: 400 });
      }
      cartItems.push({
        key: makeItemKey(product.id, entry.options),
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.images?.[0] ?? product.image ?? "",
        brand: product.brand,
        basePrice: product.price,
        tiers,
        moq: minimum,
        stock: product.stock,
        options: entry.options,
        quantity,
      });
    }

    const cart = computeCart(cartItems, {
      threshold: store.freeShippingThreshold,
      fee: store.shippingFee,
    });
    const subtotal = cart.subtotal;

    let discount = 0;
    let promoCode: string | null = null;
    if (body?.promoCode) {
      const promo = await validatePromo(store.id, String(body.promoCode), subtotal);
      if ("error" in promo) return Response.json({ error: promo.error }, { status: 400 });
      discount = promo.discount;
      promoCode = promo.code;
    }

    const shipping = subtotal >= store.freeShippingThreshold ? 0 : store.shippingFee;
    const total = round2(subtotal - discount + shipping);

    const orderData = {
      storeId: store.id,
      orderNumber: generateOrderNumber(store.slug),
      customerName: customerName.slice(0, 80),
      phone: phone.slice(0, 20),
      email: email.slice(0, 120),
      city: city.slice(0, 60),
      address: address.slice(0, 300),
      notes: notes.slice(0, 500),
      paymentMethod,
      promoCode,
      subtotal,
      discount,
      shipping,
      total,
      itemsCount: cart.itemCount,
      status: "confirmed",
      createdAt: new Date().toISOString(),
    };

    if (JSON_MODE) {
      const saved = (await jsonDb.addOrder(
        orderData,
        cart.lines.map((line) => ({
          storeId: store.id,
          productId: line.productId,
          productSlug: line.slug,
          productName: line.name,
          productImage: line.image,
          options: line.options,
          unitPrice: line.unitPrice,
          quantity: line.quantity,
          lineTotal: line.lineTotal,
          createdAt: new Date().toISOString(),
        })))) as unknown as { orderNumber: string; total: number; itemsCount: number };
      for (const [productId, quantity] of perProductTotals(cart.lines)) {
        await jsonDb.decrementStock(store.id, productId, quantity);
      }
      return Response.json(
        { orderNumber: saved.orderNumber, total: saved.total, itemsCount: saved.itemsCount },
        { status: 201 },
      );
    }

    const [order] = await db
      .insert(orders)
      .values({
        storeId: store.id,
        orderNumber: generateOrderNumber(store.slug),
        customerName: customerName.slice(0, 80),
        phone: phone.slice(0, 20),
        email: email.slice(0, 120),
        city: city.slice(0, 60),
        address: address.slice(0, 300),
        notes: notes.slice(0, 500),
        paymentMethod,
        promoCode,
        subtotal,
        discount,
        shipping,
        total,
        itemsCount: cart.itemCount,
        status: "confirmed",
      })
      .returning();

    await db.insert(orderItems).values(
      cart.lines.map((line) => ({
        storeId: store.id,
        orderId: order.id,
        productId: line.productId,
        productSlug: line.slug,
        productName: line.name,
        productImage: line.image,
        options: line.options,
        unitPrice: line.unitPrice,
        quantity: line.quantity,
        lineTotal: line.lineTotal,
      })),
    );

    const perProduct = new Map<number, number>();
    for (const line of cart.lines) {
      perProduct.set(line.productId, (perProduct.get(line.productId) ?? 0) + line.quantity);
    }
    for (const [productId, quantity] of perProduct) {
      if (productId >= LOCAL_ID_START && localEnabled()) {
        const local = await import("@/lib/local-products").then((module) =>
          module.findLocalProduct(store.slug, productId),
        );
        if (local) {
          await updateLocalProduct(productId, { stock: Math.max(0, local.stock - quantity) });
        }
        continue;
      }
      await db
        .update(products)
        .set({
          stock: sql`greatest(${products.stock} - ${quantity}, 0)`,
          soldCount: sql`${products.soldCount} + ${quantity}`,
        })
        .where(and(eq(products.id, productId), eq(products.storeId, store.id)));
    }

    return Response.json(
      { orderNumber: order.orderNumber, total: order.total, itemsCount: order.itemsCount },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/s/[storeSlug]/orders failed", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}

function perProductTotals(lines: { productId: number; quantity: number }[]): Map<number, number> {
  const result = new Map<number, number>();
  for (const line of lines) result.set(line.productId, (result.get(line.productId) ?? 0) + line.quantity);
  return result;
}
