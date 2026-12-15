"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Cookie } from "./icons";

/** Mobile bottom navigation (Игры / Кейсы) with the sliding glider */
export function Tabbar() {
  const path = usePathname() || "/";
  const active = path.startsWith("/cases") ? 1 : 0;
  return (
    <nav className="tabbar tabbar--text" aria-label="Нижнее меню" data-active={active}>
      <span className="tabbar__glider" aria-hidden />
      <Link className={`tabbar__link${active === 0 ? " is-active" : ""}`} href="/">
        <span className="tabbar__label">Игры</span>
      </Link>
      <Link className={`tabbar__link${active === 1 ? " is-active" : ""}`} href="/cases" aria-label="Кейсы">
        <span className="tabbar__label">Кейсы</span>
      </Link>
    </nav>
  );
}

/** Falling-snow layer the source adds on every route except the home page */
export function Snow() {
  const path = usePathname() || "/";
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let t: number | undefined;
    const onScroll = () => {
      ref.current?.classList.add("is-scroll");
      window.clearTimeout(t);
      t = window.setTimeout(() => ref.current?.classList.remove("is-scroll"), 220);
    };
    addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => removeEventListener("scroll", onScroll, { capture: true });
  }, []);
  if (path === "/" || path.startsWith("/rub")) return null;
  return <div className="snow" aria-hidden ref={ref} />;
}

const COOKIE_KEY = "rb-cookie-ok";
const COOKIE_EVT = "rb-cookie";
const subscribeCookie = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(COOKIE_EVT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(COOKIE_EVT, cb);
  };
};
const readCookie = () => {
  try {
    return localStorage.getItem(COOKIE_KEY) !== "1";
  } catch {
    return true;
  }
};

export function CookieBar() {
  const show = useSyncExternalStore(subscribeCookie, readCookie, () => false);
  if (!show) return null;
  return (
    <section className="rbck" aria-label="Файлы cookie">
      <Cookie />
      <div className="rbck__b">
        <b className="rbck__h">Мы используем cookie</b>
        <p className="rbck__t">
          <span className="rbck__s">Cookie нужны</span>
          <span className="rbck__l">Они нужны</span> для входа и настроек.{" "}
          <a href="/rub/privacy.html#p5" target="_blank" rel="noopener">Подробнее</a>
        </p>
      </div>
      <button
        type="button"
        className="rbck__ok"
        onClick={() => {
          try {
            localStorage.setItem(COOKIE_KEY, "1");
          } catch {}
          window.dispatchEvent(new Event(COOKIE_EVT));
        }}
      >
        Принять
      </button>
    </section>
  );
}
