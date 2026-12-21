// ============================================================================
// GET /api/rubup/oauth/callback?state=&nonce=&ticket=&sig=
//
// Колбэк официального владельческого входа RubUP (контракт §2
// docs/RUBUP_TRADER_INTEGRATION.md). rubup.pro перенаправляет сюда владельца
// после входа. Разбор и проверки — в handleCallback (гасит одноразовый state,
// проверяет TTL/nonce, подпись ticket, владельца; обменивает ticket на токен и
// связывает аккаунт). Здесь — только парсинг query и человекочитаемая страница.
//
// Неактивно, пока RUBUP_API_BASE/RUBUP_OAUTH_SECRET не заданы: handleCallback
// честно вернёт ok:false ("oauth not configured").
// ============================================================================
import { getOwnerIds } from "@/server/rubupAccess";
import { handleCallback } from "@/server/rubupOAuth";
import { rateLimit, HttpError } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

function page(title: string, body: string, status: number): Response {
  const ok = status >= 200 && status < 300;
  const color = ok ? "#1db954" : "#e5484d";
  const html =
    `<!doctype html><html lang="ru"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>${esc(title)}</title></head>` +
    `<body style="font-family:system-ui,Segoe UI,Roboto,sans-serif;background:#0e0f13;color:#e8e8ea;` +
    `display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px">` +
    `<div style="max-width:420px;text-align:center">` +
    `<div style="font-size:48px;margin-bottom:12px">${ok ? "✅" : "⛔"}</div>` +
    `<h1 style="font-size:20px;margin:0 0 8px;color:${color}">${esc(title)}</h1>` +
    `<p style="opacity:.85;line-height:1.5">${body}</p>` +
    `<p style="opacity:.5;font-size:13px;margin-top:20px">Можно закрыть это окно и вернуться в Telegram.</p>` +
    `</div></body></html>`;
  return new Response(html, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

export async function GET(req: Request): Promise<Response> {
  // Анти-перебор state/sig: ограничиваем частоту колбэков на IP.
  try {
    rateLimit(req, "rubup-oauth-cb", 30, 60_000);
  } catch (e) {
    if (e instanceof HttpError && e.status === 429) {
      return page("Слишком много запросов", "Повтори попытку чуть позже.", 429);
    }
    throw e;
  }

  const url = new URL(req.url);
  const state = url.searchParams.get("state") ?? "";
  const nonce = url.searchParams.get("nonce") ?? "";
  const ticket = url.searchParams.get("ticket") ?? "";
  const sig = url.searchParams.get("sig") ?? "";

  if (!state || !nonce || !ticket || !sig) {
    return page("Неверный запрос", "В колбэке не хватает обязательных параметров.", 400);
  }

  try {
    const res = await handleCallback({ state, nonce, ticket, sig, ownerIds: getOwnerIds() });
    if (res.ok) {
      return page(
        "Аккаунт RubUP привязан",
        `Аккаунт <b>${esc(res.accountId)}</b> успешно связан с твоим Telegram. Токен сохранён зашифрованным.`,
        200,
      );
    }
    return page("Привязка не выполнена", `Причина: ${esc(res.reason)}.`, 400);
  } catch {
    return page("Ошибка", "Внутренняя ошибка при обработке колбэка.", 500);
  }
}
