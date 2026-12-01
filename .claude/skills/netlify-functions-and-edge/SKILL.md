---
name: netlify-functions-and-edge
description: Decide whether the app needs Netlify Functions or Edge Functions and how to structure them, for example a proxy to the Deck of Cards API. Use when deciding browser-only vs serverless, or designing a function.
---

# Netlify Functions and Edge Functions

**Starting knowledge, not verified. Follow `netlify-docs-verification` for current runtime, limits, and syntax.**

## Do we need one at all?
| Need | Function? |
|---|---|
| Call the Deck API from the browser and CORS allows it | **No.** Keep it static. |
| CORS blocks the browser, or you want to hide/centralize rate limiting and caching | Yes: a thin proxy function |
| Keep a secret key | Yes, but this project has no keys |
| Store state across devices (leaderboard, saved bankroll) | Yes, with Netlify Blobs or similar; only if scope requires |
| Modify responses at the CDN edge by location or header | Edge Function; almost certainly unnecessary here |

Default for the PoC: **no functions** until the API's CORS behavior is tested. **[unverified]**: the docs don't say whether the Deck API sends CORS headers.

## If a proxy function is chosen
- Location convention: `netlify/functions/` (configurable via `netlify.toml`; verify).
- One function, one job: forward only the documented Deck API paths; validate the `deck_id` and `count` inputs; return upstream JSON and status; add a timeout.
- Whitelist methods and paths; never forward arbitrary URLs (avoid an open proxy / SSRF).
- Add a short cache only for idempotent calls (new deck is not idempotent).
- Surface upstream failure as a clear error shape the API client maps to `network`/`timeout`.

## Edge Functions
Run at the edge (Deno-based, per general knowledge; verify). Use only for edge-specific needs. Not required for this PoC.

## Local testing
`netlify dev` serves functions locally (verify CLI flags). Mock upstream in tests; QA tests the deploy preview.

## Review checklist
- [ ] Input validation and path allowlist
- [ ] Timeout and error mapping
- [ ] No secrets logged
- [ ] Cold-start and invocation limits checked against current docs
