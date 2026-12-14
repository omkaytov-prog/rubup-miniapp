"use client";

import type { TelegramUser } from "./TelegramWebApp";

/**
 * Tiny client-side session for the Mini App: who is signed in with Telegram and which
 * TON wallet is connected. State lives in localStorage and changes are broadcast so the
 * shell (e.g. the top bar) can react. No money or server session is involved here.
 */
export type TgUser = TelegramUser;
export type AuthState = { tg: TgUser | null; ton: string | null };

const TG_KEY = "rb:auth:tg";
const TON_KEY = "rb:auth:ton";
const EVENT = "rb:auth";

export function readAuth(): AuthState {
  if (typeof window === "undefined") return { tg: null, ton: null };
  let tg: TgUser | null = null;
  try {
    const raw = localStorage.getItem(TG_KEY);
    tg = raw ? (JSON.parse(raw) as TgUser) : null;
  } catch {
    tg = null;
  }
  return { tg, ton: localStorage.getItem(TON_KEY) };
}

function emit() {
  window.dispatchEvent(new Event(EVENT));
}

export function setTgUser(user: TgUser) {
  localStorage.setItem(TG_KEY, JSON.stringify(user));
  emit();
}

export function setTon(address: string | null) {
  if (address) localStorage.setItem(TON_KEY, address);
  else localStorage.removeItem(TON_KEY);
  emit();
}

export function clearAuth() {
  localStorage.removeItem(TG_KEY);
  localStorage.removeItem(TON_KEY);
  emit();
}

export function onAuthChange(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export type SignInResult =
  | { kind: "ok"; user: TgUser }
  | { kind: "no-telegram" }
  | { kind: "denied"; id?: string }
  | { kind: "error" };

/**
 * Real Telegram sign-in: sends Telegram's signed launch data (initData) to the server, which
 * checks the signature with the bot token and the access list, sets the session cookie and
 * returns the verified user. The identity is never taken from the client. On success the
 * verified user is stored so the whole site shows it.
 */
export async function signInWithTelegram(): Promise<SignInResult> {
  const initData = window.Telegram?.WebApp?.initData;
  if (!initData) return { kind: "no-telegram" };
  try {
    const res = await fetch("/api/tg-auth", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ initData }),
    });
    const body = (await res.json().catch(() => null)) as { user?: TgUser; id?: string | number } | null;
    if (res.ok && body?.user && typeof body.user.id === "number") {
      setTgUser(body.user);
      return { kind: "ok", user: body.user };
    }
    if (res.status === 403) return { kind: "denied", id: body?.id != null ? String(body.id) : undefined };
    return { kind: "error" };
  } catch {
    return { kind: "error" };
  }
}

/** The Telegram user of the current Mini App session, if the page is open inside Telegram. */
export function telegramUser(): TgUser | null {
  if (typeof window === "undefined") return null;
  const user = window.Telegram?.WebApp?.initDataUnsafe?.user;
  return user && typeof user.id === "number" ? user : null;
}
