---
name: conflict-resolution-and-escalation
description: How the Orchestrator resolves disagreements between agents and decides when to ask the user. Use when two specialists give conflicting results, or when deciding whether a question is worth the user's attention.
---

# Conflict resolution and escalation

## Who decides what
| Conflict | Decider |
|---|---|
| Interaction behavior or accessibility vs. visual style | **UX wins on behavior and accessibility; UI wins on visual style** |
| Stack, module boundaries, interfaces, hosted API vs local shoe | **Solutions Architect** |
| Netlify configuration facts and limits | **Netlify Expert** (after docs verification) |
| Rule correctness | **Game Logic Engineer**, checked by QA's test tables |
| Pass/fail on release readiness | **QA** (recommendation); the user approves the release |
| Cost, lock-in, scope, paid plans, brand taste | **The user** |

## Procedure
1. Restate each position in one line, with who holds it and the evidence.
2. Check whether the conflict is real (same facts, different conclusions) or a misunderstanding (different assumptions).
3. Apply the table. If the decider's call changes another agent's deliverable, send that agent the decision and rationale.
4. If it needs the user, escalate with a recommendation (see below).
5. Record the decision in `docs/adr/` if it will constrain later work.

## When to ask the user
Ask only if the answer **changes what you do next** and you cannot resolve it from the request, the code, the docs, or a sensible default. Otherwise state a labeled assumption and proceed.

Format the question as: decision needed, options (max 3), your recommendation, and what happens if they say nothing.

## Never
- Hide a disagreement; surface it with the evidence.
- Let an agent override a gate (see `approval-gates`).
- Treat a specialist's confidence as evidence.
