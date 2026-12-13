import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { stores } from "@/db/schema";
import { createStore } from "@/db/seed";
import { hasPlatformSession, hashPassword } from "@/lib/auth";
import { jsonDb } from "@/lib/json-db";
import { redirectTo } from "@/lib/redirect";
import { JSON_MODE } from "@/lib/runtime";

export const dynamic = "force-dynamic";

function back(request: NextRequest, query: string) {
  return redirectTo(request, `/platform${query}`, 303);
}

export async function POST(request: NextRequest) {
  if (!(await hasPlatformSession())) return back(request, "?error=auth");

  const form = await request.formData();
  const action = String(form.get("_action") ?? "create");
  await ensureDatabaseReady();

  if (action === "toggle") {
    const storeId = Number(form.get("storeId"));
    if (JSON_MODE) {
      const store = (await jsonDb.stores()).find((row) => row.id === storeId);
      if (store) await jsonDb.saveStore(storeId, { isActive: !store.isActive });
      return back(request, "?saved=1");
    }
    const [store] = await db.select().from(stores).where(eq(stores.id, storeId)).limit(1);
    if (store) {
      await db.update(stores).set({ isActive: !store.isActive }).where(eq(stores.id, store.id));
    }
    return back(request, "?saved=1");
  }

  const name = String(form.get("name") ?? "").trim();
  const ownerEmail = String(form.get("ownerEmail") ?? "").trim().toLowerCase();
  const ownerPassword = String(form.get("ownerPassword") ?? "");
  if (name.length < 2 || !ownerEmail.includes("@") || ownerPassword.length < 8) {
    return back(request, "?error=invalid_input");
  }

  try {
    if (JSON_MODE) {
      const slug = String(form.get("slug") ?? "").trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(slug)) {
        return back(request, "?error=invalid_slug");
      }
      if (await jsonDb.store(slug)) {
        return back(request, "?error=slug_taken");
      }
      const saved = await jsonDb.saveStoreRecord({
        slug,
        name,
        nameEn: String(form.get("nameEn") ?? ""),
        tagline: "",
        taglineEn: "",
        logo: "",
        primaryColor: "#1b7a64",
        accentColor: "#e3a53a",
        currency: "SAR",
        priceMode: "both",
        heroImage: "/images/hero.jpg",
        collectionImages: {},
        freeShippingThreshold: 500,
        shippingFee: 35,
        isActive: true,
        whatsapp: "967777627595",
        phone: "777627595",
        email: "",
        address: "",
        instagram: "",
        facebook: "",
        tiktok: "",
        snapchat: "",
        xTwitter: "",
        announcement: "",
        announcementEn: "",
        heroTitle: "",
        heroTitleEn: "",
        heroSubtitle: "",
        heroSubtitleEn: "",
        customDomain: null,
        createdAt: new Date().toISOString(),
      });
      await jsonDb.addUser({
        storeId: saved.id,
        email: ownerEmail,
        passwordHash: hashPassword(ownerPassword),
        name,
        role: "owner",
      });
      return back(request, "?created=1");
    }
    await createStore({
      name,
      nameEn: String(form.get("nameEn") ?? ""),
      slug: String(form.get("slug") ?? ""),
      ownerEmail,
      ownerPassword,
      seedSample: form.get("seedSample") === "1",
    });
    return back(request, "?created=1");
  } catch (error) {
    const code = error instanceof Error ? error.message : "invalid_input";
    return back(request, `?error=${code === "SLUG_TAKEN" ? "slug_taken" : code === "INVALID_SLUG" ? "invalid_slug" : "invalid_input"}`);
  }
}
