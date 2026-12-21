import s from "./rubup.module.css";
import { links } from "./data";

export function Header({ online = "5 143" }: { online?: string }) {
  return (
    <header className={s.header}>
      <div className={`${s.container} ${s.headerInner}`}>
        <a href={links.home} className={s.brand} aria-label="RubUP — на главную">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/sites/rubup/logo.webp" alt="RubUP" />
        </a>
        <span className={s.onlinePill}>
          <span className={s.dot} />
          {online} <span className={s.dim}>онлайн</span>
        </span>

        <nav className={s.nav} aria-label="Основное меню">
          <a href={links.home} className={`${s.navItem} ${s.active}`}>
            <span className={s.navIcon} aria-hidden>🎲</span>
            Игры
          </a>
          <a href={links.cases} className={s.navItem}>
            <span className={s.navIcon} aria-hidden>🎁</span>
            Кейсы
            <span className={s.navFree}>Бесплатно</span>
          </a>
        </nav>

        {/* Logged-in state — no "Войти": the Telegram user is treated as signed in. */}
        <a href={links.home} className={s.topupBtn} style={{ textDecoration: "none" }}>
          <span className={s.topupLabel}>Пополнить</span>
        </a>
        <span className={s.avatar36} aria-label="Профиль">
          <span className={s.avInit}>R</span>
        </span>
      </div>
    </header>
  );
}
