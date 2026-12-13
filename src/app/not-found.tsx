import { PackageSearch } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-sand-100 text-sand-300">
        <PackageSearch className="h-9 w-9" />
      </span>
      <h1 className="mt-6 font-display text-3xl font-bold text-ink">الصفحة غير موجودة</h1>
      <p className="mt-2 text-sm text-ink-soft">
        ربما تم نقل الصفحة أو أن الرابط غير صحيح. جرّب البحث في المتجر.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/products"
          className="rounded-full bg-brand-700 px-7 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
        >
          تصفح المنتجات
        </Link>
        <Link
          href="/"
          className="rounded-full bg-white px-7 py-3 text-sm font-semibold text-ink ring-1 ring-sand-200 transition hover:bg-sand-100"
        >
          الصفحة الرئيسية
        </Link>
      </div>
    </div>
  );
}
