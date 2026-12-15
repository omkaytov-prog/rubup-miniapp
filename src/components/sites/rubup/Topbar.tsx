"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { asset, LOGO } from "./asset";
import { onAuthChange, readAuth } from "./auth";
import { openDeposit } from "./DepositSheet";
import { gameById, menuOrder, playing, thumb } from "./data/games";
import { ChevronDown, ChevronLeft, ChevronRight } from "./icons";
import { useOnline } from "./useOnline";

const NAV_GAMES = asset("assets/img/nav-color0928/games-9383b1bcf95b-128.webp");
/** Where the phone back arrow leads; tab roots have none. */
function backHref(path: string): string | null {
  if (path === "/" || path === "/cases" || path === "/bonuses") return null;
  if (path.startsWith("/cases/")) return "/cases";
  if (path === "/vip") return "/bonuses";
  if (["/fair", "/wallet", "/inventory"].includes(path)) return "/profile";
  return "/";
}

const NAV_CASES = asset("assets/img/site-nav1025/cases-chest-95856c779f-128.webp");

export function NavIcon({ src, size = 24 }: { src: string; size?: number }) {
  return (
    <svg className="ico nav-ico" width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable={false}>
      <image x="0" y="0" width="24" height="24" preserveAspectRatio="xMidYMid meet" href={src} />
    </svg>
  );
}

/** The signed-in Telegram user shown in the top bar, or null; resolves after mount. */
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
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path;
  const setOpen = useCallback((v: boolean | ((o: boolean) => boolean)) => setOpenAt((cur) => ((typeof v === "function" ? v(cur === path) : v) ? path : null)), [path]);
  const closeTimer = useRef<number | undefined>(undefined);
  const navRef = useRef<HTMLElement>(null);

  const onCases = path.startsWith("/cases");
  const back = backHref(path);
  const onGames = !onCases && (path === "/" || path.startsWith("/game"));

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);

  const enter = () => {
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const leave = () => {
    closeTimer.current = window.setTimeout(() => setOpen(false), 180);
  };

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

      <nav className="topnav" aria-label="Основное меню" ref={navRef} onMouseLeave={leave}>
        <Link
          className={`topnav__link${onGames ? " is-active" : ""}`}
          href="/"
          aria-haspopup="menu"
          aria-expanded={open}
          onMouseEnter={enter}
          onClick={(e) => {
            if (path === "/") {
              e.preventDefault();
              setOpen((v) => !v);
            }
          }}
        >
          <NavIcon src={NAV_GAMES} />
          <span className="topnav__label">Игры</span>
          <span className="topnav__chev"><ChevronDown /></span>
        </Link>
        <Link className={`topnav__link${onCases ? " is-active" : ""}`} href="/cases" aria-label="Кейсы" onMouseEnter={leave}>
          <NavIcon src={NAV_CASES} />
          <span className="topnav__label">Кейсы</span>
        </Link>

        <div className={`gmenu${open ? " is-open" : ""}`} role="menu" aria-label="Игры" onMouseEnter={enter}>
          <div className="gmenu__grid">
            {menuOrder.map((id) => {
              const g = gameById(id);
              if (!g) return null;
              return (
                <Link key={id} className="gmenu__item" role="menuitem" href={g.href}>
                  <span className="gmenu__cover" style={{ ["--gc" as string]: g.color }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumb(id)} alt="" loading="lazy" draggable={false} />
                  </span>
                  <span className="gmenu__txt">
                    <span className="gmenu__name">{g.title}</span>
                    <span className="gmenu__on"><i aria-hidden />{playing(g.online)}</span>
                  </span>
                </Link>
              );
            })}
          </div>
          <div className="gmenu__foot">
            <span className="gmenu__count">11 игр</span>
            <Link className="gmenu__all" href="/">Все игры <ChevronRight size={16} /></Link>
          </div>
        </div>
      </nav>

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
