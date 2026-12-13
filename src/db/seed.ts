import { and, eq, sql } from "drizzle-orm";
import { DEFAULT_COLLECTION_IMAGES } from "@/lib/collections";
import { DEFAULT_STORE_SLUG } from "@/lib/paths";
import { hashPassword } from "@/lib/password";
import { ownerPassword } from "@/lib/credentials";
import { db, pool } from "./index";
import { categories, products, promoCodes, reviews, stores, storeUsers } from "./schema";
import {
  DRESS_OWNER_EMAIL,
  DRESS_OWNER_PASSWORD,
  DRESS_PROMOS,
  DRESS_STORE,
  seedDressCatalog,
} from "./seed-dresses";
import { CATEGORIES, PRODUCTS, reviewsForProduct } from "./seed-data";
import { CATEGORY_EN, PRODUCT_EN } from "./seed-data-en";

const SEED_LOCK_ID = 79123;

export const DEMO_OWNER_EMAIL = "owner@jumla.sa";
export const DEMO_OWNER_PASSWORD = process.env.DEMO_OWNER_PASSWORD || "";

const DEMO_BRANDING = {
  name: "متجر تسويق جملة",
  nameEn: "Jumla Wholesale",
  tagline: "كل المنتجات • بسعر الجملة • لكل الطبقات",
  taglineEn: "Everything • Wholesale prices • For everyone",
  whatsapp: "967777627595",
  phone: "777627595",
  email: "care@jumla-store.sa",
  address: "الرياض، حي السلي — مستودعات الجملة",
  announcement: "استخدم الرمز JUMLA10 لخصم 10% على طلبك الأول",
  announcementEn: "Use code JUMLA10 for 10% off your first order",
  heroTitle: "كل المنتجات… بسعر الجملة ولكل الطبقات",
  heroTitleEn: "Everything… at wholesale prices, for everyone",
  heroSubtitle:
    "من الإلكترونيات والأزياء إلى القهوة والعدد — بأسعار تناسب كل ميزانية، وخصم إضافي كلما زادت الكمية.",
  heroSubtitleEn:
    "From electronics and fashion to coffee and tools — priced for every budget, with extra discounts as quantities grow.",
};

async function ensureDefaultStore() {
  const [existing] = await db
    .select()
    .from(stores)
    .where(eq(stores.slug, DEFAULT_STORE_SLUG))
    .limit(1);

  if (!existing) {
    await db
      .insert(stores)
      .values({
        slug: DEFAULT_STORE_SLUG,
        ...DEMO_BRANDING,
        primaryColor: "#1b7a64",
        accentColor: "#e3a53a",
        currency: "SAR",
        heroImage: "/images/hero.jpg",
        collectionImages: DEFAULT_COLLECTION_IMAGES,
        priceMode: "both",
        freeShippingThreshold: 500,
        shippingFee: 35,
      })
      .onConflictDoNothing();
  } else if (!existing.heroTitle && !existing.whatsapp && !existing.phone && !existing.email) {
    // A store migrated from the single-tenant database: fill in the demo
    // branding once. A customised store always has at least one of these set.
    await db.update(stores).set(DEMO_BRANDING).where(eq(stores.id, existing.id));
  }

  const [store] = await db.select().from(stores).where(eq(stores.slug, DEFAULT_STORE_SLUG)).limit(1);

  await db
    .insert(storeUsers)
    .values({
      storeId: store.id,
      email: DEMO_OWNER_EMAIL,
      passwordHash: hashPassword(await ownerPassword("owner@jumla.sa", "DEMO_OWNER_PASSWORD")),
      name: "مالك المتجر",
      role: "owner",
    })
    .onConflictDoNothing();

  await db
    .insert(promoCodes)
    .values([
      { storeId: store.id, code: "JUMLA10", type: "percent", value: 10, minSubtotal: 0 },
      { storeId: store.id, code: "WELCOME50", type: "fixed", value: 50, minSubtotal: 300 },
      { storeId: store.id, code: "BULK15", type: "percent", value: 15, minSubtotal: 2000 },
    ])
    .onConflictDoNothing();

  return store;
}

/** Copies the sample catalogue (categories, products, reviews) into a store. */
export async function seedCatalog(storeId: number): Promise<void> {
  const categoryIds = new Map<string, number>();

  for (const category of CATEGORIES) {
    const english = CATEGORY_EN[category.slug];
    const [row] = await db
      .insert(categories)
      .values({
        storeId,
        slug: category.slug,
        name: category.name,
        nameEn: english?.[0] ?? "",
        description: category.description,
        descriptionEn: english?.[1] ?? "",
        image: category.image,
        icon: category.icon,
        sortOrder: category.sortOrder,
      })
      .onConflictDoNothing()
      .returning({ id: categories.id });
    if (row) categoryIds.set(category.slug, row.id);
  }

  if (categoryIds.size === 0) {
    const existing = await db.select().from(categories).where(eq(categories.storeId, storeId));
    for (const row of existing) categoryIds.set(row.slug, row.id);
  }

  const now = Date.now();
  for (const [index, item] of PRODUCTS.entries()) {
    const categoryId = categoryIds.get(item.category);
    if (!categoryId) continue;

    const english = PRODUCT_EN[item.slug];
    const productReviews = reviewsForProduct(index, item);
    const rating =
      productReviews.reduce((sum, review) => sum + review.rating, 0) /
      Math.max(1, productReviews.length);

    const [inserted] = await db
      .insert(products)
      .values({
        storeId,
        slug: item.slug,
        sku: item.sku,
        name: item.name,
        nameEn: english?.[0] ?? "",
        shortDescription: item.short,
        shortDescriptionEn: english?.[1] ?? "",
        description: item.description,
        descriptionEn: english?.[2] ?? "",
        categoryId,
        brand: item.brand,
        segment: item.segment,
        price: item.price,
        compareAtPrice: item.compareAt ?? null,
        wholesalePrice: Math.round(item.price * 0.88),
        wholesaleMinQty: 10,
        bulkPrice: Math.round(item.price * 0.78),
        bulkMinQty: 50,
        moq: item.moq ?? 1,
        stock: item.stock,
        images: item.images,
        options: item.options ?? [],
        specs: item.specs.map(([label, value]) => ({ label, value })),
        rating: Math.round(rating * 10) / 10,
        reviewCount: productReviews.length,
        soldCount: item.sold,
        isFeatured: Boolean(item.featured),
        isDeal: Boolean(item.deal),
        isActive: true,
        badge: item.badge ?? null,
        createdAt: new Date(now - item.daysAgo * 86_400_000),
      })
      .onConflictDoNothing()
      .returning({ id: products.id });

    if (!inserted) continue;

    await db.insert(reviews).values(
      productReviews.map((review) => ({
        storeId,
        productId: inserted.id,
        authorName: review.name,
        authorCity: review.city,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        verified: true,
        helpfulCount: (index * 3 + review.daysAgo) % 14,
        createdAt: new Date(now - review.daysAgo * 86_400_000),
      })),
    );
  }
}

/** Fills English fields for a catalogue that was created before localisation existed. */
async function backfillEnglish(storeId: number): Promise<void> {
  for (const [slug, english] of Object.entries(CATEGORY_EN)) {
    await db
      .update(categories)
      .set({ nameEn: english[0], descriptionEn: english[1] })
      .where(and(eq(categories.storeId, storeId), eq(categories.slug, slug), eq(categories.nameEn, "")));
  }
  for (const [slug, english] of Object.entries(PRODUCT_EN)) {
    await db
      .update(products)
      .set({ nameEn: english[0], shortDescriptionEn: english[1], descriptionEn: english[2] })
      .where(and(eq(products.storeId, storeId), eq(products.slug, slug), eq(products.nameEn, "")));
  }
}

/** Demo store #2: a dress boutique with its own owner, branding and catalogue. */
async function ensureDressStore(): Promise<void> {
  const [existing] = await db
    .select({ id: stores.id })
    .from(stores)
    .where(eq(stores.slug, DRESS_STORE.slug))
    .limit(1);
  if (existing) return;

  const [store] = await db.insert(stores).values(DRESS_STORE).onConflictDoNothing().returning();
  if (!store) return;

  await db.insert(storeUsers).values({
    storeId: store.id,
    email: DRESS_OWNER_EMAIL,
    passwordHash: hashPassword(await ownerPassword("owner@dresses.sa", "DRESS_OWNER_PASSWORD")),
    name: "مالكة المتجر",
    role: "owner",
  });
  await db
    .insert(promoCodes)
    .values(DRESS_PROMOS.map((promo) => ({ storeId: store.id, ...promo })))
    .onConflictDoNothing();
  await seedDressCatalog(store.id);
}

export async function seedDatabase(): Promise<void> {
  const client = await pool.connect();
  try {
    // Serialise concurrent first-boot requests so the catalogue is seeded once.
    await client.query("SELECT pg_advisory_lock($1)", [SEED_LOCK_ID]);
    const store = await ensureDefaultStore();
    await ensureDressStore();
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(products)
      .where(eq(products.storeId, store.id));
    if (count === 0) await seedCatalog(store.id);
    else await backfillEnglish(store.id);
  } finally {
    await client.query("SELECT pg_advisory_unlock($1)", [SEED_LOCK_ID]).catch(() => undefined);
    client.release();
  }
}

export type CreateStoreInput = {
  name: string;
  nameEn?: string;
  slug: string;
  ownerEmail: string;
  ownerPassword: string;
  seedSample: boolean;
};

/** Creates a new tenant with its owner account. Used by the platform admin. */
export async function createStore(input: CreateStoreInput) {
  const slug = input.slug.trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/.test(slug)) throw new Error("INVALID_SLUG");

  const [existing] = await db.select({ id: stores.id }).from(stores).where(eq(stores.slug, slug)).limit(1);
  if (existing) throw new Error("SLUG_TAKEN");

  const [store] = await db
    .insert(stores)
    .values({
      slug,
      name: input.name.trim(),
      nameEn: (input.nameEn ?? "").trim(),
      heroImage: "/images/hero.jpg",
      collectionImages: DEFAULT_COLLECTION_IMAGES,
      priceMode: "both",
      currency: "SAR",
    })
    .returning();

  await db.insert(storeUsers).values({
    storeId: store.id,
    email: input.ownerEmail.trim().toLowerCase(),
    passwordHash: hashPassword(input.ownerPassword),
    name: "Owner",
    role: "owner",
  });

  if (input.seedSample) await seedCatalog(store.id);
  return store;
}
