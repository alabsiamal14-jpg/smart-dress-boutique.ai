"use client";

import { ArrowLeft, MessageCircle, Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { formatPrice, piecesLabel, whatsappUrl } from "@/lib/format";
import { pick, t } from "@/lib/i18n";
import { useStore, useStoreMeta } from "./store-provider";
import { ProductImage, cn } from "./ui";

export function CartDrawer() {
  const { base, locale, currency, store } = useStoreMeta();
  const {
    isCartOpen,
    closeCart,
    lines,
    itemCount,
    subtotal,
    savings,
    shipping,
    total,
    amountToFreeShipping,
    freeShippingThreshold,
    updateQuantity,
    removeItem,
  } = useStore();

  useEffect(() => {
    document.body.style.overflow = isCartOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isCartOpen]);

  const progress = Math.min(100, (subtotal / Math.max(1, freeShippingThreshold)) * 100);
  const storeName = pick(locale, store.name, store.nameEn);
  const whatsappText = [
    `${t(locale, "orderViaWhatsapp")} — ${storeName}`,
    ...lines.map(
      (line) =>
        `• ${line.name} × ${line.quantity} = ${formatPrice(line.lineTotal, currency, locale)}`,
    ),
    `${t(locale, "total")}: ${formatPrice(total, currency, locale)}`,
  ].join("\n");
  const whatsapp = whatsappUrl(store.whatsapp, whatsappText);

  return (
    <div
      className={cn("fixed inset-0 z-50", isCartOpen ? "pointer-events-auto" : "pointer-events-none")}
      aria-hidden={!isCartOpen}
    >
      <div
        onClick={closeCart}
        className={cn(
          "absolute inset-0 bg-ink/45 backdrop-blur-xs transition-opacity duration-300",
          isCartOpen ? "opacity-100" : "opacity-0",
        )}
      />

      <aside
        role="dialog"
        aria-label={t(locale, "cart")}
        className={cn(
          "absolute inset-y-0 end-0 flex w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ease-out",
          isCartOpen ? "translate-x-0" : "rtl:-translate-x-full ltr:translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-sand-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-ink">{t(locale, "cart")}</h2>
              <p className="text-xs text-ink-soft">{piecesLabel(itemCount, locale)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition hover:bg-sand-100 hover:text-ink"
            aria-label={t(locale, "close")}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {lines.length > 0 && (
          <div className="border-b border-sand-100 bg-sand-50/70 px-5 py-3">
            <div className="flex items-center gap-2 text-xs text-ink-soft">
              <Truck className="h-4 w-4 text-brand-600" />
              {amountToFreeShipping > 0 ? (
                <span>
                  {t(locale, "addForFreeShipping", {
                    amount: formatPrice(amountToFreeShipping, currency, locale),
                  })}
                </span>
              ) : (
                <span className="font-semibold text-brand-700">{t(locale, "qualifiedFreeShipping")}</span>
              )}
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand-200">
              <div
                className="h-full rounded-full bg-gradient-to-l from-brand-400 to-brand-600 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-sand-100 text-sand-300">
              <ShoppingBag className="h-9 w-9" />
            </span>
            <div>
              <p className="font-display text-lg font-bold text-ink">{t(locale, "cartEmptyTitle")}</p>
              <p className="mt-1 text-sm text-ink-soft">{t(locale, "cartEmptyDesc")}</p>
            </div>
            <Link
              href={`${base}/products`}
              onClick={closeCart}
              className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
            >
              {t(locale, "browseProducts")}
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-sand-100 overflow-y-auto px-5">
              {lines.map((line) => (
                <li key={line.key} className="flex gap-3 py-4">
                  <Link
                    href={`${base}/products/${line.slug}`}
                    onClick={closeCart}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-sand-100"
                  >
                    <ProductImage src={line.image} alt={line.name} className="h-full w-full object-cover" />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`${base}/products/${line.slug}`}
                        onClick={closeCart}
                        className="line-clamp-2 text-sm font-semibold leading-snug text-ink hover:text-brand-700"
                      >
                        {line.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(line.key)}
                        className="shrink-0 rounded-full p-1 text-ink-soft transition hover:bg-rose-50 hover:text-rose-600"
                        aria-label={t(locale, "removeItem")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {Object.keys(line.options).length > 0 && (
                      <p className="mt-0.5 text-xs text-ink-soft">
                        {Object.entries(line.options)
                          .map(([key, value]) => `${key}: ${value}`)
                          .join(" • ")}
                      </p>
                    )}

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-brand-700">
                        {formatPrice(line.unitPrice, currency, locale)}
                      </span>
                      <span className="text-ink-soft">{t(locale, "perPiece")}</span>
                      {line.lineSavings > 0 && (
                        <span className="rounded-full bg-rose-50 px-2 py-0.5 font-medium text-rose-700">
                          {t(locale, "savedWholesale", {
                            amount: formatPrice(line.lineSavings, currency, locale),
                          })}
                        </span>
                      )}
                    </div>

                    {line.nextTier && (
                      <p className="mt-1 text-[11px] text-ink-soft">
                        {t(locale, "addToNextTier", {
                          qty: piecesLabel(line.unitsToNextTier, locale),
                          price: formatPrice(line.nextTier.price, currency, locale),
                        })}
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full ring-1 ring-sand-200">
                        <button
                          type="button"
                          onClick={() => updateQuantity(line.key, line.quantity - 1)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition hover:bg-sand-100 hover:text-ink"
                          aria-label={t(locale, "decrease")}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-9 text-center text-sm font-semibold">{line.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(line.key, line.quantity + 1)}
                          disabled={line.quantity >= line.stock}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition hover:bg-sand-100 hover:text-ink disabled:opacity-40"
                          aria-label={t(locale, "increase")}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="font-display text-sm font-bold text-ink">
                        {formatPrice(line.lineTotal, currency, locale)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-sand-100 bg-white px-5 py-4">
              <dl className="space-y-2 text-sm">
                {savings > 0 && (
                  <div className="flex items-center justify-between text-rose-700">
                    <dt>{t(locale, "savedWholesale", { amount: "" }).trim()}</dt>
                    <dd className="font-semibold">-{formatPrice(savings, currency, locale)}</dd>
                  </div>
                )}
                <div className="flex items-center justify-between text-ink-soft">
                  <dt>{t(locale, "subtotal")}</dt>
                  <dd className="font-medium text-ink">{formatPrice(subtotal, currency, locale)}</dd>
                </div>
                <div className="flex items-center justify-between text-ink-soft">
                  <dt>{t(locale, "shipping")}</dt>
                  <dd className="font-medium text-ink">
                    {shipping === 0 ? t(locale, "free") : formatPrice(shipping, currency, locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-t border-sand-100 pt-2">
                  <dt className="font-display text-base font-bold text-ink">{t(locale, "total")}</dt>
                  <dd className="font-display text-lg font-bold text-brand-700">
                    {formatPrice(total, currency, locale)}
                  </dd>
                </div>
              </dl>

              <Link
                href={`${base}/checkout`}
                onClick={closeCart}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-800"
              >
                {t(locale, "checkout")}
                <ArrowLeft className="h-4 w-4" />
              </Link>
              {whatsapp && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366]/10 px-6 py-3 text-sm font-semibold text-[#1a8f4a] transition hover:bg-[#25D366]/20"
                >
                  <MessageCircle className="h-4 w-4" />
                  {t(locale, "orderViaWhatsapp")}
                </a>
              )}
              <button
                type="button"
                onClick={closeCart}
                className="mt-2 w-full rounded-full py-2.5 text-sm font-medium text-ink-soft transition hover:bg-sand-100 hover:text-ink"
              >
                {t(locale, "continueShopping")}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
