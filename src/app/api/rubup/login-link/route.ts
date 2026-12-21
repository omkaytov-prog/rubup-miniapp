import { handle, json, readJson, rateLimit, safeEqual, HttpError } from "@/server/http";
import { validateInitData } from "@/server/telegram";
import { getOwnerIds, getLoginLinkTestIds, isLoginLinkTestMode, gateState } from "@/server/rubupAccess";
import {
  setLoginLink,
  getLoginLink,
  getLoginLinkExtAt,
  trustRelayToken,
  dbHealth,
} from "@/server/traderDb";

// Пока расширение присылало ссылку не дольше этого окна, пуши воркера её НЕ
// перезаписывают. Окно заметно больше интервала расширения (~2 мин), чтобы
// пропущенный тик (SW мог спать) не отдал приоритет воркеру раньше времени.
// Когда расширение молчит дольше окна — воркер снова ведёт ссылку.
const EXT_PRIORITY_MS = 5 * 60 * 1000;

// ============================================================================
// Релей ссылки входа RubUP: расширение (в Edge владельца) кладёт сюда СВЕЖУЮ
// ссылку t.me/rubup?start=login_…, а мини-апп (в т.ч. внутри Telegram) её
// забирает. Расширение Edge не может дотянуться до Telegram-вебвью — поэтому
// обмен идёт через этот эндпоинт.
//
// БЕЗОПАСНОСТЬ:
//  • POST (запись) — ТОЛЬКО по секрету RUBUP_LINK_TOKEN (из env, у расширения
//    владельца). Нет секрета в env → запись выключена (fail-closed).
//  • GET (чтение) — ссылка отдаётся владельцу либо, только при явном временном
//    флаге RUBUP_LOGIN_LINK_TEST_MODE=true, ID из RUBUP_LOGIN_LINK_TEST_IDS.
//    Telegram initData всегда проверяется по BOT_TOKEN; публичной раздачи нет.
//  • Принимаем только официальные хосты RubUP.
// ============================================================================

function isAllowedRubupUrl(u: string): boolean {
  try {
    const url = new URL(u);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (host === "rubup.pro" || host.endsWith(".rubup.pro")) return true;
    // Официальный вход RubUP через Telegram: t.me/rubup?start=login_… (бот @rubup).
    if (host === "t.me" && /^\/rubup(_bot)?$/i.test(url.pathname)) return true;
    return false;
  } catch {
    return false;
  }
}

/** POST { url, expiresAt? } + заголовок x-rubup-link-token. Пишет текущую ссылку. */
export const POST = handle(async (req: Request) => {
  rateLimit(req, "rubup-link-write", 120, 60_000);
  const token = (req.headers.get("x-rubup-link-token") || "").trim();
  if (token.length < 16) throw new HttpError(401, "unauthorized");
  // Авторизация записи. Токен генерит сам источник (воркер/расширение, вводить
  // не нужно):
  //  • если совпал с env RUBUP_LINK_TOKEN (если он вообще задан) — принимаем;
  //  • иначе trust-on-first-use на НЕСКОЛЬКО источников: токен добавляется в набор
  //    доверенных (до RELAY_TOKEN_MAX), и воркер, и расширение регистрируют свой.
  //    env НЕ эксклюзивен, старый ключ в Vercel не мешает — Vercel трогать не нужно.
  const envSecret = process.env.RUBUP_LINK_TOKEN?.trim() || "";
  const envOk = envSecret.length > 0 && safeEqual(token, envSecret);
  if (!envOk) {
    const ok = await trustRelayToken(token);
    if (!ok) throw new HttpError(401, "unauthorized");
  }

  const body = await readJson<{ url?: string; expiresAt?: number | null; source?: string }>(req);
  const url = typeof body.url === "string" ? body.url : "";
  if (!isAllowedRubupUrl(url)) throw new HttpError(400, "bad_url");
  const expiresAt = typeof body.expiresAt === "number" ? body.expiresAt : null;
  const fromExt = body.source === "ext";

  // Приоритет источника: вход должен вести в сессию РАСШИРЕНИЯ (ею оно и рулит),
  // а не в скрытый профиль воркера. Поэтому пока расширение активно, пуш воркера
  // не перезаписывает текущую ссылку. Расширение пишет всегда.
  if (!fromExt) {
    const extAt = await getLoginLinkExtAt();
    if (extAt != null && Date.now() - extAt < EXT_PRIORITY_MS) {
      return json({ ok: true, stored: false, deferred: "ext_active" });
    }
  }

  await setLoginLink(url, expiresAt, fromExt);
  return json({ ok: true, stored: true });
});

/** GET ?initData=… (или заголовок x-telegram-init-data). Отдаёт ссылку ТОЛЬКО владельцу. */
export const GET = handle(async (req: Request) => {
  rateLimit(req, "rubup-link-read", 120, 60_000);
  // Диагностика БД (без секретов/данных): /api/rubup/login-link?health=1
  if (new URL(req.url).searchParams.get("health") === "1") {
    return json({ db: await dbHealth() });
  }
  if (gateState() !== "configured") {
    // Без BOT_TOKEN+RUBUP_OWNER_ID не можем проверить владельца — ссылку не отдаём.
    return json({ link: null, reason: "gate_not_configured" });
  }
  const u = new URL(req.url);
  const initData = u.searchParams.get("initData") || req.headers.get("x-telegram-init-data") || "";
  const verified = validateInitData(initData, { maxAgeSeconds: 86_400 });
  const uid = verified?.user?.id;
  const isOwner = !!uid && getOwnerIds().includes(uid);
  const isAllowedTestAccount =
    !!uid && isLoginLinkTestMode() && getLoginLinkTestIds().includes(uid);
  if (!uid || (!isOwner && !isAllowedTestAccount)) {
    return json({ link: null, reason: "denied" });
  }
  const l = await getLoginLink();
  return json({ link: l ? { url: l.url, expiresAt: l.expiresAt } : null });
});
