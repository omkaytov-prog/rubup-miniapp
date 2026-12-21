// ============================================================================
// Background service worker (MV3). Единый источник состояния, планировщик
// обновления ссылки (~5 мин или раньше при приближении срока), роутер сообщений
// между панелью, content-скриптом RubUP и реле мини-аппа.
//
// Тяжёлой работы на главном потоке UI нет. Секретов не держит и не передаёт.
// ============================================================================

const RUBUP_MATCH = ["https://rubup.pro/*", "https://*.rubup.pro/*"];
const MINIAPP_MATCH = [
  "https://rubup-miniapp.vercel.app/*",
  "http://localhost/*",
];
const REFRESH_MIN = 2;
const EXPIRY_GUARD_MS = 60 * 1000;
// Пока текущая ссылка моложе этого окна — НЕ перевыпускаем её.
// Повторный «Получить новую ссылку» выпустил бы НОВЫЙ login-токен и погасил бы
// тот, что владелец прямо сейчас подтверждает в Telegram — ГЛАВНАЯ причина
// «вошёл, а оно не видит вход». Вместо перевыпуска просто повторно пушим ту же
// ссылку, чтобы держать приоритет источника ext на релее.
// TTL гостевой ссылки RubUP наблюдался ~5 мин («Ссылка действует 4:02» на экране
// входа). Держим 4.5 мин: токен стабилен почти весь срок жизни (успеть войти),
// перевыпуск — только перед самым истечением.
const FRESH_LINK_MS = 4.5 * 60 * 1000;
// Гостевой экран входа RubUP: тут показывается ссылка t.me/rubup?start=login_…
// и кнопка «Получить новую ссылку» (createLinkButton в конфиге селекторов).
const LOGIN_URL = "https://rubup.pro/#/login";

// Состояние: ссылка + статус авторизации + id управляемой вкладки входа.
// Зеркалируется в storage.session, чтобы пережить усыпление SW в сессии браузера.
let state = {
  link: null, // { status, url, expiresAt, at, reason }
  auth: { connected: false, status: "unknown", at: 0 },
  loginTabId: null, // фоновая гостевая вкладка входа, которую ведём сами
  relay: null, // { ok, status|reason, at } — результат последней отправки на бэкенд
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Ссылка ещё свежая? Тогда перевыпускать её не нужно (см. FRESH_LINK_MS).
function linkIsFresh() {
  const l = state.link;
  if (!l || l.status !== "ok" || !l.url) return false;
  if (l.expiresAt != null && l.expiresAt - Date.now() < EXPIRY_GUARD_MS) return false;
  return Date.now() - (l.at || 0) < FRESH_LINK_MS;
}

async function load() {
  try {
    const s = await chrome.storage.session.get("state");
    if (s && s.state) state = s.state;
  } catch (e) {
    /* storage недоступен — работаем на памяти */
  }
}
async function save() {
  try {
    await chrome.storage.session.set({ state });
  } catch (e) {
    /* ignore */
  }
}

function broadcastPanel() {
  try {
    chrome.runtime.sendMessage({ type: "ext:state", state });
  } catch (e) {
    /* панель закрыта */
  }
}
async function broadcastMiniapp() {
  try {
    const tabs = await chrome.tabs.query({ url: MINIAPP_MATCH });
    for (const t of tabs) {
      if (t.id != null) {
        try {
          await chrome.tabs.sendMessage(t.id, { type: "ext:link-update", link: state.link });
        } catch (e) {
          /* во вкладке нет content-скрипта (ещё не загрузился) */
        }
      }
    }
  } catch (e) {
    /* ignore */
  }
}
async function broadcast() {
  broadcastPanel();
  await broadcastMiniapp();
}

// --- бэкенд-релей: доставка ссылки в мини-апп ВНУТРИ Telegram ----------------
// Расширение Edge не инжектится в Telegram-вебвью, поэтому свежую ссылку оно
// кладёт POST'ом на бэкенд (Next API /api/rubup/login-link), а мини-апп в
// Telegram забирает её GET'ом по подписанному initData (отдаётся ТОЛЬКО
// владельцу — см. src/app/api/rubup/login-link/route.ts).
//
// Куда слать по умолчанию — прод-деплой мини-аппа. Можно переопределить
// storage.local.rubup_relay_base. Секрет x-rubup-link-token берём из
// storage.local.rubup_relay_token (его вводит владелец в панели), в коде его НЕТ:
// нет токена — просто не шлём (fail-closed), ссылку по-прежнему раздаём локально.
const MINIAPP_BASE_DEFAULT = "https://rubup-miniapp.vercel.app";

// Токен записи генерит САМО расширение при первом запуске и хранит локально.
// Вводить вручную ничего не нужно. Сервер фиксирует первый пришедший токен
// (trust-on-first-use), дальше ждёт ровно его. Это 64-hex, не seed и не пароль.
async function ensureLocalRelayToken() {
  try {
    const o = await chrome.storage.local.get("rubup_relay_token");
    const have = o && typeof o.rubup_relay_token === "string" ? o.rubup_relay_token.trim() : "";
    if (have) return have;
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    await chrome.storage.local.set({ rubup_relay_token: token });
    return token;
  } catch (e) {
    return "";
  }
}

async function relayConfig() {
  const token = await ensureLocalRelayToken();
  let base = MINIAPP_BASE_DEFAULT;
  try {
    const o = await chrome.storage.local.get("rubup_relay_base");
    const baseRaw = o && typeof o.rubup_relay_base === "string" ? o.rubup_relay_base.trim() : "";
    if (baseRaw) base = baseRaw.replace(/\/+$/, "");
  } catch (e) {
    /* ignore */
  }
  return { token, base };
}

async function pushLinkToServer(link) {
  if (!link || link.status !== "ok" || !link.url) return { ok: false, reason: "no_link" };
  const { token, base } = await relayConfig();
  if (!token) return { ok: false, reason: "no_token" };
  try {
    const r = await fetch(base + "/api/rubup/login-link", {
      method: "POST",
      headers: { "content-type": "application/json", "x-rubup-link-token": token },
      // source:"ext" — у расширения приоритет: пока оно активно, вход ведёт в его
      // сессию (которой панель и управляет), а не в скрытый профиль воркера.
      body: JSON.stringify({ url: link.url, expiresAt: link.expiresAt || null, source: "ext" }),
    });
    const res = { ok: r.ok, status: r.status, at: Date.now() };
    state.relay = res;
    await save();
    return res;
  } catch (e) {
    state.relay = { ok: false, reason: "fetch_failed", at: Date.now() };
    await save();
    return state.relay;
  }
}

// Единая фиксация ссылки: сохранить, разослать локально и (если статус ok)
// отправить на бэкенд-релей для Telegram-мини-аппа.
async function settleLink() {
  await save();
  await broadcast();
  if (state.link && state.link.status === "ok" && state.link.url) {
    await pushLinkToServer(state.link);
  }
}

async function allRubupTabs() {
  try {
    return (await chrome.tabs.query({ url: RUBUP_MATCH })) || [];
  } catch (e) {
    return [];
  }
}

// Залогиненная вкладка кабинета (где detectAuth → connected); иначе первая
// достижимая вкладка RubUP. Операции (продажа/вывод/extra) шлём ТУДА.
async function connectedRubupTab() {
  const tabs = await allRubupTabs();
  for (const tab of tabs) {
    if (tab.id == null) continue;
    try {
      const a = await chrome.tabs.sendMessage(tab.id, { type: "ext:detect-auth" });
      if (a && a.connected) return tab;
    } catch (e) {
      /* вкладка без content-скрипта */
    }
  }
  return tabs.find((t) => t.id != null) || null;
}

// Если в ОТКРЫТОЙ вкладке RubUP владелец уже вошёл — фиксируем auth=connected
// и сообщаем панели. Возвращает true, когда вход обнаружен (минтить не нужно:
// гостевой ссылки входа в залогиненной вкладке нет, а вход уже случился в ней).
async function markAuthFromTabs() {
  const tabs = await allRubupTabs();
  for (const tab of tabs) {
    if (tab.id == null) continue;
    try {
      const a = await chrome.tabs.sendMessage(tab.id, { type: "ext:detect-auth" });
      if (a && a.connected) {
        state.auth = Object.assign({}, a, { at: Date.now() });
        await save();
        broadcastPanel();
        return true;
      }
    } catch (e) {
      /* вкладка без content-скрипта */
    }
  }
  return false;
}

async function relayToCabinet(type, opts) {
  const tab = await connectedRubupTab();
  if (!tab || tab.id == null) return { ok: false, reason: "no_rubup_tab" };
  try {
    return await chrome.tabs.sendMessage(tab.id, { type, opts });
  } catch (e) {
    return { ok: false, reason: "tab_unreachable" };
  }
}

// Запрос ссылки у content-скриптов RubUP. Обходим ВСЕ вкладки RubUP и берём
// первую, где ссылка реально читается (гостевой #/login), иначе — самый
// информативный статус. Честно, без выдумки.
async function refreshLink(reason) {
  const tabs = await allRubupTabs();
  if (!tabs.length) {
    state.link = { status: "no_rubup_tab", url: null, expiresAt: null, at: Date.now(), reason };
    await settleLink();
    return state.link;
  }
  let best = null;
  for (const tab of tabs) {
    if (tab.id == null) continue;
    let res;
    try {
      res = await chrome.tabs.sendMessage(tab.id, { type: "ext:create-link" });
    } catch (e) {
      res = { status: "tab_unreachable" };
    }
    if (res && res.status === "ok" && res.url) {
      best = { status: "ok", url: res.url, expiresAt: res.expiresAt || null, at: Date.now(), reason };
      break;
    }
    if (!best && res && res.status) {
      best = { status: res.status, url: null, expiresAt: null, at: Date.now(), reason };
    }
  }
  state.link = best || { status: "unknown", url: null, expiresAt: null, at: Date.now(), reason };
  await settleLink();
  return state.link;
}

// Гарантируем наличие ГОСТЕВОЙ вкладки входа: переиспользуем сохранённую,
// иначе берём уже открытую на #/login, иначе создаём ФОНОВУЮ. Возвращаем
// { tab, created }. Новая вкладка RubUP гостевая (сессия привязана к вкладке),
// что и нужно для экрана входа.
async function ensureLoginTab() {
  if (state.loginTabId != null) {
    try {
      const t = await chrome.tabs.get(state.loginTabId);
      if (t && t.url && /:\/\/rubup\.pro\//.test(t.url)) return { tab: t, created: false };
    } catch (e) {
      /* вкладка закрыта */
    }
    state.loginTabId = null;
  }
  const tabs = await allRubupTabs();
  // Приоритет — РЕАЛЬНАЯ открытая вкладка владельца (не фоновая, которую Edge
  // усыпляет): именно туда должен «приземлиться» вход. Среди открытых сначала
  // активную/видимую на #/login, затем любую на #/login, затем активную вкладку
  // RubUP, затем любую. Фоновую вкладку создаём лишь если своей нет совсем.
  const onLogin = tabs.filter((t) => t.url && /#\/login|\/login(\?|$)/.test(t.url));
  const existing =
    onLogin.find((t) => t.active) || onLogin[0] || tabs.find((t) => t.active) || tabs[0];
  if (existing && existing.id != null) {
    state.loginTabId = existing.id;
    await save();
    return { tab: existing, created: false };
  }
  try {
    const t = await chrome.tabs.create({ url: LOGIN_URL, active: false });
    state.loginTabId = t.id;
    await save();
    return { tab: t, created: true };
  } catch (e) {
    return { tab: null, created: false };
  }
}

// Обновление ссылки ЧЕРЕЗ управляемую вкладку входа: расширение само жмёт
// «Получить новую ссылку» (createLink в content-скрипте) и читает свежую.
// Если вкладку только что создали — ждём прогрузку. Результат шлём в мини-апп.
async function refreshViaLoginTab(reason) {
  // Уже вошли в открытой вкладке? Тогда ссылка не нужна — не минтим и НЕ затираем
  // текущую (иначе бы перебили рабочую ссылку статусом logged_in_no_link).
  if (await markAuthFromTabs()) return state.link;
  const { tab, created } = await ensureLoginTab();
  if (!tab || tab.id == null) return refreshLink(reason); // не вышло — сканируем, что есть
  if (created) await wait(3000); // дать странице и content-скрипту загрузиться
  let res;
  try {
    res = await chrome.tabs.sendMessage(tab.id, { type: "ext:create-link" });
  } catch (e) {
    res = { status: "tab_loading" };
  }
  if ((!res || res.status === "tab_loading") && !created) {
    await wait(1200);
    try {
      res = await chrome.tabs.sendMessage(tab.id, { type: "ext:create-link" });
    } catch (e) {
      res = { status: "tab_loading" };
    }
  }
  if (res && res.status === "ok" && res.url) {
    state.link = { status: "ok", url: res.url, expiresAt: res.expiresAt || null, at: Date.now(), reason };
  } else {
    state.link = { status: (res && res.status) || "unknown", url: null, expiresAt: null, at: Date.now(), reason };
  }
  await settleLink();
  return state.link;
}

chrome.runtime.onInstalled.addListener(async () => {
  chrome.alarms.create("refresh", { periodInMinutes: REFRESH_MIN });
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (e) {
    /* старый движок без sidePanel */
  }
  await load();
  await ensureLocalRelayToken(); // токен записи — сразу, чтобы первый пуш прошёл
  // Авто-минт убран: ссылку владелец обновляет сам кнопкой в панели.
});
chrome.runtime.onStartup.addListener(async () => {
  chrome.alarms.create("refresh", { periodInMinutes: REFRESH_MIN });
  await load();
  await ensureLocalRelayToken();
  // Авто-минт убран: ссылку владелец обновляет сам кнопкой в панели.
});

async function isPaused() {
  try {
    const o = await chrome.storage.local.get("rubup_paused");
    return !!(o && o.rubup_paused);
  } catch (e) {
    return false;
  }
}

chrome.alarms.onAlarm.addListener(async (a) => {
  if (a.name !== "refresh") return;
  await load();
  // Пауза автоматизации (переключатель в панели) — пропускаем тик.
  if (await isPaused()) return;
  // Ссылку НЕ перевыпускаем автоматически — это делает владелец кнопкой
  // «Обновить ссылку сейчас». Тик лишь обновляет статус входа и повторно пушит
  // ТЕКУЩУЮ ссылку, чтобы держать приоритет ext на релее.
  await markAuthFromTabs();
  if (state.link && state.link.status === "ok" && state.link.url) {
    await pushLinkToServer(state.link);
  }
});

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  (async () => {
    await load();
    if (!msg || !msg.type) return reply({});
    switch (msg.type) {
      case "panel:get-state":
        return reply({ state });

      case "panel:refresh-now": {
        const link = await refreshViaLoginTab("panel");
        return reply({ link, state });
      }

      case "panel:detect-auth": {
        const tabs = await allRubupTabs();
        if (!tabs.length) {
          state.auth = { connected: false, status: "no_rubup_tab", at: Date.now() };
          await save();
          broadcastPanel();
          return reply({ auth: state.auth });
        }
        let best = null;
        for (const tab of tabs) {
          if (tab.id == null) continue;
          let a;
          try {
            a = await chrome.tabs.sendMessage(tab.id, { type: "ext:detect-auth" });
          } catch (e) {
            a = { connected: false, status: "tab_unreachable" };
          }
          if (a && a.connected) {
            best = Object.assign({}, a, { at: Date.now() });
            break;
          }
          if (!best && a) best = Object.assign({}, a, { at: Date.now() });
        }
        state.auth = best || { connected: false, status: "unknown", at: Date.now() };
        await save();
        broadcastPanel();
        return reply({ auth: state.auth });
      }

      case "rubup:auth": {
        state.auth = Object.assign({}, msg.auth || {}, { at: Date.now() });
        await save();
        broadcastPanel();
        return reply({ ok: true });
      }

      case "panel:read-account": {
        const tabs = await allRubupTabs();
        if (!tabs.length) return reply({ account: { connected: false, status: "no_rubup_tab" } });
        let best = null;
        for (const tab of tabs) {
          if (tab.id == null) continue;
          let r;
          try {
            r = await chrome.tabs.sendMessage(tab.id, { type: "ext:read-account" });
          } catch (e) {
            r = null;
          }
          if (r && r.connected) {
            best = r;
            break;
          }
          if (!best && r) best = r;
        }
        return reply({ account: best || { connected: false, status: "unknown" } });
      }

      case "panel:read-inventory":
        return reply(await relayToCabinet("ext:read-inventory", {}));

      case "panel:sell":
        return reply(await relayToCabinet("ext:sell", msg.opts || {}));

      case "panel:withdraw":
        return reply(await relayToCabinet("ext:withdraw", msg.opts || {}));

      case "panel:extra":
        return reply(await relayToCabinet("ext:extra", msg.opts || {}));

      case "panel:push-now": {
        // Явная отправка текущей ссылки на бэкенд-релей (кнопка в панели).
        const res = await pushLinkToServer(state.link);
        return reply({ relay: res, state });
      }

      case "panel:get-token": {
        // Токен для показа в панели (read-only). Генерится, если ещё нет.
        const token = await ensureLocalRelayToken();
        return reply({ token });
      }

      case "miniapp:get-link": {
        // Авто-минт убран: отдаём ТЕКУЩУЮ ссылку как есть. Перевыпускает её
        // владелец сам кнопкой «Обновить ссылку сейчас» (panel:refresh-now).
        return reply({ link: state.link });
      }

      default:
        return reply({});
    }
  })();
  return true; // держим канал открытым для асинхронного reply
});

load();
