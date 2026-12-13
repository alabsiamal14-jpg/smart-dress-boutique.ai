import { Copy, FileSpreadsheet, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { ProductImage } from "@/components/ui";
import { getAdminProducts } from "@/lib/catalog";
import { getAdminLocale, requireAdmin } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ q?: string; saved?: string }>;
}) {
  const [{ storeSlug }, query] = await Promise.all([params, searchParams]);
  const { store } = await requireAdmin(storeSlug);
  const locale = await getAdminLocale();
  const products = await getAdminProducts(store.id, query.q);
  const root = `/admin/${storeSlug}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-ink">{t(locale, "adminProducts")}</h1>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`${root}/products/import`}
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink ring-1 ring-sand-200 transition hover:bg-sand-100"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {t(locale, "importProducts")}
          </Link>
          <Link
            href={`${root}/products/new`}
            className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800"
          >
            <Plus className="h-4 w-4" />
            {t(locale, "newProduct")}
          </Link>
        </div>
      </div>

      {query.saved && (
        <p className="rounded-2xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800 ring-1 ring-brand-200">
          {t(locale, "saved")}
        </p>
      )}

      <form method="get" className="relative max-w-md">
        <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
        <input
          type="search"
          name="q"
          defaultValue={query.q ?? ""}
          placeholder={t(locale, "searchProducts")}
          className="h-11 w-full rounded-full bg-white ps-11 pe-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
        />
      </form>

      <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-sand-200">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-sand-50 text-xs text-ink-soft">
              <tr>
                <th className="px-4 py-3 text-start">{t(locale, "productName")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "category")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "retailPrice")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "wholesalePrice")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "stock")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "status")}</th>
                <th className="px-4 py-3 text-end" />
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {products.map((product) => (
                <tr key={product.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-sand-100">
                        <ProductImage
                          src={product.images[0] ?? ""}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="line-clamp-1 font-semibold text-ink">{product.name}</p>
                        <p className="text-[11px] text-ink-soft" dir="ltr">
                          {product.sku}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{product.category.name}</td>
                  <td className="px-4 py-3 font-semibold text-ink">
                    {formatPrice(product.price, store.currency, locale)}
                  </td>
                  <td className="px-4 py-3 text-brand-700">
                    {product.wholesalePrice
                      ? `${formatPrice(product.wholesalePrice, store.currency, locale)} @ ${product.wholesaleMinQty}+`
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        product.stock === 0
                          ? "rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700"
                          : "text-ink"
                      }
                    >
                      {product.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        product.isActive
                          ? "rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700"
                          : "rounded-full bg-sand-100 px-2.5 py-1 text-xs font-semibold text-ink-soft"
                      }
                    >
                      {product.isActive ? t(locale, "active") : t(locale, "deactivate")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`${root}/products/${product.id}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-sand-100 hover:text-ink"
                        aria-label={t(locale, "edit")}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <form method="post" action={`/api/admin/${storeSlug}/products`}>
                        <input type="hidden" name="_action" value="duplicate" />
                        <input type="hidden" name="id" value={product.id} />
                        <button
                          type="submit"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-sand-100 hover:text-ink"
                          aria-label={t(locale, "duplicate")}
                          title={t(locale, "duplicate")}
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                      </form>
                      <form method="post" action={`/api/admin/${storeSlug}/products`}>
                        <input type="hidden" name="_action" value="delete" />
                        <input type="hidden" name="id" value={product.id} />
                        <button
                          type="submit"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-rose-50 hover:text-rose-600"
                          aria-label={t(locale, "delete")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {products.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-ink-soft">{t(locale, "noData")}</p>
        )}
      </div>
    </div>
  );
}
