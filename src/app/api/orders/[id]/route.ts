import type { NextRequest } from "next/server";
import { handle, json, rateLimit } from "@/server/http";
import { getOwnOrder, publicOrder, tick } from "@/server/orders";
import { requireUser } from "@/server/session";

/** Order status. Polling this also checks the blockchain for the payment. */
export const GET = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  rateLimit(req, "read", 120, 60_000);
  const user = await requireUser();
  const { id } = await ctx.params;
  await tick();
  return json(publicOrder(getOwnOrder(user, id)));
});
