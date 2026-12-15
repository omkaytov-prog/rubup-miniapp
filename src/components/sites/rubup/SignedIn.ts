import type { AuthState, TgUser } from "./auth";

/**
 * The page snapshots were taken from the source while signed out, so every account page asks
 * to "Войдите…". When a Telegram user is signed in (verified by the server), these helpers turn
 * those guest screens into signed-in ones. Nothing here invents money or items: the balance is
 * 0 ₽, the inventory is empty, and features this copy does not have say so plainly.
 */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

const shortAddr = (a: string) => (a.length > 12 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a);

const displayName = (u: TgUser) => [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || "Профиль";

const head = (title: string) =>
  `<header class="page-head"><div><h1 class="page-head__title" id="page-title" tabindex="-1">${esc(title)}</h1></div></header>`;

const ICON_GIFT =
  '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="8" width="18" height="4" rx="1"></rect><path d="M12 8v13"></path><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"></path><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"></path></svg>';

const empty = (title: string, text: string, action: { label: string; href: string } | null) =>
  `<div class="empty"><span class="empty__icon" aria-hidden="true">${ICON_GIFT}</span>` +
  `<h3 class="empty__title">${esc(title)}</h3>` +
  (text ? `<p class="empty__text">${esc(text)}</p>` : "") +
  (action ? `<div class="empty__actions"><a class="btn btn--primary" href="${action.href}">${esc(action.label)}</a></div>` : "") +
  "</div>";

const avatar = (u: TgUser) =>
  u.photo_url
    ? `<img class="me-ava" src="${esc(u.photo_url)}" alt="" width="64" height="64">`
    : `<span class="me-ava me-ava--txt" aria-hidden="true">${esc(displayName(u).slice(0, 1).toUpperCase())}</span>`;

const tiles = (ton: string | null) =>
  '<div class="me-grid">' +
  '<div class="me-tile"><span class="me-cap">Баланс</span><b class="me-val num">0&nbsp;₽</b>' +
  '<a class="btn btn--primary me-act" href="/wallet">Пополнить</a></div>' +
  '<div class="me-tile"><span class="me-cap">TON-кошелёк</span>' +
  (ton
    ? `<b class="me-val me-val--addr" title="${esc(ton)}">${esc(shortAddr(ton))}</b><a class="btn btn--secondary me-act" href="/login">Сменить</a>`
    : '<b class="me-val me-val--dim">Не подключён</b><a class="btn me-act" href="/login">Подключить</a>') +
  "</div></div>";

function profile(u: TgUser, ton: string | null) {
  const sub = [u.username ? `@${u.username}` : "", `ID ${u.id}`].filter(Boolean).join(" · ");
  return (
    `<div class="acc me">${head("Профиль")}` +
    `<section class="me-card">${avatar(u)}<div class="me-who"><b class="me-name">${esc(displayName(u))}</b>` +
    `<span class="me-sub">${esc(sub)}</span><span class="me-ok">Вход через Telegram подтверждён</span></div>` +
    '<button type="button" class="btn btn--secondary me-out" data-me-logout="">Выйти</button></section>' +
    tiles(ton) +
    '<nav class="me-links" aria-label="Разделы профиля">' +
    '<a href="/inventory">Инвентарь</a><a href="/wallet">Кошелек</a><a href="/vip">VIP-клуб</a>' +
    '<a href="/friends">Друзья</a><a href="/tasks">Задания</a><a href="/fair">Честная игра</a></nav></div>'
  );
}

const inventory = () =>
  `<div class="acc me">${head("Инвентарь")}` +
  empty("Инвентарь пуст", "Подарки из кейсов и игр появятся здесь.", { label: "Открыть кейсы", href: "/cases" }) +
  "</div>";

const wallet = (ton: string | null) =>
  `<div class="acc me">${head("Кошелек")}${tiles(ton)}` +
  empty("Операций пока нет", "Пополнения и выводы появятся здесь.", null) +
  "</div>";

/** Texts for the source's small "Войдите…" empty screens, by page. */
function emptyFor(path: string) {
  if (path === "/tasks") return { t: "Заданий пока нет", p: "Новые задания появятся здесь.", a: { label: "К играм", href: "/" } };
  if (path.startsWith("/cases/"))
    return { t: "Кейс пока недоступен", p: "В этой копии бесплатный кейс не выдаётся.", a: { label: "Все кейсы", href: "/cases" } };
  if (path === "/tournaments")
    return { t: "Билетов пока нет", p: "Билеты дают за пополнение, игры, кейсы и друзей.", a: { label: "К играм", href: "/" } };
  return { t: "Здесь пока пусто", p: "", a: { label: "На главную", href: "/" } };
}

/** Guest-only sentences in the snapshots and what a signed-in user sees instead. */
const GUEST_TEXT: Record<string, string> = {
  "Ваши акции появятся после входа": "Активных акций пока нет",
  "Откроется после входа": "Объявим позже",
  "после входа": "раз в 24 часа",
  "Ссылка и промокод появятся после входа через Telegram": "Реферальная программа в этой копии не подключена.",
  "Ссылку и промокод получите сразу после входа": "Ссылки в этой копии не выдаются",
  "Точные суммы бонусов покажем после входа": "Суммы бонусов зависят от этапа",
};

const setText = (root: ParentNode, sel: string, text: string) => {
  for (const el of root.querySelectorAll<HTMLElement>(sel)) el.textContent = text;
};

/** Rewrites the guest parts of the current page for a signed-in user. Safe to call repeatedly on fresh markup. */
export function applySignedIn(root: HTMLElement, path: string, auth: AuthState) {
  const u = auth.tg;
  if (!u) return;

  if (path === "/profile") return void (root.innerHTML = profile(u, auth.ton));
  if (path === "/inventory") return void (root.innerHTML = inventory());
  if (path === "/wallet") return void (root.innerHTML = wallet(auth.ton));

  // Small "Войдите, чтобы…" screens.
  for (const box of root.querySelectorAll<HTMLElement>(".empty")) {
    const title = box.querySelector(".empty__title")?.textContent || "";
    if (!/^\s*Войдите/.test(title)) continue;
    const e = emptyFor(path);
    box.outerHTML = empty(e.t, e.p, e.a);
  }

  // Guest hints.
  setText(root, ".f-hint", "Реферальная программа в этой копии не подключена.");
  setText(root, ".p3t-me__note", "У вас пока нет билетов.");
  setText(root, ".p3t-board__meta", "Таблица обновляется");
  setText(root, ".p3t-lock__copy b", "Участников пока не видно");
  setText(root, ".p3t-lock__copy span", "Таблица появится после старта турнира");
  for (const p of root.querySelectorAll<HTMLElement>(".frx-empty")) p.textContent = "Вы ещё не сыграли ни одной игры.";
  setText(root, ".bn-guest__p", "Участвуйте в розыгрышах NFT и получайте бонусы за пополнение.");

  for (const b of root.querySelectorAll<HTMLElement>(".sb5-bt__sum--guest")) {
    b.classList.remove("sb5-bt__sum--guest");
    b.textContent = "0 ₽";
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  for (const n of texts) {
    const key = (n.textContent || "").replace(/\s+/g, " ").trim();
    const next = GUEST_TEXT[key];
    if (next !== undefined) n.textContent = next;
  }

  // Promo code: a real input; this copy has no codes, so it says so.
  for (const form of root.querySelectorAll<HTMLElement>(".sb5-promo__form--guest")) {
    form.classList.remove("sb5-promo__form--guest");
    form.classList.add("me-promo");
    form.innerHTML =
      '<input class="me-promo__in" type="text" placeholder="Введите промокод" aria-label="Промокод" maxlength="32">' +
      '<button type="button" class="btn btn--primary me-promo__go" data-me-promo="">Применить</button>';
  }

  // "Войти…" buttons and links.
  for (const a of root.querySelectorAll<HTMLElement>('[data-auth-open], a[href="/login"]')) {
    if (a.closest(".bn-guest")) {
      a.textContent = "Пополнить";
      continue;
    }
    const label = (a.textContent || "").replace(/\s+/g, " ").trim();
    const aria = a.getAttribute("aria-label") || "";
    const rest = (/^Войти и /.test(label) ? label : aria).replace(/^Войти и /, "");
    const next = a.dataset.next;

    if (/^Войти и /.test(label) || /^Войти и /.test(aria)) {
      if (/^пополнить/.test(rest)) {
        const text = "П" + rest.slice(1);
        a.setAttribute("aria-label", text);
        const span = a.querySelector("span");
        if (span && /^Войти и /.test(span.textContent || "")) span.textContent = text;
        else if (/^Войти и /.test(label)) a.textContent = text;
        continue;
      }
      if (/^открыть/.test(rest) && next) {
        a.setAttribute("href", next);
        a.textContent = "Открыть";
        continue;
      }
      a.hidden = true; // e.g. referral link, tournament ticket: not available in this copy
      continue;
    }
    if (/^Войти( через Telegram)?$/.test(label)) {
      a.hidden = true;
      continue;
    }
    if (next && a.getAttribute("href") === "/login") a.setAttribute("href", next);
  }
}
