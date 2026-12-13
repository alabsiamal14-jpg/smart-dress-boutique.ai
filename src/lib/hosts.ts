import { DEFAULT_LOCALE, type Locale } from "./i18n";

/**
 * Host classification shared by the middleware (edge) and server components.
 *
 * PLATFORM_HOSTS is a comma-separated allowlist of hosts that serve the
 * platform itself (landing page, path-based /s/{slug} stores, admin).
 * A host that is NOT listed is treated as a tenant host: the middleware
 * rewrites its requests to /s/{host}/{locale}/... so a merchant can use a
 * custom domain with clean URLs. When PLATFORM_HOSTS is empty every host is
 * a platform host (single-domain, path-based mode).
 */
export function isPlatformHost(host: string | null | undefined): boolean {
  const hostname = (host ?? "").toLowerCase().split(":")[0];
  const configured = (process.env.PLATFORM_HOSTS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  if (!hostname) return true;
  if (configured.length === 0) return true;
  return configured.some(
    (entry) =>
      entry === "*" ||
      entry === hostname ||
      (entry.startsWith("*.") && hostname.endsWith(entry.slice(1))),
  );
}

export function hostKey(host: string | null | undefined): string {
  return (host ?? "").toLowerCase().split(":")[0];
}

export function localeFromAcceptLanguage(header: string | null | undefined): Locale {
  if (!header) return DEFAULT_LOCALE;
  const first = header.split(",")[0]?.trim().toLowerCase() ?? "";
  return first.startsWith("en") ? "en" : DEFAULT_LOCALE;
}
