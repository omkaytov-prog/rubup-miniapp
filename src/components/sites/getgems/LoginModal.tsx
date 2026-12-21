"use client";

import { useEffect } from "react";
import { useAuth } from "./auth";
import { CloseIcon, LogoMark, TelegramIcon } from "./icons";
import { SOURCE } from "./ui";
import s from "./getgems.module.css";

/**
 * Demo "Войти через Telegram" dialog. No input fields: the main button only
 * flips the cosmetic demo session, and the secondary link opens the real
 * getgems.io where genuine Telegram authorization happens.
 */
export function LoginModal() {
  const { loginOpen, closeLogin, loginDemo } = useAuth();

  useEffect(() => {
    if (!loginOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeLogin();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [loginOpen, closeLogin]);

  if (!loginOpen) return null;

  return (
    <div className={s.modalBackdrop} onMouseDown={(e) => e.target === e.currentTarget && closeLogin()}>
      <div className={s.modal} role="dialog" aria-modal="true" aria-labelledby="gg-login-title">
        <button type="button" className={s.modalClose} aria-label="Закрыть" onClick={closeLogin}>
          <CloseIcon />
        </button>

        <div className={s.modalLogo}>
          <LogoMark width={40} height={40} />
        </div>
        <h2 id="gg-login-title" className={s.modalTitle}>
          Вход в Getgems
        </h2>
        <p className={s.modalText}>Войдите через Telegram, чтобы покупать, продавать и собирать NFT.</p>

        <button type="button" className={s.tgBtn} onClick={loginDemo}>
          <TelegramIcon width={22} height={22} />
          Войти через Telegram
        </button>

        <a className={s.modalSecondary} href={SOURCE} target="_blank" rel="noreferrer">
          Открыть настоящий getgems.io
        </a>

        <p className={s.modalNote}>
          Это учебная копия сайта. Вход здесь демонстрационный: никакие данные не запрашиваются и никуда не отправляются.
        </p>
      </div>
    </div>
  );
}
