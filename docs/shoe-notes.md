# Shoe notes (src/shoe) — verified vs unverified

Owner: Sofia Brandt. Date: 2026-12-01. Contract: `docs/architecture.md` v1, ADR 0002, ADR 0003.

## Labels
- **[confirmed: tests]** proven by the mocked-fetch test suite in `src/shoe/*.test.ts` (84 tests). This proves our code's behavior, not the API's.
- **[confirmed: docs]** stated in `docs/deck-of-cards-api.md`.
- **[unverified]** not observed against the live API.
- **[not run]** a live check that could not be executed.

## The one real call (2026-12-01)
`curl https://deckofcardsapi.com/api/deck/new/shuffle/?deck_count=1` from the build sandbox: no HTTP response from the API; the egress proxy refused the CONNECT (`connect_rejected`, HTTP 403; curl exit 56, status printed as 000). This is the sandbox policy, not the API. Result: **every live behavior below is [not run]**. All API-side behavior in tests comes from synthetic fixtures (`src/shoe/fixtures/index.ts`, `src/shoe/testing/mockFetch.ts`) derived from the docs.

## The six open API questions
| # | Question | Status | What the code does meanwhile |
|---|---|---|---|
| 1 | `draw` with `count` > `remaining`: error shape, partial draw? | **[unverified] [not run]** | The shoe never asks for more than it believes remains (local check returns `exhausted` with no request). If the API still answers `success:false` it maps to `expired-deck`, then FallbackShoe makes a new shoe (rule 3). A partial draw (fewer cards than asked) is `bad-response`. The fake server's over-draw reply is a guess. |
| 2 | Does plain `shuffle/` restore drawn cards? | **[unverified] [not run]** | Not used. Reshuffle = `new/shuffle` and a new `deck_id` (ADR 0002). |
| 3 | Exact `value` and code of a ten | **[unverified] [not run]** | Code `0X` is [confirmed: docs]. `value` accepted as `"10"` or `"0"`. The card is rejected as `bad-response` if the code and the `value`/`suit` words disagree. If the real value string is something else (for example `"10"` is wrong), every ten will be rejected and the app will fall back to local: first live check should look here. |
| 4 | Expired or invalid `deck_id` response | **[unverified] [not run]** | Both HTTP 404 and `success:false` on a draw map to `expired-deck`. A 404 on `new/shuffle` is `bad-response`. |
| 5 | Rate limiting under rapid draws | **[unverified] [not run]** | Batch of 10 keeps calls low (about one draw call per 10 cards). HTTP 429 maps to `rate-limited` and is retried once. No 429 shape is known. |
| 6 | `/pile/` on a multi-deck `deck_id` | **[unverified] [not run]**, and **not applicable** | Piles are never called (ADR 0002). |

Also unverified (not on the original list): CORS from a browser origin (a CORS block surfaces as `network`, so the app degrades to local rather than breaking; Netlify rewrite contingency is in ADR 0002), whether `new/shuffle` honors `deck_count=6` exactly (we require `remaining === 312`, else `bad-response`), and whether draw responses always repeat `deck_id` (we require it to match).

## Design as built

### Files
- `src/shoe/index.ts` exports; `fallbackShoe.ts` (`createShoe`, `FallbackShoe`); `apiShoe.ts`; `localShoe.ts`; `http.ts` (timeout/retry/abort, URL building); `mapCard.ts`; `snapshot.ts`; `random.ts`; `errors.ts`.
- `src/shoe/fixtures/index.ts` (synthetic API JSON), `src/shoe/testing/mockFetch.ts` (fetch fakes and `FakeDeckServer`), `src/shoe/testing/scriptedShoe.ts` (fixed-order `ShoeProvider` for `useGame` tests).

### Error taxonomy
The contract `ShoeError` (v1) has no `http` or `aborted` member, so the detail lives in `ShoeFailure.detail` and maps onto contract kinds:

| Situation | `ShoeError` (contract) | `detail` | Retried once? |
|---|---|---|---|
| fetch rejected, offline, CORS block | `network` | `network` | yes |
| no response in `timeoutMs` (4000) | `timeout` | `timeout` | yes |
| HTTP 5xx | `network` | `http-5xx` | yes |
| HTTP 429 | `rate-limited` | `http-429` | yes |
| other HTTP 4xx (for example 403) | `bad-response` | `http-4xx` | no |
| HTTP 404 on draw, or `success:false` on draw | `expired-deck` | `expired-deck` | no |
| invalid JSON, missing field, wrong card count, unknown code, wrong deck_id, wrong total | `bad-response` | `bad-response` | no |
| asked for more than remains | `exhausted` | `exhausted` | no (no request is sent) |
| caller cancelled (`abortInFlight()` or the signal) | `network` | `aborted` | no, and never triggers fallback |

### Safe draw approach (decision, labeled [recommendation])
A draw changes server state and has no idempotency key; a lost response may mean cards were consumed. Rules:
1. Calls are serialized per shoe; never two requests in flight.
2. A draw is retried **at most once**, only for network/timeout/5xx/429, after 300 ms. Never for 4xx or bad-response.
3. State (buffer, `apiRemaining`, uids) changes only after a fully validated success, so a failure consumes nothing from our side.
4. If the first attempt may have succeeded, its cards were never shown to anyone: they are **burned** (like a burn card), the shoe stays fair, and `apiRemaining` is resynced from the retry's `remaining`. Burned cards are counted in `ApiShoe.diagnostics().burnedCards` (test: "lost response").
5. The 25% reshuffle cut means a few burned cards cannot exhaust the shoe.
6. Cost: up to 10 unseen cards per ambiguous failure. Accepted. Alternative if the user dislikes it: no retry on draw, fall back to local at once.

### Buffer (ADR 0002)
`draw(n)` serves from an in-memory buffer; when short it fetches `min(max(need, 10), apiRemaining)` cards. `status().remaining` = API remaining + buffer. Buffer and `deckId` are in the snapshot. `reshuffle()` discards the buffer and the old deck. First deal = one call (10 cards, 4 served, 6 buffered).

### Fallback (ADR 0002 rules)
Rule 1 4 s timeout; 2 one retry after 300 ms; 3 expired deck: new API shoe plus one retry of the draw; 4 otherwise switch to a fresh `LocalShoe` for the rest of the round (`degraded: true`, `lastError` set, card uids continue so React keys stay unique); 5 `reshuffle()` tries the API once with no retry; 6 exhausted mid-round: new shoe and continue; 7 startup with an unreachable API starts local after about 8.3 s worst case (4 s + 300 ms + 4 s); 8 the engine never sees `ShoeError`.
`notice()` returns `'api'` or `'local-fallback'` (`'local-fallback'` whenever the local shoe is active, including `mode: 'local'`, where `degraded` is false).

### Persistence
`snapshot()` is plain JSON. `createShoe(opts, snapshot)` validates the snapshot (`parseSnapshot`): corrupt, wrong deck count, or impossible counts are ignored and the shoe starts fresh. An `api` snapshot restores with no network call (the `deck_id` may have expired; the next draw handles it by rule 3). A `local` snapshot restores local; `degraded` is true if the API was wanted.

### Local shoe
Fisher-Yates over `deckCount x 52`, `crypto.getRandomValues` with rejection sampling (no modulo bias). Injectable `rng` (`seededRandomInt` for tests).

### Privacy and safety
No credentials, no custom headers (so no CORS preflight from our side), only the two documented endpoints, deck ids are URL-encoded, logs (`onEvent`) carry endpoint and error kind only.

## Contract change requests (for the Architect; `src/types.ts` untouched)
1. `ShoeError` could add `'http'` and `'aborted'` (today they are folded into `network`/`bad-response` with detail in `ShoeFailure`). Not required.
2. `ShoeStatus` could carry a `notice` field; today it is a method on the returned object (`FallbackShoe.notice()`).
3. `createShoe` returns `Promise<FallbackShoe>` (a superset of `ShoeProvider`: adds `notice()`, `lastFailure()`, `abortInFlight()`).

## Test coverage (mocked fetch only)
Fault injection: timeout, 500, 403, 429, 404, malformed JSON, missing fields, success:false, expired deck, over-draw, offline, remaining as string, ten code `0`, abort (in flight, in retry delay, pre-aborted), lost-response burn, concurrency, snapshot round trips. Live checks: **[not run]**.

## First live check (for a machine with network access)
Run once from the user's machine or a Netlify preview: new/shuffle with `deck_count=6` (is `remaining` 312?), draw 10 (ten's `value`?), over-draw (shape?), draw on a bogus `deck_id`, CORS from the app's origin. Record results here with the date.
