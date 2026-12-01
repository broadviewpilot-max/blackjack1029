---
name: flows-and-onboarding
description: Design user flows, information architecture, first-time onboarding, rules help, and state flows for the blackjack game, including errors and empty states. Use when specifying screens, flows, or the first-run experience.
---

# Flows and onboarding

## Information architecture (minimal PoC)
`Table (main)` · `Rules/Help (overlay)` · `Settings (sound, effects, speed, accessibility)` · `Feedback (optional)`. Avoid extra pages; keep play one tap away.

## Core flows (diagram as text; one per flow)
1. **First visit:** arrive → play-money notice → quick start or tutorial → first bet → deal.
2. **A round:** bet → deal → (insurance?) → player decisions → dealer play → result → next hand.
3. **Bankroll empty:** result → friendly message → reset play-money bankroll option (no pressure, no purchase prompts).
4. **API trouble:** loading → retry → local-deck fallback notice → continue.
5. **Return visit:** restore saved bankroll/settings or start fresh.
6. **Settings:** change effects/sound/speed; applies immediately.

## Onboarding principles
- **Show, don't lecture:** a 3-step coach-mark sequence at most (bet, actions, totals); skippable; never repeated unless requested.
- **Progressive disclosure:** hide split/double/insurance explanation until the option first appears, then explain once.
- **Optional strategy hints:** off by default; clearly labeled as guidance, not a guarantee; correct rules from the Game Logic Engineer.
- **Defaults that work:** sensible starting bankroll and bet; fast path for repeat players.

## State inventory (design every state)
Loading · empty (new session) · active · disabled action (with reason) · result (win/loss/push/blackjack/bust) · error (each kind) · fallback · offline · settings changed.

## Deliverables
Flow diagrams, a screen/state list with copy placeholders, onboarding script, and acceptance criteria per flow for QA (testable statements like "A first-time user can place a bet and deal within N interactions" where N is a planning target to confirm).
