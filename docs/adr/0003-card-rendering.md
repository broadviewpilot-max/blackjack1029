# 0003 — Card rendering: drawn in CSS/SVG, no hotlinked images
Status: Proposed
Date: 2026-12-01
Deciders: Dr. Elias Vance / user (Orchestrator recommended the same direction)

## Context
The API returns `image` (PNG) and `images.svg` per card at `deckofcardsapi.com/static/img/`, plus `back.png` (`docs/deck-of-cards-api.md`). The UI is glassmorphic with micro-interactions, and the shoe may be local (ADR 0002), in which case there are no API image URLs at all.

## Options
1. **Hotlink API images.** Pros: no art work. Cons: a fallback local shoe would still need images from the same host, so the game's "works offline from the API" promise breaks; adds an image-host dependency and CSP allowance; fixed art cannot follow the glass theme; the images' license is not stated in the research [unknown]; alt text and sizing are ours to bolt on.
2. **Self-host copies of the API's SVGs in `public/`.** Removes the runtime dependency but copies art whose license is unconfirmed [unknown]. Rejected until the license is known.
3. **Draw cards in CSS/SVG (chosen).** Pros: no network, no CSP or host dependency, themeable with Tailwind tokens, crisp at any size, easy flip and deal animations, accessible by construction. Cons: design and build effort for Luna and Theo.

## Decision
Draw cards. Deciding reason: it is the only option that works identically with either shoe and has no license or availability dependency.

Contract consequences:
- `Card` has **no image fields**: `{ id, code, rank, suit }`. `ApiShoe` discards API image URLs.
- One component, `PlayingCard` (Theo), props `{ card?: Card; faceDown?: boolean; ... }`. Face-down renders the drawn back, not `back.png`.
- Face: corner rank and suit index, large center suit glyph (SVG path, `currentColor`); court cards show the letter plus glyph. Full pip layouts are out of the first draft. Luna owns the card CSS (`src/styles/cards.css`) and suit SVG paths (`src/assets/suits.tsx`).
- Accessibility: each card has `role="img"` and `aria-label` such as "Ace of spades"; face-down is "Face-down card". Red suits must not rely on color alone (the suit glyph carries meaning). Motion respects `prefers-reduced-motion`.
- Performance: cards use `transform` and `opacity` animations only; no `backdrop-filter` on individual cards (glass is for panels and the table).

## Consequences
- Easier: theming, offline play, tests (render by `rank`/`suit`), no CSP work.
- Harder: Luna must deliver legible card art; budget this in her first pass.
- Revisit: if the API images' license is confirmed and the user wants the classic look, add an optional renderer behind `PlayingCard`; contract unchanged except an optional `imageUrl`.
- Reverse: cheap, confined to `PlayingCard` and `Card` type.

## Labels
Image URLs and card back: [confirmed from docs]. License of API images: [unknown]. Accessibility approach: [recommendation].
