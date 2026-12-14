import Link from "next/link";
import { LOGO, TG_SUPPORT } from "./asset";
import { Support } from "./icons";

export function Footer() {
  return (
    <footer className="footer footer--site-compact">
      <div className="site-footer">
        <nav className="site-footer__nav" aria-label="Информация">
          <Link className="site-footer__link" href="/rub/terms.html" aria-label="Пользовательское соглашение">Соглашение</Link>
          <Link className="site-footer__link" href="/rub/privacy.html">Конфиденциальность</Link>
          <Link className="site-footer__link" href="/rub/docs.html">Документы</Link>
          <Link className="site-footer__link" href="/fair">Честная игра</Link>
        </nav>
        <a className="site-footer__support" href={TG_SUPPORT} target="_blank" rel="noopener noreferrer">
          <Support />
          <span>Поддержка</span>
        </a>
        <div className="site-footer__meta">
          <Link className="site-footer__brand" href="/" aria-label="RubUP — на главную">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO} alt="RubUP" width={87} height={32} />
          </Link>
          <span className="site-footer__age">18+</span>
          <span className="site-footer__copy">© 2026 RubUP</span>
        </div>
        <p className="site-footer__description">Открывай паки и улучшай подарки Telegram и скины CS2.</p>
      </div>
    </footer>
  );
}
