# Deck of Cards API — Research Notes (for Blackjack Project)

- **Researched:** 2026-12-01
- **Scope:** Research only. No game code has been written.
- **Sources:** Official docs (https://deckofcardsapi.com/) and source repo (https://github.com/crobertsbmw/deckofcards).
- **Labels used below:**
  - **[Documented]** is stated on the official docs page.
  - **[Unverified]** is inferred or not documented. Test before relying on it.

## Bottom line

The API fits blackjack for a **single-player vs. dealer** game: it gives a server-held shuffled shoe, draws, and card images. The one constraint that shapes the design is that **piles do not work with multiple decks [Documented]**, and blackjack normally uses 6 decks. Track player and dealer hands in your own client or server state, and use the API only as the shoe (shuffle, draw, `remaining`).

## Your endpoint

```
GET https://deckofcardsapi.com/api/deck/new/shuffle/?deck_count=1
```

Creates a new shuffled deck and returns its `deck_id`. [Documented] Response shape:

```json
{ "success": true, "deck_id": "3p40paa87x90", "shuffled": true, "remaining": 52 }
```

- `deck_count` can be sent as a GET or POST parameter. Default is 1.
- The docs say "Blackjack typically uses 6 decks", so `deck_count=6` is the natural setting for this project.
- **Live test not performed.** This research session's network policy blocked `deckofcardsapi.com` (HTTP 403 from the egress proxy), so everything here comes from the docs, not a live call. Run one real call from your own environment before building.

## Endpoint reference [Documented]

| Purpose | URL | Notes |
|---|---|---|
| New shuffled deck(s) | `/api/deck/new/shuffle/?deck_count=N` | Returns `deck_id`, `remaining` |
| New unshuffled deck | `/api/deck/new/` | Order: A-K spades, then diamonds, clubs, hearts. `jokers_enabled=true` adds 2 jokers |
| Partial deck | `/api/deck/new/shuffle/?cards=AS,2S,KS,...` | Comma-separated 2-char codes, case-insensitive |
| Draw | `/api/deck/<deck_id>/draw/?count=2` | Use `new` as the `deck_id` to create and draw in one request |
| Reshuffle | `/api/deck/<deck_id>/shuffle/` | `?remaining=true` shuffles only the main stack and leaves piles and drawn cards alone |
| Add to pile | `/api/deck/<deck_id>/pile/<name>/add/?cards=AS,2S` | Piles are created on the fly. **Single deck only** |
| Shuffle pile | `/api/deck/<deck_id>/pile/<name>/shuffle/` | **Single deck only** |
| List pile | `/api/deck/<deck_id>/pile/<name>/list/` | **Single deck only** |
| Draw from pile | `/api/deck/<deck_id>/pile/<name>/draw/?cards=AS` (also `?count=2`, `/bottom/`, `/random/`) | Default draws from the top |
| Return cards | `/api/deck/<deck_id>/return/` or `/pile/<name>/return/`, optional `?cards=AS,2S` | Puts drawn or piled cards back into the main deck |
| Card back image | `/static/img/back.png` | Useful for the dealer's hole card |

Both GET and POST are accepted for parameters on the endpoints the docs call out.

## Card object [Documented]

```json
{
  "code": "6H",
  "image": "https://deckofcardsapi.com/static/img/6H.png",
  "images": {
    "svg": "https://deckofcardsapi.com/static/img/6H.svg",
    "png": "https://deckofcardsapi.com/static/img/6H.png"
  },
  "value": "6",
  "suit": "HEARTS"
}
```

- **Card codes:** value character plus suit character. Values are `A 2 3 4 5 6 7 8 9 0 J Q K`, where **`0` means ten**. Suits are `S D C H`.
- **`value` strings:** face cards and aces come back as words: `ACE`, `KING`, `QUEEN`, `JACK` (visible in the pile examples). Numeric cards come back as digits.
- **[Unverified]** The docs page shows no example of a ten. Expect `"value": "10"` with code `0X`, but confirm with a real draw.
- **SVG and PNG** images are both available through the `images` object.
- A pile-list example omits the `images` object and only shows `image`. Don't assume `images` is present everywhere. Fall back to `image`.

## Blackjack mapping

Blackjack hand values must be computed client-side. The API does not score hands.

| API `value` | Blackjack value |
|---|---|
| `2`–`9` | Face value |
| `10` / `0` code, `JACK`, `QUEEN`, `KING` | 10 |
| `ACE` | 1 or 11 (soft/hard logic is client-side) |

## Design implications for blackjack

1. **Use multiple decks, hold hands yourself.** Piles are single-deck only, so with `deck_count=6` you cannot use `/pile/` endpoints for player and dealer hands. Store each hand as an array of card objects in app state. Use the API only for `draw`.
2. **Single-deck variant is the exception.** With `deck_count=1`, piles work, and `player`/`dealer` piles are possible, but it adds API calls without clear benefit.
3. **Shoe penetration and reshuffle.** `remaining` is returned on every draw, which is enough to trigger a reshuffle at a chosen cut-card point (for example, when `remaining` falls under about 25% of the shoe). `shuffle/` reshuffles the whole deck by `deck_id`, so no new deck is needed. **[Unverified]** whether a plain `shuffle/` after draws restores drawn cards to the stack or only reshuffles what is left. The `?remaining=true` option implies the default reshuffles everything. Test it.
4. **Initial deal in one call.** `draw/?count=4` returns four cards, or `/api/deck/new/draw/?count=4` creates the deck and deals together. A normal round only needs one call for the deal, plus one per hit.
5. **Hole card.** The API returns full card data on draw. Hide the dealer's hole card in the UI (use `back.png`) rather than expecting the server to conceal it.
6. **Session identity.** `deck_id` is the only identifier. The docs say it is used "so we know who is playing with what deck". Anyone holding the `deck_id` can draw from the same deck, so there is no per-user auth. That is fine for a casual game. It means a deck cannot be treated as tamper-proof if the project ever needs integrity.
7. **Persist `deck_id`** (for example, in `localStorage`) so a page reload doesn't abandon the shoe.

## Operational facts and risks

- **Deck expiry [Documented]:** "After two weeks, if no actions have been made on the deck then we throw it away." Handle an invalid or expired `deck_id` by creating a new deck.
- **Authentication:** none required [Documented: none described anywhere on the docs].
- **Rate limits:** **none documented.** Nothing found on the docs page, the repo README, or search. Treat as unknown and add basic retry/backoff.
- **Scale and ownership:** a single-developer free service. In a 2017 Hacker News comment attributed to the site's author, the service was said to create about 16,000 decks per day; that figure is dated and from one secondary source. No SLA is published.
- **Dependency risk:** a hosted free API can disappear or throttle. Mitigation is easy: the code is open source (see below), and the card images are static files you can host yourself.
- **Error behavior [Unverified]:** the docs show only success responses. Responses carry a `success` boolean, so check it on every call. Test what happens when drawing more cards than `remaining`.
- **Response inconsistencies [Documented examples]:** `remaining` appears as a number in most examples but as a string (`"42"`) in the pile-list example, and one example JSON in the docs is missing a comma. Parse defensively, for example with `Number(remaining)`.
- **Credit and attribution:** the author asks only to hear what people build; no attribution requirement is stated on the docs page.

## Self-hosting option

The API is open source: https://github.com/crobertsbmw/deckofcards

- License: **MIT** (README states "it's all under the MIT license").
- Stack: Django (Python). Run locally with `pip install -r requirements.txt`, `python manage.py migrate`, `python manage.py runserver 127.0.0.1:8000`. A `Dockerfile` is included (`docker build -t deckofcards .`, `docker run -p 8000:8000 -d deckofcards:latest`).
- Repo activity: last commit July 8, 2025 ("Adding list all piles"); about 186 commits, 1.4k stars. The repo's last commit suggests a "list all piles" feature that the public docs page does not describe. **[Unverified]** its URL and shape; check the repo's `deck` directory if needed.

## Alternatives to consider

Not researched in depth, listed only as a decision point:

- **Local shoe in code.** For blackjack, a Fisher-Yates shuffle of 6x52 cards is a few lines, needs no network, supports multi-deck natively, and removes the dependency risk. The API's main value is the ready-made card images and the "real API" learning exercise.
- **Hybrid.** Use local game logic with card images served from this API's `/static/img/` (or self-hosted copies).

**Recommendation:** If the goal is to learn or demo working with a REST API, use this API with `deck_count=6` and client-side hands. If the goal is a reliable game, use a local shoe and take only the images from this API, self-hosted.

## Open questions to test once a live call is possible

1. What does `draw` return when `count` exceeds `remaining` (error shape, partial draw)?
2. Does `shuffle/` without `?remaining=true` restore previously drawn cards to the stack?
3. Exact `value` string and code for a ten.
4. Behavior and response for an expired or invalid `deck_id`.
5. Does the API enforce rate limiting under rapid sequential draws?
6. Do the `/pile/` endpoints return an error or silently misbehave on a multi-deck `deck_id`?
