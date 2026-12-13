import { and, asc, desc, eq, gte, ilike, inArray, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { categories, orders, products, reviews } from "@/db/schema";
import { PER_PAGE, type ProductFilters, type SortKey } from "./filters";
import { orderMinimum, tiersFor, type PriceMode } from "./pricing";
import {
  listLocalProducts,
  localEnabled,
  matchesLocalFilters,
  presentLocalProduct,
} from "./local-products";
import type { Category, Order, Product, ProductWithCategory, Review, StoreRef } from "./types";
import { JSON_MODE } from "./runtime";
import { hydrate, jsonDb, pricingMode } from "./json-db";

/** Additive merge of the standalone /admin JSON catalogue. No storefront UI changes. */
async function withLocalProducts(
  store: StoreRef,
  storeSlug: string | undefined,
  base: Awaited<ReturnType<typeof dbSelectProducts>>,
  filters: ProductFilters,
): Promise<typeof base> {
  if (!localEnabled() || !storeSlug) return base;
  const locals = await listLocalProducts(storeSlug);
  if (locals.length === 0) return base;

  const matched = matchesLocalFilters(locals, filters).map((product) =>
    presentLocalProduct(product, store.id, modeOf(store)),
  );
  if (matched.length === 0) return base;

  const all = [...base.items, ...matched];
  const sorted = all.sort((left, right) => sortLocal(left, right, filters.sort));
  const page = base.page;
  const start = (page - 1) * base.perPage;
  const categoryFacets = [...base.facets.categories];
  for (const product of matched) {
    if (!categoryFacets.some((entry) => entry.slug === product.category.slug)) {
      categoryFacets.push({
        slug: product.category.slug,
        name: product.category.name,
        nameEn: product.category.nameEn,
        count: 1,
      });
    }
  }

  return {
    items: sorted.slice(start, start + base.perPage),
    total: all.length,
    page,
    perPage: base.perPage,
    pageCount: Math.max(1, Math.ceil(all.length / base.perPage)),
    facets: { ...base.facets, categories: categoryFacets },
  };
}

function sortLocal(a: ProductWithCategory, b: ProductWithCategory, sort?: SortKey): number {
  switch (sort) {
    case "price-asc":
      return a.price - b.price;
    case "price-desc":
      return b.price - a.price;
    case "rating":
      return b.rating - a.rating;
    case "newest":
      return b.createdAt.getTime() - a.createdAt.getTime();
    case "discount":
      return (b.compareAtPrice ?? b.price) - (a.compareAtPrice ?? a.price);
    default:
      return b.id - a.id;
  }
}

// Type anchor only: describes the existing getProducts result shape.
declare function dbSelectProducts(): Promise<{
  items: ProductWithCategory[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
  facets: {
    categories: { slug: string; name: string; nameEn: string; count: number }[];
    brands: { brand: string; count: number }[];
    segments: { segment: string; count: number }[];
  };
}>;

type FacetDimension = "category" | "segment" | "brand";

function modeOf(store: StoreRef): PriceMode {
  return store.priceMode === "retail" || store.priceMode === "wholesale" ? store.priceMode : "both";
}

/** Adds computed price tiers (and the effective minimum order) for shoppers. */
export function presentProduct(
  product: Product,
  category: Category,
  store: StoreRef,
): ProductWithCategory {
  const mode = modeOf(store);
  const tiers = tiersFor(product, mode);
  return { ...product, category, tiers, moq: orderMinimum(product.moq, tiers, mode) };
}

function whereFor(store: StoreRef, filters: ProductFilters, omit?: FacetDimension): SQL {
  const conditions: SQL[] = [eq(products.storeId, store.id), eq(products.isActive, true)];

  if (filters.q) {
    const pattern = `%${filters.q}%`;
    const search = or(
      ilike(products.name, pattern),
      ilike(products.nameEn, pattern),
      ilike(products.shortDescription, pattern),
      ilike(products.shortDescriptionEn, pattern),
      ilike(products.brand, pattern),
      ilike(products.description, pattern),
      ilike(categories.name, pattern),
      ilike(categories.nameEn, pattern),
    );
    if (search) conditions.push(search);
  }
  if (filters.ids?.length) conditions.push(inArray(products.id, filters.ids));
  if (filters.categories?.length && omit !== "category") {
    conditions.push(inArray(categories.slug, filters.categories));
  }
  if (filters.segments?.length && omit !== "segment") {
    conditions.push(inArray(products.segment, filters.segments));
  }
  if (filters.brands?.length && omit !== "brand") {
    conditions.push(inArray(products.brand, filters.brands));
  }
  if (typeof filters.minPrice === "number") conditions.push(gte(products.price, filters.minPrice));
  if (typeof filters.maxPrice === "number") conditions.push(lte(products.price, filters.maxPrice));
  if (filters.minRating) conditions.push(gte(products.rating, filters.minRating));
  if (filters.dealsOnly) conditions.push(eq(products.isDeal, true));
  if (filters.inStockOnly) conditions.push(sql`${products.stock} > 0`);

  return and(...conditions) as SQL;
}

function orderFor(sort?: SortKey) {
  switch (sort) {
    case "price-asc":
      return [asc(products.price), desc(products.soldCount)];
    case "price-desc":
      return [desc(products.price), desc(products.soldCount)];
    case "rating":
      return [desc(products.rating), desc(products.reviewCount)];
    case "newest":
      return [desc(products.createdAt), desc(products.id)];
    case "discount":
      return [
        desc(
          sql`coalesce((${products.compareAtPrice} - ${products.price}) / nullif(${products.compareAtPrice}, 0), 0)`,
        ),
        desc(products.soldCount),
      ];
    default:
      return [desc(products.soldCount), desc(products.id)];
  }
}

const joined = () =>
  db
    .select({ product: products, category: categories })
    .from(products)
    .innerJoin(
      categories,
      and(eq(products.categoryId, categories.id), eq(categories.storeId, products.storeId)),
    );

// ---------------------------------------------------------------------------
// Storefront
// ---------------------------------------------------------------------------

export async function getCategories(storeId: number): Promise<Category[]> {
  if (JSON_MODE) return (await jsonDb.categories(storeId)) as unknown as Category[];
  await ensureDatabaseReady();
  return db.select().from(categories).where(eq(categories.storeId, storeId)).orderBy(asc(categories.sortOrder));
}

export async function getProducts(
  store: StoreRef,
  filters: ProductFilters = {},
  storeSlug?: string,
) {
  if (JSON_MODE) return jsonProducts(store, filters);
  await ensureDatabaseReady();

  const perPage = filters.perPage ?? PER_PAGE;
  const page = Math.max(1, filters.page ?? 1);
  const where = whereFor(store, filters);
  const facetJoin = and(
    eq(products.categoryId, categories.id),
    eq(categories.storeId, products.storeId),
  );

  const [rows, countRows, categoryFacets, brandFacets, segmentFacets] = await Promise.all([
    joined()
      .where(where)
      .orderBy(...orderFor(filters.sort))
      .limit(perPage)
      .offset((page - 1) * perPage),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(products)
      .innerJoin(categories, facetJoin)
      .where(where),
    db
      .select({
        slug: categories.slug,
        name: categories.name,
        nameEn: categories.nameEn,
        count: sql<number>`count(*)::int`,
      })
      .from(products)
      .innerJoin(categories, facetJoin)
      .where(whereFor(store, filters, "category"))
      .groupBy(categories.slug, categories.name, categories.nameEn, categories.sortOrder)
      .orderBy(asc(categories.sortOrder)),
    db
      .select({ brand: products.brand, count: sql<number>`count(*)::int` })
      .from(products)
      .innerJoin(categories, facetJoin)
      .where(whereFor(store, filters, "brand"))
      .groupBy(products.brand)
      .orderBy(desc(sql`count(*)`), asc(products.brand)),
    db
      .select({ segment: products.segment, count: sql<number>`count(*)::int` })
      .from(products)
      .innerJoin(categories, facetJoin)
      .where(whereFor(store, filters, "segment"))
      .groupBy(products.segment),
  ]);

  const total = countRows[0]?.count ?? 0;

  const result = {
    items: rows.map((row) => presentProduct(row.product, row.category, store)),
    total,
    page,
    perPage,
    pageCount: Math.max(1, Math.ceil(total / perPage)),
    facets: { categories: categoryFacets, brands: brandFacets, segments: segmentFacets },
  };

  return withLocalProducts(store, storeSlug, result, filters);
}

export async function getProductBySlug(
  store: StoreRef,
  slug: string,
  storeSlug?: string,
): Promise<ProductWithCategory | null> {
  if (JSON_MODE) {
    const [categories, product] = await Promise.all([
      jsonDb.categories(store.id),
      jsonDb.product(store.id, slug),
    ]);
    if (!product) return null;
    const category = categories.find((entry) => entry.id === product.categoryId) ?? categories[0];
    if (!category) return null;
    return presentProduct(hydrate(product) as Product, hydrate(category) as Category, store);
  }
  await ensureDatabaseReady();
  const rows = await joined()
    .where(and(eq(products.storeId, store.id), eq(products.slug, slug), eq(products.isActive, true)))
    .limit(1);
  if (rows[0]) return presentProduct(rows[0].product, rows[0].category, store);

  if (localEnabled() && storeSlug) {
    const { findLocalBySlug } = await import("./local-products");
    const local = await findLocalBySlug(storeSlug, slug);
    if (local) return presentLocalProduct(local, store.id, modeOf(store));
  }
  return null;
}

export async function getProductReviews(storeId: number, productId: number): Promise<Review[]> {
  if (JSON_MODE) return jsonDb.reviews(storeId, productId) as unknown as Review[];
  await ensureDatabaseReady();
  return db
    .select()
    .from(reviews)
    .where(and(eq(reviews.storeId, storeId), eq(reviews.productId, productId)))
    .orderBy(desc(reviews.createdAt), desc(reviews.id));
}

export async function getRelatedProducts(
  store: StoreRef,
  product: ProductWithCategory,
  limit = 4,
  storeSlug?: string,
): Promise<ProductWithCategory[]> {
  if (JSON_MODE) {
    const [all, categories] = await Promise.all([
      jsonDb.products(store.id),
      jsonDb.categories(store.id),
    ]);
    return all
      .filter((entry) => entry.categoryId === product.categoryId && entry.id !== product.id)
      .sort((a, b) => Number(b.soldCount ?? 0) - Number(a.soldCount ?? 0))
      .slice(0, limit)
      .map((entry) => {
        const category = categories.find((item) => item.id === entry.categoryId) ?? categories[0];
        return presentProduct(hydrate(entry) as Product, hydrate(category) as Category, store);
      });
  }
  await ensureDatabaseReady();
  const rows = await joined()
    .where(
      and(
        eq(products.storeId, store.id),
        eq(products.categoryId, product.categoryId),
        ne(products.id, product.id),
        eq(products.isActive, true),
      ),
    )
    .orderBy(desc(products.soldCount))
    .limit(limit);
  const related = rows.map((row) => presentProduct(row.product, row.category, store));
  if (localEnabled() && storeSlug) {
    const locals = await listLocalProducts(storeSlug);
    related.push(
      ...locals
        .filter((entry) => entry.active && entry.categorySlug === product.category.slug)
        .slice(0, limit - related.length)
        .map((entry) => presentLocalProduct(entry, store.id, modeOf(store))),
    );
  }
  return related.slice(0, limit);
}

export async function getHomeData(store: StoreRef) {
  if (JSON_MODE) return jsonHomeData(store);
  await ensureDatabaseReady();

  const [categoryRows, deals, popular, topRated, newest, statsRows, testimonials] = await Promise.all([
    getCategories(store.id),
    getProducts(store, { dealsOnly: true, perPage: 6, sort: "discount" }, store.slug),
    getProducts(store, { sort: "popular", perPage: 8 }, store.slug),
    getProducts(store, { sort: "rating", perPage: 8 }, store.slug),
    getProducts(store, { sort: "newest", perPage: 8 }, store.slug),
    db
      .select({
        products: sql<number>`count(*)::int`,
        reviews: sql<number>`coalesce(sum(${products.reviewCount}), 0)::int`,
        average: sql<number>`coalesce(avg(${products.rating}), 0)::float`,
        sold: sql<number>`coalesce(sum(${products.soldCount}), 0)::int`,
      })
      .from(products)
      .where(and(eq(products.storeId, store.id), eq(products.isActive, true))),
    db
      .select({
        id: reviews.id,
        authorName: reviews.authorName,
        authorCity: reviews.authorCity,
        rating: reviews.rating,
        title: reviews.title,
        comment: reviews.comment,
        productName: products.name,
        productNameEn: products.nameEn,
        productSlug: products.slug,
      })
      .from(reviews)
      .innerJoin(
        products,
        and(eq(reviews.productId, products.id), eq(products.storeId, reviews.storeId)),
      )
      .where(eq(reviews.storeId, store.id))
      .orderBy(desc(reviews.helpfulCount))
      .limit(3),
  ]);

  return {
    categories: categoryRows,
    deals: deals.items,
    popular: popular.items,
    topRated: topRated.items,
    newest: newest.items,
    stats: statsRows[0] ?? { products: 0, reviews: 0, average: 0, sold: 0 },
    testimonials,
  };
}

async function jsonProducts(store: StoreRef, filters: ProductFilters) {
  const [all, categories] = await Promise.all([
    jsonDb.products(store.id),
    jsonDb.categories(store.id),
  ]);
  const categoryById = new Map<number, (typeof categories)[number]>(
    categories.map((entry) => [Number(entry.id), entry]),
  );
  const items = all.map((row) => {
    const category = categoryById.get(Number(row.categoryId)) ?? categories[0];
    return presentProduct(hydrate(row) as Product, hydrate(category) as Category, store);
  });

  const filtered = items.filter((product) => {
    if (filters.ids?.length && !filters.ids.includes(product.id)) return false;
    if (filters.q) {
      const needle = filters.q.toLowerCase();
      const hay = [
        product.name,
        product.nameEn,
        product.shortDescription,
        product.shortDescriptionEn,
        product.brand,
        product.category.name,
        product.category.nameEn,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    if (filters.categories?.length && !filters.categories.includes(product.category.slug)) return false;
    if (filters.segments?.length && !filters.segments.includes(product.segment)) return false;
    if (filters.brands?.length && !filters.brands.includes(product.brand)) return false;
    if (typeof filters.minPrice === "number" && product.price < filters.minPrice) return false;
    if (typeof filters.maxPrice === "number" && product.price > filters.maxPrice) return false;
    if (filters.minRating && product.rating < filters.minRating) return false;
    if (filters.dealsOnly && !product.isDeal) return false;
    if (filters.inStockOnly && product.stock <= 0) return false;
    return true;
  });

  filtered.sort((left, right) => sortLocal(left, right, filters.sort));
  const perPage = filters.perPage ?? PER_PAGE;
  const page = Math.max(1, filters.page ?? 1);
  const start = (page - 1) * perPage;

  const result = {
    items: filtered.slice(start, start + perPage),
    total: filtered.length,
    page,
    perPage,
    pageCount: Math.max(1, Math.ceil(filtered.length / perPage)),
    facets: {
      categories: categories.map((entry) => ({
        slug: String(entry.slug),
        name: String(entry.name),
        nameEn: String(entry.nameEn ?? ""),
        count: filtered.filter((product) => product.categoryId === entry.id).length,
      })),
      brands: [...new Set(filtered.map((product) => product.brand))].map((brand) => ({
        brand,
        count: filtered.filter((product) => product.brand === brand).length,
      })),
      segments: [...new Set(filtered.map((product) => product.segment))].map((segment) => ({
        segment,
        count: filtered.filter((product) => product.segment === segment).length,
      })),
    },
  };

  return withLocalProducts(store, store.slug, result, filters);
}

async function jsonHomeData(store: StoreRef) {
  const [categoryRows, deals, popular, topRated, newest, all, reviews] = await Promise.all([
    getCategories(store.id),
    jsonProducts(store, { dealsOnly: true, perPage: 6, sort: "discount" }),
    jsonProducts(store, { sort: "popular", perPage: 8 }),
    jsonProducts(store, { sort: "rating", perPage: 8 }),
    jsonProducts(store, { sort: "newest", perPage: 8 }),
    jsonDb.products(store.id),
    (async () => (await jsonDb.reviews(store.id)) as unknown as {
      id: number;
      productId: number;
      rating: number;
      title: string;
      comment: string;
      authorName: string;
      authorCity: string;
      helpfulCount: number;
      createdAt: Date;
    }[])(),
  ]);

  return {
    categories: categoryRows,
    deals: deals.items,
    popular: popular.items,
    topRated: topRated.items,
    newest: newest.items,
    stats: {
      products: all.length,
      reviews: all.reduce((sum, row) => sum + Number(row.reviewCount ?? 0), 0),
      average: all.length
        ? all.reduce((sum, row) => sum + Number(row.rating ?? 0), 0) / all.length
        : 0,
      sold: all.reduce((sum, row) => sum + Number(row.soldCount ?? 0), 0),
    },
    testimonials: [...reviews]
      .sort((a, b) => Number(b.helpfulCount ?? 0) - Number(a.helpfulCount ?? 0))
      .slice(0, 3)
      .map((review) => {
        const product = all.find((entry) => Number(entry.id) === review.productId);
        return {
          ...review,
          productName: String(product?.name ?? ""),
          productNameEn: String(product?.nameEn ?? ""),
          productSlug: String(product?.slug ?? ""),
        };
      }),
  };
}

// ---------------------------------------------------------------------------
// Merchant admin (always scoped by storeId)
// ---------------------------------------------------------------------------

export async function getAdminOverview(storeId: number) {
  if (JSON_MODE) {
    const [products, orders] = await Promise.all([
      jsonDb.products(storeId),
      jsonDb.orders(storeId),
    ]);
    return {
      products: { total: products.length, active: products.length },
      orders: {
        total: orders.length,
        revenue: orders.reduce((sum, row) => sum + Number(row.total ?? 0), 0),
        pending: orders.filter((row) => ["confirmed", "processing"].includes(String(row.status))).length,
      },
      recentOrders: orders.slice(0, 6) as unknown as Order[],
      lowStock: products.filter((row) => Number(row.stock ?? 0) <= 20).slice(0, 6) as unknown as Product[],
    };
  }
  await ensureDatabaseReady();
  const [productStats, orderStats, recentOrders, lowStock] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        active: sql<number>`count(*) filter (where ${products.isActive})::int`,
      })
      .from(products)
      .where(eq(products.storeId, storeId)),
    db
      .select({
        total: sql<number>`count(*)::int`,
        revenue: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} <> 'cancelled'), 0)::float`,
        pending: sql<number>`count(*) filter (where ${orders.status} in ('confirmed', 'processing'))::int`,
      })
      .from(orders)
      .where(eq(orders.storeId, storeId)),
    db
      .select()
      .from(orders)
      .where(eq(orders.storeId, storeId))
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(6),
    db
      .select()
      .from(products)
      .where(and(eq(products.storeId, storeId), lte(products.stock, 20)))
      .orderBy(asc(products.stock))
      .limit(6),
  ]);

  return {
    products: productStats[0] ?? { total: 0, active: 0 },
    orders: orderStats[0] ?? { total: 0, revenue: 0, pending: 0 },
    recentOrders,
    lowStock,
  };
}

export async function getAdminProducts(storeId: number, query?: string) {
  if (JSON_MODE) {
    const [all, categories] = await Promise.all([jsonDb.products(storeId), jsonDb.categories(storeId)]);
    const term = query?.trim().toLowerCase();
    return all
      .filter((row) => {
        if (!term) return true;
        return [row.name, row.nameEn, row.sku].join(" ").toLowerCase().includes(term);
      })
      .map((row) => {
        const category = categories.find((entry) => entry.id === row.categoryId) ?? categories[0];
        return { ...row, category } as unknown as Product & { category: Category };
      });
  }
  await ensureDatabaseReady();
  const conditions: SQL[] = [eq(products.storeId, storeId)];
  if (query?.trim()) {
    const pattern = `%${query.trim()}%`;
    const search = or(
      ilike(products.name, pattern),
      ilike(products.nameEn, pattern),
      ilike(products.sku, pattern),
    );
    if (search) conditions.push(search);
  }
  const rows = await joined()
    .where(and(...conditions))
    .orderBy(desc(products.createdAt), desc(products.id))
    .limit(200);
  return rows.map((row) => ({ ...row.product, category: row.category }));
}

export async function getAdminProduct(storeId: number, productId: number) {
  if (JSON_MODE) {
    const [product, categories] = await Promise.all([
      jsonDb.productById(storeId, productId),
      jsonDb.categories(storeId),
    ]);
    if (!product) return null;
    const category = categories.find((entry) => entry.id === product.categoryId) ?? categories[0];
    return { ...product, category } as unknown as Product & { category: Category };
  }
  await ensureDatabaseReady();
  const rows = await joined()
    .where(and(eq(products.storeId, storeId), eq(products.id, productId)))
    .limit(1);
  return rows[0] ? { ...rows[0].product, category: rows[0].category } : null;
}

export async function getAdminCategories(storeId: number) {
  if (JSON_MODE) {
    const [categories, products] = await Promise.all([
      jsonDb.categories(storeId),
      jsonDb.products(storeId),
    ]);
    return categories.map((category) => ({
      id: Number(category.id),
      slug: String(category.slug),
      name: String(category.name),
      nameEn: String(category.nameEn ?? ""),
      description: String(category.description ?? ""),
      descriptionEn: String(category.descriptionEn ?? ""),
      image: String(category.image ?? ""),
      sortOrder: Number(category.sortOrder ?? 0),
      products: products.filter((product) => product.categoryId === category.id).length,
    }));
  }
  await ensureDatabaseReady();
  return db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      nameEn: categories.nameEn,
      description: categories.description,
      descriptionEn: categories.descriptionEn,
      image: categories.image,
      sortOrder: categories.sortOrder,
      products: sql<number>`count(${products.id})::int`,
    })
    .from(categories)
    .leftJoin(products, and(eq(products.categoryId, categories.id), eq(products.storeId, storeId)))
    .where(eq(categories.storeId, storeId))
    .groupBy(categories.id)
    .orderBy(asc(categories.sortOrder), asc(categories.id));
}
