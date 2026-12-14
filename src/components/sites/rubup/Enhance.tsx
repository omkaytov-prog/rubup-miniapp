"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { TG_BOT } from "./asset";
import { clearAuth, onAuthChange, readAuth } from "./auth";
import { applySignedIn } from "./SignedIn";
import { openDeposit } from "./DepositSheet";

/**
 * Wires the static page snapshots up: client-side links, tabs, "show all" in case groups,
 * theme chips, the cases kind switch and the login consent boxes.
 * Login itself stays off in this copy: the Telegram button opens the real bot, Steam shows a note.
 * `mobile` is the source markup for viewports under 1024px; it replaces the desktop markup there.
 */
export function Enhance({ alt, mobile }: { alt?: Record<string, string>; mobile?: string | null }) {
  const router = useRouter();
  const path = usePathname() || "/";

  useEffect(() => {
    const root = document.getElementById("page");
    if (!root) return;
    const originals: Record<string, string> = {};

    const collapseGrids = () => {
      for (const ul of root.querySelectorAll<HTMLElement>("ul.cs-grid[data-init]")) {
        const n = Number(ul.dataset.init || 0);
        const open = ul.classList.contains("is-all");
        [...ul.children].forEach((li, i) => ((li as HTMLElement).hidden = !open && i >= n));
      }
      for (const b of root.querySelectorAll<HTMLElement>(".cs-more[aria-controls]")) {
        const ul = document.getElementById(b.getAttribute("aria-controls") || "");
        if (!ul) continue;
        const total = ul.children.length;
        const init = Number(ul.dataset.init || 0);
        if (total <= init) {
          b.hidden = true;
          continue;
        }
        const open = ul.classList.contains("is-all");
        b.setAttribute("aria-expanded", String(open));
        const icon = (d: string) => `<svg class="cs-g" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${d}"></path></svg>`;
        b.innerHTML = open
          ? `<span>Свернуть</span>${icon("M6 14.5l6-6 6 6")}`
          : `<span class="cs-more__l">Показать все</span><span class="cs-more__s">Все</span><span class="cs-more__n">${total}</span>${icon("m9.5 6 6 6-6 6")}`;
        const sec = ul.closest<HTMLElement>(".cs-sec");
        if (sec) {
          const n = open ? total : init;
          sec.dataset.n = String(n);
          sec.style.setProperty("--sn", String(n));
        }
      }
    };

    const syncConsents = () => {
      const boxes = [...root.querySelectorAll<HTMLInputElement>("input[data-site-consent]")];
      if (!boxes.length) return;
      const ok = boxes.every((b) => b.checked);
      for (const b of root.querySelectorAll<HTMLButtonElement>("[data-consent-locked]")) b.disabled = !ok;
    };

    const note = (anchor: HTMLElement, text: string) => {
      let el = root.querySelector<HTMLElement>(".clone-note");
      if (!el) {
        el = document.createElement("p");
        el.className = "clone-note";
        el.setAttribute("role", "status");
      }
      el.textContent = text;
      anchor.insertAdjacentElement("afterend", el);
    };

    const mq = window.matchMedia("(max-width: 1023.98px)");
    const desktop = root.innerHTML;
    // Base markup for this viewport, then the signed-in version of it when someone is signed in.
    let signedIn = false;
    const applyLayout = () => {
      const auth = readAuth();
      const base = mobile && mq.matches ? mobile : desktop;
      if (mobile || signedIn || auth.tg) {
        root.innerHTML = base;
        applySignedIn(root, path, auth);
      }
      signedIn = Boolean(auth.tg);
      collapseGrids();
      syncConsents();
    };

    applyLayout();
    mq.addEventListener("change", applyLayout);
    const offAuth = onAuthChange(applyLayout);

    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;

      const kind = t.closest<HTMLElement>(".cs-kind__b[data-kind]");
      if (kind && alt) {
        e.preventDefault();
        const k = kind.dataset.kind || "";
        const current = root.querySelector<HTMLElement>('.cs-kind__b[aria-selected="true"]')?.dataset.kind || "";
        if (k === current) return;
        originals[current] = root.innerHTML;
        const next = originals[k] ?? alt[k];
        if (next) {
          root.innerHTML = next;
          collapseGrids();
        }
        return;
      }

      const tab = t.closest<HTMLElement>('[role="tab"]');
      if (tab) {
        const list = tab.parentElement;
        if (list) for (const x of list.querySelectorAll<HTMLElement>('[role="tab"]')) {
          const on = x === tab;
          x.setAttribute("aria-selected", String(on));
          x.classList.toggle("is-on", on);
          x.tabIndex = on ? 0 : -1;
        }
        return;
      }

      const more = t.closest<HTMLElement>(".cs-more[aria-controls]");
      if (more) {
        const ul = document.getElementById(more.getAttribute("aria-controls") || "");
        if (ul) {
          const open = !ul.classList.contains("is-all");
          ul.classList.toggle("is-all", open);
          more.setAttribute("aria-expanded", String(open));
          collapseGrids();
        }
        return;
      }

      const chip = t.closest<HTMLElement>("[data-jump]");
      if (chip) {
        const id = chip.dataset.jump;
        for (const c of root.querySelectorAll<HTMLElement>("[data-jump]")) c.setAttribute("aria-current", String(c === chip));
        const target = id === "all" ? root : document.getElementById(`cs-sec-${id}`)?.closest("section") ?? document.getElementById(`cs-sec-${id}`);
        target?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      const arr = t.closest<HTMLElement>("[data-th-arr]");
      if (arr) {
        const row = arr.parentElement?.querySelector<HTMLElement>(".cs-themes__track, .cs-themes__row, [class*='cs-themes__']:not(button)");
        row?.scrollBy({ left: Number(arr.dataset.thArr) * 320, behavior: "smooth" });
        return;
      }

      if (t.closest("[data-me-logout]")) {
        clearAuth();
        return;
      }

      const promo = t.closest<HTMLElement>("[data-me-promo]");
      if (promo) {
        const input = promo.parentElement?.querySelector<HTMLInputElement>("input");
        note(promo.parentElement || promo, input?.value.trim() ? "Промокод не найден." : "Введите промокод.");
        return;
      }

      const login = t.closest<HTMLElement>("[data-am]");
      if (login) {
        e.preventDefault();
        if (login.dataset.am === "tg") window.open(TG_BOT, "_blank", "noopener");
        else note(login.parentElement || login, "Это учебная копия сайта: вход через Steam здесь не работает.");
        return;
      }

      const topup = t.closest<HTMLElement>("a, button");
      if (topup && /^\s*Пополнить/.test(topup.textContent || "")) {
        e.preventDefault();
        openDeposit();
        return;
      }

      const a = t.closest<HTMLAnchorElement>("a[href]");
      if (a && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !a.target) {
        const href = a.getAttribute("href") || "";
        if (href.startsWith("/") && !href.startsWith("/rub/") && !href.startsWith("/sites/")) {
          e.preventDefault();
          router.push(href);
          return;
        }
      }

      const btn = t.closest<HTMLButtonElement>("button");
      if (btn && /^\s*Войти\s*$/.test(btn.textContent || "")) router.push("/login");
    };

    const onChange = (e: Event) => {
      if ((e.target as HTMLElement).matches("input[data-site-consent]")) syncConsents();
    };

    root.addEventListener("click", onClick);
    root.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", applyLayout);
      offAuth();
      if ((mobile || signedIn) && root.isConnected) root.innerHTML = desktop;
      root.removeEventListener("click", onClick);
      root.removeEventListener("change", onChange);
    };
  }, [router, path, alt, mobile]);

  return null;
}
