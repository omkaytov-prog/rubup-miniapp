import Link from "next/link";
import { asset } from "../asset";
import { games, playing, type Game } from "../data/games";

const modes = (p: string) => asset(`assets/img/modes0929/${p}`);

type Tile = { key: string; href: string; img: string; big?: React.ReactNode; title: React.ReactNode; btn: string; plain?: boolean };

const TILES: Tile[] = [
  { key: "cashback", href: "/vip?tab=cashback", img: modes("cashback-640-cc5895ca35d3.webp"), big: <><span className="hpb-tile__soft">до</span>9&nbsp;%</>, title: "Кэшбек по пятницам", btn: "Подробнее" },
  { key: "friends", href: "/friends", img: modes("friends-640-c58fefdd0d65.webp"), big: "Друзья", title: "Приглашайте друзей", btn: "Пригласить" },
  { key: "vip", href: "/vip", img: modes("vip-640-bc45f0ac1646.webp"), big: <><span className="hpb-tile__soft">до</span>50&nbsp;%</>, title: <>Рейкбек в <span className="hpb-tile__nw">VIP-клубе</span></>, btn: "Подробнее" },
  { key: "fair", href: "/fair", img: modes("fair-640-75143890b207.webp"), title: "Честная игра", btn: "Проверить", plain: true },
];

export function PromoTiles() {
  return (
    <ul className="hpb__tiles list-reset">
      {TILES.map((t) => (
        <li className="hpb__cell" key={t.key}>
          <Link className={`hpb-tile hpb-tile--${t.key}${t.plain ? " hpb-tile--plain" : ""}`} href={t.href}>
            <span className="hpb-tile__art" aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.img} alt="" width={640} height={480} draggable={false} />
            </span>
            <span className="hpb-tile__body">
              {t.big && <span className="hpb-tile__big">{t.big}</span>}
              <span className="hpb-tile__t">{t.title}</span>
              <span className="hpb-tile__btn">{t.btn}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function GameCard({ g }: { g: Game }) {
  return (
    <Link className="game-card" href={g.href} aria-label={`${g.title}: играть`} style={{ ["--gc" as string]: g.color }}>
      <span className="game-card__art" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="game-card__bg" src={g.bg} alt="" width={540} height={720} draggable={false} />
        {g.hero && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="game-card__hero" src={g.hero} alt="" width={540} height={720} draggable={false} />
        )}
      </span>
      {g.pvp && <span className="game-card__badge game-card__badge--pvp">PvP</span>}
      <span className="game-card__online" aria-hidden>{playing(g.online)}</span>
      <span className="game-card__body" aria-hidden>
        <span className="game-card__title">{g.title}</span>
      </span>
    </Link>
  );
}

export function GamesSection() {
  return (
    <section className="hm-games">
      <div className="hm-head">
        <h2 className="hm-head__t">Игры</h2>
      </div>
      <div className="game-grid" aria-label="Игры RubUP">
        {games.map((g) => <GameCard key={g.id} g={g} />)}
      </div>
    </section>
  );
}
