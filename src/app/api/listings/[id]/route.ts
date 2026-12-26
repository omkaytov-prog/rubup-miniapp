import type { NextRequest } from "next/server";
import { handle, HttpError, json, rateLimit } from "@/server/http";
import { getListing, publicListing } from "@/server/orders";

export const GET = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  rateLimit(req, "read", 120, 60_000);
  const { id } = await ctx.params;
  const listing = /^\d+$/.test(id) ? getListing(Number(id)) : undefined;
  if (!listing || listing.status === "hidden") throw new HttpError(404, "not_found");
  return json(publicListing(listing));
});
