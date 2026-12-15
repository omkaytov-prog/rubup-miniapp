# RubUP clone: route map

Source: https://rubup.pro (SPA served from `/rub/` with hash routes; clean paths below).
State captured: logged-out visitor, December 2026.

| Route | Source | How it is built |
| --- | --- | --- |
| `/` | `/` | Hand-built React: hero carousel, promo tiles, LIVE strip, games grid (`src/components/sites/rubup/home`) |
| `/cases` | `/cases` | Snapshot of the page (both "Подарки" and "CS-скины" kinds, all groups expanded and collapsed client-side) |
| `/cases/[slug]` | `/cases/:slug` | Snapshot of the login gate ("Войдите, чтобы открыть кейс") |
| `/fair` | `/fair` | Snapshot; FAQ uses native `<details>`, game tiles switch |
| `/bonuses` | `/bonuses` | Snapshot |
| `/tournaments` | `/tournaments` | Snapshot |
| `/vip` | `/vip` | Snapshot (level/info dialogs are not reproduced) |
| `/friends` | `/friends` | Snapshot |
| `/tasks`, `/profile`, `/wallet`, `/inventory` | same | Snapshot of the login-gated state |
| `/login` | `/login` | Snapshot; consent boxes unlock the buttons; Telegram opens the real bot, Steam shows a note |
| `/game/[id]` | `/game/:id` (11 games) | Snapshot of the game frame; the games themselves are not included |
| `/games` → `/`, `/case-battle` → `/cases`, `/rub` → `/` | redirects | `next.config.ts` |
| `/rub/*.html` | 16 static documents (terms, privacy, contacts, docs, 7 articles, 4 SEO pages, about) | Copied into `public/rub/` with local fonts |

Pages whose source markup differs below 1024px (bonuses, vip, tournaments, friends, profile, inventory, games) ship both versions; `Enhance` swaps in the phone markup.

## "Пополнить баланс" sheet

`src/components/sites/rubup/DepositSheet.tsx` + `styles/deposit.css`. Opened by the hero "Пополнить" button and by every
"Пополнить …" button inside page snapshots (e.g. bonuses). Groups and methods are the source's own
(Рубли: СБП, SberPay, ВТБ, Газпромбанк, Альфа-Банк, Озон Банк, Т-Банк, подарочная карта; Картой; Криптовалюта; Stars; Telegram и CS2).
Only SberPay leads further, to the "Пополнение баланса" screen with an amount field (any sum) and presets.
Its button only shows a note: no QR, no payment, no data leaves the page. The other methods show a note too.

Not reproduced on purpose: sign-in, balance, real deposits, withdrawals, the games, and any request to RubUP servers.
Telegram user photos are replaced by neutral placeholder avatars.
