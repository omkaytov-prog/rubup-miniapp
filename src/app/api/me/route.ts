import { handle, json } from "@/server/http";
import { currentUser } from "@/server/session";
import { friendlyAddress } from "@/server/ton";

export const GET = handle(async () => {
  const user = await currentUser();
  return json({ user: user ? { address: friendlyAddress(user.address) } : null });
});
