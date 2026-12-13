"use client";

import { ArrowRight, ImagePlus, Loader2, Sparkles, Star, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ProductImage } from "@/components/ui";
import { t, type Locale } from "@/lib/i18n";
import type { LocalProduct } from "@/lib/local-products";

type FormState = {
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  price: string;
  salePrice: string;
  category: string;
  sizes: string;
  colors: string;
  stock: string;
  material: string;
  occasion: string;
  featured: boolean;
  active: boolean;
  coverImage: string;
  images: string[];
};

function initial(product?: LocalProduct): FormState {
  if (!product) {
    return {
      name: "",
      nameEn: "",
      description: "",
      descriptionEn: "",
      price: "",
      salePrice: "",
      category: "عام",
      sizes: "",
      colors: "",
      stock: "10",
      material: "",
      occasion: "",
      featured: false,
      active: true,
      coverImage: "",
      images: [],
    };
  }
  return {
    name: product.name,
    nameEn: product.nameEn,
    description: product.description,
    descriptionEn: product.descriptionEn,
    price: String(product.price),
    salePrice: product.salePrice ? String(product.salePrice) : "",
    category: product.category,
    sizes: product.sizes.join(", "),
    colors: product.colors.join(", "),
    stock: String(product.stock),
    material: product.material,
    occasion: product.occasion,
    featured: product.featured,
    active: product.active,
    coverImage: product.coverImage,
    images: product.images,
  };
}

function Field({
  name,
  labelText,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  name: string;
  labelText: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  const input =
    "h-11 w-full rounded-2xl bg-white px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500";
  const label = "mb-1 block text-xs font-semibold text-ink-soft";
  return (
    <div>
      <label className={label} htmlFor={name}>
        {labelText}
      </label>
      <input
        id={name}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={input}
      />
    </div>
  );
}

export function LocalProductForm({
  locale,
  store,
  product,
}: {
  locale: Locale;
  store: string;
  product?: LocalProduct;
}) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => initial(product));
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  async function uploadFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setAiBusy(true);
    try {
      const data = new FormData();
      for (const file of Array.from(files)) data.append("files", file);
      const response = await fetch("/api/admin/local/uploads", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "UPLOAD_FAILED");
      const urls = result.urls as string[];
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...urls],
        coverImage: prev.coverImage || urls[0],
      }));
    } catch {
      setError(t(locale, "lapUploadHint"));
    } finally {
      setAiBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function generate(onlyVariants = false) {
    setAiBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/local/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          category: form.category,
          occasion: form.occasion,
          color: form.colors,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error("AI_FAILED");
      setForm((prev) => ({
        ...prev,
        ...(onlyVariants
          ? {
              category: data.category || prev.category,
              occasion: data.occasion || prev.occasion,
              colors: data.color || prev.colors,
            }
          : {
              name: data.name || prev.name,
              nameEn: data.nameEn || prev.nameEn,
              description: data.description || prev.description,
              descriptionEn: data.descriptionEn || prev.descriptionEn,
              category: data.category || prev.category,
              occasion: data.occasion || prev.occasion,
              colors: data.color || prev.colors,
            }),
      }));
      setMessage(
        data.source === "local" ? t(locale, "lapAiUnavailable") : t(locale, "lapAiDone"),
      );
    } catch {
      setError(t(locale, "lapAiUnavailable"));
    } finally {
      setAiBusy(false);
    }
  }

  /** Local, deterministic image improvement — no upload, no external service. */
  async function enhanceCover() {
    const source = form.coverImage || form.images[0];
    if (!source) return;
    setEnhancing(true);
    try {
      const image = new window.Image();
      image.crossOrigin = "anonymous";
      image.src = source;
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("IMAGE_LOAD"));
      });
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("NO_CANVAS");
      context.filter = "brightness(1.05) contrast(1.07) saturate(1.06)";
      context.drawImage(image, 0, 0);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.92),
      );
      if (!blob) throw new Error("NO_BLOB");

      const data = new FormData();
      data.append("files", new File([blob], "enhanced.jpg", { type: "image/jpeg" }));
      const response = await fetch("/api/admin/local/uploads", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw new Error("UPLOAD_FAILED");
      const url = (result.urls as string[])[0];
      setForm((prev) => ({
        ...prev,
        images: [url, ...prev.images.filter((entry) => entry !== source)],
        coverImage: url,
      }));
      setMessage(t(locale, "lapEnhanceDone"));
    } catch {
      setError(t(locale, "lapUploadHint"));
    } finally {
      setEnhancing(false);
    }
  }

  async function save() {
    setError("");
    setMessage("");
    if (!form.name.trim()) {
      setError(t(locale, "lapErrorName"));
      return;
    }
    if (!(Number(form.price) > 0)) {
      setError(t(locale, "lapErrorPrice"));
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/admin/local/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save",
          id: product?.id,
          store,
          ...form,
          price: Number(form.price),
          salePrice: form.salePrice ? Number(form.salePrice) : null,
          stock: Number(form.stock) || 0,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "SAVE_FAILED");
      setMessage(product ? t(locale, "lapSaved") : t(locale, "lapCreated"));
      if (!product) {
        router.push(`/admin/p/${(data.product as LocalProduct).id}`);
      }
    } catch {
      setError(t(locale, "lapErrorPrice"));
    } finally {
      setSaving(false);
    }
  }

  const input =
    "h-11 w-full rounded-2xl bg-white px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500";
  const area =
    "w-full rounded-2xl bg-white p-3 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500";
  const label = "mb-1 block text-xs font-semibold text-ink-soft";
  const section = "rounded-3xl bg-white p-5 ring-1 ring-sand-200";


  return (
    <div className="space-y-5">
      {message && (
        <p className="rounded-2xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800 ring-1 ring-brand-200">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => generate(false)}
          disabled={aiBusy}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-brand-700 to-brand-500 px-5 py-2.5 text-sm font-semibold text-white shadow-soft transition hover:brightness-110 disabled:opacity-60"
        >
          {aiBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {t(locale, "lapGenerate")}
        </button>
        <button
          type="button"
          onClick={() => generate(true)}
          disabled={aiBusy}
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-sand-200 hover:bg-sand-100 disabled:opacity-60"
        >
          {t(locale, "lapDetectColor")}
        </button>
        <span className="text-[11px] text-ink-soft">{t(locale, "lapAiNote")}</span>
      </div>

      <section className={section}>
        <h2 className="font-display text-base font-bold text-ink">{t(locale, "lapDetails")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field name="name" labelText={t(locale, "lapNameAr")} value={form.name} onChange={(v) => set("name", v)} />
          <Field name="nameEn" labelText={t(locale, "lapNameEn")} value={form.nameEn} onChange={(v) => set("nameEn", v)} />
          <div className="sm:col-span-2">
            <label className={label}>{t(locale, "lapDescAr")}</label>
            <textarea rows={3} value={form.description} onChange={(event) => set("description", event.target.value)} className={area} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>{t(locale, "lapDescEn")}</label>
            <textarea rows={3} dir="ltr" value={form.descriptionEn} onChange={(event) => set("descriptionEn", event.target.value)} className={area} />
          </div>
        </div>
      </section>

      <section className={section}>
        <h2 className="font-display text-base font-bold text-ink">{t(locale, "lapPricing")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field name="price" labelText={t(locale, "lapPrice")} value={form.price} onChange={(v) => set("price", v)} type="number" />
          <Field name="salePrice" labelText={t(locale, "lapSalePrice")} value={form.salePrice} onChange={(v) => set("salePrice", v)} type="number" />
          <Field name="stock" labelText={t(locale, "lapStock")} value={form.stock} onChange={(v) => set("stock", v)} type="number" />
          <Field name="category" labelText={t(locale, "lapCategory")} value={form.category} onChange={(v) => set("category", v)} />
        </div>
      </section>

      <section className={section}>
        <h2 className="font-display text-base font-bold text-ink">{t(locale, "lapVariants")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field name="sizes" labelText={t(locale, "lapSizes")} value={form.sizes} onChange={(v) => set("sizes", v)} placeholder="S, M, L, XL" />
          <Field name="colors" labelText={t(locale, "lapColors")} value={form.colors} onChange={(v) => set("colors", v)} placeholder="أسود, ذهبي" />
          <Field name="material" labelText={t(locale, "lapMaterial")} value={form.material} onChange={(v) => set("material", v)} />
          <Field name="occasion" labelText={t(locale, "lapOccasion")} value={form.occasion} onChange={(v) => set("occasion", v)} placeholder="زفاف / سهرة / يومي" />
        </div>
      </section>

      <section className={section}>
        <h2 className="font-display text-base font-bold text-ink">{t(locale, "lapMedia")}</h2>

        <div className="mt-4 flex flex-wrap gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800">
            <Upload className="h-4 w-4" />
            {aiBusy ? t(locale, "lapUploading") : t(locale, "lapUpload")}
            <input
              ref={fileRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(event) => uploadFiles(event.target.files)}
            />
          </label>
          {form.coverImage && (
            <button
              type="button"
              onClick={enhanceCover}
              disabled={enhancing}
              className="inline-flex items-center gap-2 rounded-full bg-gold-100 px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-gold-200 disabled:opacity-60"
            >
              {enhancing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              {enhancing ? t(locale, "lapEnhancing") : t(locale, "lapEnhance")}
            </button>
          )}
          <span className="self-center text-[11px] text-ink-soft">{t(locale, "lapUploadHint")}</span>
        </div>

        {form.images.length > 0 ? (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {form.images.map((image, index) => {
              const isCover = form.coverImage === image;
              return (
                <li
                  key={`${image}-${index}`}
                  className={`relative overflow-hidden rounded-2xl bg-sand-100 ring-2 ${
                    isCover ? "ring-gold-400" : "ring-transparent"
                  }`}
                >
                  <ProductImage src={image} alt="" className="aspect-square w-full object-cover" />
                  {isCover && (
                    <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-gold-300 px-2 py-1 text-[10px] font-bold text-ink">
                      <Star className="h-3 w-3 fill-ink" />
                      {t(locale, "lapCover")}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => set("coverImage", image)}
                    className="absolute inset-x-2 bottom-2 rounded-full bg-white/90 py-1.5 text-[11px] font-semibold text-ink shadow-sm hover:bg-white"
                  >
                    {t(locale, "lapSetCover")}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 rounded-2xl bg-sand-50 px-4 py-8 text-center text-xs text-ink-soft">
            {t(locale, "lapUploadHint")}
          </p>
        )}
      </section>

      <section className="flex flex-wrap items-center gap-5 rounded-3xl bg-white p-5 ring-1 ring-sand-200">
        <label className="flex items-center gap-2 text-sm font-medium text-ink">
          <input type="checkbox" checked={form.featured} onChange={(event) => set("featured", event.target.checked)} className="h-4 w-4 accent-brand-700" />
          {t(locale, "lapFeatured")}
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-ink">
          <input type="checkbox" checked={form.active} onChange={(event) => set("active", event.target.checked)} className="h-4 w-4 accent-brand-700" />
          {t(locale, "lapActive")}
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-3 pb-8">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-7 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-800 disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {t(locale, "lapSave")}
        </button>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink ring-1 ring-sand-200 hover:bg-sand-100"
        >
          <ArrowRight className="h-4 w-4" />
          {t(locale, "lapBack")}
        </Link>
      </div>
    </div>
  );
}
