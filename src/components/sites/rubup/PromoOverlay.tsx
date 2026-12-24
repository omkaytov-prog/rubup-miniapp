"use client";

// ============================================================================
// Promo — ЕДИНСТВЕННЫЙ экран мини-аппа (на весь экран, без свайпа/закрытия).
// Дизайн по макету владельца (3 секции + бар поддержки). Тексты и картинки
// редактируются в promo.ts → PROMO_CONTENT. Кнопка «Нажмите принять» ведёт в
// ОФИЦИАЛЬНЫЙ RubUP через проверенный LinkProvider (бэкенд-релей по initData /
// расширение) — НЕ через сторонний временный URL.
// ============================================================================

import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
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

  return (
    <div className={s.promoScreen} role="dialog" aria-modal="true" aria-label="RubUP">
      <span className={s.promoSnow} aria-hidden />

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
              гребнем и капсулой-глайдером под активным «Игры». Кнопки без действий. */}
          <nav className={s.promoBottomNav} aria-label="Разделы">
            <span className={s.promoTabSnow} aria-hidden>
              <svg viewBox="0 0 355 26" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="promoTabSnowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset="0.58" stopColor="#effaff" />
                    <stop offset="0.84" stopColor="#c6e4ff" />
                    <stop offset="1" stopColor="#a7bfed" />
                  </linearGradient>
                </defs>
                <path
                  fill="url(#promoTabSnowGrad)"
                  d="M0 20 Q2 10 10 9 Q26 6 40 11 Q58 17 76 10 Q96 3 118 9 Q140 15 162 9 Q184 3 206 10 Q228 16 250 9 Q272 3 294 10 Q314 16 332 10 Q346 6 355 12 L355 26 L0 26 Z"
                />
              </svg>
            </span>
            <span className={s.promoTabGlider} aria-hidden />
            <button type="button" className={`${s.promoTab} ${s.promoTabOn} ${s.press}`} tabIndex={-1}>
              Игры
            </button>
            <button type="button" className={`${s.promoTab} ${s.press}`} tabIndex={-1}>
              Кейсы
            </button>
            <button type="button" className={`${s.promoTab} ${s.press}`} tabIndex={-1}>
              Задания
            </button>
            <button type="button" className={`${s.promoTab} ${s.press}`} tabIndex={-1}>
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
