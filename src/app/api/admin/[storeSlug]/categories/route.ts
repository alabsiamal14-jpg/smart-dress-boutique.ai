import { randomBytes } from "crypto";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { num, str } from "@/lib/admin-forms";
import { requireAdminMutation } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { jsonDb } from "@/lib/json-db";
import { redirectTo } from "@/lib/redirect";
import { JSON_MODE } from "@/lib/runtime";
import { readFile, saveUpload } from "@/lib/upload";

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
  const action = str(form, "_action") || "save";
  const id = Number(str(form, "id")) || 0;
  const back = (query: string) => redirectTo(request, `/admin/${storeSlug}/categories${query}`, 303);

  if (action === "delete") {
    if (id) {
      if (JSON_MODE) await jsonDb.deleteCategory(store.id, id);
      else await db.delete(categories).where(and(eq(categories.id, id), eq(categories.storeId, store.id)));
      revalidatePath("/", "layout");
    }
    return back("?saved=1");
  }

  const name = str(form, "name");
  if (name.length < 2) return back("?error=name");

  const slug = slugify(str(form, "slug") || name) || `cat-${randomBytes(3).toString("hex")}`;
  if (JSON_MODE) {
    const existing = await jsonDb.categories(store.id);
    if (existing.some((row) => row.slug === slug && Number(row.id) !== (id || 0))) {
      return back("?error=slug");
    }
  } else {
    const [clash] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.storeId, store.id), eq(categories.slug, slug), ne(categories.id, id || 0)))
      .limit(1);
    if (clash) return back("?error=slug");
  }

  let image = str(form, "image");
  const file = readFile(form, "imageFile");
  if (file) {
    try {
      image = await saveUpload(store.id, file);
    } catch {
      // keep the URL when the upload is rejected
    }
  }

  const values = {
    name,
    nameEn: str(form, "nameEn"),
    description: str(form, "description"),
    descriptionEn: str(form, "descriptionEn"),
    image: image || "/images/hero.jpg",
    sortOrder: num(form, "sortOrder", 0),
  };

  if (JSON_MODE) {
    await jsonDb.saveCategory(store.id, id, { ...values, slug });
  } else if (id) {
    await db
      .update(categories)
      .set({ ...values, slug })
      .where(and(eq(categories.id, id), eq(categories.storeId, store.id)));
  } else {
    await db.insert(categories).values({ storeId: store.id, slug, ...values });
  }

  revalidatePath("/", "layout");
  return back("?saved=1");
}
