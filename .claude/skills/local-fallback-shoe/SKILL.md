---
name: local-fallback-shoe
description: Design a local multi-deck shuffled shoe that implements the same ShoeProvider interface as the API client, for offline play, tests, and API failure. Use when specifying or reviewing the fallback or the test shoe.
---

# Local fallback shoe

## Purpose
1. Keep the game playable when the Deck API is down or blocked.
2. Provide a deterministic shoe for tests (seeded or fixed order).
3. Preserve a path to drop the API entirely if the Architect decides so.

## Interface
Same `ShoeProvider` as the API client: `draw(count)`, `reshuffle()`, `remaining()`. The engine can't tell them apart.

## Construction
- Build `decks × 52` `Card` objects with the engine's `Card` type: ranks `A,2..10,J,Q,K`, suits `S,H,D,C`, `code` like the API (`0` for ten, for example `0H`) so images map identically.
- Shuffle with **Fisher-Yates** using a uniform random source. For play, prefer `crypto.getRandomValues` with rejection sampling to avoid modulo bias (a seeded PRNG is used **only** in tests).
- `draw` pops from the end; return `exhausted` if fewer cards remain than requested.

## Images
Card images come from the API's static host by code (`https://deckofcardsapi.com/static/img/<code>.png` and `.svg`). When the whole API is unreachable, the image host may be too: for true offline play, **self-host card images** (a licensing and size decision for the Architect; the docs state no image license **[unverified]**). Provide a CSS-drawn card face as a last-resort fallback.

## Switching rules
- Switch at a round boundary when possible.
- Show a quiet notice: "Playing with a local deck" (copy by UX).
- Try the API again at the next reshuffle; never switch mid-hand unless the call failed.

## Tests
Card conservation (`52 × decks`), uniqueness counts per rank/suit, shuffle distribution sanity, deterministic mode reproducibility, exhaustion error.
