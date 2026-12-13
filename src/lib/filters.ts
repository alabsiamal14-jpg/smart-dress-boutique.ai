export type SortKey = "popular" | "rating" | "price-asc" | "price-desc" | "newest" | "discount";

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "popular", label: "الأكثر مبيعاً" },
  { value: "rating", label: "الأعلى تقييماً" },
  { value: "price-asc", label: "السعر: من الأقل للأعلى" },
  { value: "price-desc", label: "السعر: من الأعلى للأقل" },
  { value: "discount", label: "أكبر خصم" },
  { value: "newest", label: "الأحدث" },
];

export type ProductFilters = {
  q?: string;
  categories?: string[];
  segments?: string[];
  brands?: string[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  dealsOnly?: boolean;
  inStockOnly?: boolean;
  sort?: SortKey;
  page?: number;
  perPage?: number;
  ids?: number[];
};

export type RawSearchParams = Record<string, string | string[] | undefined>;

export const PER_PAGE = 12;

function toList(value: string | string[] | undefined): string[] {
  if (!value) return [];
  const values = Array.isArray(value) ? value : [value];
  return values
    .flatMap((entry) => entry.split(","))
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function toNumber(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === undefined || raw === "") return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function toFlag(value: string | string[] | undefined): boolean {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "1" || raw === "true";
}

export function parseFilters(params: RawSearchParams): ProductFilters {
  const sortRaw = Array.isArray(params.sort) ? params.sort[0] : params.sort;
  const sort = SORT_OPTIONS.some((option) => option.value === sortRaw)
    ? (sortRaw as SortKey)
    : undefined;
  const ids = toList(params.ids)
    .map((entry) => Number(entry))
    .filter((entry) => Number.isInteger(entry) && entry > 0);

  return {
    q: (Array.isArray(params.q) ? params.q[0] : params.q)?.trim() || undefined,
    categories: toList(params.category),
    segments: toList(params.segment),
    brands: toList(params.brand),
    minPrice: toNumber(params.min),
    maxPrice: toNumber(params.max),
    minRating: toNumber(params.rating),
    dealsOnly: toFlag(params.deals),
    inStockOnly: toFlag(params.stock),
    sort,
    page: Math.max(1, toNumber(params.page) ?? 1),
    ids: ids.length ? ids : undefined,
  };
}

/** Builds a query string from filters, omitting empty values. */
export function buildQuery(filters: ProductFilters, overrides: Partial<ProductFilters> = {}): string {
  const merged = { ...filters, ...overrides };
  const params = new URLSearchParams();
  if (merged.q) params.set("q", merged.q);
  if (merged.categories?.length) params.set("category", merged.categories.join(","));
  if (merged.segments?.length) params.set("segment", merged.segments.join(","));
  if (merged.brands?.length) params.set("brand", merged.brands.join(","));
  if (typeof merged.minPrice === "number") params.set("min", String(merged.minPrice));
  if (typeof merged.maxPrice === "number") params.set("max", String(merged.maxPrice));
  if (merged.minRating) params.set("rating", String(merged.minRating));
  if (merged.dealsOnly) params.set("deals", "1");
  if (merged.inStockOnly) params.set("stock", "1");
  if (merged.sort && merged.sort !== "popular") params.set("sort", merged.sort);
  if (merged.page && merged.page > 1) params.set("page", String(merged.page));
  return params.toString();
}

/** Serialises raw Next.js search params back into a query string. */
export function toQueryString(params: RawSearchParams): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    search.set(key, Array.isArray(value) ? value.join(",") : value);
  }
  return search.toString();
}

export function countActiveFilters(filters: ProductFilters): number {
  return (
    (filters.categories?.length ?? 0) +
    (filters.segments?.length ?? 0) +
    (filters.brands?.length ?? 0) +
    (typeof filters.minPrice === "number" ? 1 : 0) +
    (typeof filters.maxPrice === "number" ? 1 : 0) +
    (filters.minRating ? 1 : 0) +
    (filters.dealsOnly ? 1 : 0) +
    (filters.inStockOnly ? 1 : 0)
  );
}
