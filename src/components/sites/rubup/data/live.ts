import { asset } from "../asset";

export type LiveWin = {
  rarity: 2 | 3 | 4 | 5;
  nick: string;
  sum: number;
  href: string;
  game: string;
  /** Prize images; a game cover when the win was in stars only */
  imgs: string[];
  isGame?: boolean;
  avatar: number;
};

const sm = (p: string) => asset(`assets/nft/models-sm/${p}.webp`);
const std = (p: string) => asset(`assets/nft/standard/sm/${p}.webp`);
const cov = (p: string) => asset(`assets/img/covers/${p}-thumb.webp`);

/** Snapshot of the "LIVE: последние выигрыши" strip */
export const liveWins: LiveWin[] = [
  { rarity: 2, nick: ".", sum: 659, href: "/game/upgrade", game: "Апгрейд", imgs: [sm("EvilEye/seeingstars")], avatar: 5 },
  { rarity: 2, nick: "bod1ch", sum: 1650, href: "/game/upgrade", game: "Апгрейд", imgs: [sm("IonicDryer/catwalk")], avatar: 6 },
  { rarity: 2, nick: "Witter", sum: 737, href: "/cases/snegoviki", game: "Кейс", imgs: [sm("BDayCandle/winterfun"), std("TgChampagne"), std("TgGift")], avatar: 2 },
  { rarity: 2, nick: ".", sum: 626, href: "/game/upgrade", game: "Апгрейд", imgs: [sm("BunnyMuffin/wolverine")], avatar: 3 },
  { rarity: 2, nick: "Михаил", sum: 668, href: "/cases/ograblenie", game: "Кейс", imgs: [sm("SwagBag/doggsloot")], avatar: 4 },
  { rarity: 2, nick: "Jorik", sum: 1433, href: "/game/cow", game: "Коровка", imgs: [sm("HomemadeCake/interstellar")], avatar: 1 },
  { rarity: 4, nick: "Jorik", sum: 4966, href: "/game/cow", game: "Коровка", imgs: [cov("cow")], isGame: true, avatar: 1 },
  { rarity: 5, nick: "Jorik", sum: 22788, href: "/game/cow", game: "Коровка", imgs: [sm("ResistanceDog/netrunner")], avatar: 1 },
  { rarity: 2, nick: ".", sum: 826, href: "/game/upgrade", game: "Апгрейд", imgs: [sm("LuckyLocket/attackrelic")], avatar: 7 },
  { rarity: 2, nick: "framovv", sum: 1406, href: "/game/upgrade", game: "Апгрейд", imgs: [sm("LoveCandle/settingsun")], avatar: 8 },
  { rarity: 2, nick: "ZachEm", sum: 1367, href: "/game/cow", game: "Коровка", imgs: [sm("SnowMittens/frostfingers")], avatar: 2 },
  { rarity: 2, nick: ".", sum: 744, href: "/game/upgrade", game: "Апгрейд", imgs: [sm("JellyBunny/sadclown")], avatar: 5 },
  { rarity: 2, nick: "framovv", sum: 1122, href: "/game/upgrade", game: "Апгрейд", imgs: [sm("JellyBunny/lightcreme")], avatar: 8 },
  { rarity: 3, nick: "PSY", sum: 2033, href: "/game/plinko", game: "Plinko", imgs: [cov("plinko")], isGame: true, avatar: 4 },
  { rarity: 2, nick: "𝐀𝐥𝐞𝐱", sum: 644, href: "/game/upgrade", game: "Апгрейд", imgs: [sm("EvilEye/palepalette")], avatar: 6 },
  { rarity: 5, nick: "Jorik", sum: 22788, href: "/game/cow", game: "Коровка", imgs: [sm("ResistanceDog/wolfshaman")], avatar: 1 },
  { rarity: 2, nick: "Shahzod", sum: 635, href: "/game/cow", game: "Коровка", imgs: [sm("SnowGlobe/amethyst")], avatar: 3 },
  { rarity: 2, nick: "Артем", sum: 861, href: "/game/upgrade", game: "Апгрейд", imgs: [sm("HomemadeCake/bluedepth")], avatar: 7 },
  { rarity: 2, nick: "goodval", sum: 1201, href: "/game/upgrade", game: "Апгрейд", imgs: [cov("upgrade")], isGame: true, avatar: 2 },
  { rarity: 2, nick: "коля", sum: 954, href: "/game/upgrade", game: "Апгрейд", imgs: [cov("upgrade")], isGame: true, avatar: 5 },
  { rarity: 2, nick: ".", sum: 743, href: "/game/upgrade", game: "Апгрейд", imgs: [sm("EternalCandle/proposal")], avatar: 6 },
  { rarity: 2, nick: "framovv", sum: 1733, href: "/game/upgrade", game: "Апгрейд", imgs: [sm("RareBird/theemperor")], avatar: 8 },
  { rarity: 2, nick: "framovv", sum: 1388, href: "/game/upgrade", game: "Апгрейд", imgs: [sm("SnowMittens/fortune")], avatar: 8 },
  { rarity: 5, nick: "Димка", sum: 7683, href: "/game/upgrade", game: "Апгрейд", imgs: [sm("GemSignet/sunstone")], avatar: 4 },
];

export const avatarColors = ["#5B74FE", "#119D63", "#3A4468", "#C23C74", "#A23A8C", "#8A5CF0", "#4E8F22", "#2F8FD8"];
