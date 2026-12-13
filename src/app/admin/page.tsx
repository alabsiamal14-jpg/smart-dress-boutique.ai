import Link from "next/link";
import { getAdminLocale } from "@/lib/auth";
import { isLocalAdmin } from "@/lib/local-admin-auth";
import { redirect } from "next/navigation";
import { ProductList } from "@/components/admin/product-list";
import { listLocalProducts } from "@/lib/local-products";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function LocalAdminPage() {
  if (!(await isLocalAdmin())) redirect("/admin/login");
  const locale = await getAdminLocale();
  const products = await listLocalProducts();

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">{t(locale, "lapTitle")}</h1>
          <p className="mt-1 text-sm text-ink-soft">{t(locale, "lapSubtitle")}</p>
          <p className="mt-1 text-[11px] text-ink-soft">{t(locale, "lapLocalData")}</p>
        </div>
        <Link
          href="/admin/new"
          className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
        >
          <span className="text-lg leading-none">+</span>
          {t(locale, "lapNew")}
        </Link>
      </div>

      <ProductList locale={locale} initialProducts={products} />
    </main>
  );
}
