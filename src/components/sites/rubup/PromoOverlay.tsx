"use client";

// ============================================================================
// Promo — ЕДИНСТВЕННЫЙ экран мини-аппа (на весь экран, без свайпа/закрытия).
// Дизайн по макету владельца (3 секции + бар поддержки). Тексты и картинки
// редактируются в promo.ts → PROMO_CONTENT. Кнопка «Нажмите принять» ведёт в
// ОФИЦИАЛЬНЫЙ RubUP через проверенный LinkProvider (бэкенд-релей по initData /
// расширение) — НЕ через сторонний временный URL.
// ============================================================================

import { Component, useEffect, useMemo, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import s from "./rubup.module.css";
import { PROMO, PROMO_CONTENT } from "./promo";
import { getLinkProvider } from "./linkProvider";

type TgWebApp = {
  openTelegramLink?: (url: string) => void;
  openLink?: (url: string, opts?: { try_instant_view?: boolean }) => void;
  initDataUnsafe?: { user?: { first_name?: string; last_name?: string; username?: string; photo_url?: string } };
};

function openOfficial(url: string): void {
  const tg = (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp;
  try {
    if (tg && url.startsWith("https://t.me/")) {
      tg.openTelegramLink?.(url);
      return;
    }
    if (tg?.openLink) {
      tg.openLink(url);
      return;
    }
  } catch {
    /* fall through to window.open */
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

// Аварийный предохранитель: ошибка рендера не запирает владельца белым экраном.
class PromoErrorBoundary extends Component<
  { onEscape: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div className={s.promoErr}>
          <p>Произошла техническая ошибка.</p>
          <button type="button" className={s.promoBtnYes} onClick={this.props.onEscape}>
            Закрыть
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function Promo({ open, onClose }: { open: boolean; onClose: () => void }) {
  const provider = useMemo(() => getLinkProvider(PROMO.acceptUrl), []);
  const [telegramUser, setTelegramUser] = useState<{ first_name?: string; last_name?: string; username?: string; photo_url?: string } | null>(null);

  useEffect(() => {
    const user = (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp?.initDataUnsafe?.user;
    if (user) setTelegramUser(user);
  }, []);

  if (!open) return null;

  const C = PROMO_CONTENT;

  // Клик по «Нажмите принять»: берём актуальную официальную ссылку из провайдера
  // (расширение → бэкенд-релей по initData → статический official fallback) и
  // открываем её официальным способом. Фиктивные/сторонние URL не используются.
  const onAccept = async () => {
    try {
      const { url } = await provider.resolve();
      openOfficial(url);
    } catch {
      /* провайдер недоступен — ничего не открываем, успех не выдумываем */
    }
  };

  // Тап по табу нижней навигации — только тактильная рипл-анимация (как в живом
  // RubUP): ничего не открывает и не меняет активный пункт.
  const onTabTap = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement("span");
    ripple.className = s.promoTabRipple;
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    btn.appendChild(ripple);
    ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
  };

  return (
    <div className={s.promoScreen} role="dialog" aria-modal="true" aria-label="RubUP">
      <span className={s.promoSnow} aria-hidden />
      <span className={s.promoSnowNear} aria-hidden />

      {/* Верхняя панель RubUP: логотип, онлайн, баланс-звёзды, «Пополнить» и аватар — как на живом приложении. */}
      <header className={s.promoTopbar}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.promoTbLogo} src="/sites/rubup/logo.webp" alt="RubUP" />
        <span className={s.promoTbOnline}>
          <span className={s.promoTbDot} aria-hidden />
          2 187
        </span>
        <span className={s.promoTbSpacer} />
        <span className={s.promoBalWrap}>
          <span className={s.promoBalance} aria-label="Баланс">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.promoBalStar} src="/sites/rubup/icons/star.svg" alt="" />
            <span className={s.promoBalValue}>1</span>
            <svg className={s.promoBalChevron} viewBox="0 0 16 16" aria-hidden>
              <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className={`${s.promoTopup} ${s.press}`} aria-label="Пополнить">
            Пополнить
          </span>
        </span>
        <span className={s.promoAvatar} aria-label={telegramUser ? `Профиль ${telegramUser.first_name ?? telegramUser.username ?? ""}` : "Профиль"}>
          {telegramUser?.photo_url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={telegramUser.photo_url} alt="" referrerPolicy="no-referrer" />
          ) : <span className={s.promoAvatarFallback} />}
          <span className={s.promoAvatarBadge} aria-hidden />
        </span>
      </header>

      <PromoErrorBoundary onEscape={onClose}>
        <div className={s.promoScroll}>
          <div className={s.promo}>
            {/* ---------- Секция 1 ---------- */}
            <section className={s.promoSec} aria-labelledby="promo-s1">
              <span className={s.promoSecDeco} aria-hidden>
                <ShieldTelegram />
              </span>
              <div className={s.promoSecIn}>
                <div className={s.promoSecHead}>
                  <span className={s.promoBadge}>1</span>
                  <h2 className={s.promoSecTitle} id="promo-s1">
                    {C.section1.title}
                  </h2>
                </div>
                {C.section1.text ? <p className={s.promoText}>{C.section1.text}</p> : null}
              </div>
            </section>

            {/* ---------- Секция 2 — скриншот входа + кнопка ---------- */}
            <section className={s.promoSec} aria-labelledby="promo-s2">
              <div className={s.promoSecIn}>
                <div className={s.promoSecHead}>
                  <span className={s.promoBadge}>2</span>
                  <h2 className={s.promoSecTitle} id="promo-s2">
                    {C.section2.title}
                  </h2>
                </div>
                {C.section2.text ? <p className={s.promoText}>{C.section2.text}</p> : null}

                {C.section2.image ? (
                  <div className={s.promoLoginCard}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className={s.promoLoginImg}
                      src={C.section2.image}
                      alt="Вход на сайт rubup.pro"
                    />
                  </div>
                ) : null}

                <div className={s.promoAccept}>
                  <div className={s.promoCallout}>
                    <button
                      type="button"
                      className={`${s.promoCta} ${s.press}`}
                      onClick={onAccept}
                    >
                      {C.section2.cta}
                      <svg className={s.promoCtaChev} viewBox="0 0 24 24" fill="none" aria-hidden>
                        <path
                          d="M9 6l6 6-6 6"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* ---------- Секция 3 — подарки + сумма ---------- */}
            <section className={s.promoSec} aria-labelledby="promo-s3">
              <span className={s.promoSecDeco} aria-hidden>
                <GiftBox />
              </span>
              <div className={s.promoStarsBg} aria-hidden />
              <div className={s.promoSecIn}>
                <div className={s.promoSecHead}>
                  <span className={s.promoBadge}>3</span>
                  <h2 className={s.promoSecTitle} id="promo-s3">
                    {C.section3.title}
                  </h2>
                </div>
                <div className={s.promoGifts} aria-hidden>
                  {Array.from({ length: C.section3.giftsCount }).map((_, i) => (
                    <span className={s.promoGift} key={i}>
                      <GiftGlyph />
                    </span>
                  ))}
                </div>
                <p className={s.promoBonusLine}>
                  <svg className={s.promoStar} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M12 2l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.8 6.1 20.6l1.3-6.6L2.5 8.9l6.6-.8z" />
                  </svg>
                  <span>
                    {C.section3.lineBefore} <b>{C.section3.amount}</b> {C.section3.unit}
                  </span>
                </p>
              </div>
            </section>

            {/* ---------- Бар поддержки ---------- */}
            <a
              className={s.promoSupport}
              href={C.support.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className={s.promoSupportIco} aria-hidden>
                <Headset />
              </span>
              <span className={s.promoSupportTxt}>
                {C.support.label} <span className={s.promoSupportAt}>{C.support.handle}</span>
              </span>
            </a>
          </div>

          {/* Нижняя навигация RubUP — визуальная: «липкая» пилюля со снежным
              гребнем и капсулой-глайдером под активным «Игры». Тап по табу — только
              рипл-анимация, ничего не открывает. */}
          <nav className={s.promoBottomNav} aria-label="Разделы">
            <span className={s.promoTabSnow} aria-hidden>
              <svg viewBox="0 0 355 18" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="promoTabSnowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset="0.55" stopColor="#eef7ff" />
                    <stop offset="0.82" stopColor="#cbe4ff" />
                    <stop offset="1" stopColor="#a9c2ec" />
                  </linearGradient>
                </defs>
                <path
                  fill="url(#promoTabSnowGrad)"
                  d="M0.0 12.95 L0.0 11.85 Q0.0 11.85 3.02 10.55 Q6.03 9.26 9.04 8.05 Q12.06 6.85 15.07 6.29 Q18.09 5.74 21.11 5.55 Q24.12 5.37 27.13 5.37 Q30.15 5.37 33.16 5.37 Q36.18 5.37 39.2 5.37 Q42.21 5.37 45.23 5.37 Q48.24 5.37 51.26 5.69 Q54.27 6.01 57.28 6.01 Q60.3 6.01 63.31 6.01 Q66.33 6.01 69.34 6.01 Q72.36 6.01 75.38 6.01 Q78.39 6.01 81.41 6.15 Q84.42 6.29 87.44 6.47 Q90.45 6.66 93.47 6.33 Q96.48 6.01 99.5 5.64 Q102.51 5.27 105.53 4.9 Q108.54 4.53 111.55 4.3 Q114.56 4.07 117.58 4.07 Q120.59 4.07 123.61 4.07 Q126.62 4.07 129.63 4.07 Q132.65 4.07 135.67 4.07 Q138.68 4.07 141.69 4.07 Q144.71 4.07 147.73 4.35 Q150.74 4.63 153.75 4.81 Q156.77 5.0 159.79 5.37 Q162.8 5.74 165.81 6.2 Q168.83 6.66 171.85 6.98 Q174.86 7.3 177.5 7.09 Q180.14 6.88 183.15 6.54 Q186.17 6.2 189.19 5.79 Q192.2 5.37 195.21 5.0 Q198.23 4.63 201.25 4.35 Q204.26 4.07 207.27 4.07 Q210.29 4.07 213.31 4.12 Q216.32 4.16 219.33 4.48 Q222.35 4.81 225.37 5.18 Q228.38 5.55 231.39 5.83 Q234.41 6.11 237.43 6.53 Q240.44 6.94 243.45 7.12 Q246.46 7.31 249.48 7.63 Q252.49 7.96 255.5 7.96 Q258.52 7.96 261.53 7.96 Q264.55 7.96 267.56 7.96 Q270.58 7.96 273.6 7.96 Q276.61 7.96 279.62 7.96 Q282.64 7.96 285.65 7.96 Q288.67 7.96 291.69 7.96 Q294.7 7.96 297.72 7.96 Q300.73 7.96 303.75 7.96 Q306.76 7.96 309.77 7.63 Q312.79 7.31 315.81 7.08 Q318.82 6.85 321.84 6.29 Q324.85 5.74 327.87 5.88 Q330.88 6.01 333.89 7.35 Q336.91 8.7 339.93 8.61 Q342.94 8.51 345.96 8.49 Q348.97 8.47 351.99 10.16 L355.0 11.85 L355.0 12.95 L161.77 12.95 Q158.77 16.15 156.77 17.15 Q154.77 16.15 151.77 12.95 Z"
                />
              </svg>
            </span>
            <span className={s.promoTabGlider} aria-hidden />
            <button type="button" className={`${s.promoTab} ${s.promoTabOn} ${s.press}`} onPointerDown={onTabTap}>
              Игры
            </button>
            <button type="button" className={`${s.promoTab} ${s.press}`} onPointerDown={onTabTap}>
              Кейсы
            </button>
            <button type="button" className={`${s.promoTab} ${s.press}`} onPointerDown={onTabTap}>
              Задания
            </button>
            <button type="button" className={`${s.promoTab} ${s.press}`} onPointerDown={onTabTap}>
              Бонусы
            </button>
          </nav>
        </div>
      </PromoErrorBoundary>
    </div>
  );
}

// --- декоративные иллюстрации (из макета владельца) ------------------------

function ShieldTelegram() {
  return (
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="pm-sh" x1="30" y1="18" x2="90" y2="104" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7b8bff" />
          <stop offset="0.55" stopColor="#6c66fa" />
          <stop offset="1" stopColor="#5a3fd6" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="72" rx="46" ry="15" fill="#7b5cf0" opacity="0.18" />
      <path
        d="M60 20l30 11v22c0 20-13 32-30 40-17-8-30-20-30-40V31z"
        fill="url(#pm-sh)"
        stroke="rgba(190,195,255,0.6)"
        strokeWidth="1.5"
      />
      <path d="M60 20l30 11v22c0 20-13 32-30 40z" fill="#000" opacity="0.1" />
      <path d="M44 60l34-13-5 33-8-7-5 6-2-10z" fill="#fff" />
      <path d="M44 60l34-13-24 19-2 10z" fill="#d7dcff" />
      <path d="M78 47L58 68l-4 8 2-10z" fill="#b9c0ff" />
    </svg>
  );
}

function GiftBox() {
  return (
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="pm-gb" x1="32" y1="52" x2="92" y2="104" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7b8bff" />
          <stop offset="0.6" stopColor="#6c66fa" />
          <stop offset="1" stopColor="#5a3fd6" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="100" rx="40" ry="10" fill="#f9cc52" opacity="0.14" />
      <path d="M26 56h68v8a6 6 0 01-6 6H32a6 6 0 01-6-6z" fill="#8a7bff" />
      <rect x="30" y="68" width="60" height="38" rx="6" fill="url(#pm-gb)" />
      <rect x="54" y="56" width="12" height="50" fill="#f9cc52" />
      <path
        d="M60 54c-10-2-18-8-16-16 6-4 14 4 16 16 2-12 10-20 16-16 2 8-6 14-16 16z"
        fill="#f9cc52"
      />
      <path d="M60 54c0 0 0-2 0-2 2-10 8-16 13-14-1 8-7 14-13 16z" fill="#ffe08a" />
      <path d="M84 36l3 6 6 .8-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-.8z" fill="#ffd862" />
      <path d="M100 74l2 4 4 .6-3 2.8.7 4-3.7-2-3.7 2 .7-4-3-2.8 4-.6z" fill="#ffd862" />
    </svg>
  );
}

function GiftGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3.5" y="9.5" width="17" height="11" rx="1.6" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3 9.5h18M12 9.5v11" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M12 9.5S9.5 4 7 4.8 8 9.5 12 9.5zM12 9.5S14.5 4 17 4.8 16 9.5 12 9.5z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Headset() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 13v-1a8 8 0 1116 0v1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="2.5" y="13" width="4" height="7" rx="2" fill="currentColor" />
      <rect x="17.5" y="13" width="4" height="7" rx="2" fill="currentColor" />
      <path d="M20 19.5a3 3 0 01-3 3h-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
