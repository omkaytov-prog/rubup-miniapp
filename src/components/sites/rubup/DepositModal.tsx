"use client";

import { useEffect, useState } from "react";
import s from "./rubup.module.css";
import { payTabs, payMethods, depositBonuses, fmt, type PayTab } from "./data";

/**
 * "Пополнить баланс" bottom sheet. Visual only — every control gives press
 * feedback but performs no payment action (by request).
 */
export function DepositModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<PayTab>("rub");
  const [bonusKind, setBonusKind] = useState<Record<string, "Подарок" | "Скин">>({});

  // Lock background scroll while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className={s.overlay} onClick={onClose} role="dialog" aria-modal="true" aria-label="Пополнить баланс">
      <div className={s.sheet} onClick={(e) => e.stopPropagation()}>
        <div className={s.sheetGrab} />
        <div className={s.sheetHead}>
          <h2 className={s.sheetTitle}>Пополнить баланс</h2>
          <button type="button" className={s.sheetClose} onClick={onClose} aria-label="Закрыть">
            ✕
          </button>
        </div>

        {/* currency tabs — Рубли / Доллары / Крипта / Подарки (1:1 with the live wallet) */}
        <div className={s.payTabs} role="tablist">
          {payTabs.map((pt) => (
            <button
              key={pt.id}
              type="button"
              role="tab"
              aria-selected={tab === pt.id}
              className={`${s.payTab} ${tab === pt.id ? s.on : ""}`}
              onClick={() => setTab(pt.id)}
            >
              {pt.img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className={s.payTabIco} src={pt.img} alt="" aria-hidden />
              ) : (
                <span className={`${s.pi} ${s.usd}`}>{pt.glyph}</span>
              )}
              {pt.label}
            </button>
          ))}
        </div>

        <div className={s.methodList}>
          {payMethods[tab].map((m) => (
            <button key={m.id} type="button" className={`${s.methodTile} ${s.press}`}>
              {m.bonus ? <span className={s.plusBadge}>{m.bonus}</span> : null}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={`${s.methodIco} ${m.wordmark ? s.methodIcoWide : ""}`} src={m.img} alt="" aria-hidden />
              {!m.wordmark && (
                <span className={s.methodText}>
                  <span className={s.mn}>{m.name}</span>
                  {m.note ? <span className={s.mnote}>{m.note}</span> : null}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* bonuses */}
        <div className={s.bonusHead}>
          <h3 className={s.sheetSection}>Бонусы за пополнение</h3>
          <span className={s.qmark}>?</span>
          <div className={s.bonusArrows}>
            <button type="button" className={s.press} aria-label="Назад">‹</button>
            <button type="button" className={s.press} aria-label="Вперёд">›</button>
          </div>
        </div>
        <div className={s.bonusRow}>
          {depositBonuses.map((b) => {
            const sel = bonusKind[b.id] ?? b.kind;
            return (
              <div key={b.id} className={s.bonusCard}>
                <div className={s.bonusTabs}>
                  <span
                    className={`${s.bon} ${sel === "Подарок" ? s.sel : s.unsel}`}
                    onClick={() => setBonusKind((p) => ({ ...p, [b.id]: "Подарок" }))}
                  >
                    Подарок
                  </span>
                  <span
                    className={`${s.bon} ${sel === "Скин" ? s.sel : s.unsel}`}
                    onClick={() => setBonusKind((p) => ({ ...p, [b.id]: "Скин" }))}
                  >
                    Скин
                  </span>
                </div>
                <div className={s.bonusArt}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.cover} alt="" />
                </div>
                <div className={s.bonusFoot}>
                  <span className={s.bonusFrom}>Пополните от</span>
                  <span className={s.bonusAmt}>
                    {fmt(b.amount)}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className={s.bonusStar} src="/sites/rubup/icons/star.svg" alt="" aria-hidden />
                  </span>
                </div>
                <button type="button" className={`${s.bonusBtn} ${s.press}`}>Пополнить</button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
