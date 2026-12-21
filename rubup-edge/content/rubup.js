// ============================================================================
// Content script на РАЗРЕШЁННЫХ страницах RubUP. Работает только с ВИДИМЫМ
// интерфейсом: читает признаки входа и нажимает доступную пользователю кнопку
// создания ссылки. НЕ читает cookies/токены/заголовки, ничего наружу не шлёт,
// сессию не снимает. Все селекторы — из shared/selectors.config.js (пока пусто).
// ============================================================================
(function () {
  const S = typeof RUBUP_SELECTORS !== "undefined" ? RUBUP_SELECTORS : null;
  const configured = !!(S && Array.isArray(S.authSignals) && S.authSignals.length);

  // Определение состояния авторизации по ПОДТВЕРЖДАЕМЫМ видимым признакам.
  function detectAuth() {
    if (!configured) return { status: "needs_config", connected: false };
    // Видна форма логина → точно НЕ авторизован (приоритетный признак).
    if (S.loginSignal && document.querySelector(S.loginSignal)) {
      return { status: "ok", connected: false, sections: [] };
    }
    // Залогинен, если формы входа нет (отрицательный признак проверен выше) и
    // виден ХОТЯ БЫ ОДИН признак кабинета (аватар/баланс). "some", а не "every":
    // если RubUP переименует один из классов, детект не сломается целиком.
    const connected = S.authSignals.some((sel) => sel && document.querySelector(sel));
    let sections = [];
    if (connected && S.sectionNav) {
      try {
        sections = Array.from(document.querySelectorAll(S.sectionNav))
          .map((n) => (n.textContent || "").trim())
          .filter(Boolean)
          .slice(0, 30);
      } catch (e) {
        sections = [];
      }
    }
    return { status: "ok", connected, sections };
  }

  function visibleBlocker() {
    if (!S || !Array.isArray(S.blockers)) return false;
    return S.blockers.some((sel) => sel && document.querySelector(sel));
  }

  // Это НАСТОЯЩАЯ ссылка входа? Паритет с воркером (worker.mjs): https rubup.pro
  // ИЛИ https t.me/rubup(_bot) именно со start=login. Так расширение не пушит в
  // кнопку случайный t.me/rubup без входа — иначе «нажмите принять» вёл бы в
  // никуда. Хост-allowlist на сервере остаётся вторым рубежом.
  function isLoginLink(u) {
    try {
      const x = new URL(u);
      if (x.protocol !== "https:") return false;
      const h = x.hostname.toLowerCase();
      if (h === "rubup.pro" || h.endsWith(".rubup.pro")) return true;
      if (h === "t.me" && /^\/rubup(_bot)?$/i.test(x.pathname)) return /[?&]start=login/i.test(x.search);
      return false;
    } catch (e) {
      return false;
    }
  }

  function readCreatedLink() {
    if (!S || !S.createdLinkTarget) return null;
    const el = document.querySelector(S.createdLinkTarget);
    if (!el) return null;
    // Ссылка входа — это <a>, поэтому сначала href; иначе value/textContent.
    const href = el.getAttribute ? el.getAttribute("href") : null;
    const cand = href && /^(https?:|tg:)/i.test(href) ? href : (el.value || el.textContent || "").trim();
    // Отдаём ТОЛЬКО если это настоящая ссылка входа (иначе кнопка вела бы в никуда).
    return cand && isLoginLink(cand) ? cand : null;
  }

  function waitFor(fn, ms) {
    return new Promise((resolve) => {
      const t0 = Date.now();
      const id = setInterval(() => {
        let v = null;
        try {
          v = fn();
        } catch (e) {
          v = null;
        }
        if (v || Date.now() - t0 > ms) {
          clearInterval(id);
          resolve(v || null);
        }
      }, 150);
    });
  }

  // Получение ссылки входа через доступный пользователю интерфейс. Блокеры не
  // обходим. Если задана кнопка повторного запроса — жмём и ждём НОВУЮ ссылку;
  // иначе отдаём ссылку, которая СЕЙЧАС показана на гостевом экране входа.
  async function createLink() {
    if (!S || !S.createdLinkTarget) return { status: "needs_config" };
    if (visibleBlocker()) return { status: "needs_user_action" };
    // СНАЧАЛА читаем ссылку, которая УЖЕ показана на экране входа (владелец нажал
    // «Войти» — ссылка появилась). НЕ жмём «Получить новую»: это прокрутило бы
    // login-токен, который владелец собирается подтвердить. Кнопку жмём только
    // если готовой ссылки на экране нет совсем.
    const cur = readCreatedLink();
    if (cur) return { status: "ok", url: cur, expiresAt: null };
    if (S.createLinkButton) {
      const btn = document.querySelector(S.createLinkButton);
      if (btn) {
        const before = readCreatedLink();
        try {
          btn.click();
        } catch (e) {
          return { status: "click_failed" };
        }
        const fresh = await waitFor(() => {
          const v = readCreatedLink();
          return v && v !== before ? v : null;
        }, 6000);
        if (visibleBlocker()) return { status: "needs_user_action" };
        if (fresh) return { status: "ok", url: fresh, expiresAt: null };
      }
    }
    // Ни кнопки, ни ссылки, и форма входа не видна → это залогиненная вкладка
    // кабинета, гостевой ссылки входа тут нет.
    if (S.loginSignal && !document.querySelector(S.loginSignal)) {
      return { status: "logged_in_no_link" };
    }
    return { status: "no_link" };
  }

  // §5 Чтение ВИДИМЫХ данных кабинета из DOM (не API). Отдаём только то, что
  // реально отрисовано на открытой странице. Пустой селектор → пустой раздел.
  function readAccount() {
    const a = (S && S.account) || {};
    const auth = detectAuth();
    const res = { connected: !!auth.connected, status: auth.status, balance: null, inventory: [], history: [] };
    if (a.balance) {
      const b = document.querySelector(a.balance);
      if (b) res.balance = (b.textContent || "").trim() || null;
    }
    res.inventory = readInventory();
    if (a.historyRow) {
      res.history = [...document.querySelectorAll(a.historyRow)]
        .slice(0, 100)
        .map((el) => (el.textContent || "").trim().slice(0, 120));
    }
    return res;
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // §продажа Чтение инвентаря из DOM: имя, цена, флаг блокировки «Закрыт условием».
  function readInventory() {
    const inv = (S && S.account && S.account.inventory) || {};
    if (!inv.item) return [];
    return [...document.querySelectorAll(inv.item)].slice(0, 200).map((card, i) => {
      const name = inv.name ? (card.querySelector(inv.name) || {}).textContent : null;
      const price = inv.price ? (card.querySelector(inv.price) || {}).textContent : null;
      const locked = inv.lockedBadge ? !!card.querySelector(inv.lockedBadge) : false;
      return { index: i, name: (name || "").trim() || null, price: (price || "").trim() || null, locked };
    });
  }

  // Кнопка действия на карточке: все имеют ОДИН класс, различаем по тексту.
  function cardButton(card, text) {
    const inv = (S && S.account && S.account.inventory) || {};
    if (!inv.actionButton) return null;
    return [...card.querySelectorAll(inv.actionButton)].find((b) => (b.textContent || "").trim() === text) || null;
  }

  // §продажа Продажа. Жмём «Продать» на карточке — это ОТКРЫВАЕТ собственный
  // диалог RubUP; окончательное подтверждение делает пользователь в окне RubUP
  // (диалог подтверждения не снят — единственный предмет был заблокирован).
  // Заблокированные («Закрыт условием») пропускаем, успех НЕ выдумываем.
  async function sellItems(opts) {
    const inv = (S && S.account && S.account.inventory) || {};
    if (!inv.item || !inv.actionButton) return { ok: false, reason: "needs_config" };
    const cards = [...document.querySelectorAll(inv.item)];
    if (!cards.length) return { ok: false, reason: "no_items" };
    const results = [];
    for (const card of cards) {
      const nm = inv.name ? ((card.querySelector(inv.name) || {}).textContent || "").trim() : "";
      if (!opts.all) {
        if (opts.name && nm !== opts.name) continue;
        if (opts.index != null && cards.indexOf(card) !== opts.index) continue;
      }
      const locked = inv.lockedBadge ? !!card.querySelector(inv.lockedBadge) : false;
      if (locked) {
        results.push({ name: nm, status: "locked", note: "Закрыт условием" });
        continue;
      }
      const btn = cardButton(card, inv.sellText || "Продать");
      if (!btn) {
        results.push({ name: nm, status: "no_button" });
        continue;
      }
      try {
        btn.click();
      } catch (e) {
        results.push({ name: nm, status: "click_failed" });
        continue;
      }
      await sleep(350);
      results.push({ name: nm, status: "dialog_opened", note: "Подтверди продажу в окне RubUP" });
      if (!opts.all) break; // по одному, если не «продать всё»
    }
    return { ok: true, results };
  }

  // §вывод Крипто-вывод USDT: переключаем вкладку, раскрываем «Криптовалюта»,
  // выбираем способ и ставим сумму. Подключение кошелька (TonConnect) и
  // «Отправить заявку» НЕ жмём — это подтверждает пользователь. Гейт кабинета
  // («Вывод пока недоступен») уважаем, успех не фейкаем.
  async function withdrawCrypto(opts) {
    const w = (S && S.account && S.account.withdraw) || {};
    if (!w.amount || !w.submit) return { ok: false, reason: "needs_config" };
    if (w.tab) {
      const t = document.querySelector(w.tab);
      if (t) {
        t.click();
        await sleep(300);
      }
    }
    if (!document.querySelector(w.form)) {
      const cryptoBtn = [...document.querySelectorAll("button")].find(
        (b) => /Криптовалюта/.test(b.textContent || "") && (b.textContent || "").trim().length < 40
      );
      if (cryptoBtn) {
        cryptoBtn.click();
        await sleep(400);
      }
    }
    if (w.gateText && (document.body.innerText || "").includes(w.gateText)) {
      return { ok: false, reason: "gated", note: w.gateText };
    }
    const wantText = opts.method || "USDT TON";
    let picked = null;
    if (w.methodRadio) {
      for (const r of document.querySelectorAll(w.methodRadio)) {
        const lab = r.closest("label");
        if (lab && new RegExp(wantText, "i").test(lab.textContent || "")) {
          r.click();
          picked = wantText;
          await sleep(200);
          break;
        }
      }
    }
    let amountSet = null;
    const amt = document.querySelector(w.amount);
    if (amt && opts.amount != null) {
      amt.value = String(opts.amount);
      amt.dispatchEvent(new Event("input", { bubbles: true }));
      amountSet = amt.value;
    }
    const needsConnect = !!(w.connectWallet && document.querySelector(w.connectWallet));
    return {
      ok: true,
      method: picked,
      amountSet,
      needsConnect,
      note: "Подключи TON-кошелёк и нажми «Отправить заявку» сам",
    };
  }

  // §extra Экстренно: распродать ВЕСЬ инвентарь максимально быстро, затем
  // заполнить крипто-вывод USDT. Авто-подтверждение продажи — ТОЛЬКО если снят
  // селектор диалога RubUP (inventory.sellConfirm); иначе быстро открываем
  // диалоги, подтверждение/подключение кошелька делает пользователь. Успех не
  // выдумываем: возвращаем, что реально произошло.
  async function extraRun(opts) {
    opts = opts || {};
    const inv = (S && S.account && S.account.inventory) || {};
    const sell = [];
    if (inv.item && inv.actionButton) {
      const cards = [...document.querySelectorAll(inv.item)];
      for (const card of cards) {
        const nm = inv.name ? ((card.querySelector(inv.name) || {}).textContent || "").trim() : "";
        const locked = inv.lockedBadge ? !!card.querySelector(inv.lockedBadge) : false;
        if (locked) {
          sell.push({ name: nm, status: "locked", note: "Закрыт условием" });
          continue;
        }
        const btn = cardButton(card, inv.sellText || "Продать");
        if (!btn) {
          sell.push({ name: nm, status: "no_button" });
          continue;
        }
        try {
          btn.click();
        } catch (e) {
          sell.push({ name: nm, status: "click_failed" });
          continue;
        }
        let confirmed = false;
        if (inv.sellConfirm) {
          const cb = await waitFor(() => document.querySelector(inv.sellConfirm), 1500);
          if (cb) {
            try {
              cb.click();
              confirmed = true;
            } catch (e) {
              /* ignore */
            }
          }
        }
        sell.push({ name: nm, status: confirmed ? "sold_clicked" : "dialog_opened" });
        await sleep(inv.sellConfirm ? 120 : 250);
      }
    } else {
      return { ok: false, reason: "needs_config" };
    }
    let withdraw = null;
    try {
      withdraw = await withdrawCrypto({ method: opts.method || "USDT TON", amount: opts.amount });
    } catch (e) {
      withdraw = { ok: false, reason: "withdraw_error" };
    }
    const soldCount = sell.filter((s) => s.status === "sold_clicked").length;
    const openedCount = sell.filter((s) => s.status === "dialog_opened").length;
    const lockedCount = sell.filter((s) => s.status === "locked").length;
    return { ok: true, sell, soldCount, openedCount, lockedCount, withdraw, fullAuto: !!inv.sellConfirm };
  }

  chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
    if (!msg || !msg.type) return false;
    if (msg.type === "ext:extra") {
      extraRun(msg.opts || {}).then(reply);
      return true;
    }
    if (msg.type === "ext:detect-auth") {
      reply(detectAuth());
      return true;
    }
    if (msg.type === "ext:create-link") {
      createLink().then(reply);
      return true; // асинхронный reply
    }
    if (msg.type === "ext:read-account") {
      reply(readAccount());
      return true;
    }
    if (msg.type === "ext:read-inventory") {
      reply({ inventory: readInventory() });
      return true;
    }
    if (msg.type === "ext:sell") {
      sellItems(msg.opts || {}).then(reply);
      return true;
    }
    if (msg.type === "ext:withdraw") {
      withdrawCrypto(msg.opts || {}).then(reply);
      return true;
    }
    return false;
  });

  // Пассивно сообщаем статус входа при загрузке и при изменениях DOM (дебаунс).
  let pushTimer = null;
  function pushAuth() {
    try {
      chrome.runtime.sendMessage({ type: "rubup:auth", auth: detectAuth() });
    } catch (e) {
      /* SW спит — проснётся на следующем сообщении */
    }
  }
  function schedulePush() {
    if (pushTimer) return;
    pushTimer = setTimeout(() => {
      pushTimer = null;
      pushAuth();
    }, 500);
  }
  pushAuth();
  try {
    const mo = new MutationObserver(schedulePush);
    mo.observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {
    /* ignore */
  }
})();
