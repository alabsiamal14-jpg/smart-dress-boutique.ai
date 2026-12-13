import {
  ArrowLeft,
  BadgePercent,
  Boxes,
  FileText,
  Layers,
  Quote,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  Truck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Countdown, NewsletterForm, ProductTabs } from "@/components/home-widgets";
import { ProductGrid } from "@/components/product-card";
import { ProductImage, SectionHeading, Stars } from "@/components/ui";
import { getHomeData } from "@/lib/catalog";
import {
  COLLECTIONS,
  collectionDescription,
  collectionEyebrow,
  collectionImage,
  collectionTitle,
} from "@/lib/collections";
import { discountPercent, formatNumber, formatPrice } from "@/lib/format";
import { pick, t, type DictKey } from "@/lib/i18n";
import { getStoreContext } from "@/lib/tenant";

export const dynamic = "force-dynamic";

const TONES = {
  emerald: "from-brand-950/90 via-brand-950/45",
  sky: "from-sky-950/90 via-sky-950/45",
  amber: "from-amber-950/90 via-amber-950/45",
  rose: "from-rose-950/90 via-rose-950/45",
};

const PROMISES: { icon: typeof Truck; title: DictKey; text: DictKey }[] = [
  { icon: Truck, title: "promiseShippingTitle", text: "promiseShippingText" },
  { icon: Layers, title: "promiseWholesaleTitle", text: "promiseWholesaleText" },
  { icon: RotateCcw, title: "promiseReturnsTitle", text: "promiseReturnsText" },
  { icon: FileText, title: "promiseInvoiceTitle", text: "promiseInvoiceText" },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ storeSlug: string; locale: string }>;
}): Promise<Metadata> {
  const { storeSlug, locale: localeParam } = await params;
  const { store, locale } = await getStoreContext(storeSlug, localeParam);
  return {
    title: pick(locale, store.name, store.nameEn),
    description: pick(locale, store.tagline, store.taglineEn) || t(locale, "footerDesc"),
  };
}

export default async function StoreHomePage({
  params,
}: {
  params: Promise<{ storeSlug: string; locale: string }>;
}) {
  const { storeSlug, locale: localeParam } = await params;
  const { store, locale, base } = await getStoreContext(storeSlug, localeParam);
  const { categories, deals, popular, topRated, newest, stats, testimonials } = await getHomeData(store);
  const currency = store.currency;

  const heroTitle = pick(locale, store.heroTitle, store.heroTitleEn) || t(locale, "heroTitle");
  const heroSubtitle =
    pick(locale, store.heroSubtitle, store.heroSubtitleEn) ||
    t(locale, "heroSubtitle", { products: formatNumber(stats.products), categories: categories.length });

  const featured = COLLECTIONS.filter((collection) => collection.featured);
  const sample = popular[0];
  const showWholesale = store.priceMode !== "retail" && sample && sample.tiers.length > 1;
  const maxWholesaleSaving = sample
    ? Math.round((1 - sample.tiers[sample.tiers.length - 1].price / sample.tiers[0].price) * 100)
    : 0;
  const maxDeal = deals.reduce(
    (max, product) => Math.max(max, discountPercent(product.price, product.compareAtPrice)),
    0,
  );

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-sand-100 via-sand-50 to-sand-50">
        <div className="pointer-events-none absolute -top-32 start-1/4 h-80 w-80 rounded-full bg-brand-200/40 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 end-10 h-72 w-72 rounded-full bg-gold-200/40 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="animate-fade-up lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-sm ring-1 ring-brand-200">
              <Sparkles className="h-3.5 w-3.5" />
              {t(locale, "heroEyebrow")}
            </span>

            <h1 className="mt-5 font-display text-3xl font-extrabold leading-[1.4] text-ink sm:text-5xl sm:leading-[1.3]">
              {heroTitle}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              {heroSubtitle}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href={`${base}/products`}
                className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-7 py-3.5 text-sm font-semibold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-brand-800"
              >
                {t(locale, "shopNow")}
                <ArrowLeft className="h-4 w-4" />
              </Link>
              {deals.length > 0 && (
                <Link
                  href={`${base}/collections/deals`}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-ink ring-1 ring-sand-300 transition hover:-translate-y-0.5 hover:bg-sand-100"
                >
                  <BadgePercent className="h-4 w-4 text-rose-600" />
                  {t(locale, "deals")}
                </Link>
              )}
            </div>

            <dl className="mt-9 grid max-w-lg grid-cols-3 gap-4 border-t border-sand-200 pt-6">
              <div>
                <dt className="text-xs text-ink-soft">{t(locale, "statProducts")}</dt>
                <dd className="mt-1 font-display text-2xl font-bold text-ink">
                  +{formatNumber(stats.products)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-soft">{t(locale, "statRating")}</dt>
                <dd className="mt-1 flex items-center gap-1.5 font-display text-2xl font-bold text-ink">
                  {stats.average.toFixed(1)}
                  <Stars rating={stats.average} className="hidden sm:inline-flex" />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-soft">{t(locale, "statSold")}</dt>
                <dd className="mt-1 font-display text-2xl font-bold text-ink">
                  +{formatNumber(stats.sold)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative lg:col-span-6">
            <div className="overflow-hidden rounded-[2rem] shadow-lift ring-1 ring-sand-200">
              <ProductImage
                src={store.heroImage || "/images/hero.jpg"}
                alt={heroTitle}
                priority
                className="aspect-[4/3] w-full object-cover"
              />
            </div>

            {showWholesale && (
              <div className="animate-float absolute -bottom-5 start-4 hidden items-center gap-3 rounded-2xl bg-white p-3.5 shadow-lift ring-1 ring-sand-200 sm:flex">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <TrendingDown className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs text-ink-soft">
                    {t(locale, "atQtyPlus", { n: sample.tiers[sample.tiers.length - 1].minQty })}
                  </p>
                  <p className="font-display text-sm font-bold text-ink">
                    {t(locale, "wholesaleUpTo", { p: maxWholesaleSaving })}
                  </p>
                </div>
              </div>
            )}

            {maxDeal > 0 && (
              <div className="absolute -top-4 end-4 hidden items-center gap-2 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white shadow-lift sm:flex">
                <BadgePercent className="h-4 w-4 text-gold-300" />
                {t(locale, "discountsUpTo", { p: maxDeal })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Promises */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {PROMISES.map((promise) => (
            <div
              key={promise.title}
              className="flex items-start gap-3 rounded-3xl bg-white p-4 ring-1 ring-sand-200/80 sm:p-5"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <promise.icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-sm font-bold text-ink">{t(locale, promise.title)}</h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                  {t(locale, promise.text, { n: sample?.wholesaleMinQty ?? 10 })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="reveal flex items-end justify-between gap-4">
          <SectionHeading
            eyebrow={t(locale, "shopByCategory")}
            title={t(locale, "categoriesTitle")}
            description={t(locale, "categoriesDesc")}
          />
          <Link
            href={`${base}/products`}
            className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800 sm:inline-flex"
          >
            {t(locale, "viewAll")}
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="reveal mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          <Link
            href={`${base}/products`}
            className="group col-span-2 flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 p-6 text-white shadow-soft sm:col-span-1 lg:col-span-2"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <Boxes className="h-6 w-6" />
            </span>
            <div className="mt-8">
              <h3 className="font-display text-xl font-bold sm:text-2xl">{t(locale, "allProducts")}</h3>
              <p className="mt-1 text-sm text-brand-100">
                {t(locale, "allProductsCount", { n: formatNumber(stats.products) })}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-300">
                {t(locale, "browse")}
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              </span>
            </div>
          </Link>

          {categories.map((category) => (
            <Link
              key={category.id}
              href={`${base}/products?category=${category.slug}`}
              className="group relative aspect-[4/3] overflow-hidden rounded-3xl bg-sand-100 ring-1 ring-sand-200/70"
            >
              <ProductImage
                src={category.image}
                alt={pick(locale, category.name, category.nameEn)}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent" />
              <div className="absolute inset-x-4 bottom-4">
                <h3 className="font-display text-sm font-bold text-white sm:text-base">
                  {pick(locale, category.name, category.nameEn)}
                </h3>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-white/80 sm:text-xs">
                  {pick(locale, category.description, category.descriptionEn)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured collections */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="reveal">
          <SectionHeading
            eyebrow={t(locale, "featuredCollections")}
            title={t(locale, "collectionsTitle")}
            description={t(locale, "collectionsDesc")}
          />
        </div>

        <div className="reveal mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((collection) => (
            <Link
              key={collection.slug}
              href={`${base}/collections/${collection.slug}`}
              className="group relative flex h-80 overflow-hidden rounded-[2rem] bg-sand-200 ring-1 ring-sand-200"
            >
              <ProductImage
                src={collectionImage(collection.slug, store.collectionImages)}
                alt={collectionTitle(collection, locale)}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className={`absolute inset-0 bg-gradient-to-t ${TONES[collection.tone]} to-transparent`} />
              <div className="absolute inset-x-5 bottom-5">
                <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                  {collectionEyebrow(collection, locale)}
                </span>
                <h3 className="mt-3 font-display text-xl font-bold text-white">
                  {collectionTitle(collection, locale)}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/80">
                  {collectionDescription(collection, locale)}
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300">
                  {t(locale, "browseCollection")}
                  <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Deals */}
      {deals.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="reveal rounded-[2.5rem] bg-gradient-to-br from-rose-50 via-sand-50 to-gold-50 p-6 ring-1 ring-rose-100 sm:p-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <SectionHeading
                eyebrow={t(locale, "dealsEyebrow")}
                title={t(locale, "dealsTitle")}
                description={t(locale, "dealsDesc")}
              />
              <Countdown />
            </div>
            <div className="mt-6">
              <ProductGrid products={deals} />
            </div>
            <div className="mt-6 text-center">
              <Link
                href={`${base}/collections/deals`}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3 text-sm font-semibold text-white transition hover:bg-ink/90"
              >
                {t(locale, "viewAllDeals")}
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Store picks */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="reveal">
          <SectionHeading
            eyebrow={t(locale, "picksEyebrow")}
            title={t(locale, "picksTitle")}
            description={t(locale, "picksDesc")}
          />
        </div>
        <div className="reveal mt-6">
          <ProductTabs
            tabs={[
              { id: "popular", labelKey: "tabBestSellers", products: popular },
              { id: "rating", labelKey: "tabTopRated", products: topRated },
              { id: "newest", labelKey: "tabNewest", products: newest },
            ]}
          />
        </div>
      </section>

      {/* Wholesale explainer */}
      {showWholesale && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="reveal grid items-center gap-8 overflow-hidden rounded-[2.5rem] bg-white ring-1 ring-sand-200 lg:grid-cols-12">
            <div className="relative h-72 lg:col-span-5 lg:h-full lg:min-h-[420px]">
              <ProductImage
                src={store.heroImage || "/images/hero.jpg"}
                alt=""
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-950/70 via-transparent to-transparent lg:bg-gradient-to-l" />
              <div className="absolute bottom-6 start-6 rounded-2xl bg-white/95 p-4 shadow-lift backdrop-blur">
                <p className="text-xs text-ink-soft">{t(locale, "averageSaving")}</p>
                <p className="font-display text-2xl font-bold text-brand-700">{maxWholesaleSaving}%</p>
              </div>
            </div>

            <div className="p-6 sm:p-10 lg:col-span-7">
              <SectionHeading
                eyebrow={t(locale, "wholesaleEyebrow")}
                title={t(locale, "wholesaleTitle")}
                description={t(locale, "wholesaleDesc", { n: sample.wholesaleMinQty })}
              />

              <div className="mt-6 overflow-hidden rounded-3xl ring-1 ring-sand-200">
                <div className="flex items-center gap-3 bg-sand-50 p-4">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-sand-100">
                    <ProductImage
                      src={sample.images[0] ?? ""}
                      alt={pick(locale, sample.name, sample.nameEn)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs text-ink-soft">
                      {t(locale, "wholesaleExample", { name: pick(locale, sample.name, sample.nameEn) })}
                    </p>
                    <p className="font-display text-sm font-bold text-ink">
                      {t(locale, "piecePrice", { price: formatPrice(sample.tiers[0].price, currency, locale) })}
                    </p>
                  </div>
                </div>
                <div className="divide-y divide-sand-100">
                  {sample.tiers.map((tier, index) => (
                    <div key={tier.minQty} className="flex items-center justify-between px-4 py-3 text-sm">
                      <span className="text-ink-soft">
                        {tier.maxQty
                          ? `${tier.minQty} – ${tier.maxQty}`
                          : `${tier.minQty}+`}{" "}
                        {locale === "ar" ? "قطعة" : "pcs"}
                      </span>
                      <span className="flex items-center gap-2">
                        {index > 0 && (
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                            {t(locale, "savePct", {
                              p: Math.round((1 - tier.price / sample.tiers[0].price) * 100),
                            })}
                          </span>
                        )}
                        <span className="font-display font-bold text-ink">
                          {formatPrice(tier.price, currency, locale)}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={`${base}/products`}
                  className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
                >
                  {t(locale, "startShopping")}
                  <ArrowLeft className="h-4 w-4" />
                </Link>
                <span className="inline-flex items-center gap-2 rounded-full bg-sand-100 px-4 py-3 text-xs font-medium text-ink-soft">
                  <ShieldCheck className="h-4 w-4 text-brand-600" />
                  {t(locale, "guaranteeReturns")}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="reveal">
            <SectionHeading
              eyebrow={t(locale, "testimonialsEyebrow")}
              title={t(locale, "testimonialsTitle")}
              align="center"
            />
          </div>
          <div className="reveal mt-6 grid gap-4 md:grid-cols-3">
            {testimonials.map((review) => (
              <figure key={review.id} className="flex flex-col rounded-3xl bg-white p-6 ring-1 ring-sand-200/80">
                <Quote className="h-6 w-6 text-brand-200" />
                <Stars rating={review.rating} className="mt-3" />
                <blockquote className="mt-3 flex-1">
                  <p className="font-display text-sm font-bold text-ink">{review.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">{review.comment}</p>
                </blockquote>
                <figcaption className="mt-5 border-t border-sand-100 pt-4">
                  <p className="text-sm font-semibold text-ink">
                    {review.authorName}
                    {review.authorCity && (
                      <span className="font-normal text-ink-soft"> — {review.authorCity}</span>
                    )}
                  </p>
                  <Link
                    href={`${base}/products/${review.productSlug}`}
                    className="mt-1 line-clamp-1 block text-xs text-brand-700 hover:underline"
                  >
                    {pick(locale, review.productName, review.productNameEn)}
                  </Link>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="reveal relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-brand-800 via-brand-900 to-brand-950 px-6 py-12 text-white sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -end-16 -top-16 h-64 w-64 rounded-full bg-gold-400/20 blur-3xl" />
          <div className="relative grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="font-display text-2xl font-bold leading-relaxed sm:text-4xl">
                {t(locale, "newsletterTitle")}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-brand-100 sm:text-base">
                {t(locale, "newsletterDesc")}
              </p>
            </div>
            <div className="lg:col-span-5 lg:flex lg:justify-end">
              <NewsletterForm />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
