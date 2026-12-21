// ============================================================================
// AccountSource — единственный шов для данных торгового аккаунта RubUP
// (баланс, инвентарь, история выводов, активные выводы).
//
// СЕЙЧАС: у RubUP нет официального API, поэтому активный источник —
// NotConnectedSource, который честно отвечает { connected: false } на всё.
// Экран «Кабинет» показывает по этому ответу состояние «не подключено» и
// НИКОГДА не рисует выдуманные цифры/предметы.
//
// БУДУЩЕЕ: когда появится ОФИЦИАЛЬНЫЙ механизм RubUP (API с личным ключом),
// реализуй AccountSource поверх него и верни его из getAccountSource(). Больше
// нигде в «Кабинете» менять ничего не нужно — он уже рендерит оба состояния.
// Нельзя писать источник, который снимает данные из чужой сессии/вебвью —
// только официальный доступ, выданный владельцу.
// ============================================================================

export type Currency = "stars" | "rub" | "ton";

export type Balance = {
  available: number;
  locked: number;
  currency: Currency;
  updatedAt: number; // unix ms
};

export type InventoryCategory = "nft" | "gifts" | "cs2" | "other";

export type InventoryItem = {
  id: string;
  name: string;
  category: InventoryCategory;
  image?: string | null;
  qty: number;
  valueStars?: number | null; // только из официального источника
  status?: string | null;
};

export type WithdrawStatus =
  | "created"
  | "processing"
  | "awaiting"
  | "done"
  | "declined"
  | "canceled";

export type Withdrawal = {
  id: string;
  asset: string;
  qty: number;
  amountStars?: number | null;
  status: WithdrawStatus;
  createdAt: number; // unix ms
  recipient?: string | null;
};

/**
 * Результат любого запроса: либо источник не подключён (данных нет вообще),
 * либо подключён и отдал данные. Так «не подключено» невозможно спутать с
 * настоящим нулём (ground truth: unset ≠ 0).
 */
export type SourceResult<T> = { connected: false } | { connected: true; data: T };

export interface AccountSource {
  readonly id: string;
  getBalance(): Promise<SourceResult<Balance>>;
  getInventory(category?: InventoryCategory): Promise<SourceResult<InventoryItem[]>>;
  getHistory(): Promise<SourceResult<Withdrawal[]>>;
  getActive(): Promise<SourceResult<Withdrawal[]>>;
}

/** Активный источник, пока нет официального API: всё «не подключено». */
export class NotConnectedSource implements AccountSource {
  readonly id = "not-connected";
  async getBalance(): Promise<SourceResult<Balance>> {
    return { connected: false };
  }
  async getInventory(): Promise<SourceResult<InventoryItem[]>> {
    return { connected: false };
  }
  async getHistory(): Promise<SourceResult<Withdrawal[]>> {
    return { connected: false };
  }
  async getActive(): Promise<SourceResult<Withdrawal[]>> {
    return { connected: false };
  }
}

/** Единственная точка подмены источника на официальный, когда он появится. */
export function getAccountSource(): AccountSource {
  return new NotConnectedSource();
}

/** Человекочитаемые подписи статусов выводов (для будущих данных). */
export const WITHDRAW_STATUS_LABEL: Record<WithdrawStatus, string> = {
  created: "Создан",
  processing: "Обрабатывается",
  awaiting: "Ожидает подтверждения",
  done: "Выполнен",
  declined: "Отклонён",
  canceled: "Отменён",
};

/** Категории инвентаря для вкладок «Кабинета». */
export const INVENTORY_CATEGORIES: { id: InventoryCategory; label: string }[] = [
  { id: "nft", label: "NFT-подарки" },
  { id: "gifts", label: "Telegram Gifts" },
  { id: "cs2", label: "Скины CS2" },
  { id: "other", label: "Другое" },
];
