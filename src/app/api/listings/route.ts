import type { NextRequest } from "next/server";
import { handle, json, rateLimit } from "@/server/http";
import { listListings, publicListing } from "@/server/orders";

export const GET = handle(async (req: NextRequest) => {
  rateLimit(req, "read", 120, 60_000);
  const limit = Math.min(Math.max(Number(req.nextUrl.searchParams.get("limit")) || 24, 1), 100);
  const offset = Math.max(Number(req.nextUrl.searchParams.get("offset")) || 0, 0);
  return json({ items: listListings(limit, offset).map(publicListing) });
});
