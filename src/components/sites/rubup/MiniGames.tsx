import s from "./rubup.module.css";
import { games, fmt } from "./data";

/** Games grid for the Mini App: two big columns, "N играют" badge, cover art only.
    Cards stay in-app (no navigation to @rubup). */
export function MiniGames() {
  return (
    <div className={s.gamesGrid2}>
      {games.map((g) => (
        <div key={g.id} className={`${s.gameCard2} ${s.press}`} role="button" tabIndex={0}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.gameCover2} src={g.cover} alt={g.name} loading="lazy" />
          <span className={s.playersBadge}>
            <span className={s.pdot} aria-hidden /> {fmt(g.players)} играют
          </span>
          {g.pvp ? <span className={s.pvpBadge}>PvP</span> : null}
        </div>
      ))}
    </div>
  );
}
