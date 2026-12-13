import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { ProductImage } from "@/components/ui";
import { getAdminCategories } from "@/lib/catalog";
import { getAdminLocale, requireAdmin } from "@/lib/auth";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ edit?: string; saved?: string; error?: string }>;
}) {
  const [{ storeSlug }, query] = await Promise.all([params, searchParams]);
  const { store } = await requireAdmin(storeSlug);
  const locale = await getAdminLocale();
  const categories = await getAdminCategories(store.id);
  const editing = query.edit ? categories.find((category) => category.id === Number(query.edit)) : null;
  const root = `/admin/${storeSlug}/categories`;

  const input =
    "h-11 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500";
  const label = "mb-1 block text-xs font-semibold text-ink-soft";

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold text-ink">{t(locale, "adminCategories")}</h1>

      {query.saved && (
        <p className="rounded-2xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800 ring-1 ring-brand-200">
          {t(locale, "saved")}
        </p>
      )}
      {query.error && (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {t(locale, query.error === "slug" ? "errSlugExists" : "errNameRequired")}
        </p>
      )}

      <form
        method="post"
        action={`/api/admin/${storeSlug}/categories`}
        encType="multipart/form-data"
        className="rounded-3xl bg-white p-5 ring-1 ring-sand-200"
      >
        <input type="hidden" name="_action" value="save" />
        <input type="hidden" name="id" value={editing?.id ?? ""} />
        <h2 className="font-display text-base font-bold text-ink">
          {editing ? t(locale, "edit") : t(locale, "addCategory")}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className={label}>{t(locale, "categoryName")} *</label>
            <input name="name" required defaultValue={editing?.name ?? ""} className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "categoryNameEn")}</label>
            <input name="nameEn" defaultValue={editing?.nameEn ?? ""} dir="ltr" className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "slug")}</label>
            <input name="slug" defaultValue={editing?.slug ?? ""} dir="ltr" placeholder="auto" className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "categoryDesc")}</label>
            <input name="description" defaultValue={editing?.description ?? ""} className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "categoryDescEn")}</label>
            <input name="descriptionEn" defaultValue={editing?.descriptionEn ?? ""} dir="ltr" className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "sortOrder")}</label>
            <input type="number" name="sortOrder" defaultValue={editing?.sortOrder ?? categories.length + 1} dir="ltr" className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>{t(locale, "categoryImage")}</label>
            <input name="image" defaultValue={editing?.image ?? ""} dir="ltr" className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "uploadImage")}</label>
            <input type="file" name="imageFile" accept="image/jpeg,image/png,image/webp,image/gif" className="text-sm" />
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <button
            type="submit"
            className="rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800"
          >
            {t(locale, "saveCategory")}
          </button>
          {editing && (
            <Link
              href={root}
              className="rounded-full bg-sand-100 px-5 py-2.5 text-sm font-semibold text-ink hover:bg-sand-200"
            >
              {t(locale, "cancel")}
            </Link>
          )}
        </div>
      </form>

      <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-sand-200">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-sand-50 text-xs text-ink-soft">
              <tr>
                <th className="px-4 py-3 text-start">{t(locale, "categoryName")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "slug")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "products")}</th>
                <th className="px-4 py-3 text-end" />
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {categories.map((category) => (
                <tr key={category.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-sand-100">
                        <ProductImage src={category.image} alt={category.name} className="h-full w-full object-cover" />
                      </div>
                      <div>
                        <p className="font-semibold text-ink">{category.name}</p>
                        {category.nameEn && <p className="text-[11px] text-ink-soft">{category.nameEn}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-soft" dir="ltr">
                    {category.slug}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    {t(locale, "productsInCategory", { n: category.products })}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`${root}?edit=${category.id}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-sand-100 hover:text-ink"
                        aria-label={t(locale, "edit")}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <form method="post" action={`/api/admin/${storeSlug}/categories`}>
                        <input type="hidden" name="_action" value="delete" />
                        <input type="hidden" name="id" value={category.id} />
                        <button
                          type="submit"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-rose-50 hover:text-rose-600"
                          aria-label={t(locale, "delete")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
