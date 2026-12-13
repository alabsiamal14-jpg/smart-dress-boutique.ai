// Isomorphic helpers for the CSV product import (used by the admin preview and
// by the server route). No database or framework imports here.
import { parseCsv } from "./csv";
import type { ProductOption, ProductSpec } from "./pricing";

export type ImportField =
  | "name"
  | "nameEn"
  | "shortDescription"
  | "shortDescriptionEn"
  | "description"
  | "descriptionEn"
  | "category"
  | "brand"
  | "segment"
  | "price"
  | "compareAtPrice"
  | "wholesalePrice"
  | "wholesaleMinQty"
  | "bulkPrice"
  | "bulkMinQty"
  | "moq"
  | "stock"
  | "sku"
  | "slug"
  | "images"
  | "options"
  | "specs"
  | "badge"
  | "isFeatured"
  | "isDeal"
  | "isActive";

export const IMPORT_FIELDS: ImportField[] = [
  "name",
  "nameEn",
  "shortDescription",
  "shortDescriptionEn",
  "description",
  "descriptionEn",
  "category",
  "brand",
  "segment",
  "price",
  "compareAtPrice",
  "wholesalePrice",
  "wholesaleMinQty",
  "bulkPrice",
  "bulkMinQty",
  "moq",
  "stock",
  "sku",
  "slug",
  "images",
  "options",
  "specs",
  "badge",
  "isFeatured",
  "isDeal",
  "isActive",
];

const ALIASES: Record<ImportField, string[]> = {
  name: ["name", "الاسم", "اسم المنتج"],
  nameEn: ["nameEn", "الاسم الإنجليزي", "الاسم الانجليزي"],
  shortDescription: ["shortDescription", "وصف مختصر"],
  shortDescriptionEn: ["shortDescriptionEn"],
  description: ["description", "الوصف", "الوصف التفصيلي"],
  descriptionEn: ["descriptionEn"],
  category: ["category", "القسم"],
  brand: ["brand", "العلامة التجارية", "الماركة"],
  segment: ["segment", "الفئة", "الفئة السعرية"],
  price: ["price", "السعر", "سعر التجزئة"],
  compareAtPrice: ["compareAtPrice", "السعر قبل الخصم"],
  wholesalePrice: ["wholesalePrice", "سعر الجملة"],
  wholesaleMinQty: ["wholesaleMinQty", "حد الجملة"],
  bulkPrice: ["bulkPrice", "سعر الكميات"],
  bulkMinQty: ["bulkMinQty", "حد الكميات"],
  moq: ["moq", "الحد الأدنى"],
  stock: ["stock", "المخزون"],
  sku: ["sku", "رمز المنتج"],
  slug: ["slug", "الرابط"],
  images: ["images", "الصور"],
  options: ["options", "الخيارات"],
  specs: ["specs", "المواصفات"],
  badge: ["badge", "شارة"],
  isFeatured: ["isFeatured", "مميز"],
  isDeal: ["isDeal", "عرض"],
  isActive: ["isActive", "منشط"],
};

const NUMERIC_FIELDS: ImportField[] = [
  "price",
  "compareAtPrice",
  "wholesalePrice",
  "wholesaleMinQty",
  "bulkPrice",
  "bulkMinQty",
  "moq",
  "stock",
];

export type ImportError = "name" | "price" | "category" | "segment" | "number";

export type ImportRow = {
  /** 1-based line number in the file (header is line 1). */
  line: number;
  data: Partial<Record<ImportField, string>>;
  errors: ImportError[];
};

export type ImportParseResult = {
  rows: ImportRow[];
  hasNameColumn: boolean;
  /** Fields that exist as columns in the file. */
  fields: ImportField[];
};

export function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

/** Accepts Western and Arabic-Indic digits and ignores separators / currency text. */
export function toNumber(value: string | undefined): number | null {
  if (!value) return null;
  const ascii = value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[,\u066C\s]/g, "")
    .replace(/[^\d.-]/g, "");
  if (ascii === "" || ascii === "-" || ascii === ".") return null;
  const parsed = Number(ascii);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseSegment(value: string | undefined): "economy" | "mid" | "premium" | null {
  const key = normalizeHeader(value ?? "");
  if (["economy", "اقتصادي", "اقتصادية"].includes(key)) return "economy";
  if (["mid", "متوسط", "متوسطة"].includes(key)) return "mid";
  if (["premium", "فاخر", "فاخرة"].includes(key)) return "premium";
  return null;
}

export function parseBool(value: string | undefined): boolean {
  return ["1", "true", "yes", "y", "نعم", "صح"].includes((value ?? "").trim().toLowerCase());
}

export function parseImages(value: string | undefined): string[] {
  return (value ?? "")
    .split(/[;|\s]+/)
    .map((entry) => entry.trim())
    .filter((entry) => entry.startsWith("http") || entry.startsWith("/"));
}

/** "المقاس:S|M|L;اللون:أسود|أبيض" */
export function parseOptionList(value: string | undefined): ProductOption[] {
  const options: ProductOption[] = [];
  for (const part of (value ?? "").split(/[;،\n]/)) {
    const match = part.match(/^([^:：=]+)[:：=]\s*(.+)$/);
    if (!match) continue;
    const values = match[2]
      .split(/[|,]/)
      .map((entry) => entry.trim())
      .filter(Boolean);
    if (values.length > 0) options.push({ name: match[1].trim(), values: values.slice(0, 20) });
  }
  return options.slice(0, 5);
}

/** "الخامة:كريب|القصة:A-Line" */
export function parseSpecList(value: string | undefined): ProductSpec[] {
  const specs: ProductSpec[] = [];
  for (const part of (value ?? "").split(/[|;\n]/)) {
    const match = part.match(/^([^:：=]+)[:：=]\s*(.+)$/);
    if (match) specs.push({ label: match[1].trim(), value: match[2].trim() });
  }
  return specs.slice(0, 30);
}

export function formatOptionList(options: ProductOption[]): string {
  return options.map((option) => `${option.name}:${option.values.join("|")}`).join(";");
}

export function formatSpecList(specs: ProductSpec[]): string {
  return specs.map((spec) => `${spec.label}:${spec.value}`).join("|");
}

/**
 * Reads a product CSV. `categoryKeys` are the names / slugs of the store's
 * categories; a row whose category is unknown is flagged.
 */
export function readImportCsv(text: string, categoryKeys: string[]): ImportParseResult {
  const [header = [], ...body] = parseCsv(text);

  const columns = new Map<number, ImportField>();
  for (const [index, cell] of header.entries()) {
    const key = normalizeHeader(cell);
    const field = IMPORT_FIELDS.find((candidate) =>
      ALIASES[candidate].some((alias) => normalizeHeader(alias) === key),
    );
    if (field) columns.set(index, field);
  }

  const knownCategories = new Set(categoryKeys.map(normalizeHeader));
  const rows: ImportRow[] = body.map((cells, index) => {
    const data: Partial<Record<ImportField, string>> = {};
    for (const [column, field] of columns) data[field] = (cells[column] ?? "").trim();

    const errors: ImportError[] = [];
    if (!data.name) errors.push("name");
    if (!(toNumber(data.price) !== null && (toNumber(data.price) as number) > 0)) errors.push("price");
    if (!data.category || !knownCategories.has(normalizeHeader(data.category))) errors.push("category");
    if (data.segment && !parseSegment(data.segment)) errors.push("segment");
    for (const field of NUMERIC_FIELDS) {
      if (data[field] && toNumber(data[field]) === null) errors.push("number");
    }

    return { line: index + 2, data, errors: [...new Set(errors)] };
  });

  const fields = [...new Set(columns.values())];
  return { rows, hasNameColumn: fields.includes("name"), fields };
}
