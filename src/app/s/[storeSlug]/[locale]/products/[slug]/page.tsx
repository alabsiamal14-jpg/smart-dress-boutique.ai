import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/product-card";
import { ProductDetail } from "@/components/product-detail";
import { SectionHeading } from "@/components/ui";
import { getProductBySlug, getProductReviews, getRelatedProducts } from "@/lib/catalog";
import { pick, t } from "@/lib/i18n";
import { getStoreContext } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ storeSlug: string; locale: string; slug: string }>;
}): Promise<Metadata> {
  const { storeSlug, locale: localeParam, slug } = await params;
  const { store, locale } = await getStoreContext(storeSlug, localeParam);
  const product = await getProductBySlug(store, slug, storeSlug);
  if (!product) return { title: t(locale, "notFoundTitle") };
  return {
    title: `${pick(locale, product.name, product.nameEn)} — ${pick(locale, store.name, store.nameEn)}`,
    description: pick(locale, product.shortDescription, product.shortDescriptionEn),
    openGraph: { images: product.images[0] ? [product.images[0]] : [] },
  };
}

export default async function StoreProductPage({
  params,
}: {
  params: Promise<{ storeSlug: string; locale: string; slug: string }>;
}) {
  const { storeSlug, locale: localeParam, slug } = await params;
  const { store, locale, base } = await getStoreContext(storeSlug, localeParam);
  const product = await getProductBySlug(store, slug, storeSlug);
  if (!product) notFound();

  const [reviews, related] = await Promise.all([
    getProductReviews(store.id, product.id),
    getRelatedProducts(store, product, 4, storeSlug),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: pick(locale, product.name, product.nameEn),
    description: pick(locale, product.shortDescription, product.shortDescriptionEn),
    image: product.images,
    brand: { "@type": "Brand", name: product.brand },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.rating,
      reviewCount: product.reviewCount,
    },
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: store.currency,
      availability:
        product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link href={base} className="hover:text-ink">
          {t(locale, "home")}
        </Link>
        <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-0 ltr:rotate-180" />
        <Link href={`${base}/products?category=${product.category.slug}`} className="hover:text-ink">
          {pick(locale, product.category.name, product.category.nameEn)}
        </Link>
        <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-0 ltr:rotate-180" />
        <span className="line-clamp-1 text-ink">{pick(locale, product.name, product.nameEn)}</span>
      </nav>

      <ProductDetail product={product} initialReviews={reviews} />

      {related.length > 0 && (
        <section className="mt-16">
          <SectionHeading
            eyebrow={t(locale, "relatedEyebrow")}
            title={t(locale, "relatedTitle")}
          />
          <div className="mt-6">
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </div>
  );
}
