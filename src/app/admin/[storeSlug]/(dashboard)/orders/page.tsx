import Link from "next/link";
import { getAdminLocale, requireAdmin } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { ORDER_STATUSES, getAdminOrders, statusKey } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ storeSlug }, query] = await Promise.all([params, searchParams]);
  const { store } = await requireAdmin(storeSlug);
  const locale = await getAdminLocale();
  const orders = await getAdminOrders(store.id, query.status);
  const root = `/admin/${storeSlug}/orders`;

  const tabs = ["", ...ORDER_STATUSES];

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold text-ink">{t(locale, "adminOrders")}</h1>

      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {tabs.map((status) => {
          const active = (query.status ?? "") === status;
          return (
            <Link
              key={status || "all"}
              href={status ? `${root}?status=${status}` : root}
              className={
                active
                  ? "shrink-0 rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white"
                  : "shrink-0 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink-soft ring-1 ring-sand-200 hover:text-ink"
              }
            >
              {status ? t(locale, statusKey(status)) : t(locale, "allStatuses")}
            </Link>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-sand-200">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-sand-50 text-xs text-ink-soft">
              <tr>
                <th className="px-4 py-3 text-start">{t(locale, "orderNumber")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "customer")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "date")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "items")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "total")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "status")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-3">
                    <Link
                      href={`${root}/${order.id}`}
                      className="font-semibold text-brand-700 hover:underline"
                      dir="ltr"
                    >
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-ink">{order.customerName}</p>
                    <p className="text-[11px] text-ink-soft">{order.city}</p>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{formatDate(order.createdAt, locale)}</td>
                  <td className="px-4 py-3 text-ink-soft">{order.itemsCount}</td>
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
        {orders.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-ink-soft">{t(locale, "noData")}</p>
        )}
      </div>
    </div>
  );
}
