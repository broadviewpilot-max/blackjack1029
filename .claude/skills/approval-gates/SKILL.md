---
name: approval-gates
description: Hard-stop rules for consequential actions. Use before any deploy, push to main, spend or paid-plan change, publishing, widening an agent's permissions, or starting the program build.
---

# Approval gates

These actions need the **user's explicit approval**, relayed through the Orchestrator. Approval in one context does not carry to another.

| Action | Gate |
|---|---|
| Production or preview deploy (`netlify deploy`, `netlify deploy --prod`, any Netlify write API) | Ask first, every time |
| `git push` to `main` | **Pre-authorized by the user (2026-12-01)**, but only after typecheck, lint, tests, and build pass; state what changed in the message |
| `git push` to any other branch, force-push, history rewrite, deleting branches | Ask first |
| Paid plans, subscriptions, purchases (for example a 21st.dev or React Bits Pro plan) | Ask first |
| Publishing, sending, or posting anything outside the repo | Ask first |
| Widening an agent's tools or permissions (adding `Agent`, `Bash`, deploy tools) | Ask first |
| **Program build** | First draft authorized 2026-12-01; new scope beyond the first draft needs approval |

## How to ask
One short message: the action, what it changes, why now, how to undo it, and the exact command if relevant. Then stop and wait.

## If you are a specialist
Do not ask the user directly. Put the request in **Open questions** of your hand-off and recommend the gate in **Next recommended step**. The Orchestrator carries it to the user.

## What is always allowed
Reading, planning, writing specs and docs, running tests and local builds, and committing locally.
