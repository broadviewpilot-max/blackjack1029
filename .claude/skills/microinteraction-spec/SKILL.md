---
name: microinteraction-spec
description: Specify each micro-interaction with the trigger, rules, feedback, loops and modes model plus timing, reduced-motion, and accessibility notes. Use when defining any interaction (deal, flip, bet, hit, stand, double, result, error, loading) for the UI Designer and Frontend Engineer.
---

# Micro-interaction specification

Model: **trigger → rules → feedback → loops/modes** (Dan Saffer's framework, from general knowledge).

## Spec template (one per micro-interaction)
```
Name:
Purpose (what the player must feel/understand):
Trigger: (user action or system event)
Rules: (what happens, in order; preconditions; what is disabled)
Feedback: visual / audio (default off) / haptic (optional)
Timing targets: duration, easing, delay (planning targets, to tune)
Loops & modes: repeats, long-press, first-time vs repeat, skip/fast mode
Reduced-motion variant:
Accessibility: keyboard, focus, live-region text, target size
Error / edge cases:
Success criterion (testable):
Owner handoffs: UI (visuals) · Frontend (implementation) · QA (acceptance)
```

## Inventory to specify first
Deal · Hole-card reveal · Hit · Stand · Double (confirm) · Split · Insurance offer · Bet chip add/remove · Result (win/loss/push/bust/blackjack) · Bankroll change · Shuffle/reshuffle notice · Loading/dealing · API error and fallback · Settings toggle · Onboarding coach-mark.

## Design guidance
- **Feedback within ~100 ms** of an action (a perceived-responsiveness rule of thumb; treat as a planning target).
- **Irreversible actions** (double, split): clear affordance and a light confirmation (for example hold-to-confirm or a visible total change preview), without slowing common moves.
- **Latency states:** short waits get subtle feedback; longer waits get a calm "dealing…" state.
- **Skippable:** long sequences can be sped up or skipped by repeat players.
- **Sound:** off by default; any sound has a visual equivalent.
- **No manipulative patterns:** no near-miss teasing, rewards for loss streaks, or confetti loops.

## Review
Each spec is reviewed by UI (feasible visually), Frontend (implementable and performant), and QA (testable). Record in `docs/microinteractions/<name>.md`.
