"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import s from "./rubup.module.css";
import { tabs } from "./data";
import { MiniLive } from "./MiniLive";
import { MiniGames } from "./MiniGames";
import { DepositModal } from "./DepositModal";
import { Promo } from "./PromoOverlay";
import { PROMO } from "./promo";
import { AccessDenied } from "./AccessDenied";

type TgUser = { first_name?: string; last_name?: string; username?: string; photo_url?: string };

export function MiniApp() {
  const [splash, setSplash] = useState(true);
  const [promoOpen, setPromoOpen] = useState(PROMO.showOnLaunch);
  const [deposit, setDeposit] = useState(false);
  const [access, setAccess] = useState<"checking" | "ok" | "denied">("checking");
  const [user, setUser] = useState<TgUser | null>(null);
  const [slide, setSlide] = useState(0);
  const [tab, setTab] = useState(0);

  // Hero carousel auto-advance (3 slides, as on rubup.pro).
  useEffect(() => {
    const id = setInterval(() => setSlide((n) => (n + 1) % 3), 5200);
    return () => clearInterval(id);
  }, []);

  // Telegram init + splash timing.
  useEffect(() => {
    let tries = 0;
    type TgWebApp = {
      ready: () => void;
      expand: () => void;
      setHeaderColor?: (c: string) => void;
      setBackgroundColor?: (c: string) => void;
      viewportStableHeight?: number;
      onEvent?: (e: string, cb: () => void) => void;
      initDataUnsafe?: { user?: TgUser };
    };
    const init = () => {
      const tg = (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp;
      if (!tg) {
        if (tries++ < 40) setTimeout(init, 100);
        return;
      }
      tg.ready();
      tg.expand();
      try {
        tg.setHeaderColor?.("#191d2e");
        tg.setBackgroundColor?.("#191d2e");
      } catch {
        /* ignore */
      }
      const setVH = () =>
        document.documentElement.style.setProperty(
          "--tg-vh",
          `${tg.viewportStableHeight || window.innerHeight}px`,
        );
      setVH();
      tg.onEvent?.("viewportChanged", setVH);
      if (tg.initDataUnsafe?.user) setUser(tg.initDataUnsafe.user);
    };
    init();
    const t = setTimeout(() => setSplash(false), 2100);
    return () => clearTimeout(t);
  }, []);

  // Access gate — спросить сервер, владелец ли этот Telegram-пользователь.
  // Включается только когда на сервере заданы BOT_TOKEN + RUBUP_OWNER_ID;
  // иначе сервер отвечает "disabled" и пускает всех (до добавления ID ничего
  // не ломается). При ошибке сети/сервера — fail-open, чтобы владельца никогда
  // не заперло. Поставь FAIL_OPEN_ON_ERROR = false для строгой блокировки.
  useEffect(() => {
    const FAIL_OPEN_ON_ERROR = true;
    let cancelled = false;
    let tries = 0;
    const ask = (initData: string) => {
      fetch("/api/rubup/gate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ initData }),
      })
        .then((r) => r.json())
        .then((d: { status?: string }) => {
          if (!cancelled) setAccess(d.status === "denied" ? "denied" : "ok");
        })
        .catch(() => {
          if (!cancelled) setAccess(FAIL_OPEN_ON_ERROR ? "ok" : "denied");
        });
    };
    const grab = () => {
      const tg = (window as unknown as { Telegram?: { WebApp?: { initData?: string } } })
        .Telegram?.WebApp;
      if (!tg && tries++ < 20) {
        setTimeout(grab, 100);
        return;
      }
      ask(tg?.initData ?? "");
    };
    grab();
    return () => {
      cancelled = true;
    };
  }, []);

  const initial = (user?.first_name || user?.username || "").trim().charAt(0).toUpperCase();

  return (
    <div className={s.root}>
      <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" />

      {splash && (
        <div className={s.splash}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.splashLogo} src="/sites/rubup/logo.webp" alt="RubUP" />
          <div className={s.splashBar} />
        </div>
      )}

      {access === "denied" && <AccessDenied />}

      {access === "ok" && (
        <>
      {/* Игровой UI RubUP оставлен в коде, но НЕ рендерится: Promo — единственный
          экран мини-аппа, попасть в игры через интерфейс нельзя. */}
      {false && (
      <>
      <div className={s.app}>
        {/* Header — logged-in state: logo, online counter, balance, "Пополнить"
            button and the Telegram avatar. No "Войти": the mini app treats the
            Telegram user as already signed in. */}
        <header className={s.mhead}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.logo} src="/sites/rubup/logo.webp" alt="RubUP" />
          <span className={s.mOnline} title="Сейчас онлайн">
            <span className={s.dot} /> 2&#8239;187
          </span>
          <span className={s.mSpacer} />
          <button type="button" className={`${s.balancePill} ${s.press}`} onClick={() => setDeposit(true)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.curMark} src="/sites/rubup/icons/star.svg" alt="" aria-hidden />
            <span className={s.balNum}>0</span>
          </button>
          <button type="button" className={`${s.topupBtn} ${s.press}`} onClick={() => setDeposit(true)}>
            <span className={s.topupLabel}>Пополнить</span>
          </button>
          <span className={s.avatar36} aria-label={user?.first_name ? `Профиль — ${user?.first_name}` : "Профиль"}>
            {user?.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user?.photo_url ?? ""} alt="" />
            ) : (
              <span className={s.avInit}>{initial || "R"}</span>
            )}
          </span>
        </header>

        {/* Hero — 3-slide carousel (Зимний турнир / Подарки за пополнение / Новогодний
            адвент), with the site's real winter scene art. */}
        <div className={s.heroWrap}>
          <div className={s.carousel}>
            <div className={s.carTrack} style={{ transform: `translateX(-${slide * 100}%)` }}>
              {/* Slide 1 — winter tournament */}
              <div className={s.slide}>
                <button type="button" onClick={() => setTab(1)} className={`${s.mTournament} ${s.hTourn}`}>
                  <span className={s.mscene} aria-hidden />
                  <span className={s.mgarland} aria-hidden />
                  <span className={s.msnow} aria-hidden />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={s.mmascot} src="/sites/rubup/hero/pepe-milano.webp" alt="" aria-hidden />
                  <span className={s.mcontent}>
                    <span className={s.mTitle}>
                      <span className={s.l1}>ЗИМНИЙ</span>
                      <span className={s.l2}>ТУРНИР</span>
                    </span>
                    <span className={s.mPrize}>
                      <b>3&#8239;000 NFT</b> на 3 млн
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className={s.prizeStar} src="/sites/rubup/icons/star.svg" alt="" aria-hidden />
                    </span>
                    <span className={s.mDate}>До 15 января</span>
                    <span className={s.mHeroBtn}>
                      К турниру <span className={s.arrowCircle} aria-hidden>›</span>
                    </span>
                  </span>
                </button>
              </div>

              {/* Slide 2 — gifts for top-up (bear) */}
              <div className={s.slide}>
                <button type="button" onClick={() => setDeposit(true)} className={`${s.mTournament} ${s.hTopup}`}>
                  <span className={s.mscene} aria-hidden />
                  <span className={s.msnow} aria-hidden />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={s.mmascot} src="/sites/rubup/hero/bear-snowman.webp" alt="" aria-hidden />
                  <span className={s.mcontent}>
                    <span className={s.mTitle}>
                      <span className={s.l1}>Подарки</span>
                      <span className={s.l2b}>за пополнение</span>
                    </span>
                    <span className={s.mHeroBtn}>
                      Пополнить <span className={s.arrowCircle} aria-hidden>›</span>
                    </span>
                  </span>
                </button>
              </div>

              {/* Slide 3 — New Year advent */}
              <div className={s.slide}>
                <button type="button" onClick={() => setTab(3)} className={`${s.mTournament} ${s.hAdvent}`}>
                  <span className={s.mscene} aria-hidden />
                  <span className={s.msnow} aria-hidden />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={s.mmascotAdvent} src="/sites/rubup/hero/advent/12-20.webp" alt="" aria-hidden />
                  <span className={s.mcontent}>
                    <span className={s.mTitle}>
                      <span className={s.l1}>Новогодний</span>
                      <span className={s.l2b}>адвент</span>
                    </span>
                    <span className={s.mDate}>Окно на 20 декабря</span>
                    <span className={s.mHeroBtn}>
                      Открыть <span className={s.arrowCircle} aria-hidden>›</span>
                    </span>
                  </span>
                </button>
              </div>
            </div>

            <div className={s.dots}>
              {[0, 1, 2].map((i) => (
                <button
                  key={i}
                  type="button"
                  className={i === slide ? s.on : ""}
                  aria-label={`Слайд ${i + 1}`}
                  onClick={() => setSlide(i)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* LIVE */}
        <div className={s.mLive}>
          <MiniLive />
        </div>

        {/* Games */}
        <section className={s.mGames}>
          <h2 className={s.gamesH}>Игры</h2>
          <div className={s.gamesWrap}>
            <MiniGames />
          </div>
        </section>
      </div>

      {/* Bottom nav — 4 rounded, snow-capped tabs; switched in-app, never leaves to @rubup */}
      <nav className={s.mTabbar} aria-label="Нижнее меню">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            type="button"
            className={`${s.navSeg} ${i === tab ? s.on : ""}`}
            onClick={() => setTab(i)}
          >
            {"free" in t && t.free ? <span className={s.freeBadge}>Бесплатно</span> : null}
            <span className={s.navSegLabel}>{t.label}</span>
          </button>
        ))}
      </nav>
      </>
      )}

      <DepositModal open={deposit} onClose={() => setDeposit(false)} />

      {/* Promo — ЕДИНСТВЕННЫЙ экран мини-аппа: верхняя панель, карточки глав,
          нижняя навигация (визуальная). Открыт всегда после сплэша и не
          закрывается — выйти в игровой раздел через интерфейс нельзя. */}
      {!splash && <Promo open onClose={() => {}} />}
        </>
      )}
    </div>
  );
}
