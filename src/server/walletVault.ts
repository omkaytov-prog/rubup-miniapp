// ============================================================================
// Шифрование seed-фраз кошельков (AES-256-GCM, node:crypto).
// Ключ берётся из env WALLET_ENC_KEY (32 байта, hex или base64).
// Правила: seed НИКОГДА не хранится открытым текстом, не пишется в логи,
// не уходит в Telegram и не попадает в git. UNSET ключ → fail-closed.
// Формат blob: base64( iv(12) | authTag(16) | ciphertext ).
// ============================================================================
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { config } from "./config";

const IV_LEN = 12; // GCM рекомендованный размер nonce
const TAG_LEN = 16;

function loadKey(): Buffer {
  const raw = config.walletEncKey;
  if (!raw) {
    throw new Error("WALLET_ENC_KEY unset — seed encryption disabled (fail-closed)");
  }
  let key: Buffer;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    key = Buffer.from(raw, "hex");
  } else {
    key = Buffer.from(raw, "base64");
  }
  if (key.length !== 32) {
    throw new Error("WALLET_ENC_KEY must decode to exactly 32 bytes");
  }
  return key;
}

/** Шифрует seed-фразу. Возвращает непрозрачный base64-blob для хранения в БД. */
export function encryptSeed(mnemonic: string): string {
  const key = loadKey();
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(mnemonic, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ct]).toString("base64");
}

/** Расшифровывает blob обратно в seed-фразу. Бросает при подделке/неверном ключе. */
export function decryptSeed(blob: string): string {
  const key = loadKey();
  const buf = Buffer.from(blob, "base64");
  if (buf.length < IV_LEN + TAG_LEN + 1) throw new Error("decryptSeed: blob too short");
  const iv = buf.subarray(0, IV_LEN);
  const tag = buf.subarray(IV_LEN, IV_LEN + TAG_LEN);
  const ct = buf.subarray(IV_LEN + TAG_LEN);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
}

/** Есть ли рабочий ключ шифрования (для gated-функций, без раскрытия ключа). */
export function vaultReady(): boolean {
  try {
    loadKey();
    return true;
  } catch {
    return false;
  }
}
