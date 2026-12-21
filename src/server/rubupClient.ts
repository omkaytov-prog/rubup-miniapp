// ============================================================================
// RubupClient — РЕАЛЬНЫЙ источник данных аккаунта RubUP поверх владельческих
// endpoint-ов (контракт §3 docs/RUBUP_TRADER_INTEGRATION.md). Server-only.
//
// Активируется ТОЛЬКО когда: задан RUBUP_API_BASE, есть связка аккаунта
// (rubup_links) с не истёкшим токеном. Иначе — NotConnectedSource (честное
// "не подключено"). Никаких выдуманных данных: при любой ошибке сети/HTTP
// запрос возвращает { connected: false }.
// ============================================================================
import { config } from "./config";
import { decryptSeed } from "./walletVault";
import { getRubupLinkFull } from "./tradeStore";
import { perfLog } from "./tonapi";
import {
  NotConnectedSource,
  type AccountSource,
  type Balance,
  type InventoryCategory,
  type InventoryItem,
  type SourceResult,
  type Withdrawal,
} from "@/components/sites/rubup/accountSource";

class RubupClient implements AccountSource {
  readonly id = "rubup-official";
  constructor(
    private readonly base: string,
    private readonly token: string,
  ) {}

  private async get(path: string): Promise<SourceResult<unknown>> {
    const t0 = performance.now();
    try {
      const res = await fetch(`${this.base}${path}`, {
        headers: { authorization: `Bearer ${this.token}`, accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
      });
      perfLog(`rubup ${path.split("?")[0]}`, Math.round(performance.now() - t0), String(res.status));
      if (!res.ok) return { connected: false };
      return { connected: true, data: await res.json() };
    } catch {
      perfLog(`rubup ${path.split("?")[0]}`, Math.round(performance.now() - t0), "error");
      return { connected: false };
    }
  }

  /**
   * Запрос, ожидающий массив. Если контракт вернул не массив — считаем «не
   * подключено», чтобы НЕ скормить объект в .length/.map у вызывающего бота.
   * (Проверка формы полей невозможна без реального контракта RubUP — см. §3.)
   */
  private async getArray<T>(path: string): Promise<SourceResult<T[]>> {
    const r = await this.get(path);
    if (!r.connected) return { connected: false };
    return Array.isArray(r.data) ? { connected: true, data: r.data as T[] } : { connected: false };
  }

  /** Запрос, ожидающий объект (а не массив/примитив/null). */
  private async getObject<T>(path: string): Promise<SourceResult<T>> {
    const r = await this.get(path);
    if (!r.connected) return { connected: false };
    const ok = r.data != null && typeof r.data === "object" && !Array.isArray(r.data);
    return ok ? { connected: true, data: r.data as T } : { connected: false };
  }

  getBalance(): Promise<SourceResult<Balance>> {
    return this.getObject<Balance>("/trader/balance");
  }
  getInventory(category?: InventoryCategory): Promise<SourceResult<InventoryItem[]>> {
    const q = category ? `?category=${encodeURIComponent(category)}` : "";
    return this.getArray<InventoryItem>(`/trader/inventory${q}`);
  }
  getHistory(): Promise<SourceResult<Withdrawal[]>> {
    return this.getArray<Withdrawal>("/trader/history");
  }
  getActive(): Promise<SourceResult<Withdrawal[]>> {
    return this.getArray<Withdrawal>("/trader/listings/active");
  }
}

/**
 * Выбирает источник данных аккаунта RubUP для владельца tgId:
 * реальный RubupClient при настроенном контракте и валидной связке с токеном,
 * иначе — NotConnectedSource. Единственная точка принятия решения (server-side).
 */
export async function getServerAccountSource(tgId?: number): Promise<AccountSource> {
  const base = config.rubupApiBase;
  if (!base || tgId == null) return new NotConnectedSource();
  const link = await getRubupLinkFull(String(tgId));
  if (!link || link.status !== "linked" || !link.encToken) return new NotConnectedSource();
  if (link.tokenExpiresAt != null && link.tokenExpiresAt <= Date.now()) {
    return new NotConnectedSource(); // токен истёк → не подключено (нужен повторный вход)
  }
  let token: string;
  try {
    token = decryptSeed(link.encToken);
  } catch {
    return new NotConnectedSource();
  }
  return new RubupClient(base, token);
}
