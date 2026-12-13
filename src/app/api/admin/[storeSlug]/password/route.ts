import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { storeUsers } from "@/db/schema";
import { str } from "@/lib/admin-forms";
import { requireAdminMutation } from "@/lib/auth";
import { jsonDb } from "@/lib/json-db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { redirectTo } from "@/lib/redirect";
import { JSON_MODE } from "@/lib/runtime";

export const dynamic = "force-dynamic";

const MIN_LENGTH = 8;

/** Lets the signed-in merchant change their own password. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  const { storeSlug } = await params;
  const auth = await requireAdminMutation(storeSlug);
  if (!auth) return redirectTo(request, `/admin/${storeSlug}/login`, 303);
  const { store, user } = auth;
  const form = await request.formData();
  const back = (query: string) => redirectTo(request, `/admin/${storeSlug}/settings${query}`, 303);

  if (!user.id || !user.passwordHash || !verifyPassword(str(form, "currentPassword"), user.passwordHash)) {
    return back("?pwError=current");
  }
  const next = str(form, "password");
  if (next.length < MIN_LENGTH) return back("?pwError=short");
  if (next !== str(form, "confirm")) return back("?pwError=mismatch");

  const nextHash = hashPassword(next);
  if (JSON_MODE) {
    await jsonDb.updateUserPassword(store.id, user.id, nextHash);
  } else {
    await db
      .update(storeUsers)
      .set({ passwordHash: nextHash })
      .where(and(eq(storeUsers.id, user.id), eq(storeUsers.storeId, store.id)));
  }

  return back("?pw=1");
}
