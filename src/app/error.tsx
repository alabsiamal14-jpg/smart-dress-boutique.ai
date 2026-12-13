"use client";

import { AlertCircle } from "lucide-react";
import Link from "next/link";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-rose-50 text-rose-500">
        <AlertCircle className="h-9 w-9" />
      </span>
      <h1 className="mt-6 font-display text-2xl font-bold text-ink">حدث خطأ غير متوقع</h1>
      <p className="mt-2 text-sm text-ink-soft">
        نعتذر عن ذلك. يرجى المحاولة مرة أخرى، وإذا استمرت المشكلة تواصل مع خدمة العملاء.
      </p>
      {error.digest && <p className="mt-2 text-xs text-ink-soft">رمز الخطأ: {error.digest}</p>}
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-brand-700 px-7 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
        >
          إعادة المحاولة
        </button>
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
