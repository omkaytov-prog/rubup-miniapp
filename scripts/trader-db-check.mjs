// ============================================================================
// Проверка подключения Turso/libSQL для RubUP Trader.
//
// Зачем: как только вставишь секрет (TRADER_DATABASE_URL + AUTH_TOKEN), этот
// скрипт доказывает, что БД РЕАЛЬНО доступна и в неё МОЖНО ПИСАТЬ (именно запись
// падала на /tmp read-only). Делает round-trip: SELECT 1 → создать health-табличку
// → записать → прочитать. Секретов не печатает: только хост и булевы итоги.
//
// Запуск (значения берутся из .env.local, Node 24):
//   node --env-file=.env.local scripts/trader-db-check.mjs
// Либо явно аргументами (url, затем token):
//   node scripts/trader-db-check.mjs "libsql://<db>.turso.io" "<auth-token>"
// ============================================================================
import { createClient } from "@libsql/client";

const url = (process.argv[2] || process.env.TRADER_DATABASE_URL || "").trim();
const authToken = (process.argv[3] || process.env.TRADER_DATABASE_AUTH_TOKEN || "").trim() || undefined;

function hostOf(u) {
  try {
    return new URL(u).host;
  } catch {
    return "(невалидный URL)";
  }
}

if (!url) {
  console.error("✗ TRADER_DATABASE_URL не задан. Вставь его в .env.local или передай аргументом.");
  process.exit(2);
}

const isRemote = /^libsql:\/\//i.test(url) || /^https:\/\//i.test(url);
console.log(`→ Цель: ${hostOf(url)} (${isRemote ? "удалённая Turso/libSQL" : "локальный файл"})`);
if (isRemote && !authToken) {
  console.warn("⚠ TRADER_DATABASE_AUTH_TOKEN пуст — для удалённой Turso почти всегда обязателен.");
}

const client = createClient({ url, authToken });

try {
  const t0 = Date.now();
  await client.execute("SELECT 1 AS one");
  const pingMs = Date.now() - t0;
  console.log(`✓ Соединение и SELECT 1 — OK (${pingMs} мс)`);

  // Проба ЗАПИСИ — именно она падала на эфемерной ФС Vercel.
  await client.execute(
    "CREATE TABLE IF NOT EXISTS __trader_health (id INTEGER PRIMARY KEY CHECK (id = 1), ts INTEGER NOT NULL)",
  );
  const ts = Date.now();
  await client.execute({
    sql: "INSERT INTO __trader_health (id, ts) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET ts = excluded.ts",
    args: [ts],
  });
  const back = await client.execute("SELECT ts FROM __trader_health WHERE id = 1");
  const readTs = Number(back.rows[0]?.ts);
  console.log(readTs === ts ? "✓ Запись и чтение — OK (БД persistent и доступна на запись)" : "✗ Прочитанное значение не совпало с записанным");

  // Если схема Trader уже создана приложением — покажем, что в ней есть.
  const tables = await client.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  );
  const names = tables.rows.map((r) => String(r.name));
  console.log(`→ Таблиц в БД: ${names.length ? names.join(", ") : "(пока нет — создадутся при первом обращении мини-аппа)"}`);
  if (names.includes("login_link")) {
    const link = await client.execute("SELECT url, expires_at, updated_at, ext_at FROM login_link WHERE id = 1");
    const r = link.rows[0];
    console.log(
      r
        ? `→ login_link: есть ссылка, обновлена ${new Date(Number(r.updated_at)).toISOString()}`
        : "→ login_link: пока пусто (воркер/расширение ещё не присылали ссылку)",
    );
  }

  console.log("\n✅ Turso подключён и готов. Пропиши эти же TRADER_DATABASE_URL и TRADER_DATABASE_AUTH_TOKEN в env проекта на Vercel и передеплой.");
  process.exit(0);
} catch (e) {
  const err = e instanceof Error ? e : new Error(String(e));
  console.error(`\n✗ Не удалось: ${err.name}: ${err.message}`);
  console.error("  Проверь: URL вида libsql://<db>-<org>.turso.io, свежий auth-token, что БД не удалена.");
  process.exit(1);
}
