import { NextResponse, type NextRequest } from "next/server";

/**
 * Builds a reverse-proxy-safe redirect response so Route Handlers behind nginx /
 * Cloud Run never leak internal bind addresses like http://0.0.0.0:3000.
 */
export function redirectTo(request: NextRequest, target: string, status = 303): NextResponse {
  const safePath = target.startsWith("/") && !target.startsWith("//") ? target : "/";
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const hostHeader = request.headers.get("host")?.split(",")[0]?.trim();
  const host =
    forwardedHost ||
    (hostHeader && !hostHeader.startsWith("0.0.0.0") ? hostHeader : "");

  if (host) {
    const protoHeader = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const proto = protoHeader === "https" || protoHeader === "http" ? protoHeader : "http";
    return NextResponse.redirect(`${proto}://${host}${safePath}`, status);
  }

  const parsed = new URL(request.url);
  if (parsed.hostname === "0.0.0.0") {
    return new NextResponse(null, { status, headers: { Location: safePath } });
  }
  return NextResponse.redirect(new URL(safePath, request.url), status);
}
