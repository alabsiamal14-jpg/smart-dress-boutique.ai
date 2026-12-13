import type { NextRequest } from "next/server";
import { ADMIN_LOCALE_COOKIE, LOCALE_COOKIE } from "@/lib/auth";
import { isLocale } from "@/lib/i18n";
import { redirectTo } from "@/lib/redirect";

export const dynamic = "force-dynamic";

/** Sets the language cookie and returns to the page the user came from. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const to = params.get("to");
  const target = params.get("redirect") ?? "/";
  const safeTarget = target.startsWith("/") && !target.startsWith("//") ? target : "/";

  const response = redirectTo(request, safeTarget, 303);
  if (isLocale(to)) {
    const name = params.get("admin") === "1" ? ADMIN_LOCALE_COOKIE : LOCALE_COOKIE;
    response.cookies.set(name, to, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
  return response;
}
