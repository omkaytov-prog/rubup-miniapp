// ============================================================================
// Торговые TON-кошельки на аккаунт (отдельно от кошелька бота).
// Генерация, деривация адреса (v5r1), чтение баланса/NFT/истории (TONAPI),
// перевод TON с защитой. Seed шифруется сразу (walletVault) и в открытом виде
// НИКОГДА не возвращается, не логируется и не уходит в Telegram.
// ============================================================================
import { WalletContractV5R1, internal, SendMode, type Address } from "@ton/ton";
import { mnemonicNew, mnemonicToPrivateKey } from "@ton/crypto";
import { ton, isTestnet, friendlyAddress, rawAddress } from "./ton";
import { encryptSeed, decryptSeed } from "./walletVault";
import { accountInfo, accountNfts, accountEvents, type OwnedNft, type AccountEvent } from "./tonapi";

const networkGlobalId = () => (isTestnet() ? -3 : -239);

function walletFromKey(publicKey: Buffer) {
  return WalletContractV5R1.create({ publicKey, walletId: { networkGlobalId: networkGlobalId() } });
}

export type NewWallet = {
  /** Адрес для показа (non-bounceable, с флагом сети). */
  friendly: string;
  /** Каноническая форма для хранения/сравнения. */
  raw: string;
  publicKeyHex: string;
  /** Зашифрованный seed (непрозрачный blob) — только это кладём в БД. */
  encSeed: string;
};

/**
 * Создаёт новый торговый кошелёк: 24-словная seed, адрес v5r1, зашифрованный seed.
 * Открытая seed существует только в памяти на время шифрования.
 */
export async function createTradeWallet(): Promise<NewWallet> {
  const words = await mnemonicNew(24);
  const key = await mnemonicToPrivateKey(words);
  const contract = walletFromKey(key.publicKey);
  const encSeed = encryptSeed(words.join(" ")); // шифруем немедленно
  return {
    friendly: friendlyAddress(contract.address),
    raw: rawAddress(contract.address),
    publicKeyHex: key.publicKey.toString("hex"),
    encSeed,
  };
}

/** Детерминированно восстанавливает адрес из зашифрованного seed (для проверки/подписи). */
export async function addressFromEncSeed(encSeed: string): Promise<Address> {
  const words = decryptSeed(encSeed).split(/\s+/);
  const key = await mnemonicToPrivateKey(words);
  return walletFromKey(key.publicKey).address;
}

// --- Read-only (через TONAPI) --------------------------------------------

export async function walletBalanceNano(address: string): Promise<bigint> {
  return (await accountInfo(address)).balanceNano;
}

export async function walletNfts(address: string): Promise<OwnedNft[]> {
  return accountNfts(address);
}

export async function walletHistory(address: string, limit = 20): Promise<AccountEvent[]> {
  return accountEvents(address, limit);
}

// --- Transfer (guarded) ---------------------------------------------------

export type TransferPlan = {
  encSeed: string;
  toAddress: string;
  amountNano: bigint;
  comment?: string;
};

export type TransferResult = { sent: true; seqno: number } | { sent: false; reason: string };

/**
 * Отправляет TON с торгового кошелька. Защита вызывающей стороны обязательна
 * (лимиты/allowlist/kill-switch — см. withdrawals.ts); здесь — только механика.
 * Возвращает seqno, по которому вызывающий ПРОВЕРЯЕТ реальное подтверждение в
 * сети. Не выдаёт «успех» без фактической отправки.
 */
export async function sendTransfer(plan: TransferPlan): Promise<TransferResult> {
  if (plan.amountNano <= BigInt(0)) return { sent: false, reason: "amount must be positive" };
  const words = decryptSeed(plan.encSeed).split(/\s+/);
  const key = await mnemonicToPrivateKey(words);
  const contract = walletFromKey(key.publicKey);
  const client = ton();
  const opened = client.open(contract);

  const balance = await opened.getBalance();
  if (balance < plan.amountNano) {
    return { sent: false, reason: `insufficient balance: have ${balance}, need ${plan.amountNano}` };
  }

  const seqno = await opened.getSeqno();
  await opened.sendTransfer({
    secretKey: key.secretKey,
    seqno,
    sendMode: SendMode.PAY_GAS_SEPARATELY + SendMode.IGNORE_ERRORS,
    messages: [
      internal({
        to: plan.toAddress,
        value: plan.amountNano,
        body: plan.comment ?? undefined,
        bounce: false,
      }),
    ],
  });
  return { sent: true, seqno };
}
