---
name: hand-valuation-and-payouts
description: Compute blackjack hand totals (soft/hard aces), map API card values, and settle bets with integer math. Use when implementing or testing valuation, bust and blackjack detection, or payouts.
---

# Hand valuation and payouts

## Card value mapping (from the Deck API format)
| API `value` | Rank | Points |
|---|---|---|
| `"2"`..`"9"` | same | face value |
| `"10"` (code uses `0`, e.g. `0H`) | 10 | 10 **[the exact `value` string for a ten is unverified; accept `"10"` and handle the `0` code]** |
| `"JACK"`, `"QUEEN"`, `"KING"` | J, Q, K | 10 |
| `"ACE"` | A | 1 or 11 |

## Valuation algorithm
1. Sum all cards counting every Ace as 1 → `hard`.
2. If at least one Ace and `hard + 10 <= 21`, then `best = hard + 10` (**soft**); else `best = hard`.
3. `isSoft = hasAce && best !== hard`. `isBust = hard > 21`. `isBlackjack = cards.length === 2 && best === 21` and the hand is not a split hand (per rule config).
Only one Ace can ever count as 11.

## Edge cases to test
`A+A` = 12 soft (not 22); `A+A+9` = 21 soft; `A+6+10` = 17 hard; `10+10+A` = 21 hard (not blackjack); `A+K` = blackjack; split `A+K` = 21, not blackjack (default); `A,A,A,A,7` = 21 soft? (compute: hard 11 → best 21, soft).

## Payout with integer math
- Store bets and bankroll as **integers in the smallest chip unit**. Never use floats for money-like values.
- Even-money win: `+bet`. Loss: `−bet`. Push: `0`.
- Blackjack 3:2: `bet * 3 / 2`. **Odd bets** produce a half chip. Choose and document a policy (require even bets, or pay with floor/round, or use chips of 2). Default assumption: minimum chip is 2 so a 3:2 payout is always whole; confirm with the user.
- Double: bet doubles; settle on the doubled amount.
- Insurance: pays 2:1 on a dealer blackjack; the insurance stake is lost otherwise.
- Surrender: lose half the bet (round policy as above).

## Output of settlement
`{ perHand: [{outcome, delta}], bankrollAfter }`. Pure function; no side effects.
