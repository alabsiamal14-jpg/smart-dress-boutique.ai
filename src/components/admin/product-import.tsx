"use client";

import { AlertCircle, Check, Download, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { readImportCsv, type ImportError, type ImportParseResult } from "@/lib/product-import";
import { t, type DictKey, type Locale } from "@/lib/i18n";

const ERROR_KEYS: Record<ImportError, DictKey> = {
  name: "errImportName",
  price: "errImportPrice",
  category: "errImportCategory",
  segment: "errImportSegment",
  number: "errImportNumber",
};

type ImportResult = { created: number; updated: number; failed: { line: number; errors: string[] }[] };

export function ProductImport({
  storeSlug,
  locale,
  categories,
}: {
  storeSlug: string;
  locale: Locale;
  categories: { name: string; nameEn: string; slug: string }[];
}) {
  const [fileName, setFileName] = useState("");
  const [csv, setCsv] = useState("");
  const [parsed, setParsed] = useState<ImportParseResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");

  const categoryKeys = categories.flatMap((category) => [category.name, category.nameEn, category.slug]);
  const valid = parsed?.rows.filter((row) => row.errors.length === 0) ?? [];
  const invalid = parsed?.rows.filter((row) => row.errors.length > 0) ?? [];
  const endpoint = `/api/admin/${storeSlug}/products/import`;

  async function onFile(file: File | undefined) {
    setResult(null);
    setError("");
    if (!file) return;
    setFileName(file.name);
    const text = await file.text();
    setCsv(text);
    setParsed(readImportCsv(text, categoryKeys));
  }

  async function run() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(t(locale, "errGeneric"));
      } else {
        setResult(data as ImportResult);
        setParsed(null);
      }
    } catch {
      setError(t(locale, "errConnection"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-ink">{t(locale, "importProducts")}</h1>
        <div className="flex flex-wrap gap-2">
          <a
            href={`${endpoint}?template=1`}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink ring-1 ring-sand-200 hover:bg-sand-100"
          >
            <Download className="h-4 w-4" />
            {t(locale, "downloadTemplate")}
          </a>
          <a
            href={`${endpoint}?export=1`}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink ring-1 ring-sand-200 hover:bg-sand-100"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {t(locale, "exportProducts")}
          </a>
        </div>
      </div>

      <section className="rounded-3xl bg-white p-5 ring-1 ring-sand-200">
        <p className="text-sm leading-relaxed text-ink-soft">{t(locale, "importInstructions")}</p>
        <ul className="mt-3 space-y-1 text-xs leading-relaxed text-ink-soft">
          <li>• {t(locale, "importHintCategory")}</li>
          <li>• {t(locale, "importHintMatch")}</li>
          <li>• {t(locale, "importHintLists")}</li>
          <li>• {t(locale, "importHintImages")}</li>
        </ul>

        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sand-300 bg-sand-50/60 px-4 py-8 text-center transition hover:border-brand-400">
          <Upload className="h-6 w-6 text-brand-600" />
          <span className="text-sm font-semibold text-ink">
            {fileName || t(locale, "chooseFile")}
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(event) => onFile(event.target.files?.[0])}
          />
        </label>
      </section>

      {error && (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {error}
        </p>
      )}

      {result && (
        <section className="rounded-3xl bg-brand-50 p-5 ring-1 ring-brand-200">
          <p className="font-display text-base font-bold text-brand-900">
            {t(locale, "importResult", { c: result.created, u: result.updated })}
          </p>
          {result.failed.length > 0 && (
            <p className="mt-1 text-sm text-brand-800">
              {t(locale, "importFailedRows", { n: result.failed.length })}
            </p>
          )}
          <Link
            href={`/admin/${storeSlug}/products`}
            className="mt-4 inline-flex rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
          >
            {t(locale, "adminProducts")}
          </Link>
        </section>
      )}

      {parsed && !parsed.hasNameColumn && (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {t(locale, "errImportHeader")}
        </p>
      )}

      {parsed && parsed.hasNameColumn && (
        <section className="overflow-hidden rounded-3xl bg-white ring-1 ring-sand-200">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="flex flex-wrap gap-3 text-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold text-brand-700">
                <Check className="h-4 w-4" />
                {t(locale, "validRows", { n: valid.length })}
              </span>
              {invalid.length > 0 && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-rose-600">
                  <AlertCircle className="h-4 w-4" />
                  {t(locale, "invalidRows", { n: invalid.length })}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={run}
              disabled={busy || valid.length === 0}
              className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {t(locale, "importNow", { n: valid.length })}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand-50 text-xs text-ink-soft">
                <tr>
                  <th className="px-4 py-2.5 text-start">#</th>
                  <th className="px-4 py-2.5 text-start">{t(locale, "productName")}</th>
                  <th className="px-4 py-2.5 text-start">{t(locale, "category")}</th>
                  <th className="px-4 py-2.5 text-start">{t(locale, "retailPrice")}</th>
                  <th className="px-4 py-2.5 text-start">{t(locale, "stock")}</th>
                  <th className="px-4 py-2.5 text-start">{t(locale, "status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {parsed.rows.slice(0, 25).map((row) => (
                  <tr key={row.line}>
                    <td className="px-4 py-2.5 text-ink-soft">{row.line}</td>
                    <td className="px-4 py-2.5 font-medium text-ink">{row.data.name || "—"}</td>
                    <td className="px-4 py-2.5 text-ink-soft">{row.data.category || "—"}</td>
                    <td className="px-4 py-2.5 text-ink-soft">{row.data.price || "—"}</td>
                    <td className="px-4 py-2.5 text-ink-soft">{row.data.stock || "0"}</td>
                    <td className="px-4 py-2.5">
                      {row.errors.length === 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                          <Check className="h-3.5 w-3.5" />
                          {t(locale, "ready")}
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-rose-600">
                          {row.errors.map((code) => t(locale, ERROR_KEYS[code])).join("، ")}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {parsed.rows.length > 25 && (
            <p className="px-5 py-3 text-xs text-ink-soft">
              {t(locale, "previewLimited", { n: parsed.rows.length })}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
