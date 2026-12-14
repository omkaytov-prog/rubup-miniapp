import { NextResponse, type NextRequest } from "next/server";
import { gateEnabled, readSession, SESSION_COOKIE } from "@/lib/tg-auth";

/** Pages are served only to allowed Telegram users; everyone else gets the gate screen. */
export function proxy(request: NextRequest) {
  if (!gateEnabled() || readSession(request.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }
  const response = NextResponse.rewrite(new URL("/tg-gate", request.url));
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  // Everything except build files, static site assets, the TON Connect manifest and the gate itself.
  matcher: ["/((?!_next/|sites/|tg-gate|api/tg-auth|tonconnect-manifest|favicon).*)"],
};
