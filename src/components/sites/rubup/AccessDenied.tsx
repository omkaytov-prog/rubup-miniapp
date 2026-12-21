"use client";

// Экран для не-владельца: показывается, когда запор включён (задан
// RUBUP_OWNER_ID) и Telegram-пользователь — не из allow-list.

import s from "./rubup.module.css";

export function AccessDenied() {
  return (
    <div className={s.gateDenied}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={s.gateLogo} src="/sites/rubup/logo.webp" alt="RubUP" />
      <h1 className={s.gateTitle}>Доступ ограничен</h1>
      <p className={s.gateText}>
        Это приватный инструмент владельца. Вход открыт только с его аккаунта.
      </p>
    </div>
  );
}
