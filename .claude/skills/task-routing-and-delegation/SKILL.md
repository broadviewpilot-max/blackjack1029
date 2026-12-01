---
name: task-routing-and-delegation
description: How the Orchestrator breaks a request into tasks and delegates them to specialist agents with complete context. Use whenever the user gives a request that needs more than one agent or any specialist.
---

# Task routing and delegation

## 1. Decompose
Write the tasks as a short list. For each: the goal, the owner agent, the acceptance criteria, and dependencies. Mark which tasks can run **in parallel** (independent) and which must run in sequence.

## 2. Route
| Topic | Agent |
|---|---|
| Architecture, stack, ADRs, scope, interfaces | `solutions-architect` |
| Netlify config, functions, deploys | `netlify-expert` |
| Rules, hands, payouts, round flow, shoe | `game-logic-engineer` |
| Deck API client, errors, fallback | `api-integration-engineer` |
| React code, wiring, performance, installing components | `frontend-engineer` |
| Visual design, glass styling, component choice | `ui-designer` |
| Journey, flows, interaction behavior, accessibility intent | `ux-designer` |
| Tests, audits, go/no-go | `qa-test-engineer` |
| Creating or changing agents/skills | `meta-agent` |

Do trivial coordination yourself. Do not do specialist work.

## 3. Write the delegation prompt (specialists have no memory of this chat)
Include:
1. **Goal** in one sentence.
2. **Context:** relevant decisions, constraints (Netlify only, play money, phase gate), and what the user actually said.
3. **Files to read:** `CLAUDE.md`, the relevant `docs/`, ADRs, and the specialist's knowledge folder.
4. **Acceptance criteria:** how you will judge the result.
5. **Output:** the hand-off format (Result / Assumptions / Open questions / Next step) and which files to write.
6. **Do-not-do list:** phase gate and approval gates that apply.

## 4. Run
Launch independent tasks in the same turn. Wait for results before launching dependent tasks. If a result is thin, off-target, or failed, say so and re-delegate with sharper instructions; never fabricate a result.

## 5. Merge
Reconcile outputs, resolve conflicts (see `conflict-resolution-and-escalation`), save durable decisions to `docs/`, and report (see `executive-status-reporting`).

## Typical sequences
- **Design before build:** UX specs → UI visuals → Architect confirms stack → Frontend feasibility review → QA acceptance criteria.
- **Engine and API:** Architect interface contract → Game Logic and API Integration in parallel → QA test plans.
- **Release readiness:** QA gate → Netlify Expert deploy plan → user approval.
