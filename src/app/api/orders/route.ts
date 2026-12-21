import { assertSameOrigin, handle, HttpError, json, rateLimit, readJson } from "@/server/http";
import { createOrder, listOwnOrders, publicOrder, tick } from "@/server/orders";
import { requireUser } from "@/server/session";

/** My orders. */
export const GET = handle(async (req: Request) => {
  rateLimit(req, "read", 120, 60_000);
  const user = await requireUser();
  await tick();
  return json({ items: listOwnOrders(user).map(publicOrder) });
});

/** Create an order. The browser sends ONLY the listing id; price and pay-to come from the server. */
export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  rateLimit(req, "order", 10, 60_000);
  const user = await requireUser();
  const { listingId } = await readJson<{ listingId: unknown }>(req);
  if (typeof listingId !== "number" || !Number.isInteger(listingId)) throw new HttpError(400, "bad_listing_id");
  const order = await createOrder(user, listingId);
  return json(publicOrder(order), 201);
});
