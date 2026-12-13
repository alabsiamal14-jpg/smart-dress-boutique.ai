import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { hasLocalAdminSession, isLocalAdmin } from "@/lib/local-admin-auth";
import {
  createLocalProduct,
  deleteLocalProduct,
  duplicateLocalProduct,
  listLocalProducts,
  updateLocalProduct,
  type LocalProduct,
  targetStore,
} from "@/lib/local-products";

export const dynamic = "force-dynamic";

function num(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function list(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((entry) => typeof entry === "string").slice(0, 30);
  return str(value)
    .split(/[,\n|]/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .slice(0, 30);
}

function parseProduct(body: Record<string, unknown>) {
  const name = str(body.name);
  if (!name) throw new Error("NAME_REQUIRED");
  const price = num(body.price, -1);
  if (!(price > 0)) throw new Error("PRICE_REQUIRED");

  const images = list(body.images);
  const cover = str(body.coverImage) || images[0] || "";

  return {
    store: str(body.store) || targetStore(),
    name,
    nameEn: str(body.nameEn),
    description: str(body.description) || name,
    descriptionEn: str(body.descriptionEn),
    price,
    salePrice: num(body.salePrice, 0) > 0 ? num(body.salePrice) : null,
    category: str(body.category) || "عام",
    categorySlug: str(body.categorySlug) || "local",
    sizes: list(body.sizes),
    colors: list(body.colors),
    stock: Math.max(0, Math.floor(num(body.stock))),
    material: str(body.material),
    occasion: str(body.occasion),
    featured: body.featured === true || body.featured === "on" || body.featured === "1",
    active: body.active !== false && body.active !== "0",
    coverImage: cover,
    images: cover && !images.includes(cover) ? [cover, ...images] : images,
  };
}

export async function GET(request: NextRequest) {
  if (!(await isLocalAdmin())) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  try {
    const store = request.nextUrl.searchParams.get("store") ?? undefined;
    const products = await listLocalProducts(store);
    return Response.json({ products });
  } catch (error) {
    console.error("GET /api/admin/local/products failed", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await hasLocalAdminSession())) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = str(body.action) || "save";
    const id = num(body.id);

    if (action === "delete") {
      const ok = await deleteLocalProduct(id);
      if (!ok) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
      revalidatePath("/", "layout");
      return Response.json({ ok: true });
    }

    if (action === "duplicate") {
      const copy = await duplicateLocalProduct(id);
      if (!copy) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
      revalidatePath("/", "layout");
      return Response.json({ product: copy });
    }

    const draft = parseProduct(body);
    const product = id
      ? await updateLocalProduct(id, draft)
      : await createLocalProduct(draft);
    if (!product) return Response.json({ error: "NOT_FOUND" }, { status: 404 });

    revalidatePath("/", "layout");
    return Response.json({ product });
  } catch (error) {
    const code = error instanceof Error ? error.message : "SERVER_ERROR";
    return Response.json({ error: code }, { status: code === "NOT_FOUND" ? 404 : 400 });
  }
}
