import { handle, json, assertAdmin, HttpError } from "@/server/http";
import { buildSnapshot, diffSnapshots } from "@/server/monitor";
import { loadSnapshot, saveSnapshot } from "@/server/monitorState";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Снимает состояние подключённого аккаунта по защищённому admin endpoint.
 * Уведомления владельцу отключены: прежний owner ID allow-list удалён,
 * поэтому маршрут не должен угадывать получателя или восстанавливать allow-list.
 */
export const POST = handle(async (req: Request) => {
  const admin = process.env.ADMIN_TOKEN;
  if (!admin) throw new HttpError(500, "admin_token_unset");
  assertAdmin(req, admin);

  const prev = loadSnapshot();
  const next = await buildSnapshot();
  const events = diffSnapshots(prev, next);
  saveSnapshot(next);

  return json({
    ok: true,
    connected: next.connected,
    events: events.map((event) => event.kind),
    notified: 0,
  });
});
