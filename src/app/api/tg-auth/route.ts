import { NextResponse } from "next/server";
import { allowedIds, makeSession, SESSION_COOKIE, SESSION_MAX_AGE, verifyInitData } from "@/lib/tg-auth";

/** Exchanges Telegram Mini App initData for a session cookie, for allowed users only. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { initData?: unknown } | null;
  const user = verifyInitData(typeof body?.initData === "string" ? body.initData : "");
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const id = String(user.id);
  // The id is shown back only to its own (signature-verified) owner, so it can be added to the list.
  if (!allowedIds().has(id)) return NextResponse.json({ ok: false, id }, { status: 403 });

  // Return the signature-verified user so the client shows a real identity, not client-supplied data.
  const response = NextResponse.json({ ok: true, user });
  response.cookies.set(SESSION_COOKIE, makeSession(id), {
    httpOnly: true,
    secure: true,
    // Telegram Web opens Mini Apps in an iframe, where only SameSite=None cookies are sent.
    sameSite: "none",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return response;
}
