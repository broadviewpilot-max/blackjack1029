# Visual spec: glass blackjack table (first draft)

Owner: Luna Ferreira (UI Designer). UX (Marcus) owns behavior, copy and accessibility; this file owns look and motion. Where they conflict on behavior or accessibility, UX wins. Inputs: `docs/ux/flows.md`, `docs/ux/microinteractions.md`, `docs/ux/accessibility.md`, `docs/microcopy.md`, `docs/adr/0001` and `0003`, `docs/architecture.md`.

Files: `/home/user/blackjack1029/src/styles/tokens.css`, `glass.css`, `cards.css`; numbers in `design-tokens.md`; card DOM in `card-markup.md`; library decisions in `component-shortlist.md`. **Play money only**: no casino imagery (no neon "Vegas" signage, no dollar signs, no cash stacks), no wording about wagering real funds. Chips are labeled with numbers only; the bankroll unit is "chips" (UX MI-13).

## 1. Design language

### 1.1 What Apple actually says (verified 2026-12-01)

Source: Apple Human Interface Guidelines, "Materials" (`developer.apple.com/design/human-interface-guidelines/materials`, fetched as `.md`; change log shows Liquid Glass guidance added June 9, 2025 and updated September 9, 2025).

- Liquid Glass is "a dynamic material that unifies the design language across Apple platforms, allowing you to present controls and navigation without obscuring underlying content." [confirmed]
- It "forms a distinct functional layer for controls and navigation elements ... that floats above the content layer." [confirmed]
- "Don't use Liquid Glass in the content layer"; use standard materials there. "Use Liquid Glass effects sparingly" on custom controls; limit to the most important functional elements. [confirmed]
- Two variants: **regular** (blurs and adjusts luminosity of the background to keep text legible; use where there is much text) and **clear** (highly translucent, for rich media backgrounds; add a 35% dark dim over bright content). Appearance responds to accessibility settings that reduce transparency or increase contrast. [confirmed]
- Standard materials: thicker = more opaque = better contrast for text; thinner = more translucent. [confirmed]

### 1.2 What we take from it, and what we do not claim

This project is **inspired by** that layering. It is **not** Liquid Glass: browsers give us blur, tint, edge highlight and shadow, not Apple's real-time lensing and refraction. We never name our surfaces "Liquid Glass" in UI or code.

| Apple principle (confirmed above) | Our decision |
|---|---|
| Glass = functional/control layer above content | Glass only on header bar, action bar, sheets, banner. |
| No glass in the content layer | Cards, chips, hands, dealer and bet zones are **not** blurred glass. Zones are `.panel` (flat translucent tint, no blur); cards are opaque faces. |
| Use sparingly | Budget of 4 blurred layers on screen (see tokens doc). |
| Regular variant for text-heavy areas | Every glass surface here is a "regular" (tinted, legible) glass; no clear variant. |
| Thicker material for contrast | Overlays use `.glass-strong` (alpha .80); worst-case checked over white. |
| Respect reduce-transparency / increase-contrast | `data-reduce-effects`, `prefers-reduced-transparency`, `@supports` fallback, `forced-colors`. |

Layer model: **felt (background) -> panels/zones (flat tint) -> cards/chips/numbers (content)**, with **glass bars and sheets floating above** for controls.

### 1.3 Look

- **Felt:** deep green-teal radial gradient, lightest at the center-upper table (`#1A7A62`), falling to near-black at the edges. Static, no animation, no texture image.
- **Light logic:** light comes from above: 1 px specular top edge on glass and buttons, soft shadow below, 6% top sheen. Never hard stripes.
- **Accent:** warm gold, used for exactly three things: the primary action (Deal), the active hand, selected state. Everything else is neutral glass.
- **Cards** are the heroes: ivory face, high-contrast ink, a drop shadow; backs are navy with a quiet lattice. **Chips:** solid bodies (blue 10, red 50, graphite 100, purple 500) with a white rim and radial ticks; the number is printed on the chip.
- **Type:** system UI font (SF on Apple devices), tabular numerals; bankroll 36 px/700, hand totals 22 px/700, buttons 16 px/600, helper text 14 px.
- **Restraint:** no confetti, no loops, no flashing, no sound; wins and losses use the same size, position and timing (UX ethics E5).

## 2. Regions (DOM and focus order from `docs/ux/flows.md`)

header -> status area -> dealer area -> player area (1 to 4 hands) -> bet area -> action area.

| Region | Surface | Blur layer? | Contents |
|---|---|---|---|
| Header | `.glass` bar, 64 px (56 px mobile) | yes (#1) | Brand wordmark; **"Play money only" status chip (always visible)**; bankroll ("Bankroll" label + number + "chips"; `Local deck` status chip when on fallback); Help `?` and Settings gear as `.glass-button--icon`. |
| Status area | none; notices are `.banner.glass-strong` | only while a notice is shown (#2) | 0 to 2 notices, newest below, each with Dismiss. Reserved min-height 0 (collapses) so the table does not jump; notice-in is 250 ms fade + 8 px rise. |
| Dealer area | `.panel` | no | "Dealer" label, one `.hand` (up card + hole card), total pill, `.shoe` at the right edge (deal origin and shuffle indicator). |
| Player area | `.panel` | no | `.hands[data-hands=1..4]`; each `.hand` has label ("Hand 1 of 2"), cards, total pill, bet pill, result badge. |
| Bet area | `.panel` (bet spot is `.panel--dashed` circle) | no | Bet spot with `.chip-stack` and text "Bet 50"; chip tray (4 `.chip` buttons, 52 px mobile / 68 px desktop); Clear (`.glass-button--sm`). |
| Action area | `.glass` bar | yes (#3) | Betting: Clear, **Deal {bet}**. Playing: Hit, Stand, Double (+cost), Split (+cost). Result: **Deal again**. Disabled reasons as `.helper` text under the bar buttons (visible, not tooltip-only). |
| Overlays | `.scrim` + `.sheet.glass-strong` | yes (#4; replaces banner budget) | Welcome, Rules, Settings. |
| Coach mark | `.coach` solid popover | no | 3 steps, arrow to anchor, "1 of 3". |

## 3. Compositions

### 3.1 Desktop 1280 x 800 (also fine at 1024 to 1920; content column max 1120 px centered)

```
+--------------------------------------------------------------------------------+
| [glass header 64px]  Blackjack   (Play money only)        Bankroll 1,000 chips (?) (gear) |
+--------------------------------------------------------------------------------+
|  (status area: collapsed unless a notice is showing)                           |
|                                                                                |
|                       +---- panel: DEALER ----+     [shoe]                      |
|                       |  [K][back]    total 10 |    (deal origin, top right)    |
|                       +-----------------------+                                |
|                                                                                |
|   +------------------------ panel: PLAYER (up to 4 hands) ------------------+   |
|   |  Hand 1 of 2 *      Hand 2 of 2         (3, 4 as columns when split)    |   |
|   |  [8][3]  11  Bet 50  [5][A]  16  Bet 50                                 |   |
|   +-------------------------------------------------------------------------+   |
|                                                                                |
|       (bet spot: dashed circle + chip stack, "Bet 50")   [10][50][100][500]  Clear |
|                                                                                |
|  [glass action bar 80px]  Hit(H)  Stand(S)  Double +50(D)  Split +50(P)  [Deal] |
|                       helper text: reasons for disabled actions                |
+--------------------------------------------------------------------------------+
```

- Card width 96 px (134 px tall); 2 hands 96, 3 hands 84, 4 hands 72; on viewports <= 800 px high: 84 / 84 / 76 / 68 (so the table fits one screen at 1280 x 720). Vertical budget at 800: header 64, dealer ~220, player ~250, bet ~110, action ~80, gaps 16 each [planning target; verify by screenshot].
- Keycap hints (`.glass-button__key`) show only on hover-capable pointers >= 640 px and only when shortcuts are ON (UX MI-15).
- Gap scale: 16 between regions, 12 between hands, 8 between buttons.

### 3.2 Mobile 320 to 430 (design target 360 x 740; checked at 320 for no horizontal scroll)

```
+----------------------------------+
| [glass header]                   |
| (Play money only)   (?)  (gear)  |   <- two rows below 400 px:
| Bankroll 1,000 chips             |      row 1 chip + icons, row 2 bankroll
+----------------------------------+
| status notice (if any)           |
|   [panel DEALER]   [shoe]        |
|   [K][back]  total 10            |
| [panel PLAYER: 2 x 2 hands]      |
|  Hand 1 *      Hand 2            |
|  [8][3] 11     [5][A] 16         |
|  Bet 50        Bet 50            |
|  Hand 3        Hand 4            |
| bet spot + chip stack "Bet 50"   |
|  (10) (50) (100) (500)  [Clear]  |   chips 52 px, 8 px gaps (4 x 52 + 24 = 232 px)
| [glass action bar, docked]       |
|  [ Hit ] [ Stand ]               |   2 x 2 grid, 48 px tall buttons
|  [Double +50] [Split +50]        |
|  (safe-area inset padding)       |
+----------------------------------+
```

- Card width 56 px (1 to 2 hands) or 48 px (3 to 4 hands in a 2 x 2 grid). Smallest rank text 14 px, smallest corner suit 11 px.
- Betting phase: the action bar holds only Clear and a full-width **Deal {bet}** button; play phase: the 2 x 2 grid; result phase: one full-width **Deal again**. The bar height changes between 76 and 128 px; the page reserves `padding-bottom: 140px` so the player area never hides under it (review 2026-12-01: the page does scroll under the bar and header, so both must be `.glass-strong`, see docs/ui/review.md).
- Overlays are bottom sheets (max 88 dvh, scrolling inside); at >= 640 px they center (max 560 px wide).
- Minimum target 48 px, spacing >= 8 px (UX MI-06).
- Header icons are 48 x 48 (`.glass-button--icon`).

### 3.3 Screens (annotated states)

1. **Betting (S1a):** empty dashed bet spot "Place your bet"; chips enabled when affordable, unaffordable chips `aria-disabled` (45% opacity, label still readable) with reason text; Deal disabled (dashed border) until bet > 0, reason shown as helper text; no hand zone content yet (placeholder ghost cards at 40% opacity are optional).
2. **Mid-hand (S1c):** active hand has gold border, notch and "Hand 1 of 2" in gold; totals update with a 150 ms tick (no animation required when reduced); action bar enabled/disabled per rules; costs in labels ("Double (+50)").
3. **Result (S1e):** per-hand `.badge` (icon + text), dimming on lose/bust, glow on win/blackjack (once), bankroll count-up (UX MI-13) with delta text "+75" / "-50" beside it (sign + icon, not color alone), Deal again focused.
4. **Notice (API fallback, MI-17):** a neutral `.banner.glass-strong` (info "i" icon, text, Dismiss) plus a persistent `.status-chip` "Local deck" in the header. **Not red** (UX: no blame, no alarm).

## 4. Overlays

- **Scrim:** `--scrim` (55% near-black; 35% tint in light theme), no blur; fades in over `--dur-fade`.
- **Sheet** (`.sheet.glass-strong`): 22 px radius, padding 20 px, header row with title and a `.glass-button--icon` Close (X), content scrolls, `overscroll-behavior: contain`. Focus trap and Esc are Theo's (UX accessibility doc).
- **Welcome:** title, three short lines of copy (from `docs/microcopy.md`), the play-money statement as text, buttons "Start playing" (primary) and "Show me around".
- **Rules/Help:** H2 headings per section from `flows.md` S4; body 16 px/1.45 `--text`; secondary notes 14 px `--text-muted`; small tables use hairlines (`--surface-zone-border`); "Replay tour" and "Close" at the bottom.
- **Settings:** rows of label (16/600) + helper (14, `--text-muted`) + `.glass-switch` + visible text "On"/"Off"; 56 px row height; Reset bankroll (button, confirm); Replay tour; storage note. Changes apply immediately (no Save).
- **First-run coach marks (3):** `.coach` popover with "1 of 3", title, body, Skip tour (quiet button) and Next/Done (primary). The anchored control gets `.coach-target` (static 2 px gold outline, 4 px offset). No pulsing. Arrow points from the popover to the anchor; the popover must never cover its anchor or the focused control; at 320 px it docks above the action bar (`data-placement="above"`).
- **Banner:** see 3.3 (4).

## 5. Control states (every control)

All hover rules sit under `@media (hover: hover)`; touch uses pressed only. Disabled uses `aria-disabled="true"` or `:disabled` (UX prefers `aria-disabled` so focus is not lost); both are styled. Disabled never relies on opacity alone: dashed border + muted text, and a visible reason line.

| Control | Default | Hover | Pressed | Focus-visible | Disabled |
|---|---|---|---|---|---|
| `.glass-button` (Hit, Stand, Clear, Close, Skip) | white 8% fill, 1 px border white 56%, specular top edge, `--shadow-1` | fill white 16%, lift 1 px, `--shadow-2` | tint 35% fill, scale .97 (80 ms), highlight dims | 3 px `#9AD8FF` outline, 2 px offset | muted text `#93A39E`, dashed border, no shadow, `not-allowed` cursor |
| `.glass-button--primary` (Deal, Deal again, Next) | gold gradient `#F7CB62 -> #E5AA2C`, dark text, white 55% border | lighter gold `#FFD775 -> #F7CB62` | flat `#D49E23`, scale .97 | same 3 px blue ring (7.4:1 on panel) | glass disabled style (dashed) |
| Double / Split with cost | same as `.glass-button`; label includes cost; hold progress `.glass-button__hold` fills left to right (only if the optional confirm exists) | same | same | same | same + reason text |
| `.glass-button--icon` (? and gear) | 48 x 48 square, same as button | same | same | same | n/a |
| `.chip` (tray) | solid body, white rim, ticks, drop shadow | lift 3 px, deeper shadow | scale .94 | blue ring | 45% opacity, flat shadow, label readable, reason text from UX |
| `.chip--static` (bet stack) | non-interactive | none | none | none | n/a |
| `.glass-switch` | 52 x 32 pill, white border, white knob, text "Off" beside | none | knob moves (150 ms spring) | blue ring | n/a |
| `.glass-switch[aria-checked=true]` | gold fill, dark knob, text "On" beside | | | | |
| Hand (`.hand`) | transparent border | none | none | n/a (not focusable; its label is read) | n/a |
| Hand active | gold 2 px border, notch, gold label, zone tint | | | | |
| `.coach-target` | static gold outline | | | | |
| Banner Dismiss | `.glass-button--sm` | | | | |

Touch targets >= 48 px; keycap hints hidden on touch.

## 6. Motion mapping (UX id -> visual treatment -> tokens)

| UX | Treatment | Tokens / class | Reduced |
|---|---|---|---|
| MI-01 deal | cards fly from shoe with -14deg tilt, settle with soft shadow | `[data-anim=deal]`, `--dur-deal` 280 ms, stagger 140 ms | all cards fade together (<= 100 ms) |
| MI-02 hole reveal | Y-axis flip | `[data-anim=flip]`, 400 ms | crossfade |
| MI-03 hit | card slides in and overlaps | `[data-anim=slide]` | fade |
| press | scale .97, highlight dims | `--dur-instant` 80 ms | instant color change only |
| MI-06 chips | land with a tiny bounce | `.chip[data-anim=land]` 200 ms | fade |
| MI-08/09/10 results | badge + icon; win glow fade; lose dims | `.badge--*`, `data-outcome` | no glow; badge + dim remain |
| MI-11 bust | desaturate + dim, stop-sign badge, **no shake** | `data-outcome=bust` | same (it is static) |
| MI-12 blackjack | one 600 ms highlight sweep + gold border | `data-outcome=blackjack` | static gold border |
| MI-13 bankroll | count-up (Theo's hook); tabular numerals prevent jitter | `--font-numeric` | final value |
| MI-14 shuffle | shoe wiggle once 900 ms + status text | `.shoe[data-state=shuffling]` | text only |
| MI-15 switch | knob 150 ms spring | `.glass-switch` | jump |
| MI-16 loading | text "Dealing..." only; no blur overlay; spinner optional and never looping | none | text only |
| MI-17 notice | fade + 8 px rise 250 ms | `.banner` | fade <= 100 ms |
| MI-18 coach | fade 250 ms | `.coach` | fade |

Everything animates `transform`/`opacity` only (bust/lose dim is a static `filter`). Blur radius is never animated.

## 7. Resolved UX alignment

- UX "no loops, no idle pulse, no glow when reduced, no shake": all removed from CSS.
- UX "no red error styling" for fallback: banner is neutral info.
- UX "Reduce effects swaps blur and transparency for solid surfaces (UI to define)": defined in `tokens.css` (`data-reduce-effects`) and `glass.css` (solid `--surface-solid`, no filter).
- UX icons per result (check, cross, equals, stop, star): masked SVG icons on `.badge`.
- UX label costs ("Double (+20)"): CSS handles any label length; buttons grow, min width 48.

## 8. Known gaps / to verify with screenshots after Theo builds

- Hit-target and layout at 320 px with 4 hands and 7+ cards (CSS verified with a static mock only).
- Real device blur cost on mid-range phones (not measured). If scrolling stutters, set `data-reduce-effects` by default on low-end or drop the header blur first.
- `prefers-reduced-transparency` support is limited [assumption].
- The static mock rendering check I ran (headless Chrome, desktop, 360 px mobile, light theme, reduce-effects) covered cards, hands, chips, buttons, badges, banner, coach; it did not cover real overlay positioning, focus rings (no input), animations, or Safari/Firefox.
