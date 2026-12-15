"use client";

import { fmt } from "./format";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { avatarColors, liveWins, type LiveWin } from "./data/live";
import { Pause, Play, Star } from "./icons";


function Card({ w, fresh }: { w: LiveWin; fresh: boolean }) {
  const initial = (Array.from(w.nick.trim())[0] ?? "?").toUpperCase();
  return (
    <li className={`lw-card is-r${w.rarity}${w.imgs.length > 1 ? " is-multi" : ""}${fresh ? " is-new" : ""}`}>
      <Link className="lw-card__a" href={w.href} aria-label={`${w.nick}: ${fmt(w.sum)} звёзд в игре «${w.game}»`}>
        <span className={`lw-card__art${w.isGame ? " is-game" : ""}${w.imgs.length > 1 ? " is-multi" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={w.imgs[0]} alt="" loading="lazy" draggable={false} />
        </span>
        <span className="lw-card__txt">
          <span className="lw-card__who">
            {w.imgs.length > 1 && <span className="lw-card__x">×{w.imgs.length}</span>}
            <span className="lw-card__ava">
              <span className="avatar avatar--round" style={{ background: avatarColors[(w.avatar - 1) % avatarColors.length] }}>{initial}</span>
            </span>
            <span className="lw-card__nick">{w.nick}</span>
          </span>
          <b className="lw-card__sum">{fmt(w.sum)}<Star /></b>
        </span>
      </Link>
    </li>
  );
}

type Item = { id: number; w: LiveWin };
const SIZE = 24;

/**
 * "LIVE: последние выигрыши": new wins slide in at the start of the strip every few seconds
 * (the source keeps 24 cards). The button pauses the feed.
 */
export function LiveFeed({ className = "" }: { className?: string }) {
  const [running, setRunning] = useState(true);
  const [feed, setFeed] = useState<{ items: Item[]; fresh: number }>(() => ({ items: liveWins.slice(0, SIZE).map((w, i) => ({ id: i, w })), fresh: -1 }));
  const next = useRef(SIZE);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      const id = next.current++;
      const src = liveWins[id % liveWins.length];
      setFeed((f) => ({ items: [{ id, w: src }, ...f.items].slice(0, SIZE), fresh: id }));
    }, 2600);
    return () => window.clearInterval(t);
  }, [running]);

  return (
    <section className={`lw ${className}`}>
      <div className="lw__head">
        <h2 className="lw__title">
          <span className="lw__dot" aria-hidden />
          <span className="lw__live">LIVE</span>
          <span className="sr-only">: последние выигрыши</span>
        </h2>
      </div>
      <button
        type="button"
        className="lw__toggle"
        aria-label={running ? "Остановить ленту выигрышей" : "Запустить ленту выигрышей"}
        onClick={() => setRunning((v) => !v)}
      >
        {running ? <Pause /> : <Play />}
      </button>
      <div className="lw__viewport">
        <ul className="lw__track list-reset">
          {feed.items.map((it) => <Card key={it.id} w={it.w} fresh={it.id === feed.fresh} />)}
        </ul>
      </div>
    </section>
  );
}
