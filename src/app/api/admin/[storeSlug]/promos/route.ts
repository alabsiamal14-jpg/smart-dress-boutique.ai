import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { promoCodes } from "@/db/schema";
import { num, str } from "@/lib/admin-forms";
import { requireAdminMutation } from "@/lib/auth";
import { jsonDb } from "@/lib/json-db";
import { redirectTo } from "@/lib/redirect";
import { JSON_MODE } from "@/lib/runtime";

export const dynamic = "force-dynamic";

const CODE_PATTERN = /^[A-Z0-9_-]{3,20}$/;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  const { storeSlug } = await params;
  const auth = await requireAdminMutation(storeSlug);
  if (!auth) return redirectTo(request, `/admin/${storeSlug}/login`, 303);
  const { store } = auth;
  const form = await request.formData();
  const action = str(form, "_action") || "save";
  const id = Number(str(form, "id")) || 0;
  const back = (query: string) => redirectTo(request, `/admin/${storeSlug}/promos${query}`, 303);

  if (action === "delete" || action === "toggle") {
    if (id) {
      if (JSON_MODE) {
        if (action === "delete") await jsonDb.deletePromo(store.id, id);
        else await jsonDb.togglePromo(store.id, id);
        revalidatePath("/", "layout");
      } else {
        const [promo] = await db
          .select()
          .from(promoCodes)
          .where(and(eq(promoCodes.id, id), eq(promoCodes.storeId, store.id)))
          .limit(1);
        if (promo) {
          if (action === "delete") {
            await db.delete(promoCodes).where(eq(promoCodes.id, promo.id));
          } else {
            await db.update(promoCodes).set({ isActive: !promo.isActive }).where(eq(promoCodes.id, promo.id));
          }
          revalidatePath("/", "layout");
        }
      }
    }
    return back("?saved=1");
  }

  const code = str(form, "code").toUpperCase().replace(/\s+/g, "");
  const type = str(form, "type") === "fixed" ? "fixed" : "percent";
  const value = num(form, "value", 0);
  const minSubtotal = Math.max(0, num(form, "minSubtotal", 0));
  if (!CODE_PATTERN.test(code) || !(value > 0) || (type === "percent" && value > 100)) {
    return back("?error=invalid");
  }

  if (JSON_MODE) {
    if (await jsonDb.promo(store.id, code)) return back("?error=exists");
    await jsonDb.addPromo(store.id, { code, type, value, minSubtotal, isActive: true });
  } else {
    const [existing] = await db
      .select({ id: promoCodes.id })
      .from(promoCodes)
      .where(and(eq(promoCodes.storeId, store.id), eq(promoCodes.code, code)))
      .limit(1);
    if (existing) return back("?error=exists");

    await db.insert(promoCodes).values({ storeId: store.id, code, type, value, minSubtotal, isActive: true });
  }

  revalidatePath("/", "layout");
  return back("?saved=1");
}
