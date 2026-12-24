// ============================================================================
// LinkProvider — единственный шов, решающий, КУДА ведёт кнопка «Нажмите принять»
// во вкладке Promo.
//
// ИСТОЧНИКИ ССЫЛКИ (в порядке приоритета):
//  1) Расширение Microsoft Edge (RubUP Browser Trader). Если в браузере владельца
//     стоит расширение, оно кладёт в страницу СВЕЖУЮ официальную ссылку входа
//     (которую сам RubUP выдал в авторизованной вкладке). Шов принимает её ТОЛЬКО
//     если хост в allowlist (rubup.pro / t.me/rubup_bot) и срок не истёк.
//  2) Статическая официальная ссылка (PROMO.acceptUrl) — fallback, когда
//     расширения нет или свежей ссылки ещё не пришло. Поведение как раньше.
//
// Шов НЕ трогает токены и сессии, не выпускает ссылки сам и не дёргает вход
// RubUP. Он лишь ПЕРЕДАЁТ готовую официальную ссылку, которую создал сам RubUP.
// Подмена сообщения со стороны страницы безопасна: чужой хост отбраковывается
// allowlist-проверкой, максимум — останется официальный хост RubUP.
// ============================================================================

export type ResolvedLink = {
  /** Готовый URL для открытия. */
  url: string;
  /** Срок годности (unix ms) или null, если ссылка не истекает. */
  expiresAt?: number | null;
};

export interface LinkProvider {
  readonly id: string;
  /** URL, который должна открыть кнопка. Асинхронность — под динамический источник. */
  resolve(): Promise<ResolvedLink>;
}

/** Статический официальный провайдер: просто отдаёт переданную ссылку. */
export class StaticOfficialLinkProvider implements LinkProvider {
  readonly id = "static-official";
  constructor(private readonly url: string) {}
  async resolve(): Promise<ResolvedLink> {
    return { url: this.url, expiresAt: null };
  }
}

// --- приём живой ссылки от расширения --------------------------------------

type ExtLink = { url: string; expiresAt: number | null; ts: number };
let latestExtLink: ExtLink | null = null;
let listenerInstalled = false;

/** Принимаем ссылку только на официальные хосты RubUP. */
export function isAllowedRubupUrl(u: string): boolean {
  try {
    const url = new URL(u);
    const host = url.hostname.toLowerCase();
    if (url.protocol === "https:") {
      if (host === "rubup.pro" || host.endsWith(".rubup.pro")) return true;
      // Официальный вход RubUP через Telegram: t.me/rubup?start=login_… и t.me/rubup_bot.
      // Строго /rubup или /rubup_bot — чтобы не пропускать, напр., /rubupsupport_bot.
      if (host === "t.me" && /^\/rubup(_bot)?$/i.test(url.pathname)) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function ensureListener(): void {
  if (listenerInstalled || typeof window === "undefined") return;
  listenerInstalled = true;
  window.addEventListener("message", (e: MessageEvent) => {
    if (e.source !== window) return;
    if (e.origin !== window.location.origin) return;
    const d = e.data as { __rubup_ext?: boolean; kind?: string; url?: unknown; expiresAt?: unknown } | null;
    if (!d || d.__rubup_ext !== true || d.kind !== "link") return;
    if (typeof d.url !== "string" || !isAllowedRubupUrl(d.url)) return;
    latestExtLink = {
      url: d.url,
      expiresAt: typeof d.expiresAt === "number" ? d.expiresAt : null,
      ts: Date.now(),
    };
  });
  // Попросим расширение прислать текущую ссылку (если оно установлено).
  try {
    window.postMessage({ __rubup_ext_req: true }, window.location.origin);
  } catch {
    /* ignore */
  }
}

function freshExtLink(): ExtLink | null {
  const l = latestExtLink;
  if (!l) return null;
  if (!isAllowedRubupUrl(l.url)) return null;
  if (l.expiresAt != null && l.expiresAt <= Date.now()) return null;
  return l;
}

// --- приём ссылки с БЭКЕНДА -------------------------------------------------
// Внутри Telegram-вебвью расширение Edge недоступно, поэтому ссылку берём с
// сервера: GET /api/rubup/login-link с подписанным initData. Сервер отдаёт её
// ТОЛЬКО владельцу (см. route.ts). Вне Telegram (нет initData) — не ходим.
let latestBackendLink: ExtLink | null = null;
let backendPolling = false;
let backendInFlight = false;

function tgInitData(): string {
  if (typeof window === "undefined") return "";
  const tg = (window as unknown as { Telegram?: { WebApp?: { initData?: string } } }).Telegram?.WebApp;
  return (tg && typeof tg.initData === "string" && tg.initData) || "";
}

async function fetchBackendLink(): Promise<ExtLink | null> {
  const initData = tgInitData();
  if (!initData) return null;
  backendInFlight = true;
  try {
    const r = await fetch("/api/rubup/login-link", {
      headers: { "x-telegram-init-data": initData },
      cache: "no-store",
    });
    if (!r.ok) return null;
    const d = (await r.json()) as { link?: { url?: unknown; expiresAt?: unknown } | null };
    const url = d && d.link && typeof d.link.url === "string" ? d.link.url : null;
    if (!url || !isAllowedRubupUrl(url)) return null;
    const expiresAt = d.link && typeof d.link.expiresAt === "number" ? d.link.expiresAt : null;
    if (expiresAt != null && expiresAt <= Date.now()) return null;
    latestBackendLink = { url, expiresAt, ts: Date.now() };
    return latestBackendLink;
  } catch {
    return null;
  } finally {
    backendInFlight = false;
  }
}

function freshBackendLink(): ExtLink | null {
  const l = latestBackendLink;
  if (!l || !isAllowedRubupUrl(l.url)) return null;
  if (l.expiresAt != null && l.expiresAt <= Date.now()) return null;
  return l;
}

function ensureBackendPolling(): void {
  if (backendPolling || typeof window === "undefined" || !tgInitData()) return;
  backendPolling = true;
  void fetchBackendLink();
  // Быстрый опрос — тик 1с, но ТОЛЬКО пока мини-апп виден, и без наложения
  // запросов (backendInFlight). Floor задаёт сам RTT GET /login-link (на прод
  // ~1.5–2.2с: serverless + чтение Turso), поэтому строго <1с опросом недостижимо;
  // 1с-тик убирает лишнее ожидание тика, а мгновенный запрос при открытии/возврате
  // фокуса (ниже) и так подтягивает ссылку сразу — это главный случай.
  setInterval(() => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    if (backendInFlight) return;
    void fetchBackendLink();
  }, 1_000);
  // Мгновенно подтягиваем ссылку, когда мини-апп снова становится видимым
  // (пользователь открыл/вернулся) — не ждём следующего тика.
  try {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void fetchBackendLink();
    });
    window.addEventListener("focus", () => void fetchBackendLink());
  } catch {
    /* ignore */
  }
}

/** Статус живой ссылки для необязательного индикатора в Promo. */
export function getExtensionLinkState(): { active: boolean; url: string | null; expiresAt: number | null } {
  ensureListener();
  ensureBackendPolling();
  const l = freshExtLink() || freshBackendLink();
  return { active: !!l, url: l ? l.url : null, expiresAt: l ? l.expiresAt : null };
}

/** Провайдер с приоритетом живой ссылки расширения и статическим fallback. */
export class ExtensionLinkProvider implements LinkProvider {
  readonly id = "extension";
  constructor(private readonly fallback: LinkProvider) {
    ensureListener();
    ensureBackendPolling();
  }
  async resolve(): Promise<ResolvedLink> {
    ensureListener();
    ensureBackendPolling();
    // 1) Живая ссылка расширения (мини-апп открыт вкладкой в Edge).
    const w = freshExtLink();
    if (w) return { url: w.url, expiresAt: w.expiresAt };
    // 2) Ссылка с бэкенда (мини-апп в Telegram) — свежий запрос при клике.
    let b = freshBackendLink();
    if (!b) b = await fetchBackendLink();
    if (b) return { url: b.url, expiresAt: b.expiresAt };
    // 3) Статический официальный fallback.
    return this.fallback.resolve();
  }
}

/**
 * Активный провайдер для Promo: живая ссылка расширения, иначе — статический
 * официальный переход. Больше нигде в Promo менять ничего не нужно.
 */
export function getLinkProvider(officialUrl: string): LinkProvider {
  return new ExtensionLinkProvider(new StaticOfficialLinkProvider(officialUrl));
}
