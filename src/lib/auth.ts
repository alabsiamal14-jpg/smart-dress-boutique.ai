import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { platformSessions, platformSettings, sessions, storeUsers, stores } from "@/db/schema";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./i18n";
import { hashPassword, verifyPassword } from "./password";
import type { Store } from "./types";
import { JSON_MODE, PREVIEW_MODE } from "./runtime";
import { jsonDb } from "./json-db";

export const ADMIN_COOKIE = "jumla_admin_session";
export const PLATFORM_COOKIE = "jumla_platform_session";
export const LOCALE_COOKIE = "jumla_locale";
export const ADMIN_LOCALE_COOKIE = "jumla_admin_locale";

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export { hashPassword, verifyPassword } from "./password";

// ---------------------------------------------------------------------------
// Merchant sessions
// ---------------------------------------------------------------------------

async function isHttps(): Promise<boolean> {
  const requestHeaders = await headers();
  return (requestHeaders.get("x-forwarded-proto") ?? "").includes("https");
}

export async function createSession(userId: number, storeId: number): Promise<void> {
  const token = randomBytes(32).toString("hex");
  if (JSON_MODE) {
    await jsonDb.addSession(token, userId, storeId, SESSION_TTL_MS);
  } else {
  await db.insert(sessions).values({
    token,
    userId,
    storeId,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });
  }
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
    secure: await isHttps(),
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  if (token) {
    if (JSON_MODE) await jsonDb.deleteSession(token);
    else await db.delete(sessions).where(eq(sessions.token, token));
  }
  cookieStore.delete(ADMIN_COOKIE);
}

export async function getAdminSession(): Promise<{ storeId: number; user: typeof storeUsers.$inferSelect } | null> {
  if (!JSON_MODE) await ensureDatabaseReady();
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  if (JSON_MODE) {
    const session = await jsonDb.session(token);
    if (!session) return null;
    const user = (await jsonDb.users(Number(session.storeId))).find(
      (entry) => entry.id === session.userId,
    );
    if (!user) return null;
    return { storeId: Number(session.storeId), user: user as unknown as typeof storeUsers.$inferSelect };
  }
  const rows = await db
    .select({ session: sessions, user: storeUsers })
    .from(sessions)
    .innerJoin(storeUsers, eq(sessions.userId, storeUsers.id))
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())))
    .limit(1);
  if (!rows[0]) return null;
  return { storeId: rows[0].session.storeId, user: rows[0].user };
}

/**
 * Guards every admin page and mutation: the session must belong to the store
 * in the URL, so a merchant can never reach another merchant's data.
 */
export async function requireAdmin(storeSlug: string): Promise<{
  store: Store;
  user: typeof storeUsers.$inferSelect;
}> {
  if (!JSON_MODE) await ensureDatabaseReady();
  const store = JSON_MODE
    ? await jsonDb.store(storeSlug)
    : ((await db.select().from(stores).where(eq(stores.slug, storeSlug)).limit(1))[0] as Store | undefined);
  if (!store) redirect("/");
  const safeStore = store as Store;
  const session = await getAdminSession();
  if (session && session.storeId === store.id) {
    return { store: safeStore, user: session.user };
  }
  if (PREVIEW_MODE) {
    return {
      store: safeStore,
      user: {
        id: 0,
        storeId: safeStore.id,
        email: "",
        name: safeStore.name,
        role: "preview",
        passwordHash: "",
        createdAt: new Date(),
      } as typeof storeUsers.$inferSelect,
    };
  }
  redirect(`/admin/${storeSlug}/login`);
}

/**
 * Guards every admin mutation (POST/PATCH/DELETE): always requires a real
 * authenticated merchant session matching the store, even in PREVIEW_MODE.
 */
export async function requireAdminMutation(storeSlug: string): Promise<{
  store: Store;
  user: typeof storeUsers.$inferSelect;
} | null> {
  if (!JSON_MODE) await ensureDatabaseReady();
  const store = JSON_MODE
    ? await jsonDb.store(storeSlug)
    : ((await db.select().from(stores).where(eq(stores.slug, storeSlug)).limit(1))[0] as Store | undefined);
  if (!store) return null;
  const session = await getAdminSession();
  if (!session || session.storeId !== store.id) return null;
  return { store: store as Store, user: session.user };
}

// ---------------------------------------------------------------------------
// Platform admin (password hash + sessions stored in the database, so no
// environment secret is required; PLATFORM_ADMIN_PASSWORD stays supported).
// ---------------------------------------------------------------------------

const PLATFORM_PASSWORD_KEY = "admin_password";
const PLATFORM_TTL_MS = 12 * 60 * 60 * 1000;

function safeEqual(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

async function getPlatformPasswordHash(): Promise<string | null> {
  if (JSON_MODE) {
    const row = await jsonDb.platformSetting(PLATFORM_PASSWORD_KEY);
    return typeof row?.value === "string" ? row.value : null;
  }
  await ensureDatabaseReady();
  const [row] = await db
    .select()
    .from(platformSettings)
    .where(eq(platformSettings.key, PLATFORM_PASSWORD_KEY))
    .limit(1);
  return row?.value ?? null;
}

export async function platformPasswordConfigured(): Promise<boolean> {
  if (process.env.PLATFORM_ADMIN_PASSWORD) return true;
  return Boolean(await getPlatformPasswordHash());
}

/** Stores (or replaces) the platform admin password, hashed with scrypt. */
export async function setPlatformPassword(password: string): Promise<void> {
  const value = hashPassword(password);
  if (JSON_MODE) {
    await jsonDb.setPlatformSetting(PLATFORM_PASSWORD_KEY, value);
    return;
  }
  await ensureDatabaseReady();
  await db
    .insert(platformSettings)
    .values({ key: PLATFORM_PASSWORD_KEY, value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: platformSettings.key,
      set: { value, updatedAt: new Date() },
    });
}

export async function checkPlatformPassword(input: string): Promise<boolean> {
  const expected = process.env.PLATFORM_ADMIN_PASSWORD;
  if (expected) return safeEqual(input, expected);
  const stored = await getPlatformPasswordHash();
  return stored ? verifyPassword(input, stored) : false;
}

export async function createPlatformSession(): Promise<void> {
  const token = randomBytes(32).toString("hex");
  if (JSON_MODE) {
    await jsonDb.addPlatformSession(token, PLATFORM_TTL_MS);
  } else {
  await ensureDatabaseReady();
  await db
    .insert(platformSessions)
    .values({ token, expiresAt: new Date(Date.now() + PLATFORM_TTL_MS) });
  await db.delete(platformSessions).where(lt(platformSessions.expiresAt, new Date()));
  }
  (await cookies()).set(PLATFORM_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: PLATFORM_TTL_MS / 1000,
    secure: await isHttps(),
  });
}

export async function destroyPlatformSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(PLATFORM_COOKIE)?.value;
  if (token) {
    if (JSON_MODE) await jsonDb.deletePlatformSession(token);
    else await db.delete(platformSessions).where(eq(platformSessions.token, token));
  }
  cookieStore.delete(PLATFORM_COOKIE);
}

export async function hasPlatformSession(): Promise<boolean> {
  const token = (await cookies()).get(PLATFORM_COOKIE)?.value;
  if (!token) return false;
  if (JSON_MODE) return Boolean(await jsonDb.platformSession(token));
  await ensureDatabaseReady();
  const [session] = await db
    .select()
    .from(platformSessions)
    .where(and(eq(platformSessions.token, token), gt(platformSessions.expiresAt, new Date())))
    .limit(1);
  return Boolean(session);
}

export async function isPlatformAdmin(): Promise<boolean> {
  if (PREVIEW_MODE) return true;
  return hasPlatformSession();
}

// ---------------------------------------------------------------------------
// Locales
// ---------------------------------------------------------------------------

export async function getPreferredLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getAdminLocale(): Promise<Locale> {
  const value = (await cookies()).get(ADMIN_LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
