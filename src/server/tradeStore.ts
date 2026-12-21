// ============================================================================
// Репозиторий RubUP Trader поверх libSQL (traderDb.ts) — persistent на Vercel
// при заданном TRADER_DATABASE_URL (Turso), иначе локальный файл. Без секретов
// в логах. Деньги — nanoTON в TEXT как BigInt. Все функции асинхронные.
// ============================================================================
import { now } from "./db";
import { tdbRun, tdbGet, tdbAll, type Row } from "./traderDb";

// --- Торговые кошельки -----------------------------------------------------

export type StoredWallet = {
  accountKey: string;
  addressRaw: string;
  addressFriendly: string;
  publicKey: string;
  encSeed: string;
  createdAt: number;
};

export async function saveWallet(w: Omit<StoredWallet, "createdAt">): Promise<void> {
  await tdbRun(
    `INSERT INTO trade_wallets (account_key, address_raw, address_friendly, public_key, enc_seed, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [w.accountKey, w.addressRaw, w.addressFriendly, w.publicKey, w.encSeed, now()],
  );
}

export async function getWallet(accountKey: string): Promise<StoredWallet | null> {
  const r = await tdbGet(`SELECT * FROM trade_wallets WHERE account_key = ?`, [accountKey]);
  if (!r) return null;
  return {
    accountKey: String(r.account_key),
    addressRaw: String(r.address_raw),
    addressFriendly: String(r.address_friendly),
    publicKey: String(r.public_key),
    encSeed: String(r.enc_seed),
    createdAt: Number(r.created_at),
  };
}

// --- Журнал действий -------------------------------------------------------

export async function logAction(actor: string, action: string, detail?: unknown): Promise<void> {
  await tdbRun(`INSERT INTO action_log (ts, actor, action, detail) VALUES (?, ?, ?, ?)`, [
    now(),
    actor,
    action,
    detail == null ? null : JSON.stringify(detail),
  ]);
}

// --- Выводы ----------------------------------------------------------------

export type WithdrawalRow = {
  id: number;
  idemKey: string;
  accountKey: string;
  toAddress: string;
  amountNano: bigint;
  status: "prepared" | "sent" | "confirmed" | "failed" | "rejected";
  reason: string | null;
  seqno: number | null;
  txHash: string | null;
  createdAt: number;
  updatedAt: number;
};

function mapWithdrawal(r: Row): WithdrawalRow {
  return {
    id: Number(r.id),
    idemKey: String(r.idem_key),
    accountKey: String(r.account_key),
    toAddress: String(r.to_address),
    amountNano: BigInt(String(r.amount_nano)),
    status: r.status as WithdrawalRow["status"],
    reason: r.reason == null ? null : String(r.reason),
    seqno: r.seqno == null ? null : Number(r.seqno),
    txHash: r.tx_hash == null ? null : String(r.tx_hash),
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  };
}

export async function getWithdrawalByIdem(idemKey: string): Promise<WithdrawalRow | null> {
  const r = await tdbGet(`SELECT * FROM withdrawals WHERE idem_key = ?`, [idemKey]);
  return r ? mapWithdrawal(r) : null;
}

export async function insertWithdrawal(w: {
  idemKey: string;
  accountKey: string;
  toAddress: string;
  amountNano: bigint;
  status: WithdrawalRow["status"];
  reason?: string | null;
}): Promise<number> {
  const ts = now();
  const res = await tdbRun(
    `INSERT INTO withdrawals (idem_key, account_key, to_address, amount_nano, status, reason, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [w.idemKey, w.accountKey, w.toAddress, w.amountNano.toString(), w.status, w.reason ?? null, ts, ts],
  );
  return res.lastInsertRowid ?? 0;
}

export async function updateWithdrawal(
  id: number,
  patch: { status?: WithdrawalRow["status"]; reason?: string | null; seqno?: number; txHash?: string },
): Promise<void> {
  const sets: string[] = [];
  const vals: (string | number | null)[] = [];
  if (patch.status !== undefined) (sets.push("status = ?"), vals.push(patch.status));
  if (patch.reason !== undefined) (sets.push("reason = ?"), vals.push(patch.reason));
  if (patch.seqno !== undefined) (sets.push("seqno = ?"), vals.push(patch.seqno));
  if (patch.txHash !== undefined) (sets.push("tx_hash = ?"), vals.push(patch.txHash));
  if (!sets.length) return;
  sets.push("updated_at = ?");
  vals.push(now());
  vals.push(id);
  await tdbRun(`UPDATE withdrawals SET ${sets.join(", ")} WHERE id = ?`, vals);
}

/** Сумма реально отправленных/подтверждённых выводов аккаунта с момента sinceTs. */
export async function sumSentSince(accountKey: string, sinceTs: number): Promise<bigint> {
  const rows = await tdbAll<{ amount_nano: string }>(
    `SELECT amount_nano FROM withdrawals
     WHERE account_key = ? AND created_at >= ? AND status IN ('sent','confirmed')`,
    [accountKey, sinceTs],
  );
  return rows.reduce((acc, r) => acc + BigInt(r.amount_nano), BigInt(0));
}

// --- Связь с аккаунтом RubUP (заполняется после владельческой авторизации) --

export async function getRubupLink(tgId: string): Promise<{ accountId: string; status: string } | null> {
  const r = await tdbGet(`SELECT account_id, status FROM rubup_links WHERE tg_id = ?`, [tgId]);
  return r ? { accountId: String(r.account_id), status: String(r.status) } : null;
}

export type RubupLinkFull = {
  accountId: string;
  status: string;
  encToken: string | null;
  tokenExpiresAt: number | null;
};

export async function getRubupLinkFull(tgId: string): Promise<RubupLinkFull | null> {
  const r = await tdbGet(`SELECT * FROM rubup_links WHERE tg_id = ?`, [tgId]);
  if (!r) return null;
  return {
    accountId: String(r.account_id),
    status: String(r.status),
    encToken: r.enc_token == null ? null : String(r.enc_token),
    tokenExpiresAt: r.token_expires_at == null ? null : Number(r.token_expires_at),
  };
}

export async function upsertRubupLink(l: {
  tgId: string;
  accountId: string;
  encToken: string;
  tokenExpiresAt: number;
}): Promise<void> {
  const ts = now();
  await tdbRun(
    `INSERT INTO rubup_links (tg_id, account_id, status, enc_token, token_expires_at, linked_at, updated_at)
     VALUES (?, ?, 'linked', ?, ?, ?, ?)
     ON CONFLICT(tg_id) DO UPDATE SET
       account_id = excluded.account_id, status = 'linked',
       enc_token = excluded.enc_token, token_expires_at = excluded.token_expires_at,
       updated_at = excluded.updated_at`,
    [l.tgId, l.accountId, l.encToken, l.tokenExpiresAt, ts, ts],
  );
}

// --- OAuth-состояния (одноразовые, TTL) -----------------------------------

export async function createOauthState(s: {
  state: string;
  nonce: string;
  tgId: string;
  expiresAt: number;
}): Promise<void> {
  // GC: одноразовые state не живут вечно — чистим истёкшие и использованные.
  await tdbRun(`DELETE FROM oauth_states WHERE expires_at < ? OR used = 1`, [now()]);
  await tdbRun(`INSERT INTO oauth_states (state, nonce, tg_id, expires_at, used) VALUES (?, ?, ?, ?, 0)`, [
    s.state,
    s.nonce,
    s.tgId,
    s.expiresAt,
  ]);
}

/**
 * Атомарно «гасит» state: used=1 только если существует, не использован и не
 * истёк. Возвращает tg_id при успехе, иначе null.
 */
export async function consumeOauthState(state: string, nonce: string, nowMs: number): Promise<string | null> {
  const res = await tdbRun(
    `UPDATE oauth_states SET used = 1 WHERE state = ? AND nonce = ? AND used = 0 AND expires_at >= ?`,
    [state, nonce, nowMs],
  );
  if (res.rowsAffected !== 1) return null;
  const r = await tdbGet<{ tg_id: string }>(`SELECT tg_id FROM oauth_states WHERE state = ?`, [state]);
  return r ? String(r.tg_id) : null;
}
