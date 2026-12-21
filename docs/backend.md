# Бэкенд магазина NFT

Как устроен сервер сайта: вход через кошелёк, заказы, проверка оплаты в блокчейне и выдача NFT ботом.
Код лежит в `src/server/` (логика) и `src/app/api/` (адреса API).

## Чем это отличается от getgems

У getgems закрытый сервер (KPHP + GraphQL с зашифрованными запросами), его код и база данных снаружи не видны.
Главное отличие в схеме оплаты:

| | getgems | этот сайт |
|---|---|---|
| Куда платит покупатель | в смарт-контракт продажи, он сам меняет NFT на TON | на кошелёк бота |
| Кто отдаёт NFT | смарт-контракт, сразу | бот, после проверки оплаты сервером |
| Где риск | в коде контракта | в сервере и в ключе бота |

Поэтому здесь сервер обязан сам проверять каждую оплату в блокчейне, а seed-фраза бота — самое ценное, что есть.

## Как проходит покупка

```
Браузер                         Сервер                               Блокчейн TON
   │ POST /api/auth/payload  ──▶ одноразовый payload
   │ кошелёк подписывает (TonConnect ton_proof)
   │ POST /api/auth/verify   ──▶ проверка подписи → cookie sid
   │ POST /api/orders {listingId} ──▶ бронь NFT на 15 мин,
   │                              цена + адрес + комментарий ORDER-XXXX
   │ перевод TON с комментарием ───────────────────────────────────▶ кошелёк бота
   │ GET /api/orders/:id  ──▶ читает транзакции бота ◀──────────────
   │                          сверяет сумму, время, комментарий → paid
   │                          бот отправляет NFT ────────────────────▶ NFT → покупателю
   │                          get_nft_data: владелец = покупатель → delivered
```

## Структура базы данных (SQLite, `data/app.db`)

| Таблица | Что хранит | Важные поля |
|---|---|---|
| `users` | кошельки, вошедшие через ton_proof | `address` UNIQUE |
| `proof_payloads` | одноразовые задания на подпись | `used`, `expires_at` |
| `sessions` | сессии входа | `token_hash` (сам токен не хранится) |
| `listings` | NFT на продаже | `price_nano`, `status`: available / reserved / sold / hidden |
| `orders` | заказы | `comment` UNIQUE, `paid_tx_hash` UNIQUE, `status` |
| `payments` | каждая входящая транзакция бота | `tx_hash` PRIMARY KEY, `result` |
| `sync_state` | последняя обработанная транзакция | `last_lt` |

Статусы заказа: `pending` → `paid` → `delivering` → `delivered`.
Ветки: `expired` (не оплатили вовремя), `refund_needed` (недоплата, опоздание, NFT пропал — вернуть деньги вручную).

Суммы хранятся в nanoTON (1 TON = 1 000 000 000) строкой и считаются через BigInt, без дробей.

## API

| Метод | Адрес | Кто | Что делает |
|---|---|---|---|
| POST | `/api/auth/payload` | все | выдать задание для подписи кошельком |
| POST | `/api/auth/verify` | все | проверить ton_proof, выдать сессию |
| POST | `/api/auth/logout` | вошедший | выйти |
| GET | `/api/me` | все | кто я |
| GET | `/api/listings?limit=&offset=` | все | NFT на продаже |
| GET | `/api/listings/:id` | все | один NFT |
| GET | `/api/orders` | вошедший | мои заказы |
| POST | `/api/orders` | вошедший | создать заказ `{ "listingId": 1 }` |
| GET | `/api/orders/:id` | владелец заказа | статус, заодно проверяет оплату |
| POST | `/api/admin/listings` | админ | выставить NFT бота на продажу |
| POST | `/api/admin/tick` | админ | проверить оплаты и отправить NFT сейчас (для cron) |

## Примеры cURL

Список товаров:
```bash
curl http://localhost:3000/api/listings
```

Выставить NFT на продажу (NFT должен лежать на кошельке бота):
```bash
curl -X POST http://localhost:3000/api/admin/listings \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"nftAddress":"EQ...","title":"Plush Pepe #1","imageUrl":"https://...","priceTon":"1.5"}'
```

Вход (шаг 1 — задание; шаг 2 делает кошелёк через TonConnect, руками его не повторить):
```bash
curl -X POST http://localhost:3000/api/auth/payload
curl -X POST http://localhost:3000/api/auth/verify -c cookies.txt \
  -H "Content-Type: application/json" -d @proof.json
```

Создать заказ и смотреть статус:
```bash
curl -X POST http://localhost:3000/api/orders -b cookies.txt \
  -H "Content-Type: application/json" -d '{"listingId":1}'
# ответ: { id, priceTon, payTo, comment, payLink, expiresAt, status: "pending" }
curl http://localhost:3000/api/orders/<id> -b cookies.txt
```

Проверка оплат по расписанию (на сервере, каждые 10–30 секунд):
```bash
curl -X POST http://localhost:3000/api/admin/tick -H "Authorization: Bearer $ADMIN_TOKEN"
```

## Какие дыры закрыты

| Атака | Защита |
|---|---|
| Привязать чужой кошелёк | ton_proof: подпись ключом кошелька, домен, время, одноразовый payload |
| Повторить чужую подпись | payload сгорает после входа |
| Украсть сессию скриптом | cookie `HttpOnly`, в базе только хэш |
| Отправить форму с чужого сайта (CSRF) | `SameSite=lax` + проверка `Origin` |
| Подменить цену в браузере | браузер шлёт только `listingId`, цена берётся из базы |
| «Я оплатил» без оплаты | оплату ищет сервер в блокчейне, браузеру не верит |
| Фальшивый USDT / жетон | принимаются только TON, жетоны игнорируются |
| Вернувшийся (bounced) или упавший перевод | не засчитывается |
| Одна оплата на два заказа | `tx_hash` и `paid_tx_hash` уникальны |
| Два покупателя на один NFT | атомарная бронь `UPDATE … WHERE status='available'` |
| Забронировать весь магазин | не больше 3 неоплаченных заказов на человека, бронь 15 минут |
| Недоплата / опоздание / двойная оплата | заказ → `refund_needed`, деньги видны в `payments` |
| Отправить NFT дважды | `paid → delivering` одним условным UPDATE, отправки по очереди |
| Продать NFT, которого нет у бота | владелец проверяется в блокчейне при выставлении и при заказе |
| Смотреть чужие заказы | заказ отдаётся только владельцу |
| Перебор и спам | лимит запросов по IP |
| Админка | токен в заголовке, сравнение без утечки по времени |

## Запуск

1. `cp .env.example .env.local` и заполнить.
2. Создать **отдельный** кошелёк бота в testnet (Tonkeeper → настройки → dev mode → testnet), взять тестовые TON у @testgiver_ton_bot.
3. 24 слова бота — в `BOT_MNEMONIC`, только в `.env.local`. Никогда в git, чат или код.
4. Ключ toncenter — у @tonapibot, в `TONCENTER_API_KEY` (без него 1 запрос в секунду).
5. Перевести тестовый NFT на кошелёк бота и выставить через `/api/admin/listings`.

## Что ещё не сделано

- Кнопка TonConnect на сайте (нужен `@tonconnect/ui-react` и `tonconnect-manifest.json`).
- Страницы товара, заказа и профиля.
- Возвраты денег — сейчас вручную по заказам `refund_needed`.
- Telegram-подарки внутри Telegram (не NFT в блокчейне) передаются через Bot API, это отдельная интеграция.
- Перед mainnet: держать на кошельке бота минимум, выручку выводить на холодный кошелёк.
