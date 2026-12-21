// ============================================================================
// Логика side panel. Общается с service worker, рендерит состояние и показывает
// ЧЕСТНЫЕ статусы операций. «✓ Успешно выполнено» ставится ТОЛЬКО по реальному
// успеху (например, ссылка действительно обновлена). Там, где нет источника/
// интерфейса RubUP, — явный статус «недоступно / нужна настройка», не фейк.
// ============================================================================
"use strict";

const $ = (sel) => document.querySelector(sel);
const LIMITS_KEY = "rubup_limits";

// --- статус-строка ---------------------------------------------------------
const statusEl = $("#status");
const statusIcon = $("#status-icon");
const statusText = $("#status-text");
const statusMeta = $("#status-meta");
let statusTimer = null;

function setStatus(kind, text, meta) {
  if (statusTimer) {
    clearTimeout(statusTimer);
    statusTimer = null;
  }
  statusEl.hidden = false;
  statusEl.className = "status status--" + kind;
  const icons = { pending: '<span class="spin"></span>', success: "✓", error: "✗", blocked: "⚠", info: "ℹ" };
  statusIcon.innerHTML = icons[kind] || "";
  statusText.textContent = text;
  statusMeta.textContent = meta || "";
  if (kind === "success" || kind === "info") {
    statusTimer = setTimeout(() => {
      statusEl.hidden = true;
    }, 6000);
  }
}

// Человеческие формулировки статусов ссылки/авторизации от content-скрипта.
const LINK_STATUS_TEXT = {
  ok: ["success", "Ссылка обновлена — успешно выполнено"],
  needs_config: ["blocked", "Нужна настройка селекторов RubUP (см. §7 дизайн-дока)"],
  needs_user_action: ["blocked", "Требуется твоё действие на странице RubUP (подтверждение/CAPTCHA)"],
  button_not_found: ["error", "Кнопка создания ссылки не найдена — проверь селектор"],
  no_link: ["error", "Ссылка не появилась после нажатия"],
  no_rubup_tab: ["info", "Открой вкладку RubUP, чтобы создать ссылку"],
  tab_unreachable: ["error", "Вкладка RubUP недоступна (перезагрузи её)"],
  click_failed: ["error", "Не удалось нажать кнопку"],
  unknown: ["info", "Статус неизвестен"],
};

// --- вкладки ---------------------------------------------------------------
$("#tabs").addEventListener("click", (e) => {
  const b = e.target.closest(".tab");
  if (!b) return;
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("is-active", t === b));
  const name = b.dataset.tab;
  document.querySelectorAll(".pane").forEach((p) => p.classList.toggle("is-active", p.dataset.pane === name));
});

// --- рендер состояния ------------------------------------------------------
function ageStr(ts) {
  if (!ts) return "—";
  const d = Math.max(0, Date.now() - ts);
  if (d < 60000) return Math.floor(d / 1000) + " с назад";
  if (d < 3600000) return Math.floor(d / 60000) + " мин назад";
  return Math.floor(d / 3600000) + " ч назад";
}

function renderConn(auth) {
  const el = $("#conn");
  const txt = $("#conn-text");
  if (auth && auth.connected) {
    el.className = "conn conn--ok";
    txt.textContent = "аккаунт подключён";
  } else if (auth && (auth.status === "ok")) {
    el.className = "conn conn--off";
    txt.textContent = "не авторизован";
  } else if (auth && auth.status === "needs_config") {
    el.className = "conn conn--unknown";
    txt.textContent = "нужна настройка";
  } else if (auth && auth.status === "no_rubup_tab") {
    el.className = "conn conn--unknown";
    txt.textContent = "нет вкладки RubUP";
  } else {
    el.className = "conn conn--unknown";
    txt.textContent = "проверка…";
  }
  $("#a-auth").textContent = txt.textContent;
  const secs = auth && auth.sections && auth.sections.length ? auth.sections.join(", ") : "—";
  $("#a-sections").textContent = secs;
}

function renderLink(link) {
  if (!link) {
    $("#a-link").textContent = "—";
    $("#a-link-url").textContent = "—";
    $("#a-link-age").textContent = "—";
    return;
  }
  const map = LINK_STATUS_TEXT[link.status] || LINK_STATUS_TEXT.unknown;
  $("#a-link").textContent = map[1];
  $("#a-link-url").textContent = link.url || "—";
  $("#a-link-age").textContent = ageStr(link.at);
}

function renderRelay(relay) {
  const el = $("#a-relay");
  if (!el) return;
  if (!relay) {
    el.textContent = "—";
    return;
  }
  if (relay.ok) el.textContent = "отправлено · " + ageStr(relay.at);
  else if (relay.reason === "no_token") el.textContent = "нет токена";
  else if (relay.reason === "no_link") el.textContent = "нет ссылки";
  else if (relay.reason === "fetch_failed") el.textContent = "сеть недоступна";
  else el.textContent = "ошибка " + (relay.status || "?");
}

function render(state) {
  if (!state) return;
  renderConn(state.auth);
  renderLink(state.link);
  renderRelay(state.relay);
}

// Пуш состояния из SW.
chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === "ext:state") render(msg.state);
});

function send(type, extra) {
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage(Object.assign({ type }, extra || {}), (resp) => {
        if (chrome.runtime.lastError) return resolve(null);
        resolve(resp);
      });
    } catch (e) {
      resolve(null);
    }
  });
}

// --- кнопки аккаунта -------------------------------------------------------
$("#btn-detect").addEventListener("click", async () => {
  setStatus("pending", "Проверяю авторизацию…");
  const r = await send("panel:detect-auth");
  const auth = r && r.auth;
  renderConn(auth);
  if (auth && auth.connected) setStatus("success", "Аккаунт подключён — успешно выполнено");
  else if (auth && auth.status === "needs_config") setStatus("blocked", "Нужна настройка селекторов RubUP");
  else if (auth && auth.status === "no_rubup_tab") setStatus("info", "Открой вкладку RubUP");
  else setStatus("info", "Не авторизован — войди в RubUP в своей вкладке");
});

function renderAccount(acc) {
  if (!acc) return;
  $("#a-balance").textContent = acc.connected ? (acc.balance != null ? acc.balance : "—") : "не подключён";
  $("#a-inv").textContent = acc.inventory && acc.inventory.length ? String(acc.inventory.length) + " шт." : (acc.connected ? "пусто / нет селектора" : "—");
  $("#a-hist").textContent = acc.history && acc.history.length ? String(acc.history.length) + " зап." : (acc.connected ? "пусто / нет селектора" : "—");
}

$("#btn-account").addEventListener("click", async () => {
  setStatus("pending", "Читаю данные из вкладки RubUP…");
  const r = await send("panel:read-account");
  const acc = r && r.account;
  renderAccount(acc);
  if (acc && acc.connected) setStatus("success", "Данные обновлены — успешно выполнено", acc.balance != null ? "баланс: " + acc.balance : "");
  else if (acc && acc.status === "no_rubup_tab") setStatus("info", "Открой вкладку RubUP");
  else setStatus("info", "Не подключён — войди в RubUP в своей вкладке");
});

$("#btn-refresh").addEventListener("click", async () => {
  setStatus("pending", "Обновляю ссылку…");
  const r = await send("panel:refresh-now");
  const link = (r && r.link) || (r && r.state && r.state.link);
  renderLink(link);
  if (r && r.state) renderRelay(r.state.relay);
  const map = LINK_STATUS_TEXT[(link && link.status) || "unknown"] || LINK_STATUS_TEXT.unknown;
  setStatus(map[0], map[1], link && link.at ? ageStr(link.at) : "");
});

// --- доставка ссылки в мини-апп через сервер -------------------------------
// Токен создаётся самим расширением (SW) и показывается здесь только для справки.
// Вводить/сохранять ничего не нужно — расширение шлёт ссылку само.

$("#btn-relay-push").addEventListener("click", async () => {
  setStatus("pending", "Отправляю ссылку на сервер…");
  const r = await send("panel:push-now");
  const relay = (r && r.relay) || (r && r.state && r.state.relay);
  renderRelay(relay);
  if (relay && relay.ok) setStatus("success", "Ссылка отправлена на сервер");
  else if (relay && relay.reason === "no_token") setStatus("info", "Токен ещё не создан — перезагрузи расширение");
  else if (relay && relay.reason === "no_link") setStatus("info", "Нет свежей ссылки — сначала обнови её");
  else setStatus("error", "Не удалось отправить", relay && relay.status ? "HTTP " + relay.status : "");
});

// --- инвентарь / продажа / EXTRA -------------------------------------------
function renderInventory(items) {
  const box = $("#inv-list");
  if (!items || !items.length) {
    box.innerHTML = '<p class="muted">Предметов не видно (пустой инвентарь или не открыт профиль RubUP).</p>';
    return;
  }
  box.innerHTML = "";
  items.forEach((it) => {
    const row = document.createElement("div");
    row.className = "inv-row" + (it.locked ? " inv-row--locked" : "");
    const info = document.createElement("div");
    info.className = "inv-info";
    const nm = document.createElement("b");
    nm.textContent = it.name || "предмет";
    const sub = document.createElement("span");
    sub.textContent = (it.price || "") + (it.locked ? " · Закрыт условием" : "");
    info.appendChild(nm);
    info.appendChild(sub);
    const btn = document.createElement("button");
    btn.className = "btn btn--sm";
    btn.textContent = it.locked ? "Закрыт" : "Продать";
    btn.disabled = !!it.locked;
    if (!it.locked) btn.addEventListener("click", () => sellOne(it));
    row.appendChild(info);
    row.appendChild(btn);
    box.appendChild(row);
  });
}

async function refreshInventory() {
  setStatus("pending", "Читаю инвентарь…");
  const r = await send("panel:read-inventory");
  const items = (r && r.inventory) || [];
  renderInventory(items);
  setStatus(items.length ? "success" : "info", items.length ? "Инвентарь: " + items.length + " шт." : "Предметов не видно (открой профиль в RubUP)");
  return items;
}

async function sellOne(it) {
  if (it.locked) { setStatus("blocked", "«" + (it.name || "предмет") + "» закрыт условием"); return; }
  if (!confirm("Продать «" + (it.name || "предмет") + "»? Откроется окно подтверждения RubUP.")) return;
  setStatus("pending", "Открываю продажу…");
  const r = await send("panel:sell", { opts: { name: it.name } });
  reportSell(r);
}

function reportSell(r) {
  if (!r || r.ok === false) {
    const reason = (r && r.reason) || "нет связи с вкладкой";
    setStatus("error", reason === "no_rubup_tab" ? "Открой вкладку RubUP (профиль)" : reason === "no_items" ? "Предметов не видно" : "Не удалось: " + reason);
    return;
  }
  const res = r.results || [];
  const opened = res.filter((x) => x.status === "dialog_opened").length;
  const locked = res.filter((x) => x.status === "locked").length;
  if (opened) setStatus("info", "Открыто окон продажи: " + opened + ". Подтверди в RubUP" + (locked ? " · пропущено закрытых: " + locked : ""));
  else if (locked) setStatus("blocked", "Все предметы закрыты условием (" + locked + ")");
  else setStatus("info", "Нечего продавать");
}

$("#btn-inv").addEventListener("click", refreshInventory);

$("#btn-sell-all").addEventListener("click", async () => {
  if (!confirm("Продать ВСЕ доступные предметы по очереди? Каждую продажу подтверждаешь в окне RubUP.")) return;
  setStatus("pending", "Продаю всё по очереди…");
  const r = await send("panel:sell", { opts: { all: true } });
  reportSell(r);
});

$("#btn-extra").addEventListener("click", async () => {
  if (!confirm("EXTRA: быстро прокликать «Продать» по всем предметам и заполнить вывод USDT?\nПодтверждение продажи и подключение кошелька RubUP покажет своими окнами.")) return;
  setStatus("pending", "EXTRA: продаю всё и готовлю вывод…");
  const amount = $("#wd-amount").value.trim() || undefined;
  const r = await send("panel:extra", { opts: { method: "USDT TON", amount } });
  if (!r || r.ok === false) {
    const reason = (r && r.reason) || "нет связи";
    setStatus("error", reason === "no_rubup_tab" ? "Открой вкладку RubUP (профиль)" : "EXTRA не прошло: " + reason);
    return;
  }
  const wd = r.withdraw || {};
  let msg = "EXTRA: открыто продаж " + (r.openedCount || 0);
  if (r.soldCount) msg = "EXTRA: продано " + r.soldCount;
  if (r.lockedCount) msg += ", закрытых " + r.lockedCount;
  if (wd.ok === false && wd.reason === "gated") setStatus("blocked", msg + " · вывод: " + (wd.note || "недоступен в кабинете"));
  else if (wd.ok) setStatus("info", msg + " · вывод USDT заполнен — подключи кошелёк и отправь сам");
  else setStatus("info", msg + " · вывод: " + ((wd && wd.reason) || "не заполнен"));
});

// --- подготовка вывода (локальный предпросчёт через гарды) ------------------
async function loadLimits() {
  return new Promise((resolve) => {
    chrome.storage.local.get(LIMITS_KEY, (o) => resolve((o && o[LIMITS_KEY]) || null));
  });
}

// Заполняем крипто-вывод USDT в кабинете. Kill-switch (лимиты) может запретить.
// Реальную отправку/подключение кошелька делает пользователь — успех не фейкаем.
$("#wd-fill").addEventListener("click", async () => {
  const amount = $("#wd-amount").value.trim();
  const lim = await loadLimits();
  if (lim && lim.enabled === false) {
    setStatus("blocked", "Выводы выключены kill-switch'ом (вкладка «Автоматизация»)");
    return;
  }
  setStatus("pending", "Заполняю форму вывода USDT…");
  const r = await send("panel:withdraw", { opts: { method: "USDT TON", amount: amount || undefined } });
  const box = $("#wd-preview");
  if (!r || r.ok === false) {
    const reason = (r && r.reason) || "нет связи";
    if (reason === "gated") setStatus("blocked", "Кабинет: " + (r.note || "вывод пока недоступен"));
    else if (reason === "no_rubup_tab") setStatus("info", "Открой вкладку RubUP");
    else setStatus("error", "Не удалось: " + reason);
    return;
  }
  box.hidden = false;
  box.innerHTML =
    '<div class="pv-row"><span>Способ</span><b>' + (r.method || "—") + "</b></div>" +
    '<div class="pv-row"><span>Сумма</span><b>' + (r.amountSet || "—") + "</b></div>" +
    '<div class="pv-row"><span>Кошелёк</span><b>' + (r.needsConnect ? "нужно подключить (TonConnect)" : "—") + "</b></div>";
  setStatus("success", "Форма заполнена — подключи кошелёк и нажми «Отправить заявку» в RubUP");
});

// --- кошелёк: генерация в браузере + ШИФРОВАННОЕ сохранение seed под пароль --
// Seed хранится только как AES-256-GCM шифртекст (ключ из пароля через PBKDF2).
// Без пароля не расшифровать; открытым текстом нигде не лежит и не уходит наружу.
const WALLET_KEY = "rubup_wallet";

function loadWallet() {
  return new Promise((r) => chrome.storage.local.get(WALLET_KEY, (o) => r((o && o[WALLET_KEY]) || null)));
}
function b64(buf) {
  const a = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
  return btoa(s);
}
function ub64(str) {
  const s = atob(str);
  const a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a;
}
async function deriveKey(pass, salt, iterations) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}
async function encryptSeed(mnemonicStr, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const iterations = 250000;
  const key = await deriveKey(pass, salt, iterations);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(mnemonicStr));
  return { v: 1, salt: b64(salt), iv: b64(iv), iterations, ct: b64(ct) };
}
async function decryptSeed(enc, pass) {
  const key = await deriveKey(pass, ub64(enc.salt), enc.iterations);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: ub64(enc.iv) }, key, ub64(enc.ct));
  return new TextDecoder().decode(pt);
}
function showWords(arr) {
  const ol = $("#w-words");
  ol.innerHTML = "";
  arr.forEach((word) => {
    const li = document.createElement("li");
    li.textContent = word;
    ol.appendChild(li);
  });
  $("#w-seed").hidden = false;
}
async function renderWallet() {
  const w = await loadWallet();
  $("#w-address").textContent = w ? w.addressFriendly : "не создан";
  $("#w-create").textContent = w ? "Пересоздать кошелёк" : "Создать кошелёк";
  $("#w-reveal").hidden = !(w && w.enc);
}

$("#w-create").addEventListener("click", async () => {
  if (!window.TonWallet || typeof window.TonWallet.createWallet !== "function") {
    setStatus("error", "Модуль кошелька не загружен");
    return;
  }
  const pass = $("#w-pass").value;
  const pass2 = $("#w-pass2").value;
  if (!pass || pass.length < 6) {
    setStatus("blocked", "Задай пароль не короче 6 символов");
    return;
  }
  if (pass !== pass2) {
    setStatus("error", "Пароли не совпадают");
    return;
  }
  const existing = await loadWallet();
  if (existing && !confirm("Уже есть кошелёк. Создать НОВЫЙ? Доступ к старому останется только по ранее записанной фразе.")) return;
  setStatus("pending", "Генерирую кошелёк…");
  let w;
  try {
    w = await window.TonWallet.createWallet();
  } catch (e) {
    setStatus("error", "Не удалось создать кошелёк");
    return;
  }
  let enc;
  try {
    enc = await encryptSeed(w.mnemonic.join(" "), pass);
  } catch (e) {
    setStatus("error", "Не удалось зашифровать seed");
    return;
  }
  showWords(w.mnemonic);
  chrome.storage.local.set({
    [WALLET_KEY]: {
      addressFriendly: w.addressFriendly,
      addressRaw: w.addressRaw,
      publicKeyHex: w.publicKeyHex,
      enc,
      createdAt: Date.now(),
    },
  });
  $("#w-pass").value = "";
  $("#w-pass2").value = "";
  $("#w-saved").onclick = () => {
    $("#w-words").innerHTML = "";
    $("#w-seed").hidden = true;
    try {
      w.mnemonic.fill("");
    } catch (e) {
      /* ignore */
    }
    w = null;
    renderWallet();
    setStatus("success", "Кошелёк создан — seed зашифрован под пароль");
  };
  renderWallet();
  setStatus("success", "Кошелёк создан — запиши фразу и импортируй в Tonkeeper");
});

$("#w-reveal").addEventListener("click", () => {
  $("#w-reveal-box").hidden = !$("#w-reveal-box").hidden;
});
$("#w-reveal-go").addEventListener("click", async () => {
  const w = await loadWallet();
  if (!w || !w.enc) {
    setStatus("info", "Кошелёк ещё не создан");
    return;
  }
  const pass = $("#w-pass-r").value;
  if (!pass) {
    setStatus("blocked", "Введи пароль");
    return;
  }
  setStatus("pending", "Расшифровываю…");
  let seed;
  try {
    seed = await decryptSeed(w.enc, pass);
  } catch (e) {
    setStatus("error", "Неверный пароль");
    return;
  }
  showWords(seed.split(/\s+/));
  seed = "";
  $("#w-pass-r").value = "";
  $("#w-reveal-box").hidden = true;
  $("#w-saved").onclick = () => {
    $("#w-words").innerHTML = "";
    $("#w-seed").hidden = true;
    setStatus("info", "Скрыто");
  };
  setStatus("success", "Фраза показана — скрой после записи");
});

// --- лимиты / автоматизация ------------------------------------------------
async function restoreLimits() {
  const lim = await loadLimits();
  if (!lim) return;
  $("#lim-tx").value = lim.txTon || "";
  $("#lim-day").value = lim.dayTon || "";
  $("#lim-allow").value = (lim.allowlist || []).join("\n");
  $("#lim-enabled").checked = !!lim.enabled;
}

$("#lim-save").addEventListener("click", () => {
  const lim = {
    txTon: $("#lim-tx").value.trim(),
    dayTon: $("#lim-day").value.trim(),
    allowlist: $("#lim-allow").value.split("\n").map((s) => s.trim()).filter(Boolean),
    enabled: $("#lim-enabled").checked,
  };
  chrome.storage.local.set({ [LIMITS_KEY]: lim }, () => {
    setStatus("success", "Лимиты сохранены — успешно выполнено");
  });
});

const autoBox = $("#auto-monitor");
chrome.storage.local.get("rubup_paused", (o) => {
  autoBox.checked = !(o && o.rubup_paused);
});
autoBox.addEventListener("change", () => {
  const paused = !autoBox.checked;
  chrome.storage.local.set({ rubup_paused: paused }, () => {
    setStatus(paused ? "info" : "success", paused ? "Автообновление приостановлено" : "Автообновление включено");
  });
});

// --- старт ------------------------------------------------------------------
(async function init() {
  await restoreLimits();
  await renderWallet();
  // Показываем авто-токен (только для справки) — его создаёт SW.
  const tk = await send("panel:get-token");
  if (tk && typeof tk.token === "string" && $("#relay-token-view")) $("#relay-token-view").value = tk.token;
  const r = await send("panel:get-state");
  if (r && r.state) render(r.state);
  // Запросим свежий статус авторизации при открытии панели.
  const a = await send("panel:detect-auth");
  if (a && a.auth) renderConn(a.auth);
  if (a && a.auth && a.auth.connected) {
    const ac = await send("panel:read-account");
    if (ac && ac.account) renderAccount(ac.account);
  }
})();
