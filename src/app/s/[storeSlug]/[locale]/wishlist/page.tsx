"use client";

import { Heart, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ProductGrid } from "@/components/product-card";
import { useStore, useStoreMeta } from "@/components/store-provider";
import { t } from "@/lib/i18n";
import type { ProductWithCategory } from "@/lib/types";

export default function StoreWishlistPage() {
  const { base, locale, api } = useStoreMeta();
  const { wishlist, hydrated } = useStore();
  const [products, setProducts] = useState<ProductWithCategory[] | null>(null);

  useEffect(() => {
    if (!hydrated || wishlist.length === 0) return;
    let cancelled = false;
    fetch(`${api}/products?ids=${wishlist.join(",")}&perPage=48`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled) setProducts(Array.isArray(data?.items) ? data.items : []);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [wishlist, hydrated, api]);

  const loading = !hydrated || (wishlist.length > 0 && products === null);
  const visible = wishlist.length === 0 ? [] : (products ?? []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{t(locale, "wishlistTitle")}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t(locale, "wishlistDesc")}</p>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-sand-200">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand-100 text-sand-300">
            <Heart className="h-8 w-8" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-ink">{t(locale, "wishlistEmptyTitle")}</h2>
          <p className="mt-1 text-sm text-ink-soft">{t(locale, "wishlistEmptyDesc")}</p>
          <Link
            href={`${base}/products`}
            className="mt-5 rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800"
          >
            {t(locale, "browseProducts")}
          </Link>
        </div>
      ) : (
        <div className="mt-6">
          <ProductGrid products={visible} />
        </div>
      )}
    </div>
  );
}
