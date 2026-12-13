import type { ProductOption, ProductSpec } from "./pricing";

export function str(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function num(form: FormData, name: string, fallback = 0): number {
  const parsed = Number(str(form, name));
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** Numeric field that may be left empty (returns null). */
export function optionalNum(form: FormData, name: string): number | null {
  const raw = str(form, name);
  if (raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function bool(form: FormData, name: string): boolean {
  const value = form.get(name);
  return value === "on" || value === "1" || value === "true";
}

export function lines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** "label: value" per line */
export function parseSpecs(text: string): ProductSpec[] {
  const specs: ProductSpec[] = [];
  for (const line of lines(text)) {
    const match = line.match(/^([^:：=]+)[:：=]\s*(.+)$/);
    if (match) specs.push({ label: match[1].trim(), value: match[2].trim() });
  }
  return specs.slice(0, 30);
}

export function formatSpecs(specs: ProductSpec[]): string {
  return specs.map((spec) => `${spec.label}: ${spec.value}`).join("\n");
}

/** "name: value1, value2" per line */
export function parseOptions(text: string): ProductOption[] {
  const options: ProductOption[] = [];
  for (const line of lines(text)) {
    const match = line.match(/^([^:：=]+)[:：=]\s*(.+)$/);
    if (!match) continue;
    const values = match[2]
      .split(/[,،]/)
      .map((value) => value.trim())
      .filter(Boolean);
    if (values.length > 0) options.push({ name: match[1].trim(), values: values.slice(0, 20) });
  }
  return options.slice(0, 5);
}

export function formatOptions(options: ProductOption[]): string {
  return options.map((option) => `${option.name}: ${option.values.join(", ")}`).join("\n");
}
