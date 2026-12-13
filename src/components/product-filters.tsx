"use client";

import { ChevronDown, SlidersHorizontal, Star, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useState, useTransition, type ReactNode } from "react";
import {
  SORT_OPTIONS,
  buildQuery,
  countActiveFilters,
  type ProductFilters,
  type SortKey,
} from "@/lib/filters";
import { formatPrice } from "@/lib/format";
import { pick, segmentKey, t, type DictKey } from "@/lib/i18n";
import type { Category } from "@/lib/types";
import { useStoreMeta } from "./store-provider";
import { cn } from "./ui";

export type Facets = {
  categories: { slug: string; name: string; nameEn: string; count: number }[];
  brands: { brand: string; count: number }[];
  segments: { segment: string; count: number }[];
};

const SORT_KEYS: Record<SortKey, DictKey> = {
  popular: "sortPopular",
  rating: "sortRating",
  "price-asc": "sortPriceAsc",
  "price-desc": "sortPriceDesc",
  discount: "sortDiscount",
  newest: "sortNewest",
};

const SEGMENTS = ["economy", "mid", "premium"];

function useFilterNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const push = useCallback(
    (query: string) => {
      startTransition(() => {
        router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
      });
    },
    [router, pathname],
  );

  return { push, isPending };
}

function toggleValue(list: string[] | undefined, value: string): string[] {
  const current = list ?? [];
  return current.includes(value)
    ? current.filter((entry) => entry !== value)
    : [...current, value];
}

function Group({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-sand-200/70 py-4 first:pt-0 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between font-display text-sm font-bold text-ink"
      >
        {title}
        <ChevronDown className={cn("h-4 w-4 text-ink-soft transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="mt-3 space-y-2.5">{children}</div>}
    </div>
  );
}

function CheckRow({
  label,
  count,
  checked,
  onChange,
}: {
  label: string;
  count?: number;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-soft transition hover:text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 rounded accent-brand-700"
      />
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="text-xs text-ink-soft/70">{count}</span>}
    </label>
  );
}

const PRICE_PRESETS: { key: DictKey; min?: number; max?: number }[] = [
  { key: "priceUnder100", max: 100 },
  { key: "price100to300", min: 100, max: 300 },
  { key: "priceOver300", min: 300 },
];

const RATING_OPTIONS = [4.5, 4, 3];

export function ProductFiltersPanel({
  filters,
  facets,
}: {
  filters: ProductFilters;
  facets: Facets;
}) {
  const { locale, currency } = useStoreMeta();
  const { push, isPending } = useFilterNavigation();
  // Remounted (via key) by the parents whenever the price filter changes.
  const [min, setMin] = useState(filters.minPrice?.toString() ?? "");
  const [max, setMax] = useState(filters.maxPrice?.toString() ?? "");

  const update = (overrides: Partial<ProductFilters>) => {
    push(buildQuery({ ...filters, ...overrides, page: 1 }));
  };

  const applyPrice = () => {
    const minPrice = min.trim() === "" ? undefined : Number(min);
    const maxPrice = max.trim() === "" ? undefined : Number(max);
    update({
      minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
      maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    });
  };

  const segmentCounts = new Map(facets.segments.map((entry) => [entry.segment, entry.count]));

  return (
    <div
      className={cn(
        "rounded-3xl bg-white p-5 ring-1 ring-sand-200/80 transition-opacity",
        isPending && "opacity-60",
      )}
    >
      <Group title={t(locale, "priceTier")}>
        {SEGMENTS.map((key) => (
          <CheckRow
            key={key}
            label={t(locale, segmentKey(key))}
            count={segmentCounts.get(key)}
            checked={filters.segments?.includes(key) ?? false}
            onChange={() => update({ segments: toggleValue(filters.segments, key) })}
          />
        ))}
      </Group>

      <Group title={t(locale, "category")}>
        {facets.categories.map((category) => (
          <CheckRow
            key={category.slug}
            label={pick(locale, category.name, category.nameEn)}
            count={category.count}
            checked={filters.categories?.includes(category.slug) ?? false}
            onChange={() => update({ categories: toggleValue(filters.categories, category.slug) })}
          />
        ))}
      </Group>

      <Group title={t(locale, "price")}>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={min}
            onChange={(event) => setMin(event.target.value)}
            placeholder={t(locale, "from")}
            aria-label={t(locale, "from")}
            className="h-10 w-full rounded-xl bg-sand-50 px-3 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
          />
          <span className="text-ink-soft">–</span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={max}
            onChange={(event) => setMax(event.target.value)}
            placeholder={t(locale, "to")}
            aria-label={t(locale, "to")}
            className="h-10 w-full rounded-xl bg-sand-50 px-3 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
          />
        </div>
        <button
          type="button"
          onClick={applyPrice}
          className="w-full rounded-xl bg-sand-100 py-2 text-sm font-semibold text-ink transition hover:bg-sand-200"
        >
          {t(locale, "applyPrice")}
        </button>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {PRICE_PRESETS.map((preset) => {
            const active = filters.minPrice === preset.min && filters.maxPrice === preset.max;
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() =>
                  update(
                    active
                      ? { minPrice: undefined, maxPrice: undefined }
                      : { minPrice: preset.min, maxPrice: preset.max },
                  )
                }
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition",
                  active
                    ? "bg-brand-700 text-white"
                    : "bg-sand-100 text-ink-soft hover:bg-sand-200 hover:text-ink",
                )}
              >
                {t(locale, preset.key)}
              </button>
            );
          })}
        </div>
      </Group>

      <Group title={t(locale, "brand")}>
        {facets.brands.map((entry) => (
          <CheckRow
            key={entry.brand}
            label={entry.brand}
            count={entry.count}
            checked={filters.brands?.includes(entry.brand) ?? false}
            onChange={() => update({ brands: toggleValue(filters.brands, entry.brand) })}
          />
        ))}
      </Group>

      <Group title={t(locale, "rating")}>
        {RATING_OPTIONS.map((rating) => {
          const active = filters.minRating === rating;
          return (
            <button
              key={rating}
              type="button"
              onClick={() => update({ minRating: active ? undefined : rating })}
              className={cn(
                "flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-sm transition",
                active ? "bg-brand-50 text-brand-700" : "text-ink-soft hover:bg-sand-50 hover:text-ink",
              )}
            >
              <Star className="h-4 w-4 fill-gold-400 text-gold-400" />
              <span>{t(locale, "ratingAndUp", { n: rating })}</span>
            </button>
          );
        })}
      </Group>

      <Group title={t(locale, "otherOptions")}>
        <CheckRow
          label={t(locale, "dealsOnly")}
          checked={filters.dealsOnly ?? false}
          onChange={() => update({ dealsOnly: !filters.dealsOnly })}
        />
        <CheckRow
          label={t(locale, "inStockOnly")}
          checked={filters.inStockOnly ?? false}
          onChange={() => update({ inStockOnly: !filters.inStockOnly })}
        />
      </Group>
    </div>
  );
}

export function MobileFilters({ filters, facets }: { filters: ProductFilters; facets: Facets }) {
  const { locale } = useStoreMeta();
  const [open, setOpen] = useState(false);
  const activeCount = countActiveFilters(filters);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-sand-200 lg:hidden"
      >
        <SlidersHorizontal className="h-4 w-4" />
        {t(locale, "filter")}
        {activeCount > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-700 px-1 text-[11px] text-white">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div onClick={() => setOpen(false)} className="absolute inset-0 bg-ink/40 backdrop-blur-xs" />
          <div className="absolute inset-y-0 start-0 flex w-80 max-w-[88vw] flex-col bg-sand-50 shadow-2xl">
            <div className="flex items-center justify-between border-b border-sand-200 bg-white px-5 py-4">
              <span className="font-display text-base font-bold text-ink">{t(locale, "filters")}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-sand-100"
                aria-label={t(locale, "close")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <ProductFiltersPanel
                key={`${filters.minPrice ?? ""}-${filters.maxPrice ?? ""}`}
                filters={filters}
                facets={facets}
              />
            </div>
            <div className="border-t border-sand-200 bg-white p-4">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full rounded-full bg-brand-700 py-3 text-sm font-semibold text-white"
              >
                {t(locale, "showResults")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function SortSelect({ value, query }: { value: SortKey; query: string }) {
  const { locale } = useStoreMeta();
  const { push } = useFilterNavigation();

  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <span className="hidden text-ink-soft sm:inline">{t(locale, "sortBy")}</span>
      <select
        value={value}
        onChange={(event) => {
          const params = new URLSearchParams(query);
          params.set("sort", event.target.value);
          params.delete("page");
          push(params.toString());
        }}
        className="h-10 rounded-full bg-white px-4 text-sm font-medium text-ink outline-none ring-1 ring-sand-200 focus:ring-brand-500"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {t(locale, SORT_KEYS[option.value])}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ActiveFilters({
  filters,
  categories,
}: {
  filters: ProductFilters;
  categories: Category[];
}) {
  const { locale, currency } = useStoreMeta();
  const { push } = useFilterNavigation();
  const chips: { label: string; overrides: Partial<ProductFilters> }[] = [];

  const categoryNames = new Map(
    categories.map((category) => [category.slug, pick(locale, category.name, category.nameEn)]),
  );

  for (const slug of filters.categories ?? []) {
    chips.push({
      label: categoryNames.get(slug) ?? slug,
      overrides: { categories: filters.categories?.filter((entry) => entry !== slug) },
    });
  }
  for (const segment of filters.segments ?? []) {
    chips.push({
      label: t(locale, segmentKey(segment)),
      overrides: { segments: filters.segments?.filter((entry) => entry !== segment) },
    });
  }
  for (const brand of filters.brands ?? []) {
    chips.push({
      label: brand,
      overrides: { brands: filters.brands?.filter((entry) => entry !== brand) },
    });
  }
  if (typeof filters.minPrice === "number" || typeof filters.maxPrice === "number") {
    chips.push({
      label: t(locale, "priceChip", {
        min: formatPrice(filters.minPrice ?? 0, currency, locale),
        max: filters.maxPrice ? formatPrice(filters.maxPrice, currency, locale) : "∞",
      }),
      overrides: { minPrice: undefined, maxPrice: undefined },
    });
  }
  if (filters.minRating) {
    chips.push({
      label: t(locale, "ratingAndUp", { n: filters.minRating }),
      overrides: { minRating: undefined },
    });
  }
  if (filters.dealsOnly) chips.push({ label: t(locale, "deals"), overrides: { dealsOnly: false } });
  if (filters.inStockOnly) {
    chips.push({ label: t(locale, "inStockOnly"), overrides: { inStockOnly: false } });
  }

  if (chips.length === 0) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button
          key={chip.label}
          type="button"
          onClick={() => push(buildQuery({ ...filters, ...chip.overrides, page: 1 }))}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100"
        >
          {chip.label}
          <X className="h-3.5 w-3.5" />
        </button>
      ))}
      <button
        type="button"
        onClick={() => push(buildQuery({ q: filters.q, sort: filters.sort }))}
        className="text-xs font-semibold text-ink-soft underline-offset-4 hover:text-ink hover:underline"
      >
        {t(locale, "clearAll")}
      </button>
    </div>
  );
}
