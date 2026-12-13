import { ChevronLeft, PackageSearch } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/pagination";
import { ProductGrid } from "@/components/product-card";
import {
  ActiveFilters,
  MobileFilters,
  ProductFiltersPanel,
  SortSelect,
} from "@/components/product-filters";
import { getCategories, getProducts } from "@/lib/catalog";
import { parseFilters, toQueryString, type RawSearchParams } from "@/lib/filters";
import { pick, t } from "@/lib/i18n";
import { getStoreContext } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ storeSlug: string; locale: string }>;
}): Promise<Metadata> {
  const { storeSlug, locale: localeParam } = await params;
  const { store, locale } = await getStoreContext(storeSlug, localeParam);
  return {
    title: `${t(locale, "allProducts")} — ${pick(locale, store.name, store.nameEn)}`,
    description: t(locale, "categoriesDesc"),
  };
}

export default async function StoreProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string; locale: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const [{ storeSlug, locale: localeParam }, rawParams] = await Promise.all([params, searchParams]);
  const { store, locale, base } = await getStoreContext(storeSlug, localeParam);
  const filters = parseFilters(rawParams);
  const query = toQueryString(rawParams);

  const [{ items, total, page, pageCount, facets }, categories] = await Promise.all([
    getProducts(store, filters, storeSlug),
    getCategories(store.id),
  ]);

  const heading = filters.q
    ? t(locale, "resultsFor", { q: filters.q })
    : filters.categories?.length === 1
      ? pick(
          locale,
          categories.find((category) => category.slug === filters.categories?.[0])?.name ?? "",
          categories.find((category) => category.slug === filters.categories?.[0])?.nameEn,
        ) || t(locale, "allProducts")
      : t(locale, "allProducts");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav className="flex items-center gap-1.5 text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link href={base} className="hover:text-ink">
          {t(locale, "home")}
        </Link>
        <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-0 ltr:rotate-180" />
        <span className="text-ink">{t(locale, "allProducts")}</span>
      </nav>

      <header className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{heading}</h1>
          <p className="mt-1 text-sm text-ink-soft">
            {t(locale, "productsCount", { n: total })}
            {store.priceMode !== "retail" ? ` — ${t(locale, "wholesaleStarts", { n: 10 })}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <MobileFilters filters={filters} facets={facets} />
          <SortSelect value={filters.sort ?? "popular"} query={query} />
        </div>
      </header>

      <ActiveFilters filters={filters} categories={categories} />

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-36">
            <ProductFiltersPanel
              key={`${filters.minPrice ?? ""}-${filters.maxPrice ?? ""}`}
              filters={filters}
              facets={facets}
            />
          </div>
        </aside>

        <section className="lg:col-span-9">
          {items.length > 0 ? (
            <>
              <ProductGrid products={items} />
              <Pagination page={page} pageCount={pageCount} basePath={`${base}/products`} query={query} />
            </>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-sand-200">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand-100 text-sand-300">
                <PackageSearch className="h-8 w-8" />
              </span>
              <h2 className="mt-4 font-display text-lg font-bold text-ink">
                {t(locale, "noProductsTitle")}
              </h2>
              <p className="mt-1 max-w-sm text-sm text-ink-soft">{t(locale, "noProductsDesc")}</p>
              <Link
                href={`${base}/products`}
                className="mt-5 rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800"
              >
                {t(locale, "resetFilters")}
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
