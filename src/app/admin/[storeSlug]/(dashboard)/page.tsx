import { AlertTriangle, Boxes, Clock, ReceiptText, Wallet } from "lucide-react";
import Link from "next/link";
import { getAdminOverview } from "@/lib/catalog";
import { getAdminLocale, requireAdmin } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { statusKey } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const { store } = await requireAdmin(storeSlug);
  const locale = await getAdminLocale();
  const { products, orders, recentOrders, lowStock } = await getAdminOverview(store.id);
  const root = `/admin/${storeSlug}`;

  const cards = [
    { icon: Boxes, label: t(locale, "adminStatProducts"), value: String(products.total) },
    { icon: ReceiptText, label: t(locale, "statOrders"), value: String(orders.total) },
    {
      icon: Wallet,
      label: t(locale, "statRevenue"),
      value: formatPrice(orders.revenue, store.currency, locale),
    },
    { icon: Clock, label: t(locale, "statPending"), value: String(orders.pending) },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-ink">{t(locale, "dashboard")}</h1>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-3xl bg-white p-5 ring-1 ring-sand-200">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <card.icon className="h-5 w-5" />
            </span>
            <p className="mt-3 font-display text-2xl font-bold text-ink">{card.value}</p>
            <p className="text-xs text-ink-soft">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <section className="overflow-hidden rounded-3xl bg-white ring-1 ring-sand-200 xl:col-span-7">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="font-display text-sm font-bold text-ink">{t(locale, "adminRecentOrders")}</h2>
            <Link href={`${root}/orders`} className="text-xs font-semibold text-brand-700 hover:underline">
              {t(locale, "viewAll")}
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="px-5 pb-6 text-sm text-ink-soft">{t(locale, "noData")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-sand-50 text-xs text-ink-soft">
                  <tr>
                    <th className="px-4 py-2.5 text-start">{t(locale, "orderNumber")}</th>
                    <th className="px-4 py-2.5 text-start">{t(locale, "customer")}</th>
                    <th className="px-4 py-2.5 text-start">{t(locale, "total")}</th>
                    <th className="px-4 py-2.5 text-start">{t(locale, "status")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100">
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-4 py-3">
                        <Link
                          href={`${root}/orders/${order.id}`}
                          className="font-semibold text-brand-700 hover:underline"
                          dir="ltr"
                        >
                          {order.orderNumber}
                        </Link>
                        <p className="text-[11px] text-ink-soft">{formatDate(order.createdAt, locale)}</p>
                      </td>
                      <td className="px-4 py-3 text-ink">{order.customerName}</td>
                      <td className="px-4 py-3 font-semibold text-ink">
                        {formatPrice(order.total, store.currency, locale)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-sand-100 px-2.5 py-1 text-xs font-medium text-ink-soft">
                          {t(locale, statusKey(order.status))}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-white p-5 ring-1 ring-sand-200 xl:col-span-5">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold text-ink">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            {t(locale, "lowStock")}
          </h2>
          {lowStock.length === 0 ? (
            <p className="mt-4 text-sm text-ink-soft">{t(locale, "noData")}</p>
          ) : (
            <ul className="mt-3 divide-y divide-sand-100">
              {lowStock.map((product) => (
                <li key={product.id} className="flex items-center justify-between gap-3 py-3">
                  <Link
                    href={`${root}/products/${product.id}`}
                    className="line-clamp-1 text-sm font-medium text-ink hover:text-brand-700"
                  >
                    {product.name}
                  </Link>
                  <span
                    className={
                      product.stock === 0
                        ? "shrink-0 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700"
                        : "shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800"
                    }
                  >
                    {product.stock}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
