/** Cookie sessions. The cookie holds a random token; the DB keeps only its hash. */
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { config } from "./config";
import { db, now } from "./db";
import { HttpError } from "./http";

const COOKIE = "sid";
const hash = (t: string) => createHash("sha256").update(t).digest("hex");

export type SessionUser = { id: number; address: string };

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expires = now() + config.sessionTtlMs;
  db().prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(hash(token), userId, expires);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, // JavaScript on the page cannot read it (protects against XSS theft)
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // not sent on cross-site POSTs (CSRF)
    path: "/",
    expires: new Date(expires),
  });
}

export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = db()
    .prepare(
      `SELECT u.id, u.address FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .get(hash(token), now()) as SessionUser | undefined;
  return row ?? null;
}

export async function requireUser(): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) throw new HttpError(401, "not_signed_in");
  return u;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) db().prepare("DELETE FROM sessions WHERE token_hash = ?").run(hash(token));
  jar.delete(COOKIE);
}
