/**
 * Lightweight JSON-backed product catalogue for the standalone /admin panel.
 * No database, no external service. The existing DB-backed catalogue is
 * untouched; these products are ADDITIVE and use a reserved ID range so they
 * can never collide with database serial IDs.
 */
import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { tiersFor, type PriceMode, type PriceTier } from "./pricing";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "products.json");

/** Reserved range: DB serial IDs are far below this. */
export const LOCAL_ID_START = 900001;

export type LocalProduct = {
  id: number;
  slug: string;
  sku: string;
  store: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  price: number;
  salePrice: number | null;
  category: string;
  categorySlug: string;
  sizes: string[];
  colors: string[];
  stock: number;
  material: string;
  occasion: string;
  featured: boolean;
  active: boolean;
  coverImage: string;
  images: string[];
  createdAt: string;
  updatedAt: string;
};

type FileShape = { version: 1; products: LocalProduct[] };

const EMPTY: FileShape = { version: 1, products: [] };

async function readAll(): Promise<FileShape> {
  try {
    const text = await readFile(FILE, "utf8");
    const parsed = JSON.parse(text) as FileShape;
    if (parsed && Array.isArray(parsed.products)) return parsed;
  } catch {
    // missing or corrupt file: start with an empty catalogue
  }
  return { version: 1, products: [] };
}

async function writeAll(data: FileShape): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const temp = `${FILE}.${randomBytes(3).toString("hex")}.tmp`;
  await writeFile(temp, JSON.stringify(data, null, 2), "utf8");
  await rename(temp, FILE);
}

export function localEnabled(): boolean {
  return process.env.LOCAL_PRODUCTS_ENABLED !== "false";
}

export function targetStore(): string {
  return process.env.LOCAL_PRODUCTS_STORE || "dresses";
}

// ---------------------------------------------------------------------------
// Reads (safe on the server; used by storefront data layer)
// ---------------------------------------------------------------------------

export async function listLocalProducts(store?: string): Promise<LocalProduct[]> {
  const all = await readAll();
  return all.products.filter((product) => !store || product.store === store);
}

export async function findLocalProduct(
  store: string,
  id: number,
): Promise<LocalProduct | null> {
  if (!Number.isInteger(id) || id < LOCAL_ID_START) return null;
  const all = await listLocalProducts(store);
  return all.find((product) => product.id === id) ?? null;
}

export async function findLocalBySlug(store: string, slug: string): Promise<LocalProduct | null> {
  const all = await listLocalProducts(store);
  return all.find((product) => product.slug === slug && product.active) ?? null;
}

/** Minimal product shape consumed by the existing cart / order routes. */
export async function localCartProduct(store: string, id: number) {
  if (!localEnabled()) return null;
  const product = await findLocalProduct(store, id);
  if (!product || !product.active) return null;
  const price = product.salePrice && product.salePrice > 0 ? product.salePrice : product.price;
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    image: product.coverImage || product.images[0] || "",
    images: [product.coverImage || product.images[0] || ""],
    brand: product.material || "—",
    price,
    stock: product.stock,
    options: [
      ...(product.sizes.length ? [{ name: "المقاس", values: product.sizes }] : []),
      ...(product.colors.length ? [{ name: "اللون", values: product.colors }] : []),
    ],
    wholesalePrice: null,
    wholesaleMinQty: 10,
    bulkPrice: null,
    bulkMinQty: 50,
    moq: 1,
    isActive: product.active,
  };
}

// ---------------------------------------------------------------------------
// Mutations (admin only)
// ---------------------------------------------------------------------------

type Draft = Omit<LocalProduct, "id" | "slug" | "sku" | "createdAt" | "updatedAt"> & {
  slug?: string;
  sku?: string;
};

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || `item-${randomBytes(3).toString("hex")}`
  );
}

export async function createLocalProduct(draft: Draft): Promise<LocalProduct> {
  const data = await readAll();
  const now = new Date().toISOString();
  const nextId = data.products.reduce(
    (max, product) => Math.max(max, product.id + 1),
    LOCAL_ID_START,
  );
  const product: LocalProduct = {
    ...draft,
    id: nextId,
    slug: slugify(draft.slug || draft.nameEn || draft.name),
    sku: draft.sku || `LOCAL-${nextId}`,
    createdAt: now,
    updatedAt: now,
  };
  data.products.push(product);
  await writeAll(data);
  return product;
}

export async function updateLocalProduct(
  id: number,
  draft: Partial<Draft>,
): Promise<LocalProduct | null> {
  const data = await readAll();
  const index = data.products.findIndex((product) => product.id === id);
  if (index < 0) return null;
  const current = data.products[index];
  const updated: LocalProduct = {
    ...current,
    ...draft,
    slug: draft.slug ? slugify(draft.slug) : current.slug,
    updatedAt: new Date().toISOString(),
  };
  data.products[index] = updated;
  await writeAll(data);
  return updated;
}

export async function deleteLocalProduct(id: number): Promise<boolean> {
  const data = await readAll();
  const next = data.products.filter((product) => product.id !== id);
  if (next.length === data.products.length) return false;
  await writeAll({ ...data, products: next });
  return true;
}

export async function duplicateLocalProduct(id: number): Promise<LocalProduct | null> {
  const data = await readAll();
  const source = data.products.find((product) => product.id === id);
  if (!source) return null;

  const nextId = data.products.reduce(
    (max, product) => Math.max(max, product.id + 1),
    LOCAL_ID_START,
  );
  const now = new Date().toISOString();
  const copy: LocalProduct = {
    ...source,
    id: nextId,
    slug: `${source.slug}-copy-${randomBytes(2).toString("hex")}`,
    sku: `LOCAL-${nextId}`,
    name: `${source.name} (نسخة)`,
    nameEn: source.nameEn ? `${source.nameEn} (Copy)` : "",
    active: false,
    createdAt: now,
    updatedAt: now,
  };
  data.products.push(copy);
  await writeAll(data);
  return copy;
}

// ---------------------------------------------------------------------------
// Shape conversion → existing storefront contract (no UI/component changes)
// ---------------------------------------------------------------------------

const FALLBACK_CATEGORY = {
  id: 990001,
  storeId: 0,
  slug: "local",
  name: "منتجات محلية",
  nameEn: "Local products",
  description: "",
  descriptionEn: "",
  image: "",
  icon: "Package",
  sortOrder: 99,
};

/**
 * Converts a local product into the exact shape the existing product card,
 * detail page, cart and order routes already consume.
 */
export function presentLocalProduct(
  product: LocalProduct,
  storeId: number,
  priceMode: PriceMode,
) {
  const effectivePrice = product.salePrice && product.salePrice > 0 ? product.salePrice : product.price;
  const pricing = {
    price: effectivePrice,
    wholesalePrice: null,
    wholesaleMinQty: 10,
    bulkPrice: null,
    bulkMinQty: 50,
  };
  const tiers: PriceTier[] = tiersFor(pricing, priceMode);
  const categorySlug = product.categorySlug || "local";

  return {
    id: product.id,
    storeId,
    slug: product.slug,
    sku: product.sku,
    name: product.name,
    nameEn: product.nameEn,
    shortDescription: product.description.slice(0, 160),
    shortDescriptionEn: product.descriptionEn.slice(0, 160),
    description: product.description,
    descriptionEn: product.descriptionEn,
    categoryId: FALLBACK_CATEGORY.id,
    brand: product.material || "—",
    segment: "mid" as const,
    price: effectivePrice,
    compareAtPrice:
      product.salePrice && product.salePrice < product.price ? product.price : null,
    wholesalePrice: null,
    wholesaleMinQty: 10,
    bulkPrice: null,
    bulkMinQty: 50,
    moq: 1,
    stock: product.stock,
    images: product.images.length > 0 ? product.images : [product.coverImage],
    options: [
      ...(product.sizes.length > 0 ? [{ name: "المقاس", values: product.sizes }] : []),
      ...(product.colors.length > 0 ? [{ name: "اللون", values: product.colors }] : []),
    ],
    specs: [
      ...(product.material ? [{ label: "الخامة", value: product.material }] : []),
      ...(product.occasion ? [{ label: "المناسبة", value: product.occasion }] : []),
    ],
    rating: 0,
    reviewCount: 0,
    soldCount: 0,
    isFeatured: product.featured,
    isDeal: Boolean(product.salePrice && product.salePrice < product.price),
    isActive: product.active,
    badge: product.featured ? "مميز" : null,
    createdAt: new Date(product.createdAt),
    category: { ...FALLBACK_CATEGORY, slug: categorySlug, name: product.category },
    tiers,
  };
}

/** Extracts local products matching a filter query (mirrors core filter keys). */
export function matchesLocalFilters(
  products: LocalProduct[],
  filters: {
    q?: string;
    categories?: string[];
    segments?: string[];
    brands?: string[];
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    dealsOnly?: boolean;
    inStockOnly?: boolean;
    ids?: number[];
  },
): LocalProduct[] {
  return products.filter((product) => {
    if (!product.active) return false;
    if (filters.ids?.length && !filters.ids.includes(product.id)) return false;
    if (filters.q) {
      const term = filters.q.toLowerCase();
      const haystack = [product.name, product.nameEn, product.description, product.descriptionEn, product.category, product.material, product.occasion]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    if (filters.categories?.length && !filters.categories.includes(product.categorySlug)) return false;
    if (filters.brands?.length && !filters.brands.includes(product.material)) return false;
    if (typeof filters.minPrice === "number" && product.price < filters.minPrice) return false;
    if (typeof filters.maxPrice === "number" && product.price > filters.maxPrice) return false;
    if (filters.minRating) return false;
    if (filters.dealsOnly && !(product.salePrice && product.salePrice < product.price)) return false;
    if (filters.inStockOnly && product.stock <= 0) return false;
    return true;
  });
}
