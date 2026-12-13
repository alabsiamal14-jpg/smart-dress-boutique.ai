import { ArrowLeft, ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pagination } from "@/components/pagination";
import { ProductGrid } from "@/components/product-card";
import { SortSelect } from "@/components/product-filters";
import { ProductImage } from "@/components/ui";
import { getProducts } from "@/lib/catalog";
import {
  COLLECTIONS,
  collectionDescription,
  collectionEyebrow,
  collectionImage,
  collectionTitle,
  getCollection,
} from "@/lib/collections";
import { parseFilters, toQueryString, type RawSearchParams } from "@/lib/filters";
import { t } from "@/lib/i18n";
import { getStoreContext } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ storeSlug: string; locale: string; slug: string }>;
}): Promise<Metadata> {
  const { storeSlug, locale: localeParam, slug } = await params;
  const { store, locale } = await getStoreContext(storeSlug, localeParam);
  const collection = getCollection(slug);
  if (!collection) return { title: t(locale, "notFoundTitle") };
  return {
    title: `${collectionTitle(collection, locale)} — ${store.name}`,
    description: collectionDescription(collection, locale),
  };
}

export default async function StoreCollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string; locale: string; slug: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const [{ storeSlug, locale: localeParam, slug }, rawParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const { store, locale, base } = await getStoreContext(storeSlug, localeParam);
  const collection = getCollection(slug);
  if (!collection) notFound();

  const ui = parseFilters(rawParams);
  const filters = {
    ...collection.filter,
    sort: ui.sort ?? collection.filter.sort ?? "popular",
    page: ui.page ?? 1,
  };
  const { items, total, page, pageCount } = await getProducts(store, filters, storeSlug);
  const others = COLLECTIONS.filter((entry) => entry.slug !== collection.slug);
  const query = toQueryString(rawParams);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav className="flex items-center gap-1.5 text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link href={base} className="hover:text-ink">
          {t(locale, "home")}
        </Link>
        <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-0 ltr:rotate-180" />
        <span className="text-ink">{collectionTitle(collection, locale)}</span>
      </nav>

      <section className="relative mt-4 overflow-hidden rounded-[2.5rem] bg-sand-200 ring-1 ring-sand-200">
        <ProductImage
          src={collectionImage(collection.slug, store.collectionImages)}
          alt={collectionTitle(collection, locale)}
          priority
          className="h-64 w-full object-cover sm:h-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/45 to-transparent" />
        <div className="absolute inset-x-6 bottom-6 max-w-2xl sm:inset-x-10 sm:bottom-10">
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            {collectionEyebrow(collection, locale)}
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-4xl">
            {collectionTitle(collection, locale)}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-white/85 sm:text-base">
            {collectionDescription(collection, locale)}
          </p>
        </div>
      </section>

      <header className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-soft">{t(locale, "productsInCollection", { n: total })}</p>
        <SortSelect value={filters.sort} query={query} />
      </header>

      <div className="mt-6">
        <ProductGrid products={items} />
      </div>

      <Pagination
        page={page}
        pageCount={pageCount}
        basePath={`${base}/collections/${collection.slug}`}
        query={query}
      />

      <section className="mt-16">
        <h2 className="font-display text-xl font-bold text-ink">{t(locale, "otherCollections")}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {others.map((entry) => (
            <Link
              key={entry.slug}
              href={`${base}/collections/${entry.slug}`}
              className="group flex items-center gap-3 rounded-3xl bg-white p-3 ring-1 ring-sand-200 transition hover:-translate-y-0.5 hover:shadow-soft"
            >
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-sand-100">
                <ProductImage
                  src={collectionImage(entry.slug, store.collectionImages)}
                  alt={collectionTitle(entry, locale)}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-ink">
                  {collectionTitle(entry, locale)}
                </p>
                <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-brand-700">
                  {t(locale, "browse")}
                  <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
