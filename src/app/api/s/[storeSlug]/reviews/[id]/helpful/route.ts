import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { getStoreByKey } from "@/lib/tenant";
import { JSON_MODE } from "@/lib/runtime";
import { jsonDb } from "@/lib/json-db";

export const dynamic = "force-dynamic";

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ storeSlug: string; id: string }> },
) {
  try {
    const { storeSlug, id } = await params;
    const store = await getStoreByKey(storeSlug);
    if (!store || !store.isActive) return Response.json({ error: "NOT_FOUND" }, { status: 404 });

    const reviewId = Number(id);
    if (!Number.isInteger(reviewId) || reviewId <= 0) {
      return Response.json({ error: "INVALID_ID" }, { status: 400 });
    }

    if (JSON_MODE) {
      const helpfulCount = await jsonDb.incrementReviewHelpful(store.id, reviewId);
      if (helpfulCount === null) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
      return Response.json({ helpfulCount });
    }
    const [updated] = await db
      .update(reviews)
      .set({ helpfulCount: sql`${reviews.helpfulCount} + 1` })
      .where(and(eq(reviews.id, reviewId), eq(reviews.storeId, store.id)))
      .returning({ helpfulCount: reviews.helpfulCount });

    if (!updated) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
    return Response.json({ helpfulCount: updated.helpfulCount });
  } catch (error) {
    console.error("PATCH /api/s/[storeSlug]/reviews/[id]/helpful failed", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
