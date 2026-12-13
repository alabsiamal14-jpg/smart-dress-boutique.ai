import { ProductImage } from "@/components/ui";
import { getAdminLocale, requireAdmin } from "@/lib/auth";
import { COLLECTIONS, collectionImage, collectionTitle } from "@/lib/collections";
import { CURRENCY_CODES } from "@/lib/format";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ saved?: string; error?: string; pw?: string; pwError?: string }>;
}) {
  const [{ storeSlug }, query] = await Promise.all([params, searchParams]);
  const { store } = await requireAdmin(storeSlug);
  const locale = await getAdminLocale();

  const input =
    "h-11 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500";
  const label = "mb-1 block text-xs font-semibold text-ink-soft";
  const section = "rounded-3xl bg-white p-5 ring-1 ring-sand-200";
  const heading = "font-display text-base font-bold text-ink";

  const text = (name: keyof typeof store, labelKey: Parameters<typeof t>[1], dir?: "ltr") => (
    <div>
      <label className={label}>{t(locale, labelKey)}</label>
      <input name={name} defaultValue={String(store[name] ?? "")} dir={dir} className={input} />
    </div>
  );

  const passwordError =
    query.pwError === "current"
      ? t(locale, "errCurrentPassword")
      : query.pwError === "short"
        ? t(locale, "errPasswordShort")
        : query.pwError === "mismatch"
          ? t(locale, "errPasswordMismatch")
          : null;

  return (
    <>
    <form
      method="post"
      action={`/api/admin/${storeSlug}/settings`}
      encType="multipart/form-data"
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-ink">{t(locale, "settingsTitle")}</h1>
        <button
          type="submit"
          className="rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800"
        >
          {t(locale, "saveSettings")}
        </button>
      </div>

      {query.saved && (
        <p className="rounded-2xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800 ring-1 ring-brand-200">
          {t(locale, "saved")}
        </p>
      )}
      {query.error && (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {t(locale, "errSlugExists")}
        </p>
      )}

      <section className={section}>
        <h2 className={heading}>{t(locale, "storeIdentity")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {text("name", "storeName")}
          {text("nameEn", "storeNameEn", "ltr")}
          {text("tagline", "tagline")}
          {text("taglineEn", "taglineEn", "ltr")}
          <div>
            <label className={label}>{t(locale, "primaryColor")}</label>
            <div className="flex items-center gap-2">
              <input type="color" name="primaryColor" defaultValue={store.primaryColor} className="h-11 w-14 rounded-xl bg-sand-50 p-1 ring-1 ring-sand-200" />
              <span className="text-xs text-ink-soft" dir="ltr">
                {store.primaryColor}
              </span>
            </div>
          </div>
          <div>
            <label className={label}>{t(locale, "accentColor")}</label>
            <div className="flex items-center gap-2">
              <input type="color" name="accentColor" defaultValue={store.accentColor} className="h-11 w-14 rounded-xl bg-sand-50 p-1 ring-1 ring-sand-200" />
              <span className="text-xs text-ink-soft" dir="ltr">
                {store.accentColor}
              </span>
            </div>
          </div>
          <div>
            <label className={label}>{t(locale, "currencyLabel")}</label>
            <select name="currency" defaultValue={store.currency} className={input}>
              {CURRENCY_CODES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className={label}>{t(locale, "logo")}</label>
            <div className="flex flex-wrap items-center gap-3">
              {store.logo && (
                <div className="h-14 w-14 overflow-hidden rounded-2xl bg-sand-100 ring-1 ring-sand-200">
                  <ProductImage src={store.logo} alt="" className="h-full w-full object-cover" />
                </div>
              )}
              <input name="logo" defaultValue={store.logo} dir="ltr" className={`${input} flex-1`} />
              <input type="file" name="logoFile" accept="image/jpeg,image/png,image/webp,image/gif" className="text-sm" />
            </div>
          </div>
        </div>
      </section>

      <section className={section}>
        <h2 className={heading}>{t(locale, "priceMode")}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(["both", "wholesale", "retail"] as const).map((mode) => (
            <label key={mode} className="flex cursor-pointer items-start gap-2 rounded-2xl bg-sand-50 p-4 ring-1 ring-sand-200">
              <input
                type="radio"
                name="priceMode"
                value={mode}
                defaultChecked={store.priceMode === mode}
                className="mt-1 h-4 w-4 accent-brand-700"
              />
              <span>
                <span className="block font-display text-sm font-bold text-ink">
                  {t(locale, mode === "both" ? "priceModeBoth" : mode === "wholesale" ? "priceModeWholesale" : "priceModeRetail")}
                </span>
                <span className="block text-xs text-ink-soft">
                  {t(locale, mode === "both" ? "priceModeBothDesc" : mode === "wholesale" ? "priceModeWholesaleDesc" : "priceModeRetailDesc")}
                </span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className={section}>
        <h2 className={heading}>{t(locale, "contactInfo")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label}>{t(locale, "whatsapp")}</label>
            <input name="whatsapp" defaultValue={store.whatsapp} dir="ltr" placeholder="966501234567" className={input} />
            <p className="mt-1 text-[11px] text-ink-soft">{t(locale, "whatsappHelp")}</p>
          </div>
          {text("phone", "phone", "ltr")}
          {text("email", "email", "ltr")}
          {text("address", "addressLabel")}
          <div className="sm:col-span-2">
            <h3 className="font-display text-sm font-bold text-ink">{t(locale, "socialMedia")}</h3>
            <p className="mt-1 text-[11px] text-ink-soft">{t(locale, "socialHint")}</p>
          </div>
          {text("instagram", "instagram", "ltr")}
          {text("facebook", "facebook", "ltr")}
          {text("tiktok", "tiktok", "ltr")}
          {text("snapchat", "snapchat", "ltr")}
          {text("xTwitter", "xTwitter", "ltr")}
          {text("announcement", "announcement")}
          {text("announcementEn", "announcementEn", "ltr")}
        </div>
      </section>

      <section className={section}>
        <h2 className={heading}>{t(locale, "heroSection")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {text("heroTitle", "heroTitleLabel")}
          {text("heroTitleEn", "heroTitleLabelEn", "ltr")}
          {text("heroSubtitle", "heroSubtitleLabel")}
          {text("heroSubtitleEn", "heroSubtitleLabelEn", "ltr")}
          <div className="sm:col-span-2">
            <label className={label}>{t(locale, "heroImage")}</label>
            <div className="flex flex-wrap items-center gap-3">
              <input name="heroImage" defaultValue={store.heroImage} dir="ltr" className={`${input} flex-1`} />
              <input type="file" name="heroImageFile" accept="image/jpeg,image/png,image/webp,image/gif" className="text-sm" />
            </div>
          </div>
        </div>
      </section>

      <section className={section}>
        <h2 className={heading}>{t(locale, "collectionImages")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COLLECTIONS.map((collection) => (
            <div key={collection.slug}>
              <label className={label}>{collectionTitle(collection, locale)}</label>
              <div className="flex items-center gap-2">
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-sand-100">
                  <ProductImage
                    src={collectionImage(collection.slug, store.collectionImages)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
                <input
                  name={`collection.${collection.slug}`}
                  defaultValue={collectionImage(collection.slug, store.collectionImages)}
                  dir="ltr"
                  className={input}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={section}>
        <h2 className={heading}>{t(locale, "shippingSettings")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className={label}>{t(locale, "freeShippingThreshold")}</label>
            <input type="number" step="0.01" min={0} name="freeShippingThreshold" defaultValue={store.freeShippingThreshold} dir="ltr" className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "shippingFee")}</label>
            <input type="number" step="0.01" min={0} name="shippingFee" defaultValue={store.shippingFee} dir="ltr" className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "customDomain")}</label>
            <input name="customDomain" defaultValue={store.customDomain ?? ""} dir="ltr" placeholder="shop.example.com" className={input} />
            <p className="mt-1 text-[11px] text-ink-soft">{t(locale, "customDomainHelp")}</p>
          </div>
        </div>
      </section>
    </form>

    <form
      method="post"
      action={`/api/admin/${storeSlug}/password`}
      className="mt-5 rounded-3xl bg-white p-5 ring-1 ring-sand-200"
    >
      <h2 className={heading}>{t(locale, "security")}</h2>
      {query.pw && (
        <p className="mt-3 rounded-2xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800 ring-1 ring-brand-200">
          {t(locale, "passwordChanged")}
        </p>
      )}
      {passwordError && (
        <p className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {passwordError}
        </p>
      )}
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {[
          { name: "currentPassword", label: t(locale, "currentPassword") },
          { name: "password", label: t(locale, "newPassword") },
          { name: "confirm", label: t(locale, "confirmPassword") },
        ].map((field) => (
          <div key={field.name}>
            <label className={label}>{field.label}</label>
            <input
              type="password"
              name={field.name}
              required
              minLength={8}
              autoComplete={field.name === "currentPassword" ? "current-password" : "new-password"}
              dir="ltr"
              className={input}
            />
          </div>
        ))}
      </div>
      <button
        type="submit"
        className="mt-4 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-ink/90"
      >
        {t(locale, "changePassword")}
      </button>
    </form>
    </>
  );
}
