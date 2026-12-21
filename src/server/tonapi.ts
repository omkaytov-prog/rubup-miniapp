// ============================================================================
// Клиент TONAPI (REST, https://tonapi.io / testnet.tonapi.io).
// Реальные публичные эндпоинты. Ключ (TONAPI_KEY) необязателен — повышает лимиты.
// Все суммы в nanoTON как bigint. Парсинг защитный: чужой JSON — это данные.
// Проверено на реальных ответах 2026-12-20:
//   /v2/rates?tokens=ton&currencies=usd,rub  → rates.TON.prices.{USD,RUB}
//   /v2/accounts/{addr}                      → {balance(nanoton), status, name}
// ============================================================================
import { config, tonapiBase } from "./config";

export class TonApiError extends Error {
  readonly status: number;
  readonly endpoint: string;
  constructor(status: number, endpoint: string, message: string) {
    super(`TONAPI ${status} on ${endpoint}: ${message}`);
    this.name = "TonApiError";
    this.status = status;
    this.endpoint = endpoint;
  }
}

/**
 * Замер задержки внешних вызовов (без секретов). Включается TRADER_PERF_LOG=on.
 * На рынке подарков секунды важны — лог помогает видеть реальные задержки.
 */
export function perfLog(tag: string, ms: number, extra?: string): void {
  if (process.env.TRADER_PERF_LOG === "on") {
    console.debug(`[perf] ${tag} ${ms}ms${extra ? ` ${extra}` : ""}`);
  }
}

async function get<T>(path: string, timeoutMs = 15_000): Promise<T> {
  const url = `${tonapiBase()}${path}`;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (config.tonapiKey) headers.Authorization = `Bearer ${config.tonapiKey}`;

  // global fetch (undici) переиспользует keep-alive соединения — отдельный пул
  // создавать не нужно. Таймаут через AbortController, чтобы не висеть.
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const t0 = performance.now();
  try {
    const res = await fetch(url, { headers, signal: ctrl.signal });
    const text = await res.text();
    perfLog(`tonapi ${path.split("?")[0]}`, Math.round(performance.now() - t0), String(res.status));
    if (!res.ok) throw new TonApiError(res.status, path, text.slice(0, 200));
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new TonApiError(res.status, path, "invalid JSON");
    }
  } finally {
    clearTimeout(timer);
  }
}

// --- Fiat rate ------------------------------------------------------------

export type TonRate = { usd: number; rub: number };

// Курс меняется медленно → короткий TTL-кэш снимает лишние обращения и ускоряет
// отклик бота. Критичные данные (баланс, статусы) НЕ кэшируются. Кэш на инстанс.
const RATE_TTL_MS = 30_000;
let rateCache: { at: number; rate: TonRate } | null = null;

/** Текущий курс 1 TON в USD и RUB. Только для информационной оценки. Кэш 30с. */
export async function tonRate(): Promise<TonRate> {
  const nowMs = Date.now();
  if (rateCache && nowMs - rateCache.at < RATE_TTL_MS) return rateCache.rate;
  const r = await get<{
    rates?: { TON?: { prices?: { USD?: number; RUB?: number } } };
  }>("/v2/rates?tokens=ton&currencies=usd,rub");
  const p = r.rates?.TON?.prices;
  const rate = { usd: Number(p?.USD ?? 0), rub: Number(p?.RUB ?? 0) };
  // Кэшируем только правдоподобный курс — нулями (сбой API) кэш не отравляем.
  if (rate.usd > 0 && rate.rub > 0) rateCache = { at: nowMs, rate };
  return rate;
}

// --- Account --------------------------------------------------------------

export type AccountInfo = {
  address: string;
  balanceNano: bigint;
  status: string;
  name?: string;
};

/** Баланс и статус адреса. balance приходит в nanoTON. */
export async function accountInfo(address: string): Promise<AccountInfo> {
  const r = await get<{ address: string; balance: number; status: string; name?: string }>(
    `/v2/accounts/${encodeURIComponent(address)}`,
  );
  return {
    address: r.address,
    balanceNano: BigInt(Math.trunc(Number(r.balance ?? 0))),
    status: r.status ?? "unknown",
    name: r.name,
  };
}

// --- NFTs owned by an account --------------------------------------------

export type NftSale = {
  /** Цена продажи в nanoTON, если предмет выставлен. */
  priceNano: bigint;
  market?: string;
};

export type OwnedNft = {
  address: string;
  name: string;
  image?: string;
  collectionAddress?: string;
  collectionName?: string;
  sale: NftSale | null;
};

type RawNft = {
  address: string;
  metadata?: { name?: string; image?: string };
  collection?: { address?: string; name?: string };
  sale?: { price?: { value?: string | number; token_name?: string }; market?: { name?: string } };
};

function normalizeNft(n: RawNft): OwnedNft {
  let sale: NftSale | null = null;
  const raw = n.sale?.price?.value;
  if (raw != null && (n.sale?.price?.token_name ?? "TON") === "TON") {
    try {
      sale = { priceNano: BigInt(String(raw).split(".")[0]), market: n.sale?.market?.name };
    } catch {
      sale = null;
    }
  }
  return {
    address: n.address,
    name: n.metadata?.name ?? n.address,
    image: n.metadata?.image,
    collectionAddress: n.collection?.address,
    collectionName: n.collection?.name,
    sale,
  };
}

/** NFT, принадлежащие адресу (с ценой продажи, если выставлены). */
export async function accountNfts(
  address: string,
  opts: { limit?: number; offset?: number } = {},
): Promise<OwnedNft[]> {
  const limit = Math.min(Math.max(opts.limit ?? 100, 1), 1000);
  const offset = Math.max(opts.offset ?? 0, 0);
  const r = await get<{ nft_items?: RawNft[] }>(
    `/v2/accounts/${encodeURIComponent(address)}/nfts?limit=${limit}&offset=${offset}&indirect_ownership=false`,
  );
  return (r.nft_items ?? []).map(normalizeNft);
}

/** Данные одного NFT (включая цену продажи, если выставлен). */
export async function nftItem(address: string): Promise<OwnedNft> {
  const r = await get<RawNft>(`/v2/nfts/${encodeURIComponent(address)}`);
  return normalizeNft(r);
}

// --- Transaction history --------------------------------------------------

export type AccountEvent = {
  eventId: string;
  timestamp: number;
  inProgress: boolean;
};

/** Последние события аккаунта (упрощённо: id, время, статус). */
export async function accountEvents(address: string, limit = 20): Promise<AccountEvent[]> {
  const n = Math.min(Math.max(limit, 1), 100);
  const r = await get<{
    events?: { event_id: string; timestamp: number; in_progress?: boolean }[];
  }>(`/v2/accounts/${encodeURIComponent(address)}/events?limit=${n}`);
  return (r.events ?? []).map((e) => ({
    eventId: e.event_id,
    timestamp: Number(e.timestamp ?? 0),
    inProgress: Boolean(e.in_progress),
  }));
}
