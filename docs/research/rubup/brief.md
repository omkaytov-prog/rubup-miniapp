# RubUP clone — page brief

Source: https://rubup.pro/ (hash-router SPA, served data via API; API rate-limits with 401 when probed).

## Scope (user request)
- Home `#/` → local `/rubup` — header, winter-tournament hero + promo cards, LIVE wins, games grid, footer. "with cases" = Кейсы appears in nav + as a game card + LIVE items.
- Deposit `#/wallet?tab=deposit` (behind login, not reachable) → local `/rubup/deposit` — built from RubUP's design system, **deposit intentionally disabled** with a visible "недоступно" notice at the bottom (per user).

## Route map
| Source | Local | Notes |
|---|---|---|
| `#/` | `/rubup` | home |
| `#/wallet?tab=deposit` (Пополнить) | `/rubup/deposit` | disabled visual clone |
| `#/cases`, `#/game/*`, `#/turnir`, `#/bonuses`, `#/login`, `/rub/terms.html`… | → source rubup.pro | out of scope, left pointing at source |

## Design tokens (computed from live site)
- Fonts: **Onest** (body 400–800), **Unbounded** (display 700/800), JetBrains Mono (numbers).
- bg `#191D2E`; page glow `radial(90% 38% at 50% -8%, rgba(98,108,255,.2), transparent)`; star-dot overlay.
- surface `#222840`, surface-2 `#29304D`, surface-hero `#1E2641`, bg-inset `#161A29`, aside/header `#1E2235`.
- text `#F8F9FF`, text-2 `#C9D1E8`, text-3 `#A0ABC7`.
- primary gradient `linear-gradient(100deg,#5B74FE,#6C66FA 50%,#7B5CF0)`; accent `#9EA4FF`; online `#22C55E`; danger `#FF5C7A`; gold `#F9CC52`.
- line `rgba(170,185,255,.1)`, line-chip `rgba(170,185,255,.16)`.
- header-h 64px, content-max 1440px, gutter 24px; r-card 20px, pill 999px.
- Войти / primary btn: primary gradient, pill, shadow `inset 0 1px 0 rgba(255,255,255,.3), 0 8px 22px rgba(96,100,250,.3)`.

## Promo card gradients
- Подарки за пополнение: `radial(48% 143% at 75% 70%, #63DBFF, #3673EB 43%, transparent 95%), linear-gradient(135deg,#152362,#223583 57%,#42339B)`; radius 20.
- Новогодний адвент: `radial(59% 170% at 73% 85%, #FF9B5D, #F53C66 48%, transparent 96%), linear-gradient(145deg,#870A49,#BE164C)`; radius 20.

## Sections
1. **Header** (sticky, 64px, bg #1E2235 + top white highlight, bottom line): logo (logo.webp 261×96) + online pill (`rgba(14,17,32,.58)`, green dot + "5 143 онлайн"); center nav — Игры (active, capsule gradient `linear-gradient(145deg,rgba(128,136,255,.3),rgba(123,92,240,.18))` + ring) & Кейсы (Бесплатно); right Войти pill.
2. **Hero** grid (left big tournament ~2fr, right column 2 promo cards). Tournament card: `wide.svg` winter backdrop, festive garland (festive.svg) top, gold mascot (mascot-pepe.webp = PlushPepe/midaspepe), title "ЗИМНИЙ ТУРНИР" (ЗИМНИЙ white, ТУРНИР gold, Unbounded 800), "3 000 NFT на 3 млн ★", "До 15 января", К турниру button. Snow approximated with flake.svg. Right: Подарки за пополнение (→ deposit) + Новогодний адвент (18/19/20 + bauble.webp).
3. **LIVE wins**: heading "LIVE: последние выигрыши" (red LIVE pill). Horizontal scroll of win cards: avatar initial + name + stars amount + nft thumb (models/*.webp).
4. **Games**: heading "Игры" + genre chips (Все active gradient pill, Краш/Подарки/Карты/PvP inactive `rgba(255,255,255,.06)`). Grid 6 cols desktop / gap 16 / aspect 4/5 / radius 20; cover (object-fit cover) + bottom scrim + badge top-left (green dot + "N играют", 11px/700 pill `rgba(14,17,32,.58)`) + optional PvP badge + title (Unbounded 800, text-shadow) + subtitle "Оригинал RubUP" (12px, white/.55). 12 games: Апгрейд, Шторм, Ракетка, Кейсы(PvP), Коровка, Рейс, Особняк, Мины, Блэкджек, Plinko, Gift Merge, Арена(PvP).
5. **Footer**: info links (Соглашение, Конфиденциальность, Документы, Честная игра) + Поддержка btn → t.me/rubupsupport_bot; logo + 18+ + © 2026 RubUP + tagline "Открывай паки и улучшай подарки Telegram и скины CS2."

## Responsive
Desktop ≥1024 as above. Mobile: header shrinks, bottom tab bar (Игры/Кейсы), hero stacks (tournament then promos), games grid 2–3 cols. Deposit page: centered card.

## Assets (public/sites/rubup/)
logo.webp; mascot-pepe.webp; covers/{upgrade,giftstorm,rocket,mines,blackjack,plinko,merge,arena}.avif, {cases,cow,reys,manor}.webp; hero/{wide,handset,winter,cup,festive,parcels,sled,spark,flake}.svg; models/*.webp (live wins + gift-* for promo/deposit); advent/{12-18,12-19,12-20,bauble}.webp.
