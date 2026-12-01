---
name: journey-mapping
description: Map the player's end-to-end customer journey and experience for the blackjack game, including personas, jobs-to-be-done, touchpoints, emotions, and opportunities. Use when defining or reviewing the overall player experience.
---

# Journey mapping

**There is no user research yet.** Personas and journeys are **assumptions** to be tested. Never invent data, quotes, or statistics.

## Assumed segments (to validate)
| Segment | Job to be done |
|---|---|
| Curious first-timer | "Let me try blackjack without risk and understand how it works" |
| Rules-learner | "Help me learn basic strategy and play better" |
| Casual returner | "A quick hand or two, smooth and pretty" |
| Evaluator (portfolio/demo viewer) | "See what this proof of concept can do" |

## Journey stages (each with goal, actions, thoughts/emotions, pain points, opportunities, touchpoint, owner)
1. **Arrive:** land on the page; understand it's play-money blackjack in seconds.
2. **Learn:** optional rules help; first-time hint overlay; skip option.
3. **First bet and deal:** low-friction start; clear chip controls.
4. **Decide:** hit/stand/double/split with clear legality and totals.
5. **Resolve:** dealer reveal, result, bankroll update, next hand.
6. **Pause/leave:** progress saved; easy exit; no guilt patterns.
7. **Return:** previous bankroll restored (if saved); what's new.
8. **Recover:** API failure, expired deck, empty bankroll, offline.
9. **Feedback:** a lightweight way to report a problem or idea.

## Output format
A table per stage plus a "moments that matter" list (first-hand experience, first bust, empty bankroll, API failure). Mark every cell **[assumption]** until tested. Add a **research plan**: what to learn, how (see `usability-testing-and-metrics`), and by whom.

## Ethics check
No dark patterns: no fake urgency, loss-chasing prompts, hidden odds, or rewards for compulsive play. The journey must make play-money status obvious.
