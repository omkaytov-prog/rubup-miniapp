# getgems.io — page brief (homepage)

Source: https://getgems.io/ (inspected 2026-11-27, desktop 1528×682 viewport, DPR 1.25, dark theme, signed-in state).
Local route: `/` → `src/app/page.tsx`; components in `src/components/sites/getgems/`; assets in `public/sites/getgems/`.

## Access notes
- getgems.io is unreachable from this machine without the user's browser VPN, so inspection ran through the user's Edge.
- Images on `i.getgems.io` and the CloudFront CDN download directly → `scripts/download-getgems-assets.mjs`
  (reads `home-data.json`, writes `public/sites/getgems/img/*` and `asset-map.json`).
- Files only on `getgems.io/_next/static/media/*` (ad banners, FAQ covers, GRAM/gems coins, empty-state Gemmy)
  were captured as screenshots at 1.25× (`public/sites/getgems/{ads,faq,icons}`), so they are not byte-identical
  and carry the card background colour instead of transparency.

## Tokens
bg `#131314` · text `#e5e5ea` · secondary `#8c8c93` · tertiary `#7d7d85` · fill `rgba(229,229,234,.06)` ·
card `#1e1e1f` · selected segment `#343438` · outline `.8px rgba(229,229,234,.2)` · blue `#3069ff` · green `#4bb34b` ·
red `#ff4e4e` · auction purple `#937ff5`. Font: Inter 100–900. Gutter 40px. Header fixed 80px.

## Sections (top of section → title text top, page Y)
| Section | Title Y (source) | Notes |
|---|---|---|
| Banners slider | — | 300×300 r20 cards, gap 20, title 18/26 800 uppercase, desc 15/20 |
| Lucky Buys | 502 | JS marquee ≈100 px/s leftwards, pauses on hover; 228px cards, hover "Посмотреть NFT" |
| Топ коллекций | 1041 | 3 cols × 5 rows, 56px r10 images, period tabs |
| Избранное (Реклама) | 1572 | 3 cards 464×201 r16 `#1e1e1f` |
| Топ подарков Телеграм | 1914 | same component |
| Топ стикеров | 2496 | + creator line |
| Топ аукционов | 3027 | tabs Все/Юзернеймы/Номера; timer: ≥2h "N часов", else HH:MM with blinking colon, <1h red + fire |
| Каталог | 3532 | 4-col grid, cover 343×193 r16, avatar 40 r12 |
| О TON & NFT | 4172 | 340px cards, cover 340×192, text clamped to 4 lines with "Ещё…" |
| Footer (Маркетплейс) | 4690 | doc height 5182 |

## Header popovers (observed)
Search (empty state → results with Коллекции/NFT tabs), Уведомления (empty), Корзина (empty, opens on hover on source),
profile menu (wallet, Telegram, short-address promo, balance GRAM/gems, Создать, FAQ, Язык, Тема, Выйти, Сообщество).
