import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { str } from "@/lib/admin-forms";
import { requireAdminMutation } from "@/lib/auth";
import { jsonDb } from "@/lib/json-db";
import { ORDER_STATUSES } from "@/lib/orders";
import { redirectTo } from "@/lib/redirect";
import { JSON_MODE } from "@/lib/runtime";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  const { storeSlug } = await params;
  const auth = await requireAdminMutation(storeSlug);
  if (!auth) return redirectTo(request, `/admin/${storeSlug}/login`, 303);
  const { store } = auth;
  const form = await request.formData();
  const orderId = Number(str(form, "orderId"));
  const status = str(form, "status");

  if (orderId && (ORDER_STATUSES as readonly string[]).includes(status)) {
    if (JSON_MODE) {
      await jsonDb.setOrderStatus(store.id, orderId, status);
    } else {
      await db
        .update(orders)
        .set({ status })
        .where(and(eq(orders.id, orderId), eq(orders.storeId, store.id)));
    }
    revalidatePath("/", "layout");
  }

  return redirectTo(request, `/admin/${storeSlug}/orders/${orderId}?saved=1`, 303);
}
