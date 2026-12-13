import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { promoCodes } from "@/db/schema";
import { round2 } from "./pricing";
import type { PromoCode } from "./types";
import { JSON_MODE } from "./runtime";
import { jsonDb } from "./json-db";

export type PromoResult =
  | { code: string; discount: number; label: string }
  | { error: "EMPTY" | "INVALID" | "MIN_SUBTOTAL"; min?: number };

/** Validates a promo code against the store's own codes. */
export async function validatePromo(
  storeId: number,
  code: string,
  subtotal: number,
): Promise<PromoResult> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { error: "EMPTY" };

  if (JSON_MODE) {
    const promo = await jsonDb.promo(storeId, normalized);
    if (!promo || promo.isActive === false) return { error: "INVALID" };
    const value = Number(promo.value ?? 0);
    const min = Number(promo.minSubtotal ?? 0);
    if (subtotal < min) return { error: "MIN_SUBTOTAL", min };
    const discount =
      promo.type === "fixed" ? Math.min(value, subtotal) : round2((subtotal * value) / 100);
    return { code: String(promo.code), discount, label: promo.type === "fixed" ? String(value) : `${value}%` };
  }

  await ensureDatabaseReady();
  const [promo] = await db
    .select()
    .from(promoCodes)
    .where(
      and(
        eq(promoCodes.storeId, storeId),
        eq(promoCodes.code, normalized),
        eq(promoCodes.isActive, true),
      ),
    )
    .limit(1);

  if (!promo) return { error: "INVALID" };
  if (subtotal < promo.minSubtotal) return { error: "MIN_SUBTOTAL", min: promo.minSubtotal };

  const discount =
    promo.type === "fixed" ? Math.min(promo.value, subtotal) : round2((subtotal * promo.value) / 100);
  const label = promo.type === "fixed" ? String(promo.value) : `${promo.value}%`;
  return { code: promo.code, discount, label };
}

export async function listPromos(storeId: number): Promise<PromoCode[]> {
  if (JSON_MODE) return (await jsonDb.promos(storeId)) as unknown as PromoCode[];
  await ensureDatabaseReady();
  return db
    .select()
    .from(promoCodes)
    .where(eq(promoCodes.storeId, storeId))
    .orderBy(desc(promoCodes.id));
}
