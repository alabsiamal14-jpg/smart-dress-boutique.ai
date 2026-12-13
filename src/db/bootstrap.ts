import type { PoolClient } from "pg";
import { DEFAULT_STORE_SLUG } from "@/lib/paths";
import { pool } from "./index";
import { seedDatabase } from "./seed";

// Final schema. Mirrors src/db/schema.ts and is safe to run on every boot.
const DDL = `
CREATE TABLE IF NOT EXISTS stores (
  id serial PRIMARY KEY,
  slug text NOT NULL CONSTRAINT stores_slug_unique UNIQUE,
  name text NOT NULL,
  name_en text NOT NULL DEFAULT '',
  tagline text NOT NULL DEFAULT '',
  tagline_en text NOT NULL DEFAULT '',
  logo text NOT NULL DEFAULT '',
  primary_color text NOT NULL DEFAULT '#1b7a64',
  accent_color text NOT NULL DEFAULT '#e3a53a',
  currency text NOT NULL DEFAULT 'SAR',
  whatsapp text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  instagram text NOT NULL DEFAULT '',
  facebook text NOT NULL DEFAULT '',
  tiktok text NOT NULL DEFAULT '',
  snapchat text NOT NULL DEFAULT '',
  x_twitter text NOT NULL DEFAULT '',
  announcement text NOT NULL DEFAULT '',
  announcement_en text NOT NULL DEFAULT '',
  hero_title text NOT NULL DEFAULT '',
  hero_title_en text NOT NULL DEFAULT '',
  hero_subtitle text NOT NULL DEFAULT '',
  hero_subtitle_en text NOT NULL DEFAULT '',
  hero_image text NOT NULL DEFAULT '',
  collection_images jsonb NOT NULL DEFAULT '{}'::jsonb,
  price_mode text NOT NULL DEFAULT 'both',
  free_shipping_threshold double precision NOT NULL DEFAULT 500,
  shipping_fee double precision NOT NULL DEFAULT 35,
  custom_domain text CONSTRAINT stores_custom_domain_unique UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS platform_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS platform_sessions (
  token text PRIMARY KEY,
  expires_at timestamp NOT NULL,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS store_users (
  id serial PRIMARY KEY,
  store_id integer NOT NULL CONSTRAINT store_users_store_id_stores_id_fk REFERENCES stores(id) ON DELETE CASCADE,
  email text NOT NULL,
  password_hash text NOT NULL,
  name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'owner',
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id serial PRIMARY KEY,
  token text NOT NULL CONSTRAINT sessions_token_unique UNIQUE,
  user_id integer NOT NULL CONSTRAINT sessions_user_id_store_users_id_fk REFERENCES store_users(id) ON DELETE CASCADE,
  store_id integer NOT NULL CONSTRAINT sessions_store_id_stores_id_fk REFERENCES stores(id) ON DELETE CASCADE,
  expires_at timestamp NOT NULL,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS promo_codes (
  id serial PRIMARY KEY,
  store_id integer NOT NULL CONSTRAINT promo_codes_store_id_stores_id_fk REFERENCES stores(id) ON DELETE CASCADE,
  code text NOT NULL,
  type text NOT NULL DEFAULT 'percent',
  value double precision NOT NULL,
  min_subtotal double precision NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id serial PRIMARY KEY,
  store_id integer NOT NULL CONSTRAINT categories_store_id_stores_id_fk REFERENCES stores(id) ON DELETE CASCADE,
  slug text NOT NULL,
  name text NOT NULL,
  name_en text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  image text NOT NULL,
  icon text NOT NULL DEFAULT 'Package',
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id serial PRIMARY KEY,
  store_id integer NOT NULL CONSTRAINT products_store_id_stores_id_fk REFERENCES stores(id) ON DELETE CASCADE,
  slug text NOT NULL,
  sku text NOT NULL,
  name text NOT NULL,
  name_en text NOT NULL DEFAULT '',
  short_description text NOT NULL,
  short_description_en text NOT NULL DEFAULT '',
  description text NOT NULL,
  description_en text NOT NULL DEFAULT '',
  category_id integer NOT NULL,
  brand text NOT NULL,
  segment text NOT NULL,
  price double precision NOT NULL,
  compare_at_price double precision,
  wholesale_price double precision,
  wholesale_min_qty integer NOT NULL DEFAULT 10,
  bulk_price double precision,
  bulk_min_qty integer NOT NULL DEFAULT 50,
  moq integer NOT NULL DEFAULT 1,
  stock integer NOT NULL DEFAULT 0,
  images jsonb NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  specs jsonb NOT NULL DEFAULT '[]'::jsonb,
  rating double precision NOT NULL DEFAULT 0,
  review_count integer NOT NULL DEFAULT 0,
  sold_count integer NOT NULL DEFAULT 0,
  is_featured boolean NOT NULL DEFAULT false,
  is_deal boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  badge text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reviews (
  id serial PRIMARY KEY,
  store_id integer NOT NULL CONSTRAINT reviews_store_id_stores_id_fk REFERENCES stores(id) ON DELETE CASCADE,
  product_id integer NOT NULL,
  author_name text NOT NULL,
  author_city text NOT NULL DEFAULT '',
  rating integer NOT NULL,
  title text NOT NULL,
  comment text NOT NULL,
  verified boolean NOT NULL DEFAULT true,
  helpful_count integer NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id serial PRIMARY KEY,
  store_id integer NOT NULL CONSTRAINT orders_store_id_stores_id_fk REFERENCES stores(id) ON DELETE CASCADE,
  order_number text NOT NULL,
  customer_name text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL DEFAULT '',
  city text NOT NULL,
  address text NOT NULL,
  notes text NOT NULL DEFAULT '',
  payment_method text NOT NULL,
  promo_code text,
  subtotal double precision NOT NULL,
  discount double precision NOT NULL DEFAULT 0,
  shipping double precision NOT NULL DEFAULT 0,
  total double precision NOT NULL,
  items_count integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'confirmed',
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id serial PRIMARY KEY,
  store_id integer NOT NULL CONSTRAINT order_items_store_id_stores_id_fk REFERENCES stores(id) ON DELETE CASCADE,
  order_id integer NOT NULL,
  product_id integer,
  product_slug text NOT NULL,
  product_name text NOT NULL,
  product_image text NOT NULL,
  options jsonb NOT NULL DEFAULT '{}'::jsonb,
  unit_price double precision NOT NULL,
  quantity integer NOT NULL,
  line_total double precision NOT NULL
);

CREATE TABLE IF NOT EXISTS carts (
  id serial PRIMARY KEY,
  store_id integer NOT NULL CONSTRAINT carts_store_id_stores_id_fk REFERENCES stores(id) ON DELETE CASCADE,
  session_id text NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamp NOT NULL DEFAULT now()
);
`;

const TENANT_TABLES = ["categories", "products", "reviews", "orders", "order_items", "carts"];

const LEGACY_CONSTRAINTS: [string, string][] = [
  ["products", "products_slug_unique"],
  ["products", "products_slug_key"],
  ["products", "products_category_id_fkey"],
  ["categories", "categories_slug_unique"],
  ["categories", "categories_slug_key"],
  ["reviews", "reviews_product_id_fkey"],
  ["order_items", "order_items_order_id_fkey"],
  ["carts", "carts_session_id_unique"],
  ["carts", "carts_session_id_key"],
  ["orders", "orders_order_number_unique"],
  ["orders", "orders_order_number_key"],
];

const TENANT_INDEXES = [
  "CREATE UNIQUE INDEX IF NOT EXISTS store_users_store_email_idx ON store_users (store_id, email)",
  "CREATE UNIQUE INDEX IF NOT EXISTS promo_codes_store_code_idx ON promo_codes (store_id, code)",
  "CREATE UNIQUE INDEX IF NOT EXISTS categories_store_slug_idx ON categories (store_id, slug)",
  "CREATE UNIQUE INDEX IF NOT EXISTS categories_store_id_id_idx ON categories (store_id, id)",
  "CREATE UNIQUE INDEX IF NOT EXISTS products_store_slug_idx ON products (store_id, slug)",
  "CREATE UNIQUE INDEX IF NOT EXISTS products_store_id_id_idx ON products (store_id, id)",
  "CREATE INDEX IF NOT EXISTS products_store_category_idx ON products (store_id, category_id)",
  "CREATE INDEX IF NOT EXISTS products_store_segment_idx ON products (store_id, segment)",
  "CREATE INDEX IF NOT EXISTS reviews_store_product_idx ON reviews (store_id, product_id)",
  "CREATE UNIQUE INDEX IF NOT EXISTS orders_store_number_idx ON orders (store_id, order_number)",
  "CREATE UNIQUE INDEX IF NOT EXISTS orders_store_id_id_idx ON orders (store_id, id)",
  "CREATE INDEX IF NOT EXISTS order_items_store_order_idx ON order_items (store_id, order_id)",
  "CREATE UNIQUE INDEX IF NOT EXISTS carts_store_session_idx ON carts (store_id, session_id)",
];

const LEGACY_INDEXES = [
  "categories_store_id_id_uniq",
  "products_store_id_id_uniq",
  "orders_store_id_id_uniq",
  "products_category_idx",
  "products_segment_idx",
  "reviews_product_idx",
  "order_items_order_idx",
];

async function addConstraint(
  client: PoolClient,
  table: string,
  name: string,
  definition: string,
): Promise<void> {
  const existing = await client.query(
    "SELECT 1 FROM pg_constraint WHERE conname = $1 AND conrelid = $2::regclass",
    [name, table],
  );
  if ((existing.rowCount ?? 0) === 0) {
    await client.query(`ALTER TABLE ${table} ADD CONSTRAINT ${name} ${definition}`);
  }
}

async function columnExists(client: PoolClient, table: string, column: string): Promise<boolean> {
  const result = await client.query(
    "SELECT 1 FROM information_schema.columns WHERE table_name = $1 AND column_name = $2",
    [table, column],
  );
  return (result.rowCount ?? 0) > 0;
}

/**
 * Upgrades a single-tenant database to the multi-tenant schema in place:
 * adds store_id to every table, backfills existing rows into the default
 * store, converts global unique keys to per-store keys and installs the
 * composite foreign keys that make cross-tenant references impossible.
 */
async function migrate(client: PoolClient): Promise<void> {
  await client.query(
    `INSERT INTO stores (slug, name, name_en, tagline, tagline_en, hero_image, collection_images)
     VALUES ($1, 'متجر تسويق جملة', 'Jumla Wholesale', 'كل المنتجات • بسعر الجملة • لكل الطبقات',
             'Everything • Wholesale prices • For everyone', '/images/hero.jpg', '{}'::jsonb)
     ON CONFLICT (slug) DO NOTHING`,
    [DEFAULT_STORE_SLUG],
  );
  const storeId = (await client.query("SELECT id FROM stores WHERE slug = $1", [DEFAULT_STORE_SLUG]))
    .rows[0].id as number;

  for (const table of TENANT_TABLES) {
    await client.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS store_id integer`);
    await client.query(`UPDATE ${table} SET store_id = $1 WHERE store_id IS NULL`, [storeId]);
    await client.query(`ALTER TABLE ${table} ALTER COLUMN store_id SET NOT NULL`);
    await addConstraint(
      client,
      table,
      `${table}_store_id_stores_id_fk`,
      "FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE",
    );
  }

  // Store identity can grow without migrations: social links are optional.
  for (const column of [
    "instagram",
    "facebook",
    "tiktok",
    "snapchat",
  ]) {
    await client.query(
      `ALTER TABLE stores ADD COLUMN IF NOT EXISTS ${column} text NOT NULL DEFAULT ''`,
    );
  }
  await client.query(
    "ALTER TABLE stores ADD COLUMN IF NOT EXISTS x_twitter text NOT NULL DEFAULT ''",
  );

  await client.query("ALTER TABLE categories ADD COLUMN IF NOT EXISTS name_en text NOT NULL DEFAULT ''");
  await client.query(
    "ALTER TABLE categories ADD COLUMN IF NOT EXISTS description_en text NOT NULL DEFAULT ''",
  );
  for (const column of [
    "name_en text NOT NULL DEFAULT ''",
    "short_description_en text NOT NULL DEFAULT ''",
    "description_en text NOT NULL DEFAULT ''",
    "wholesale_price double precision",
    "wholesale_min_qty integer NOT NULL DEFAULT 10",
    "bulk_price double precision",
    "bulk_min_qty integer NOT NULL DEFAULT 50",
    "is_active boolean NOT NULL DEFAULT true",
  ]) {
    await client.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS ${column}`);
  }

  if (await columnExists(client, "products", "tiers")) {
    await client.query(
      `UPDATE products SET
         wholesale_price = CASE WHEN jsonb_array_length(tiers) > 1 THEN (tiers->1->>'price')::double precision END,
         wholesale_min_qty = CASE WHEN jsonb_array_length(tiers) > 1 THEN (tiers->1->>'minQty')::int ELSE 10 END,
         bulk_price = CASE WHEN jsonb_array_length(tiers) > 2 THEN (tiers->2->>'price')::double precision END,
         bulk_min_qty = CASE WHEN jsonb_array_length(tiers) > 2 THEN (tiers->2->>'minQty')::int ELSE 50 END
       WHERE tiers IS NOT NULL AND wholesale_price IS NULL`,
    );
    await client.query("ALTER TABLE products DROP COLUMN IF EXISTS tiers");
  }

  for (const [table, name] of LEGACY_CONSTRAINTS) {
    await client.query(`ALTER TABLE ${table} DROP CONSTRAINT IF EXISTS ${name}`);
  }
  for (const statement of TENANT_INDEXES) await client.query(statement);
  for (const index of LEGACY_INDEXES) await client.query(`DROP INDEX IF EXISTS ${index}`);

  await addConstraint(
    client,
    "products",
    "products_store_category_fk",
    "FOREIGN KEY (store_id, category_id) REFERENCES categories (store_id, id) ON DELETE CASCADE",
  );
  await addConstraint(
    client,
    "reviews",
    "reviews_store_product_fk",
    "FOREIGN KEY (store_id, product_id) REFERENCES products (store_id, id) ON DELETE CASCADE",
  );
  await addConstraint(
    client,
    "order_items",
    "order_items_store_order_fk",
    "FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id) ON DELETE CASCADE",
  );
}

async function bootstrap(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(79124)");
    await client.query(DDL);
    await migrate(client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
  await seedDatabase();
}

let readyPromise: Promise<void> | null = null;

/** Ensures tables exist, migrations are applied and the demo store is seeded. */
export function ensureDatabaseReady(): Promise<void> {
  if (process.env.DATA_DRIVER === "json" || !process.env.DATABASE_URL) return Promise.resolve();
  if (!readyPromise) {
    readyPromise = bootstrap().catch((error) => {
      readyPromise = null;
      throw error;
    });
  }
  return readyPromise;
}
