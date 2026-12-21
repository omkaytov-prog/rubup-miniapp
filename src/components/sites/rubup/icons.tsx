import s from "./rubup.module.css";

/** Bottom-nav tab icons. */
export function TabIcon({ name }: { name: string }) {
  switch (name) {
    case "games":
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden>
          <rect x="3" y="3" width="18" height="18" rx="5" fill="currentColor" opacity=".9" />
          <circle cx="8.5" cy="8.5" r="1.7" fill="#191d2e" />
          <circle cx="15.5" cy="8.5" r="1.7" fill="#191d2e" />
          <circle cx="8.5" cy="15.5" r="1.7" fill="#191d2e" />
          <circle cx="15.5" cy="15.5" r="1.7" fill="#191d2e" />
        </svg>
      );
    case "cases":
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden>
          <path d="M4 9h16v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9Z" fill="currentColor" />
          <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5V10H3V6.5Z" fill="currentColor" opacity=".7" />
          <rect x="10.5" y="5" width="3" height="15" rx="1" fill="#191d2e" opacity=".55" />
        </svg>
      );
    case "tasks":
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden>
          <rect x="5" y="3.5" width="14" height="17" rx="3" fill="currentColor" opacity=".9" />
          <path d="M8.5 9h7M8.5 12.5h7M8.5 16h4" stroke="#191d2e" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "bonuses":
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden>
          <path d="M12 3l2.3 4.7 5.2.8-3.8 3.7.9 5.1-4.6-2.4-4.6 2.4.9-5.1L4.5 8.5l5.2-.8L12 3Z" fill="currentColor" />
        </svg>
      );
    default:
      return null;
  }
}

/**
 * Round brand marks for the deposit modal + quick-topup tiles.
 *
 * Provenance: the crypto glyphs (USDT, TON, xRocket, CryptoBot) reuse RubUP's own
 * monochrome icon paths taken 1:1 from the live /rub/.../icons.js library. The
 * fiat-brand marks (Sber, СБП, ВТБ, Газпром, Visa, Mastercard, Apple/Google Pay)
 * are vector reconstructions of the public brand logos — the live RubUP deposit
 * page could not be loaded (gated behind login + intermittent 504), so these are
 * not scraped from the site itself.
 */
export function Brand({ brand }: { brand: string }) {
  const fill = 40;
  const svg = (children: React.ReactNode, extra?: React.CSSProperties) => (
    <svg viewBox="0 0 40 40" width={fill} height={fill} style={extra} aria-hidden>
      {children}
    </svg>
  );

  const map: Record<string, { bg: string; el: React.ReactNode }> = {
    // --- quick top-up ---
    gram: {
      bg: "linear-gradient(160deg,#53bdff,#1f6fe6)",
      el: svg(
        <>
          <path d="M20 9 28 16 20 31 12 16Z" fill="#fff" opacity=".95" />
          <path d="M12 16h16M20 9 16 16 20 31M20 9l4 7-4 15" fill="none" stroke="#1f6fe6" strokeWidth="1.3" strokeLinejoin="round" opacity=".55" />
        </>,
      ),
    },
    stars: { bg: "linear-gradient(160deg,#ffe07a,#ffb82e)", el: svg(starMark()) },
    gift: {
      bg: "linear-gradient(160deg,#ff6b8b,#e23b67)",
      el: svg(
        <>
          <rect x="10" y="18" width="20" height="13" rx="2" fill="#fff" opacity=".95" />
          <rect x="9" y="13" width="22" height="6" rx="1.6" fill="#fff" />
          <rect x="18" y="13" width="4" height="18" fill="#e23b67" opacity=".55" />
          <path d="M20 13c-2-5-7-5-7-1 0 2 2 3 7 1zm0 0c2-5 7-5 7-1 0 2-2 3-7 1z" fill="#fff" />
        </>,
      ),
    },

    // --- rub ---
    // SberPay — green badge with a white Sber check roundel + "Pay", as in @rubup_bot.
    sber: {
      bg: "#1a9f3a",
      el: svg(
        <>
          <defs>
            <linearGradient id="rb-sber" x1="6" y1="22" x2="26" y2="6" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#0FA8E0" />
              <stop offset=".5" stopColor="#21A038" />
              <stop offset="1" stopColor="#A3CD39" />
            </linearGradient>
          </defs>
          <circle cx="20" cy="15" r="9" fill="#fff" />
          <path d="M15 11.5a6 6 0 1 0 5.6 4.3" fill="none" stroke="url(#rb-sber)" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M16.6 15.2 19 17.6 24.4 11.4" fill="none" stroke="#1a9f3a" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <text x="20" y="32.5" fill="#fff" fontSize="8.5" fontWeight="800" textAnchor="middle" fontFamily="system-ui,-apple-system,sans-serif">Pay</text>
        </>,
      ),
    },
    sbp: {
      bg: "#101522",
      el: svg(sbpPinwheel()),
    },
    vtb: {
      bg: "#0a2896",
      el: svg(
        <>
          <rect x="9" y="17" width="22" height="2.6" fill="#00AEEF" />
          <rect x="9" y="20.4" width="22" height="2.6" fill="#fff" />
        </>,
      ),
    },
    gazprom: {
      bg: "#0a63c4",
      el: svg(
        <path
          d="M20 9c3.4 2.3 5 5.6 4.4 9.6l-1.5 5.1a3.1 3.1 0 0 1-5.8 0l-1.5-5.1C14.9 14.6 16.6 11.3 20 9Z"
          fill="#fff"
        />,
      ),
    },

    // --- usd ---
    visa: { bg: "#fff", el: <b style={{ color: "#1a1f71", fontStyle: "italic", fontSize: 14, letterSpacing: "-.5px" }}>VISA</b> },
    mc: {
      bg: "#17203a",
      el: svg(
        <>
          <circle cx="16" cy="20" r="8.5" fill="#eb001b" />
          <circle cx="24" cy="20" r="8.5" fill="#f79e1b" />
          <path d="M20 13.3a8.5 8.5 0 0 1 0 13.4 8.5 8.5 0 0 1 0-13.4Z" fill="#ff5f00" />
        </>,
      ),
    },
    applepay: {
      bg: "#000",
      el: svg(
        <>
          <path d="M15.2 13.4c.5-.6.8-1.4.7-2.2-.7 0-1.5.5-2 1.1-.4.5-.8 1.3-.7 2.1.8 0 1.6-.4 2-1zm.7 1.1c-1.1-.06-2 .62-2.5.62-.5 0-1.3-.6-2.1-.58-1.1 0-2.1.63-2.6 1.6-1.1 1.9-.3 4.8.8 6.4.5.8 1.2 1.6 2 1.58.8 0 1.1-.5 2.1-.5s1.2.5 2.1.5c.9 0 1.4-.8 1.9-1.5.6-.9.9-1.7.9-1.8 0 0-1.7-.66-1.7-2.6 0-1.6 1.3-2.4 1.4-2.4-.8-1.1-2-1.3-2.5-1.3z" fill="#fff" />
          <text x="22.5" y="24.5" fill="#fff" fontSize="9.5" fontWeight="600" fontFamily="system-ui,-apple-system,sans-serif">Pay</text>
        </>,
      ),
    },
    googlepay: {
      bg: "#fff",
      el: svg(
        <>
          <path d="M13.4 20c0-.5 0-1 .13-1.4H9.6v2.7h2.2a1.9 1.9 0 0 1-.8 1.25v1.05h1.3c.77-.7 1.1-1.75 1.1-3.6z" fill="#4285F4" />
          <path d="M9.6 24c1.1 0 2-.36 2.7-.98l-1.3-1.05c-.36.24-.83.4-1.4.4-1.1 0-2-.74-2.33-1.73H5.9v1.08A4.1 4.1 0 0 0 9.6 24z" fill="#34A853" />
          <path d="M7.27 20.64a2.5 2.5 0 0 1 0-1.57v-1.08H5.9a4.1 4.1 0 0 0 0 3.73z" fill="#FBBC04" />
          <path d="M9.6 17.3c.62 0 1.17.21 1.6.63l1.2-1.2A4 4 0 0 0 9.6 15.9a4.1 4.1 0 0 0-3.7 2.3l1.37 1.08c.33-.99 1.23-1.73 2.33-1.73z" fill="#EA4335" />
          <text x="15" y="23.4" fill="#5f6368" fontSize="10" fontWeight="600" fontFamily="system-ui,-apple-system,sans-serif">Pay</text>
        </>,
      ),
    },

    // --- crypto (RubUP's own monochrome glyphs, 24-viewBox paths scaled up) ---
    usdt: {
      bg: "#26a17b",
      el: svg(
        <>
          <path d="M14 11h12v4.2h-4.4v2.3c3.6.2 6.3.9 6.3 1.8s-2.7 1.6-6.3 1.8v5.6h-3.2v-5.6c-3.6-.2-6.3-.9-6.3-1.8s2.7-1.6 6.3-1.8v-2.3H14z" fill="#fff" />
        </>,
      ),
    },
    xrocket: {
      bg: "linear-gradient(160deg,#2aa3ff,#1565d8)",
      el: svg(
        <>
          <path d="M20 8.5c3.3 3 4.9 7.1 4.3 11.3L22 22h-4l-2.3-2.2c-.6-4.2 1-8.3 4.3-11.3Z" fill="#fff" />
          <circle cx="20" cy="15" r="2.1" fill="#1565d8" />
          <path d="M15.4 20.5 12.1 24l3.4.8M24.6 20.5l3.3 3.5-3.4.8M18 26l2 3 2-3" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>,
      ),
    },
    cryptobot: {
      bg: "#2b7fff",
      el: svg(
        <>
          <rect x="11" y="14" width="18" height="13" rx="3.5" fill="#fff" />
          <path d="M20 14v-3M11 18.5v3.5M29 18.5v3.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="20" cy="11" r="1.7" fill="#fff" />
          <circle cx="16" cy="20.5" r="1.7" fill="#2b7fff" />
          <circle cx="24" cy="20.5" r="1.7" fill="#2b7fff" />
        </>,
      ),
    },
    all: { bg: "var(--surface-2)", el: <span style={{ fontSize: 20, color: "var(--accent)", fontWeight: 800 }}>→</span> },
  };

  const m = map[brand] ?? { bg: "var(--surface-2)", el: null };
  return (
    <span className={s.brandMark} style={{ background: m.bg }}>
      {m.el}
    </span>
  );
}

/** Gold Telegram-Stars style star, matching the balance coin. */
function starMark() {
  return (
    <path
      d="M20 8.5c.7-1.4 2.7-1.4 3.4 0l2.9 5.8 6.4 1c1.5.2 2.1 2 .9 3l-4.6 4.5 1.1 6.4c.3 1.6-1.4 2.8-2.8 2L20 28.6l-5.7 3c-1.4.8-3.1-.4-2.8-2l1.1-6.4-4.6-4.5c-1.2-1.1-.6-2.8.9-3l6.4-1z"
      transform="translate(-6 -5) scale(.78)"
      fill="#fff"
      opacity=".95"
    />
  );
}

/** Four-colour СБП pinwheel (reconstruction of the public SBP logo). */
function sbpPinwheel() {
  const colors = ["#A6CE39", "#1FA8A0", "#5B57A6", "#F08C1E", "#A6CE39", "#1FA8A0", "#5B57A6", "#F08C1E"];
  return (
    <g transform="translate(20 20)">
      {colors.map((c, i) => (
        <rect
          key={i}
          x="-1.6"
          y="-12.5"
          width="3.2"
          height="7.5"
          rx="1.4"
          fill={c}
          transform={`rotate(${i * 45})`}
        />
      ))}
    </g>
  );
}
