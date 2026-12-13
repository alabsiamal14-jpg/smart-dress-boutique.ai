"use client";

import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Heart,
  Layers,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  ThumbsUp,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type MouseEvent } from "react";
import { discountPercent, formatDate, formatNumber, formatPrice, piecesLabel, whatsappUrl } from "@/lib/format";
import { pick, segmentKey, t, type DictKey, type Locale } from "@/lib/i18n";
import { getActiveTier, getNextTier, round2, type PriceTier } from "@/lib/pricing";
import type { ProductWithCategory, Review } from "@/lib/types";
import { useStore, useStoreMeta } from "./store-provider";
import { ProductImage, Stars, cn } from "./ui";

type TabKey = "description" | "specs" | "reviews" | "shipping";

function tierRange(tier: PriceTier, locale: Locale): string {
  if (locale === "en") return tier.maxQty ? `${tier.minQty} – ${tier.maxQty} pcs` : `${tier.minQty}+ pcs`;
  return tier.maxQty ? `${tier.minQty} – ${tier.maxQty} قطعة` : `${tier.minQty} قطعة فأكثر`;
}

const QUICK_QUANTITIES = [10, 25, 50, 100];

export function ProductDetail({
  product,
  initialReviews,
}: {
  product: ProductWithCategory;
  initialReviews: Review[];
}) {
  const { base, locale, currency, store, api } = useStoreMeta();
  const { addItem, toggleWishlist, isWishlisted, notify } = useStore();

  const [activeImage, setActiveImage] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(product.options.map((option) => [option.name, option.values[0]])),
  );
  const [quantity, setQuantity] = useState(product.moq);
  const [quantityText, setQuantityText] = useState(String(product.moq));
  const [tab, setTab] = useState<TabKey>("description");
  const [reviews, setReviews] = useState<Review[]>(initialReviews);

  const name = pick(locale, product.name, product.nameEn);
  const short = pick(locale, product.shortDescription, product.shortDescriptionEn);
  const description = pick(locale, product.description, product.descriptionEn);

  const tier = getActiveTier(product.tiers, quantity);
  const nextTier = getNextTier(product.tiers, quantity);
  const unitPrice = tier.price;
  const total = round2(unitPrice * quantity);
  const discount = discountPercent(product.price, product.compareAtPrice);
  const wished = isWishlisted(product.id);

  const setQty = (value: number) => {
    const clamped = Math.max(product.moq, Math.min(Math.max(product.stock, 1), value));
    setQuantity(clamped);
    setQuantityText(String(clamped));
  };

  function handleAdd() {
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
      quantity,
      selected,
      true,
    );
  }

  function handleZoomMove(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setZoom({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  }

  const pageUrl = typeof window === "undefined" ? "" : window.location.href;
  const inquiry = whatsappUrl(store.whatsapp, `${t(locale, "askWhatsapp")}: ${name}\n${pageUrl}`);

  const tabs: { key: TabKey; label: string }[] = [
    { key: "description", label: t(locale, "tabDescription") },
    { key: "specs", label: t(locale, "tabSpecs") },
    { key: "reviews", label: t(locale, "tabReviews", { n: reviews.length }) },
    { key: "shipping", label: t(locale, "tabShipping") },
  ];

  return (
    <div className="mt-6">
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Gallery */}
        <div className="lg:col-span-6">
          <div
            onMouseMove={handleZoomMove}
            onMouseLeave={() => setZoom(null)}
            className="relative overflow-hidden rounded-[2rem] bg-sand-100 ring-1 ring-sand-200"
          >
            <div
              className="transition-transform duration-200"
              style={
                zoom ? { transformOrigin: `${zoom.x}% ${zoom.y}%`, transform: "scale(1.7)" } : undefined
              }
            >
              <ProductImage
                src={product.images[activeImage] ?? ""}
                alt={name}
                priority
                className="aspect-square w-full object-cover"
              />
            </div>

            <button
              type="button"
              onClick={() => setLightbox(true)}
              className="absolute bottom-4 end-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition hover:bg-white"
              aria-label={t(locale, "zoomIn")}
            >
              <ZoomIn className="h-4 w-4" />
            </button>

            {product.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImage((prev) => (prev - 1 + product.images.length) % product.images.length)
                  }
                  className="absolute start-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition hover:bg-white"
                  aria-label={t(locale, "prevImage")}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImage((prev) => (prev + 1) % product.images.length)}
                  className="absolute end-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition hover:bg-white"
                  aria-label={t(locale, "nextImage")}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1">
              {product.images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={cn(
                    "h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-sand-100 ring-2 transition",
                    index === activeImage ? "ring-brand-600" : "ring-transparent hover:ring-sand-300",
                  )}
                >
                  <ProductImage src={image} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Buy box */}
        <div className="lg:col-span-6 lg:sticky lg:top-32 lg:self-start">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-brand-700">{product.brand}</span>
            <span className="text-sand-300">•</span>
            <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-xs font-medium text-ink-soft ring-1 ring-sand-200">
              {t(locale, segmentKey(product.segment))}
            </span>
            {product.badge && (
              <span className="rounded-full bg-gold-300 px-2.5 py-0.5 text-xs font-bold text-ink">
                {product.badge}
              </span>
            )}
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold leading-relaxed text-ink sm:text-3xl">
            {name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <button
              type="button"
              onClick={() => setTab("reviews")}
              className="flex items-center gap-1.5 hover:opacity-80"
            >
              <Stars rating={product.rating} />
              <span className="font-semibold text-ink">{product.rating.toFixed(1)}</span>
              <span className="text-ink-soft">({t(locale, "reviewsCount", { n: reviews.length })})</span>
            </button>
            <span className="text-sand-300">|</span>
            <span className="text-ink-soft">{t(locale, "soldPieces", { n: formatNumber(product.soldCount) })}</span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-ink-soft sm:text-base">{short}</p>

          <div className="mt-6 rounded-3xl bg-white p-5 ring-1 ring-sand-200">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-display text-3xl font-bold text-ink">
                {formatPrice(unitPrice, currency, locale)}
              </span>
              <span className="text-sm text-ink-soft">{t(locale, "perPiece")}</span>
              {product.compareAtPrice && product.compareAtPrice > unitPrice && (
                <span className="text-sm text-ink-soft line-through">
                  {formatPrice(product.compareAtPrice, currency, locale)}
                </span>
              )}
              {discount > 0 && (
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                  {t(locale, "discountPct", { p: discount })}
                </span>
              )}
            </div>

            <p className="mt-1 text-xs text-ink-soft">
              {t(locale, "totalFor", { qty: piecesLabel(quantity, locale) })}{" "}
              <strong className="font-display text-sm text-brand-700">
                {formatPrice(total, currency, locale)}
              </strong>
            </p>

            {product.tiers.length > 1 && (
              <div className="mt-4 overflow-hidden rounded-2xl ring-1 ring-sand-200">
                <div className="flex items-center gap-2 bg-sand-50 px-4 py-2 text-xs font-semibold text-ink-soft">
                  <Layers className="h-3.5 w-3.5 text-brand-600" />
                  {t(locale, "wholesalePrices")}
                </div>
                <div className="divide-y divide-sand-100">
                  {product.tiers.map((entry) => {
                    const active = entry.minQty === tier.minQty;
                    const saving = Math.round((1 - entry.price / product.tiers[0].price) * 100);
                    return (
                      <button
                        key={entry.minQty}
                        type="button"
                        onClick={() => setQty(entry.minQty)}
                        className={cn(
                          "flex w-full items-center justify-between px-4 py-3 text-sm transition",
                          active ? "bg-brand-50/80" : "hover:bg-sand-50",
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={cn(
                              "flex h-4 w-4 items-center justify-center rounded-full ring-1",
                              active ? "bg-brand-600 text-white ring-brand-600" : "ring-sand-300",
                            )}
                          >
                            {active && <Check className="h-2.5 w-2.5" />}
                          </span>
                          <span className={cn(active ? "font-semibold text-ink" : "text-ink-soft")}>
                            {tierRange(entry, locale)}
                          </span>
                        </span>
                        <span className="flex items-center gap-2">
                          {saving > 0 && (
                            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                              {t(locale, "savePct", { p: saving })}
                            </span>
                          )}
                          <span className="font-display font-bold text-ink">
                            {formatPrice(entry.price, currency, locale)}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {nextTier && (
              <p className="mt-3 text-xs text-ink-soft">
                {t(locale, "addMoreForTier", {
                  qty: piecesLabel(nextTier.minQty - quantity, locale),
                  price: formatPrice(nextTier.price, currency, locale),
                })}
              </p>
            )}

            {product.options.map((option) => (
              <div key={option.name} className="mt-4">
                <p className="mb-2 text-xs font-semibold text-ink-soft">{option.name}</p>
                <div className="flex flex-wrap gap-2">
                  {option.values.map((value) => {
                    const active = selected[option.name] === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setSelected((prev) => ({ ...prev, [option.name]: value }))}
                        className={cn(
                          "rounded-full px-4 py-2 text-sm font-medium transition",
                          active
                            ? "bg-brand-700 text-white shadow-soft"
                            : "bg-sand-100 text-ink-soft hover:bg-sand-200 hover:text-ink",
                        )}
                      >
                        {value}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <div className="inline-flex h-13 items-center justify-between rounded-full bg-sand-100 px-2 sm:w-44">
                <button
                  type="button"
                  onClick={() => setQty(quantity - 1)}
                  disabled={quantity <= product.moq}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink shadow-sm transition disabled:opacity-40"
                  aria-label={t(locale, "decrease")}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  min={product.moq}
                  max={product.stock}
                  value={quantityText}
                  onChange={(event) => {
                    const raw = event.target.value;
                    setQuantityText(raw);
                    const parsed = Number.parseInt(raw, 10);
                    if (Number.isFinite(parsed)) {
                      setQuantity(
                        Math.max(product.moq, Math.min(Math.max(product.stock, 1), parsed)),
                      );
                    }
                  }}
                  onBlur={() => setQuantityText(String(quantity))}
                  aria-label={t(locale, "quantity")}
                  className="w-16 bg-transparent text-center font-display text-base font-bold text-ink outline-none"
                />
                <button
                  type="button"
                  onClick={() => setQty(quantity + 1)}
                  disabled={quantity >= product.stock}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink shadow-sm transition disabled:opacity-40"
                  aria-label={t(locale, "increase")}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={product.stock <= 0}
                className="flex h-13 flex-1 items-center justify-center gap-2 rounded-full bg-brand-700 px-6 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-800 active:scale-[0.99] disabled:bg-sand-200 disabled:text-ink-soft"
              >
                <ShoppingBag className="h-4 w-4" />
                {product.stock > 0
                  ? t(locale, "addToCartTotal", { total: formatPrice(total, currency, locale) })
                  : t(locale, "outOfStock")}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={cn(
                  "flex h-13 w-13 shrink-0 items-center justify-center rounded-full ring-1 transition",
                  wished
                    ? "bg-rose-50 text-rose-600 ring-rose-200"
                    : "bg-white text-ink-soft ring-sand-200 hover:text-rose-600",
                )}
                aria-label={t(locale, "wishlist")}
              >
                <Heart className={cn("h-5 w-5", wished && "fill-rose-600")} />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {QUICK_QUANTITIES.filter((qty) => qty <= product.stock && qty > product.moq).map((qty) => (
                <button
                  key={qty}
                  type="button"
                  onClick={() => setQty(qty)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium transition",
                    quantity === qty
                      ? "bg-brand-100 text-brand-800"
                      : "bg-sand-100 text-ink-soft hover:bg-sand-200 hover:text-ink",
                  )}
                >
                  {piecesLabel(qty, locale)}
                </button>
              ))}
            </div>

            {inquiry && (
              <a
                href={inquiry}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366]/10 px-6 py-3 text-sm font-semibold text-[#1a8f4a] transition hover:bg-[#25D366]/20"
              >
                <MessageCircle className="h-4 w-4" />
                {t(locale, "askWhatsapp")}
              </a>
            )}

            <div className="mt-5 grid gap-2 border-t border-sand-100 pt-4 text-xs text-ink-soft sm:grid-cols-2">
              <span className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-brand-600" />
                {t(locale, "inStockShip")}
              </span>
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand-600" />
                {t(locale, "guaranteeReturn")}
              </span>
              <span className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-brand-600" />
                {t(locale, "vatInvoice")}
              </span>
              <span className="flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-brand-600" />
                {t(locale, "minOrder", { qty: piecesLabel(product.moq, locale) })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-14">
        <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-sand-200">
          {tabs.map((entry) => (
            <button
              key={entry.key}
              type="button"
              onClick={() => setTab(entry.key)}
              className={cn(
                "shrink-0 border-b-2 px-5 py-3 font-display text-sm font-bold transition",
                tab === entry.key
                  ? "border-brand-700 text-brand-700"
                  : "border-transparent text-ink-soft hover:text-ink",
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {tab === "description" && (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-8">
                {description.split("\n\n").map((paragraph, index) => (
                  <p key={index} className="text-base leading-loose text-ink-soft">
                    {paragraph}
                  </p>
                ))}
              </div>
              <div className="rounded-3xl bg-white p-6 ring-1 ring-sand-200 lg:col-span-4">
                <h3 className="font-display text-sm font-bold text-ink">{t(locale, "whyBuy")}</h3>
                <ul className="mt-4 space-y-3 text-sm text-ink-soft">
                  {(["whyBuy1", "whyBuy2", "whyBuy3", "whyBuy4"] as DictKey[]).map((key) => (
                    <li key={key} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                      {t(locale, key)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tab === "specs" && (
            <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-sand-200">
              <dl className="divide-y divide-sand-100">
                {product.specs.map((spec) => (
                  <div key={spec.label} className="grid grid-cols-1 gap-1 px-5 py-4 sm:grid-cols-3">
                    <dt className="text-sm font-semibold text-ink">{spec.label}</dt>
                    <dd className="text-sm text-ink-soft sm:col-span-2">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {tab === "reviews" && (
            <ReviewsSection
              product={product}
              reviews={reviews}
              onChange={setReviews}
              api={api}
              onThanks={() => notify(t(locale, "reviewThanks"))}
            />
          )}

          {tab === "shipping" && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-3xl bg-white p-6 ring-1 ring-sand-200">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink">
                  <Truck className="h-5 w-5 text-brand-600" />
                  {t(locale, "shippingTitle")}
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink-soft">
                  {(["shipping1", "shipping3", "shipping4"] as DictKey[]).map((key) => (
                    <li key={key}>• {t(locale, key)}</li>
                  ))}
                  <li>
                    •{" "}
                    {t(locale, "shipping2", {
                      amount: formatPrice(store.freeShippingThreshold, currency, locale),
                    })}
                  </li>
                </ul>
              </div>
              <div className="rounded-3xl bg-white p-6 ring-1 ring-sand-200">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink">
                  <RotateCcw className="h-5 w-5 text-brand-600" />
                  {t(locale, "returnsTitle")}
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink-soft">
                  {(["returns1", "returns2", "returns3", "returns4"] as DictKey[]).map((key) => (
                    <li key={key}>• {t(locale, key)}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4">
          <button
            type="button"
            onClick={() => setLightbox(false)}
            className="absolute end-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            aria-label={t(locale, "close")}
          >
            <X className="h-5 w-5" />
          </button>
          <div className="relative w-full max-w-3xl">
            <ProductImage
              src={product.images[activeImage] ?? ""}
              alt={name}
              className="max-h-[80vh] w-full rounded-3xl object-contain"
            />
            {product.images.length > 1 && (
              <div className="mt-4 flex justify-center gap-2">
                {product.images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    className={cn(
                      "h-14 w-14 overflow-hidden rounded-xl ring-2 transition",
                      index === activeImage ? "ring-white" : "ring-transparent opacity-60 hover:opacity-100",
                    )}
                  >
                    <ProductImage src={image} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ReviewsSection({
  product,
  reviews,
  onChange,
  api,
  onThanks,
}: {
  product: ProductWithCategory;
  reviews: Review[];
  onChange: (reviews: Review[]) => void;
  api: string;
  onThanks: () => void;
}) {
  const router = useRouter();
  const { locale } = useStoreMeta();
  const [form, setForm] = useState({ authorName: "", authorCity: "", rating: 5, title: "", comment: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [voted, setVoted] = useState<number[]>([]);
  const [showForm, setShowForm] = useState(false);

  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((review) => review.rating === star).length,
  }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (form.authorName.trim().length < 2) return setError(t(locale, "errName"));
    if (form.title.trim().length < 3) return setError(t(locale, "errTitle"));
    if (form.comment.trim().length < 10) return setError(t(locale, "errComment"));

    setSubmitting(true);
    try {
      const response = await fetch(`${api}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, ...form }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? t(locale, "errSubmit"));
        return;
      }
      onChange([data.review as Review, ...reviews]);
      setForm({ authorName: "", authorCity: "", rating: 5, title: "", comment: "" });
      setShowForm(false);
      onThanks();
      router.refresh();
    } catch {
      setError(t(locale, "errGeneric"));
    } finally {
      setSubmitting(false);
    }
  }

  async function markHelpful(id: number) {
    if (voted.includes(id)) return;
    setVoted((prev) => [...prev, id]);
    onChange(
      reviews.map((review) =>
        review.id === id ? { ...review, helpfulCount: review.helpfulCount + 1 } : review,
      ),
    );
    await fetch(`${api}/reviews/${id}/helpful`, { method: "PATCH" }).catch(() => undefined);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <div className="rounded-3xl bg-white p-6 ring-1 ring-sand-200">
          <div className="flex items-center gap-4">
            <span className="font-display text-5xl font-bold text-ink">{average.toFixed(1)}</span>
            <div>
              <Stars rating={average} />
              <p className="mt-1 text-xs text-ink-soft">{t(locale, "reviewsCount", { n: reviews.length })}</p>
            </div>
          </div>

          <div className="mt-5 space-y-2">
            {distribution.map((entry) => {
              const percent = reviews.length ? (entry.count / reviews.length) * 100 : 0;
              return (
                <div key={entry.star} className="flex items-center gap-2 text-xs">
                  <span className="flex w-8 items-center gap-1 text-ink-soft">
                    {entry.star}
                    <Star className="h-3 w-3 fill-gold-400 text-gold-400" />
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand-100">
                    <div
                      className="h-full rounded-full bg-gold-400 transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <span className="w-6 text-end text-ink-soft">{entry.count}</span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="mt-6 w-full rounded-full bg-brand-700 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
          >
            {showForm ? t(locale, "cancel") : t(locale, "addReview")}
          </button>
        </div>
      </div>

      <div className="lg:col-span-8">
        {showForm && (
          <form onSubmit={submit} className="mb-6 rounded-3xl bg-white p-6 ring-1 ring-sand-200">
            <h3 className="font-display text-base font-bold text-ink">{t(locale, "yourExperience")}</h3>

            <div className="mt-4 flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, rating: star }))}
                  className="p-1"
                  aria-label={`${star}`}
                >
                  <Star
                    className={cn(
                      "h-6 w-6 transition",
                      star <= form.rating ? "fill-gold-400 text-gold-400" : "text-sand-300",
                    )}
                  />
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={form.authorName}
                onChange={(event) => setForm((prev) => ({ ...prev, authorName: event.target.value }))}
                placeholder={t(locale, "yourName")}
                className="h-11 rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
              />
              <input
                type="text"
                value={form.authorCity}
                onChange={(event) => setForm((prev) => ({ ...prev, authorCity: event.target.value }))}
                placeholder={`${t(locale, "city")} (${t(locale, "optional")})`}
                className="h-11 rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
              />
            </div>

            <input
              type="text"
              required
              value={form.title}
              onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              placeholder={t(locale, "reviewTitle")}
              className="mt-3 h-11 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
            />

            <textarea
              required
              rows={4}
              value={form.comment}
              onChange={(event) => setForm((prev) => ({ ...prev, comment: event.target.value }))}
              placeholder={t(locale, "reviewComment")}
              className="mt-3 w-full rounded-2xl bg-sand-50 p-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
            />

            {error && <p className="mt-3 text-sm font-medium text-rose-600">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {t(locale, "publish")}
            </button>
          </form>
        )}

        <ul className="space-y-4">
          {reviews.map((review) => (
            <li key={review.id} className="rounded-3xl bg-white p-5 ring-1 ring-sand-200">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 font-display text-sm font-bold text-brand-800">
                    {review.authorName.trim().charAt(0)}
                  </span>
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                      {review.authorName}
                      {review.verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                          <BadgeCheck className="h-3 w-3" />
                          {t(locale, "verifiedBuyer")}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-ink-soft">
                      {review.authorCity ? `${review.authorCity} • ` : ""}
                      {formatDate(review.createdAt, locale)}
                    </p>
                  </div>
                </div>
                <Stars rating={review.rating} />
              </div>

              <h4 className="mt-4 font-display text-sm font-bold text-ink">{review.title}</h4>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{review.comment}</p>

              <button
                type="button"
                onClick={() => markHelpful(review.id)}
                disabled={voted.includes(review.id)}
                className={cn(
                  "mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition",
                  voted.includes(review.id)
                    ? "bg-brand-50 text-brand-700"
                    : "bg-sand-100 text-ink-soft hover:bg-sand-200 hover:text-ink",
                )}
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                {t(locale, "helpful", { n: review.helpfulCount })}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
