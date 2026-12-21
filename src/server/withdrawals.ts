// ============================================================================
// Охрана выводов TON: kill-switch, allowlist адресов, лимиты на транзакцию и
// в сутки, идемпотентность (anti-double-spend), журнал. Статус «отправлено»
// ставится только после реальной отправки; подтверждение — отдельной сверкой.
// ============================================================================
import { config } from "./config";
import { rawAddress } from "./ton";
import { sendTransfer } from "./tradeWallet";
import {
  getWallet,
  getWithdrawalByIdem,
  insertWithdrawal,
  updateWithdrawal,
  sumSentSince,
  logAction,
} from "./tradeStore";

const DAY_MS = 24 * 60 * 60 * 1000;

export type GuardInput = {
  enabled: boolean;
  allowlistRaw: string[];
  maxPerTxNano: bigint;
  maxPerDayNano: bigint;
  spentTodayNano: bigint;
  toAddressRaw: string;
  amountNano: bigint;
};

export type GuardResult = { ok: true } | { ok: false; reason: string };

/**
 * Чистая проверка правил вывода (без БД/сети) — изолированно тестируется.
 * Порядок: kill-switch → сумма>0 → лимит на tx → суточный лимит → allowlist.
 */
export function evaluateWithdrawal(p: GuardInput): GuardResult {
  if (!p.enabled) return { ok: false, reason: "withdrawals disabled (kill-switch)" };
  if (p.amountNano <= BigInt(0)) return { ok: false, reason: "amount must be positive" };
  if (p.amountNano > p.maxPerTxNano) return { ok: false, reason: "exceeds per-transaction limit" };
  if (p.spentTodayNano + p.amountNano > p.maxPerDayNano)
    return { ok: false, reason: "exceeds daily limit" };
  if (!p.allowlistRaw.includes(p.toAddressRaw))
    return { ok: false, reason: "destination not in allowlist" };
  return { ok: true };
}

export type PrepareResult =
  | { ok: true; id: number; idempotent: boolean }
  | { ok: false; id: number; reason: string };

/**
 * Готовит вывод: нормализует адрес, применяет идемпотентность и охрану,
 * записывает результат. Ничего не отправляет. Открытых секретов не пишет.
 */
export async function prepareWithdrawal(input: {
  accountKey: string;
  toAddress: string;
  amountNano: bigint;
  idemKey: string;
}): Promise<PrepareResult> {
  // Идемпотентность: тот же ключ → возвращаем существующую запись.
  const existing = await getWithdrawalByIdem(input.idemKey);
  if (existing) {
    return existing.status === "rejected"
      ? { ok: false, id: existing.id, reason: existing.reason ?? "rejected" }
      : { ok: true, id: existing.id, idempotent: true };
  }

  let toRaw: string;
  try {
    toRaw = rawAddress(input.toAddress);
  } catch {
    const id = await insertWithdrawal({ ...input, toAddress: input.toAddress, status: "rejected", reason: "bad address" });
    await logAction(input.accountKey, "withdraw.reject", { idemKey: input.idemKey, reason: "bad address" });
    return { ok: false, id, reason: "bad address" };
  }

  const allowlistRaw = config.withdrawalAllowlist
    .map((a) => {
      try {
        return rawAddress(a);
      } catch {
        return "";
      }
    })
    .filter(Boolean);

  const verdict = evaluateWithdrawal({
    enabled: config.withdrawalsEnabled,
    allowlistRaw,
    maxPerTxNano: config.withdrawalMaxPerTxNano,
    maxPerDayNano: config.withdrawalMaxPerDayNano,
    spentTodayNano: await sumSentSince(input.accountKey, Date.now() - DAY_MS),
    toAddressRaw: toRaw,
    amountNano: input.amountNano,
  });

  if (!verdict.ok) {
    const id = await insertWithdrawal({ ...input, toAddress: toRaw, status: "rejected", reason: verdict.reason });
    await logAction(input.accountKey, "withdraw.reject", { idemKey: input.idemKey, reason: verdict.reason });
    return { ok: false, id, reason: verdict.reason };
  }

  const id = await insertWithdrawal({ ...input, toAddress: toRaw, status: "prepared" });
  await logAction(input.accountKey, "withdraw.prepare", { idemKey: input.idemKey, amountNano: input.amountNano.toString() });
  return { ok: true, id, idempotent: false };
}

export type ExecuteResult = { ok: true; seqno: number } | { ok: false; reason: string };

/**
 * Исполняет подготовленный вывод. Порядок (fail-closed):
 *  1) anti-double-spend: если этот idemKey уже 'sent'/'confirmed' — НЕ шлём повторно;
 *  2) повторная проверка охраны против ТЕКУЩЕГО состояния (kill-switch/лимиты/allowlist
 *     могли измениться между prepare и execute) — напрямую, без идемпотентного шортката;
 *  3) резерв (статус 'sent' до отправки) — чтобы параллельные выводы учитывали сумму
 *     в суточном лимите и повтор не отправил дважды;
 *  4) реальная отправка; статус 'sent'+seqno только по факту; сбой → 'failed' (резерв снят).
 * Подтверждение в сети проверяется отдельно по seqno — здесь «успех» не имитируется.
 */
export async function executeWithdrawal(id: number, input: {
  accountKey: string;
  toAddress: string;
  amountNano: bigint;
  idemKey: string;
}): Promise<ExecuteResult> {
  // 1) Уже отправлен → не дублируем.
  const existing = await getWithdrawalByIdem(input.idemKey);
  if (existing && (existing.status === "sent" || existing.status === "confirmed")) {
    return existing.seqno != null
      ? { ok: true, seqno: existing.seqno }
      : { ok: false, reason: "already sent (seqno unknown) — проверь сеть вручную" };
  }

  const wallet = await getWallet(input.accountKey);
  if (!wallet) return { ok: false, reason: "no wallet for account" };

  // 2) Нормализация адреса + повторная охрана против текущего состояния.
  let toRaw: string;
  try {
    toRaw = rawAddress(input.toAddress);
  } catch {
    await updateWithdrawal(id, { status: "failed", reason: "bad address" });
    await logAction(input.accountKey, "withdraw.fail", { id, reason: "bad address" });
    return { ok: false, reason: "bad address" };
  }
  const allowlistRaw = config.withdrawalAllowlist
    .map((a) => {
      try {
        return rawAddress(a);
      } catch {
        return "";
      }
    })
    .filter(Boolean);
  const verdict = evaluateWithdrawal({
    enabled: config.withdrawalsEnabled,
    allowlistRaw,
    maxPerTxNano: config.withdrawalMaxPerTxNano,
    maxPerDayNano: config.withdrawalMaxPerDayNano,
    spentTodayNano: await sumSentSince(input.accountKey, Date.now() - DAY_MS),
    toAddressRaw: toRaw,
    amountNano: input.amountNano,
  });
  if (!verdict.ok) {
    await updateWithdrawal(id, { status: "failed", reason: verdict.reason });
    await logAction(input.accountKey, "withdraw.fail", { id, reason: verdict.reason });
    return { ok: false, reason: verdict.reason };
  }

  // 3) Резерв до отправки (учитывается в sumSentSince для параллельных выводов).
  await updateWithdrawal(id, { status: "sent" });

  // 4) Реальная отправка. Бросок (сеть) оставляет статус 'sent' без seqno —
  //    это fail-closed: повтор не отправит заново (см. п.1), нужна ручная сверка.
  const res = await sendTransfer({
    encSeed: wallet.encSeed,
    toAddress: toRaw,
    amountNano: input.amountNano,
    comment: `wd:${input.idemKey}`,
  });
  if (!res.sent) {
    await updateWithdrawal(id, { status: "failed", reason: res.reason });
    await logAction(input.accountKey, "withdraw.fail", { id, reason: res.reason });
    return { ok: false, reason: res.reason };
  }
  await updateWithdrawal(id, { status: "sent", seqno: res.seqno });
  await logAction(input.accountKey, "withdraw.sent", { id, seqno: res.seqno });
  return { ok: true, seqno: res.seqno };
}
