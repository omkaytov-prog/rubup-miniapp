"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ChevronRight, InfoIcon, VerifiedIcon } from "./icons";
import s from "./getgems.module.css";

export const SOURCE = "https://getgems.io";

/** GRAM coin icon (the source renders it as a round background image). */
export function Coin({ size = 20 }: { size?: number }) {
  return (
    <span
      className={s.coin}
      style={{ width: size, height: size, backgroundImage: "url(/sites/getgems/icons/gram.png)" }}
      aria-label="GRAM"
    />
  );
}

export function Price({ value, size = 20 }: { value: string; size?: number }) {
  return (
    <span className={s.price}>
      <Coin size={size} />
      {value}
    </span>
  );
}

export function Verified({ size = 16 }: { size?: number }) {
  return <VerifiedIcon width={size} height={size} aria-label="Verified" />;
}

export function SectionHeader({
  title,
  tip,
  badge,
  right,
}: {
  title: string;
  tip?: string;
  badge?: string;
  right?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={s.sectionHeader}>
      <h2 className={s.sectionTitle}>
        {title}
        {tip && (
          <button
            type="button"
            className={s.tip}
            aria-label="Подробнее"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
          >
            <InfoIcon />
            {open && <span className={s.tipBubble}>{tip}</span>}
          </button>
        )}
        {badge && <span className={s.adBadge}>{badge}</span>}
      </h2>
      {right}
    </div>
  );
}

export function Segmented<T extends string>({
  items,
  value,
  onChange,
}: {
  items: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className={s.seg} role="tablist">
      {items.map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={item === value}
          className={cn(s.segItem, item === value && s.segItemActive)}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

/** Horizontal scroller with hover arrows that page by the visible width. */
export function HScroll({ children, arrowTop = 0, arrowHeight = 300 }: { children: ReactNode; arrowTop?: number; arrowHeight?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () =>
      setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const page = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * (el.clientWidth - 80), behavior: "smooth" });
  };

  const arrowStyle = { top: arrowTop, height: arrowHeight };
  return (
    <div className={s.hscroll}>
      <div ref={ref} className={s.hscrollIn}>
        {children}
      </div>
      {!edges.start && (
        <button type="button" aria-label="Назад" className={cn(s.hscrollArrow, s.hscrollArrowLeft)} style={arrowStyle} onClick={() => page(-1)}>
          <span className={s.hscrollArrowCircle}>
            <ChevronRight />
          </span>
        </button>
      )}
      {!edges.end && (
        <button type="button" aria-label="Вперёд" className={cn(s.hscrollArrow, s.hscrollArrowRight)} style={arrowStyle} onClick={() => page(1)}>
          <span className={s.hscrollArrowCircle}>
            <ChevronRight />
          </span>
        </button>
      )}
    </div>
  );
}

/** Small transient message used for demo-only actions. */
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  const node = msg ? (
    <div className={s.toast} role="status">
      {msg}
    </div>
  ) : null;
  return [node, setMsg] as const;
}
