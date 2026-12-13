"use client";

import { Copy, Edit3, Search, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatPrice } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { LocalProduct } from "@/lib/local-products";
import { ProductImage } from "@/components/ui";

export function ProductList({
  locale,
  initialProducts,
}: {
  locale: Locale;
  initialProducts: LocalProduct[];
}) {
  const [products, setProducts] = useState(initialProducts);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return products;
    return products.filter((product) =>
      [product.name, product.nameEn, product.category, product.occasion]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [products, query]);

  async function mutate(product: LocalProduct, action: "delete" | "duplicate") {
    if (action === "delete" && !window.confirm(t(locale, "lapDeleteAsk"))) return;
    setBusy(product.id);
    try {
      const response = await fetch("/api/admin/local/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id: product.id }),
      });
      if (!response.ok) return;
      if (action === "delete") {
        setProducts((prev) => prev.filter((entry) => entry.id !== product.id));
        setNotice(t(locale, "lapDeleted"));
      } else {
        const data = await response.json();
        setProducts((prev) => [data.product as LocalProduct, ...prev]);
        setNotice(t(locale, "lapDuplicated"));
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-6 space-y-4">
      {notice && (
        <p className="rounded-2xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800 ring-1 ring-brand-200">
          {notice}
        </p>
      )}

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t(locale, "lapSearch")}
          className="h-11 w-full rounded-full bg-white ps-11 pe-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
        />
      </div>

      <p className="text-xs text-ink-soft">{t(locale, "lapCount", { n: visible.length })}</p>

      {visible.length === 0 ? (
        <div className="rounded-3xl bg-white px-6 py-14 text-center text-sm text-ink-soft ring-1 ring-sand-200">
          {t(locale, "lapEmpty")}
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((product) => (
            <li key={product.id} className="overflow-hidden rounded-3xl bg-white ring-1 ring-sand-200">
              <div className="relative aspect-square bg-sand-100">
                <ProductImage
                  src={product.coverImage || product.images[0] || ""}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
                {!product.active && (
                  <span className="absolute start-3 top-3 rounded-full bg-sand-200/90 px-2.5 py-1 text-[11px] font-semibold text-ink">
                    {locale === "ar" ? "غير منشط" : "Inactive"}
                  </span>
                )}
                {product.featured && (
                  <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full bg-gold-300 px-2.5 py-1 text-[11px] font-bold text-ink">
                    <Star className="h-3 w-3 fill-ink" />
                    {t(locale, "lapFeatured")}
                  </span>
                )}
              </div>
              <div className="p-4">
                <p className="line-clamp-1 font-display text-sm font-bold text-ink">{product.name}</p>
                <p className="mt-0.5 line-clamp-1 text-xs text-ink-soft">
                  {product.category} {product.occasion ? `• ${product.occasion}` : ""}
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-base font-bold text-brand-700">
                    {formatPrice(product.salePrice && product.salePrice > 0 ? product.salePrice : product.price, "SAR", locale)}
                  </span>
                  {product.salePrice && product.salePrice > 0 && (
                    <span className="text-xs text-ink-soft line-through">
                      {formatPrice(product.price, "SAR", locale)}
                    </span>
                  )}
                  <span className="ms-auto text-xs text-ink-soft">
                    {locale === "ar" ? "المخزون" : "Stock"}: {product.stock}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <Link
                    href={`/admin/p/${product.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {t(locale, "lapEdit")}
                  </Link>
                  <button
                    type="button"
                    disabled={busy === product.id}
                    onClick={() => mutate(product, "duplicate")}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-sand-100 text-ink-soft hover:bg-sand-200 disabled:opacity-50"
                    aria-label={t(locale, "lapDuplicated")}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busy === product.id}
                    onClick={() => mutate(product, "delete")}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                    aria-label={t(locale, "lapDeleted")}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
