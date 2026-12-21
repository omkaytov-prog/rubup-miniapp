// ============================================================================
// RubUP Trader — логика Telegram-бота (webhook).
//
// Что делает: личное меню владельца (Баланс / Инвентарь / Вывести / Пополнить /
// История / Активные / Статистика / Настройки). Данные берёт из AccountSource.
//
// ЧЕСТНАЯ РАМКА: у RubUP нет официального API, поэтому активный источник —
// NotConnectedSource, и каждый раздел пишет «интеграция не подключена» вместо
// выдуманных цифр/предметов. Разделы оживут, когда getAccountSource() вернёт
// источник поверх официального доступа (см. accountSource.ts).
//
// ДОСТУП (fail-CLOSED): пока RUBUP_OWNER_ID не задан — бот не пускает НИКОГО.
// Когда задан — отвечает только этим Telegram ID. Остальные получают отказ.
// ============================================================================

import { sendMessage, editMessageText, answerCallbackQuery } from "./botApi";
import { getOwnerIds } from "./rubupAccess";
import {
  INVENTORY_CATEGORIES,
  WITHDRAW_STATUS_LABEL,
  type InventoryCategory,
} from "@/components/sites/rubup/accountSource";
import { getServerAccountSource } from "./rubupClient";
import { oauthConfigured, startAuth } from "./rubupOAuth";
import { createTradeWallet, walletBalanceNano, walletNfts } from "./tradeWallet";
import { getWallet, saveWallet, logAction, getRubupLinkFull } from "./tradeStore";
import { vaultReady } from "./walletVault";
import { tonRate } from "./tonapi";
import { nanoToTonStr, tonToFiat } from "./trading";
import { config } from "./config";

const accountKeyOf = (tgId: number) => `tg:${tgId}`;

// --- Минимальные типы Telegram Update (только нужные поля) ---
type TgUser = { id: number; first_name?: string; username?: string };
type TgChat = { id: number };
type TgMessage = { message_id: number; from?: TgUser; chat: TgChat; text?: string };
type TgCallbackQuery = { id: string; from: TgUser; message?: TgMessage; data?: string };
export type TgUpdate = { update_id?: number; message?: TgMessage; callback_query?: TgCallbackQuery };

type InlineKb = { inline_keyboard: { text: string; callback_data?: string; web_app?: { url: string }; url?: string }[][] };

const NOT_CONNECTED =
  "⚠️ Интеграция с RubUP не подключена — данные аккаунта недоступны.\n" +
  "У RubUP нет официального API; раздел оживёт, когда появится разрешённый доступ.";

const MENU_TITLE =
  "<b>RubUP Trader</b>\nЛичный центр управления аккаунтом.\n\nВыбери раздел:";

const WELCOME =
  "<b>👋 RubUP Trader</b>\n\n" +
  "Твой личный пульт к аккаунту RubUP прямо в Telegram.\n" +
  "Доступ — только у тебя (по Telegram ID).\n\n" +
  "Нажми кнопку ниже или набери /menu. Полный список — /help.";

const HELP_TEXT =
  "<b>Команды RubUP Trader</b>\n\n" +
  "/menu — главное меню\n" +
  "/balance — 💰 баланс (доступно / заблокировано)\n" +
  "/inventory — 🎁 инвентарь (NFT, Gifts, CS2)\n" +
  "/withdraw — 📤 вывести средства\n" +
  "/deposit — 📥 пополнить\n" +
  "/history — 📜 история выводов\n" +
  "/active — ⏳ активные выводы\n" +
  "/stats — 📊 статистика\n" +
  "/settings — ⚙️ настройки\n" +
  "/help — эта справка\n\n" +
  "<b>TON (реальные данные)</b>\n" +
  "/wallet — 💎 твой TON-кошелёк (адрес, баланс)\n" +
  "/nfts — 🖼 NFT кошелька и рыночные цены\n" +
  "/rate — 💱 курс TON (USD/RUB)\n\n" +
  "<b>Аккаунт RubUP</b>\n" +
  "/link — 🔗 привязать аккаунт RubUP (официальный вход)\n\n" +
  "Перед каждой операцией бот запросит подтверждение.";

/** Для setMyCommands — команды, которые Telegram покажет в меню бота. */
export const BOT_COMMANDS: { command: string; description: string }[] = [
  { command: "menu", description: "Главное меню" },
  { command: "balance", description: "Баланс" },
  { command: "inventory", description: "Инвентарь" },
  { command: "withdraw", description: "Вывести средства" },
  { command: "deposit", description: "Пополнить" },
  { command: "history", description: "История выводов" },
  { command: "active", description: "Активные выводы" },
  { command: "stats", description: "Статистика" },
  { command: "settings", description: "Настройки" },
  { command: "wallet", description: "TON-кошелёк" },
  { command: "nfts", description: "NFT и цены" },
  { command: "rate", description: "Курс TON" },
  { command: "link", description: "Привязать аккаунт RubUP" },
  { command: "help", description: "Справка" },
];

function miniAppUrl(): string | null {
  const u = process.env.MINIAPP_URL;
  return u && u.startsWith("https://") ? u : null;
}

function mainMenuKb(): InlineKb {
  const url = miniAppUrl();
  return {
    inline_keyboard: [
      [
        { text: "💰 Баланс", callback_data: "balance" },
        { text: "🎁 Инвентарь", callback_data: "inv" },
      ],
      [
        { text: "📤 Вывести", callback_data: "withdraw" },
        { text: "📥 Пополнить", callback_data: "deposit" },
      ],
      [
        { text: "📜 История", callback_data: "history" },
        { text: "⏳ Активные", callback_data: "active" },
      ],
      [
        { text: "📊 Статистика", callback_data: "stats" },
        { text: "⚙️ Настройки", callback_data: "settings" },
      ],
      [
        { text: "💎 TON-кошелёк", callback_data: "wallet" },
        { text: "🖼 NFT", callback_data: "nfts" },
      ],
      [{ text: "🔗 Привязать RubUP", callback_data: "link" }],
      ...(url ? [[{ text: "🖥 Открыть мини-апп", web_app: { url } }]] : []),
    ],
  };
}

const backKb: InlineKb = { inline_keyboard: [[{ text: "‹ Меню", callback_data: "menu" }]] };

function invKb(): InlineKb {
  return {
    inline_keyboard: [
      ...INVENTORY_CATEGORIES.map((c) => [{ text: c.label, callback_data: `inv:${c.id}` }]),
      [{ text: "‹ Меню", callback_data: "menu" }],
    ],
  };
}

function confirmKb(action: string): InlineKb {
  return {
    inline_keyboard: [
      [
        { text: "Да", callback_data: `do:${action}` },
        { text: "Отмена", callback_data: "menu" },
      ],
    ],
  };
}

type Section = { text: string; kb: InlineKb };

async function sectionBalance(fromId: number): Promise<Section> {
  const r = await (await getServerAccountSource(fromId)).getBalance();
  if (!r.connected) return { text: `<b>💰 Баланс</b>\n\n${NOT_CONNECTED}`, kb: backKb };
  const b = r.data;
  const text =
    `<b>💰 Баланс</b>\n\n` +
    `Доступно: ${b.available} ${b.currency}\n` +
    `Заблокировано: ${b.locked} ${b.currency}\n` +
    `Обновлено: ${new Date(b.updatedAt).toLocaleString("ru-RU")}`;
  return { text, kb: backKb };
}

async function sectionInventory(cat: InventoryCategory, fromId: number): Promise<Section> {
  const label = INVENTORY_CATEGORIES.find((c) => c.id === cat)?.label ?? "Инвентарь";
  const r = await (await getServerAccountSource(fromId)).getInventory(cat);
  if (!r.connected) return { text: `<b>🎁 ${label}</b>\n\n${NOT_CONNECTED}`, kb: invKb() };
  if (r.data.length === 0) return { text: `<b>🎁 ${label}</b>\n\nПусто.`, kb: invKb() };
  const lines = r.data
    .slice(0, 50)
    .map((i) => `• ${i.name} ×${i.qty}${i.valueStars != null ? ` — ${i.valueStars}★` : ""}`)
    .join("\n");
  return { text: `<b>🎁 ${label}</b>\n\n${lines}`, kb: invKb() };
}

async function sectionHistory(fromId: number): Promise<Section> {
  const r = await (await getServerAccountSource(fromId)).getHistory();
  if (!r.connected) return { text: `<b>📜 История выводов</b>\n\n${NOT_CONNECTED}`, kb: backKb };
  if (r.data.length === 0) return { text: `<b>📜 История выводов</b>\n\nПока пусто.`, kb: backKb };
  const lines = r.data
    .slice(0, 30)
    .map(
      (w) =>
        `• ${new Date(w.createdAt).toLocaleDateString("ru-RU")} — ${w.asset} ×${w.qty} — ` +
        `${WITHDRAW_STATUS_LABEL[w.status]} (${w.id})`,
    )
    .join("\n");
  return { text: `<b>📜 История выводов</b>\n\n${lines}`, kb: backKb };
}

async function sectionActive(fromId: number): Promise<Section> {
  const r = await (await getServerAccountSource(fromId)).getActive();
  if (!r.connected) return { text: `<b>⏳ Активные выводы</b>\n\n${NOT_CONNECTED}`, kb: backKb };
  if (r.data.length === 0) return { text: `<b>⏳ Активные выводы</b>\n\nНезавершённых операций нет.`, kb: backKb };
  const lines = r.data
    .map((w) => `• ${w.asset} ×${w.qty} — ${WITHDRAW_STATUS_LABEL[w.status]} (${w.id})`)
    .join("\n");
  return { text: `<b>⏳ Активные выводы</b>\n\n${lines}`, kb: backKb };
}

function sectionStats(): Section {
  return { text: `<b>📊 Статистика</b>\n\n${NOT_CONNECTED}`, kb: backKb };
}

function sectionSettings(fromId: number): Section {
  const owners = getOwnerIds();
  const text =
    `<b>⚙️ Настройки</b>\n\n` +
    `Твой ID: <code>${fromId}</code>\n` +
    `Владельцев задано: ${owners.length}\n` +
    `Мини-апп: ${miniAppUrl() ? "подключён" : "не задан (MINIAPP_URL)"}\n` +
    `Источник данных: не подключён (нет API RubUP)`;
  return { text, kb: backKb };
}

function sectionWithdrawPrompt(): Section {
  return {
    text:
      `<b>📤 Вывести средства</b>\n\n` +
      `Перед выводом бот покажет актив, количество, получателя, комиссию и итог, ` +
      `и запросит подтверждение.\n\n` +
      `Продолжить?`,
    kb: confirmKb("withdraw"),
  };
}

function sectionDepositPrompt(): Section {
  return {
    text: `<b>📥 Пополнить</b>\n\nОткрыть пополнение в мини-аппе?`,
    kb: confirmKb("deposit"),
  };
}

// Результат действия после подтверждения — честный, без имитации успеха.
async function doWithdraw(fromId: number): Promise<Section> {
  const bal = await (await getServerAccountSource(fromId)).getBalance();
  if (!bal.connected) {
    return {
      text:
        `<b>📤 Вывод</b>\n\n❌ Недоступно: интеграция с RubUP не подключена, ` +
        `подтверждать и отправлять нечего. Операция НЕ выполнена.`,
      kb: backKb,
    };
  }
  // При подключённом источнике здесь будет реальный расчёт и вызов вывода.
  return { text: `<b>📤 Вывод</b>\n\nНет активов для вывода.`, kb: backKb };
}

function doDeposit(): Section {
  const url = miniAppUrl();
  if (url) {
    return {
      text: `<b>📥 Пополнить</b>\n\nОткрой пополнение в мини-аппе:`,
      kb: { inline_keyboard: [[{ text: "🖥 Открыть мини-апп", web_app: { url } }], [{ text: "‹ Меню", callback_data: "menu" }]] },
    };
  }
  return {
    text: `<b>📥 Пополнить</b>\n\nМини-апп не задан (MINIAPP_URL). Пополнение недоступно.`,
    kb: backKb,
  };
}

// --- TON-кошелёк и рынок: РЕАЛЬНЫЕ данные (TONAPI / блокчейн) ---------------

const walletKb: InlineKb = {
  inline_keyboard: [
    [{ text: "🔄 Обновить", callback_data: "wallet" }, { text: "🖼 NFT", callback_data: "nfts" }],
    [{ text: "‹ Меню", callback_data: "menu" }],
  ],
};

async function sectionWallet(fromId: number): Promise<Section> {
  const w = await getWallet(accountKeyOf(fromId));
  if (!w) {
    if (!vaultReady()) {
      return {
        text:
          `<b>💎 TON-кошелёк</b>\n\n❌ Недоступно: не задан ключ шифрования ` +
          `<code>WALLET_ENC_KEY</code>. Без него seed нельзя хранить безопасно.`,
        kb: backKb,
      };
    }
    return {
      text:
        `<b>💎 TON-кошелёк</b>\n\nКошелёк ещё не создан.\n` +
        `Создать новый? Seed будет зашифрован и НЕ показан в чате.`,
      kb: confirmKb("wallet_create"),
    };
  }
  try {
    const [balance, rate] = await Promise.all([walletBalanceNano(w.addressRaw), tonRate()]);
    const ton = nanoToTonStr(balance, 4);
    const usd = tonToFiat(balance, rate.usd).toFixed(2);
    const rub = tonToFiat(balance, rate.rub).toFixed(2);
    return {
      text:
        `<b>💎 TON-кошелёк</b>\n\n` +
        `Адрес:\n<code>${w.addressFriendly}</code>\n\n` +
        `Баланс: <b>${ton} TON</b>\n≈ $${usd} / ₽${rub}`,
      kb: walletKb,
    };
  } catch (e) {
    return {
      text: `<b>💎 TON-кошелёк</b>\n\nАдрес:\n<code>${w.addressFriendly}</code>\n\n⚠️ Баланс недоступен (сеть): ${(e as Error).message}`,
      kb: walletKb,
    };
  }
}

async function doWalletCreate(fromId: number): Promise<Section> {
  const key = accountKeyOf(fromId);
  if (await getWallet(key)) return sectionWallet(fromId); // идемпотентно
  if (!vaultReady()) {
    return { text: `<b>💎 TON-кошелёк</b>\n\n❌ Нет WALLET_ENC_KEY — создание отменено.`, kb: backKb };
  }
  const nw = await createTradeWallet();
  await saveWallet({
    accountKey: key,
    addressRaw: nw.raw,
    addressFriendly: nw.friendly,
    publicKey: nw.publicKeyHex,
    encSeed: nw.encSeed,
  });
  await logAction(key, "wallet.create", { address: nw.friendly });
  return {
    text:
      `<b>💎 TON-кошелёк создан</b>\n\n` +
      `Адрес:\n<code>${nw.friendly}</code>\n\n` +
      `Seed зашифрован и сохранён на сервере. В чат он не выводится.`,
    kb: walletKb,
  };
}

async function sectionNfts(fromId: number): Promise<Section> {
  const w = await getWallet(accountKeyOf(fromId));
  if (!w) return { text: `<b>🖼 NFT</b>\n\nСначала создай TON-кошелёк (/wallet).`, kb: backKb };
  try {
    const [nfts, rate] = await Promise.all([walletNfts(w.addressRaw), tonRate()]);
    if (nfts.length === 0) return { text: `<b>🖼 NFT</b>\n\nНа кошельке нет NFT.`, kb: walletKb };
    const lines = nfts
      .slice(0, 30)
      .map((n) => {
        if (n.sale) {
          const ton = nanoToTonStr(n.sale.priceNano, 2);
          const rub = tonToFiat(n.sale.priceNano, rate.rub).toFixed(0);
          return `• ${n.name} — <b>${ton} TON</b> ≈ ₽${rub}${n.sale.market ? ` (${n.sale.market})` : ""}`;
        }
        return `• ${n.name} — не выставлен`;
      })
      .join("\n");
    return { text: `<b>🖼 NFT (${nfts.length})</b>\n\n${lines}`, kb: walletKb };
  } catch (e) {
    return { text: `<b>🖼 NFT</b>\n\n⚠️ Недоступно (сеть): ${(e as Error).message}`, kb: walletKb };
  }
}

async function sectionRate(): Promise<Section> {
  try {
    const rate = await tonRate();
    return {
      text: `<b>💱 Курс TON</b>\n\n1 TON = $${rate.usd.toFixed(4)} / ₽${rate.rub.toFixed(2)}`,
      kb: backKb,
    };
  } catch (e) {
    return { text: `<b>💱 Курс TON</b>\n\n⚠️ Недоступно: ${(e as Error).message}`, kb: backKb };
  }
}

// --- Привязка аккаунта RubUP (официальный владельческий вход) ---------------
// Инициируется только здесь, внутри бота, уже закрытого по владельцу.
// Пока RUBUP_API_BASE/RUBUP_OAUTH_SECRET не заданы — вход неактивен (честно).
async function sectionLink(fromId: number): Promise<Section> {
  if (!oauthConfigured()) {
    return {
      text:
        `<b>🔗 Привязка RubUP</b>\n\n` +
        `❌ Официальный доступ к RubUP не настроен ` +
        `(нет <code>RUBUP_API_BASE</code> / <code>RUBUP_OAUTH_SECRET</code>).\n\n` +
        `Привязка оживёт, когда владелец выставит endpoint-ы <code>/oauth/authorize</code>, ` +
        `<code>/oauth/token</code> и <code>/trader/*</code> ` +
        `(контракт — docs/RUBUP_TRADER_INTEGRATION.md). До этого данные аккаунта честно «не подключено».`,
      kb: backKb,
    };
  }
  const link = await getRubupLinkFull(String(fromId));
  const auth = await startAuth(fromId);
  if (!auth) {
    return { text: `<b>🔗 Привязка RubUP</b>\n\n❌ Не удалось создать ссылку входа.`, kb: backKb };
  }
  const expMin = Math.round(config.oauthStateTtlMs / 60_000);
  const expired = link?.tokenExpiresAt != null && link.tokenExpiresAt <= Date.now();
  const status =
    link && link.status === "linked"
      ? `Текущая привязка: аккаунт <code>${link.accountId}</code>` +
        `${expired ? " — токен истёк, войди заново" : ""}\n\n`
      : `Аккаунт ещё не привязан.\n\n`;
  return {
    text:
      `<b>🔗 Привязка RubUP</b>\n\n` +
      status +
      `Нажми кнопку и войди на rubup.pro официальным входом. ` +
      `Ссылка одноразовая и действует ${expMin} мин.`,
    kb: {
      inline_keyboard: [
        [{ text: "🔐 Войти в RubUP", url: auth.url }],
        [{ text: "‹ Меню", callback_data: "menu" }],
      ],
    },
  };
}

async function route(data: string, fromId: number): Promise<Section> {
  if (data === "menu") return { text: MENU_TITLE, kb: mainMenuKb() };
  if (data === "wallet") return sectionWallet(fromId);
  if (data === "nfts") return sectionNfts(fromId);
  if (data === "rate") return sectionRate();
  if (data === "link") return sectionLink(fromId);
  if (data === "do:wallet_create") return doWalletCreate(fromId);
  if (data === "balance") return sectionBalance(fromId);
  if (data === "inv") return { text: `<b>🎁 Инвентарь</b>\n\nВыбери категорию:`, kb: invKb() };
  if (data.startsWith("inv:")) {
    const cat = data.slice(4) as InventoryCategory;
    const valid = INVENTORY_CATEGORIES.some((c) => c.id === cat);
    return valid ? sectionInventory(cat, fromId) : { text: MENU_TITLE, kb: mainMenuKb() };
  }
  if (data === "history") return sectionHistory(fromId);
  if (data === "active") return sectionActive(fromId);
  if (data === "stats") return sectionStats();
  if (data === "settings") return { text: "", kb: backKb }; // settings нуждается в fromId → заполняется в handleUpdate
  if (data === "withdraw") return sectionWithdrawPrompt();
  if (data === "deposit") return sectionDepositPrompt();
  if (data === "do:withdraw") return doWithdraw(fromId);
  if (data === "do:deposit") return doDeposit();
  return { text: MENU_TITLE, kb: mainMenuKb() };
}

export async function handleUpdate(update: TgUpdate): Promise<void> {
  const msg = update.message;
  const cq = update.callback_query;
  const fromId = msg?.from?.id ?? cq?.from?.id;
  const chatId = msg?.chat?.id ?? cq?.message?.chat?.id;
  if (!fromId || !chatId) return;
  if (!process.env.TRADER_BOT_TOKEN) return;

  // --- Owner gate (fail-CLOSED) ---
  const owners = getOwnerIds();
  if (owners.length === 0) {
    await sendMessage(chatId, "Бот не настроен: не задан RUBUP_OWNER_ID. Доступ закрыт.");
    if (cq) await answerCallbackQuery(cq.id);
    return;
  }
  if (!owners.includes(fromId)) {
    await sendMessage(chatId, "⛔ Доступ ограничен. Это приватный инструмент владельца.");
    if (cq) await answerCallbackQuery(cq.id);
    return;
  }

  // --- Команды (слэш-команды) ---
  if (msg?.text) {
    const cmd = msg.text.trim().split(/\s+/)[0].replace(/@.*$/, "").toLowerCase();
    const map: Record<string, string> = {
      "/menu": "menu",
      "/balance": "balance",
      "/inventory": "inv",
      "/inv": "inv",
      "/withdraw": "withdraw",
      "/deposit": "deposit",
      "/history": "history",
      "/active": "active",
      "/stats": "stats",
      "/settings": "settings",
      "/wallet": "wallet",
      "/nfts": "nfts",
      "/rate": "rate",
      "/link": "link",
    };
    if (cmd === "/start") {
      await sendMessage(chatId, WELCOME, mainMenuKb());
    } else if (cmd === "/help") {
      await sendMessage(chatId, HELP_TEXT, mainMenuKb());
    } else if (map[cmd]) {
      const section = map[cmd] === "settings" ? sectionSettings(fromId) : await route(map[cmd], fromId);
      await sendMessage(chatId, section.text || MENU_TITLE, section.kb);
    } else {
      await sendMessage(chatId, "Команда не распознана. /help — список команд.", mainMenuKb());
    }
    return;
  }

  // --- Нажатия кнопок ---
  if (cq) {
    await answerCallbackQuery(cq.id);
    const data = cq.data ?? "menu";
    const section = data === "settings" ? sectionSettings(fromId) : await route(data, fromId);
    const mid = cq.message?.message_id;
    if (mid) await editMessageText(chatId, mid, section.text, section.kb);
    else await sendMessage(chatId, section.text, section.kb);
  }
}
