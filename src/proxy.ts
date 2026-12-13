import { NextResponse, type NextRequest } from "next/server";
import { hostKey, isPlatformHost, localeFromAcceptLanguage } from "@/lib/hosts";
import { isLocale } from "@/lib/i18n";

const LOCALE_COOKIE = "jumla_locale";
const PASS_THROUGH = ["/admin", "/platform", "/api/admin", "/api/platform", "/api/health", "/api/locale"];

function preferredLocale(request: NextRequest): string {
  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  return isLocale(cookie) ? cookie : localeFromAcceptLanguage(request.headers.get("accept-language"));
}

/**
 * Tenant resolution.
 *  - Platform host: stores live at /s/{slug}/{locale}/...
 *  - Tenant host (custom domain): clean URLs — /{locale}/... is rewritten to
 *    /s/{host}/{locale}/..., and canonical /s/{host}/... links are redirected
 *    to the clean form.
 */
export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (PASS_THROUGH.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return NextResponse.next();
  }

  const host = request.headers.get("host") ?? "";
  const locale = preferredLocale(request);

  if (!isPlatformHost(host)) {
    const key = hostKey(host);
    const prefix = `/s/${key}`;

    if (path === prefix || path.startsWith(`${prefix}/`)) {
      const rest = path.slice(prefix.length) || "/";
      const target = /^\/(ar|en)(\/|$)/.test(rest) ? rest : `/${locale}${rest === "/" ? "" : rest}`;
      return NextResponse.redirect(new URL(target, request.url));
    }
    if (path.startsWith("/api/")) {
      if (path.startsWith(`/api/s/${key}`)) return NextResponse.next();
      return NextResponse.rewrite(new URL(`/api/s/${key}${path}`, request.url));
    }
    if (/^\/(ar|en)(\/|$)/.test(path)) {
      return NextResponse.rewrite(new URL(`/s/${key}${path}`, request.url));
    }
    return NextResponse.rewrite(new URL(`/s/${key}/${locale}${path === "/" ? "" : path}`, request.url));
  }

  const match = path.match(/^\/s\/([^/]+)(\/[^/]*)?$/);
  if (match) {
    const rest = match[2] ?? "";
    if (!/^\/(ar|en)(\/|$)/.test(rest)) {
      return NextResponse.redirect(new URL(`/s/${match[1]}/${locale}${rest}`, request.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/|images/|uploads/|favicon.ico|robots.txt|sitemap.xml).*)"],
};
