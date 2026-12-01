---
name: usability-testing-and-metrics
description: Plan usability tests, heuristic reviews, feedback loops, and success metrics for the blackjack experience. Use when validating the journey and interactions or defining what to measure. Planning only; implementing analytics needs separate approval.
---

# Usability testing and metrics

## Heuristic evaluation (do first; no users needed)
Review flows against Nielsen's 10 usability heuristics (from general knowledge): visibility of status, match with real world, user control, consistency, error prevention, recognition over recall, flexibility, minimalist design, error recovery, help. Log each finding with severity, location, and fix.

## Usability test plan (small, moderated)
- **Goal:** can a first-timer place a bet, deal, and finish a round unaided? Do the micro-interactions clarify or confuse?
- **Participants:** 5 per segment is a common starting point (a rule of thumb; **planning target**); recruit from the user's own network if approved. No invented participants or results.
- **Tasks:** start a game, place a bet, hit/stand, double, handle an API error, change settings, find the rules.
- **Measure:** task success, time on task, errors, confidence rating, quotes (real, recorded ones only).
- **Method:** think-aloud, observer notes, short post-task questions.
- **Accessibility pass:** include keyboard-only and screen-reader participants if available.

## Success metrics (define; implement only with approval)
| Metric | Definition | Target |
|---|---|---|
| First-round completion | % of new sessions that finish one round | to set after a baseline |
| Time to first deal | seconds from load to first deal | to set after a baseline |
| Error rate | API errors surfaced per 100 rounds | to set |
| Fallback rate | rounds played on local deck | to set |
| Help usage | rules-help opens per session | informational |
Targets are **unset until a baseline exists**; never invent them.

## Feedback loops
Optional lightweight feedback form (the Netlify Expert verifies feasibility, such as Netlify Forms); collect minimal data; state what's collected. Privacy first: no tracking without approval and disclosure.

## Output
Test plan, heuristic findings table, metric definitions, and a research log template. Every finding is labeled **observed** (real evidence) or **hypothesis**.
