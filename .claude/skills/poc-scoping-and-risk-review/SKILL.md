---
name: poc-scoping-and-risk-review
description: Scope the proof of concept and review dependency, license, free-tier, and performance risks. Use when defining the minimum build, adopting a third-party API or library, or when scope is growing.
---

# PoC scoping and risk review

## Scope statement (write it first)
- **Goal:** one sentence (for example: a playable single-player blackjack on Netlify that demonstrates the Deck of Cards API research).
- **In:** the smallest set of rules, screens, and interactions that proves the goal.
- **Out (explicitly):** real money, accounts, multiplayer, leaderboards (unless the user adds them), advanced side bets.
- **Done means:** observable acceptance criteria QA can test.

## Risk register (each row: risk, likelihood, impact, mitigation, owner)
Seed items from the research:
| Risk | Source | Mitigation |
|---|---|---|
| Hosted Deck API has no SLA or published rate limit | `docs/deck-of-cards-api.md` | Local fallback shoe; retries; mock in tests |
| API behavior unverified (over-draw, ten's `value`, expired deck, CORS) | same | Test with real calls when the network allows; label unverified until then |
| Piles unsupported for multi-deck | same | Hands held client-side |
| 21st.dev free tier: 2 copies/installs per day | `docs/ui-ux-libraries-research.md` | Plan the component list first; prefer React Bits |
| React Bits license is MIT + Commons Clause | same | Use inside the app; do not redistribute components |
| 21st.dev per-component licenses unverified | same | Check each; log in `docs/component-ledger.md` |
| `backdrop-filter` and shader backgrounds cost GPU on mobile | UI/UX research | Cap blur layers; make heavy effects optional; test on throttled devices |
| Netlify limits and features change | general | Verify against current docs before relying |

## Scope-creep rule
Any new item goes through: does it prove the goal? If not, park it in `docs/backlog.md`. Tell the Orchestrator when scope grows.

## Output
Scope statement, risk register, and a go/no-go note on dependencies. Label every statement [confirmed], [assumption], or [recommendation].
