import { Lock, Plus, Power } from "lucide-react";
import Link from "next/link";
import { getPreferredLocale, isPlatformAdmin, platformPasswordConfigured } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { storePath } from "@/lib/paths";
import { JSON_MODE } from "@/lib/runtime";
import { listStores } from "@/lib/tenant";

export const dynamic = "force-dynamic";

const ERROR_KEYS = {
  invalid_slug: "errSlugExists",
  slug_taken: "errSlugExists",
  invalid_input: "errNameRequired",
  auth: "invalidCredentials",
  short: "errPasswordShort",
  mismatch: "errPasswordMismatch",
} as const;

export default async function PlatformAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; created?: string; saved?: string }>;
}) {
  const locale = await getPreferredLocale();
  const params = await searchParams;
  const authed = await isPlatformAdmin();
  const configured = await platformPasswordConfigured();

  if (!authed) {
    const errorKey = params.error ? ERROR_KEYS[params.error as keyof typeof ERROR_KEYS] : undefined;
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-3xl bg-white p-8 ring-1 ring-sand-200">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <Lock className="h-6 w-6" />
          </span>

          {!configured ? (
            JSON_MODE && process.env.ALLOW_ADMIN_SETUP !== "true" ? (
              <>
                <h1 className="mt-4 font-display text-2xl font-bold text-ink">
                  {t(locale, "platformLogin")}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {locale === "ar"
                    ? "تعيين كلمة مرور مدير المنصة معطّل للزوار في وضع معاينة الواجهة."
                    : "Platform admin password setup is disabled for public visitors during frontend preview."}
                </p>
                <Link
                  href="/"
                  className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-brand-700 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
                >
                  {t(locale, "home")}
                </Link>
              </>
            ) : (
            // First run: no password exists yet, so the owner creates one here.
            <>
              <h1 className="mt-4 font-display text-2xl font-bold text-ink">
                {t(locale, "platformSetupTitle")}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {t(locale, "platformSetupDesc")}
              </p>
              <form method="post" action="/api/platform/auth" className="mt-6 space-y-4">
                <input type="hidden" name="_action" value="setup" />
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
                    {t(locale, "newPassword")}
                  </label>
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    dir="ltr"
                    className="h-12 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
                    {t(locale, "confirmPassword")}
                  </label>
                  <input
                    type="password"
                    name="confirm"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    dir="ltr"
                    className="h-12 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
                  />
                </div>
                {errorKey && <p className="text-sm font-medium text-rose-600">{t(locale, errorKey)}</p>}
                <button
                  type="submit"
                  className="w-full rounded-full bg-brand-700 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
                >
                  {t(locale, "platformSetupButton")}
                </button>
              </form>
            </>
            )
          ) : (
            <>
              <h1 className="mt-4 font-display text-2xl font-bold text-ink">
                {t(locale, "platformLogin")}
              </h1>
              <form method="post" action="/api/platform/auth" className="mt-6 space-y-4">
                <input type="hidden" name="_action" value="login" />
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
                    {t(locale, "platformPassword")}
                  </label>
                  <input
                    type="password"
                    name="password"
                    required
                    autoComplete="current-password"
                    dir="ltr"
                    className="h-12 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
                  />
                </div>
                {errorKey && <p className="text-sm font-medium text-rose-600">{t(locale, errorKey)}</p>}
                <button
                  type="submit"
                  className="w-full rounded-full bg-brand-700 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
                >
                  {t(locale, "signIn")}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    );
  }

  const stores = await listStores();
  const errorKey = params.error ? ERROR_KEYS[params.error as keyof typeof ERROR_KEYS] : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-ink">{t(locale, "platformTitle")}</h1>
        <form method="post" action="/api/platform/auth">
          <input type="hidden" name="_action" value="logout" />
          <button className="rounded-full bg-sand-100 px-4 py-2 text-sm font-semibold text-ink hover:bg-sand-200">
            {t(locale, "signOut")}
          </button>
        </form>
      </div>

      {params.created && (
        <p className="mt-4 rounded-2xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800 ring-1 ring-brand-200">
          {t(locale, "storeCreated")}
        </p>
      )}
      {errorKey && (
        <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {t(locale, errorKey)}
        </p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <section className="lg:col-span-5">
          <div className="rounded-3xl bg-white p-6 ring-1 ring-sand-200">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <Plus className="h-4 w-4 text-brand-600" />
              {t(locale, "createStore")}
            </h2>
            <form method="post" action="/api/platform/stores" className="mt-4 space-y-3">
              <input type="hidden" name="_action" value="create" />
              {[
                { name: "name", label: t(locale, "storeName") },
                { name: "nameEn", label: t(locale, "storeNameEn"), optional: true },
                { name: "slug", label: t(locale, "storeSlug"), dir: "ltr" },
                { name: "ownerEmail", label: t(locale, "ownerEmail"), type: "email", dir: "ltr" },
                { name: "ownerPassword", label: t(locale, "ownerPassword"), type: "password", dir: "ltr" },
              ].map((field) => (
                <div key={field.name}>
                  <label className="mb-1 block text-xs font-semibold text-ink-soft">
                    {field.label}
                    {field.optional ? ` (${t(locale, "optional")})` : ""}
                  </label>
                  <input
                    name={field.name}
                    type={field.type ?? "text"}
                    required={!field.optional}
                    dir={field.dir}
                    className="h-11 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
                  />
                </div>
              ))}
              <label className="flex items-center gap-2 text-sm text-ink-soft">
                <input type="checkbox" name="seedSample" value="1" className="h-4 w-4 accent-brand-700" />
                {t(locale, "seedSample")}
              </label>
              <button
                type="submit"
                className="w-full rounded-full bg-brand-700 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
              >
                {t(locale, "createStore")}
              </button>
            </form>
          </div>
        </section>

        <section className="lg:col-span-7">
          <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-sand-200">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
              <thead className="bg-sand-50 text-xs text-ink-soft">
                <tr>
                  <th className="px-4 py-3 text-start">{t(locale, "storeName")}</th>
                  <th className="px-4 py-3 text-start">{t(locale, "status")}</th>
                  <th className="px-4 py-3 text-end" />
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {stores.map((store) => (
                  <tr key={store.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{store.name}</p>
                      <p className="text-xs text-ink-soft" dir="ltr">
                        /s/{store.slug}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          store.isActive
                            ? "rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700"
                            : "rounded-full bg-sand-100 px-2.5 py-1 text-xs font-semibold text-ink-soft"
                        }
                      >
                        {store.isActive ? t(locale, "active") : t(locale, "deactivate")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={storePath(store.slug, locale)}
                          className="rounded-full bg-sand-100 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand-200"
                        >
                          {t(locale, "openStore")}
                        </Link>
                        <Link
                          href={`/admin/${store.slug}`}
                          className="rounded-full bg-sand-100 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand-200"
                        >
                          {t(locale, "openAdmin")}
                        </Link>
                        <form method="post" action="/api/platform/stores">
                          <input type="hidden" name="_action" value="toggle" />
                          <input type="hidden" name="storeId" value={store.id} />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 rounded-full bg-sand-100 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand-200"
                          >
                            <Power className="h-3.5 w-3.5" />
                            {store.isActive ? t(locale, "deactivate") : t(locale, "activate")}
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
