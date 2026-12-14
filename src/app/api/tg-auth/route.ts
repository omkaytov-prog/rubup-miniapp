import { NextResponse } from "next/server";
import { makeSession, SESSION_COOKIE, SESSION_MAX_AGE, verifyInitData } from "@/lib/tg-auth";

/** Exchanges valid Telegram Mini App initData for a session cookie. No Telegram ID allowlist. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { initData?: unknown } | null;
  const user = verifyInitData(typeof body?.initData === "string" ? body.initData : "");
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const response = NextResponse.json({ ok: true, user });
  response.cookies.set(SESSION_COOKIE, makeSession(String(user.id)), {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return response;
}
