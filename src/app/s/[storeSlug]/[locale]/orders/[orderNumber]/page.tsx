import { Check, ChevronLeft, MapPin, MessageCircle, PackageCheck, ReceiptText, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductImage } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDate, formatPrice, piecesLabel, whatsappUrl } from "@/lib/format";
import { pick, t } from "@/lib/i18n";
import { ORDER_STEPS, getOrderByNumber, paymentKey, statusKey } from "@/lib/orders";
import { getStoreContext } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Order" };

export default async function StoreOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string; locale: string; orderNumber: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const [{ storeSlug, locale: localeParam, orderNumber }, query] = await Promise.all([
    params,
    searchParams,
  ]);
  const { store, locale, base } = await getStoreContext(storeSlug, localeParam);
  const result = await getOrderByNumber(store.id, decodeURIComponent(orderNumber));
  if (!result) notFound();

  const { order, items } = result;
  const currentIndex = Math.max(0, ORDER_STEPS.indexOf(order.status as (typeof ORDER_STEPS)[number]));
  const estimatedDelivery = new Date(order.createdAt.getTime() + 3 * 86_400_000);
  const storeName = pick(locale, store.name, store.nameEn);

  const whatsappText = [
    `${t(locale, "orderHeading", { n: order.orderNumber })} — ${storeName}`,
    ...items.map((item) => `• ${item.productName} × ${item.quantity} = ${formatPrice(item.lineTotal, store.currency, locale)}`),
    `${t(locale, "total")}: ${formatPrice(order.total, store.currency, locale)}`,
    `${t(locale, "customer")}: ${order.customerName} — ${order.city}`,
  ].join("\n");
  const whatsapp = whatsappUrl(store.whatsapp, whatsappText);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <nav className="flex items-center gap-1.5 text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link href={base} className="hover:text-ink">
          {t(locale, "home")}
        </Link>
        <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-0 ltr:rotate-180" />
        <Link href={`${base}/orders`} className="hover:text-ink">
          {t(locale, "myOrders")}
        </Link>
        <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-0 ltr:rotate-180" />
        <span className="text-ink">{order.orderNumber}</span>
      </nav>

      {query.new === "1" && (
        <div className="animate-fade-up mt-5 flex flex-col items-start gap-3 rounded-3xl bg-brand-50 p-6 ring-1 ring-brand-200 sm:flex-row sm:items-center">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
            <Check className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-lg font-bold text-ink">{t(locale, "orderSuccessTitle")}</h1>
            <p className="mt-1 text-sm text-ink-soft">{t(locale, "orderSuccessDesc")}</p>
          </div>
        </div>
      )}

      <header className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">
            {t(locale, "orderHeading", { n: order.orderNumber })}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            {t(locale, "orderDate")}: {formatDate(order.createdAt, locale)}
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 ring-1 ring-brand-200">
          <PackageCheck className="h-4 w-4" />
          {t(locale, statusKey(order.status))}
        </span>
      </header>

      {order.status !== "cancelled" && (
        <ol className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ORDER_STEPS.map((step, index) => {
            const done = index <= currentIndex;
            return (
              <li
                key={step}
                className={cn(
                  "flex items-center gap-3 rounded-2xl p-4 ring-1",
                  done ? "bg-white ring-brand-200" : "bg-white/60 ring-sand-200",
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    done ? "bg-brand-700 text-white" : "bg-sand-100 text-ink-soft",
                  )}
                >
                  {done ? <Check className="h-4 w-4" /> : index + 1}
                </span>
                <span className={cn("text-sm font-semibold", done ? "text-ink" : "text-ink-soft")}>
                  {t(locale, statusKey(step))}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section className="rounded-3xl bg-white p-6 ring-1 ring-sand-200 lg:col-span-8">
          <h3 className="font-display text-base font-bold text-ink">
            {t(locale, "products")} ({piecesLabel(order.itemsCount, locale)})
          </h3>
          <ul className="mt-4 divide-y divide-sand-100">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 py-4">
                <Link
                  href={`${base}/products/${item.productSlug}`}
                  className="h-18 w-18 shrink-0 overflow-hidden rounded-2xl bg-sand-100"
                >
                  <ProductImage
                    src={item.productImage}
                    alt={item.productName}
                    className="h-full w-full object-cover"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`${base}/products/${item.productSlug}`}
                    className="line-clamp-1 font-display text-sm font-bold text-ink hover:text-brand-700"
                  >
                    {item.productName}
                  </Link>
                  {Object.keys(item.options ?? {}).length > 0 && (
                    <p className="mt-0.5 text-xs text-ink-soft">
                      {Object.entries(item.options)
                        .map(([key, value]) => `${key}: ${value}`)
                        .join(" • ")}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-ink-soft">
                    {item.quantity} × {formatPrice(item.unitPrice, store.currency, locale)}
                  </p>
                </div>
                <span className="font-display text-sm font-bold text-ink">
                  {formatPrice(item.lineTotal, store.currency, locale)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-3xl bg-white p-6 ring-1 ring-sand-200">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <ReceiptText className="h-4 w-4 text-brand-600" />
              {t(locale, "invoiceSummary")}
            </h3>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between text-ink-soft">
                <dt>{t(locale, "subtotal")}</dt>
                <dd className="font-medium text-ink">{formatPrice(order.subtotal, store.currency, locale)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-brand-700">
                  <dt>
                    {t(locale, "discount")} {order.promoCode ? `(${order.promoCode})` : ""}
                  </dt>
                  <dd className="font-medium">-{formatPrice(order.discount, store.currency, locale)}</dd>
                </div>
              )}
              <div className="flex justify-between text-ink-soft">
                <dt>{t(locale, "shipping")}</dt>
                <dd className="font-medium text-ink">
                  {order.shipping === 0 ? t(locale, "free") : formatPrice(order.shipping, store.currency, locale)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-sand-100 pt-3">
                <dt className="font-display text-base font-bold text-ink">{t(locale, "total")}</dt>
                <dd className="font-display text-lg font-bold text-brand-700">
                  {formatPrice(order.total, store.currency, locale)}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-ink-soft">
              {t(locale, "payment")}: {t(locale, paymentKey(order.paymentMethod))}
            </p>
          </div>

          <div className="rounded-3xl bg-white p-6 ring-1 ring-sand-200">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <MapPin className="h-4 w-4 text-brand-600" />
              {t(locale, "deliveryAddress")}
            </h3>
            <p className="mt-3 text-sm font-semibold text-ink">{order.customerName}</p>
            <p className="mt-1 text-sm text-ink-soft" dir="ltr">
              {order.phone}
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              {order.city} — {order.address}
            </p>
            {order.notes && (
              <p className="mt-2 text-xs text-ink-soft">
                {t(locale, "notes")}: {order.notes}
              </p>
            )}
          </div>

          <div className="rounded-3xl bg-sand-100/80 p-6">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <Truck className="h-4 w-4 text-brand-600" />
              {t(locale, "estimatedDelivery")}
            </h3>
            <p className="mt-2 text-sm text-ink-soft">{formatDate(estimatedDelivery, locale)}</p>
          </div>

          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 text-sm font-semibold text-white transition hover:brightness-95"
            >
              <MessageCircle className="h-4 w-4" />
              {t(locale, "sendOrderWhatsapp")}
            </a>
          )}
        </aside>
      </div>

      <div className="mt-8 text-center">
        <Link
          href={`${base}/products`}
          className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-7 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
        >
          {t(locale, "continueShopping")}
        </Link>
      </div>
    </div>
  );
}
