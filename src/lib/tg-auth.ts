import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Telegram Mini App authentication.
 * Access is not restricted by Telegram user ID. The server still verifies Telegram's
 * cryptographic initData signature before accepting an identity.
 * Env: TELEGRAM_BOT_TOKEN.
 */

export const SESSION_COOKIE = "tg_session";
export const SESSION_MAX_AGE = 30 * 24 * 60 * 60;
const INIT_DATA_MAX_AGE = 24 * 60 * 60;

const botToken = () => process.env.TELEGRAM_BOT_TOKEN ?? "";

export type VerifiedUser = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
};

const nowSeconds = () => Math.floor(Date.now() / 1000);

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Checks Telegram's signature on initData and returns the verified user, or null. */
export function verifyInitData(initData: string): VerifiedUser | null {
  const token = botToken();
  if (!token || !initData) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const expected = createHmac("sha256", secret).update(dataCheckString).digest("hex");
  if (!safeEqual(expected, hash)) return null;

  const authDate = Number(params.get("auth_date"));
  if (!authDate || nowSeconds() - authDate > INIT_DATA_MAX_AGE || authDate > nowSeconds() + 30) return null;

  try {
    const user = JSON.parse(params.get("user") ?? "") as VerifiedUser;
    return typeof user.id === "number" ? user : null;
  } catch {
    return null;
  }
}

const sessionKey = () => createHmac("sha256", "MiniAppSession").update(botToken()).digest();
const sign = (body: string) => createHmac("sha256", sessionKey()).update(body).digest("base64url");

export function makeSession(id: string): string {
  const body = `${id}.${nowSeconds() + SESSION_MAX_AGE}`;
  return `${body}.${sign(body)}`;
}

export function readSession(value: string | undefined): string | null {
  if (!value || !botToken()) return null;
  const [id, exp, sig] = value.split(".");
  if (!id || !exp || !sig) return null;
  if (!safeEqual(sign(`${id}.${exp}`), sig)) return null;
  if (Number(exp) < nowSeconds()) return null;
  return id;
}
