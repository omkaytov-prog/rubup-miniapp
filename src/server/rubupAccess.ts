// Mini App RubUP открыт для всех пользователей.
// Проверка RUBUP_OWNER_ID / allow-list отключена.
// Этот модуль оставлен как совместимый no-op для старых импортов.
export function getOwnerIds(): number[] {
  return [];
}
export type GateState = "no-token" | "no-owner";
export function gateState(): GateState {
  return "no-owner";
}
