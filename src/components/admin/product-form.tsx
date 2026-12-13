"use client";

import { ArrowRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { formatOptions, formatSpecs } from "@/lib/admin-forms";
import { t, type DictKey, type Locale } from "@/lib/i18n";
import type { Product } from "@/lib/types";

const ERROR_KEYS: Record<string, DictKey> = {
  name: "errNameRequired",
  price: "errPriceRequired",
  category: "errCategoryRequired",
  slug: "errSlugExists",
};

export function ProductForm({
  storeSlug,
  locale,
  categories,
  product,
  error,
  notice,
}: {
  storeSlug: string;
  locale: Locale;
  categories: { id: number; name: string }[];
  product: Product | null;
  error?: string;
  notice?: string;
}) {
  const root = `/admin/${storeSlug}/products`;
  const errorKey = error ? ERROR_KEYS[error] : undefined;
  const input =
    "h-11 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500";
  const area =
    "w-full rounded-2xl bg-sand-50 p-3 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500";
  const label = "mb-1 block text-xs font-semibold text-ink-soft";

  return (
    <form
      method="post"
      action={`/api/admin/${storeSlug}/products`}
      encType="multipart/form-data"
      className="space-y-6"
    >
      <input type="hidden" name="_action" value="save" />
      <input type="hidden" name="id" value={product?.id ?? ""} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-ink">
          {product ? t(locale, "editProduct") : t(locale, "newProduct")}
        </h1>
        <div className="flex items-center gap-2">
          <Link
            href={root}
            className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-4 py-2.5 text-sm font-semibold text-ink hover:bg-sand-200"
          >
            <ArrowRight className="h-4 w-4" />
            {t(locale, "back")}
          </Link>
          <button
            type="submit"
            className="rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800"
          >
            {t(locale, "saveProduct")}
          </button>
        </div>
      </div>

      {notice && (
        <p className="rounded-2xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800 ring-1 ring-brand-200">
          {notice}
        </p>
      )}
      {errorKey && (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {t(locale, errorKey)}
        </p>
      )}

      <section className="rounded-3xl bg-white p-5 ring-1 ring-sand-200">
        <h2 className="font-display text-base font-bold text-ink">{t(locale, "basicInfo")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label}>{t(locale, "productName")} *</label>
            <input name="name" required defaultValue={product?.name ?? ""} className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "productNameEn")}</label>
            <input name="nameEn" defaultValue={product?.nameEn ?? ""} dir="ltr" className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "shortDesc")} *</label>
            <input name="shortDescription" required defaultValue={product?.shortDescription ?? ""} className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "shortDescEn")}</label>
            <input name="shortDescriptionEn" defaultValue={product?.shortDescriptionEn ?? ""} dir="ltr" className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>{t(locale, "description")} *</label>
            <textarea name="description" required rows={4} defaultValue={product?.description ?? ""} className={area} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>{t(locale, "descriptionEn")}</label>
            <textarea name="descriptionEn" rows={4} defaultValue={product?.descriptionEn ?? ""} dir="ltr" className={area} />
          </div>
        </div>
      </section>

      <section className="rounded-3xl bg-white p-5 ring-1 ring-sand-200">
        <h2 className="font-display text-base font-bold text-ink">{t(locale, "organization")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className={label}>{t(locale, "category")} *</label>
            <select name="categoryId" required defaultValue={product?.categoryId ?? ""} className={input}>
              <option value="">—</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>{t(locale, "brand")}</label>
            <input name="brand" defaultValue={product?.brand ?? ""} className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "priceTier")}</label>
            <select name="segment" defaultValue={product?.segment ?? "mid"} className={input}>
              <option value="economy">{t(locale, "segmentEconomy")}</option>
              <option value="mid">{t(locale, "segmentMid")}</option>
              <option value="premium">{t(locale, "segmentPremium")}</option>
            </select>
          </div>
          <div>
            <label className={label}>{t(locale, "slug")}</label>
            <input name="slug" defaultValue={product?.slug ?? ""} dir="ltr" placeholder="auto" className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "sku")}</label>
            <input name="sku" defaultValue={product?.sku ?? ""} dir="ltr" placeholder="auto" className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "badge")}</label>
            <input name="badge" defaultValue={product?.badge ?? ""} className={input} />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-5 text-sm text-ink-soft">
          {[
            { name: "isActive", label: t(locale, "active"), checked: product?.isActive ?? true },
            { name: "isFeatured", label: t(locale, "featured"), checked: product?.isFeatured ?? false },
            { name: "isDeal", label: t(locale, "deal"), checked: product?.isDeal ?? false },
          ].map((flag) => (
            <label key={flag.name} className="flex items-center gap-2">
              <input type="checkbox" name={flag.name} defaultChecked={flag.checked} className="h-4 w-4 accent-brand-700" />
              {flag.label}
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-3xl bg-white p-5 ring-1 ring-sand-200">
        <h2 className="font-display text-base font-bold text-ink">{t(locale, "pricing")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { name: "price", label: t(locale, "retailPrice"), value: product?.price, required: true, step: "0.01" },
            { name: "compareAtPrice", label: t(locale, "compareAtPrice"), value: product?.compareAtPrice ?? "", step: "0.01" },
            { name: "wholesalePrice", label: t(locale, "wholesalePrice"), value: product?.wholesalePrice ?? "", step: "0.01" },
            { name: "wholesaleMinQty", label: t(locale, "wholesaleMinQty"), value: product?.wholesaleMinQty ?? 10 },
            { name: "bulkPrice", label: t(locale, "bulkPrice"), value: product?.bulkPrice ?? "", step: "0.01" },
            { name: "bulkMinQty", label: t(locale, "bulkMinQty"), value: product?.bulkMinQty ?? 50 },
            { name: "moq", label: t(locale, "moq"), value: product?.moq ?? 1 },
            { name: "stock", label: t(locale, "stock"), value: product?.stock ?? 0 },
          ].map((field) => (
            <div key={field.name}>
              <label className={label}>
                {field.label} {field.required ? "*" : ""}
              </label>
              <input
                type="number"
                name={field.name}
                step={field.step}
                min={0}
                required={field.required}
                defaultValue={field.value ?? ""}
                dir="ltr"
                className={input}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl bg-white p-5 ring-1 ring-sand-200">
        <h2 className="font-display text-base font-bold text-ink">{t(locale, "media")}</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div>
            <label className={label}>{t(locale, "images")}</label>
            <textarea
              name="images"
              rows={5}
              dir="ltr"
              defaultValue={(product?.images ?? []).join("\n")}
              className={area}
            />
          </div>
          <div>
            <label className={label}>{t(locale, "uploadImage")}</label>
            <input
              type="file"
              name="imageFile"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="text-sm"
            />
          </div>
        </div>
      </section>

      <section className="rounded-3xl bg-white p-5 ring-1 ring-sand-200">
        <h2 className="font-display text-base font-bold text-ink">{t(locale, "details")}</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div>
            <label className={label}>{t(locale, "specs")}</label>
            <textarea name="specs" rows={5} defaultValue={formatSpecs(product?.specs ?? [])} className={area} />
          </div>
          <div>
            <label className={label}>{t(locale, "options")}</label>
            <textarea name="options" rows={5} defaultValue={formatOptions(product?.options ?? [])} className={area} />
          </div>
        </div>
      </section>

      {product && (
        <div className="flex justify-end">
          <button
            type="submit"
            name="_action"
            value="delete"
            formNoValidate
            onClick={(event) => {
              if (!window.confirm(t(locale, "confirmDelete"))) event.preventDefault();
            }}
            className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-5 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" />
            {t(locale, "deleteProduct")}
          </button>
        </div>
      )}
    </form>
  );
}
