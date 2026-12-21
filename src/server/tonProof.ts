/**
 * Sign-in with a TON wallet (TON Connect "ton_proof").
 *
 * 1. Server gives a one-time random payload.
 * 2. Wallet signs (domain + timestamp + payload) with the wallet's key.
 * 3. Server checks the signature against the wallet's public key.
 * Without this anyone could "register" someone else's address.
 *
 * Spec: https://docs.ton.org/develop/dapps/ton-connect/sign
 */
import { createHash, randomBytes } from "node:crypto";
import { Address, Cell, contractAddress, loadStateInit, WalletContractV3R2, WalletContractV4, WalletContractV5R1 } from "@ton/ton";
import { signVerify } from "@ton/crypto";
import { config } from "./config";
import { db, now } from "./db";
import { HttpError } from "./http";
import { isTestnet, ton } from "./ton";

export type TonProofRequest = {
  address: string; // raw "0:..."
  network: string; // "-239" mainnet, "-3" testnet
  public_key?: string; // hex, optional
  proof: {
    timestamp: number;
    domain: { lengthBytes: number; value: string };
    payload: string;
    signature: string; // base64
    state_init?: string; // base64 BOC, present for undeployed wallets
  };
};

export function createProofPayload(): string {
  const payload = randomBytes(32).toString("hex");
  const d = db();
  d.prepare("DELETE FROM proof_payloads WHERE expires_at < ?").run(now());
  d.prepare("INSERT INTO proof_payloads (payload, expires_at) VALUES (?, ?)").run(payload, now() + config.proofTtlMs);
  return payload;
}

/** Marks the payload used; fails if unknown, expired or already used (replay). */
function consumePayload(payload: string) {
  const r = db()
    .prepare("UPDATE proof_payloads SET used = 1 WHERE payload = ? AND used = 0 AND expires_at > ?")
    .run(payload, now());
  if (r.changes !== 1) throw new HttpError(401, "proof_payload_invalid");
}

const sha256 = (b: Buffer) => createHash("sha256").update(b).digest();

/** Known wallet code → how to read the public key from its data cell. */
function publicKeyFromStateInit(stateInitB64: string, address: Address): Buffer | null {
  const init = loadStateInit(Cell.fromBase64(stateInitB64).beginParse());
  if (!init.code || !init.data) return null;
  // The state_init must really produce this address, otherwise it is a fake.
  if (!contractAddress(address.workChain, init).equals(address)) throw new HttpError(401, "state_init_mismatch");

  const dummy = Buffer.alloc(32);
  const code = init.code.hash();
  const data = init.data.beginParse();
  if (code.equals(WalletContractV5R1.create({ publicKey: dummy }).init.code.hash())) {
    data.loadBit(); // signature allowed
    data.loadUint(32); // seqno
    data.loadUint(32); // wallet id
    return data.loadBuffer(32);
  }
  if (
    code.equals(WalletContractV4.create({ workchain: 0, publicKey: dummy }).init.code.hash()) ||
    code.equals(WalletContractV3R2.create({ workchain: 0, publicKey: dummy }).init.code.hash())
  ) {
    data.loadUint(32); // seqno
    data.loadUint(32); // subwallet id
    return data.loadBuffer(32);
  }
  return null;
}

async function publicKeyOnChain(address: Address): Promise<Buffer | null> {
  try {
    const r = await ton().runMethod(address, "get_public_key");
    return Buffer.from(r.stack.readBigNumber().toString(16).padStart(64, "0"), "hex");
  } catch {
    return null; // wallet not deployed yet
  }
}

/** Verifies the proof and returns the wallet address it proves. */
export async function verifyTonProof(req: TonProofRequest): Promise<Address> {
  const { proof } = req;
  if (!proof || typeof proof.payload !== "string" || typeof proof.signature !== "string") {
    throw new HttpError(400, "proof_missing");
  }

  const expectedNetwork = isTestnet() ? "-3" : "-239";
  if (String(req.network) !== expectedNetwork) throw new HttpError(401, "wrong_network");

  if (proof.domain?.value !== config.appDomain) throw new HttpError(401, "wrong_domain");

  const age = Math.abs(Date.now() / 1000 - proof.timestamp);
  if (!Number.isFinite(age) || age > config.proofTtlMs / 1000) throw new HttpError(401, "proof_expired");

  let address: Address;
  try {
    address = Address.parse(req.address);
  } catch {
    throw new HttpError(400, "bad_address");
  }

  // Public key: prefer the one from state_init (checked to match the address), else ask the chain.
  const pk = (proof.state_init ? publicKeyFromStateInit(proof.state_init, address) : null) ?? (await publicKeyOnChain(address));
  if (!pk) throw new HttpError(401, "public_key_unknown");

  // message = "ton-proof-item-v2/" + wc(BE32) + hash + domainLen(LE32) + domain + ts(LE64) + payload
  const wc = Buffer.alloc(4);
  wc.writeInt32BE(address.workChain);
  const dl = Buffer.alloc(4);
  dl.writeUInt32LE(Buffer.byteLength(proof.domain.value));
  const ts = Buffer.alloc(8);
  ts.writeBigUInt64LE(BigInt(proof.timestamp));
  const message = Buffer.concat([
    Buffer.from("ton-proof-item-v2/"),
    wc,
    address.hash,
    dl,
    Buffer.from(proof.domain.value),
    ts,
    Buffer.from(proof.payload),
  ]);
  const full = sha256(Buffer.concat([Buffer.from([0xff, 0xff]), Buffer.from("ton-connect"), sha256(message)]));

  if (!signVerify(full, Buffer.from(proof.signature, "base64"), pk)) throw new HttpError(401, "bad_signature");

  // Burn the payload atomically: one signed proof = one login, a captured proof cannot be replayed.
  consumePayload(proof.payload);
  return address;
}

export function upsertUser(address: Address): number {
  const raw = address.toRawString();
  const d = db();
  d.prepare("INSERT OR IGNORE INTO users (address, created_at) VALUES (?, ?)").run(raw, now());
  return (d.prepare("SELECT id FROM users WHERE address = ?").get(raw) as { id: number }).id;
}
