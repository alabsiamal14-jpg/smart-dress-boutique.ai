import { asc, eq, or } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { stores } from "@/db/schema";
import { isPlatformHost } from "./hosts";
import { isLocale, type Locale } from "./i18n";
import { publicBase } from "./paths";
import type { Store } from "./types";
import { JSON_MODE } from "./runtime";
import { jsonDb } from "./json-db";

/** Resolves a store from its slug (path mode) or its hostname (custom domain). */
export async function getStoreByKey(key: string): Promise<Store | null> {
  if (JSON_MODE) return (await jsonDb.store(key)) as unknown as Store | null;
  await ensureDatabaseReady();
  const normalized = key.trim().toLowerCase();
  const [store] = await db
    .select()
    .from(stores)
    .where(or(eq(stores.slug, normalized), eq(stores.customDomain, normalized)))
    .limit(1);
  return store ?? null;
}

/** Same as getStoreByKey but 404s for unknown or deactivated stores. */
export async function requireStore(key: string): Promise<Store> {
  const store = await getStoreByKey(key);
  if (!store || !store.isActive) notFound();
  return store;
}

/** Everything a storefront page needs: the store, the locale and the link base. */
export async function getStoreContext(storeSlug: string, localeParam: string) {
  if (!isLocale(localeParam)) notFound();
  const locale: Locale = localeParam;
  const store = await requireStore(storeSlug);
  const tenantHost = !isPlatformHost((await headers()).get("host"));
  return { store, locale, tenantHost, base: publicBase(storeSlug, locale, tenantHost) };
}

export async function listStores(): Promise<Store[]> {
  if (JSON_MODE) return (await jsonDb.stores()) as unknown as Store[];
  await ensureDatabaseReady();
  return db.select().from(stores).orderBy(asc(stores.id));
}

export async function listActiveStores(): Promise<Store[]> {
  if (JSON_MODE) return ((await jsonDb.stores()).filter((store) => store.isActive !== false)) as unknown as Store[];
  await ensureDatabaseReady();
  return db.select().from(stores).where(eq(stores.isActive, true)).orderBy(asc(stores.id));
}
