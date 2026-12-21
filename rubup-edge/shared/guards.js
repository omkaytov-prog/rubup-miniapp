// ============================================================================
// Порт ЧИСТЫХ правил вывода из src/server/withdrawals.ts (evaluateWithdrawal).
// Тот же порядок проверок и те же инварианты. Здесь НИЧЕГО не исполняется —
// только локальный предпросчёт для панели: «разрешено/запрещено» + причина,
// ДО любого реального действия. Деньги/операции тут не двигаются.
// Используется как глобаль RubupGuards на странице панели.
// ============================================================================
var RubupGuards = (function () {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const NANO = 1000000000n;

  // "1500" / "1.25" TON → BigInt nano, без плавающей арифметики на дробях.
  function tonToNano(ton) {
    const s = String(ton).trim().replace(",", ".");
    if (!/^\d+(\.\d+)?$/.test(s)) throw new Error("некорректная сумма");
    const [i, f = ""] = s.split(".");
    const frac = (f + "000000000").slice(0, 9);
    return BigInt(i) * NANO + BigInt(frac);
  }

  function nanoToTonStr(nano) {
    const n = BigInt(nano);
    const whole = n / NANO;
    const frac = (n % NANO).toString().padStart(9, "0").replace(/0+$/, "");
    return frac ? `${whole}.${frac}` : `${whole}`;
  }

  // p: { enabled, allowlistRaw[], maxPerTxNano, maxPerDayNano, spentTodayNano,
  //      toAddressRaw, amountNano }  (все *Nano — BigInt)
  function evaluateWithdrawal(p) {
    if (!p.enabled) return { ok: false, reason: "выводы выключены (kill-switch)" };
    if (p.amountNano <= 0n) return { ok: false, reason: "сумма должна быть больше 0" };
    if (p.amountNano > p.maxPerTxNano) return { ok: false, reason: "превышен лимит на транзакцию" };
    if (p.spentTodayNano + p.amountNano > p.maxPerDayNano)
      return { ok: false, reason: "превышен суточный лимит" };
    if (!p.allowlistRaw.includes(p.toAddressRaw))
      return { ok: false, reason: "адрес не в allowlist" };
    return { ok: true };
  }

  return { tonToNano, nanoToTonStr, evaluateWithdrawal, DAY_MS, NANO };
})();
