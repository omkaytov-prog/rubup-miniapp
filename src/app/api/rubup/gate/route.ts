import { json } from "@/server/http";

/**
 * POST /api/rubup/gate → { status: "ok" }
 * Доступ к Mini App публичный: проверка Telegram ID не применяется.
 */
export async function POST() {
  return json({ status: "ok" });
}
