import s from "./rubup.module.css";
import { liveWins, fmt } from "./data";

/**
 * LIVE strip — 1:1 with rubup.pro's `.lw` component:
 * a vertical "LIVE" tab on the left, then a horizontal, edge-faded
 * scroll track of win cards (NFT art + player + green payout + rarity base line).
 */
export function MiniLive() {
  return (
    <div className={s.lw} aria-label="LIVE: последние выигрыши">
      <div className={s.lwHead}>
        <p className={s.lwTitle}>
          <span className={s.lwDot} aria-hidden />
          <span className={s.lwLive}>LIVE</span>
        </p>
      </div>
      <div className={s.lwViewport}>
        <ul className={s.lwTrack}>
          {liveWins.map((w, i) => (
            <li key={i} className={s.lwCard}>
              <div className={`${s.lwA} ${s.press}`}>
                <span className={s.lwArt}>
                  {w.nft ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={w.nft} alt="" loading="lazy" />
                  ) : null}
                </span>
                <span className={s.lwTxt}>
                  <span className={s.lwWho}>
                    <span className={s.lwAva}>
                      <span className={`${s.avatar} ${s["t" + w.avatarTone]}`} aria-hidden>
                        {([...w.name.trim()][0] ?? "?").toUpperCase()}
                      </span>
                    </span>
                    <span className={s.lwNick}>{w.name}</span>
                  </span>
                  <span className={s.lwSum}>
                    {fmt(w.amount)}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className={s.lwSumStar} src="/sites/rubup/icons/star.svg" alt="" aria-hidden />
                  </span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
