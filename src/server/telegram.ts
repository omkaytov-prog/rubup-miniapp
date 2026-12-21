import { createHmac } from "node:crypto";

/**
 * Validate Telegram Mini App initData (the `window.Telegram.WebApp.initData`
 * query string) per the official scheme:
 *   secret = HMAC_SHA256(key="WebAppData", msg=BOT_TOKEN)
 *   hash   = HMAC_SHA256(key=secret, msg=data_check_string)
 * where data_check_string is every field except `hash`, sorted by key and
 * joined by "\n" as "key=value".
 *
 * The bot token is read from process.env.BOT_TOKEN at call time — it lives only
 * in .env.local and is never shipped to the client.
 *
 * Returns the parsed, verified fields on success, or null on any failure.
 */
export type TelegramInitData = {
  user?: {
    id: number;
    first_name?: string;
    last_name?: string;
    username?: string;
    language_code?: string;
    is_premium?: boolean;
    photo_url?: string;
  };
  auth_date: number;
  query_id?: string;
  start_param?: string;
  raw: Record<string, string>;
};

export function validateInitData(
  initData: string,
  opts: { botToken?: string; maxAgeSeconds?: number } = {},
): TelegramInitData | null {
  const botToken = opts.botToken ?? process.env.BOT_TOKEN;
  if (!botToken || !initData) return null;

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;

  const pairs: string[] = [];
  const raw: Record<string, string> = {};
  for (const [key, value] of params) {
    if (key === "hash") continue;
    raw[key] = value;
    pairs.push(`${key}=${value}`);
  }
  pairs.sort();
  const dataCheckString = pairs.join("\n");

  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const computed = createHmac("sha256", secret).update(dataCheckString).digest("hex");

  // Constant-time-ish compare (lengths are fixed hex, so length check is safe).
  if (computed.length !== hash.length || !timingSafeEqualHex(computed, hash)) {
    return null;
  }

  const authDate = Number(raw.auth_date ?? 0);
  if (!authDate) return null;
  const maxAge = opts.maxAgeSeconds ?? 86400; // default: 24h
  if (maxAge > 0 && Date.now() / 1000 - authDate > maxAge) return null;

  let user: TelegramInitData["user"];
  if (raw.user) {
    try {
      user = JSON.parse(raw.user);
    } catch {
      return null;
    }
  }

  return {
    user,
    auth_date: authDate,
    query_id: raw.query_id,
    start_param: raw.start_param,
    raw,
  };
}

function timingSafeEqualHex(a: string, b: string): boolean {
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
