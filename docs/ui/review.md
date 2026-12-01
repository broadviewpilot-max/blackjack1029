# UI review of the first-draft build (Luna Ferreira, 2026-12-01)

Method: real rendering of `vite build` + `vite preview` at `/?shoe=local`, Chromium headless shell (revision 1243, launched by `executablePath`), `deviceScaleFactor` 2.
Viewports: 1280x800, 768x1024, 390x844, 360x800, 320x640.
States fed by injecting a persisted round into `localStorage` (`blackjack1029:v1`), the same way Theo's state script does.
Screenshots (outside the repo): `/tmp/claude-0/-home-user-blackjack1029/0566edda-f7cf-574e-9645-ec4ca752c11c/scratchpad/ui-review/` (after the CSS fixes) and `.../ui-review/before/` (before them). Names are `<width>-<NN>-<state>.png`.
States: welcome, betting, dealt, hit (4 cards), split with 3 and 4 hands (one with 7 cards), bust, blackjack, mixed result (win/lose/push), empty bankroll, reduce-effects on, light theme (forced via `data-theme`), rules sheet, settings sheet, coach marks 1 to 3, fallback banner (API blocked), keyboard focus on chips/actions.
Not every state was inspected at every width by eye. Horizontal overflow was measured numerically for all of them: **no horizontal overflow in any state at any width**.

## Verdict

The look is coherent and calm: layered felt, dark glass bars, opaque cards, solid chips, gold only on the primary action and the active hand. Cards, suits, chips, badges and focus rings read well. The problems are in glass over cards, one header collision at 320 px, and a few layout items on Theo's side.

## Fixed in my files

| # | Defect (seen in the real render) | Fix | File |
|---|---|---|---|
| 1 | `.coach` was `position: absolute`; it scrolls with the page while JS positions it from viewport rects | `position: fixed; top: 0; left: 0` | glass.css |
| 2 | `.badge::before` without `--icon` drew a black 14 px square | `::before` is `content: none` by default and only the five `.badge--*` variants draw the icon mask | glass.css |
| 3 | `.glass-switch` 52x32 was below the 44 px target | visual stays 52x32; an invisible `::before` (inset -6px -2px) makes the hit area 56x44. Measured with `elementFromPoint`: hits 4 px above and below the visual | glass.css |
| 4 | `.hand__meta` had no `min-height`, so the row jumped when the total and badges arrived | `min-height: 36px` (equals `.total` height) | cards.css |
| 5 | Active-hand notch (gold diamond) overlapped the "Your hand" / "Hand 2 of 4" label on every width | notch moved to `top: -15px`, now fully above the label | cards.css |
| 6 | Sticky header at `.glass` alpha .58 let blurred cards and banner text ghost through ("Showing 10", "Dismiss" visible behind "960 chips") | `--glass-alpha` .58 to .72 and `--glass-alpha-strong` .80 to .86 | tokens.css |
| 7 | Two-card fans hid the middle of the first card (dealer K, player A) | `--card-overlap` -0.56 to -0.50 (dense fans -0.72 and -0.82 untouched) | tokens.css |
| 8 | Banner with one line of text looked top-heavy (text top, button centered, empty strip below) | `align-items: center` | glass.css |
| 9 | Switch state needed a Theo override on the parent row | `[aria-checked="true"] > .glass-switch` now styled in glass.css | glass.css |

Contrast: `python3 -I docs/ui/contrast-check.py` reports **0 failing pairs** after the changes (constants synced to .72 / .86). Added pairs: header text and muted label on glass-strong over a white card, banner icon, switch on/off knob and border, active-hand gold on zone. It also prints one INFO line: muted text on plain `.glass` (.72) over a white card is **4.09:1**, below 4.5, which is why item A below matters.
`docs/ui/design-tokens.md` (alpha rows) and `docs/ui/visual-spec.md` (action-bar note) were corrected; its contrast tables still quote old numbers (see "Not done").

Verified after rebuild (script in the scratchpad): `.coach` computed position `fixed`; plain `.badge::before` content `none`; `.badge--win::before` renders; `.hand__meta` min-height 36px; switch hit area 56x44.

## What Theo must change (his files)

A. **Header and action bar use `.glass-strong`, not `.glass`** (`src/components/Header.tsx`, `src/components/ActionBar.tsx`; the header's `app-header glass` class and the action bar's `action-bar glass`). Both sit over cards when the page scrolls (seen at 390 and 320 with 4 hands: card tops and "Showing 10" visible through the header; action bar over the bet label). My rule since the spec: `.glass` never over cards. Muted text on plain `.glass` over a white card is 4.09:1, on `.glass-strong` it is 6.80:1. This is the most valuable change. [not visually re-verified after the swap; numbers from contrast-check.py]
B. **Header collision at 320 px** (`.app-header`, `.bankroll`, `.chip-local` in `src/styles/app-extra.css`): "1,000 chips" runs under the "Local deck" chip (`320-*` shots). Options: hide the "chips" unit word below 340 px, or move `.chip-local` into the first row. At 360 px and above it fits.
C. **Fallback banner is scrolled out of sight** (`.status-area` / `.banner`, `StatusArea.tsx`): after Deal the page scrolls to the active hand and the "using local deck" banner slides under the sticky header (`390-16-banner.png`). The notice is also announced by the live region, so this is a visual-only gap. Suggest keeping the status area in the sticky stack, or not scrolling the page to the hand when the hand is already visible.
D. **Betting screen on short desktop (1280x800)**: the page is 964 px tall, so the bet panel sits under the action bar until scrolled. The two empty hand zones keep their full height before the deal. Collapse `.hand--empty` zones at >= 640 px as you already do below 640 px (`.hand--empty .hand__cards { min-height: 0 }`).
E. **Empty bankroll** (`EmptyBankroll.tsx` / `BetArea.tsx`): the "Place your bet" dashed circle and "Bet: 0 chips" stay visible above "You're out of chips". They are dead UI when there is nothing to bet; hide them in that state.
F. **Blackjack total pill**: a natural blackjack shows "Soft 21" next to the Blackjack badge (`PlayerArea.tsx`). The badge already says it; "Soft 21" reads as noise. Show "21" or nothing. Copy question for Marcus, not mine.
G. **Dealer total after the reveal on a bust** is fine; no change. **App sets `data-theme="dark"` always** (`App.tsx` line 25): light theme exists in tokens.css (contrast-checked) but is not reachable. Fine for the first draft; do not advertise light mode.
H. **Redundant overrides to delete in `src/styles/app-extra.css` now that the source is fixed**:
   - `.coach { position: fixed; }` (whole rule; glass.css now sets it).
   - `.hand__meta { min-height: 36px; }` (cards.css now sets it).
   - `.setting-row[aria-checked="true"] .glass-switch { ... }` and `.setting-row[aria-checked="true"] .glass-switch::after { ... }` (glass.css covers `[aria-checked="true"] > .glass-switch`).
   - Any badge-icon workaround, if present elsewhere: none found in app-extra.css or app.css.
   Keep: `.hand .badge { white-space: nowrap }`, `.banner .glass-button { min-height: 44px }`, `.banner__text { flex: 1 }`.
I. **Build**: `npm run build` currently stops at `tsc` with `e2e/helpers.ts(15,7): error TS6133: 'RANKS' is declared but its value is never read.` (QA's file). I built with `npx vite build` for the review. Not my lane; flagging so a push does not trip on it.

## Polish suggestions, ranked by value (do not start these before the first draft ships)

1. Apply A. Biggest legibility gain.
2. Card fan for the dealer's hole card: a 380 ms flip exists; add a 1 px darker inner shadow on the back to separate it from the up card (CSS only, mine, next round).
3. Result moment: the win glow is faint on the real render (opacity-only fade, once). Raise `--_glow` alpha .38 to about .5 for `win` if you want it noticeable; keep one-time, no loop.
4. Settled hands: show the net amount inside the badge ("Win +10") only if Marcus agrees; today the amount is in the line below.
5. Scrim: add a light `backdrop-filter: blur(6px)` to `.scrim` only if the blur budget allows (currently 4 layers max). Not needed.
6. Light theme: wire `data-theme` to `prefers-color-scheme` after QA runs it.

## Checked and fine

- Focus rings (3 px `#9AD8FF`, offset 2 px) are clearly visible on the action bar, chips, deal button and the coach target outline; 3:1 or better in contrast-check.
- Cards: ink, suits (mask shapes) and court frames render crisply at 2x; four suits distinguishable by shape; card backs readable as backs; dimmed lose/bust hands keep 4.5:1.
- Dense fans: 7 cards in one of four hands fit at 320 and 360; corners stay readable on the top card, total and SR text carry the rest.
- Chips: face labels legible; the disabled 500 chip is intentionally dim (disabled, with a reason shown below).
- Reduce-effects: header, action bar and sheets turn into solid surfaces (screenshot `390-11-reduce.png`); no blur, text still crisp.
- Settings sheet: switches show On/Off text as well as position; the "On" state uses a dark knob on gold (11.25:1).
- Blur layers on screen: header, action bar, one banner at most, one sheet. Within the budget of four.

## Not verified

- Safari / WebKit and Firefox: `-webkit-backdrop-filter` prefixes are present but nothing was rendered in either engine. Chromium headless only.
- Real-device blur and animation performance (no throttled mobile run, no frame-rate measurement).
- Real Apple Liquid Glass fidelity: this is "inspired by"; I did not re-check Apple's current guidance in this pass, and no claim here depends on it.
- `prefers-reduced-transparency` and `forced-colors` rendering (rules exist, not rendered).
- Light theme was only forced via `data-theme` in the browser, one state.
- Coach step 2 and 3 placement was not inspected by eye at all widths; step 1 placement at 390 and 1280 looks right.
- Hold-to-confirm, count-up and animations: stills only; motion was not reviewed.

## Not done in this pass

- Only the two lines above were corrected in design-tokens.md and visual-spec.md; the contrast tables in design-tokens.md still quote numbers from the old alpha values. Authoritative numbers: `python3 -I docs/ui/contrast-check.py`.
