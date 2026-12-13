"use client";

import { ArrowLeft, PackageSearch, ReceiptText } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useStoreMeta } from "@/components/store-provider";
import { formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";

type RecentOrder = { orderNumber: string; total: number };

export default function StoreOrdersPage() {
  const router = useRouter();
  const { base, locale, currency, store } = useStoreMeta();
  const [value, setValue] = useState("");
  const [recent, setRecent] = useState<RecentOrder[]>([]);

  useEffect(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(`jumla.orders.v1.${store.id}`) ?? "[]");
      // Hydration from localStorage must happen after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(parsed)) setRecent(parsed);
    } catch {
      // ignore corrupted storage
    }
  }, [store.id]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const term = value.trim().toUpperCase();
    if (!term) return;
    router.push(`${base}/orders/${encodeURIComponent(term)}`);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl bg-white p-6 ring-1 ring-sand-200 sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <ReceiptText className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink">{t(locale, "trackTitle")}</h1>
        <p className="mt-2 text-sm text-ink-soft">{t(locale, "trackDesc")}</p>

        <form onSubmit={submit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="JML-2604-XXXXX"
            dir="ltr"
            aria-label={t(locale, "orderNumber")}
            className="h-12 flex-1 rounded-2xl bg-sand-50 px-4 text-sm uppercase outline-none ring-1 ring-sand-200 focus:ring-brand-500"
          />
          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand-700 px-7 text-sm font-semibold text-white transition hover:bg-brand-800"
          >
            <PackageSearch className="h-4 w-4" />
            {t(locale, "viewOrder")}
          </button>
        </form>

        {recent.length > 0 && (
          <div className="mt-8 border-t border-sand-100 pt-6">
            <h2 className="font-display text-sm font-bold text-ink">{t(locale, "recentOrders")}</h2>
            <ul className="mt-3 space-y-2">
              {recent.map((order) => (
                <li key={order.orderNumber}>
                  <Link
                    href={`${base}/orders/${order.orderNumber}`}
                    className="flex items-center justify-between rounded-2xl bg-sand-50 px-4 py-3 text-sm transition hover:bg-sand-100"
                  >
                    <span className="font-semibold text-ink" dir="ltr">
                      {order.orderNumber}
                    </span>
                    <span className="flex items-center gap-2 text-ink-soft">
                      {formatPrice(order.total, currency, locale)}
                      <ArrowLeft className="h-4 w-4" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
