import type { Metadata } from "next";
import s from "@/components/sites/rubup/rubup.module.css";
import { Header } from "@/components/sites/rubup/Header";
import { Footer, TabBar } from "@/components/sites/rubup/Footer";
import { links } from "@/components/sites/rubup/data";

export const metadata: Metadata = {
  title: "Пополнение — RubUP",
  description: "Пополнение баланса RubUP (демонстрационная страница).",
};

const methods = [
  { icon: "⭐", name: "Telegram Stars", note: "Мгновенно" },
  { icon: "💎", name: "TON", note: "Крипто-кошелёк" },
  { icon: "₮", name: "USDT", note: "TRC-20 / TON" },
  { icon: "💳", name: "Банковская карта", note: "RUB" },
];

const amounts = [250, 500, 1000, 2500];

export default function RubupDeposit() {
  return (
    <div className={s.root}>
      <Header />
      <main className={s.main}>
        <div className={s.container}>
          <div className={s.depWrap}>
            <div className={s.depCard}>
              <div className={s.depHead}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={s.pepe} src="/sites/rubup/mascot-pepe.webp" alt="" aria-hidden />
                <h1 className={s.depTitle}>Пополнение</h1>
                <p className={s.depSubtitle}>
                  Пополни баланс и получай подарки за пополнение.
                </p>
              </div>

              <div className={s.depBody}>
                <div className={s.depLabel}>Способ оплаты</div>
                <div className={s.methodGrid}>
                  {methods.map((m) => (
                    <div className={s.method} key={m.name} aria-disabled>
                      <span className={s.methodIcon} aria-hidden>{m.icon}</span>
                      <span>
                        <span className={s.mname} style={{ display: "block" }}>{m.name}</span>
                        <span className={s.mnote}>{m.note}</span>
                      </span>
                    </div>
                  ))}
                </div>

                <div className={s.depLabel} style={{ marginTop: 20 }}>Сумма</div>
                <div className={s.amountRow}>
                  {amounts.map((a, i) => (
                    <div className={`${s.amountBtn} ${i === 1 ? s.sel : ""}`} key={a} aria-disabled>
                      {a} <span className={s.star}>★</span>
                    </div>
                  ))}
                </div>

                <div className={s.inputField} aria-disabled>
                  Своя сумма
                  <span className={s.cur}>★</span>
                </div>

                <button type="button" className={`${s.depCta} ${s.disabled}`} disabled>
                  Пополнение недоступно
                </button>

                {/* Requested: visible "unavailable" notice in RubUP style */}
                <div className={s.notice} role="note">
                  <span className={s.noticeIcon} aria-hidden>i</span>
                  <span className={s.noticeText}>
                    <b>Пополнение временно недоступно.</b> Это демонстрационная (визуальная)
                    копия страницы пополнения RubUP — приём платежей здесь отключён. Форма
                    и кнопки показаны только для оформления и не выполняют никаких операций.
                  </span>
                </div>

                <a href={links.home} className={s.backLink}>‹ На главную</a>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
      <TabBar active="games" />
    </div>
  );
}
