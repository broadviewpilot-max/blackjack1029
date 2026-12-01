# Engine rules (src/engine)

Owner: Vinnie Marlowe. Contract: `src/types.ts` v1. Defaults: `src/config/rules.ts`. All rules are configuration, not code constants. Items marked [assumption] were set by the Architect and are unconfirmed by the user.

Tests: `H` = `src/engine/hand.test.ts`, `E` = `src/engine/engine.test.ts` (section in quotes), `R` = `src/engine/reshuffle.test.ts`.

## Rule table
| Rule | Config key | Default | Effect | Tested in |
|---|---|---|---|---|
| Dealer on soft 17 | `dealerHitsSoft17` | false (S17) | false: dealer stands on all 17s. true: dealer draws on soft 17 (ace counted as 11); hard 17 always stands. | E "dealer play: S17 vs H17" |
| Dealer peek | `dealerPeeks` | true [assumption] | With ace or ten-value up, dealer blackjack ends the round before the player acts (player blackjack pushes, all else loses, no extra bets lost). false: no peek; dealer blackjack is found at the dealer turn and beats every hand incl. doubled/split bets. | E "deal and dealer peek" |
| Blackjack payout | `blackjackPayout {num,den}` | 3:2 | returned = bet + floor(bet*num/den). 10 -> 25 (net 15). Floor only matters if a non-multiple bet or odd ratio is configured. | E "settle (direct table)" |
| Blackjack definition | (fixed) | | Ace + ten-value as the first two cards of an unsplit hand. A 21 after a split, or on 3+ cards, is a plain 21 and pays 1:1 [assumption]. | H, E "settle", "split aces" |
| Double | `doubleOn` | 'any-two' (only value in v1) | First two cards of a hand, bankroll >= hand bet. Bet doubles, one card, hand ends (status `doubled`, or `busted`). | E "double", "legalActions" |
| Double after split | `doubleAfterSplit` | true | false: split hands cannot double. | E "double" |
| Max hands | `maxHands` | 4 (3 splits) | Split illegal once `hands.length >= maxHands`. | E "split" |
| Split pair rule | `splitRule` | 'same-value' [assumption] | same-value: any two ten-values (10,J,Q,K) may split; ace only with ace. same-rank: identical rank only. | E "split" |
| Split bankroll | (fixed) | | Needs bankroll >= hand bet; the second bet is deducted at split. | E "legalActions", "split" |
| Resplit aces | `resplitAces` | false [assumption] | false: a hand made by splitting aces cannot split again. | E "split aces" |
| Split aces one card | `splitAcesOneCardOnly` | true | true: each split ace gets exactly one card and stands (no hit, no double). false: split-ace hands play normally. | E "split aces" |
| Insurance | `insurance` | false (type-locked) | Not implemented in v1. | n/a |
| Surrender | `surrender` | false (type-locked) | Not implemented in v1. | n/a |
| Bet validity | `minBet`, `maxBet`, `betUnit` | 10, 500, 10 | `newRound` returns `invalid-bet` unless integer, multiple of `betUnit`, within min/max, and <= bankroll. | E "newRound" |
| Reshuffle | `reshuffleAtRemainingFraction` | 0.25 | `defaultReshufflePolicy`: true when remaining/total <= fraction. Called by the hook between rounds only. | R |
| Decks / chips / startingBankroll | `deckCount`, `chips`, `startingBankroll` | 6, [10,50,100,500], 1000 | Not used by the engine (shoe / UI / hook concerns). | n/a |

## Fixed behaviours
- **Hand value:** aces count 1; if any ace and hard+10 <= 21, total = hard+10 (soft). A,A = soft 12; A,A,9 = soft 21; A,6,10 = hard 17; 10,10,A = hard 21. (H table)
- **Deal order:** player, dealer up, player, dealer hole (4 cards, `pending = 4`).
- **Auto-stand on 21:** a hand reaching 21 by hit or by a split deal stands automatically (no further actions).
- **Dealer plays only if** at least one hand is neither busted nor a blackjack. All busted: dealer does not draw. Hole card is revealed whenever dealer play or settlement begins.
- **Settlement:** bust loses (even if dealer busts); blackjack beats non-blackjack 21; both blackjack pushes; dealer blackjack beats everything else; dealer bust pays every live hand 1:1; higher total wins; equal pushes. Win returns 2x bet, push returns bet, loss 0. All integers.
- **Bankroll:** bet deducted at `newRound`; extra bet at double/split; payouts credited at settle. A 3:2 win on a 10 bet returns 25, so bankroll may end on a multiple of 5 (not 10); bets are still validated against `betUnit`.
- **Illegal input:** `{ ok: false, error }`, input state untouched, never throws on user input. `wrong-phase` when the phase does not allow the call; `illegal-action` when the action is not in `legalActions`; `wrong-card-count` when `supply` gets the wrong number of cards. `supply` with `pending === 0` is `wrong-phase`.
- **Pending mechanism:** dealing 4; hit 1; double 1; split 2 (one per new hand); dealer draw 1 at a time. The engine infers what a pending draw is for from `phase`, the hand `status` (`doubled`), and the count, so a state saved at any point (including between `apply` and `supply`) resumes after a JSON round trip. (E "serialization and replay")
- **No** network, storage, UI, `Date`, or `Math.random` in `src/engine` (tests use a seeded LCG).
