---
name: api-mocking-and-e2e
description: Mock the Deck of Cards API with fault injection and write end-to-end tests that run against a Netlify deploy preview. Use when testing the API client, failure UX, or full-game flows.
---

# API mocking and E2E

## Mocking the API
- Unit/integration: intercept `fetch` (for example MSW or a hand-rolled stub) with fixtures for each endpoint. Fixtures come from the real response shapes in `docs/deck-of-cards-api.md`.
- **Fault injection matrix:** timeout, 500, 403, malformed JSON, missing `cards`, `success:false`, expired `deck_id`, over-draw, slow response, offline, `remaining` as string.
- Assert both the **error kind** the client returns and the **UI state** the player sees (loading, retry, fallback notice).

## Deterministic games
Use a fixed-order mock shoe so a full round (deal, hit, stand, settle) is reproducible.

## E2E (Playwright)
- Run against the **Netlify deploy preview URL** (the user approves any deploy; QA does not deploy).
- Flows: first visit + onboarding, place bet, deal, hit, stand, double, split, bust, blackjack, dealer play, settle, next round, reshuffle notice, bankroll empty, API-down fallback, reload with persisted state.
- Mobile viewport and desktop; keyboard-only run of the main flow.
- Pass `--trace off` unless debugging; use `--trace on` only on a failing test.
- Screenshots for visual checks at `deviceScaleFactor: 2` when a person will view them.

## Live API tests
Only when the network allows `deckofcardsapi.com`. Keep a **small, separate** smoke suite (new shoe, draw 2, remaining decrements) so CI doesn't depend on a third party. If blocked, mark **[not run]**.

## Reporting
List each test run, pass/fail, and evidence (output excerpt, screenshot path). Never report a pass for a test you didn't run.
