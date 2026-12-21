// Хранилище последнего снимка для мониторинга.
//
// Сейчас — в памяти процесса. На Vercel serverless это НЕ durable между
// холодными инстансами: разные вызовы tick могут попасть на разные инстансы,
// и «прошлый снимок» потеряется (получится базовая точка заново — ложных
// уведомлений это не создаёт, но событие может быть пропущено). Когда появится
// подключённый источник и понадобится надёжная история — заменить реализацию
// на БД/KV (сам интерфейс loadSnapshot/saveSnapshot менять не нужно).

import type { AccountSnapshot } from "./monitor";

let last: AccountSnapshot | null = null;

export function loadSnapshot(): AccountSnapshot | null {
  return last;
}

export function saveSnapshot(snapshot: AccountSnapshot): void {
  last = snapshot;
}
