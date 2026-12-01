# Blackjack Proof of Concept — Team Protocol

This repository is worked on by a team of 10 Claude Code agents defined in `.claude/agents/`. Specs live in `agents/<agent>/spec.md`; each agent's user-supplied knowledge lives in `agents/<agent>/knowledge/`.

## Phase gate (important)
**The program build is NOT yet authorized.** Agents may plan, research, write specs and docs, review, and answer questions. They must **not scaffold the app or write production code** until the user says go and the Orchestrator relays it.

## Fixed constraints
- **Deployment: Netlify only.** No other host.
- **Play money only** (assumption, pending user confirmation): no real-money wagering.
- **Never invent** facts, sources, statistics, quotes, or user-research data. If unknown, say so.
- Label statements as **confirmed fact**, **planning target**, **assumption**, or **recommendation** when it isn't obvious.

## Approval gates (hard stops)
Deploys, pushes to `main`, spend or paid-plan changes, and publishing anything require the user's explicit approval, relayed through the Orchestrator. `.claude/settings.json` also forces a permission prompt on `git push` and Netlify deploy commands.

## How the team works
- The user talks to the **Orchestrator** (`orchestrator`). It delegates to specialists with the Agent tool; specialists do not delegate further.
- Specialists collaborate through the Orchestrator and through shared files: research in `docs/`, decisions (ADRs) in `docs/adr/`, hand-off notes in `agents/shared/handoffs/`.
- Every agent ends its reply with the hand-off format: **Result / Assumptions / Open questions / Next recommended step** (skill: `handoff-format`).
- Before starting work each agent reads its own `agents/<agent>/knowledge/` (start with `index.md`) and `agents/shared/knowledge/`.

## Research already done
- `docs/deck-of-cards-api.md` — Deck of Cards API reference and risks.
- `docs/ui-ux-libraries-research.md` — React Bits and 21st.dev facts, licenses, limits.

## Roster
See `agents/README.md` for names, personalities, skills, and how to talk to each agent.
