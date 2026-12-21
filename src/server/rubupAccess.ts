// Список владельцев мини-аппа RubUP (allow-list).

export function getOwnerIds(): number[] {
  const raw = process.env.RUBUP_OWNER_ID ?? "";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => Number(s))
    .filter((n) => Number.isInteger(n) && n > 0);
}

// Временный режим проверки выдачи ссылки входа. Он действует и на Production,
// но доступ получают только явно перечисленные Telegram ID, а не все посетители.
export function isLoginLinkTestMode(): boolean {
  return process.env.RUBUP_LOGIN_LINK_TEST_MODE === "true";
}

export function getLoginLinkTestIds(): number[] {
  const raw = process.env.RUBUP_LOGIN_LINK_TEST_IDS ?? "";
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
  const hasOwner = getOwnerIds().length > 0;
  const hasTestAllowlist = isLoginLinkTestMode() && getLoginLinkTestIds().length > 0;
  if (!hasOwner && !hasTestAllowlist) return "no-owner";
  return "configured";
}
