"use client";

import type { TelegramUser } from "./TelegramWebApp";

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
  | { kind: "error" };

/** Sends Telegram's signed launch data to the server; client-supplied identity is never trusted. */
export async function signInWithTelegram(): Promise<SignInResult> {
  const initData = window.Telegram?.WebApp?.initData;
  if (!initData) return { kind: "no-telegram" };
  try {
    const res = await fetch("/api/tg-auth", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ initData }),
    });
    const body = (await res.json().catch(() => null)) as { user?: TgUser } | null;
    if (res.ok && body?.user && typeof body.user.id === "number") {
      setTgUser(body.user);
      return { kind: "ok", user: body.user };
    }
    return { kind: "error" };
  } catch {
    return { kind: "error" };
  }
}

export function telegramUser(): TgUser | null {
  if (typeof window === "undefined") return null;
  const user = window.Telegram?.WebApp?.initDataUnsafe?.user;
  return user && typeof user.id === "number" ? user : null;
}
