/**
 * Server configuration read from environment variables (.env.local).
 * Never import this file from client components: it holds secrets.
 */

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name} (see .env.example)`);
  return v;
}

export type TonNetwork = "testnet" | "mainnet";

export const config = {
  /** "testnet" by default so nothing touches real money until you switch. */
  network: (process.env.TON_NETWORK === "mainnet" ? "mainnet" : "testnet") as TonNetwork,
  toncenterApiKey: process.env.TONCENTER_API_KEY || undefined,
  /** Domain the wallet signs in ton_proof, e.g. "localhost:3000" or "mysite.com". */
  get appDomain() {
    return required("APP_DOMAIN");
  },
  /** Wallet the bot uses: receives payments and holds the NFTs for sale. */
  get botMnemonic() {
    const words = process.env.BOT_MNEMONIC?.trim();
    return words ? words.split(/\s+/) : null;
  },
  /** "v4" or "v5r1" — must match the wallet the mnemonic belongs to. */
  botWalletVersion: (process.env.BOT_WALLET_VERSION === "v4" ? "v4" : "v5r1") as "v4" | "v5r1",
  get adminToken() {
    return required("ADMIN_TOKEN");
  },
  /** How long a created order waits for payment. */
  orderTtlMs: 15 * 60 * 1000,
  /** How long a ton_proof payload is valid. */
  proofTtlMs: 15 * 60 * 1000,
  sessionTtlMs: 7 * 24 * 60 * 60 * 1000,
  /** TON attached to the NFT transfer to pay its fees (excess returns to the bot). */
  nftTransferValueNano: BigInt(50_000_000),
  dbPath: process.env.DB_PATH || "data/app.db",
  /** Локальный файл для данных Trader, когда TRADER_DATABASE_URL не задан (dev). */
  traderDbPath: process.env.TRADER_DB_PATH || "data/trader.db",

  // --- RubUP Trader: market data + wallet vault + withdrawal guards ---

  /** Optional TONAPI key (higher rate limits). Public access works without it. */
  tonapiKey: process.env.TONAPI_KEY || undefined,

  /**
   * 32-byte key (hex or base64) for AES-256-GCM encryption of stored wallet
   * seeds. UNSET → wallet creation/decryption fails closed (no plaintext seeds).
   */
  walletEncKey: process.env.WALLET_ENC_KEY || undefined,

  /**
   * Master kill-switch for outgoing transfers/withdrawals. Must be exactly
   * "on" to allow execution; anything else (incl. unset) = disabled.
   */
  get withdrawalsEnabled() {
    return process.env.WITHDRAWALS_ENABLED === "on";
  },
  /** Comma-separated allowlist of destination addresses for withdrawals. */
  get withdrawalAllowlist() {
    return (process.env.WITHDRAWAL_ALLOWLIST || "")
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean);
  },
  /** Per-transaction cap in nanoTON (default 5 TON). */
  get withdrawalMaxPerTxNano() {
    const v = process.env.WITHDRAWAL_MAX_PER_TX_TON;
    return v ? BigInt(Math.round(Number(v) * 1e9)) : BigInt(5_000_000_000);
  },
  /** Daily cap in nanoTON (default 20 TON). */
  get withdrawalMaxPerDayNano() {
    const v = process.env.WITHDRAWAL_MAX_PER_DAY_TON;
    return v ? BigInt(Math.round(Number(v) * 1e9)) : BigInt(20_000_000_000);
  },

  // --- RubUP owner integration (official, owner-provided endpoints) ---

  /**
   * Base URL владельческого backend RubUP (OAuth + data endpoints из
   * docs/RUBUP_TRADER_INTEGRATION.md). UNSET → интеграция RubUP не подключена,
   * источник данных честно отвечает "не подключено".
   */
  get rubupApiBase() {
    const v = process.env.RUBUP_API_BASE?.trim().replace(/\/+$/, "");
    return v && /^https:\/\//.test(v) ? v : undefined;
  },
  /** Общий секрет rubup.pro↔Trader для подписи ticket и обмена токена. */
  get rubupOAuthSecret() {
    return process.env.RUBUP_OAUTH_SECRET || undefined;
  },
  /** Срок годности одноразового OAuth-state (по умолчанию 5 минут). */
  oauthStateTtlMs: 5 * 60 * 1000,
};

export const toncenterEndpoint = () =>
  config.network === "mainnet"
    ? "https://toncenter.com/api/v2/jsonRPC"
    : "https://testnet.toncenter.com/api/v2/jsonRPC";

/** TONAPI REST base for the configured network. */
export const tonapiBase = () =>
  config.network === "mainnet" ? "https://tonapi.io" : "https://testnet.tonapi.io";
