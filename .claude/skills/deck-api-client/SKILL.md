---
name: deck-api-client
description: Deck of Cards API endpoints, response shapes, and a typed, defensive client design. Use when building or reviewing the API client or mapping API cards to the engine's Card type.
---

# Deck of Cards API client

Full reference: `docs/deck-of-cards-api.md`. Source of truth: https://deckofcardsapi.com/. Re-read the docs page if anything here seems off.

## Endpoints used
| Action | Request |
|---|---|
| New shuffled shoe | `GET /api/deck/new/shuffle/?deck_count=6` |
| Draw | `GET /api/deck/<deck_id>/draw/?count=N` (or `/api/deck/new/draw/?count=N` to create and draw) |
| Reshuffle | `GET /api/deck/<deck_id>/shuffle/` (`?remaining=true`) |
| Return cards | `GET /api/deck/<deck_id>/return/` |
| Card back | `/static/img/back.png` |
Base URL: `https://deckofcardsapi.com`. Piles endpoints are **not used** (single-deck only).

## Responses
`{ success, deck_id, remaining, shuffled?, cards?: [{ code, image, images:{svg,png}, value, suit }] }`
- `value` is `"2".."9"` (and a ten, **unverified string**) or `ACE|JACK|QUEEN|KING`; `suit` is `HEARTS|SPADES|DIAMONDS|CLUBS`.
- The code uses `0` for ten (for example `0H`).
- `remaining` may arrive as a number or string in places: normalize with `Number()`.
- `images` may be absent in some responses: fall back to `image`.

## Client design
- One module, typed functions returning `Result<T, ShoeError>`; implement `ShoeProvider` (see `interface-contract-design`).
- **Validate every response at runtime** (a small schema check): `success === true`, `deck_id` string, `cards` array with required fields. Anything else → `bad-response`.
- **Map to the engine's `Card`** at the boundary; no API shapes leak inward.
- Build URLs with `URL`/`URLSearchParams`; never string-concatenate user input.
- Batch: initial deal as one `count=4` call; each hit one call.
- Persist `deck_id` after each success (storage in try/catch).

## Open questions to resolve with real calls (when the network allows)
Over-draw behavior, ten's `value`, expired/invalid `deck_id` response, CORS headers from a browser origin, behavior of plain `/shuffle/` after draws, rate limiting under rapid draws. Record answers in `docs/deck-of-cards-api.md`, labeled with the date tested.

## If the host is blocked
Say so. A 403 from an egress proxy means the sandbox policy, not the API. Mark results **[not run]**.
