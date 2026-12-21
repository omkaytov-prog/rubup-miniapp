// Доступ к выдаче ссылки RubUP: проверка подлинности Telegram initData
// выполняется в API-маршруте. Здесь проверяем только наличие BOT_TOKEN.

export type GateState = "no-token" | "configured";

export function gateState(): GateState {
  return process.env.BOT_TOKEN ? "configured" : "no-token";
}
