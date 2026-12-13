import { ArrowLeft, Store as StoreIcon } from "lucide-react";
import Link from "next/link";
import { ProductImage } from "@/components/ui";
import { getPreferredLocale } from "@/lib/auth";
import { pick, t } from "@/lib/i18n";
import { storePath } from "@/lib/paths";
import { listActiveStores } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export default async function PlatformHomePage() {
  const locale = await getPreferredLocale();
  const stores = await listActiveStores();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <section className="mx-auto max-w-3xl text-center">
        <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
          {t(locale, "platformHeroTitle")}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-soft sm:text-lg">
          {t(locale, "platformHeroDesc")}
        </p>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-xl font-bold text-ink">{t(locale, "storesList")}</h2>
        {stores.length === 0 ? (
          <p className="mt-4 text-sm text-ink-soft">{t(locale, "noStores")}</p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stores.map((store) => (
              <article
                key={store.id}
                className="flex flex-col rounded-3xl bg-white p-6 ring-1 ring-sand-200/80 transition hover:-translate-y-0.5 hover:shadow-lift"
              >
                <div className="flex items-center gap-3">
                  {store.logo ? (
                    <div className="h-14 w-14 overflow-hidden rounded-2xl bg-sand-100">
                      <ProductImage src={store.logo} alt={store.name} className="h-full w-full object-cover" />
                    </div>
                  ) : (
                    <span
                      className="flex h-14 w-14 items-center justify-center rounded-2xl font-display text-xl font-bold text-white"
                      style={{ backgroundColor: store.primaryColor }}
                    >
                      {store.name.trim().charAt(0)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-lg font-bold text-ink">
                      {pick(locale, store.name, store.nameEn)}
                    </h3>
                    <p className="truncate text-xs text-ink-soft" dir="ltr">
                      /s/{store.slug}
                    </p>
                  </div>
                </div>

                <p className="mt-4 line-clamp-2 flex-1 text-sm leading-relaxed text-ink-soft">
                  {pick(locale, store.tagline, store.taglineEn) || t(locale, "footerDesc")}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  <Link
                    href={storePath(store.slug, locale)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-white transition"
                    style={{ backgroundColor: store.primaryColor }}
                  >
                    <StoreIcon className="h-4 w-4" />
                    {t(locale, "openStore")}
                  </Link>
                  <Link
                    href={`/admin/${store.slug}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-sand-100 px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-sand-200"
                  >
                    {t(locale, "openAdmin")}
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
