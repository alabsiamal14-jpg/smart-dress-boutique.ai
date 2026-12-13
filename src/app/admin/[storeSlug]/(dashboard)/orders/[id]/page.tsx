import { ArrowRight, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductImage } from "@/components/ui";
import { getAdminLocale, requireAdmin } from "@/lib/auth";
import { formatDate, formatPrice, whatsappUrl } from "@/lib/format";
import { t } from "@/lib/i18n";
import { ORDER_STATUSES, getAdminOrder, paymentKey, statusKey } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string; id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const [{ storeSlug, id }, query] = await Promise.all([params, searchParams]);
  const { store } = await requireAdmin(storeSlug);
  const locale = await getAdminLocale();
  const result = await getAdminOrder(store.id, Number(id));
  if (!result) notFound();

  const { order, items } = result;
  const root = `/admin/${storeSlug}/orders`;
  const customerWhatsapp = whatsappUrl(order.phone, `${t(locale, "orderHeading", { n: order.orderNumber })}`);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink" dir="ltr">
            {order.orderNumber}
          </h1>
          <p className="text-sm text-ink-soft">
            {formatDate(order.createdAt, locale)} • {t(locale, paymentKey(order.paymentMethod))}
          </p>
        </div>
        <Link
          href={root}
          className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-4 py-2.5 text-sm font-semibold text-ink hover:bg-sand-200"
        >
          <ArrowRight className="h-4 w-4" />
          {t(locale, "backToOrders")}
        </Link>
      </div>

      {query.saved && (
        <p className="rounded-2xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800 ring-1 ring-brand-200">
          {t(locale, "saved")}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        <section className="overflow-hidden rounded-3xl bg-white ring-1 ring-sand-200 xl:col-span-7">
          <table className="w-full text-sm">
            <thead className="bg-sand-50 text-xs text-ink-soft">
              <tr>
                <th className="px-4 py-3 text-start">{t(locale, "products")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "quantity")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "total")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-sand-100">
                        <ProductImage src={item.productImage} alt={item.productName} className="h-full w-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <p className="line-clamp-1 font-semibold text-ink">{item.productName}</p>
                        {Object.keys(item.options ?? {}).length > 0 && (
                          <p className="text-[11px] text-ink-soft">
                            {Object.entries(item.options)
                              .map(([key, value]) => `${key}: ${value}`)
                              .join(" • ")}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    {item.quantity} × {formatPrice(item.unitPrice, store.currency, locale)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-ink">
                    {formatPrice(item.lineTotal, store.currency, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="space-y-2 border-t border-sand-100 p-5 text-sm">
            <div className="flex justify-between text-ink-soft">
              <dt>{t(locale, "subtotal")}</dt>
              <dd>{formatPrice(order.subtotal, store.currency, locale)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-brand-700">
                <dt>
                  {t(locale, "discount")} {order.promoCode ? `(${order.promoCode})` : ""}
                </dt>
                <dd>-{formatPrice(order.discount, store.currency, locale)}</dd>
              </div>
            )}
            <div className="flex justify-between text-ink-soft">
              <dt>{t(locale, "shipping")}</dt>
              <dd>{order.shipping === 0 ? t(locale, "free") : formatPrice(order.shipping, store.currency, locale)}</dd>
            </div>
            <div className="flex justify-between border-t border-sand-100 pt-2 font-display text-base font-bold text-ink">
              <dt>{t(locale, "total")}</dt>
              <dd className="text-brand-700">{formatPrice(order.total, store.currency, locale)}</dd>
            </div>
          </dl>
        </section>

        <aside className="space-y-4 xl:col-span-5">
          <div className="rounded-3xl bg-white p-5 ring-1 ring-sand-200">
            <h2 className="font-display text-sm font-bold text-ink">{t(locale, "status")}</h2>
            <form method="post" action={`/api/admin/${storeSlug}/orders`} className="mt-3 flex gap-2">
              <input type="hidden" name="orderId" value={order.id} />
              <select
                name="status"
                defaultValue={order.status}
                className="h-11 flex-1 rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
              >
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {t(locale, statusKey(status))}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-2xl bg-brand-700 px-5 text-sm font-semibold text-white transition hover:bg-brand-800"
              >
                {t(locale, "updateStatus")}
              </button>
            </form>
          </div>

          <div className="rounded-3xl bg-white p-5 ring-1 ring-sand-200">
            <h2 className="font-display text-sm font-bold text-ink">{t(locale, "customer")}</h2>
            <p className="mt-3 font-semibold text-ink">{order.customerName}</p>
            <p className="mt-1 flex items-center gap-2 text-sm text-ink-soft" dir="ltr">
              <Phone className="h-3.5 w-3.5" />
              {order.phone}
            </p>
            {order.email && (
              <p className="mt-1 text-sm text-ink-soft" dir="ltr">
                {order.email}
              </p>
            )}
            <p className="mt-2 text-sm text-ink-soft">
              {order.city} — {order.address}
            </p>
            {order.notes && (
              <p className="mt-2 rounded-xl bg-sand-50 p-3 text-xs text-ink-soft">
                {order.notes}
              </p>
            )}
            {customerWhatsapp && (
              <a
                href={customerWhatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#25D366]/10 px-4 py-2 text-sm font-semibold text-[#1a8f4a] hover:bg-[#25D366]/20"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
