import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { stores, storeUsers } from "@/db/schema";
import { createSession, destroySession, verifyPassword } from "@/lib/auth";
import { jsonDb } from "@/lib/json-db";
import { redirectTo } from "@/lib/redirect";
import { JSON_MODE } from "@/lib/runtime";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  const { storeSlug } = await params;
  const form = await request.formData();
  const action = String(form.get("_action") ?? "login");

  if (action === "logout") {
    await destroySession();
    return redirectTo(request, `/admin/${storeSlug}/login`, 303);
  }

  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");

  if (JSON_MODE) {
    const store = await jsonDb.store(storeSlug);
    const user = store ? await jsonDb.userByEmail(Number(store.id), email) : null;
    if (!store || !user || !verifyPassword(password, String(user.passwordHash ?? ""))) {
      return redirectTo(request, `/admin/${storeSlug}/login?error=1`, 303);
    }
    await createSession(Number(user.id), Number(store.id));
    return redirectTo(request, `/admin/${storeSlug}`, 303);
  }

  await ensureDatabaseReady();
  const [store] = await db.select().from(stores).where(eq(stores.slug, storeSlug)).limit(1);

  const [user] = store
    ? await db
        .select()
        .from(storeUsers)
        .where(and(eq(storeUsers.storeId, store.id), eq(storeUsers.email, email)))
        .limit(1)
    : [];

  if (!store || !user || !verifyPassword(password, user.passwordHash)) {
    return redirectTo(request, `/admin/${storeSlug}/login?error=1`, 303);
  }

  await createSession(user.id, store.id);
  return redirectTo(request, `/admin/${storeSlug}`, 303);
}
