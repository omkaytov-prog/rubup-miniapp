import { NextResponse, type NextRequest } from "next/server";

/**
 * Keep the existing RubUP promo page as the only reachable app screen.
 * Every app-page request (including direct links and client-side navigation)
 * is served from /promo. API endpoints and static assets are excluded below.
 */
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/promo") {
    return NextResponse.next();
  }

  const response = NextResponse.rewrite(new URL("/promo", request.url));
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  // Keep APIs, Next assets, public site assets and the Telegram gate infrastructure untouched.
  matcher: ["/((?!_next/|sites/|api/|tonconnect-manifest|favicon|tg-gate).*)"],
};
