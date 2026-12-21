// Тонкий клиент Telegram Bot API бота RubUP Trader (@panelBiss_bot).
// Токен берётся из process.env.TRADER_BOT_TOKEN — это ОТДЕЛЬНЫЙ бот, не тот,
// что открывает мини-апп (у мини-аппа свой бот и свой BOT_TOKEN для проверки
// initData). Токен клиенту никогда не уходит.

type Json = Record<string, unknown>;

async function call<T = Json>(method: string, payload: Json): Promise<T> {
  const token = process.env.TRADER_BOT_TOKEN;
  if (!token) throw new Error("TRADER_BOT_TOKEN unset");
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  return (await res.json()) as T;
}

export function sendMessage(chatId: number, text: string, replyMarkup?: Json) {
  return call("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export function editMessageText(chatId: number, messageId: number, text: string, replyMarkup?: Json) {
  return call("editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export function answerCallbackQuery(callbackQueryId: string, text?: string) {
  return call("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    ...(text ? { text } : {}),
  });
}

export function setMyCommands(commands: { command: string; description: string }[]) {
  return call("setMyCommands", { commands });
}

export function setWebhook(url: string, secretToken?: string) {
  return call("setWebhook", {
    url,
    allowed_updates: ["message", "callback_query"],
    ...(secretToken ? { secret_token: secretToken } : {}),
  });
}
