import { notFound } from "next/navigation";
import { getAdminLocale } from "@/lib/auth";
import { isLocalAdmin } from "@/lib/local-admin-auth";
import { redirect } from "next/navigation";
import { LocalProductForm } from "@/components/admin/local-product-form";
import { listLocalProducts } from "@/lib/local-products";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function EditLocalProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await isLocalAdmin())) redirect("/admin/login");
  const { id } = await params;
  const locale = await getAdminLocale();
  const products = await listLocalProducts();
  const product = products.find((entry) => entry.id === Number(id));
  if (!product) notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-bold text-ink">{t(locale, "lapEdit")}</h1>
      <div className="mt-6">
        <LocalProductForm locale={locale} store={product.store} product={product} />
      </div>
    </main>
  );
}
