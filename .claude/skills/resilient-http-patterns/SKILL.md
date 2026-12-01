---
name: resilient-http-patterns
description: Timeouts, retries with backoff, cancellation, error taxonomy, and expired-resource recovery for calling third-party APIs from a browser app. Use when designing or reviewing how the app handles slow, failing, or malformed API calls.
---

# Resilient HTTP patterns

## Error taxonomy (closed set the UI can handle)
`network` (fetch failed / offline) · `timeout` · `http-4xx` · `http-5xx` · `bad-response` (parse/shape failure) · `expired-deck` (deck_id unknown) · `exhausted` (not enough cards) · `aborted`.

## Rules
1. **Timeout every call** (a default like 8 seconds is a **[planning target]**, tune with measurements). Use `AbortController`.
2. **Retry only safe cases:** `network`, `timeout`, and 5xx, with exponential backoff plus jitter (for example 300 ms, 900 ms), max 2 retries. **Never auto-retry a draw blindly if the first request may have succeeded**: a repeated draw can consume extra cards. Prefer: on ambiguous failure, check `remaining` or start a new shoe. **[design note]**
3. **Do not retry** 4xx or `bad-response`.
4. **Idempotency:** `new/shuffle` is safe to repeat (wasteful, not harmful). `draw` mutates server state; treat as non-idempotent.
5. **Expired or unknown deck:** create a new shoe and tell the engine to start a fresh shoe at the next round boundary (not mid-hand if avoidable).
6. **Fallback:** after repeated failure, switch to the local shoe and tell the player in plain words (UX copy).
7. **Cancellation:** abort in-flight calls on unmount/new round.
8. **Observability:** log error kind and endpoint (no personal data); expose a debug panel only in dev.

## User-facing behavior (UX owns the copy)
Loading state under ~1 second needs no spinner; longer shows a calm "dealing…" state; failures show a recoverable message with a Retry control and automatic fallback.

## Tests (QA)
Fault injection: timeout, 500, 403, malformed JSON, missing fields, expired deck, slow response, offline. Each maps to the right error kind and UI state.
