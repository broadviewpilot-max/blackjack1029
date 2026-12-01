---
name: component-sourcing
description: Choose components from React Bits and 21st.dev for the glass blackjack UI: evaluate fit, weight, license, and accessibility, and produce an install-budgeted shortlist. Use when picking or replacing a UI component.
---

# Component sourcing

Facts: `docs/ui-ux-libraries-research.md` (as of 2026-12-01). Re-check the sites; catalogs change.

## Sources
- **React Bits** (https://reactbits.dev): free; categories Text Animations, Animations, Components, **Micro**, Backgrounds; JS/TS × CSS/Tailwind; MIT + Commons Clause. Example seen: *Hold Button* (Micro).
- **21st.dev** (https://21st.dev): large marketplace; React + TS + Tailwind, shadcn registry format; **2 copies/installs per day on the free tier**; per-component licenses unverified. Examples seen: *Number Ticker*, *Spotlight Card*, *Shimmer Button*, *Gradient Button*, *Star Button*.
- **Custom** glass CSS covers most surfaces; libraries supply motion and special effects.

## Evaluation (each candidate)
1. **Purpose:** which UX micro-interaction does it deliver? (name the spec)
2. **Fit:** does it match the glass language and tokens, or can it be restyled cheaply?
3. **Weight:** extra dependencies, canvas/WebGL, bundle size.
4. **Accessibility:** keyboard operable, focus visible, reduced-motion respected, no color-only meaning. Reject or patch if not.
5. **License:** confirmed? (React Bits free tier: yes, with Commons Clause limits. 21st.dev: check the component page.) Unknown → do not adopt.
6. **Maintenance risk:** author, last update, popularity as a weak signal only.

## Shortlist format
| Interaction (UX spec) | Component | Library | Flavor | License | Extra deps | A11y notes | Install # |
Count 21st.dev installs; keep within the daily limit across days, or choose React Bits / custom.

## Likely blackjack mappings (candidates to test, **not decisions**)
- Bankroll/win count-up → a number ticker component.
- Hold-to-confirm for Double/Split → a hold button (Micro).
- Subtle table ambience → an aurora/gradient background (optional, performance-gated).
- Button press, hover glow → custom CSS with tokens.

## Never
Adopt a Pro/paid component without user approval; install before the list is planned; keep demo code you don't use.
