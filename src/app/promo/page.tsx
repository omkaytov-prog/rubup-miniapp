import { readdirSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { Shell } from "@/components/sites/rubup/Shell";

export const metadata: Metadata = { title: "RubUP" };

/* ════════════════════════════════════════════════════════════════════
 *  ТУТ РЕДАКТИРУЕШЬ ВЕСЬ ТЕКСТ. Меняй только то, что в кавычках "...".
 *  Переносы строк внутри текста сохраняются — просто жми Enter в строке.
 * ════════════════════════════════════════════════════════════════════ */
const CONTENT = {
  // ── РАЗДЕЛ 1 — пишешь сам ──────────────────────────────────────────
  section1: {
    title: "Заголовок первого раздела",
    // ⬇️ СВОЙ ТЕКСТ ПИШИ ЗДЕСЬ (между кавычек):
    text: "",
  },

  // ── РАЗДЕЛ 2 — текст можно оставить или поправить ──────────────────
  section2: {
    title: "Как подтвердить",
    text:
      "Открой запрос в Telegram и нажми «Принять», чтобы подтвердить действие.\n" +
      "Если что-то пошло не так — смотри скриншот ниже.",
    cta: "Нажмите принять",
    // Скриншоты добавляешь ТЫ и навсегда: просто положи картинки (png/jpg/webp)
    // в папку public/sites/rubup/promo/ и запушь. Они сами появятся здесь, у всех.
    // Пользователи бота ничего не загружают — только видят то, что положил ты.
  },

  // ── РАЗДЕЛ 3 — бонусы ──────────────────────────────────────────────
  section3: {
    title: "Бонусы",
    lineBefore: "Рандом подарки на сумму",
    amount: "10.000",
    unit: "звёзд",
    giftsCount: 9,
  },

  // ── Кнопка поддержки внизу ─────────────────────────────────────────
  support: {
    label: "Поддержка",
    handle: "@ublsupport",
    url: "https://t.me/ublsupport",
  },
};
/* ════════════════════════════════════════════════════════════════════ */

/** Скриншоты раздела 2 — все картинки, которые лежат в public/sites/rubup/promo/. */
function promoShots(): string[] {
  const dir = path.join(process.cwd(), "public", "sites", "rubup", "promo");
  try {
    return readdirSync(dir)
      .filter((f) => /\.(png|jpe?g|webp|gif|avif)$/i.test(f))
      .sort()
      .map((f) => `/sites/rubup/promo/${f}`);
  } catch {
    return [];
  }
}

export default function PromoPage() {
  const { section1: s1, section2: s2, section3: s3, support } = CONTENT;
  const shots = promoShots();

  return (
    <Shell page="promo">
      <div className="promo">
        <h1 className="sr-only">RubUP</h1>

        {/* ───────── Раздел 1 ───────── */}
        <section className="promo-sec" aria-labelledby="promo-s1">
          <span className="promo-sec__deco" aria-hidden><ShieldTelegram /></span>
          <div className="promo-sec__in">
            <div className="promo-sec__head">
              <span className="promo-badge">1</span>
              <h2 className="promo-sec__title" id="promo-s1">{s1.title}</h2>
            </div>
            <p className="promo-text" data-placeholder="Напиши здесь свой текст (поле text в коде)">
              {s1.text}
            </p>
          </div>
        </section>

        {/* ───────── Раздел 2 ───────── */}
        <section className="promo-sec" aria-labelledby="promo-s2">
          <div className="promo-sec__in">
            <div className="promo-sec__head">
              <span className="promo-badge">2</span>
              <h2 className="promo-sec__title" id="promo-s2">{s2.title}</h2>
            </div>
            <p className="promo-text">{s2.text}</p>

            <div className="promo-accept">
              {shots.length > 0 && (
                <div className="promo-shot">
                  <div className="promo-gal">
                    {shots.map((src) => (
                      <div className="promo-gal__item" key={src}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="" loading="lazy" draggable={false} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="promo-callout">
                <button type="button" className="promo-cta">
                  {s2.cta}
                  <svg className="promo-cta__chev" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ───────── Раздел 3 ───────── */}
        <section className="promo-sec" aria-labelledby="promo-s3">
          <span className="promo-sec__deco" aria-hidden><GiftBox /></span>
          <div className="promo-sec__in">
            <div className="promo-sec__head">
              <span className="promo-badge">3</span>
              <h2 className="promo-sec__title" id="promo-s3">{s3.title}</h2>
            </div>
            <div className="promo-gifts" aria-hidden>
              {Array.from({ length: s3.giftsCount }).map((_, i) => (
                <span className="promo-gift" key={i}><GiftGlyph /></span>
              ))}
            </div>
            <p className="promo-bonus-line">
              <svg className="promo-star" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M12 2l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.8 6.1 20.6l1.3-6.6L2.5 8.9l6.6-.8z" />
              </svg>
              <span>{s3.lineBefore} <b>{s3.amount}</b> {s3.unit}</span>
            </p>
          </div>
        </section>

        {/* ───────── Поддержка ───────── */}
        <a className="promo-support" href={support.url} target="_blank" rel="noopener noreferrer">
          <span className="promo-support__ico" aria-hidden><Headset /></span>
          <span className="promo-support__txt">
            {support.label} <span className="promo-support__at">{support.handle}</span>
          </span>
        </a>
      </div>
    </Shell>
  );
}

/* ── Декор-иллюстрации (SVG, в стиле RubUP) ── */

function ShieldTelegram() {
  return (
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="pm-sh" x1="30" y1="18" x2="90" y2="104" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7b8bff" /><stop offset="0.55" stopColor="#6c66fa" /><stop offset="1" stopColor="#5a3fd6" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="72" rx="46" ry="15" fill="#7b5cf0" opacity="0.18" />
      <path d="M60 20l30 11v22c0 20-13 32-30 40-17-8-30-20-30-40V31z" fill="url(#pm-sh)" stroke="rgba(190,195,255,0.6)" strokeWidth="1.5" />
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
          <stop stopColor="#7b8bff" /><stop offset="0.6" stopColor="#6c66fa" /><stop offset="1" stopColor="#5a3fd6" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="100" rx="40" ry="10" fill="#f9cc52" opacity="0.14" />
      <path d="M26 56h68v8a6 6 0 01-6 6H32a6 6 0 01-6-6z" fill="#8a7bff" />
      <rect x="30" y="68" width="60" height="38" rx="6" fill="url(#pm-gb)" />
      <rect x="54" y="56" width="12" height="50" fill="#f9cc52" />
      <path d="M60 54c-10-2-18-8-16-16 6-4 14 4 16 16 2-12 10-20 16-16 2 8-6 14-16 16z" fill="#f9cc52" />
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
      <path d="M12 9.5S9.5 4 7 4.8 8 9.5 12 9.5zM12 9.5S14.5 4 17 4.8 16 9.5 12 9.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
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
