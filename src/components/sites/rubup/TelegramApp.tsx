"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

// Minimal typing for the bits of the Telegram WebApp SDK we use.
type TgWebApp = {
  ready: () => void;
  expand: () => void;
  viewportStableHeight?: number;
  viewportHeight?: number;
  colorScheme?: "light" | "dark";
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  onEvent: (event: string, cb: () => void) => void;
  offEvent: (event: string, cb: () => void) => void;
  BackButton?: {
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
  initData?: string;
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TgWebApp };
  }
}

/**
 * Drives the page inside Telegram: ready()/expand(), keeps a real viewport-height
 * CSS var in sync, paints the header/background to match the theme, and wires the
 * native Back button to our router. No-op in a normal browser.
 */
export function TelegramApp() {
  const pathname = usePathname();
  const router = useRouter();

  // One-time init (ready/expand/theme/viewport).
  useEffect(() => {
    let tries = 0;
    let tg: TgWebApp | undefined;
    const setVH = () => {
      const h = tg?.viewportStableHeight || tg?.viewportHeight || window.innerHeight;
      document.documentElement.style.setProperty("--tg-vh", `${h}px`);
    };
    const init = () => {
      tg = window.Telegram?.WebApp;
      if (!tg) {
        if (tries++ < 50) setTimeout(init, 100);
        return;
      }
      tg.ready();
      tg.expand();
      try {
        tg.setHeaderColor?.("#1e2235");
        tg.setBackgroundColor?.("#191d2e");
      } catch {
        /* older clients: ignore */
      }
      setVH();
      tg.onEvent("viewportChanged", setVH);
    };
    init();
    return () => {
      try {
        tg?.offEvent("viewportChanged", setVH);
      } catch {
        /* ignore */
      }
    };
  }, []);

  // Native Back button: shown off the home route, returns toward it.
  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    const bb = tg?.BackButton;
    if (!bb) return;
    const onBack = () => router.push("/rubup");
    if (pathname && pathname !== "/rubup") {
      bb.onClick(onBack);
      bb.show();
    } else {
      bb.hide();
    }
    return () => {
      try {
        bb.offClick(onBack);
        bb.hide();
      } catch {
        /* ignore */
      }
    };
  }, [pathname, router]);

  return null;
}
