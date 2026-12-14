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

/** The Telegram user of the current Mini App session, if the page is open inside Telegram. */
export function telegramUser(): TgUser | null {
  if (typeof window === "undefined") return null;
  const user = window.Telegram?.WebApp?.initDataUnsafe?.user;
  return user && typeof user.id === "number" ? user : null;
}
