"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { asset } from "../asset";
import { ChevronLeft, ChevronRight } from "../icons";
import { openDeposit } from "../DepositSheet";

const modes = (p: string) => asset(`assets/img/${p}`);
const nft = (p: string) => asset(`assets/nft/models/${p}.webp`);

type Slide = { key: string; label: string; onlyMobile?: boolean; onlyDesktop?: boolean; render: () => ReactNode };

function Scene({ img, cls }: { img: string; cls: string }) {
  return (
    <div className="hp__art">
      <picture className={`hp-scene ${cls}`}>
        <img className="hp-art__scene" src={img} alt="" width={640} height={480} draggable={false} />
      </picture>
    </div>
  );
}

function Btn({ href, children, deposit }: { href: string; children: ReactNode; deposit?: boolean }) {
  if (deposit) {
    return (
      <button type="button" className="btn hp__btn hp__btn--deposit" onClick={openDeposit}>
        <span>{children}</span>
        <ChevronRight />
      </button>
    );
  }
  return (
    <Link className="btn hp__btn" href={href}>
      <span>{children}</span>
      <ChevronRight />
    </Link>
  );
}

export function TicketScene() {
  return (
    <div className="hx-scene" aria-hidden>
      <i className="hx-rays" />
      <i className="hx-core" />
      {/* eslint-disable @next/next/no-img-element */}
      <img className="hx-sat hx-sat--back hx-sat--flip hx-sat--cat1" src={nft("ScaredCat/meowdas")} alt="" />
      <img className="hx-sat hx-sat--back hx-sat--cat2" src={nft("ScaredCat/vapurr")} alt="" />
      <i className="hx-floor" />
      <span className="hx-stand"><i className="hx-stand__side" /><i className="hx-stand__band" /><i className="hx-stand__top" /></span>
      <span className="hx-main">
        <img className="hx-main__pepe" src={nft("PlushPepe/sunset")} alt="" />
        <i className="hx-lid hx-lid--l" />
        <i className="hx-lid hx-lid--r" />
        <img className="hx-main__gl" src={nft("DurovsGlasses/lovestruck")} alt="" />
      </span>
      <img className="hx-sat hx-sat--near hx-sat--gl1" src={nft("DurovsGlasses/finishline")} alt="" />
      <img className="hx-sat hx-sat--near hx-sat--gl2" src={nft("DurovsGlasses/theseeker")} alt="" />
      {/* eslint-enable @next/next/no-img-element */}
      <i className="hx-spark hx-spark--1" />
      <i className="hx-spark hx-spark--2" />
      <i className="hx-spark hx-spark--3" />
      <i className="hx-spark hx-spark--4" />
    </div>
  );
}

const SLIDES: Slide[] = [
  {
    key: "topup",
    label: "Подарок за пополнение каждый день",
    render: () => (
      <>
        <div className="hp__bg" />
        <Scene img={modes("modes0929/topup-640-14e19c3ae1d4.webp")} cls="hp-scene--topup" />
        <div className="hp__body">
          <p className="hp__big hp__big--topup"><span className="hp__big-in">Подарок</span></p>
          <h2 className="hp__title">
            <span className="sr-only">Подарок за пополнение каждый день.</span>
            <span className="hp__line" aria-hidden>за пополнение</span>
          </h2>
          <div className="hp__actions"><Btn href="/wallet" deposit>Пополнить</Btn></div>
        </div>
      </>
    ),
  },
  {
    key: "tournament",
    label: "Розыгрыш 500 NFT, призы на 1 900 000 ₽",
    render: () => (
      <div className="hx-banner">
        <i className="hx-shade" aria-hidden />
        <TicketScene />
        <div className="hx-body">
          <h2 className="hx-title">
            <span className="sr-only">Розыгрыш 500 NFT, призы на 1&nbsp;900&nbsp;000&nbsp;₽.</span>
            <span className="hx-t1" aria-hidden>Розыгрыш</span>
            <span className="hx-t2" aria-hidden>500&nbsp;NFT</span>
          </h2>
          <p className="hx-pool" aria-hidden>Призы на <b>1&nbsp;900&nbsp;000&nbsp;₽</b></p>
          <div className="hx-actions"><Btn href="/tournaments">Открыть</Btn></div>
        </div>
      </div>
    ),
  },
  {
    key: "cases",
    label: "Кейсы с подарками Telegram",
    render: () => (
      <>
        <div className="hp__bg" />
        <Scene img={modes("modes0928/cases-640-fb1c15bcf420.webp")} cls="hp-scene--cases" />
        <div className="hp__body">
          <p className="hp__big hp__big--cases"><span className="hp__big-in">Кейсы</span></p>
          <h2 className="hp__title">
            <span className="sr-only">Кейсы с подарками Telegram.</span>
            <span className="hp__line hp__line--long" aria-hidden>с подарками Telegram</span>
            <span className="hp__line hp__line--short" aria-hidden>с подарками</span>
          </h2>
          <div className="hp__actions"><Btn href="/cases">Открыть</Btn></div>
        </div>
      </>
    ),
  },
  {
    key: "cashback",
    label: "Кэшбек до 9 % каждую пятницу",
    onlyMobile: true,
    render: () => (
      <>
        <div className="hp__bg" />
        <Scene img={modes("modes0929/cashback-640-cc5895ca35d3.webp")} cls="hp-scene--cashback" />
        <div className="hp__body">
          <p className="hp__big hp__big--cashback"><span className="hp__soft">до</span>9&nbsp;%</p>
          <h2 className="hp__title">
            <span className="sr-only">Кэшбек до 9 % каждую пятницу.</span>
            <span className="hp__line hp__line--short" aria-hidden>Кэшбек по пятницам</span>
          </h2>
          <div className="hp__actions"><Btn href="/vip?tab=cashback">Подробнее</Btn></div>
        </div>
      </>
    ),
  },
];

const DUR = 7000;

export function Hero() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023.98px)");
    const on = () => setMobile(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const slides = SLIDES.filter((s) => (mobile ? !s.onlyDesktop : !s.onlyMobile));
  const n = slides.length;
  const [rawCur, setCur] = useState(0);
  const cur = rawCur < n ? rawCur : 0;
  const [dir, setDir] = useState(1);
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0);
  const touch = useRef<number | null>(null);

  const go = useCallback(
    (i: number, d?: number) => {
      setDir(d ?? (i > cur ? 1 : -1));
      setCur(((i % n) + n) % n);
      setTick((t) => t + 1);
    },
    [cur, n],
  );

  useEffect(() => {
    if (paused) return;
    const t = window.setTimeout(() => go(cur + 1, 1), DUR);
    return () => window.clearTimeout(t);
  }, [cur, paused, go, tick]);

  const pos = (i: number) => {
    if (i === cur) return 0;
    if (i === (cur + 1) % n) return 1;
    if (i === (cur - 1 + n) % n) return -1;
    return dir > 0 ? 1 : -1;
  };

  return (
    <section
      className={`hp hp--board${paused ? " is-paused" : ""}`}
      aria-label="Главные акции"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      }}
      style={{ ["--hp-dur" as string]: `${DUR}ms` }}
    >
      <div className="hp__viewport">
        <button type="button" className="hp__nav hp__nav--prev" aria-label="Предыдущий слайд" onClick={() => go(cur - 1, -1)}><ChevronLeft /></button>
        <button type="button" className="hp__nav hp__nav--next" aria-label="Следующий слайд" onClick={() => go(cur + 1, 1)}><ChevronRight size={20} /></button>
        <div className="hp__slides">
          {slides.map((s, i) => {
            const p = pos(i);
            return (
              <div
                key={s.key}
                className={`hp__slide hp__slide--${s.key}${s.key === "tournament" ? " hp__slide--ticket" : " hp__slide--scene"}${i === cur ? " is-active" : ""}`}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} из ${n}: ${s.label}`}
                aria-hidden={i !== cur}
                inert={i !== cur}
                style={{ ["--hp-x" as string]: p, zIndex: i === cur ? 2 : Math.abs(p) === 1 && p === dir ? 1 : 0 }}
              >
                {s.render()}
              </div>
            );
          })}
        </div>
        <div className="hp__ctl">
          <div className="hp__dots" role="group" aria-label="Выбор слайда">
            {slides.map((s, i) => (
              <button
                key={s.key + tick * (i === cur ? 1 : 0)}
                type="button"
                className={`hp__dot${i === cur ? " is-cur" : ""}${i < cur ? " is-done" : ""}`}
                aria-label={`Слайд ${i + 1} из ${n}: ${s.label}`}
                onClick={() => go(i)}
              >
                <span className="hp__dot-bar"><span className="hp__dot-fill" /></span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
