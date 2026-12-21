import { handle, json, readJson, rateLimit } from "@/server/http";
import { validateInitData } from "@/server/telegram";
import { getOwnerIds, gateState } from "@/server/rubupAccess";

/**
 * POST /api/rubup/gate  { initData: string }  →  { status: "ok" | "denied" | "disabled" }
 *
 * Проверяет, что подписанный Telegram initData принадлежит владельцу
 * (RUBUP_OWNER_ID). Подпись сверяется по BOT_TOKEN серверно — токен клиенту не
 * уходит. Если запор не настроен (нет BOT_TOKEN или RUBUP_OWNER_ID) — отвечает
 * "disabled", и клиент пускает всех (ничего не ломается до добавления ID).
 */
export const POST = handle(async (req: Request) => {
  rateLimit(req, "rubup-gate", 60, 60_000);

  const state = gateState();
  if (state !== "configured") {
    // "no-token" | "no-owner" — запор выключен, доступ открыт.
    return json({ status: "disabled", reason: state });
  }

  const { initData } = await readJson<{ initData?: string }>(req);
  const verified = validateInitData(typeof initData === "string" ? initData : "", {
    maxAgeSeconds: 86_400,
  });

  const uid = verified?.user?.id;
  const ok = !!uid && getOwnerIds().includes(uid);
  return json({ status: ok ? "ok" : "denied" });
});
