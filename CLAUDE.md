# Blackjack Proof of Concept — Team Protocol

This repository is worked on by a team of 10 Claude Code agents defined in `.claude/agents/`. Specs live in `agents/<agent>/spec.md`; each agent's user-supplied knowledge lives in `agents/<agent>/knowledge/`.

## Phase gate
**The first-draft build is AUTHORIZED (user, 2026-12-01).** The team builds the first draft of the app. The user also authorized, **for this first draft only**: pushing it to `main` and deploying it to Netlify. Any later push, deploy, spend, or scope beyond the first draft needs fresh approval.

## Standing decisions (user, 2026-12-01)
- **Direct-to-`main`:** the user wants agents to push **directly to `main`** (no branch/PR step). Condition set by the team: typecheck, lint, tests, and build must pass before any push; every push message states what changed; the user can revert any push.
- **API costs:** pay-per-use Claude API costs are fine for the planned "war room" page.
- Deploys to Netlify remain a separate action and still need the Netlify site set up by the user; paid plans and new spend beyond API usage still need approval.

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
