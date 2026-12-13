import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { promoCodes } from "@/db/schema";
import { jsonDb } from "@/lib/json-db";
import { validatePromo } from "@/lib/promos";
import { DEFAULT_STORE_SLUG } from "@/lib/paths";
import { JSON_MODE } from "@/lib/runtime";
import { getStoreByKey } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/** Lists the store's active codes — only when demo hints are enabled. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  const { storeSlug } = await params;
  const store = await getStoreByKey(storeSlug);
  if (!store || !store.isActive) return Response.json({ codes: [] });
  if (process.env.DEMO_HINTS !== "true" && store.slug !== DEFAULT_STORE_SLUG) {
    return Response.json({ codes: [] });
  }

  if (JSON_MODE) {
    const rows = await jsonDb.promos(store.id);
    return Response.json({ codes: rows.map((row) => String(row.code)) });
  }

  const rows = await db
    .select({ code: promoCodes.code })
    .from(promoCodes)
    .where(and(eq(promoCodes.storeId, store.id), eq(promoCodes.isActive, true)));
  return Response.json({ codes: rows.map((row) => row.code) });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await params;
    const store = await getStoreByKey(storeSlug);
    if (!store || !store.isActive) return Response.json({ error: "NOT_FOUND" }, { status: 404 });

    const body = await request.json();
    const result = await validatePromo(store.id, String(body?.code ?? ""), Number(body?.subtotal) || 0);
    if ("error" in result) return Response.json(result, { status: 400 });
    return Response.json(result);
  } catch (error) {
    console.error("POST /api/s/[storeSlug]/promo failed", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
