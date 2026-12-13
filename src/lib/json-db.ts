/**
 * Lightweight JSON persistence for standalone mode (DATA_DRIVER=json).
 * Mirrors the columns used by the storefront and admin. No external service.
 */
import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { PriceMode } from "./pricing";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "db.json");

export type JsonRow = Record<string, unknown> & { id: number };
export type JsonDB = {
  version: number;
  exportedAt?: string;
  stores: JsonRow[];
  store_users: JsonRow[];
  categories: JsonRow[];
  products: JsonRow[];
  reviews: JsonRow[];
  promo_codes: JsonRow[];
  orders: JsonRow[];
  order_items: JsonRow[];
  carts: JsonRow[];
  platform_settings: JsonRow[];
  platform_sessions: JsonRow[];
  sessions: JsonRow[];
};

const keys: (keyof JsonDB)[] = [
  "stores",
  "store_users",
  "categories",
  "products",
  "reviews",
  "promo_codes",
  "orders",
  "order_items",
  "carts",
  "platform_settings",
  "platform_sessions",
  "sessions",
];

async function read(): Promise<JsonDB> {
  try {
    const parsed = JSON.parse(await readFile(FILE, "utf8")) as JsonDB;
    for (const key of keys) if (!Array.isArray(parsed[key])) (parsed as Record<string, unknown>)[key] = [];
    return parsed;
  } catch {
    const empty = { version: 1 } as JsonDB;
    for (const key of keys) (empty as Record<string, unknown>)[key] = [];
    return empty;
  }
}

async function write(data: JsonDB): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const temp = `${FILE}.${randomBytes(3).toString("hex")}.tmp`;
  await writeFile(temp, JSON.stringify(data, null, 2), "utf8");
  await rename(temp, FILE);
}

/** Restores Date objects so existing components keep working unchanged. */
export function hydrate<T>(row: T): T {
  if (!row || typeof row !== "object") return row;
  const copy = { ...(row as Record<string, unknown>) };
  for (const [key, value] of Object.entries(copy)) {
    if (
      (key === "createdAt" || key === "updatedAt" || key === "expiresAt") &&
      typeof value === "string"
    ) {
      copy[key] = new Date(value);
    }
  }
  return copy as T;
}

export const jsonDb = {
  read,
  write,

  stores: async () => (await read()).stores.map((row) => hydrate(row)),
  store: async (key: string) => {
    const value = key.toLowerCase();
    return (
      (await read()).stores.find(
        (row) =>
          String(row.slug ?? "").toLowerCase() === value ||
          String(row.customDomain ?? "").toLowerCase() === value,
      ) ?? null
    );
  },
  saveStore: async (id: number, patch: Record<string, unknown>) => {
    const data = await read();
    const index = data.stores.findIndex((row) => row.id === id);
    if (index < 0) return null;
    data.stores[index] = { ...data.stores[index], ...patch, updatedAt: new Date().toISOString() };
    await write(data);
    return data.stores[index];
  },

  categories: async (storeId: number) =>
    (await read()).categories
      .filter((row) => row.storeId === storeId)
      .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0)),

  products: async (storeId: number) =>
    (await read()).products.filter((row) => row.storeId === storeId && row.isActive !== false),
  product: async (storeId: number, slug: string) =>
    (await read()).products.find(
      (row) => row.storeId === storeId && row.slug === slug && row.isActive !== false,
    ) ?? null,
  productById: async (storeId: number, id: number) =>
    (await read()).products.find((row) => row.storeId === storeId && row.id === id) ?? null,

  reviews: async (storeId: number, productId?: number) =>
    (await read()).reviews
      .filter(
        (row) => row.storeId === storeId && (productId === undefined || row.productId === productId),
      )
      .map((row) => hydrate(row)),
  addReview: async (row: Record<string, unknown>) => {
    const data = await read();
    const review = { ...row, id: nextId(data.reviews) };
    data.reviews.push(review);
    await write(data);
    return hydrate(review);
  },

  promos: async (storeId: number) =>
    (await read()).promo_codes.filter((row) => row.storeId === storeId && row.isActive !== false),
  allPromos: async (storeId: number) =>
    (await read()).promo_codes.filter((row) => row.storeId === storeId),
  promo: async (storeId: number, code: string) =>
    (await read()).promo_codes.find(
      (row) => row.storeId === storeId && String(row.code).toUpperCase() === code.toUpperCase(),
    ) ?? null,
  addPromo: async (storeId: number, row: Record<string, unknown>) => {
    const data = await read();
    const promo = { ...row, storeId, id: nextId(data.promo_codes), createdAt: new Date().toISOString() };
    data.promo_codes.push(promo);
    await write(data);
    return promo;
  },
  togglePromo: async (storeId: number, id: number) => {
    const data = await read();
    const promo = data.promo_codes.find((row) => row.storeId === storeId && row.id === id);
    if (!promo) return null;
    promo.isActive = promo.isActive === false;
    await write(data);
    return promo;
  },
  deletePromo: async (storeId: number, id: number) => {
    const data = await read();
    const before = data.promo_codes.length;
    data.promo_codes = data.promo_codes.filter((row) => !(row.storeId === storeId && row.id === id));
    if (data.promo_codes.length !== before) await write(data);
  },
  incrementReviewHelpful: async (storeId: number, id: number) => {
    const data = await read();
    const review = data.reviews.find((row) => row.storeId === storeId && row.id === id);
    if (review) {
      review.helpfulCount = Number(review.helpfulCount ?? 0) + 1;
      await write(data);
    }
    return review ? Number(review.helpfulCount) : null;
  },
  saveStoreRecord: async (store: Record<string, unknown>) => {
    const data = await read();
    data.stores.push({ ...store, id: nextId(data.stores) });
    await write(data);
    return data.stores[data.stores.length - 1];
  },

  allProducts: async (storeId: number) =>
    (await read()).products.filter((row) => row.storeId === storeId),
  saveProduct: async (storeId: number, id: number, values: Record<string, unknown>) => {
    const data = await read();
    if (id) {
      const idx = data.products.findIndex((row) => row.storeId === storeId && row.id === id);
      if (idx < 0) return null;
      data.products[idx] = { ...data.products[idx], ...values };
      await write(data);
      return data.products[idx];
    }
    const created = {
      id: nextId(data.products),
      storeId,
      rating: 0,
      reviewCount: 0,
      soldCount: 0,
      createdAt: new Date().toISOString(),
      ...values,
    };
    data.products.push(created);
    await write(data);
    return created;
  },
  duplicateProduct: async (storeId: number, id: number) => {
    const data = await read();
    const source = data.products.find((row) => row.storeId === storeId && row.id === id);
    if (!source) return null;
    const copy = {
      ...source,
      id: nextId(data.products),
      slug: `${String(source.slug)}-copy-${randomBytes(2).toString("hex")}`,
      sku: `SKU-${randomBytes(3).toString("hex").toUpperCase()}`,
      name: `${String(source.name)} (نسخة)`,
      nameEn: source.nameEn ? `${String(source.nameEn)} (Copy)` : "",
      isActive: false,
      soldCount: 0,
      rating: 0,
      reviewCount: 0,
      createdAt: new Date().toISOString(),
    };
    data.products.push(copy);
    await write(data);
    return copy;
  },
  deleteProduct: async (storeId: number, id: number) => {
    const data = await read();
    const before = data.products.length;
    data.products = data.products.filter((row) => !(row.storeId === storeId && row.id === id));
    if (data.products.length !== before) await write(data);
  },

  saveCategory: async (storeId: number, id: number, values: Record<string, unknown>) => {
    const data = await read();
    if (id) {
      const idx = data.categories.findIndex((row) => row.storeId === storeId && row.id === id);
      if (idx < 0) return null;
      data.categories[idx] = { ...data.categories[idx], ...values };
      await write(data);
      return data.categories[idx];
    }
    const created = { id: nextId(data.categories), storeId, icon: "Package", ...values };
    data.categories.push(created);
    await write(data);
    return created;
  },
  deleteCategory: async (storeId: number, id: number) => {
    const data = await read();
    const before = data.categories.length;
    data.categories = data.categories.filter((row) => !(row.storeId === storeId && row.id === id));
    if (data.categories.length !== before) await write(data);
  },

  cart: async (storeId: number, sessionId: string) =>
    (await read()).carts.find(
      (row) => row.storeId === storeId && row.sessionId === sessionId,
    ) ?? null,
  saveCart: async (storeId: number, sessionId: string, items: unknown[]) => {
    const data = await read();
    const existing = data.carts.find(
      (row) => row.storeId === storeId && row.sessionId === sessionId,
    );
    if (existing) existing.items = items;
    else
      data.carts.push({
        id: nextId(data.carts),
        storeId,
        sessionId,
        items,
        updatedAt: new Date().toISOString(),
      });
    await write(data);
  },

  orders: async (storeId: number) =>
    (await read()).orders.filter((row) => row.storeId === storeId).map((row) => hydrate(row)),
  order: async (storeId: number, orderNumber: string): Promise<JsonRow | null> => {
    const row = (await read()).orders.find(
      (entry) => entry.storeId === storeId && entry.orderNumber === orderNumber,
    );
    return row ? hydrate(row) : null;
  },
  orderItems: async (orderId: number) =>
    (await read()).order_items.filter((row) => row.orderId === orderId),
  addOrder: async (order: Record<string, unknown>, items: Record<string, unknown>[]) => {
    const data = await read();
    const savedOrder = { ...order, id: nextId(data.orders) };
    data.orders.push(savedOrder);
    for (const item of items) {
      data.order_items.push({ ...item, id: nextId(data.order_items), orderId: savedOrder.id });
    }
    await write(data);
    return hydrate(savedOrder);
  },
  setOrderStatus: async (storeId: number, id: number, status: string) => {
    const data = await read();
    const order = data.orders.find((row) => row.storeId === storeId && row.id === id);
    if (order) {
      order.status = status;
      await write(data);
    }
    return order ? hydrate(order) : null;
  },
  decrementStock: async (storeId: number, id: number, quantity: number) => {
    const data = await read();
    const product = data.products.find((row) => row.storeId === storeId && row.id === id);
    if (product) {
      product.stock = Math.max(0, Number(product.stock ?? 0) - quantity);
      product.soldCount = Number(product.soldCount ?? 0) + quantity;
      await write(data);
    }
  },

  users: async (storeId: number) =>
    (await read()).store_users.filter((row) => row.storeId === storeId),
  userByEmail: async (storeId: number, email: string) =>
    (await read()).store_users.find(
      (row) =>
        row.storeId === storeId &&
        String(row.email ?? "").toLowerCase() === email.toLowerCase(),
    ) ?? null,
  addUser: async (row: Record<string, unknown>) => {
    const data = await read();
    const user = { ...row, id: nextId(data.store_users), createdAt: new Date().toISOString() };
    data.store_users.push(user);
    await write(data);
    return user;
  },
  updateUserPassword: async (storeId: number, userId: number, passwordHash: string) => {
    const data = await read();
    const user = data.store_users.find((row) => row.storeId === storeId && row.id === userId);
    if (!user) return false;
    user.passwordHash = passwordHash;
    await write(data);
    return true;
  },

  session: async (token: string) => {
    const data = await read();
    const row = data.sessions.find((entry) => entry.token === token);
    if (!row) return null;
    if (new Date(String(row.expiresAt)).getTime() < Date.now()) return null;
    return row;
  },
  addSession: async (token: string, userId: number, storeId: number, ttlMs: number) => {
    const data = await read();
    data.sessions = data.sessions.filter(
      (row) => new Date(String(row.expiresAt)).getTime() > Date.now(),
    );
    data.sessions.push({
      id: nextId(data.sessions),
      token,
      userId,
      storeId,
      expiresAt: new Date(Date.now() + ttlMs).toISOString(),
    });
    await write(data);
  },
  deleteSession: async (token: string) => {
    const data = await read();
    data.sessions = data.sessions.filter((row) => row.token !== token);
    await write(data);
  },

  platformSetting: async (key: string) =>
    (await read()).platform_settings.find((row) => row.key === key) ?? null,
  setPlatformSetting: async (key: string, value: string) => {
    const data = await read();
    const existing = data.platform_settings.find((row) => row.key === key);
    if (existing) existing.value = value;
    else data.platform_settings.push({ id: nextId(data.platform_settings), key, value });
    await write(data);
  },
  platformSession: async (token: string) => {
    const data = await read();
    const row = data.platform_sessions.find((entry) => entry.token === token);
    if (!row || new Date(String(row.expiresAt)).getTime() < Date.now()) return null;
    return row;
  },
  addPlatformSession: async (token: string, ttlMs: number) => {
    const data = await read();
    data.platform_sessions.push({
      id: nextId(data.platform_sessions),
      token,
      expiresAt: new Date(Date.now() + ttlMs).toISOString(),
    });
    await write(data);
  },
  deletePlatformSession: async (token: string) => {
    const data = await read();
    data.platform_sessions = data.platform_sessions.filter((row) => row.token !== token);
    await write(data);
  },
};

function nextId(rows: JsonRow[]): number {
  return rows.reduce((max, row) => Math.max(max, Number(row.id ?? 0)), 0) + 1;
}

export function pricingMode(store: { priceMode?: string }): PriceMode {
  const mode = store.priceMode;
  return mode === "retail" || mode === "wholesale" ? mode : "both";
}
