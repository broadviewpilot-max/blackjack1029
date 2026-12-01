# 0002 — Shoe strategy: Deck of Cards API primary, local shuffle fallback
Status: Proposed (user decides; no cost, but it creates a third-party runtime dependency)
Date: 2026-12-01
Deciders: Dr. Elias Vance / user

## Context
Source: `docs/deck-of-cards-api.md`. Piles are single-deck only, so a 6-deck shoe means hands live client-side and the API is only a shuffled source. No rate limit, SLA, CORS policy, or error shape is documented. The sandbox blocks `deckofcardsapi.com` (HTTP 403), so **nothing about live behavior is verified**. Network failure must never block play.

## Options
1. **Local shoe only** (Fisher-Yates over 6x52). Most reliable, offline, trivially testable. Loses the REST-integration showcase the research names as the API's main value.
2. **API only.** Fails whenever the API is slow, down, or CORS-blocked. Rejected.
3. **API primary, local fallback behind one interface (chosen).** Costs extra code and tests; keeps both the showcase and reliability.

Deployment shape:
- **Browser-direct** (chosen). No server code, nothing to host beyond static files.
- **Netlify Function proxy.** Would hide CORS problems, but adds a cold-start hop and a quota that I have not verified, for a problem not shown to exist. Rejected for now.

## Decision
One interface, `ShoeProvider` (defined in `docs/architecture.md`), three implementations in `src/shoe/` (Sofia):
- `ApiShoe`: calls the API from the browser.
- `LocalShoe`: Fisher-Yates over 312 cards using `crypto.getRandomValues` (injectable RNG for tests).
- `FallbackShoe`: wraps both and applies the rules below. The UI only sees `ShoeProvider` and `status()`.

### API usage (only these calls)
| Need | Call |
|---|---|
| New shoe, and every reshuffle | `GET /api/deck/new/shuffle/?deck_count=6` (fresh `deck_id`) |
| Cards | `GET /api/deck/<deck_id>/draw/?count=N` |

- **Reshuffle = create a new shuffled shoe and drop the old `deck_id`.** Do not call plain `/shuffle/` or `/return/`; whether they restore drawn cards is unverified. [confirmed from docs: unverified behavior, so avoided]
- **Batch draw.** To limit latency and call count, `ApiShoe` draws `max(count, batchSize)` and serves from an in-memory buffer. `batchSize = 10` [planning target]. The buffer is in dealing order, so fairness is unchanged. `remaining()` = API `remaining` + buffer length. The buffer is part of the persisted snapshot.
- **Never use `/pile/`.**
- **Defensive parsing.** Require `success === true`; `Number(remaining)`; map `0` to ten; accept `images` missing; verify returned card count equals requested; unknown code or suit gives `bad-response`. Images are ignored (ADR 0003).
- Base URL comes from `VITE_DECK_API_BASE`, default `https://deckofcardsapi.com/api/deck`.
- Reshuffle policy is not the shoe's job (see `docs/architecture.md`): the app reshuffles between rounds when remaining is 25% or less of 312.

### CORS
Unverified [not run: egress blocked]. The cheapest test is the first request at app start; if the browser blocks it, the failure arrives as `network` and the fallback rules below move to the local shoe automatically, so a CORS block degrades the game rather than breaking it. **Contingency, no function code needed:** a Netlify proxy rewrite in `netlify.toml` (`[[redirects]]`, `status = 200`, from `/deck-api/*` to `https://deckofcardsapi.com/api/deck/:splat`) with `VITE_DECK_API_BASE=/deck-api`. Netlify rewrite proxying and its limits are [assumption]; verify in Netlify docs before relying on it. First live check belongs to the Netlify preview or the user's own machine.

### Failure and fallback rules
1. Per-request timeout 4000 ms [planning target]. Use `AbortController`.
2. Retry once after 300 ms [planning target] on `network`, `timeout`, HTTP 5xx, and 429 (`rate-limited`). No retry on `bad-response`.
3. On `expired-deck` (`success:false`, 404, or unknown deck): create one new API shoe and retry the original draw once; if that fails, rule 4.
4. After retries are spent, `FallbackShoe` switches to `LocalShoe` **immediately and for the rest of the round**, and sets `status().degraded = true` with `lastError`. Cards already drawn stay in play. Duplicates versus the abandoned API shoe are accepted for the remainder of that round (the engine never validates card uniqueness).
5. Recovery: the next `reshuffle()` (between rounds only) tries the API once. Success returns to `kind: 'api'`; failure stays local with no retry loop.
6. Mid-round `exhausted` (should not happen given the 25% cut): `reshuffle()` a new shoe and continue.
7. Startup with unreachable API: start local, no blocking spinner beyond the 4 s timeout plus one retry (about 8.3 s worst case); UI shows a "Local shoe" indicator, never an error dialog.
8. The engine never sees `ShoeError`; the hook maps it to UI state.

## Consequences
- Easier: tests need no network (inject `fetch`); both shoes satisfy one contract test suite; the game is always playable.
- Harder: two implementations plus the wrapper; snapshot/restore code for both.
- Risks: every API behavior above is unverified (over-draw shape, ten's `value`, expired deck, rate limit, CORS). Mitigation: fixtures in `src/shoe/fixtures/` labeled "synthetic, from docs"; a manual live check once a network allows (open question in the risk register).
- Revisit: after the first live call. If CORS fails, use the proxy rewrite. If the API proves flaky, flip the default to local with one config line.
- Reverse: delete `ApiShoe`; `FallbackShoe` degenerates to `LocalShoe`.

## Labels
API shapes: [confirmed from docs, no live call]. 4 s timeout, one retry, batch of 10: [planning target]. CORS, Netlify rewrite behavior: [assumption].
