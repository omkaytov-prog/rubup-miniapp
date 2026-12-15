import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Access gate for running the site as a private Telegram Mini App.
 *
 * Telegram signs the Mini App launch data (initData) with the bot token; the server checks that
 * signature, checks the user is on TG_ALLOWED_IDS and then keeps them in through a signed cookie.
 * Env: TELEGRAM_BOT_TOKEN, TG_ALLOWED_IDS (comma-separated numeric Telegram user ids).
 */

export const SESSION_COOKIE = "tg_session";
export const SESSION_MAX_AGE = 30 * 24 * 60 * 60;
const INIT_DATA_MAX_AGE = 24 * 60 * 60;

const botToken = () => process.env.TELEGRAM_BOT_TOKEN ?? "";

/** The owner's other Telegram accounts, allowed in addition to TG_ALLOWED_IDS. */
const OWNER_ACCOUNTS = ["7680112750"];

export const allowedIds = (): Set<string> =>
  new Set([...(process.env.TG_ALLOWED_IDS ?? "").split(/[\s,]+/).filter(Boolean), ...OWNER_ACCOUNTS]);

/** Always on in production (fails closed); in `next dev` only once an allow-list is set. */
export const gateEnabled = () => process.env.NODE_ENV === "production" || allowedIds().size > 0;

/** A Telegram user as carried in a signature-verified initData payload. */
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
  if (!authDate || nowSeconds() - authDate > INIT_DATA_MAX_AGE) return null;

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

/** The user id of a valid, unexpired session of a still-allowed user, or null. */
export function readSession(value: string | undefined): string | null {
  if (!value || !botToken()) return null;
  const [id, exp, sig] = value.split(".");
  if (!id || !exp || !sig) return null;
  if (!safeEqual(sign(`${id}.${exp}`), sig)) return null;
  if (Number(exp) < nowSeconds()) return null;
  return allowedIds().has(id) ? id : null;
}
