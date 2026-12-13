import {
  boolean,
  doublePrecision,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { ProductOption, ProductSpec } from "@/lib/pricing";

// ---------------------------------------------------------------------------
// Tenants
// ---------------------------------------------------------------------------

export const stores = pgTable("stores", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  nameEn: text("name_en").notNull().default(""),
  tagline: text("tagline").notNull().default(""),
  taglineEn: text("tagline_en").notNull().default(""),
  logo: text("logo").notNull().default(""),
  primaryColor: text("primary_color").notNull().default("#1b7a64"),
  accentColor: text("accent_color").notNull().default("#e3a53a"),
  currency: text("currency").notNull().default("SAR"),
  whatsapp: text("whatsapp").notNull().default(""),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  address: text("address").notNull().default(""),
  instagram: text("instagram").notNull().default(""),
  facebook: text("facebook").notNull().default(""),
  tiktok: text("tiktok").notNull().default(""),
  snapchat: text("snapchat").notNull().default(""),
  xTwitter: text("x_twitter").notNull().default(""),
  announcement: text("announcement").notNull().default(""),
  announcementEn: text("announcement_en").notNull().default(""),
  heroTitle: text("hero_title").notNull().default(""),
  heroTitleEn: text("hero_title_en").notNull().default(""),
  heroSubtitle: text("hero_subtitle").notNull().default(""),
  heroSubtitleEn: text("hero_subtitle_en").notNull().default(""),
  heroImage: text("hero_image").notNull().default(""),
  collectionImages: jsonb("collection_images").$type<Record<string, string>>().notNull().default({}),
  priceMode: text("price_mode").notNull().default("both"),
  freeShippingThreshold: doublePrecision("free_shipping_threshold").notNull().default(500),
  shippingFee: doublePrecision("shipping_fee").notNull().default(35),
  customDomain: text("custom_domain").unique(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const platformSettings = pgTable("platform_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const platformSessions = pgTable("platform_sessions", {
  token: text("token").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const storeUsers = pgTable(
  "store_users",
  {
    id: serial("id").primaryKey(),
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    name: text("name").notNull().default(""),
    role: text("role").notNull().default("owner"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("store_users_store_email_idx").on(table.storeId, table.email)],
);

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  token: text("token").notNull().unique(),
  userId: integer("user_id")
    .notNull()
    .references(() => storeUsers.id, { onDelete: "cascade" }),
  storeId: integer("store_id")
    .notNull()
    .references(() => stores.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const promoCodes = pgTable(
  "promo_codes",
  {
    id: serial("id").primaryKey(),
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    type: text("type").notNull().default("percent"),
    value: doublePrecision("value").notNull(),
    minSubtotal: doublePrecision("min_subtotal").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("promo_codes_store_code_idx").on(table.storeId, table.code)],
);

// ---------------------------------------------------------------------------
// Catalogue (every row belongs to exactly one store)
// ---------------------------------------------------------------------------

export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    nameEn: text("name_en").notNull().default(""),
    description: text("description").notNull().default(""),
    descriptionEn: text("description_en").notNull().default(""),
    image: text("image").notNull(),
    icon: text("icon").notNull().default("Package"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    uniqueIndex("categories_store_slug_idx").on(table.storeId, table.slug),
  ],
);

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    sku: text("sku").notNull(),
    name: text("name").notNull(),
    nameEn: text("name_en").notNull().default(""),
    shortDescription: text("short_description").notNull(),
    shortDescriptionEn: text("short_description_en").notNull().default(""),
    description: text("description").notNull(),
    descriptionEn: text("description_en").notNull().default(""),
    categoryId: integer("category_id").notNull(),
    brand: text("brand").notNull(),
    segment: text("segment").notNull(),
    price: doublePrecision("price").notNull(),
    compareAtPrice: doublePrecision("compare_at_price"),
    wholesalePrice: doublePrecision("wholesale_price"),
    wholesaleMinQty: integer("wholesale_min_qty").notNull().default(10),
    bulkPrice: doublePrecision("bulk_price"),
    bulkMinQty: integer("bulk_min_qty").notNull().default(50),
    moq: integer("moq").notNull().default(1),
    stock: integer("stock").notNull().default(0),
    images: jsonb("images").$type<string[]>().notNull(),
    options: jsonb("options").$type<ProductOption[]>().notNull().default([]),
    specs: jsonb("specs").$type<ProductSpec[]>().notNull().default([]),
    rating: doublePrecision("rating").notNull().default(0),
    reviewCount: integer("review_count").notNull().default(0),
    soldCount: integer("sold_count").notNull().default(0),
    isFeatured: boolean("is_featured").notNull().default(false),
    isDeal: boolean("is_deal").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    badge: text("badge"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("products_store_slug_idx").on(table.storeId, table.slug),
    index("products_store_category_idx").on(table.storeId, table.categoryId),
    index("products_store_segment_idx").on(table.storeId, table.segment),
    foreignKey({
      name: "products_store_category_fk",
      columns: [table.storeId, table.categoryId],
      foreignColumns: [categories.storeId, categories.id],
    }).onDelete("cascade"),
  ],
);

export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    productId: integer("product_id").notNull(),
    authorName: text("author_name").notNull(),
    authorCity: text("author_city").notNull().default(""),
    rating: integer("rating").notNull(),
    title: text("title").notNull(),
    comment: text("comment").notNull(),
    verified: boolean("verified").notNull().default(true),
    helpfulCount: integer("helpful_count").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("reviews_store_product_idx").on(table.storeId, table.productId),
    foreignKey({
      name: "reviews_store_product_fk",
      columns: [table.storeId, table.productId],
      foreignColumns: [products.storeId, products.id],
    }).onDelete("cascade"),
  ],
);

// ---------------------------------------------------------------------------
// Orders & carts
// ---------------------------------------------------------------------------

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    orderNumber: text("order_number").notNull(),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    email: text("email").notNull().default(""),
    city: text("city").notNull(),
    address: text("address").notNull(),
    notes: text("notes").notNull().default(""),
    paymentMethod: text("payment_method").notNull(),
    promoCode: text("promo_code"),
    subtotal: doublePrecision("subtotal").notNull(),
    discount: doublePrecision("discount").notNull().default(0),
    shipping: doublePrecision("shipping").notNull().default(0),
    total: doublePrecision("total").notNull(),
    itemsCount: integer("items_count").notNull().default(0),
    status: text("status").notNull().default("confirmed"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("orders_store_number_idx").on(table.storeId, table.orderNumber),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    orderId: integer("order_id").notNull(),
    productId: integer("product_id"),
    productSlug: text("product_slug").notNull(),
    productName: text("product_name").notNull(),
    productImage: text("product_image").notNull(),
    options: jsonb("options").$type<Record<string, string>>().notNull().default({}),
    unitPrice: doublePrecision("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotal: doublePrecision("line_total").notNull(),
  },
  (table) => [
    index("order_items_store_order_idx").on(table.storeId, table.orderId),
    foreignKey({
      name: "order_items_store_order_fk",
      columns: [table.storeId, table.orderId],
      foreignColumns: [orders.storeId, orders.id],
    }).onDelete("cascade"),
  ],
);

export const carts = pgTable(
  "carts",
  {
    id: serial("id").primaryKey(),
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    sessionId: text("session_id").notNull(),
    items: jsonb("items")
      .$type<{ productId: number; quantity: number; options: Record<string, string> }[]>()
      .notNull()
      .default([]),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("carts_store_session_idx").on(table.storeId, table.sessionId)],
);
