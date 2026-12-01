---
name: rules-test-design
description: Design exhaustive, table-driven tests for blackjack rules, hand valuation, payouts, and the round state machine. Use when writing test plans or fixtures for the game engine.
---

# Rules test design

## Principles
- **Table-driven:** inputs and expected outputs as data; one test runner.
- **Deterministic:** the engine takes cards as inputs, so tests never need randomness.
- **Cover boundaries**, not just examples. Every rule has a named config key and at least one test per value of that key.

## Suites
1. **Hand valuation:** all totals 2-21+, soft vs hard, multiple aces, ten-value ranks, blackjack vs 21, post-split 21, bust at 22.
2. **Dealer play:** stands on hard 17, soft 17 behavior for both `dealerHitsSoft17` values, draws to 16, bust.
3. **Legal actions:** double/split/insurance/surrender availability per state and config, bankroll limits.
4. **Settlement:** win, loss, push, blackjack 3:2 and 6:5, double, split hands, insurance, surrender, odd-bet rounding policy.
5. **State machine:** every transition in the event table; illegal events are no-ops with errors; serialization round-trip.
6. **Shoe:** conservation (`dealt + remaining = decks × 52`), reshuffle threshold, no mid-round reshuffle.
7. **Property tests (optional):** random hands never produce a total below the hard total or a soft total above 21.

## Fixture format
```
{ name, config, shoeOrder: ["AS","KD",...], actions: ["HIT","STAND"], expect: { outcome, bankrollDelta } }
```

## Deliverables
`docs/test-plan.md` (what and why), fixtures file, and a coverage map from rule → test. List what the tests do **not** cover.
