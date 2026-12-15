"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { asset } from "./asset";
import { fmt } from "./format";
import { ChevronLeft } from "./icons";

/**
 * "Пополнить баланс" sheet with the source's payment methods.
 * Only SberPay leads further, to the "any amount" top-up screen. Nothing is charged in this copy:
 * the final button shows a note instead of creating a payment.
 */

export const DEPOSIT_EVENT = "rb:deposit";
export const openDeposit = () => window.dispatchEvent(new Event(DEPOSIT_EVENT));

const pay = (f: string) => asset(`assets/img/pay1001/${f}`);

type Method = { id: string; title: string; time: string; logo: string; wide?: boolean; round?: boolean };

const M: Record<string, Method> = {
  sbp: { id: "sbp", title: "СБП", time: "после подтверждения оплаты", logo: pay("sbp.svg") },
  sberpay: { id: "sberpay", title: "SberPay", time: "QR в приложении Сбера", logo: pay("sberpay-wide.svg"), wide: true },
  fpvtb: { id: "fpvtb", title: "ВТБ", time: "QR в приложении ВТБ", logo: pay("vtb.svg") },
  fpgpb: { id: "fpgpb", title: "Газпромбанк", time: "QR в приложении Газпромбанка", logo: pay("gpb.svg") },
  fpalfa: { id: "fpalfa", title: "Альфа-Банк", time: "QR в приложении Альфы", logo: pay("alfa.svg") },
  fpozon: { id: "fpozon", title: "Озон Банк", time: "QR в приложении Озон Банка", logo: pay("ozon.svg") },
  nltb: { id: "nltb", title: "Т-Банк", time: "после подтверждения оплаты", logo: pay("tbank.svg") },
  kfg: { id: "kfg", title: "Подарочная карта", time: "сразу после ввода кода", logo: pay("card.svg") },
  dmcard: { id: "dmcard", title: "Gift Card", time: "сразу после ввода кода", logo: pay("card.svg") },
  usdt: { id: "usdt", title: "USDT", time: "после подтверждения сети", logo: pay("usdt.svg") },
  ton: { id: "ton", title: "GRAM", time: "после подтверждения сети", logo: pay("gram1022.svg") },
  xrocket: { id: "xrocket", title: "xRocket", time: "после оплаты в боте", logo: asset("assets/img/payments1001/xrocket.jpg"), round: true },
  cryptobot: { id: "cryptobot", title: "Crypto Bot", time: "после оплаты в боте", logo: asset("assets/img/payments1001/cryptobot.jpg"), round: true },
  stars: { id: "stars", title: "Звезды", time: "сразу после оплаты", logo: pay("stars.svg") },
  gift: { id: "gift", title: "Подарками", time: "после приема подарка", logo: pay("telegram-gift.webp") },
  skins: { id: "skins", title: "Скины CS2", time: "зачисление через 8 дней", logo: pay("cs2karambit1028.webp") },
  sbpguide: { id: "sbpguide", title: "СБП через Stars", time: "Инструкция покупки Stars", logo: pay("sbpgift1024b.svg") },
};

type Group = { id: string; title: string; methods: string[]; a: string; b: string };

const GROUPS: Group[] = [
  { id: "rub", title: "Рубли", methods: ["sbp", "sberpay", "fpvtb", "fpgpb", "fpalfa", "fpozon", "nltb", "kfg"], a: "#26c6a0", b: "#7963ee" },
  { id: "card", title: "Картой", methods: ["dmcard"], a: "#5b74fe", b: "#7b5cf0" },
  { id: "crypto", title: "Криптовалюта", methods: ["usdt", "ton", "xrocket", "cryptobot"], a: "#2fa3e8", b: "#5b74fe" },
  { id: "stars", title: "Stars", methods: ["stars"], a: "#f5b73b", b: "#f08a3c" },
  { id: "telegram", title: "Telegram и CS2", methods: ["gift", "skins", "sbpguide"], a: "#2ca8d8", b: "#8a5cf0" },
];

const PRESETS = [500, 1000, 2500, 5000];

function Logo({ m, size }: { m: Method; size: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={`ds-logo${m.wide ? " ds-logo--sberpay" : ""}${m.round ? " ds-logo--round" : ""}`}
      src={m.logo}
      alt=""
      width={m.wide ? Math.round(size * 1.45) : size}
      height={size}
      draggable={false}
    />
  );
}

export function DepositSheet() {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<"choose" | "topup">("choose");
  const [group, setGroup] = useState("rub");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const on = () => {
      setStage("choose");
      setNote("");
      setSent(false);
      setOpen(true);
    };
    window.addEventListener(DEPOSIT_EVENT, on);
    return () => window.removeEventListener(DEPOSIT_EVENT, on);
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const g = GROUPS.find((x) => x.id === group) ?? GROUPS[0];
  const sber = M.sberpay;
  const num = Number(amount.replace(/\D/g, "")) || 0;

  const pick = (id: string) => {
    if (id === "sberpay") {
      setStage("topup");
      setNote("");
      setSent(false);
      return;
    }
    setNote(`«${M[id].title}» в этой копии не подключен. Откройте SberPay.`);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!num) return;
    setSent(true);
  };

  return (
    <dialog
      ref={ref}
      className={`modal ds-sheet dsx${stage === "topup" ? " is-topup" : ""}`}
      aria-labelledby="dsx-title"
      onClose={() => setOpen(false)}
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="modal__panel">
        <div className="modal__head">
          <span className="ds-handle" aria-hidden />
          {stage === "topup" && (
            <button type="button" className="ds-head-back" aria-label="Все способы" onClick={() => setStage("choose")}>
              <ChevronLeft />
            </button>
          )}
          <h2 className="modal__title" id="dsx-title">{stage === "topup" ? "Пополнение баланса" : "Пополнить баланс"}</h2>
          <button type="button" className="dsx-close" aria-label="Закрыть" onClick={() => setOpen(false)}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          </button>
        </div>

        <div className="modal__body">
          {stage === "choose" ? (
            <div className="ds-site-picker" data-deposit-stage="choose">
              <div className="ds-categories ds-site-groups" role="group" aria-label="Способ оплаты">
                {GROUPS.map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    aria-pressed={x.id === group}
                    style={{ ["--ds-a" as string]: x.a, ["--ds-b" as string]: x.b }}
                    onClick={() => {
                      setGroup(x.id);
                      setNote("");
                    }}
                  >
                    <span className="ds-category-art" aria-hidden>
                      {x.methods.slice(0, x.id === "rub" ? 2 : 3).map((id) => <Logo key={id} m={M[id]} size={24} />)}
                    </span>
                    <span className="dsx-cat__t">{x.title}</span>
                  </button>
                ))}
              </div>

              <ul className="dsx-methods list-reset" aria-label={g.title}>
                {g.methods.map((id) => {
                  const m = M[id];
                  return (
                    <li key={id}>
                      <button type="button" className={`dsx-method${id === "sberpay" ? " is-live" : ""}`} onClick={() => pick(id)}>
                        <span className="dsx-method__logo"><Logo m={m} size={40} /></span>
                        <span className="dsx-method__txt">
                          <span className="dsx-method__name">{m.title}</span>
                          <span className="dsx-method__time">{m.time}</span>
                        </span>
                        <svg className="dsx-method__chev" viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {note && <p className="dsx-note" role="status">{note}</p>}
            </div>
          ) : (
            <div className="rub-topup">
              <form className="rub-topup__form" onSubmit={submit} noValidate>
                <div className="rub-topup__methods">
                  <button type="button" className="rub-topup__method" aria-pressed="true" data-topup-method="sberpay">
                    <Logo m={sber} size={21} />
                    <span>SberPay</span>
                  </button>
                </div>

                <div className="rub-topup__amount w-amount">
                  <label className="rub-topup__label" htmlFor="dsx-amount">Сумма пополнения</label>
                  <div className={`rub-topup__input${sent && !num ? " is-invalid" : ""}`}>
                    <input
                      id="dsx-amount"
                      className="w-input__el"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="0"
                      value={amount ? fmt(num) : ""}
                      onChange={(e) => {
                        setAmount(e.target.value.replace(/\D/g, "").slice(0, 9));
                        setSent(false);
                      }}
                      autoFocus
                    />
                    <span className="dsx-cur" aria-hidden>₽</span>
                  </div>
                  <p className="rub-topup__amount-note dsx-hint">Пополнение на любую сумму · QR в приложении Сбера</p>
                </div>

                <div className="rub-topup__presets w-presets">
                  {PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`preset${num === p ? " is-on" : ""}`}
                      onClick={() => {
                        setAmount(String(p));
                        setSent(false);
                      }}
                    >
                      {fmt(p)}&nbsp;₽
                    </button>
                  ))}
                </div>

                <div className="rub-topup__summary">
                  <button type="submit" className="btn btn--primary dsx-cta" disabled={!num}>
                    {num ? `Получить QR на ${fmt(num)} ₽` : "Получить QR"}
                  </button>
                  {sent && num > 0 && (
                    <p className="dsx-note" role="status">
                      Это учебная копия сайта: оплата отключена, QR не создается и деньги не списываются.
                    </p>
                  )}
                  <p className="rub-topup__payment-status">Оплата по QR в приложении Сбера, зачисление сразу после оплаты</p>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
