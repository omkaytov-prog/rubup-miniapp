import { handle, json, assertAdmin, HttpError } from "@/server/http";
import { getOwnerIds } from "@/server/rubupAccess";
import { sendMessage } from "@/server/botApi";
import { buildSnapshot, diffSnapshots } from "@/server/monitor";
import { loadSnapshot, saveSnapshot } from "@/server/monitorState";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Tick мониторинга. Дёргается кроном (частота уведомлений = интервал крона;
 * не чаще лимитов будущего API). Снимает состояние, сравнивает с прошлым,
 * шлёт владельцу уведомления об изменениях. Под админ-токеном:
 *   curl -X POST https://<MINIAPP_URL>/api/rubup/monitor -H "authorization: Bearer <ADMIN_TOKEN>"
 *
 * Пока источник не подключён — снимок connected=false, событий нет, ничего не
 * отправляется (возвращает connected:false, events:[]).
 */
export const POST = handle(async (req: Request) => {
  const admin = process.env.ADMIN_TOKEN;
  if (!admin) throw new HttpError(500, "admin_token_unset");
  assertAdmin(req, admin);

  const owners = getOwnerIds();
  const prev = loadSnapshot();
  const next = await buildSnapshot(owners[0]);
  const events = diffSnapshots(prev, next);
  saveSnapshot(next);

  let notified = 0;
  if (events.length > 0 && owners.length > 0 && process.env.TRADER_BOT_TOKEN) {
    const text = `<b>🔔 RubUP Trader</b>\n\n${events.map((e) => e.text).join("\n")}`;
    for (const id of owners) {
      await sendMessage(id, text);
      notified++;
    }
  }

  return json({ ok: true, connected: next.connected, events: events.map((e) => e.kind), notified });
});
