// Список владельцев мини-аппа RubUP (allow-list).
//
// Запор включается ТОЛЬКО когда заданы И BOT_TOKEN (для проверки подписи
// initData), И RUBUP_OWNER_ID. Пока одно из двух пусто — гейт выключен
// (fail-open), и мини-апп открыт всем, как и до добавления ID. Так ничего не
// ломается до того, как ты впишешь свой ID в конце.

export function getOwnerIds(): number[] {
  const raw = process.env.RUBUP_OWNER_ID ?? "";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => Number(s))
    .filter((n) => Number.isInteger(n) && n > 0);
}

export type GateState = "no-token" | "no-owner" | "configured";

export function gateState(): GateState {
  if (!process.env.BOT_TOKEN) return "no-token";
  if (getOwnerIds().length === 0) return "no-owner";
  return "configured";
}
