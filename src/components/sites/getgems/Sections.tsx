"use client";

/* eslint-disable @next/next/no-img-element -- images are local static copies at fixed sizes */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { auctions, banners, catalog, faq, lucky, type TopItem } from "./data";
import { ArrowUpRight, ChevronSmall, CloverIcon, DotsIcon, FireIcon, HammerIcon, HeartFilledIcon, HeartIcon } from "./icons";
import { Coin, HScroll, Price, SectionHeader, Segmented, SOURCE, Verified } from "./ui";
import s from "./getgems.module.css";

const ext = { target: "_blank", rel: "noreferrer" } as const;

/* ---------------- Banners ---------------- */
export function Banners() {
  return (
    <section className={cn(s.container, s.banners)}>
      <HScroll arrowHeight={300}>
        {banners.map((b) => (
          <a key={b.title} href={`${SOURCE}${b.href}`} {...ext} className={s.bannerSlide}>
            <div className={s.bannerMedia}>
              <img src={b.img} alt={b.title} width={300} height={300} />
            </div>
            <div className={s.bannerInfo}>
              <div className={s.bannerTitle}>{b.title}</div>
              <div className={s.bannerDesc}>{b.desc}</div>
            </div>
          </a>
        ))}
      </HScroll>
    </section>
  );
}

/* ---------------- Lucky Buys (auto-scrolling strip) ---------------- */
const SPEED = 100; // px per second, measured on the source

export function LuckyBuys() {
  const track = useRef<HTMLDivElement>(null);
  const paused = useRef(false);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(now - last, 100) / 1000;
      last = now;
      if (!paused.current) {
        x -= SPEED * dt;
        const half = el.scrollWidth / 2;
        if (-x >= half) x += half;
        el.style.transform = `translate3d(${x}px,0,0)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const items = [...lucky, ...lucky];
  return (
    <section className={cn(s.container, s.lucky)}>
      <SectionHeader
        title="Lucky Buys"
        tip="Lucky Buy — покупка NFT по сниженной цене с шансом. Множитель показывает, во сколько раз цена ниже обычной."
      />
      <div className={s.marquee} onMouseEnter={() => (paused.current = true)} onMouseLeave={() => (paused.current = false)}>
        <div ref={track} className={s.marqueeTrack}>
          {items.map((n, i) => (
            <a key={i} href={`${SOURCE}/gifts-collection`} {...ext} className={s.nftCard} aria-hidden={i >= lucky.length}>
              <div className={s.nftMedia}>
                <img src={n.img} alt={n.name} loading="lazy" />
                <div className={s.nftOverlay}>
                  <span className={s.overlayBtn}>Посмотреть NFT</span>
                </div>
              </div>
              <div className={s.nftBottom}>
                <div className={s.nftCol}>
                  {n.col} <Verified />
                </div>
                <div className={s.nftName}>{n.name}</div>
                <div className={s.priceLine}>
                  <span className={cn(s.badge, n.tone === "green" ? s.badgeGreen : n.tone === "purple" ? s.badgePurple : s.badgeGray)}>{n.badge}</span>
                  <Price value={n.price} />
                  <span className={s.strike}>{n.strike}</span>
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
      <div className={s.centerRow} style={{ marginTop: 21 }}>
        <a href={`${SOURCE}/gifts-collection`} {...ext} className={cn(s.outlineBtn, s.luckyBtn)}>
          <CloverIcon width={20} height={20} />
          Показать NFT для Lucky Buy
        </a>
      </div>
    </section>
  );
}

/* ---------------- Top lists ---------------- */
const PERIODS = ["1 день", "7 дней", "30 дней", "За всё время"] as const;
type Period = (typeof PERIODS)[number];

/**
 * The source only exposes the 1-day ranking without an API here, so longer
 * periods are derived demo data: volumes scaled by period, re-sorted.
 */
function forPeriod(items: TopItem[], period: Period): TopItem[] {
  if (period === "1 день") return items;
  const factor = { "7 дней": 6.4, "30 дней": 24, "За всё время": 310 }[period];
  const parse = (v: string) => {
    const n = parseFloat(v.replace(/\s/g, "").replace(",", "."));
    return v.endsWith("K") ? n * 1000 : n;
  };
  const fmt = (n: number) =>
    n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")}M` : n >= 1000 ? `${(n / 1000).toFixed(1).replace(".", ",").replace(",0", "")}K` : n.toFixed(1).replace(".", ",");
  return items
    .map((it, i) => ({ it, v: parse(it.vol) * factor * (1 + ((i * 37) % 11) / 20) }))
    .sort((a, b) => b.v - a.v)
    .map(({ it, v }) => ({ ...it, vol: fmt(v), ch: "" }));
}

export function TopList({ title, items, tip, withCreator }: { title: string; items: TopItem[]; tip?: string; withCreator?: boolean }) {
  const [period, setPeriod] = useState<Period>("1 день");
  const list = useMemo(() => forPeriod(items, period).slice(0, 15), [items, period]);
  const cols = [list.slice(0, 5), list.slice(5, 10), list.slice(10, 15)];
  return (
    <section className={s.container} style={{ paddingTop: 57 }}>
      <SectionHeader title={title} tip={tip} right={<Segmented items={PERIODS} value={period} onChange={setPeriod} />} />
      <div className={s.topContent}>
        <div className={s.topGrid}>
          {cols.map((col, ci) => (
            <div key={ci} className={s.topCol}>
              {col.map((it, ri) => (
                <a key={it.name} href={`${SOURCE}/search?query=${encodeURIComponent(it.name)}`} {...ext} className={s.topCell}>
                  <div className={s.topImgWrap}>
                    <img className={s.topImg} src={it.img} alt="" loading="lazy" />
                    <span className={s.topOrder}>{ci * 5 + ri + 1}</span>
                  </div>
                  <div className={s.topMain}>
                    <div className={s.topTitle}>
                      <span>{it.name}</span>
                      <Verified />
                    </div>
                    {withCreator && it.creator && (
                      <div className={s.creatorLine}>
                        {it.creatorImg && <img src={it.creatorImg} alt="" />}
                        {it.creator}
                      </div>
                    )}
                    <div className={s.topSub}>Floor: {it.floor} GRAM</div>
                  </div>
                  <div className={s.topVol}>
                    <span className={s.topVolAmount}>
                      <Coin size={16} />
                      {it.vol}
                    </span>
                    {it.ch && <span className={it.ch.startsWith("-") ? s.neg : s.pos}>{it.ch}</span>}
                  </div>
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className={s.centerRow} style={{ marginTop: withCreator ? 40 : 33 }}>
        <a href={`${SOURCE}/top-collections`} {...ext} className={s.outlineBtn}>
          Посмотреть всё <ChevronSmall width={20} height={20} />
        </a>
      </div>
    </section>
  );
}

/* ---------------- Featured (ads) ---------------- */
const ADS = [
  {
    title: "Звёзды -30% в GRAM или ₽ (СБП)",
    desc: "На 30% выгоднее, чем в Telegram. Оплата в GRAM или ₽ через СБП",
    btn: "Купить Stars",
    color: "#ffa800",
    href: "/purchase-stars",
    img: "/sites/getgems/ads/banner_1.png",
  },
  { title: "Пополните баланс GRAM", desc: "С помощью сервиса P2P Маркет в Walt", btn: "Open", color: "#3069ff", href: "/buy-ton", img: "/sites/getgems/ads/banner_2.png" },
  {
    title: "Гифты от 1% цены",
    desc: "Забирай оффчейн-гифты и стикеры через Lucky Buy",
    btn: "Lucky Buy",
    color: "#4bb34b",
    href: "/gifts-collection",
    img: "/sites/getgems/ads/banner_3.png",
  },
];

export function Featured() {
  return (
    <section className={cn(s.container, s.ads)} style={{ paddingTop: 9, paddingBottom: 19 }}>
      <SectionHeader title="Избранное" badge="Реклама" />
      <div style={{ paddingTop: 8 }}>
        <HScroll arrowHeight={201}>
          {ADS.map((a) => (
            <div key={a.title} className={s.adCard}>
              <div className={s.adLeft}>
                <div>
                  <div className={s.adTitle}>{a.title}</div>
                  <div className={s.adDesc}>{a.desc}</div>
                </div>
                <a href={`${SOURCE}${a.href}`} {...ext} className={s.adBtn} style={{ background: a.color }}>
                  <ArrowUpRight />
                  {a.btn}
                </a>
              </div>
              <div className={s.adRight}>
                <img src={a.img} alt="" loading="lazy" />
              </div>
            </div>
          ))}
        </HScroll>
      </div>
    </section>
  );
}

/* ---------------- Top auctions ---------------- */
const AUCTION_TABS = ["Все", "Юзернеймы", "Номера"] as const;

function hoursRu(h: number) {
  const m10 = h % 10;
  const m100 = h % 100;
  if (m10 === 1 && m100 !== 11) return `${h} час`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${h} часа`;
  return `${h} часов`;
}

function useNow(intervalMs: number) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [intervalMs]);
  return now;
}

function AuctionTimer({ endsAt, now }: { endsAt: number; now: number }) {
  const left = Math.max(0, endsAt - now);
  const totalMin = Math.floor(left / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  const hot = totalMin < 60;
  const blink = Math.floor(now / 1000) % 2 === 0;
  const text = left === 0 ? "Завершён" : totalMin >= 120 ? hoursRu(h) : `${String(h).padStart(2, "0")}${blink ? ":" : " "}${String(m).padStart(2, "0")}`;
  return (
    <span className={cn(s.timer, hot && s.timerHot)}>
      {hot ? <FireIcon /> : <HammerIcon />}
      {text}
    </span>
  );
}

export function TopAuctions() {
  const [tab, setTab] = useState<(typeof AUCTION_TABS)[number]>("Все");
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const now = useNow(1000);
  const [start] = useState(() => Date.now());
  const list = auctions.filter((a) => tab === "Все" || (tab === "Юзернеймы" ? a.kind === "username" : a.kind === "number"));

  return (
    <section className={s.container} style={{ paddingTop: 0 }}>
      <SectionHeader title="Топ аукционов" right={<Segmented items={AUCTION_TABS} value={tab} onChange={setTab} />} />
      <div style={{ paddingTop: 20 }}>
        {list.length === 0 ? (
          <div className={s.emptyRow}>Сейчас нет активных аукционов</div>
        ) : (
          <HScroll arrowHeight={256}>
            {list.map((a) => {
              const isLiked = !!liked[a.name];
              return (
                <div key={a.name} className={s.auctionCard}>
                  <div className={s.auctionBox}>
                    <a href={`${SOURCE}/search?query=${encodeURIComponent(a.name)}`} {...ext} className={s.auctionMedia} style={{ display: "block" }}>
                      <img src={a.img} alt={a.name} loading="lazy" />
                    </a>
                    <div className={s.auctionBar}>
                      <button
                        type="button"
                        className={cn(s.likes, isLiked && s.likesActive)}
                        aria-pressed={isLiked}
                        aria-label="Нравится"
                        onClick={() => setLiked((l) => ({ ...l, [a.name]: !isLiked }))}
                      >
                        {isLiked ? <HeartFilledIcon /> : <HeartIcon />}
                        {a.likes + (isLiked ? 1 : 0) || ""}
                      </button>
                      {now !== null && <AuctionTimer endsAt={start + a.endsInMin * 60000} now={now} />}
                      <span className={s.dots}>
                        <DotsIcon />
                      </span>
                    </div>
                  </div>
                  <div className={s.nftBottom}>
                    <div className={s.nftCol}>
                      {a.col} <Verified />
                    </div>
                    <div className={s.nftName}>{a.name}</div>
                    <div className={s.auctionPrices}>
                      {a.buyNow && (
                        <div>
                          <Price value={a.buyNow} />
                          <div className={s.priceCaption}>Buy Now</div>
                        </div>
                      )}
                      <div>
                        <Price value={a.nextBid} />
                        <div className={s.priceCaption}>Next Bid</div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </HScroll>
        )}
      </div>
    </section>
  );
}

/* ---------------- Catalog ---------------- */
export function Catalog() {
  return (
    <section className={s.container} style={{ paddingTop: 29 }}>
      <SectionHeader title="Каталог" />
      <div className={s.catalogGrid} style={{ paddingTop: 8 }}>
        {catalog.map((c) => (
          <a key={c.name} href={`${SOURCE}/search?query=${encodeURIComponent(c.name)}`} {...ext} className={s.collectionCard}>
            <div className={s.collectionCover}>
              <img src={c.cover} alt="" loading="lazy" />
            </div>
            <div className={s.collectionCell}>
              <img src={c.avatar} alt="" loading="lazy" />
              <div className={s.topMain}>
                <div className={s.topTitle}>
                  <span>{c.name}</span>
                  <Verified />
                </div>
                <div className={s.topSub}>Floor: {c.floor} GRAM</div>
              </div>
            </div>
          </a>
        ))}
      </div>
      <div className={s.centerRow} style={{ marginTop: 39 }}>
        <a href={`${SOURCE}/collections`} {...ext} className={s.outlineBtn}>
          Показать ещё
        </a>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */
function FaqCard({ item }: { item: (typeof faq)[number] }) {
  const [open, setOpen] = useState(false);
  const hasLinks = "links" in item;
  return (
    <div className={s.faqCard}>
      <div className={s.faqCover}>
        <img src={item.img} alt="" loading="lazy" />
      </div>
      <div className={s.faqHeader}>{item.title}</div>
      <div className={cn(s.faqText, !open && !hasLinks && s.faqClamp)}>
        {hasLinks &&
          item.links.map((l) => (
            <p key={l} style={{ margin: 0 }}>
              <a href={`${SOURCE}/faq`} {...ext}>
                {l}
              </a>
            </p>
          ))}
        {item.paragraphs.map((p) => (
          <p key={p} style={hasLinks ? { marginTop: 20 } : undefined}>
            {p.startsWith("Getgems.io") ? (
              <>
                <Link href="/">Getgems.io</Link>
                {p.slice("Getgems.io".length)}
              </>
            ) : (
              p
            )}
          </p>
        ))}
        {!open && !hasLinks && (
          <button type="button" className={s.faqMore} onClick={() => setOpen(true)}>
            Ещё…
          </button>
        )}
      </div>
    </div>
  );
}

export function Faq() {
  return (
    <section className={cn(s.container, s.faq)} style={{ paddingTop: 0, marginTop: -11 }}>
      <SectionHeader title="О TON & NFT" />
      <div style={{ paddingTop: 8 }}>
        <HScroll arrowHeight={192}>
          {faq.map((f) => (
            <FaqCard key={f.title} item={f} />
          ))}
        </HScroll>
      </div>
    </section>
  );
}
