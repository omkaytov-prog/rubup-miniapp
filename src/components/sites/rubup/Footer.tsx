import s from "./rubup.module.css";
import { links } from "./data";

export function Footer() {
  return (
    <footer className={s.footer}>
      <div className={s.container}>
        <div className={s.footTop}>
          <nav className={s.footNav} aria-label="Информация">
            <a href={links.terms}>Пользовательское соглашение</a>
            <a href={links.privacy}>Конфиденциальность</a>
            <a href={links.docs}>Документы</a>
            <a href={links.fair}>Честная игра</a>
          </nav>
          <a href={links.support} className={s.supportBtn}>
            <span aria-hidden>🎧</span> Поддержка
          </a>
        </div>
        <div className={s.footBottom}>
          <div className={s.footBrand}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/sites/rubup/logo.webp" alt="RubUP" />
            <span className={s.age}>18+</span>
            <span className={s.footTagline}>
              Открывай паки и улучшай подарки Telegram и скины CS2.
            </span>
          </div>
          <span className={s.copyright}>© 2026 RubUP</span>
        </div>
      </div>
    </footer>
  );
}

export function TabBar({ active = "games" }: { active?: "games" | "cases" }) {
  return (
    <nav className={s.tabbar} aria-label="Нижнее меню">
      <a href={links.home} className={active === "games" ? s.active : ""}>
        <span className={s.ti} aria-hidden>🎲</span>
        Игры
      </a>
      <a href={links.cases} className={active === "cases" ? s.active : ""}>
        <span className={s.ti} aria-hidden>🎁</span>
        Кейсы
      </a>
    </nav>
  );
}
