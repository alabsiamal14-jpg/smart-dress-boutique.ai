import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { getAdminCategories, getAdminProduct } from "@/lib/catalog";
import { getAdminLocale, requireAdmin } from "@/lib/auth";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminProductEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string; id: string }>;
  searchParams: Promise<{ error?: string; duplicated?: string }>;
}) {
  const [{ storeSlug, id }, query] = await Promise.all([params, searchParams]);
  const { store } = await requireAdmin(storeSlug);
  const locale = await getAdminLocale();
  const categories = await getAdminCategories(store.id);

  const product = id === "new" ? null : await getAdminProduct(store.id, Number(id));
  if (id !== "new" && !product) notFound();

  return (
    <ProductForm
      storeSlug={storeSlug}
      locale={locale}
      categories={categories.map((category) => ({ id: category.id, name: category.name }))}
      product={product}
      error={query.error}
      notice={query.duplicated ? t(locale, "duplicated") : undefined}
    />
  );
}
