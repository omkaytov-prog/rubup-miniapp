import { assertSameOrigin, handle, json } from "@/server/http";
import { destroySession } from "@/server/session";

export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  await destroySession();
  return json({ ok: true });
});
