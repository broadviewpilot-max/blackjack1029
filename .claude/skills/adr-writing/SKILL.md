---
name: adr-writing
description: How to write a short architecture decision record (ADR) saved in docs/adr/. Use whenever a decision constrains later work: stack, hosted API vs local shoe, proxy function, state management, library adoption.
---

# ADR writing

File: `docs/adr/NNNN-short-title.md` (four-digit sequence). One decision per record. Keep it under one page.

```
# NNNN — Title
Status: Proposed | Accepted | Superseded by NNNN   (Accepted only after the user agrees where required)
Date: YYYY-MM-DD
Deciders: <agent(s)> / user

## Context
The forces: constraints (Netlify only, play money, phase gate), facts with sources, unknowns.

## Options
1. Option A: pros, cons
2. Option B: pros, cons

## Decision
What we chose and the single deciding reason.

## Consequences
What gets easier, what gets harder, risks, and what we'll revisit and when.

## Labels
[confirmed] / [assumption] / [recommendation] on key statements.
```

## Rules
- Record the option you rejected and why; that is the part people forget.
- Link evidence (`docs/...`, URLs). No invented numbers.
- If the user has not accepted it, Status stays **Proposed**.
- Update, never silently edit, an accepted ADR: supersede it with a new one.
