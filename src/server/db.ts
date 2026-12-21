/**
 * SQLite database (built into Node.js, no extra package).
 * Table layout is documented in docs/backend.md.
 *
 * Money is always stored as nanoTON in TEXT columns and handled as BigInt,
 * never as floating point numbers.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { config } from "./config";

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- One row per wallet that signed in with ton_proof.
CREATE TABLE IF NOT EXISTS users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  address     TEXT NOT NULL UNIQUE,          -- raw form "0:abcd..." (one wallet = one user)
  created_at  INTEGER NOT NULL
);

-- One-time challenges for ton_proof. A payload can be used once.
CREATE TABLE IF NOT EXISTS proof_payloads (
  payload     TEXT PRIMARY KEY,
  expires_at  INTEGER NOT NULL,
  used        INTEGER NOT NULL DEFAULT 0
);

-- Login sessions. Only the SHA-256 of the cookie token is stored.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  expires_at  INTEGER NOT NULL
);

-- NFTs the bot sells. The bot wallet must own each NFT.
CREATE TABLE IF NOT EXISTS listings (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  nft_address        TEXT NOT NULL UNIQUE,   -- raw form
  collection_address TEXT,                   -- raw form, checked on-chain when added
  title              TEXT NOT NULL,
  image_url          TEXT,
  price_nano         TEXT NOT NULL,          -- price set by the server only
  status             TEXT NOT NULL DEFAULT 'available'
                     CHECK (status IN ('available','reserved','sold','hidden')),
  reserved_order_id  TEXT,
  created_at         INTEGER NOT NULL
);

-- Purchases. comment is what the buyer must put in the TON transfer.
CREATE TABLE IF NOT EXISTS orders (
  id              TEXT PRIMARY KEY,          -- random, not guessable
  user_id         INTEGER NOT NULL REFERENCES users(id),
  listing_id      INTEGER NOT NULL REFERENCES listings(id),
  buyer_address   TEXT NOT NULL,             -- raw form, where the NFT goes
  price_nano      TEXT NOT NULL,             -- copied at creation, cannot change
  pay_to          TEXT NOT NULL,             -- bot wallet (friendly form)
  comment         TEXT NOT NULL UNIQUE,
  status          TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','paid','delivering','delivered','expired','refund_needed')),
  paid_tx_hash    TEXT UNIQUE,               -- one payment can pay one order only
  delivery_sent_at INTEGER,
  note            TEXT,
  expires_at      INTEGER NOT NULL,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS orders_status ON orders(status);

-- Every incoming transaction the bot wallet received, processed exactly once.
CREATE TABLE IF NOT EXISTS payments (
  tx_hash      TEXT PRIMARY KEY,             -- base64 hash, UNIQUE = no double counting
  lt           TEXT NOT NULL,
  from_address TEXT,
  amount_nano  TEXT NOT NULL,
  comment      TEXT,
  order_id     TEXT REFERENCES orders(id),
  result       TEXT NOT NULL,                -- matched | underpaid | late | no_order | ignored
  created_at   INTEGER NOT NULL
);

-- Small key/value store (last processed transaction, etc.).
CREATE TABLE IF NOT EXISTS sync_state (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- NOTE: таблицы RubUP Trader (trade_wallets, action_log, withdrawals,
-- rubup_links, oauth_states) вынесены в traderDb.ts (libSQL/Turso), чтобы
-- переживать рестарт на Vercel. Здесь их больше нет намеренно.
`;

const globalForDb = globalThis as unknown as { __appDb?: DatabaseSync };

export function db(): DatabaseSync {
  if (!globalForDb.__appDb) {
    const file = path.resolve(/*turbopackIgnore: true*/ process.cwd(), config.dbPath);
    mkdirSync(path.dirname(file), { recursive: true });
    const d = new DatabaseSync(file);
    d.exec(SCHEMA);
    globalForDb.__appDb = d;
  }
  return globalForDb.__appDb;
}

/** Runs fn inside a transaction; rolls back if it throws. */
export function tx<T>(fn: () => T): T {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    const r = fn();
    d.exec("COMMIT");
    return r;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

export const now = () => Date.now();
