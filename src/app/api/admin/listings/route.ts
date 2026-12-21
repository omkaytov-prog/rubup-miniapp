import { config } from "@/server/config";
import { assertAdmin, handle, json, readJson } from "@/server/http";
import { addListing } from "@/server/orders";

/** Admin: put an NFT that the bot wallet owns up for sale. Header: Authorization: Bearer <ADMIN_TOKEN> */
export const POST = handle(async (req: Request) => {
  assertAdmin(req, config.adminToken);
  const body = await readJson<{ nftAddress: string; title: string; imageUrl?: string; priceTon: string }>(req);
  await addListing(body);
  return json({ ok: true }, 201);
});
