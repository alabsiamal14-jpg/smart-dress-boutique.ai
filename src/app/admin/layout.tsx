import Link from "next/link";
import type { ReactNode } from "react";
import { getAdminLocale } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { dirOf, otherLocale } from "@/lib/i18n";
import { targetStore } from "@/lib/local-products";

export const dynamic = "force-dynamic";

/** Standalone lightweight admin. The existing /admin/[storeSlug] is untouched. */
export default async function LocalAdminLayout({ children }: { children: ReactNode }) {
  const locale = await getAdminLocale();
  const store = targetStore();
  const other = otherLocale(locale);

  return (
    <div dir={dirOf(locale)} lang={locale} className="min-h-screen bg-sand-50 text-ink">
      <header className="border-b border-sand-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 font-display text-base font-bold text-white">
              ج
            </span>
            <span className="font-display text-base font-bold text-ink">{t(locale, "lapTitle")}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <a
              href={`/s/${store}/ar`}
              target="_blank"
              className="rounded-full bg-brand-50 px-3 py-2 font-semibold text-brand-700 hover:bg-brand-100"
            >
              عرض المتجر
            </a>
            <Link
              href="/admin/assistants"
              className="rounded-full bg-brand-50 px-3 py-2 font-semibold text-brand-700 hover:bg-brand-100"
            >
              {t(locale, "assistants")}
            </Link>
            <form method="post" action="/api/admin/local/auth" className="inline">
              <input type="hidden" name="_action" value="logout" />
              <button
                type="submit"
                className="rounded-full bg-sand-100 px-3 py-2 font-semibold text-ink hover:bg-sand-200"
              >
                {t(locale, "signOut")}
              </button>
            </form>
            <a
              href={`/api/locale?to=${other}&admin=1&redirect=/admin`}
              className="rounded-full bg-sand-100 px-3 py-2 font-semibold text-ink hover:bg-sand-200"
            >
              {other === "ar" ? "العربية" : "English"}
            </a>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
