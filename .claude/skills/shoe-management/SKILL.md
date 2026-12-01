---
name: shoe-management
description: Shoe and reshuffle policy for multi-deck blackjack using the Deck API's remaining count or a local shoe. Use when deciding cut-card penetration, when to reshuffle, and how cards are tracked.
---

# Shoe management

## Facts (from `docs/deck-of-cards-api.md`)
- `deck_count=6` creates a six-deck shuffled shoe; every draw returns `remaining`.
- `/shuffle/` reshuffles by `deck_id`. **[unverified]** whether a plain shuffle restores drawn cards to the stack; `?remaining=true` shuffles only the remaining stack.
- `/return/` can return drawn cards to the deck.
- Piles don't work with multiple decks, so hands live in the client.

## Policy (defaults are assumptions; confirm with the user)
- **Cut-card / penetration:** reshuffle between rounds when `remaining` falls below ~25% of the shoe (about 75% penetration) **[planning target]**. Configurable.
- **Never reshuffle mid-round.** If the shoe is short inside a round, finish the round: draw a new shuffled shoe and continue (rare; document behavior).
- **After reshuffle:** reset any card-count display; show a brief, clear "shuffling" state (UX).
- **Burn card:** optional; off by default.

## Decision: which restores the shoe?
Safest approach that avoids the unverified behavior: **create a brand-new shuffled shoe** (`/new/shuffle/?deck_count=6`) at the reshuffle point rather than calling `/shuffle/` on a partly drawn deck. It costs one request and a new `deck_id` (persist it).

## Tracking
- Keep `dealtSinceShuffle` locally for tests and optional UI.
- Persist `deck_id` and `remaining` so a reload does not abandon the shoe (try/catch around storage).
- Fall back to a local shoe when the API fails (see `local-fallback-shoe`).

## Tests (QA)
Reshuffle triggers at the threshold; no reshuffle mid-round; expired `deck_id` recovery; remaining count monotonic; total cards conserved (`dealt + remaining = decks × 52`).
