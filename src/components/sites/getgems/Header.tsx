"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { demoAvatar, searchCollections, searchNfts } from "./data";
import {
  BellIcon,
  BoxIcon,
  CartIcon,
  ChannelIcon,
  ChevronSmall,
  ClearIcon,
  CloseIcon,
  DealsIcon,
  GiftIcon,
  GithubIcon,
  LogoFull,
  LogoMark,
  MenuIcon,
  RaffleIcon,
  RateGemIcon,
  SearchIcon,
  TelegramIcon,
  TwitterIcon,
} from "./icons";
import { useAuth } from "./auth";
import { LoginModal } from "./LoginModal";
import { Segmented, SOURCE, Verified, useToast } from "./ui";
import s from "./getgems.module.css";

type Panel = "search" | "notifications" | "cart" | "menu" | null;

const NAV = [
  { label: "Подарки", href: "/gifts-collection", Icon: GiftIcon },
  { label: "Боксы", href: "/boxes", Icon: BoxIcon },
  { label: "Telegram", href: "/telegram", Icon: TelegramIcon },
  { label: "Сделки", href: "/create-deal", Icon: DealsIcon },
  { label: "Раффлы", href: "/nftraffles", Icon: RaffleIcon },
] as const;

function Empty({ title, text }: { title?: string; text: string }) {
  return (
    <div className={s.placeholder}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/sites/getgems/icons/gemmy_empty.png" alt="" width={140} height={140} />
      {title && <div className={s.placeholderTitle}>{title}</div>}
      <div className={s.placeholderText}>{text}</div>
    </div>
  );
}

function SearchPanel() {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"Коллекции" | "NFT">("Коллекции");
  const query = q.trim().toLowerCase();
  const results = useMemo(() => {
    if (!query) return [];
    const list = tab === "Коллекции" ? searchCollections : searchNfts;
    return list.filter((x) => x.name.toLowerCase().includes(query)).slice(0, 12);
  }, [query, tab]);

  return (
    <>
      <label className={s.searchField}>
        <SearchIcon width={20} height={20} />
        <input autoFocus placeholder="Поиск" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Поиск" />
        {q && (
          <button type="button" aria-label="Очистить" onClick={() => setQ("")} style={{ color: "var(--gg-text-3)" }}>
            <ClearIcon />
          </button>
        )}
      </label>
      {!query ? (
        <div style={{ paddingTop: 80 }}>
          <Empty title="Здесь будут результаты поиска" text="" />
        </div>
      ) : (
        <>
          <div style={{ margin: "12px 0 8px", display: "flex" }}>
            <div style={{ flex: 1, display: "flex" }}>
              <Segmented items={["Коллекции", "NFT"] as const} value={tab} onChange={setTab} />
            </div>
          </div>
          {results.length === 0 ? (
            <Empty text="Ничего не найдено" />
          ) : (
            <div>
              {results.map((r) => (
                <a key={r.name} className={s.resultRow} href={`${SOURCE}/search?query=${encodeURIComponent(r.name)}`} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.img} alt="" />
                  <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      {r.name}
                      {tab === "Коллекции" && <span style={{ color: "var(--gg-blue)", display: "flex" }}><Verified /></span>}
                    </span>
                    {"col" in r && <span className={s.topSub}>{(r as { col: string }).col}</span>}
                  </span>
                </a>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}

function MenuPanel({ toast, onClose }: { toast: (m: string) => void; onClose: () => void }) {
  const { user, openLogin, logout } = useAuth();
  const [promo, setPromo] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const login = () => {
    onClose();
    openLogin();
  };
  return (
    <>
      {user ? (
        <div className={s.menuProfile}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={demoAvatar} alt="" />
          <div>
            <div style={{ fontSize: 18, fontWeight: 600, lineHeight: "26px" }}>
              {user.address.slice(0, 6)}...{user.address.slice(-4)}
            </div>
            <div className={s.topSub}>Перейти в профиль</div>
          </div>
        </div>
      ) : (
        <button type="button" className={s.tgBtn} style={{ marginTop: 0 }} onClick={login}>
          <TelegramIcon width={22} height={22} />
          Войти через Telegram
        </button>
      )}
      {user && (
        <button type="button" className={s.menuItem} onClick={login}>
          <TelegramIcon /> Подключить Telegram
        </button>
      )}
      {user && promo && (
        <div className={s.menuProfile} style={{ flexDirection: "column", alignItems: "flex-start", gap: 8, background: "rgba(48,105,255,0.1)" }}>
          <div style={{ fontWeight: 600 }}>Получите короткий адрес на Getgems</div>
          <div className={s.placeholderText}>
            NFT-домены Getgems позволяют установить красивую и короткую ссылку на ваш профиль или коллекцию. Адреса от двух символов, цены от 0.5 GRAM
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <a className={s.smallPill} style={{ marginLeft: 0, background: "var(--gg-blue)", color: "#fff" }} href={`${SOURCE}/collection/EQDhlVq6cknyPk_SCGZUoXZRbZixNODfcBMCZ3wDfDWLFze7`} target="_blank" rel="noreferrer">
              Купить адрес
            </a>
            <button type="button" className={s.smallPill} style={{ marginLeft: 0 }} onClick={() => setPromo(false)}>
              Закрыть
            </button>
          </div>
        </div>
      )}
      {user && (
      <div className={s.menuSection}>
        <div className={s.menuCaption}>Баланс</div>
        <div className={s.balanceRow}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/sites/getgems/icons/gram.png" alt="" />
          <div>
            <div style={{ fontWeight: 600 }}>
              0 <span className={s.topSub}>· 0 $</span>
            </div>
            <div className={s.topSub}>GRAM</div>
          </div>
          <button type="button" className={s.smallPill} onClick={() => toast("Демо-версия: покупка GRAM отключена")}>
            + Купить GRAM
          </button>
        </div>
        <div className={s.balanceRow}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/sites/getgems/icons/gemcoin.png" alt="" />
          <div>
            <div style={{ fontWeight: 600 }}>0</div>
            <div className={s.topSub}>gems</div>
          </div>
        </div>
      </div>
      )}
      <div className={s.menuSection}>
        <button type="button" className={s.menuItem} onClick={() => setCreateOpen((v) => !v)} aria-expanded={createOpen}>
          Создать
          <span style={{ display: "flex", transform: createOpen ? "rotate(-90deg)" : "rotate(90deg)" }}>
            <ChevronSmall width={20} height={20} />
          </span>
        </button>
        {createOpen && (
          <div style={{ paddingLeft: 12 }}>
            <a className={s.menuItem} href={`${SOURCE}/create-collection`} target="_blank" rel="noreferrer">Коллекцию</a>
            <a className={s.menuItem} href={`${SOURCE}/create-nft`} target="_blank" rel="noreferrer">NFT</a>
          </div>
        )}
        <a className={s.menuItem} href={`${SOURCE}/faq`} target="_blank" rel="noreferrer">FAQ</a>
        <button type="button" className={s.menuItem} onClick={() => toast("В клоне доступен только русский язык")}>
          Язык <span>Русский</span>
        </button>
        <button type="button" className={s.menuItem} onClick={() => toast("В клоне доступна только тёмная тема")}>
          Тема оформления <span>Авто</span>
        </button>
        {user && (
          <button
            type="button"
            className={s.menuItem}
            onClick={() => {
              logout();
              onClose();
              toast("Вы вышли из демо-аккаунта");
            }}
          >
            Выйти
          </button>
        )}
      </div>
      <div className={s.menuSection}>
        <div className={s.menuCaption}>Сообщество</div>
        <div className={s.footerSocial}>
          <a className={s.socialBtn} href="https://t.me/getgemsrus" target="_blank" rel="noreferrer"><ChannelIcon width={20} height={20} /> Канал</a>
          <a className={s.socialBtn} href="https://twitter.com/getgemsdotio" target="_blank" rel="noreferrer"><TwitterIcon width={20} height={20} /> Twitter</a>
          <a className={s.socialBtn} href="https://github.com/getgems-io" target="_blank" rel="noreferrer"><GithubIcon width={20} height={20} /> GitHub</a>
        </div>
      </div>
    </>
  );
}

export function Header() {
  const { user, openLogin } = useAuth();
  const [panel, setPanel] = useState<Panel>(null);
  const [anchorRight, setAnchorRight] = useState(40);

  const [toastNode, toast] = useToast();

  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
    const onDown = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (!t.closest("[data-gg-popover]") && !t.closest("[data-gg-trigger]")) setPanel(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onDown);
    };
  }, [panel]);

  const toggle = (p: Exclude<Panel, null>) => {
    // Measured on the source: search and menu align with the page gutter,
    // notifications and cart end ~100px further left (under the bell/cart).
    setAnchorRight(p === "search" || p === "menu" ? 40 : 143);
    setPanel((cur) => (cur === p ? null : p));
  };

  const trigger = (p: Exclude<Panel, null>, label: string, Icon: typeof SearchIcon) => (
    <button
      type="button"
      data-gg-trigger
      aria-label={label}
      aria-expanded={panel === p}
      className={cn(s.iconBtn, panel === p && s.iconBtnActive)}
      onClick={() => toggle(p)}
    >
      <Icon />
    </button>
  );

  return (
    <>
      <header className={s.header}>
        <Link href="/" className={s.logo} aria-label="Getgems — на главную">
          <LogoFull className={s.logoFull} />
          <LogoMark className={s.logoMark} />
        </Link>
        <nav className={s.navTabs}>
          {NAV.map(({ label, href, Icon }) => (
            <a key={href} href={`${SOURCE}${href}`} target="_blank" rel="noreferrer" className={s.navBtn}>
              <Icon />
              <span>{label}</span>
            </a>
          ))}
        </nav>
        <div className={s.headerRight}>
          <div className={s.rate} title="Курс GRAM">
            <RateGemIcon />
            0,98 $
          </div>
          {trigger("search", "Поиск", SearchIcon)}
          {trigger("notifications", "Уведомления", BellIcon)}
          {trigger("cart", "Корзина", CartIcon)}
          {user ? (
            <button type="button" data-gg-trigger className={s.avatarBtn} aria-label="Профиль" onClick={() => toggle("menu")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={demoAvatar} alt="" />
            </button>
          ) : (
            <button type="button" className={s.loginBtn} onClick={openLogin}>
              <TelegramIcon />
              Войти
            </button>
          )}
          <button
            type="button"
            data-gg-trigger
            aria-label={panel === "menu" ? "Закрыть меню" : "Меню"}
            className={cn(s.iconBtn, panel === "menu" && s.iconBtnActive)}
            onClick={() => toggle("menu")}
          >
            {panel === "menu" ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </header>

      {panel && (
        <div data-gg-popover className={s.popover} style={{ right: anchorRight, width: panel === "notifications" ? 456 : 400 }} role="dialog" aria-label={panel}>
          {panel === "search" && <SearchPanel />}
          {panel === "notifications" && (
            <>
              <div className={s.popTitleRow}>
                <div className={s.popTitle}>Уведомления</div>
              </div>
              <Empty title="Ничего нет" text="Вы будете видеть обновления в вашем аккаунте и покупках здесь" />
            </>
          )}
          {panel === "cart" && (
            <>
              <div className={s.popTitleRow}>
                <div className={s.popTitle}>Корзина</div>
              </div>
              <Empty text="Тут пока ничего нет" />
            </>
          )}
          {panel === "menu" && <MenuPanel toast={toast} onClose={() => setPanel(null)} />}
        </div>
      )}
      <LoginModal />
      {toastNode}
    </>
  );
}
