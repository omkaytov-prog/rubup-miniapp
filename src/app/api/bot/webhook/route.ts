import { handleUpdate, type TgUpdate } from "@/server/bot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Telegram webhook. Проверяет секретный заголовок (если задан
 * BOT_WEBHOOK_SECRET), обрабатывает апдейт и ВСЕГДА отвечает 200 — иначе
 * Telegram будет слать повторы. Доступ по ID — внутри handleUpdate (fail-closed).
 */
export async function POST(req: Request): Promise<Response> {
  const secret = process.env.BOT_WEBHOOK_SECRET;
  if (secret && req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return new Response("forbidden", { status: 403 });
  }

  let update: TgUpdate | null = null;
  try {
    update = (await req.json()) as TgUpdate;
  } catch {
    return Response.json({ ok: true });
  }

  try {
    if (update) await handleUpdate(update);
  } catch (e) {
    console.error("[bot]", e instanceof Error ? e.message : e);
  }
  return Response.json({ ok: true });
}
