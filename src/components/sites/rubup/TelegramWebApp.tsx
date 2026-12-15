"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { clearAuth, readAuth, signInWithTelegram } from "./auth";

/** A Telegram account, as telegram-web-app.js exposes it in initDataUnsafe. */
export type TelegramUser = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
};

/** The part of the Telegram Mini App SDK (telegram-web-app.js) this app uses. */
type TelegramBackButton = {
  show: () => void;
  hide: () => void;
  onClick: (cb: () => void) => void;
  offClick: (cb: () => void) => void;
};

type TelegramWebAppSdk = {
  initData: string;
  initDataUnsafe?: { user?: TelegramUser; [key: string]: unknown };
  version: string;
  ready: () => void;
  expand: () => void;
  isVersionAtLeast: (version: string) => boolean;
  setHeaderColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  disableVerticalSwipes?: () => void;
  BackButton: TelegramBackButton;
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebAppSdk };
  }
}

const APP_BG = "#191d2e";

/** The SDK object, only when the page is actually opened inside Telegram. */
const getWebApp = (): TelegramWebAppSdk | undefined => {
  const app = window.Telegram?.WebApp;
  return app && app.initData ? app : undefined;
};

/**
 * Glue between the site and Telegram when it runs as a Mini App:
 * full height, app colors in the Telegram header, no swipe-to-close while scrolling,
 * and Telegram's own Back button on every page except the home page.
 * In a normal browser it does nothing.
 */
export function TelegramWebApp() {
  const pathname = usePathname();
  const router = useRouter();
  const promoAccepted = useRef(false);

  useEffect(() => {
    const app = getWebApp();
    if (!app) return;
    document.documentElement.classList.add("rb-tg");
    app.ready();
    app.expand();
    if (app.isVersionAtLeast("6.1")) {
      app.setHeaderColor(APP_BG);
      app.setBackgroundColor(APP_BG);
    }
    if (app.isVersionAtLeast("7.7")) app.disableVerticalSwipes?.();

    // Sign the person in on every page, not only on /login: whoever opens the app in Telegram is
    // signed in as themselves after the server verifies their signed launch data. A stored user
    // from a different Telegram account is replaced (or dropped if that account has no access).
    const stored = readAuth().tg;
    const current = app.initDataUnsafe?.user?.id;
    if (!stored || (current !== undefined && stored.id !== current)) {
      void signInWithTelegram().then((r) => {
        if (r.kind !== "ok" && stored) clearAuth();
      });
    }
  }, []);

  useEffect(() => {
    const app = getWebApp();
    if (!app) return;
    const acceptedFromCta =
      new URLSearchParams(window.location.search).get("rbPromoAccepted") === "1";
    if (acceptedFromCta) {
      promoAccepted.current = true;
      return;
    }
    if (!promoAccepted.current && pathname !== "/promo") {
      router.replace("/promo");
    }
  }, [pathname, router]);

  useEffect(() => {
    const app = getWebApp();
    if (!app || !app.isVersionAtLeast("6.1")) return;
    const back = app.BackButton;
    const goBack = () => router.back();
    if (pathname === "/") {
      back.hide();
      return;
    }
    back.show();
    back.onClick(goBack);
    return () => back.offClick(goBack);
  }, [pathname, router]);

  return null;
}
