import { ProductImport } from "@/components/admin/product-import";
import { getAdminCategories } from "@/lib/catalog";
import { getAdminLocale, requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminProductImportPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const { store } = await requireAdmin(storeSlug);
  const locale = await getAdminLocale();
  const categories = await getAdminCategories(store.id);

  return (
    <ProductImport
      storeSlug={storeSlug}
      locale={locale}
      categories={categories.map((category) => ({
        name: category.name,
        nameEn: category.nameEn,
        slug: category.slug,
      }))}
    />
  );
}
