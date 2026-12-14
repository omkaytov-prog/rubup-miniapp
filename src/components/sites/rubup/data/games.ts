import { asset } from "../asset";
import { fmt } from "../format";

export { fmt };

export type Game = {
  id: string;
  title: string;
  href: string;
  color: string;
  bg: string;
  hero?: string;
  online: number;
  pvp?: boolean;
  /** Genre chips on the home page */
  genre: "crash" | "pvp" | "classic" | "original";
};

const cover = (name: string) => asset(`assets/img/covers/${name}`);

/** Order of the home-page grid */
export const games: Game[] = [
  { id: "upgrade", title: "Апгрейд", href: "/game/upgrade", color: "#F7C531", bg: cover("upgrade-bg.webp"), online: 314, genre: "original" },
  { id: "giftstorm", title: "Шторм", href: "/game/giftstorm", color: "#5A2296", bg: cover("giftstorm-bg.webp"), hero: cover("giftstorm-hero.webp"), online: 12, genre: "crash" },
  { id: "rocket", title: "Ракетка", href: "/game/rocket", color: "#8A2BC2", bg: cover("rocket-bg.webp"), hero: cover("rocket-hero.webp"), online: 88, genre: "crash" },
  { id: "case-battle", title: "Кейсы", href: "/cases", color: "#3B1E8F", bg: cover("battle-bg.webp"), online: 1169, pvp: true, genre: "pvp" },
  { id: "cow", title: "Коровка", href: "/game/cow", color: "#F7C531", bg: cover("cow-bg.webp"), online: 141, genre: "crash" },
  { id: "reys", title: "Рейс", href: "/game/reys", color: "#0E3A66", bg: cover("reys-bg.webp"), online: 65, genre: "crash" },
  { id: "manor", title: "Особняк", href: "/game/manor", color: "#4B2FA8", bg: cover("manor-bg.webp"), online: 15, genre: "classic" },
  { id: "mines", title: "Мины", href: "/game/mines", color: "#14A46C", bg: cover("mines-bg.webp"), online: 30, genre: "classic" },
  { id: "blackjack", title: "Блэкджек", href: "/game/blackjack", color: "#138A55", bg: cover("blackjack-bg.webp"), online: 16, genre: "classic" },
  { id: "plinko", title: "Plinko", href: "/game/plinko", color: "#E23B4C", bg: cover("plinko-bg.webp"), online: 10, genre: "classic" },
  { id: "merge", title: "Gift Merge", href: "/game/merge", color: "#DC3F7C", bg: cover("merge-bg.webp"), online: 12, genre: "original" },
  { id: "arena", title: "Арена", href: "/game/arena", color: "#D63A48", bg: cover("arena-bg.webp"), hero: cover("arena-hero.webp"), online: 13, pvp: true, genre: "pvp" },
];

/** Order of the "Игры" dropdown in the top bar */
export const menuOrder = ["cow", "manor", "reys", "rocket", "upgrade", "mines", "arena", "merge", "plinko", "blackjack", "giftstorm"];

export const thumb = (id: string) => cover(`${id === "case-battle" ? "battle" : id}-thumb.webp`);

export const gameById = (id: string) => games.find((g) => g.id === id);

export function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export const playing = (n: number) => `${fmt(n)} ${plural(n, "играет", "играют", "играют")}`;
