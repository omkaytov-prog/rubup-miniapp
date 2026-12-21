import { assertSameOrigin, handle, json, rateLimit, readJson } from "@/server/http";
import { createSession } from "@/server/session";
import { friendlyAddress } from "@/server/ton";
import { upsertUser, verifyTonProof, type TonProofRequest } from "@/server/tonProof";

/** Step 2 of wallet sign-in: check the signed ton_proof and open a session. */
export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  rateLimit(req, "auth", 20, 60_000);
  const body = await readJson<TonProofRequest>(req);
  const address = await verifyTonProof(body);
  const userId = upsertUser(address);
  await createSession(userId);
  return json({ ok: true, address: friendlyAddress(address) });
});
