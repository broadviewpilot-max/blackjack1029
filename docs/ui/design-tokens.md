# Design tokens

Owner: Luna Ferreira (UI). Source of truth: `/home/user/blackjack1029/src/styles/tokens.css`. Contrast numbers are computed (not estimated) by `/home/user/blackjack1029/docs/ui/contrast-check.py`; run `python3 -I docs/ui/contrast-check.py` (exit code 1 if any pair fails). Result at time of writing: **0 failing pairs**.

## 1. How contrast was computed

WCAG 2.x relative luminance and ratio; every translucent layer is composited (sRGB, simple alpha) over the **worst-case backdrop** for that surface, then the ratio is taken:

| Surface | Used where | Worst-case backdrop | Why |
|---|---|---|---|
| `.glass-strong` (alpha .86; was `.glass` .58, changed in the 2026-12-01 review) | header bar, action bar | white (a card behind) or `#1A7A62` | Layout rule: plain `.glass` (.72) never sits over cards or chips; the sticky header and action bar do, so they use `.glass-strong`. |
| `.glass-strong` (alpha .80) | sheets/modals, banners | pure white behind | Anything (a white card face) may be behind an overlay. |
| `.panel` zone (tint .45, no blur) | dealer/player/bet zones | `#1A7A62` | Zones sit on the felt. |
| `.total`, `.hand__bet`, `.status-chip` (tint .78) | pills | `#1A7A62` and white | Pills can overlap card edges. |
| Reduce effects / reduced transparency (alpha .96) | all glass | white | Solid fallback. |
| Light theme `.glass` (.86) / `.glass-strong` (.94) | all light glass | **black** behind | Dark card back or chip could be behind. |

Limits [assumption]: the script does not model `saturate(150%)` on the blurred backdrop or the 6% top sheen gradient except where listed (sheen is included for muted/primary text). Because the tint contributes 58 to 80 percent of the final color, the saturate shift is small, but verify with a screenshot sample once the app runs (QA).

## 2. Color tokens (dark theme, default)

| Token | Value | Role |
|---|---|---|
| `--bg-table-center/mid/edge` | `#1A7A62` / `#0C4237` / `#04120F` | Felt gradient (radial, center at 50% 38%) |
| `--glass-tint-rgb` | `10 24 28` | Tint for all glass and pills |
| `--glass-alpha` / `--glass-alpha-strong` | 0.72 / 0.86 | Surface opacity |
| `--glass-border` / `--glass-border-control` | white .22 / white .56 | Decorative edge / interactive boundary (>= 3:1) |
| `--glass-highlight` | white .28 | Specular top edge (inset 1px) |
| `--glass-sheen` | white .06 | Top gradient on glass |
| `--glass-fill-rest/hover/pressed` | white .08 / white .16 / tint .35 | Button fills on glass |
| `--surface-glass`, `--surface-glass-strong`, `--surface-solid`, `--surface-zone`, `--scrim` | derived | See file |
| `--text` / `--text-muted` / `--text-disabled` | `#F4F8F6` / `#B7C6C1` / `#93A39E` | Text levels |
| `--text-on-accent` / `--text-on-badge` | `#1A1405` / `#0A181C` | Text on gold / on state badges |
| `--accent` (+ top/bottom/hover/pressed) | `#F5C451` (`#F7CB62` / `#E5AA2C` / `#FFD775` / `#D49E23`) | Primary action, selection |
| `--win` / `--loss` / `--push` | `#6EE7B0` / `#FF9B8E` / `#C9D3FF` | State color (always with icon + text) |
| `--focus-ring` | `#9AD8FF` | 3 px outline, 2 px offset |
| `--card-face`, `--card-edge` | `#FCFBF7`, `#F4F4F0` | Card face and back border |
| `--suit-red`, `--suit-black` | `#B3122B`, `#12161C` | Suit ink |
| `--suit-club`/`--suit-diamond` (four-color mode) | `#17673B` / `#1F4FBF` | Optional |
| `--chip-10/50/100/500` | `#2457C5` / `#C42B3F` / `#2A313B` / `#6A35B0` | Chip bodies |

Win/loss/push are distinguished by **icon shape and text** (check / cross / equals / stop / star), never color alone (UX MI-08..12). Color-vision-deficiency simulation was [not run]; because meaning never depends on hue, this is a low risk, but QA should spot-check.

### Contrast results, dark theme (ratio : required)

| Pair | `.glass` over table-light | `.glass-strong` over white |
|---|---|---|
| `--text` on glass | 10.64 : 4.5 | 9.06 : 4.5 |
| `--text-muted` on glass | 6.44 : 4.5 | 5.48 : 4.5 |
| accent gold text on glass | 7.00 : 4.5 | 5.96 : 4.5 |
| win / loss / push text on glass | 7.44 / 5.61 / 7.73 : 4.5 | 6.34 / 4.77 / 6.58 : 4.5 |
| focus ring vs glass | 7.40 : 3 | 6.30 : 3 |
| button border (white .56) vs glass | 4.73 : 3 | 4.31 : 3 |
| button text on rest / hover / pressed fill | 8.42 / 6.62 / 12.82 : 4.5 | 7.16 / 5.69 / 11.63 : 4.5 |
| disabled text (informational; exempt from AA) | 3.86 | 3.28 |
| `--text-muted` with 6% sheen on top | 5.41 | 4.60 (tightest text pair: do not lower `--glass-alpha-strong` or `--text-muted` further) |

| Pair | Ratio : required |
|---|---|
| `--text` / `--text-muted` / gold / win / loss / push on `.panel` zone | 8.94 / 5.41 / 5.88 / 6.25 / 4.71 / 6.49 : 4.5 |
| `--text` on `.total` pill over felt / over white | 13.64 / 8.42 : 4.5 |
| Dark text on gold button (top / bottom / hover / pressed) | 11.93 / 8.83 / 13.29 / 7.60 : 4.5 |
| Gold button vs panel (UI) | 5.49 : 3 (gold vs bare felt is 2.53, so **primary only inside a glass bar or overlay**) |
| Dark text on win / loss / push / blackjack badge fills | 11.82 / 8.90 / 12.28 / 11.12 : 4.5 |
| Red / black suit ink on card face | 6.68 / 17.53 : 4.5 |
| Four-color club / diamond on face | 6.67 / 6.92 : 4.5 |
| Card face vs felt center / edge (UI) | 5.07 / 18.46 : 3 |
| Card-back edge vs felt center / edge (UI) | 4.76 / 17.34 : 3 |
| Chip white label on body 10 / 50 / 100 / 500 | 6.47 / 5.58 / 13.12 / 7.64 : 4.5 |
| Chip rim vs felt center (UI): 10 / 50 / 100 / 500 | 4.18 / 4.15 / 3.97 / 4.12 : 3 (the rim, not the body, carries the edge) |
| Dimmed cards (lose .82, bust .88): red ink on face | 5.72 / 6.06 (9.29 after desaturate) : 4.5 |
| `--surface-solid` (fallback) over white: text / muted | 14.39 / 8.70 : 4.5 |
| Reduce-effects glass (.96) over white: muted | 9.29 : 4.5 |
| Banner info ring, coach border, coach accent outline (UI) | 6.30 / 5.80 / 3.22 : 3 |

## 3. Light theme (`<html data-theme="light">`)

Cheap variant: only token overrides, no new components. Tint `246 250 248`, alpha .86 / .94, text `#0E1F1B`, muted `#3F524D`, accent text `#6B4100`, win `#07552F`, loss `#8E1D12`, push `#2B3A86`, focus `#084A8C`, felt `#D2EBE1` / `#A9D3C3` / `#7FB8A5`, badges use white text on the dark state fills. Worst case = black behind.

| Pair (worst case = black behind unless noted) | Ratio : required |
|---|---|
| text / muted / accent on `.glass` over black | 11.76 / 5.73 / 6.08 : 4.5 |
| focus ring / border (text .62) vs `.glass` over black | 6.11 / 4.18 : 3 |
| text / muted / accent on `.glass-strong` over black | 14.20 / 6.92 / 7.34 : 4.5 |
| win / loss / push text on glass | 6.16 / 6.20 / 7.05 : 4.5 |
| white text on win / loss / push / blackjack badge | 8.94 / 8.99 / 10.23 / 8.82 : 4.5 |
| text / muted / accent on `.panel` zone over darkest felt | 12.13 / 5.91 / 6.27 : 4.5 |
| reduce-effects glass over black: text / muted | 14.85 / 7.24 : 4.5 |
| focus ring vs darkest felt (UI) | 3.93 : 3 |

## 4. Glass tokens and the blur budget

| Token | Value |
|---|---|
| `--glass-blur-sm/md/lg` | 10 / 16 / 24 px (blur radius is **never animated**) |
| `--glass-saturate` | 150% |
| `--glass-filter-md/lg` | `blur(...) saturate(...)`; set to `none` by reduce-effects and reduced transparency |

Budget [recommendation]: at most **4 blurred layers on screen**: header bar, action bar, one overlay sheet or banner at a time (sheet and banner are rarely together). Zones, pills, chips, cards, coach marks are non-blurred. Cards never use `backdrop-filter`.

## 5. Radius, elevation, spacing, type

| Group | Tokens |
|---|---|
| Radius | `--radius-sm` 8, `--radius-md` 14, `--radius-lg` 22, `--radius-pill` 999 |
| Elevation | `--shadow-1` (small control), `--shadow-2` (glass bar), `--shadow-3` (overlay), `--shadow-card` |
| Spacing (4 px base) | `--space-1..12` = 4, 8, 12, 16, 20, 24, 32, 40, 48; `--tap-min` 48 px |
| Type | `--font-ui` system stack (`-apple-system`, `SF Pro Text` on Apple devices, `Segoe UI`, Roboto, ...), no webfont download; sizes `--text-xs..3xl` = 12, 14, 16, 18, 22, 28, 36 px; weights 400/500/600/700; `font-variant-numeric: tabular-nums` on all numbers (bankroll, totals, bets, chips) |
| Z layers | hands 1, bar 10, overlay 50, banner 60, coach 70 |

## 6. Motion tokens (aligned with `docs/ux/microinteractions.md`, all planning targets)

| Token | Normal | Fast (`data-fast="true"`) | Reduced |
|---|---|---|---|
| `--dur-instant` (press) | 80 ms | 80 ms | 1 ms |
| `--dur-fast` / `--dur-base` / `--dur-slow` | 120 / 220 / 380 | 60 / 110 / 190 | 1 ms |
| `--dur-deal` (card flight) | 280 | 140 | 1 ms (fade via `--dur-fade`) |
| `--deal-stagger` | 140 | 70 | 0 |
| `--dur-flip` | 400 | 200 | 1 ms (crossfade) |
| `--dur-chip`, `--dur-result`, `--dur-notice` | 200, 200, 250 | 100, 100, 125 | 1 ms |
| `--dur-blackjack`, `--dur-shuffle` (once) | 600, 900 | 300, 450 | 1 ms |
| `--dur-fade` | 150 | 150 | 100 |
| `--move-distance` (multiplies every translate/rotate distance) | 1 | 1 | 0 |
| `--press-scale` | 0.97 | 0.97 | 1 |

Easing: `--ease-standard` (.2,0,0,1), `--ease-out` (.16,1,.3,1), `--ease-in`, `--ease-in-out` (.4,0,.2,1), `--ease-spring` (.34,1.56,.64,1; chips and buttons only). Reduced mode wins over Fast (selector specificity and order). Hold-to-confirm duration (600 ms) is JS-driven and not a token. No looping animations exist anywhere (UX rule).

## 7. Switches (what Theo sets on `<html>`)

| Attribute | Effect |
|---|---|
| `data-theme="dark" \| "light"` | Palette. Dark is default; no attribute = dark. |
| `data-reduce-effects="true"` | Solid surfaces, no blur, no glow or shimmer, moves become <= 100 ms fades. Set also when `prefers-reduced-motion: reduce` on first visit (UX flow rule). |
| `data-fast="true"` | Halves durations (ignored when reduced). |
| `data-cards="four-color"` | Optional deck palette. |

Without any attribute the CSS still honors `@media (prefers-reduced-motion: reduce)` and `@media (prefers-reduced-transparency: reduce)` (the latter has limited browser support [assumption: verify on caniuse]) and `@supports not (backdrop-filter)`.

## 8. Library defaults overridden

None adopted (see `component-shortlist.md`). The `--background`, `--foreground`, `--primary`, `--card`, `--border`, `--ring`, `--radius` aliases exist in `tokens.css` only so a shadcn-style component could inherit the theme later. Value format (full colors vs. HSL triplets) depends on the shadcn version [unverified]; check before use.

## 9. Tailwind v4 hookup (suggestion for Theo; syntax is [assumption], verify against current Tailwind docs)

ADR 0001 chose Tailwind v4. In `src/styles/index.css`: import `tokens.css`, `glass.css`, `cards.css` after `@import "tailwindcss"`, and expose tokens to utilities with `@theme inline { --color-text: var(--text); --color-accent: var(--accent); --radius-lg: var(--radius-lg); ... }` so classes like `text-text`, `bg-accent`, `rounded-lg` follow the tokens. Use Tailwind for layout and spacing; use `.glass`, `.glass-strong`, `.glass-button`, `.chip`, `.panel`, `.badge`, `.total`, `.card`, `.hand` for the surfaces.
