import { handle, json, rateLimit } from "@/server/http";
import { createProofPayload } from "@/server/tonProof";

/** Step 1 of wallet sign-in: a one-time challenge for the wallet to sign. */
export const POST = handle(async (req: Request) => {
  rateLimit(req, "auth", 20, 60_000);
  return json({ payload: createProofPayload() });
});
