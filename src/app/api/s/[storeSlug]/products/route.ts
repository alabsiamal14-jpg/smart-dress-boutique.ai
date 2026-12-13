import { NextRequest } from "next/server";
import { getProducts } from "@/lib/catalog";
import { parseFilters, type RawSearchParams } from "@/lib/filters";
import { getStoreByKey } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await params;
    const store = await getStoreByKey(storeSlug);
    if (!store || !store.isActive) return Response.json({ error: "NOT_FOUND" }, { status: 404 });

    const searchParams = request.nextUrl.searchParams;
    const raw: RawSearchParams = {};
    searchParams.forEach((value, key) => {
      raw[key] = value;
    });

    const perPage = Math.min(48, Math.max(1, Number(searchParams.get("perPage")) || 12));
    const result = await getProducts(store, { ...parseFilters(raw), perPage }, storeSlug);
    const items = result.items.map(({ sku: _sku, ...product }) => product);
    return Response.json({ ...result, items });
  } catch (error) {
    console.error("GET /api/s/[storeSlug]/products failed", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
