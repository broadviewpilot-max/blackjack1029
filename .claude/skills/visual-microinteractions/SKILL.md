---
name: visual-microinteractions
description: Visual execution of micro-interactions for the card table: easing, timing, depth, glow, state styling, and reduced-motion variants, implementing the UX Designer's interaction specs. Use when styling or choreographing deal, flip, bet, win, bust, or button feedback.
---

# Visual micro-interactions

UX decides **why and how it behaves** (the interaction spec). You decide **how it looks and moves**. If a spec is missing, ask for it before designing.

## Motion principles
- **Purposeful:** every motion explains a state change (card arrives, hand totals, result).
- **Fast and skippable:** deal/flip sequences are short; repeat players can speed up; never block a decision.
- **Natural easing:** ease-out for arrivals, ease-in for exits, a slight spring for chips and buttons. Use tokens (`--dur-*`, `--ease-*`).
- **Layered timing:** stagger related elements by small offsets; keep the whole choreography brief.

## Moment-by-moment visual treatments (starting points)
| Moment | Visual treatment | Reduced-motion variant |
|---|---|---|
| Deal | Cards slide from the shoe with slight rotation, settle with a soft shadow | Fade in at final position |
| Hole-card reveal | Quick flip on the Y axis | Crossfade |
| Hit | New card slides in; total updates with a gentle tick | Fade; total changes without animation |
| Button press | Glass depresses (scale ~0.97), highlight dims | Instant state change |
| Bet chips | Chip lands with a tiny bounce; stack count updates | No bounce |
| Win | Soft glow on the hand, count-up of the bankroll | Static highlight + text |
| Bust | Brief desaturation + small shake (≤ 150 ms) | Desaturate only |
| Blackjack | Restrained shimmer across the hand | Static badge |
| Shuffle | Compact "shuffling" indicator on the shoe | Static label |
| Loading | Calm pulse on the shoe | Static label |

(Durations/easing finalized as tokens; the values here are starting points, **not measured targets**.)

## Rules
- Animate `transform`/`opacity` only (see `motion-and-performance`).
- Every effect has a reduced-motion variant and respects the in-app reduce-effects toggle.
- Win and loss are conveyed by text/icon as well as color or glow.
- No celebratory excess on losses, no "near miss" teasing, no confetti loops (see UX ethics).
- Verify with screenshots/recordings; report frame-rate evidence from QA/Frontend.

## Library mapping
Use `component-sourcing`. Prefer custom CSS for common states; use library components where they add real value.
