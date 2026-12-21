/**
 * Listings, orders and payment checking.
 *
 * Rules that close the usual holes:
 *  - price and pay-to address come only from the server (the browser sends just listing id);
 *  - a listing is reserved atomically, so two buyers cannot pay for one NFT;
 *  - a payment is found ON-CHAIN by its comment; the browser never says "I paid";
 *  - only plain TON transfers count (jettons are ignored → no fake "USDT" tokens);
 *  - bounced / failed transactions are ignored;
 *  - every transaction hash is stored once → one payment cannot pay twice;
 *  - payment time is the block time, compared with the order deadline.
 */
import { randomBytes } from "node:crypto";
import { Address, fromNano, toNano, type Transaction } from "@ton/ton";
import { config } from "./config";
import { db, now, tx } from "./db";
import { HttpError } from "./http";
import { checkDeliveries, processDeliveries } from "./delivery";
import { botAddress, friendlyAddress, getNftData, rawAddress, ton } from "./ton";
import type { SessionUser } from "./session";

const MAX_PENDING_ORDERS_PER_USER = 3;
/** Extra time after the deadline before a reservation is released (block/indexer delay). */
const EXPIRY_GRACE_MS = 2 * 60 * 1000;

export type ListingRow = {
  id: number;
  nft_address: string;
  collection_address: string | null;
  title: string;
  image_url: string | null;
  price_nano: string;
  status: string;
  reserved_order_id: string | null;
};

export type OrderRow = {
  id: string;
  user_id: number;
  listing_id: number;
  buyer_address: string;
  price_nano: string;
  pay_to: string;
  comment: string;
  status: string;
  paid_tx_hash: string | null;
  delivery_sent_at: number | null;
  note: string | null;
  expires_at: number;
  created_at: number;
};

/* ---------------- listings ---------------- */

export function publicListing(l: ListingRow) {
  return {
    id: l.id,
    nftAddress: friendlyAddress(l.nft_address),
    collectionAddress: l.collection_address ? friendlyAddress(l.collection_address) : null,
    title: l.title,
    imageUrl: l.image_url,
    priceTon: fromNano(BigInt(l.price_nano)),
    available: l.status === "available",
  };
}

export function listListings(limit: number, offset: number) {
  return db()
    .prepare("SELECT * FROM listings WHERE status IN ('available','reserved') ORDER BY id DESC LIMIT ? OFFSET ?")
    .all(limit, offset) as ListingRow[];
}

export function getListing(id: number) {
  return db().prepare("SELECT * FROM listings WHERE id = ?").get(id) as ListingRow | undefined;
}

/** Admin: put an NFT the bot owns up for sale. */
export async function addListing(input: { nftAddress: string; title: string; imageUrl?: string; priceTon: string }) {
  const bot = await botAddress();
  if (!bot) throw new HttpError(503, "bot_wallet_not_configured");

  let nft: Address;
  try {
    nft = Address.parse(input.nftAddress);
  } catch {
    throw new HttpError(400, "bad_nft_address");
  }
  if (!/^\d+(\.\d{1,9})?$/.test(input.priceTon)) throw new HttpError(400, "bad_price");
  const price = toNano(input.priceTon);
  if (price <= BigInt(0)) throw new HttpError(400, "bad_price");
  if (!input.title || input.title.length > 200) throw new HttpError(400, "bad_title");
  if (input.imageUrl && !/^https:\/\//.test(input.imageUrl)) throw new HttpError(400, "bad_image_url");

  // Never list an NFT the bot does not actually hold.
  const data = await getNftData(nft);
  if (!data.owner || !data.owner.equals(bot)) throw new HttpError(400, "bot_does_not_own_nft");

  db()
    .prepare(
      `INSERT INTO listings (nft_address, collection_address, title, image_url, price_nano, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(nft.toRawString(), data.collection?.toRawString() ?? null, input.title, input.imageUrl ?? null, price.toString(), now());
}

/* ---------------- orders ---------------- */

export function publicOrder(o: OrderRow) {
  const amount = o.price_nano;
  return {
    id: o.id,
    status: o.status,
    listingId: o.listing_id,
    priceTon: fromNano(BigInt(amount)),
    payTo: o.pay_to,
    comment: o.comment,
    expiresAt: new Date(o.expires_at).toISOString(),
    note: o.note,
    // Opens Tonkeeper / other wallets with everything filled in.
    payLink:
      o.status === "pending"
        ? `ton://transfer/${o.pay_to}?amount=${amount}&text=${encodeURIComponent(o.comment)}`
        : null,
  };
}

export async function createOrder(user: SessionUser, listingId: number): Promise<OrderRow> {
  const bot = await botAddress();
  if (!bot) throw new HttpError(503, "bot_wallet_not_configured");
  await tick();

  const listing = getListing(listingId);
  if (!listing || listing.status !== "available") throw new HttpError(409, "not_available");

  // The NFT must still be on the bot wallet right now.
  const data = await getNftData(Address.parse(listing.nft_address));
  if (!data.owner || !data.owner.equals(bot)) {
    db().prepare("UPDATE listings SET status = 'hidden' WHERE id = ?").run(listing.id);
    throw new HttpError(409, "not_available");
  }

  const id = randomBytes(16).toString("base64url");
  const comment = `ORDER-${randomBytes(5).toString("hex").toUpperCase()}`;
  const t = now();

  return tx(() => {
    const d = db();
    const pending = d
      .prepare("SELECT COUNT(*) AS n FROM orders WHERE user_id = ? AND status = 'pending'")
      .get(user.id) as { n: number };
    // Stops one person from reserving the whole shop without paying.
    if (pending.n >= MAX_PENDING_ORDERS_PER_USER) throw new HttpError(429, "too_many_pending_orders");

    d.prepare(
      `INSERT INTO orders (id, user_id, listing_id, buyer_address, price_nano, pay_to, comment, expires_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(id, user.id, listing.id, user.address, listing.price_nano, friendlyAddress(bot), comment, t + config.orderTtlMs, t, t);

    // Atomic reservation: succeeds for exactly one buyer.
    const r = d
      .prepare("UPDATE listings SET status = 'reserved', reserved_order_id = ? WHERE id = ? AND status = 'available'")
      .run(id, listing.id);
    if (r.changes !== 1) throw new HttpError(409, "not_available");

    return d.prepare("SELECT * FROM orders WHERE id = ?").get(id) as OrderRow;
  });
}

/** Returns the order only to its owner (no peeking at other people's orders). */
export function getOwnOrder(user: SessionUser, id: string) {
  const o = db().prepare("SELECT * FROM orders WHERE id = ? AND user_id = ?").get(id, user.id) as OrderRow | undefined;
  if (!o) throw new HttpError(404, "order_not_found");
  return o;
}

export function listOwnOrders(user: SessionUser) {
  return db().prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50").all(user.id) as OrderRow[];
}

function expireOrders() {
  const limit = now() - EXPIRY_GRACE_MS;
  tx(() => {
    const d = db();
    const stale = d.prepare("SELECT id, listing_id FROM orders WHERE status = 'pending' AND expires_at < ?").all(limit) as {
      id: string;
      listing_id: number;
    }[];
    for (const o of stale) {
      d.prepare("UPDATE orders SET status = 'expired', updated_at = ? WHERE id = ?").run(now(), o.id);
      d.prepare(
        "UPDATE listings SET status = 'available', reserved_order_id = NULL WHERE id = ? AND reserved_order_id = ? AND status = 'reserved'",
      ).run(o.listing_id, o.id);
    }
  });
}

/* ---------------- payments ---------------- */

function readComment(t: Transaction): string | null {
  const body = t.inMessage?.body;
  if (!body) return null;
  try {
    const s = body.beginParse();
    if (s.remainingBits < 32 || s.loadUint(32) !== 0) return null; // 0 = text comment
    return s.loadStringTail().trim();
  } catch {
    return null;
  }
}

type Result = "matched" | "underpaid" | "late" | "duplicate" | "no_order" | "ignored";

function applyPayment(t: Transaction) {
  const hash = t.hash().toString("base64");
  const info = t.inMessage?.info;
  const d = db();
  if (d.prepare("SELECT 1 FROM payments WHERE tx_hash = ?").get(hash)) return;

  const record = (result: Result, orderId: string | null, amount = BigInt(0), from: string | null = null, comment: string | null = null) =>
    d
      .prepare(
        "INSERT INTO payments (tx_hash, lt, from_address, amount_nano, comment, order_id, result, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .run(hash, t.lt.toString(), from, amount.toString(), comment, orderId, result, now());

  // Only incoming internal messages carrying TON. Outgoing / external = our own sends.
  if (!info || info.type !== "internal") return record("ignored", null);
  const amount = info.value.coins;
  const from = info.src.toRawString();
  const comment = readComment(t);
  const failed = t.description.type === "generic" && t.description.aborted;
  if (info.bounced || failed || !comment) return record("ignored", null, amount, from, comment);

  const order = d.prepare("SELECT * FROM orders WHERE comment = ?").get(comment) as OrderRow | undefined;
  if (!order) return record("no_order", null, amount, from, comment);

  const setOrder = (status: string, note: string | null, paidHash: string | null = null) =>
    d
      .prepare("UPDATE orders SET status = ?, note = ?, paid_tx_hash = COALESCE(?, paid_tx_hash), updated_at = ? WHERE id = ?")
      .run(status, note, paidHash, now(), order.id);
  const releaseListing = () =>
    d
      .prepare("UPDATE listings SET status = 'available', reserved_order_id = NULL WHERE id = ? AND reserved_order_id = ?")
      .run(order.listing_id, order.id);

  if (!["pending", "expired"].includes(order.status)) {
    // Second payment for an already-paid order: keep the money on record for a manual refund.
    return record("duplicate", order.id, amount, from, comment);
  }

  if (amount < BigInt(order.price_nano)) {
    record("underpaid", order.id, amount, from, comment);
    setOrder("refund_needed", `Оплачено ${fromNano(amount)} из ${fromNano(BigInt(order.price_nano))} TON`);
    releaseListing();
    return;
  }

  const paidInTime = t.now * 1000 <= order.expires_at;
  // Lock the NFT for this order (it may have been released after expiry).
  const lock = d
    .prepare(
      `UPDATE listings SET status = 'reserved', reserved_order_id = ?
       WHERE id = ? AND (reserved_order_id = ? OR status = 'available')`,
    )
    .run(order.id, order.listing_id, order.id);

  if (!paidInTime || lock.changes !== 1) {
    record("late", order.id, amount, from, comment);
    setOrder("refund_needed", "Оплата пришла после окончания брони");
    if (lock.changes === 1) releaseListing();
    return;
  }

  record("matched", order.id, amount, from, comment);
  setOrder("paid", amount > BigInt(order.price_nano) ? `Переплата ${fromNano(amount - BigInt(order.price_nano))} TON` : null, hash);
}

/** Reads new incoming transactions of the bot wallet and applies them. */
async function syncPayments() {
  const bot = await botAddress();
  if (!bot) return;
  const d = db();
  const saveLt = (lt: bigint) =>
    d.prepare("INSERT INTO sync_state (key, value) VALUES ('last_lt', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(lt.toString());
  const stored = d.prepare("SELECT value FROM sync_state WHERE key = 'last_lt'").get() as { value: string } | undefined;

  if (!stored) {
    // First run: start from "now". Older history cannot contain payments for our orders,
    // and the first tick runs before any order exists.
    const [latest] = await ton().getTransactions(bot, { limit: 1 });
    saveLt(latest ? latest.lt : BigInt(0));
    return;
  }
  const lastLt = BigInt(stored.value);

  const fresh: Transaction[] = [];
  let cursor: { lt: string; hash: string } | undefined;
  for (let page = 0; page < 20; page++) {
    const batch = await ton().getTransactions(bot, { limit: 50, archival: true, ...(cursor ?? {}) });
    const list = cursor ? batch.slice(1) : batch; // cursor item is included again
    let reachedKnown = false;
    for (const t of list) {
      if (t.lt <= lastLt) {
        reachedKnown = true;
        break;
      }
      fresh.push(t);
    }
    if (reachedKnown || batch.length < 50) break;
    const last = batch[batch.length - 1];
    cursor = { lt: last.lt.toString(), hash: last.hash().toString("base64") };
  }

  // Oldest first, each in its own DB transaction.
  for (const t of fresh.reverse()) {
    tx(() => {
      applyPayment(t);
      saveLt(t.lt);
    });
  }
}

/* ---------------- background step ---------------- */

const g = globalThis as unknown as { __tick?: Promise<void>; __tickAt?: number };

/**
 * One pass: payments → expiry → send NFTs → confirm deliveries.
 * Throttled to once per 5 s; parallel callers share the same run.
 * Called from order endpoints and from POST /api/admin/tick (cron).
 */
export function tick(force = false): Promise<void> {
  if (g.__tick) return g.__tick;
  if (!force && g.__tickAt && Date.now() - g.__tickAt < 5000) return Promise.resolve();
  g.__tickAt = Date.now();
  g.__tick = (async () => {
    try {
      await syncPayments(); // payments first, so an in-time payment is never lost to expiry
      expireOrders();
      await processDeliveries();
      await checkDeliveries();
    } catch (e) {
      // Short message only: network library errors can be huge and include request details.
      console.error("[tick]", e instanceof Error ? e.message : e);
    } finally {
      g.__tick = undefined;
    }
  })();
  return g.__tick;
}

export { rawAddress };
