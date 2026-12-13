import type { ProductFilters } from "./filters";
import { t, type DictKey, type Locale } from "./i18n";

export type Collection = {
  slug: string;
  filter: ProductFilters;
  tone: "emerald" | "sky" | "amber" | "rose";
  featured?: boolean;
  titleKey: DictKey;
  eyebrowKey: DictKey;
  descriptionKey: DictKey;
};

/** Fallback images; each store can override them from its settings. */
export const DEFAULT_COLLECTION_IMAGES: Record<string, string> = {
  economy: "/images/collections/economy.jpg",
  mid: "/images/collections/mid.jpg",
  premium: "/images/collections/premium.jpg",
  deals: "/images/wholesale.jpg",
  bestsellers: "/images/hero.jpg",
  "new-arrivals": "/images/collections/mid.jpg",
  "under-99": "/images/wholesale.jpg",
  "under-199": "/images/collections/economy.jpg",
  "under-499": "/images/collections/mid.jpg",
  "premium-499": "/images/collections/premium.jpg",
};

export const COLLECTIONS: Collection[] = [
  {
    slug: "economy",
    filter: { segments: ["economy"] },
    tone: "emerald",
    featured: true,
    titleKey: "colEconomyTitle",
    eyebrowKey: "colEconomyEyebrow",
    descriptionKey: "colEconomyDesc",
  },
  {
    slug: "mid",
    filter: { segments: ["mid"] },
    tone: "sky",
    featured: true,
    titleKey: "colMidTitle",
    eyebrowKey: "colMidEyebrow",
    descriptionKey: "colMidDesc",
  },
  {
    slug: "premium",
    filter: { segments: ["premium"] },
    tone: "amber",
    featured: true,
    titleKey: "colPremiumTitle",
    eyebrowKey: "colPremiumEyebrow",
    descriptionKey: "colPremiumDesc",
  },
  {
    slug: "deals",
    filter: { dealsOnly: true },
    tone: "rose",
    featured: true,
    titleKey: "colDealsTitle",
    eyebrowKey: "colDealsEyebrow",
    descriptionKey: "colDealsDesc",
  },
  {
    slug: "bestsellers",
    filter: { sort: "popular" },
    tone: "emerald",
    titleKey: "colBestTitle",
    eyebrowKey: "colBestEyebrow",
    descriptionKey: "colBestDesc",
  },
  {
    slug: "new-arrivals",
    filter: { sort: "newest" },
    tone: "sky",
    titleKey: "colNewTitle",
    eyebrowKey: "colNewEyebrow",
    descriptionKey: "colNewDesc",
  },
  // Price bands: reusable for fashion, electronics, grocery, home, perfumes…
  {
    slug: "under-99",
    filter: { maxPrice: 99, sort: "popular" },
    tone: "emerald",
    titleKey: "colBudget99Title",
    eyebrowKey: "colBudget99Eyebrow",
    descriptionKey: "colBudget99Desc",
  },
  {
    slug: "under-199",
    filter: { minPrice: 99, maxPrice: 199, sort: "popular" },
    tone: "sky",
    titleKey: "colBudget199Title",
    eyebrowKey: "colBudget199Eyebrow",
    descriptionKey: "colBudget199Desc",
  },
  {
    slug: "under-499",
    filter: { minPrice: 199, maxPrice: 499, sort: "popular" },
    tone: "rose",
    titleKey: "colBudget499Title",
    eyebrowKey: "colBudget499Eyebrow",
    descriptionKey: "colBudget499Desc",
  },
  {
    slug: "premium-499",
    filter: { minPrice: 499, sort: "rating" },
    tone: "amber",
    titleKey: "colBudgetPremiumTitle",
    eyebrowKey: "colBudgetPremiumEyebrow",
    descriptionKey: "colBudgetPremiumDesc",
  },
];

export function getCollection(slug: string): Collection | undefined {
  return COLLECTIONS.find((collection) => collection.slug === slug);
}

export function collectionImage(slug: string, images?: Record<string, string> | null): string {
  return images?.[slug] || DEFAULT_COLLECTION_IMAGES[slug] || "/images/hero.jpg";
}

export const collectionTitle = (collection: Collection, locale: Locale) =>
  t(locale, collection.titleKey);
export const collectionEyebrow = (collection: Collection, locale: Locale) =>
  t(locale, collection.eyebrowKey);
export const collectionDescription = (collection: Collection, locale: Locale) =>
  t(locale, collection.descriptionKey);
