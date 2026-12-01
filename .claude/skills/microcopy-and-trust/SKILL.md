---
name: microcopy-and-trust
description: Write clear, calm, non-manipulative microcopy and make play-money status unmistakable. Use when drafting button labels, messages, onboarding text, error text, results, and disclaimers.
---

# Microcopy and trust

## Voice
Clear, calm, a little warm. Plain words. No hype, no pressure. Short.

## Hard requirements
- **Play-money clarity (assumption: no real money; user to confirm):** state it on first screen and in help: for example "Play money only: no real funds are used or won." Never use language implying real wagering, cash-out, or purchase.
- **Honest odds:** don't imply guarantees; strategy hints say "suggested" not "correct" unless it's the rules-correct basic strategy for the configured ruleset.
- **No dark patterns:** no urgency timers, "you're due" language, loss-chasing prompts, or guilt on exit.

## Copy patterns
| Moment | Pattern | Example (draft, to refine) |
|---|---|---|
| Win | Neutral-positive, factual | "You win 20." |
| Loss | Neutral, no jab | "Dealer has 20. You lose 10." |
| Push | Plain | "Push. Your bet is returned." |
| Bust | Factual | "Bust at 24." |
| Blackjack | Positive | "Blackjack! Pays 3 to 2." (match configured payout) |
| Loading | Calm | "Dealing…" |
| API fallback | Honest, reassuring | "Couldn't reach the card service. Playing with a local deck." |
| Expired deck | Honest | "That deck expired. Starting a fresh shoe." |
| Empty bankroll | Supportive, no sale | "You're out of chips. Reset your play-money bankroll to keep playing." |
| Disabled action | Explain | "Double is only available on your first move." |

## Checks
- Reading level plain; every message answers "what happened, what now".
- Accessible: messages in text (not only color), announced via the live region.
- Rule statements verified with the Game Logic Engineer (config-driven numbers).
- Localization-ready: no concatenated sentences; numbers formatted via a formatter.

## Deliverable
`docs/microcopy.md` table: ID, context, text, notes, accessibility behavior.
