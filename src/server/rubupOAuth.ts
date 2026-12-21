// ============================================================================
// Владельческий OAuth-вход в RubUP — СТОРОНА TRADER (клиент контракта из
// docs/RUBUP_TRADER_INTEGRATION.md §2). Здесь НЕ имитируется вход rubup.pro:
// этот модуль лишь создаёт одноразовый state, открывает НАСТОЯЩИЙ владельческий
// endpoint rubup.pro (RUBUP_API_BASE/oauth/authorize) и принимает его колбэк,
// проверяя подпись ticket, state/nonce, TTL, single-use и владельца.
//
// Пока RUBUP_API_BASE/RUBUP_OAUTH_SECRET не заданы — весь вход неактивен
// (fail-closed): rubup.pro-части контракта не существует, и выдумывать её
// endpoint-ы запрещено. Активируется, когда владелец выставит контракт.
// ============================================================================
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { config } from "./config";
import { encryptSeed } from "./walletVault";
import { createOauthState, consumeOauthState, upsertRubupLink } from "./tradeStore";

export type OAuthConfigured = boolean;

/** Готов ли владельческий контракт (база + секрет) — без раскрытия секрета. */
export function oauthConfigured(): OAuthConfigured {
  return Boolean(config.rubupApiBase && config.rubupOAuthSecret);
}

function callbackUrl(): string {
  return `https://${config.appDomain}/api/rubup/oauth/callback`;
}

export type AuthStart = { url: string; expiresAt: number };

/**
 * Создаёт одноразовый state и возвращает URL официального authorize-эндпоинта
 * rubup.pro. null — если контракт не настроен.
 */
export async function startAuth(tgId: number): Promise<AuthStart | null> {
  if (!oauthConfigured()) return null;
  const state = randomBytes(24).toString("base64url");
  const nonce = randomBytes(18).toString("base64url");
  const expiresAt = Date.now() + config.oauthStateTtlMs;
  await createOauthState({ state, nonce, tgId: String(tgId), expiresAt });
  const u = new URL(`${config.rubupApiBase}/oauth/authorize`);
  u.searchParams.set("client", "rubup-trader");
  u.searchParams.set("state", state);
  u.searchParams.set("nonce", nonce);
  u.searchParams.set("redirect_uri", callbackUrl());
  return { url: u.toString(), expiresAt };
}

/**
 * Проверяет подпись ticket общим секретом (HMAC-SHA256, timing-safe).
 * Чистая функция при заданном секрете → тестируется изолированно.
 */
export function verifyTicketSig(ticket: string, sigHex: string): boolean {
  const secret = config.rubupOAuthSecret;
  if (!secret || !ticket || !sigHex) return false;
  const expected = createHmac("sha256", secret).update(ticket).digest();
  let got: Buffer;
  try {
    got = Buffer.from(sigHex, "hex");
  } catch {
    return false;
  }
  return got.length === expected.length && timingSafeEqual(got, expected);
}

export type ExchangeResult =
  | { ok: true; accountId: string; accessToken: string; expiresInSec: number }
  | { ok: false; reason: string };

/**
 * Серверный обмен ticket → access_token на официальном /oauth/token rubup.pro.
 * Реальный HTTP. Никаких выдуманных успехов: любой сбой → ok:false.
 */
export async function exchangeTicket(ticket: string): Promise<ExchangeResult> {
  if (!oauthConfigured()) return { ok: false, reason: "oauth not configured" };
  let res: Response;
  try {
    res = await fetch(`${config.rubupApiBase}/oauth/token`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ client: "rubup-trader", client_secret: config.rubupOAuthSecret, ticket }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (e) {
    return { ok: false, reason: `token request failed: ${(e as Error).message}` };
  }
  if (!res.ok) return { ok: false, reason: `token endpoint HTTP ${res.status}` };
  let body: { account_id?: string; access_token?: string; expires_in?: number };
  try {
    body = (await res.json()) as typeof body;
  } catch {
    return { ok: false, reason: "token response not JSON" };
  }
  if (!body.account_id || !body.access_token) return { ok: false, reason: "token response incomplete" };
  return {
    ok: true,
    accountId: String(body.account_id),
    accessToken: String(body.access_token),
    expiresInSec: Number(body.expires_in ?? 3600),
  };
}

export type CallbackResult = { ok: true; accountId: string } | { ok: false; reason: string };

/**
 * Полный разбор колбэка: гасит state (single-use/TTL/nonce), проверяет подпись
 * ticket и владельца, обменивает ticket на токен, связывает аккаунт RubUP с
 * Telegram ID. Токен хранится только зашифрованным.
 */
export async function handleCallback(params: {
  state: string;
  nonce: string;
  ticket: string;
  sig: string;
  ownerIds: number[];
}): Promise<CallbackResult> {
  if (!oauthConfigured()) return { ok: false, reason: "oauth not configured" };

  const tgId = await consumeOauthState(params.state, params.nonce, Date.now());
  if (!tgId) return { ok: false, reason: "invalid or expired state" };

  // Владелец: только разрешённый Telegram ID (anti-spoof владельца).
  if (!params.ownerIds.map(String).includes(tgId)) return { ok: false, reason: "not an owner" };

  if (!verifyTicketSig(params.ticket, params.sig)) return { ok: false, reason: "bad ticket signature" };

  const ex = await exchangeTicket(params.ticket);
  if (!ex.ok) return ex;

  await upsertRubupLink({
    tgId,
    accountId: ex.accountId,
    encToken: encryptSeed(ex.accessToken), // AES-256-GCM, не открытый текст
    tokenExpiresAt: Date.now() + ex.expiresInSec * 1000,
  });
  return { ok: true, accountId: ex.accountId };
}
