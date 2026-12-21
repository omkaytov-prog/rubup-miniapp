// ============================================================================
// Мониторинг аккаунта RubUP: снимок состояния → дифф с прошлым → список
// событий для уведомления владельцу.
//
// ЧЕСТНАЯ РАМКА: данные берутся из AccountSource. Пока активен
// NotConnectedSource, снимок помечен connected=false, и diffSnapshots не
// порождает событий по данным (кроме смены самого факта подключения). Никаких
// выдуманных «баланс изменился» — только то, что реально отдал источник.
//
// diffSnapshots — ЧИСТАЯ функция (без сети и побочных эффектов), проверяется
// изолированными тестами.
// ============================================================================

import { getServerAccountSource } from "./rubupClient";

export type AccountSnapshot = {
  connected: boolean;
  balanceAvailable: number | null;
  balanceLocked: number | null;
  inventoryCount: number | null;
  activeIds: string[]; // id активных выводов
  activeStatus: Record<string, string>; // id → статус
  takenAt: number; // unix ms
};

export type MonitorEvent = { kind: string; text: string };

/** Снимает текущее состояние аккаунта из активного AccountSource. */
export async function buildSnapshot(tgId?: number): Promise<AccountSnapshot> {
  const src = await getServerAccountSource(tgId);
  const [bal, inv, act] = await Promise.all([
    src.getBalance(),
    src.getInventory(),
    src.getActive(),
  ]);
  const connected = bal.connected || inv.connected || act.connected;
  return {
    connected,
    balanceAvailable: bal.connected ? bal.data.available : null,
    balanceLocked: bal.connected ? bal.data.locked : null,
    inventoryCount: inv.connected ? inv.data.length : null,
    activeIds: act.connected ? act.data.map((w) => w.id) : [],
    activeStatus: act.connected ? Object.fromEntries(act.data.map((w) => [w.id, w.status])) : {},
    takenAt: Date.now(),
  };
}

/**
 * Сравнивает прошлый и новый снимок, возвращает события для уведомления.
 * Чистая функция. Первый замер (prev === null) событий не даёт — это базовая
 * точка. Без подключения события по данным не формируются.
 */
export function diffSnapshots(prev: AccountSnapshot | null, next: AccountSnapshot): MonitorEvent[] {
  const events: MonitorEvent[] = [];
  if (!prev) return events;

  if (prev.connected !== next.connected) {
    events.push({
      kind: "connection",
      text: next.connected
        ? "✅ Аккаунт подключён — мониторинг активен."
        : "⚠️ Соединение с аккаунтом потеряно.",
    });
  }
  if (!next.connected) return events;
  // Только что подключились (прошлый снимок был без данных) — новый снимок это
  // базовая точка, а не «изменение». Иначе null→значение дало бы ложные
  // события «баланс/инвентарь изменился» на первом же подключении.
  if (!prev.connected) return events;

  if (next.balanceAvailable != null && prev.balanceAvailable !== next.balanceAvailable) {
    const d = (next.balanceAvailable ?? 0) - (prev.balanceAvailable ?? 0);
    events.push({
      kind: "balance",
      text: `💰 Баланс: ${prev.balanceAvailable ?? "—"} → ${next.balanceAvailable} (${d >= 0 ? "+" : ""}${d}).`,
    });
  }

  if (next.inventoryCount != null && prev.inventoryCount !== next.inventoryCount) {
    events.push({
      kind: "inventory",
      text: `🎁 Инвентарь: ${prev.inventoryCount ?? "—"} → ${next.inventoryCount} предметов.`,
    });
  }

  // Новые активные выводы.
  for (const id of next.activeIds) {
    if (!prev.activeIds.includes(id)) {
      events.push({ kind: "withdraw_new", text: `📤 Новый вывод в обработке: ${id} (${next.activeStatus[id]}).` });
    }
  }

  // Изменение статуса существующих и завершение/снятие.
  for (const id of prev.activeIds) {
    if (next.activeIds.includes(id)) {
      if (prev.activeStatus[id] !== next.activeStatus[id]) {
        events.push({ kind: "withdraw_status", text: `🔄 Вывод ${id}: ${prev.activeStatus[id]} → ${next.activeStatus[id]}.` });
      }
    } else {
      events.push({ kind: "withdraw_done", text: `✅ Вывод ${id} завершён или снят.` });
    }
  }

  return events;
}
