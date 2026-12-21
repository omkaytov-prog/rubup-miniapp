import s from "./rubup.module.css";
import { links } from "./data";

export function Hero() {
  return (
    <section className={s.hero} aria-label="Зимние события">
      {/* Winter tournament */}
      <a href={links.turnir} className={s.tournament}>
        <div className={s.scene} aria-hidden />
        <div className={s.garland} aria-hidden />
        <div className={s.snow} aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.mascot} src="/sites/rubup/mascot-pepe.webp" alt="" aria-hidden />
        <div className={s.content}>
          <h2 className={s.ttitle}>
            <span className={s.l1}>ЗИМНИЙ</span>
            <span className={s.l2}>ТУРНИР</span>
          </h2>
          <div className={s.tprize}>
            <b>3 000 NFT</b> на 3 млн <span style={{ color: "var(--gold)" }}>★</span>
          </div>
          <div className={s.tdate}>До 15 января</div>
          <span className={s.btnIce}>К турниру ›</span>
        </div>
      </a>

      {/* right column: two promo cards */}
      <div className={s.heroCol}>
        <a href={links.deposit} className={`${s.promo} ${s.promoGift}`}>
          <div className={s.promoTitle}>
            <span>Подарки</span>
            <span className={s.sub}>за пополнение</span>
          </div>
          <span className={s.promoBtn}>Пополнить ›</span>
          <div className={s.promoArt} aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.g1} src="/sites/rubup/models/gift-MoonPendant.webp" alt="" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.g2} src="/sites/rubup/models/big-ToyBear-snowman.webp" alt="" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.g3} src="/sites/rubup/models/gift-PerfumeBottle.webp" alt="" />
          </div>
        </a>

        <a href={links.advent} className={`${s.promo} ${s.promoAdvent}`}>
          <div className={s.promoTitle}>
            <span>Новогодний</span>
            <span>адвент</span>
          </div>
          <span className={s.promoBtn}>Открыть ›</span>
          <div className={s.advWindows} aria-hidden>
            <div className={s.advWin}>
              <span className={s.num}>18</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/sites/rubup/advent/12-18.webp" alt="" />
            </div>
            <div className={`${s.advWin} ${s.today}`}>
              <span className={s.num}>19</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/sites/rubup/advent/bauble.webp" alt="" />
              <span className={s.tag}>Сегодня</span>
            </div>
            <div className={s.advWin}>
              <span className={s.num}>20</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/sites/rubup/advent/12-20.webp" alt="" />
            </div>
          </div>
        </a>
      </div>
    </section>
  );
}
