"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LOGO } from "./asset";
import { onAuthChange, readAuth } from "./auth";
import { openDeposit } from "./DepositSheet";
import { ChevronLeft } from "./icons";
import { useOnline } from "./useOnline";

function backHref(path: string): string | null {
  if (path === "/" || path === "/cases" || path === "/bonuses") return null;
  if (path.startsWith("/cases/")) return "/cases";
  if (path === "/vip") return "/bonuses";
  if (["/fair", "/wallet", "/inventory"].includes(path)) return "/profile";
  return "/";
}

function useAuthUser(): { name: string; photo?: string } | null {
  const [user, setUser] = useState<{ name: string; photo?: string } | null>(null);
  useEffect(() => {
    const sync = () => {
      const { tg } = readAuth();
      setUser(tg ? { name: tg.first_name || tg.username || "Профиль", photo: tg.photo_url } : null);
    };
    sync();
    return onAuthChange(sync);
  }, []);
  return user;
}

export function Topbar() {
  const path = usePathname() || "/";
  const online = useOnline();
  const user = useAuthUser();
  const back = backHref(path);

  return (
    <header className="topbar">
      <div className="topbar__l">
        <div className="topbar__brand">
          {back && (
            <Link className="topbar__back" href={back} aria-label="Назад">
              <ChevronLeft size={22} />
            </Link>
          )}
          <Link className="topbar__logo" href="/" aria-label="RubUP — на главную">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO} alt="RubUP" width={87} height={32} />
          </Link>
        </div>
        <div className="site-stats">
          <span className="site-stat is-on" aria-label={`Сейчас онлайн: ${online}`}>
            <span className="site-stat__ico"><i className="site-stat__dot" /></span>
            <span className="site-stat__txt">
              <b className="site-stat__n">{online}</b>
              <span className="site-stat__l">онлайн</span>
            </span>
          </span>
        </div>
      </div>
      <div className="topbar__actions">
        {user && (
          <button type="button" className="topbar__bal" onClick={openDeposit} aria-label="Баланс скрыт, пополнить">
            <span className="topbar__balv num topbar__balv--blurred">0&nbsp;₽</span>
            <span className="topbar__balp" aria-hidden>+</span>
          </button>
        )}
        {user ? (
          <Link className="topbar__user" href="/profile" aria-label="Профиль">
            {user.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.photo} alt="" width={28} height={28} />
            ) : (
              <span className="topbar__uava" aria-hidden />
            )}
            <span className="topbar__uname">{user.name}</span>
          </Link>
        ) : (
          <Link className="btn btn--primary topbar__login" href="/login">Войти</Link>
        )}
      </div>
    </header>
  );
}
