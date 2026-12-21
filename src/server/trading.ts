// ============================================================================
// Чистая торговая математика RubUP Trader.
// Деньги — ВСЕГДА nanoTON как bigint, без float (float для денег запрещён).
// Ни одной сетевой зависимости → модуль проверяется изолированно, без игры.
// ============================================================================

/** 1 TON = 1e9 nanoTON. */
export const NANO_PER_TON = BigInt(1_000_000_000);

/** Человеческое число TON → nanoTON (bigint). Вход — ввод пользователя/дисплей. */
export function tonToNano(ton: number): bigint {
  if (!Number.isFinite(ton) || ton < 0) throw new Error("tonToNano: bad amount");
  // Округляем до нанотона, чтобы не терять/создавать деньги на хвосте float.
  return BigInt(Math.round(ton * 1e9));
}

/** nanoTON → строка в TON с фиксированным числом знаков (для показа, не для расчётов). */
export function nanoToTonStr(nano: bigint, dp = 4): string {
  if (nano < BigInt(0)) return "-" + nanoToTonStr(-nano, dp);
  const whole = nano / NANO_PER_TON;
  const frac = nano % NANO_PER_TON;
  const fracStr = frac.toString().padStart(9, "0").slice(0, dp).replace(/0+$/, "");
  return fracStr ? `${whole}.${fracStr}` : `${whole}`;
}

/** Оценка стоимости в фиате по курсу за 1 TON (только для показа). */
export function tonToFiat(nano: bigint, ratePerTon: number): number {
  if (!Number.isFinite(ratePerTon) || ratePerTon < 0) throw new Error("tonToFiat: bad rate");
  // Через число — допустимо: это информационная оценка, не денежная операция.
  return (Number(nano) / 1e9) * ratePerTon;
}

/** Главный защитник: цена НИКОГДА не ниже минимума владельца. */
export function clampToMin(priceNano: bigint, ownerMinNano: bigint): bigint {
  return priceNano < ownerMinNano ? ownerMinNano : priceNano;
}

/**
 * Предлагаемая цена выставления: ниже рыночного floor на undercutBps (б.п.),
 * чтобы продать быстрее, но НИКОГДА не ниже минимума владельца.
 * 100 б.п. = 1%.
 */
export function suggestedListPrice(floorNano: bigint, undercutBps: number, ownerMinNano: bigint): bigint {
  if (floorNano < BigInt(0) || ownerMinNano < BigInt(0)) throw new Error("suggestedListPrice: negative");
  if (undercutBps < 0 || undercutBps > 10_000) throw new Error("suggestedListPrice: undercutBps out of range");
  const cut = (floorNano * BigInt(Math.round(undercutBps))) / BigInt(10_000);
  const under = floorNano - cut;
  return clampToMin(under, ownerMinNano);
}

/** Выгодно ли продавать: рыночная цена не ниже минимума владельца. */
export function isProfitable(marketNano: bigint | null, ownerMinNano: bigint): boolean {
  return marketNano != null && marketNano >= ownerMinNano;
}

export type Sellable = {
  id: string;
  name: string;
  /** Рыночная цена (floor/лучшее предложение) в nanoTON, либо null если неизвестна. */
  marketNano: bigint | null;
  /** Минимальная цена владельца в nanoTON. */
  ownerMinNano: bigint;
};

export type RankedSellable = Sellable & { spreadNano: bigint };

/**
 * «Самые выгодные для продажи»: только позиции с известной рыночной ценой,
 * выгодные к продаже, отсортированные по марже (market − ownerMin) по убыванию.
 */
export function rankByProfit(items: Sellable[]): RankedSellable[] {
  return items
    .filter((i) => isProfitable(i.marketNano, i.ownerMinNano))
    .map((i) => ({ ...i, spreadNano: (i.marketNano as bigint) - i.ownerMinNano }))
    .sort((a, b) => (a.spreadNano < b.spreadNano ? 1 : a.spreadNano > b.spreadNano ? -1 : 0));
}
