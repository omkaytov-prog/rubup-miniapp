// ============================================================================
// Постоянное хранилище данных RubUP Trader поверх libSQL (@libsql/client).
//
// ЗАЧЕМ ОТДЕЛЬНО ОТ db.ts: таблицы магазина остаются на node:sqlite (db.ts), а
// данные Trader (кошельки, привязки RubUP, oauth-state, выводы, журнал) выносим
// в libSQL, чтобы они ПЕРЕЖИВАЛИ рестарт на Vercel (эфемерная ФС).
//
// ВЫБОР БД — одним переключателем:
//   • задан TRADER_DATABASE_URL (напр. libsql://<db>.turso.io) → РЕАЛЬНАЯ Turso,
//     токен из TRADER_DATABASE_AUTH_TOKEN (секрет, только в env);
//   • не задан → локальный файл config.traderDbPath (dev/локально; на Vercel это
//     по-прежнему эфемерно — для прод-persistence задай URL Turso).
// Деньги — nanoTON в TEXT. Секретов в логах нет.
// ============================================================================
import { createClient, type Client, type InValue } from "@libsql/client";
import path from "node:path";
import os from "node:os";
import { readFileSync, writeFileSync } from "node:fs";
import { config } from "./config";

// --- Fallback-хранилище релея без БД -----------------------------------------
// Если Turso не настроен (нет TRADER_DATABASE_URL), писать в libSQL-файл на
// Vercel нельзя (ФС read-only) — запись падает. Чтобы релей ссылки входа всё же
// работал без внешней БД, ссылку/токен релея держим в файле во временной папке
// (/tmp на Vercel). Это НЕ межинстансно-надёжно (у разных лямбд свой /tmp), но
// при низком трафике один тёплый инстанс обычно переиспользуется, а воркер шлёт
// ссылку часто, так что промах самоизлечивается. Для 100% надёжности — Turso.
type RelayTmp = {
  // extAt — когда последнюю ссылку прислало РАСШИРЕНИЕ (источник ext). Нужен для
  // приоритета: пока расширение активно, пуши воркера не перезаписывают ссылку,
  // чтобы вход вёл в сессию расширения (которой оно и управляет), а не в скрытый
  // профиль воркера.
  link?: { url: string; expiresAt: number | null; updatedAt: number; extAt?: number | null };
  token?: string; // legacy single-token (TOFU прежних релизов), складываем в tokens
  tokens?: string[]; // доверенные токены записи (воркер + расширение), не более RELAY_TOKEN_MAX
};

// Сколько независимых источников пуша доверяем (воркер + расширение + запас).
// Это НЕ секреты уровня seed: каждый — самосгенерированный 64-hex write-auth
// ключ. Лимит нужен лишь чтобы TOFU не доверял бесконечному числу токенов.
const RELAY_TOKEN_MAX = 3;
const RELAY_TMP_FILE = path.join(os.tmpdir(), "rubup-relay.json");
function relayTmpRead(): RelayTmp {
  try {
    return JSON.parse(readFileSync(RELAY_TMP_FILE, "utf8")) as RelayTmp;
  } catch {
    return {};
  }
}
function relayTmpWrite(patch: Partial<RelayTmp>): void {
  try {
    writeFileSync(RELAY_TMP_FILE, JSON.stringify({ ...relayTmpRead(), ...patch }));
  } catch {
    /* ignore */
  }
}

const SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS trade_wallets (
     account_key      TEXT PRIMARY KEY,
     address_raw      TEXT NOT NULL UNIQUE,
     address_friendly TEXT NOT NULL,
     public_key       TEXT NOT NULL,
     enc_seed         TEXT NOT NULL,
     created_at       INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS action_log (
     id     INTEGER PRIMARY KEY AUTOINCREMENT,
     ts     INTEGER NOT NULL,
     actor  TEXT NOT NULL,
     action TEXT NOT NULL,
     detail TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS action_log_ts ON action_log(ts)`,
  `CREATE TABLE IF NOT EXISTS withdrawals (
     id           INTEGER PRIMARY KEY AUTOINCREMENT,
     idem_key     TEXT NOT NULL UNIQUE,
     account_key  TEXT NOT NULL,
     to_address   TEXT NOT NULL,
     amount_nano  TEXT NOT NULL,
     status       TEXT NOT NULL DEFAULT 'prepared'
                  CHECK (status IN ('prepared','sent','confirmed','failed','rejected')),
     reason       TEXT,
     seqno        INTEGER,
     tx_hash      TEXT,
     created_at   INTEGER NOT NULL,
     updated_at   INTEGER NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS withdrawals_acct ON withdrawals(account_key)`,
  `CREATE INDEX IF NOT EXISTS withdrawals_status ON withdrawals(status)`,
  `CREATE TABLE IF NOT EXISTS rubup_links (
     tg_id            TEXT PRIMARY KEY,
     account_id       TEXT NOT NULL,
     status           TEXT NOT NULL DEFAULT 'linked'
                      CHECK (status IN ('linked','revoked')),
     enc_token        TEXT,
     token_expires_at INTEGER,
     linked_at        INTEGER NOT NULL,
     updated_at       INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS oauth_states (
     state      TEXT PRIMARY KEY,
     nonce      TEXT NOT NULL,
     tg_id      TEXT NOT NULL,
     expires_at INTEGER NOT NULL,
     used       INTEGER NOT NULL DEFAULT 0
   )`,
  // Текущая ссылка входа RubUP, которую расширение кладёт на бэкенд, а мини-апп
  // (в Telegram) забирает. Одна строка (id=1). Это НЕ секрет уровня seed, но
  // чувствительна: GET-эндпоинт отдаёт её ТОЛЬКО владельцу по initData.
  `CREATE TABLE IF NOT EXISTS login_link (
     id         INTEGER PRIMARY KEY CHECK (id = 1),
     url        TEXT NOT NULL,
     expires_at INTEGER,
     updated_at INTEGER NOT NULL,
     ext_at     INTEGER
   )`,
  // Токен записи релея (write-auth). Генерится на сервере, показывается ТОЛЬКО
  // владельцу в мини-аппе, вводится в панель расширения. Так не нужен секрет в
  // Vercel и нет write-only-проблемы. Это НЕ seed и НЕ пароль — просто ключ,
  // которым расширение доказывает «пуш от владельца».
  `CREATE TABLE IF NOT EXISTS relay_token (
     id         INTEGER PRIMARY KEY CHECK (id = 1),
     token      TEXT NOT NULL,
     created_at INTEGER NOT NULL
   )`,
  // Набор доверенных токенов записи. Чтобы воркер И расширение могли слать ссылку
  // одновременно, каждый регистрирует СВОЙ токен (trust-on-first-use, но до
  // RELAY_TOKEN_MAX штук, а не один). Прежний одиночный relay_token сворачивается
  // сюда миграцией. Хост GET по-прежнему отдаёт ссылку только владельцу.
  `CREATE TABLE IF NOT EXISTS relay_tokens (
     token      TEXT PRIMARY KEY,
     created_at INTEGER NOT NULL
   )`,
];

/** Миграции для БД прежних релизов (CREATE IF NOT EXISTS не добавляет колонки). */
async function migrate(c: Client): Promise<void> {
  const info = await c.execute("PRAGMA table_info(rubup_links)");
  const cols = new Set(info.rows.map((r) => String(r.name)));
  if (!cols.has("enc_token")) await c.execute("ALTER TABLE rubup_links ADD COLUMN enc_token TEXT");
  if (!cols.has("token_expires_at"))
    await c.execute("ALTER TABLE rubup_links ADD COLUMN token_expires_at INTEGER");
  // Колонка ext_at на login_link прежних релизов (приоритет источника ссылки).
  try {
    const li = await c.execute("PRAGMA table_info(login_link)");
    const liCols = new Set(li.rows.map((r) => String(r.name)));
    if (!liCols.has("ext_at")) await c.execute("ALTER TABLE login_link ADD COLUMN ext_at INTEGER");
  } catch {
    /* таблицы может не быть — создастся схемой */
  }
  // Свернуть прежний одиночный relay_token (id=1) в набор relay_tokens, чтобы
  // токен, уже доверенный в старой схеме, продолжал работать.
  try {
    const legacy = await c.execute("SELECT token FROM relay_token WHERE id = 1");
    const tok = legacy.rows[0]?.token;
    if (tok) {
      await c.execute({
        sql: "INSERT OR IGNORE INTO relay_tokens (token, created_at) VALUES (?, ?)",
        args: [String(tok), Date.now()],
      });
    }
  } catch {
    /* таблицы прежних релизов может не быть — не критично */
  }
}

function makeClient(): Client {
  const url = process.env.TRADER_DATABASE_URL?.trim();
  if (url) {
    // Реальная Turso/libSQL. Токен — только в env, в логи/ответы не попадает.
    return createClient({ url, authToken: process.env.TRADER_DATABASE_AUTH_TOKEN?.trim() || undefined });
  }
  // Локальный fallback: отдельный файл, чтобы не конфликтовать с node:sqlite магазина.
  const file = path.resolve(process.cwd(), config.traderDbPath).replace(/\\/g, "/");
  return createClient({ url: `file:${file}` });
}

const g = globalThis as unknown as { __traderDb?: Promise<Client> };

async function client(): Promise<Client> {
  if (!g.__traderDb) {
    g.__traderDb = (async () => {
      const c = makeClient();
      for (const stmt of SCHEMA) await c.execute(stmt);
      await migrate(c);
      return c;
    })();
  }
  return g.__traderDb;
}

export type Row = Record<string, unknown>;

/** INSERT/UPDATE/DELETE. Возвращает lastInsertRowid (число) и rowsAffected. */
export async function tdbRun(
  sql: string,
  args: InValue[] = [],
): Promise<{ lastInsertRowid: number | null; rowsAffected: number }> {
  const res = await (await client()).execute({ sql, args });
  return {
    lastInsertRowid: res.lastInsertRowid == null ? null : Number(res.lastInsertRowid),
    rowsAffected: res.rowsAffected,
  };
}

/** Одна строка или undefined. */
export async function tdbGet<T = Row>(sql: string, args: InValue[] = []): Promise<T | undefined> {
  const res = await (await client()).execute({ sql, args });
  return (res.rows[0] as T | undefined) ?? undefined;
}

/** Все строки. */
export async function tdbAll<T = Row>(sql: string, args: InValue[] = []): Promise<T[]> {
  const res = await (await client()).execute({ sql, args });
  return res.rows as unknown as T[];
}

/** Для тестов/обслуживания: сбросить мемоизированный клиент. */
export function resetTraderDb(): void {
  g.__traderDb = undefined;
}

/**
 * Health-пробник БД: задан ли TRADER_DATABASE_URL и проходит ли round-trip.
 * Секретов и данных не раскрывает: только булевы флаги и короткий класс ошибки.
 */
export async function dbHealth(): Promise<{
  hasUrl: boolean;
  ok: boolean;
  kind: string | null;
  store: "db" | "tmp";
  linkPresent: boolean;
  tokenPresent: boolean;
}> {
  const hasUrl = !!process.env.TRADER_DATABASE_URL?.trim();
  g.__traderDb = undefined; // свежий коннект для честной проверки
  let ok = false;
  let kind: string | null = null;
  try {
    await tdbGet(`SELECT 1 AS one`);
    ok = true;
  } catch (e) {
    const err = e as { name?: string; code?: string };
    kind = [err?.name, err?.code].filter(Boolean).join(":") || "error";
  }
  // Что реально лежит в активном хранилище (БД при ok, иначе /tmp).
  const link = await getLoginLink().catch(() => null);
  const token = await getRelayToken().catch(() => null);
  return {
    hasUrl,
    ok,
    kind,
    store: ok ? "db" : "tmp",
    linkPresent: !!link,
    tokenPresent: !!token,
  };
}

// --- Ссылка входа (релей расширение → бэкенд → мини-апп) --------------------

export type StoredLoginLink = { url: string; expiresAt: number | null; updatedAt: number };

/**
 * Записать/обновить текущую ссылку входа (одна строка). БД, иначе /tmp.
 * fromExt=true — ссылку прислало расширение: фиксируем ext_at=now (приоритет).
 * fromExt=false (воркер) — ext_at обнуляем, чтобы воркер не удерживал приоритет.
 */
export async function setLoginLink(
  url: string,
  expiresAt: number | null,
  fromExt = false,
): Promise<void> {
  const now = Date.now();
  const extAt = fromExt ? now : null;
  try {
    await tdbRun(
      `INSERT INTO login_link (id, url, expires_at, updated_at, ext_at) VALUES (1, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET url = excluded.url,
         expires_at = excluded.expires_at, updated_at = excluded.updated_at,
         ext_at = excluded.ext_at`,
      [url, expiresAt, now, extAt],
    );
  } catch {
    relayTmpWrite({ link: { url, expiresAt, updatedAt: now, extAt } });
  }
}

/**
 * Когда последнюю ссылку прислало расширение (ext_at), в мс эпохи, или null.
 * По нему POST решает, уступает ли воркер активному расширению. БД, иначе /tmp.
 */
export async function getLoginLinkExtAt(): Promise<number | null> {
  try {
    const row = await tdbGet<{ ext_at: number | null }>(
      `SELECT ext_at FROM login_link WHERE id = 1`,
    );
    return row && row.ext_at != null ? Number(row.ext_at) : null;
  } catch {
    const l = relayTmpRead().link;
    return l && l.extAt != null ? l.extAt : null;
  }
}

/** Прочитать текущую ссылку входа (или null). Истёкшую не возвращаем. БД, иначе /tmp. */
export async function getLoginLink(): Promise<StoredLoginLink | null> {
  let row: { url: string; expires_at: number | null; updated_at: number } | undefined;
  try {
    row = await tdbGet<{ url: string; expires_at: number | null; updated_at: number }>(
      `SELECT url, expires_at, updated_at FROM login_link WHERE id = 1`,
    );
  } catch {
    const t = relayTmpRead().link;
    row = t ? { url: t.url, expires_at: t.expiresAt, updated_at: t.updatedAt } : undefined;
  }
  if (!row || !row.url) return null;
  const expiresAt = row.expires_at ?? null;
  if (expiresAt != null && expiresAt <= Date.now()) return null;
  return { url: row.url, expiresAt, updatedAt: row.updated_at };
}

// --- Токен записи релея (write-auth для POST /login-link) -------------------

/** Есть ли хоть один доверенный токен (для health). Любой из набора. БД, иначе /tmp. */
export async function getRelayToken(): Promise<string | null> {
  try {
    const row = await tdbGet<{ token: string }>(
      `SELECT token FROM relay_tokens ORDER BY created_at LIMIT 1`,
    );
    return row && row.token ? row.token : null;
  } catch {
    const t = relayTmpRead();
    return (t.tokens && t.tokens[0]) || t.token || null;
  }
}

/**
 * Доверить токен записи (trust-on-first-use для НЕСКОЛЬКИХ источников):
 *  • токен уже в наборе → доверяем;
 *  • в наборе меньше RELAY_TOKEN_MAX токенов → добавляем и доверяем;
 *  • набор полон и токена в нём нет → отказ.
 * Так и воркер, и расширение регистрируют СВОИ токены и оба могут слать ссылку.
 * Возвращает true, если токену можно писать.
 */
export async function trustRelayToken(token: string): Promise<boolean> {
  try {
    const existing = await tdbGet<{ token: string }>(
      `SELECT token FROM relay_tokens WHERE token = ?`,
      [token],
    );
    if (existing) return true;
    const cnt = await tdbGet<{ n: number }>(`SELECT COUNT(*) AS n FROM relay_tokens`);
    if (Number(cnt?.n ?? 0) >= RELAY_TOKEN_MAX) return false;
    await tdbRun(`INSERT OR IGNORE INTO relay_tokens (token, created_at) VALUES (?, ?)`, [
      token,
      Date.now(),
    ]);
    return true;
  } catch {
    // Fallback /tmp: тот же набор в JSON, плюс сворачиваем legacy single-token.
    const cur = relayTmpRead();
    const set = new Set(cur.tokens ?? []);
    if (cur.token) set.add(cur.token);
    if (set.has(token)) return true;
    if (set.size >= RELAY_TOKEN_MAX) return false;
    set.add(token);
    relayTmpWrite({ tokens: Array.from(set) });
    return true;
  }
}
