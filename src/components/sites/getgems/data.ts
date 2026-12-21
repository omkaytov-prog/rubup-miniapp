import raw from "./home-data.json";
import { asset } from "./assets";

export type Banner = { href: string; img: string; title: string; desc: string };
export type LuckyItem = { img: string; col: string; name: string; badge: string; tone: "gray" | "green" | "purple"; price: string; strike: string };
export type TopItem = { img: string; name: string; floor: string; vol: string; ch: string; creator?: string; creatorImg?: string };
export type Auction = {
  img: string;
  likes: number;
  endsInMin: number;
  col: string;
  name: string;
  kind: "username" | "number" | "other";
  buyNow?: string;
  nextBid: string;
};
export type CatalogItem = { cover: string; avatar: string; name: string; floor: string };

const withImg = <T extends { img: string }>(x: T): T => ({ ...x, img: asset(x.img) });

export const banners: Banner[] = raw.banners.map(withImg);
export const lucky: LuckyItem[] = (raw.lucky as LuckyItem[]).map(withImg);
export const topCollections: TopItem[] = raw.topCollections.map(withImg);

// "Топ подарков" on the source is the gift-only subset of the collections top
// (Telegram numbers/usernames are not gifts) plus two more gift collections.
export const topGifts: TopItem[] = [
  ...topCollections.filter((c) => !c.name.startsWith("Anonymous") && c.name !== "Telegram Usernames"),
  ...raw.topGiftsExtra.map(withImg),
];

export const topStickers: TopItem[] = raw.topStickers.map((x) => ({
  ...withImg(x),
  creatorImg: x.creatorImg ? asset(x.creatorImg) : undefined,
}));

export const auctions: Auction[] = (raw.auctions as Auction[]).map(withImg);

export const catalog: CatalogItem[] = raw.catalog.map((c) => ({ ...c, cover: asset(c.cover), avatar: asset(c.avatar) }));

export const demoAvatar = asset(raw.avatar);

export const faq = [
  {
    img: "/sites/getgems/faq/getgems.png",
    title: "Что такое Getgems?",
    paragraphs: [
      "Getgems.io — NFT-маркетплейс, работающий на блокчейне The Open Network.",
      "Чтобы начать пользоваться сайтом, нужно лишь авторизоваться с помощью вашего кошелька — и на этом всё. Покупайте и продавайте NFT, загружайте коллекции и NFT в блокчейн или просто любуйтесь творчеством художников и знакомьтесь с участниками нашего коммьюнити.",
      "Многовато новых незнакомых слов? Ответы на все вопросы о блокчейне и NFT мы собрали в нашем FAQ.",
    ],
  },
  {
    img: "/sites/getgems/faq/ton.png",
    title: "Что такое TON?",
    paragraphs: [
      "The Open Network — web3 блокчейн-экосистема нового поколения, созданная для того, чтобы сделать жизнь проще. Если вы NFT-художник или коллекционер, TON — идеальный инструмент для вас, благодаря высокой производительности и низким комиссиям за транзакции. А ещё TON не вредит экологии.",
      "TON придумали и разработали братья Дуровы, создатели мессенджера Telegram. Проект управляется и развивается силами TON Foundation. Это независимое сообщество крипто-энтузиастов со всего мира.",
      "У TON есть собственная валюта — Gram ($GRAM).",
    ],
  },
  {
    img: "/sites/getgems/faq/nft.png",
    title: "Что такое NFT?",
    paragraphs: [
      "NFT (Non-fungible token) — это невзаимозаменяемый токен, цифровой контракт, “маркер”, указывающий на то, кто владеет цифровым произведением, и на его создателя.",
      "Существует множество способов как можно применить эту технологию на практике. Например, художники создают digital-искусство и продают его. Это похоже на покупку стикеров или виртуальных подарков в интернете.",
      "Иногда авторы наделяют своё творчество дополнительной практической ценностью. Некоторые NFT работают как билет в закрытый клуб, некоторые могут быть каким-то ресурсом или скином в игре, другие работают как документ доказывающий право собственности.",
    ],
  },
  {
    img: "/sites/getgems/faq/wallet.png",
    title: "Что такое крипто-кошелёк?",
    paragraphs: [
      "Как и в реальной жизни, крипто-кошелек играет роль своеобразного привычного нам бумажника: в нём можно хранить свои GRAM и NFT, а также использовать его для операций — получать или отправлять GRAM.",
      "Кроме того, кошельки используются как способ взаимодействия с проектами на блокчейне. Например, чтобы авторизоваться в Getgems, минтить, покупать и продавать NFT, необходимо иметь кошелёк. Не волнуйтесь, мы не имеем доступа к вашим монетам, они в безопасности.",
      "Существует много разных кошельков для GRAM. Мы рекомендуем использовать Keeper или My Wallet.",
    ],
  },
  {
    img: "/sites/getgems/faq/purchase.png",
    title: "Как купить $GRAM?",
    paragraphs: ["Вы можете купить монеты $GRAM с помощью банковской карты в кошельках Keeper или My Wallet, а также на P2P Маркете в Walt."],
  },
  {
    img: "/sites/getgems/faq/questions.png",
    title: "Остались вопросы?",
    links: ["Как покупать NFT на Getgems?", "Как заминтить коллекцию или NFT на Getgems?", "Покупать NFT безопасно?"],
    paragraphs: ["Ещё больше ответов на вопрос можно найти в нашем FAQ."],
  },
] as const;

/** Every searchable collection shown anywhere on the page, de-duplicated by name. */
export const searchCollections = (() => {
  const seen = new Map<string, { name: string; img: string }>();
  for (const c of [...topCollections, ...topGifts, ...topStickers]) if (!seen.has(c.name)) seen.set(c.name, { name: c.name, img: c.img });
  for (const c of catalog) if (!seen.has(c.name)) seen.set(c.name, { name: c.name, img: c.avatar });
  return [...seen.values()];
})();

export const searchNfts = (() => {
  const seen = new Map<string, { name: string; img: string; col: string }>();
  for (const n of [...lucky, ...auctions]) if (!seen.has(n.name)) seen.set(n.name, { name: n.name, img: n.img, col: n.col });
  return [...seen.values()];
})();
