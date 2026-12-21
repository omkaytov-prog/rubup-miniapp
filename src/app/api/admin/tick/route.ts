import { config } from "@/server/config";
import { assertAdmin, handle, json } from "@/server/http";
import { tick } from "@/server/orders";

/** Run one payment/delivery pass now. Call it from a cron every 10–30 s in production. */
export const POST = handle(async (req: Request) => {
  assertAdmin(req, config.adminToken);
  await tick(true);
  return json({ ok: true });
});
