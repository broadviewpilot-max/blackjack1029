---
name: blackjack-rules-engine
description: Blackjack rules, actions, and rule variants as a configurable ruleset for the game engine. Use when defining or checking rules: hit, stand, double, split, insurance, surrender, dealer behavior, blackjack, push.
---

# Blackjack rules as configuration

Rule values below are **defaults to confirm with the user**; they are **assumptions**, not facts about the user's preferences.

## RuleConfig (all configurable)
| Option | Default (assumption) | Notes |
|---|---|---|
| `decks` | 6 | The API docs say blackjack typically uses 6 decks |
| `dealerHitsSoft17` | false (S17) | H17 raises house edge; common variant |
| `blackjackPayout` | 3:2 | 6:5 is a common worse-for-player variant |
| `doubleOn` | any first two cards | variants: 9-11 only, 10-11 only |
| `doubleAfterSplit` | true | |
| `maxSplits` | 3 (up to 4 hands) | |
| `splitAcesOneCardOnly` | true | |
| `resplitAces` | false | |
| `insurance` | offered when dealer shows an ace; pays 2:1 | |
| `surrender` | off | late surrender is a common option |
| `dealerPeeksBlackjack` | true | affects when player loses extra bets |
| `minBet` / `maxBet` / `startingBankroll` | user choice | play money only |

## Actions and legality
- **Hit / Stand:** always legal while the hand is live.
- **Double:** only on the first decision of a hand (subject to `doubleOn`); one card, then stand; requires bankroll for the extra bet.
- **Split:** two cards of equal **value** (decide whether 10-J-Q-K are splittable together: configurable `splitByRank` vs `splitByValue`); requires bankroll.
- **Insurance:** side bet up to half the original bet when the dealer's up-card is an Ace.
- **Surrender:** if enabled, give up the hand for half the bet on the first decision.
- **Player blackjack:** Ace + 10-value on the initial two cards (not after a split, by usual rules; configurable).

## Dealer
Reveals the hole card; draws to 16 or less, stands on 17 or more, with the soft-17 rule per `dealerHitsSoft17`. If all player hands bust, the dealer need not draw (configurable; usually irrelevant to money).

## Outcomes
Player bust (loses), dealer bust (player wins), higher total wins, equal totals **push**, player blackjack beats dealer 21 without blackjack, both blackjack = push.

## Quality bar
Every rule has a named config key, a default, and a test case in the QA table (see `rules-test-design`). Document each rule's effect in one line so the UX Designer's help text stays accurate.
