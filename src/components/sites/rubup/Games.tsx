"use client";

import { useState } from "react";
import s from "./rubup.module.css";
import { games, genres, fmt } from "./data";

export function Games() {
  const [genre, setGenre] = useState<string>("all");
  const shown = genre === "all" ? games : games.filter((g) => g.genre === genre);

  return (
    <section className={s.section} aria-label="Игры">
      <div className={s.container}>
        <div className={s.sectionHead}>
          <h2 className={s.h2}>Игры</h2>
        </div>

        <div className={s.chips} role="group" aria-label="Жанры игр">
          {genres.map((gr) => (
            <button
              key={gr.id}
              type="button"
              className={`${s.chip} ${genre === gr.id ? s.chipActive : ""}`}
              onClick={() => setGenre(gr.id)}
              aria-pressed={genre === gr.id}
            >
              {gr.label}
            </button>
          ))}
        </div>

        <div className={s.gamesGrid} role="group" aria-label="Игры RubUP">
          {shown.map((g) => (
            <a key={g.id} href={g.href} className={s.gameCard} aria-label={`${g.name}: играть`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={s.cover} src={g.cover} alt="" loading="lazy" />
              <span className={s.scrim} aria-hidden />
              <span className={s.playBadge}>
                <span className={s.dot} />
                {fmt(g.players)} {g.players === 1 ? "играет" : "играют"}
              </span>
              {g.pvp && <span className={s.pvpBadge}>PvP</span>}
              <span className={s.gameMeta}>
                <span className={s.gameName}>{g.name}</span>
                <span className={s.gameSub}>{g.subtitle}</span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
