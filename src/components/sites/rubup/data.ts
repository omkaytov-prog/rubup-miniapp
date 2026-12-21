// RubUP home data — content/text taken from the live site (rubup.pro).
// Numbers are a representative snapshot; the real site streams them live.

const SRC = "https://rubup.pro";

// Deterministic thousands separator (narrow no-break space) so SSR and client
// render identical strings — avoids Intl locale-data hydration mismatches.
export const fmt = (n: number): string =>
  String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202F");

export const links = {
  home: "/rubup",
  deposit: "/rubup/deposit",
  // out-of-scope routes point back at the source site
  cases: `${SRC}/#/cases`,
  login: `${SRC}/#/login`,
  turnir: `${SRC}/#/turnir`,
  advent: `${SRC}/#/bonuses?ny=advent`,
  terms: `${SRC}/rub/terms.html`,
  privacy: `${SRC}/rub/privacy.html`,
  docs: `${SRC}/rub/docs.html`,
  fair: `${SRC}/#/fair`,
  support: "https://t.me/rubupsupport_bot",
  game: (id: string) => `${SRC}/#/game/${id}`,
};

export type Game = {
  id: string;
  name: string;
  subtitle: string;
  cover: string;
  players: number;
  pvp?: boolean;
  genre: "crash" | "gifts" | "cards" | "pvp";
  href: string;
};

const C = "/sites/rubup/covers";

export const games: Game[] = [
  { id: "upgrade", name: "Апгрейд", subtitle: "Оригинал RubUP", cover: `${C}/upgrade.avif`, players: 1032, genre: "gifts", href: links.game("upgrade") },
  { id: "giftstorm", name: "Шторм", subtitle: "Оригинал RubUP", cover: `${C}/giftstorm.avif`, players: 38, genre: "crash", href: links.game("giftstorm") },
  { id: "rocket", name: "Ракетка", subtitle: "Оригинал RubUP", cover: `${C}/rocket.avif`, players: 190, genre: "crash", href: links.game("rocket") },
  { id: "cases", name: "Кейсы", subtitle: "Оригинал RubUP", cover: `${C}/cases.webp`, players: 2969, pvp: true, genre: "pvp", href: links.cases },
  { id: "cow", name: "Коровка", subtitle: "Оригинал RubUP", cover: `${C}/cow.webp`, players: 608, genre: "crash", href: links.game("cow") },
  { id: "reys", name: "Рейс", subtitle: "Оригинал RubUP", cover: `${C}/reys.webp`, players: 266, genre: "crash", href: links.game("reys") },
  { id: "manor", name: "Особняк", subtitle: "Оригинал RubUP", cover: `${C}/manor.webp`, players: 43, genre: "gifts", href: links.game("manor") },
  { id: "mines", name: "Мины", subtitle: "Оригинал RubUP", cover: `${C}/mines.avif`, players: 73, genre: "gifts", href: links.game("mines") },
  { id: "blackjack", name: "Блэкджек", subtitle: "Оригинал RubUP", cover: `${C}/blackjack.avif`, players: 24, genre: "cards", href: links.game("blackjack") },
  { id: "plinko", name: "Plinko", subtitle: "Оригинал RubUP", cover: `${C}/plinko.avif`, players: 30, genre: "crash", href: links.game("plinko") },
  { id: "merge", name: "Gift Merge", subtitle: "Оригинал RubUP", cover: `${C}/merge.avif`, players: 48, genre: "gifts", href: links.game("merge") },
  { id: "arena", name: "Арена", subtitle: "Оригинал RubUP", cover: `${C}/arena.avif`, players: 35, pvp: true, genre: "pvp", href: links.game("arena") },
];

export const genres = [
  { id: "all", label: "Все" },
  { id: "crash", label: "Краш" },
  { id: "gifts", label: "Подарки" },
  { id: "cards", label: "Карты" },
  { id: "pvp", label: "PvP" },
] as const;

export type Win = {
  name: string;
  amount: number;
  game: string;
  gameHref: string;
  nft?: string;
  prize?: string;
  avatarTone: number; // 1..8 avatar color
};

const M = "/sites/rubup/models";

// Snapshot of the live /api/site/wins feed (real nicknames, amounts in stars and
// NFT drops pulled from rubup.pro on 2026-12-20). The real site streams these.
export const liveWins: Win[] = [
  { name: "Seledka", amount: 3691, game: "Апгрейд", gameHref: links.game("upgrade"), nft: `${M}/DiamondRing-emerald.webp`, prize: "DiamondRing", avatarTone: 2 },
  { name: "𝙈𝙞𝙨𝙝𝙖 отдыхаю", amount: 1239, game: "Апгрейд", gameHref: links.game("upgrade"), nft: `${M}/SakuraFlower-celestara.webp`, prize: "SakuraFlower", avatarTone: 6 },
  { name: "17か所の刺し傷", amount: 2199, game: "Апгрейд", gameHref: links.game("upgrade"), nft: `${M}/ElectricSkull-brassfossil.webp`, prize: "ElectricSkull", avatarTone: 4 },
  { name: "псемен", amount: 4934, game: "Кейс", gameHref: links.cases, nft: `${M}/MythMask-tragicface.webp`, prize: "MythMask", avatarTone: 1 },
  { name: "ⲙⲟⲛ$ⲉⲩ", amount: 2044, game: "Кейс", gameHref: links.cases, nft: `${M}/EvilEye-solarflare.webp`, prize: "EvilEye", avatarTone: 4 },
  { name: "vleur", amount: 1200, game: "Апгрейд", gameHref: links.game("upgrade"), nft: `${M}/ToyBear-lapislazuli.webp`, prize: "ToyBear", avatarTone: 3 },
  { name: "Zh1nek", amount: 682, game: "Апгрейд", gameHref: links.game("upgrade"), nft: `${M}/JellyBunny-meatjelly.webp`, prize: "JellyBunny", avatarTone: 4 },
  { name: "SofAtoE", amount: 2138, game: "Апгрейд", gameHref: links.game("upgrade"), nft: `${M}/LuckyLocket-gothiccrypt.webp`, prize: "LuckyLocket", avatarTone: 2 },
  { name: "Ramazan", amount: 500, game: "Апгрейд", gameHref: links.game("upgrade"), nft: `${M}/DiamondRing-emerald.webp`, prize: "DiamondRing", avatarTone: 5 },
  { name: "Despa1r", amount: 2500, game: "Апгрейд", gameHref: links.game("upgrade"), nft: `${M}/SakuraFlower-celestara.webp`, prize: "SakuraFlower", avatarTone: 6 },
];

// ---- Bottom navigation (Mini App) ----
// Real @rubup bot bottom bar: 4 rounded, snow-capped text tabs — Игры | Кейсы | Задания | Бонусы.
// "Кейсы" carries a yellow "Бесплатно" badge. Switched in-app (no external navigation).
export const tabs = [
  { id: "games", label: "Игры" },
  { id: "cases", label: "Кейсы", free: true },
  { id: "tasks", label: "Задания" },
  { id: "bonuses", label: "Бонусы" },
] as const;

// ---- Deposit modal ("Пополнить баланс") ----
// Structure + methods + icons captured 1:1 from the real logged-in rubup.pro
// wallet: 4 currency tabs, each with its own methods; icons under /sites/rubup/pay.
const P = "/sites/rubup/pay";
export type PayTab = "rub" | "usd" | "crypto" | "gifts";

export const payTabs: { id: PayTab; label: string; img?: string; glyph?: string }[] = [
  { id: "rub", label: "Рубли", img: `${P}/rub.svg` },
  { id: "usd", label: "Доллары", glyph: "$" },
  { id: "crypto", label: "Крипта", img: `${P}/usdt.svg` },
  { id: "gifts", label: "Подарки", img: `${P}/telegram-gift.webp` },
];

export type PayMethod = {
  id: string;
  name: string;
  note?: string;
  img: string; // real brand icon under /sites/rubup/pay
  bonus?: string;
  wordmark?: boolean; // icon already contains the name (don't print it again)
};

export const payMethods: Record<PayTab, PayMethod[]> = {
  rub: [
    { id: "sberpay", name: "SberPay", img: `${P}/sberpay-wide.svg` },
    { id: "sbp", name: "СБП через Stars", img: `${P}/sbp.svg` },
  ],
  usd: [
    { id: "visa", name: "Visa", img: `${P}/visa.svg` },
    { id: "mc", name: "Mastercard", img: `${P}/mastercard.svg` },
    { id: "applepay", name: "Apple Pay", img: `${P}/applepay.svg` },
    { id: "googlepay", name: "Google Pay", img: `${P}/googlepay.svg` },
  ],
  crypto: [
    { id: "gram", name: "GRAM", img: `${P}/gram.svg`, bonus: "+5%" },
    { id: "usdt", name: "USDT", note: "Сети USDT", img: `${P}/usdt.svg`, bonus: "+5%" },
    { id: "xrocket", name: "xRocket", img: `${P}/xrocket.webp`, bonus: "+5%" },
    { id: "cryptobot", name: "Crypto Bot", img: `${P}/cryptobot.webp`, bonus: "+5%" },
    { id: "stars", name: "Telegram Stars", img: `${P}/stars.svg`, bonus: "+5%" },
  ],
  gifts: [
    { id: "podarkom", name: "Подарком", img: `${P}/telegram-gift.webp` },
    { id: "cs2", name: "Скины CS2", img: `${P}/cs2.webp`, bonus: "+7%" },
  ],
};

// Real "Бонусы за пополнение" tariffs (amounts from the live wallet) + seasonal art.
export const depositBonuses = [
  { id: "b1", kind: "Подарок", amount: 95, cover: `${M}/AstralShard-arctite.webp` },
  { id: "b2", kind: "Подарок", amount: 190, cover: `${M}/xmasbox.webp` },
  { id: "b3", kind: "Подарок", amount: 550, cover: `${M}/XmasStocking-morgenstern.webp` },
  { id: "b4", kind: "Подарок", amount: 950, cover: `${M}/JingleBells-icechime.webp` },
  { id: "b5", kind: "Подарок", amount: 2800, cover: `${M}/DiamondRing-emerald.webp` },
];
