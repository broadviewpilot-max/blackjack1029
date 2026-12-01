---
name: round-state-machine
description: Model a blackjack round as an explicit finite state machine with pure transition functions. Use when designing the round flow, legal actions per state, or the reducer the UI calls.
---

# Round state machine

## States
`betting → dealing → (insurance?) → playerTurn(handIndex) → dealerTurn → settling → roundOver`
Edge exits: `dealerPeek→settling` when the dealer has blackjack; `playerTurn→dealerTurn` when all hands are done or bust (dealer still may need to reveal).

## Transitions (events → next state)
| From | Event | To | Conditions |
|---|---|---|---|
| betting | `PLACE_BET(n)` | dealing | `min ≤ n ≤ max`, `n ≤ bankroll` |
| dealing | `DEALT(cards)` | insurance / dealerPeek / playerTurn | 4 cards drawn in deal order |
| playerTurn | `HIT(card)` | playerTurn / next hand / dealerTurn | bust ends the hand |
| playerTurn | `STAND` | next hand / dealerTurn | |
| playerTurn | `DOUBLE(card)` | next hand / dealerTurn | legality per config |
| playerTurn | `SPLIT(cards)` | playerTurn | legality per config |
| dealerTurn | `DEALER_DRAW(card)` | dealerTurn / settling | per dealer rule |
| settling | `SETTLE` | roundOver | uses `hand-valuation-and-payouts` |
| roundOver | `NEXT_ROUND` | betting | reshuffle check |

## Design rules
- **Pure reducer:** `apply(state, action, drawnCards?) → newState`. The engine never fetches cards; the caller draws via the `ShoeProvider` and passes cards in, so the engine is testable with fixed decks.
- **Single legalActions(state)** function the UI uses to enable and disable buttons.
- **Illegal action = no-op plus an error value**, never an exception.
- **State is serializable** (can be saved to `localStorage` and replayed).
- **Deal order** is standard: player, dealer up, player, dealer hole. Draw `count=4` in one API call, then assign.

## Edge cases
Split aces (one card each, per config), 21 on deal (auto-stand), dealer blackjack with insurance, all hands bust (dealer skips drawing), bankroll too low for double/split (action hidden), shoe runs low mid-round (reshuffle is **after** the round, never during).

## Handoffs
Provide the state diagram and event table to UX (flow design), QA (transition tests), and Frontend (reducer integration).
