import type { Locale } from "./i18n";

/** Canonical path of a storefront: /s/{storeKey}/{locale}{path} */
export function storePath(storeKey: string, locale: Locale, path = ""): string {
  return `/s/${storeKey}/${locale}${path}`;
}

/** Public base used in links. On a tenant host the middleware strips /s/{host}. */
export function publicBase(storeKey: string, locale: Locale, tenantHost: boolean): string {
  return tenantHost ? `/${locale}` : storePath(storeKey, locale);
}

export const DEFAULT_STORE_SLUG = process.env.NEXT_PUBLIC_DEFAULT_STORE_SLUG || "jumla";
