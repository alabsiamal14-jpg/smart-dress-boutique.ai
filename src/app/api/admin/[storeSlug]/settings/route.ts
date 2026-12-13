import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { stores } from "@/db/schema";
import { num, str } from "@/lib/admin-forms";
import { requireAdminMutation } from "@/lib/auth";
import { JSON_MODE } from "@/lib/runtime";
import { jsonDb } from "@/lib/json-db";
import { COLLECTIONS } from "@/lib/collections";
import { CURRENCY_CODES } from "@/lib/format";
import { redirectTo } from "@/lib/redirect";
import { readFile, saveUpload } from "@/lib/upload";

export const dynamic = "force-dynamic";

const HEX = /^#[0-9a-fA-F]{6}$/;
const PRICE_MODES = new Set(["retail", "wholesale", "both"]);

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  const { storeSlug } = await params;
  const auth = await requireAdminMutation(storeSlug);
  if (!auth) return redirectTo(request, `/admin/${storeSlug}/login`, 303);
  const { store } = auth;
  const form = await request.formData();
  const back = (query: string) => redirectTo(request, `/admin/${storeSlug}/settings${query}`, 303);

  const name = str(form, "name");
  if (name.length < 2) return back("?error=name");

  let logo = str(form, "logo");
  let heroImage = str(form, "heroImage");
  const logoFile = readFile(form, "logoFile");
  const heroFile = readFile(form, "heroImageFile");
  if (logoFile) {
    try {
      logo = await saveUpload(store.id, logoFile);
    } catch {
      // keep the URL when the upload is rejected
    }
  }
  if (heroFile) {
    try {
      heroImage = await saveUpload(store.id, heroFile);
    } catch {
      // keep the URL when the upload is rejected
    }
  }

  const primaryColor = str(form, "primaryColor");
  const accentColor = str(form, "accentColor");
  const currency = str(form, "currency");
  const priceMode = str(form, "priceMode");
  const collectionImages: Record<string, string> = {};
  for (const collection of COLLECTIONS) {
    const value = str(form, `collection.${collection.slug}`);
    if (value) collectionImages[collection.slug] = value;
  }

  const values = {
    name,
    nameEn: str(form, "nameEn"),
    tagline: str(form, "tagline"),
    taglineEn: str(form, "taglineEn"),
    logo,
    primaryColor: HEX.test(primaryColor) ? primaryColor : store.primaryColor,
    accentColor: HEX.test(accentColor) ? accentColor : store.accentColor,
    currency: CURRENCY_CODES.includes(currency) ? currency : store.currency,
    whatsapp: str(form, "whatsapp"),
    phone: str(form, "phone"),
    email: str(form, "email"),
    address: str(form, "address"),
    instagram: str(form, "instagram"),
    facebook: str(form, "facebook"),
    tiktok: str(form, "tiktok"),
    snapchat: str(form, "snapchat"),
    xTwitter: str(form, "xTwitter"),
    announcement: str(form, "announcement"),
    announcementEn: str(form, "announcementEn"),
    heroTitle: str(form, "heroTitle"),
    heroTitleEn: str(form, "heroTitleEn"),
    heroSubtitle: str(form, "heroSubtitle"),
    heroSubtitleEn: str(form, "heroSubtitleEn"),
    heroImage: heroImage || "/images/hero.jpg",
    collectionImages,
    priceMode: PRICE_MODES.has(priceMode) ? priceMode : store.priceMode,
    freeShippingThreshold: Math.max(0, num(form, "freeShippingThreshold", store.freeShippingThreshold)),
    shippingFee: Math.max(0, num(form, "shippingFee", store.shippingFee)),
    customDomain: str(form, "customDomain").toLowerCase() || null,
  };

  try {
    if (JSON_MODE) {
      await jsonDb.saveStore(Number(store.id), values);
    } else {
      await db.update(stores).set(values).where(eq(stores.id, store.id));
    }
  } catch (error) {
    console.error("store settings update failed", error);
    return back("?error=domain");
  }

  revalidatePath("/", "layout");
  return back("?saved=1");
}
