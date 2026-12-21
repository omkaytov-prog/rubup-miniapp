import { handle, json, assertAdmin, HttpError } from "@/server/http";
import { setMyCommands, setWebhook } from "@/server/botApi";
import { BOT_COMMANDS } from "@/server/bot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Разовая настройка бота: регистрирует команды (меню Telegram) и webhook.
 * Запуск владельцем после деплоя, с админ-токеном:
 *   curl -X POST https://<MINIAPP_URL>/api/bot/setup -H "authorization: Bearer <ADMIN_TOKEN>"
 * Берёт URL из MINIAPP_URL и секрет из BOT_WEBHOOK_SECRET. Токен бота не
 * возвращается и в ответ не попадает.
 */
export const POST = handle(async (req: Request) => {
  const admin = process.env.ADMIN_TOKEN;
  if (!admin) throw new HttpError(500, "admin_token_unset");
  assertAdmin(req, admin);

  const base = process.env.MINIAPP_URL;
  if (!base || !base.startsWith("https://")) throw new HttpError(400, "miniapp_url_unset");
  if (!process.env.TRADER_BOT_TOKEN) throw new HttpError(400, "trader_bot_token_unset");

  const secret = process.env.BOT_WEBHOOK_SECRET || undefined;
  const webhookUrl = `${base.replace(/\/$/, "")}/api/bot/webhook`;

  const commands = await setMyCommands(BOT_COMMANDS);
  const webhook = await setWebhook(webhookUrl, secret);

  return json({ ok: true, webhookUrl, commands, webhook });
});
