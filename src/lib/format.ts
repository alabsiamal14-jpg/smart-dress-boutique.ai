import type { Locale } from "./i18n";

const CURRENCIES: Record<string, { ar: string; en: string }> = {
  SAR: { ar: "ر.س", en: "SAR" },
  AED: { ar: "د.إ", en: "AED" },
  KWD: { ar: "د.ك", en: "KWD" },
  QAR: { ar: "ر.ق", en: "QAR" },
  BHD: { ar: "د.ب", en: "BHD" },
  OMR: { ar: "ر.ع", en: "OMR" },
  EGP: { ar: "ج.م", en: "EGP" },
  JOD: { ar: "د.أ", en: "JOD" },
  USD: { ar: "$", en: "$" },
  EUR: { ar: "€", en: "€" },
  YER: { ar: "ر.ي", en: "YER" },
  YER_OLD: { ar: "ر.ي (قديم)", en: "YER (old)" },
};

export const CURRENCY_CODES = Object.keys(CURRENCIES);

export function currencySymbol(currency: string, locale: Locale): string {
  return CURRENCIES[currency]?.[locale] ?? currency;
}

export function formatPrice(value: number, currency = "SAR", locale: Locale = "ar"): string {
  const rounded = Math.round(value * 100) / 100;
  const fractionDigits = Number.isInteger(rounded) ? 0 : 2;
  const number = rounded.toLocaleString("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: 2,
  });
  const symbol = currencySymbol(currency, locale);
  return locale === "ar" ? `${number} ${symbol}` : `${symbol} ${number}`;
}

export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

/** Pluralised "piece" label. */
export function piecesLabel(count: number, locale: Locale = "ar"): string {
  if (locale === "en") return count === 1 ? "1 piece" : `${count} pieces`;
  if (count === 1) return "قطعة واحدة";
  if (count === 2) return "قطعتان";
  if (count >= 3 && count <= 10) return `${count} قطع`;
  return `${count} قطعة`;
}

export function formatDate(value: Date | string, locale: Locale = "ar"): string {
  const date = new Date(value);
  if (locale === "en") {
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(date);
  }
  return new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function discountPercent(price: number, compareAt?: number | null): number {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round((1 - price / compareAt) * 100);
}

/** Builds a wa.me deep link from a merchant number (handles Saudi 05xxxxxxxx). */
export function whatsappUrl(number: string | null | undefined, text: string): string | null {
  let digits = (number ?? "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 10 && digits.startsWith("05")) digits = `966${digits.slice(1)}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Accepts a full URL or a plain handle and returns a usable profile URL. */
export function socialUrl(network: string, value: string | null | undefined): string | null {
  const raw = (value ?? "").trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;

  const handle = raw.replace(/^@/, "").replace(/^https?:\/\//i, "");
  const patterns: Record<string, string> = {
    instagram: "https://instagram.com/",
    facebook: "https://facebook.com/",
    tiktok: "https://tiktok.com/@",
    snapchat: "https://snapchat.com/add/",
    xTwitter: "https://x.com/",
  };
  const base = patterns[network] ?? "https://";
  return `${base}${handle.replace(/^\/+/, "")}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export const SAUDI_CITIES = [
  "الرياض",
  "جدة",
  "مكة المكرمة",
  "المدينة المنورة",
  "الدمام",
  "الخبر",
  "الظهران",
  "الطائف",
  "تبوك",
  "بريدة",
  "عنيزة",
  "أبها",
  "خميس مشيط",
  "حائل",
  "جازان",
  "نجران",
  "الباحة",
  "الجبيل",
  "ينبع",
  "الأحساء",
];
