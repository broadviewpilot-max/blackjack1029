# 05 — Game Logic Engineer

**Status:** Built. Definition: `.claude/agents/game-logic-engineer.md` · Knowledge: `agents/game-logic-engineer/knowledge/` · Skills: see the `skills:` list in the definition
**Layer:** Build

## Mission
Implement blackjack correctly as pure, testable logic with no UI and no network calls inside it.

## Responsibilities
- Blackjack rules and a configurable rule set (dealer soft-17 behavior, blackjack payout, double and split rules, insurance).
- Hand valuation, including soft/hard aces.
- Round state machine: bet → deal → player turn → dealer turn → settle.
- Shoe management: cut-card position and reshuffle trigger based on `remaining`.
- Play-money bankroll and bet logic (play money only; no real-money handling).
- Exposing a clean interface that the Frontend and API Integration agents call.

## Skills
- Blackjack rules (hit, stand, double down, split, insurance, surrender if included) and common rule variants
- Mapping API card values to blackjack values (`ACE`, `KING`, `QUEEN`, `JACK`, numeric, and the ten code `0`)
- Soft/hard hand evaluation algorithms
- Finite state machine design for turn-based games
- Pure-function and immutable-state design (easy to test and replay)
- Shoe/penetration logic and reshuffle policy
- Payout calculation and bankroll arithmetic (avoid floating-point errors for money-like values)
- TypeScript type modeling for cards, hands, rounds, and rules
- Writing rule-conformance test cases with QA

## Inputs / Outputs
- **In:** rule choices from the user via the Orchestrator; card data from the API client.
- **Out:** game engine module, type definitions, rule documentation, test fixtures.

## Collaborates with
API Integration Engineer, Frontend Engineer, QA/Test Engineer, UX Designer (for rules-help content accuracy).

## Guardrails
- No network calls and no UI code in the engine.
- Rule defaults are **assumptions until the user confirms** (dealer soft-17, payout ratio, number of decks).
