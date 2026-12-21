import s from "./rubup.module.css";
import { liveWins, fmt } from "./data";

export function LiveWins() {
  return (
    <section className={s.section} aria-label="LIVE: последние выигрыши">
      <div className={s.container}>
        <div className={s.liveHead}>
          <h2 className={s.liveTitle}>
            <span className={s.live}>LIVE</span>
            <span className={s.dimtxt}>: последние выигрыши</span>
          </h2>
        </div>
        <div className={s.liveRow}>
          {liveWins.map((w, i) => (
            <a key={i} href={w.gameHref} className={s.winCard}>
              <span className={`${s.avatar} ${s[`t${w.avatarTone}`]}`}>
                {[...w.name.replace(/[^\p{L}\p{N}]/gu, "")][0] ?? "?"}
              </span>
              <span className={s.winInfo}>
                <span className={s.winName}>{w.name}</span>
                <span className={s.winAmount}>
                  {fmt(w.amount)} <span className={s.star}>★</span>
                </span>
              </span>
              {w.nft && (
                <span className={s.winNft}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.nft} alt={w.prize ?? ""} />
                </span>
              )}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
