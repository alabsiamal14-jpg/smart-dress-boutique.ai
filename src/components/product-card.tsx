"use client";

import { Check, Heart, Layers, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { discountPercent, formatNumber, formatPrice } from "@/lib/format";
import { pick, segmentShortKey, t } from "@/lib/i18n";
import type { ProductWithCategory } from "@/lib/types";
import { useStore, useStoreMeta } from "./store-provider";
import { ProductImage, Stars, cn } from "./ui";

const SEGMENT_CHIPS: Record<string, string> = {
  economy: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  mid: "bg-sky-50 text-sky-800 ring-sky-200",
  premium: "bg-amber-50 text-amber-900 ring-amber-200",
};

export function ProductCard({ product }: { product: ProductWithCategory }) {
  const { base, locale, currency, priceMode } = useStoreMeta();
  const { addItem, toggleWishlist, isWishlisted, notify } = useStore();
  const [added, setAdded] = useState(false);

  const name = pick(locale, product.name, product.nameEn);
  const wholesale = product.wholesalePrice && product.wholesalePrice > 0 ? product.wholesalePrice : null;
  const mainPrice = priceMode === "wholesale" && wholesale ? wholesale : product.price;
  const compareAt = priceMode === "wholesale" ? null : product.compareAtPrice;
  const discount = discountPercent(mainPrice, compareAt);
  const wished = isWishlisted(product.id);

  const hint =
    priceMode === "both" && wholesale
      ? t(locale, "wholesaleHint", {
          price: formatPrice(wholesale, currency, locale),
          n: product.wholesaleMinQty,
        })
      : priceMode === "wholesale" && wholesale
        ? t(locale, "retailHint", { price: formatPrice(product.price, currency, locale) })
        : null;

  function handleAdd() {
    const defaultOptions = Object.fromEntries(
      product.options.map((option) => [option.name, option.values[0]]),
    );
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name,
        image: product.images[0] ?? "",
        brand: product.brand,
        basePrice: product.price,
        tiers: product.tiers,
        moq: product.moq,
        stock: product.stock,
      },
      product.moq,
      defaultOptions,
      false,
    );
    notify(t(locale, "added"));
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  }

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-sand-200/80 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link
        href={`${base}/products/${product.slug}`}
        className="relative block aspect-square overflow-hidden bg-sand-100"
      >
        <ProductImage
          src={product.images[0] ?? ""}
          alt={name}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        {product.images[1] && (
          <ProductImage
            src={product.images[1]}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
        )}

        <div className="absolute start-3 top-3 flex flex-col items-start gap-1.5">
          {discount > 0 && (
            <span className="rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              {t(locale, "discountPct", { p: discount })}
            </span>
          )}
          {product.badge && (
            <span className="rounded-full bg-gold-300 px-2.5 py-1 text-[11px] font-bold text-ink shadow-sm">
              {product.badge}
            </span>
          )}
        </div>
      </Link>

      <button
        type="button"
        onClick={() => toggleWishlist(product.id)}
        aria-label={t(locale, "wishlist")}
        className={cn(
          "absolute end-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-105",
          wished ? "text-rose-600" : "text-ink-soft hover:text-rose-600",
        )}
      >
        <Heart className={cn("h-4 w-4", wished && "fill-rose-600")} />
      </button>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="truncate text-ink-soft">{product.brand}</span>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1",
              SEGMENT_CHIPS[product.segment] ?? SEGMENT_CHIPS.mid,
            )}
          >
            {t(locale, segmentShortKey(product.segment))}
          </span>
        </div>

        <Link
          href={`${base}/products/${product.slug}`}
          className="line-clamp-2 font-display text-sm font-semibold leading-relaxed text-ink transition hover:text-brand-700 sm:text-[15px]"
        >
          {name}
        </Link>

        <div className="flex items-center gap-1.5 text-xs">
          <Stars rating={product.rating} />
          <span className="font-semibold text-ink">{product.rating.toFixed(1)}</span>
          <span className="text-ink-soft">({formatNumber(product.reviewCount)})</span>
        </div>

        <div className="mt-auto pt-2">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-lg font-bold text-ink">
              {formatPrice(mainPrice, currency, locale)}
            </span>
            {compareAt && compareAt > mainPrice && (
              <span className="text-xs text-ink-soft line-through">
                {formatPrice(compareAt, currency, locale)}
              </span>
            )}
          </div>

          {hint && (
            <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-brand-700">
              <Layers className="h-3 w-3 shrink-0" />
              <span className="truncate">{hint}</span>
            </p>
          )}

          <button
            type="button"
            onClick={handleAdd}
            disabled={product.stock <= 0}
            className={cn(
              "mt-3 flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98]",
              added
                ? "bg-brand-100 text-brand-800"
                : "bg-brand-700 text-white hover:bg-brand-800 disabled:bg-sand-200 disabled:text-ink-soft",
            )}
          >
            {product.stock <= 0 ? (
              t(locale, "outOfStock")
            ) : added ? (
              <>
                <Check className="h-4 w-4" />
                {t(locale, "added")}
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                {t(locale, "addToCart")}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: ProductWithCategory[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
