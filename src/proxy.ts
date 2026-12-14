import { NextResponse, type NextRequest } from "next/server";

/** The site is public; Telegram identity is verified only when a user explicitly signs in. */
export function proxy(_request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/|sites/|tonconnect-manifest|favicon).*)"],
};
