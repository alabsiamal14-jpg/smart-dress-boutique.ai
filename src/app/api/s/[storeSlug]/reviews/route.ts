import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, reviews } from "@/db/schema";
import { getStoreByKey } from "@/lib/tenant";
import { JSON_MODE } from "@/lib/runtime";
import { jsonDb } from "@/lib/json-db";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await params;
    const store = await getStoreByKey(storeSlug);
    if (!store || !store.isActive) return Response.json({ error: "NOT_FOUND" }, { status: 404 });

    const body = await request.json();
    const productId = Number(body.productId);
    const authorName = String(body.authorName ?? "").trim();
    const authorCity = String(body.authorCity ?? "").trim();
    const title = String(body.title ?? "").trim();
    const comment = String(body.comment ?? "").trim();
    const rating = Math.round(Number(body.rating));

    if (!Number.isInteger(productId) || productId <= 0) {
      return Response.json({ error: "INVALID_PRODUCT" }, { status: 400 });
    }
    if (authorName.length < 2 || title.length < 3 || comment.length < 10) {
      return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return Response.json({ error: "INVALID_RATING" }, { status: 400 });
    }

    if (JSON_MODE) {
      const product = await jsonDb.productById(store.id, productId);
      if (!product) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
      const review = await jsonDb.addReview({
        storeId: store.id,
        productId,
        authorName: authorName.slice(0, 60),
        authorCity: authorCity.slice(0, 40),
        rating,
        title: title.slice(0, 120),
        comment: comment.slice(0, 1500),
        verified: false,
        helpfulCount: 0,
        createdAt: new Date().toISOString(),
      });
      const all = await jsonDb.reviews(store.id, productId);
      const average = all.length ? all.reduce((sum, row) => sum + Number(row.rating), 0) / all.length : rating;
      const data = await jsonDb.read();
      const dbProduct = data.products.find((row) => row.storeId === store.id && row.id === productId);
      if (dbProduct) {
        dbProduct.reviewCount = all.length;
        dbProduct.rating = Math.round(average * 10) / 10;
        await jsonDb.write(data);
      }
      return Response.json({ review }, { status: 201 });
    }

    const [product] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, productId), eq(products.storeId, store.id)))
      .limit(1);
    if (!product) return Response.json({ error: "NOT_FOUND" }, { status: 404 });

    const [review] = await db
      .insert(reviews)
      .values({
        storeId: store.id,
        productId,
        authorName: authorName.slice(0, 60),
        authorCity: authorCity.slice(0, 40),
        rating,
        title: title.slice(0, 120),
        comment: comment.slice(0, 1500),
        verified: false,
        helpfulCount: 0,
      })
      .returning();

    const [stats] = await db
      .select({
        count: sql<number>`count(*)::int`,
        average: sql<number>`coalesce(avg(${reviews.rating}), 0)::float`,
      })
      .from(reviews)
      .where(and(eq(reviews.storeId, store.id), eq(reviews.productId, productId)));

    await db
      .update(products)
      .set({
        reviewCount: stats?.count ?? 1,
        rating: Math.round((stats?.average ?? rating) * 10) / 10,
      })
      .where(and(eq(products.id, productId), eq(products.storeId, store.id)));

    return Response.json({ review }, { status: 201 });
  } catch (error) {
    console.error("POST /api/s/[storeSlug]/reviews failed", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
