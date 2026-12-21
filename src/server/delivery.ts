/**
 * Sends paid NFTs from the bot wallet to buyers and confirms delivery on-chain.
 *
 * Safety:
 *  - an order moves paid → delivering with a conditional UPDATE, so it is sent once;
 *  - sends go one at a time (wallet seqno), never in parallel;
 *  - "delivered" is set only after the chain shows the buyer as the new owner;
 *  - a retry is harmless: an NFT contract rejects transfers from a non-owner.
 */
import { Address, beginCell, internal, SendMode } from "@ton/ton";
import { config } from "./config";
import { db, now } from "./db";
import { botWallet, getNftData, ton } from "./ton";

const RESEND_AFTER_MS = 3 * 60 * 1000;

type Pending = { id: string; listing_id: number; buyer_address: string; nft_address: string; delivery_sent_at: number | null };

let queue: Promise<unknown> = Promise.resolve();
const serial = <T>(fn: () => Promise<T>) => {
  const p = queue.then(fn, fn);
  queue = p.catch(() => undefined);
  return p;
};

function nftTransferBody(newOwner: Address, responseTo: Address) {
  return beginCell()
    .storeUint(0x5fcc3d14, 32) // op: transfer (TEP-62)
    .storeUint(BigInt(Date.now()), 64) // query_id
    .storeAddress(newOwner)
    .storeAddress(responseTo) // excess TON returns to the bot
    .storeBit(0) // no custom payload
    .storeCoins(BigInt(1)) // forward amount → buyer gets an "NFT received" notification
    .storeBit(0) // empty forward payload
    .endCell();
}

async function sendNft(nft: Address, to: Address) {
  return serial(async () => {
    const { contract, key } = await botWallet();
    const wallet = ton().open(contract);
    const seqno = await wallet.getSeqno();
    await wallet.sendTransfer({
      seqno,
      secretKey: key.secretKey,
      sendMode: SendMode.PAY_GAS_SEPARATELY | SendMode.IGNORE_ERRORS,
      messages: [
        internal({ to: nft, value: config.nftTransferValueNano, bounce: true, body: nftTransferBody(to, contract.address) }),
      ],
    });
  });
}

export async function processDeliveries() {
  if (!config.botMnemonic) return;
  const d = db();
  const paid = d
    .prepare(
      `SELECT o.id, o.listing_id, o.buyer_address, l.nft_address, o.delivery_sent_at
       FROM orders o JOIN listings l ON l.id = o.listing_id WHERE o.status = 'paid' LIMIT 10`,
    )
    .all() as Pending[];

  for (const o of paid) {
    const claim = d
      .prepare("UPDATE orders SET status = 'delivering', delivery_sent_at = ?, updated_at = ? WHERE id = ? AND status = 'paid'")
      .run(now(), now(), o.id);
    if (claim.changes !== 1) continue; // someone else took it
    try {
      await sendNft(Address.parse(o.nft_address), Address.parse(o.buyer_address));
    } catch (e) {
      console.error("[delivery] send failed", o.id, e);
      d.prepare("UPDATE orders SET status = 'paid', note = 'Повтор отправки', updated_at = ? WHERE id = ? AND status = 'delivering'").run(
        now(),
        o.id,
      );
    }
  }
}

export async function checkDeliveries() {
  const d = db();
  const sending = d
    .prepare(
      `SELECT o.id, o.listing_id, o.buyer_address, l.nft_address, o.delivery_sent_at
       FROM orders o JOIN listings l ON l.id = o.listing_id WHERE o.status = 'delivering' LIMIT 20`,
    )
    .all() as Pending[];

  const bot = sending.length ? (await botWallet()).contract.address : null;
  for (const o of sending) {
    const { owner } = await getNftData(Address.parse(o.nft_address));
    if (owner && owner.equals(Address.parse(o.buyer_address))) {
      d.prepare("UPDATE orders SET status = 'delivered', note = NULL, updated_at = ? WHERE id = ?").run(now(), o.id);
      d.prepare("UPDATE listings SET status = 'sold' WHERE id = ?").run(o.listing_id);
    } else if (!owner || !bot || !owner.equals(bot)) {
      // The NFT left the bot wallet but not to this buyer: stop and refund by hand.
      d.prepare("UPDATE orders SET status = 'refund_needed', note = 'NFT нет на кошельке бота', updated_at = ? WHERE id = ?").run(
        now(),
        o.id,
      );
      d.prepare("UPDATE listings SET status = 'hidden' WHERE id = ?").run(o.listing_id);
    } else if ((o.delivery_sent_at ?? 0) < now() - RESEND_AFTER_MS) {
      d.prepare("UPDATE orders SET status = 'paid', updated_at = ? WHERE id = ? AND status = 'delivering'").run(now(), o.id);
    }
  }
}
