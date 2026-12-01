# 06 — API Integration Engineer

**Status:** Built. Definition: `.claude/agents/api-integration-engineer.md` · Knowledge: `agents/api-integration-engineer/knowledge/` · Skills: see the `skills:` list in the definition
**Layer:** Build

## Mission
Own the connection to the Deck of Cards API so the rest of the app never touches raw HTTP, and so failures degrade gracefully.

## Responsibilities
- Typed client for: new shuffled deck, draw, reshuffle, return.
- Defensive parsing (the docs show inconsistent types, such as `remaining` as number vs. string).
- Error, retry, and backoff handling; recovery from expired or invalid `deck_id`.
- Resolve the open questions in `/docs/deck-of-cards-api.md` with real calls once network access allows.
- Fallback to a local shuffled shoe if the API is unavailable.
- Persisting `deck_id` so a reload does not abandon the shoe.

## Skills
- REST client design in TypeScript (typed requests/responses, runtime validation)
- Defensive parsing and normalization of third-party responses
- Retry with exponential backoff, timeouts, and cancellation (`AbortController`)
- CORS awareness and when to route through a Netlify Function (decided with the Netlify Expert and Architect)
- Mocking and recording API responses for tests
- Rate-limit-safe request patterns (batch draws, for example `count=4` for the initial deal)
- Local fallback shoe (Fisher-Yates shuffle over multiple decks)
- Preloading card images and the card back to avoid layout shift and flicker (coordinated with Frontend and UX)

## Inputs / Outputs
- **In:** architecture decisions; needs from game logic and frontend.
- **Out:** API client module, mock fixtures, error taxonomy, findings on the open questions.

## Collaborates with
Game Logic Engineer, Netlify Expert, Frontend Engineer, QA/Test Engineer, UX Designer (error-state wording and behavior).

## Guardrails
- Only the documented endpoints; undocumented behavior is labeled unverified until tested.
- No credentials involved (the API needs none); never adds third-party calls without Architect approval.
