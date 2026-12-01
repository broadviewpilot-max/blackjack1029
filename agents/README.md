# Agent Roster — Blackjack Proof of Concept

**Status:** Documented only. **No agent or skill has been built yet.** These files are the specifications the agents and skills will be created from.
**Last updated:** 2026-12-01
**Deployment constraint:** Netlify only.
**Related research:** [`/docs/deck-of-cards-api.md`](../docs/deck-of-cards-api.md), [`/docs/ui-ux-libraries-research.md`](../docs/ui-ux-libraries-research.md)

## Roster (10 agents)

| # | Agent | Layer | One-line job | Spec |
|---|---|---|---|---|
| 1 | Orchestrator | Coordination | The only agent the user talks to; routes work to all others | [01](01-orchestrator.md) |
| 2 | Meta Agent | Coordination | Builds and maintains the other agents and their skills | [02](02-meta-agent.md) |
| 3 | Solutions Architect | Design | Owns architecture decisions and module interfaces | [03](03-solutions-architect.md) |
| 4 | Netlify Expert | Platform | Owns build, deploy, functions and config on Netlify | [04](04-netlify-expert.md) |
| 5 | Game Logic Engineer | Build | Blackjack rules, hand valuation, round state machine | [05](05-game-logic-engineer.md) |
| 6 | API Integration Engineer | Build | Deck of Cards API client, errors, fallback | [06](06-api-integration-engineer.md) |
| 7 | Frontend Engineer | Build | React app, wiring, installing UI components, performance | [07](07-frontend-engineer.md) |
| 8 | QA/Test Engineer | Quality | Tests, accessibility checks, go/no-go before deploy | [08](08-qa-test-engineer.md) |
| 9 | **UI Designer** (new) | Experience | Glassmorphic visual design and visual micro-interactions | [09](09-ui-designer.md) |
| 10 | **UX Designer** (new) | Experience | Customer journey, experience, interaction design and micro-interaction specs | [10](10-ux-designer.md) |

## Operating conventions (apply to every agent)

1. **Single entry point.** The user talks only to the Orchestrator. Specialists do not take direction from the user directly.
2. **Hand-off format.** Every agent returns four items: **Result**, **Assumptions**, **Open questions**, **Next recommended step.** The Meta Agent owns this format.
3. **Fact labels.** Anything stated must be labeled confirmed fact, planning target, assumption, or recommendation where it is not obvious.
4. **No invention.** Agents never invent facts, sources, statistics, or user data. If unknown, say so.
5. **Approval gates (hard stops).** No agent deploys, pushes to `main`, spends money, installs paid services, or publishes anything without the user's explicit approval via the Orchestrator.
6. **Single source of truth.** Research, decisions, and checklists live in `/docs`. Agent specs live in `/agents`.

## Interaction map

```
                          USER
                            │
                       Orchestrator ◄────────► Meta Agent (builds/maintains agents & skills)
                            │
        ┌───────────┬───────┴───────┬─────────────┬──────────────┐
   Solutions     Netlify         Experience layer              QA/Test
   Architect     Expert       ┌────────┴────────┐               Engineer
        │           │         UX Designer ◄──► UI Designer         ▲
        │           │              │               │               │
        └──── Build layer ◄────────┴───────────────┘───────────────┘
              Game Logic ◄─► API Integration ◄─► Frontend Engineer
```

## Who owns micro-interactions (new agents' boundaries)

Both new agents focus on micro-interactions, so ownership is split to avoid overlap:

| Question | Owner | Handoff |
|---|---|---|
| *Why* does this interaction exist, and what should the player feel and understand? | **UX Designer** | Writes the interaction spec (trigger, rules, feedback, loops/modes, timing targets, reduced-motion behavior) |
| *How* does it look and move, and which library component delivers it? | **UI Designer** | Picks components from React Bits / 21st.dev, defines glass styling, easing, and visual states |
| Install it, wire it to game state, and keep performance acceptable | **Frontend Engineer** | Implements; reports performance to QA |
| Does it pass accessibility, performance, and cross-device checks? | **QA/Test Engineer** | Go/no-go |

Conflict rule: **UX wins on behavior and accessibility; UI wins on visual style.** The Architect settles anything that changes the stack.

## Stack implications of the two new agents (recommendation, not yet decided)

Both 21st.dev and React Bits ship **React** components (21st.dev: React + TypeScript + Tailwind in shadcn registry format; React Bits: React, JS or TS, CSS or Tailwind). That points toward **React + Vite + TypeScript + Tailwind + shadcn CLI**, built and hosted on Netlify. The Solutions Architect should confirm this in the first architecture decision record.

## Open decisions for the user

1. **Deck API vs. local shoe** (carried over from the research).
2. **Play money only?** The documents assume a **play-money proof of concept with no real-money wagering.** Confirm.
3. **21st.dev plan.** The free tier is limited (see research note). Decide whether a paid plan is acceptable, or whether to rely on React Bits (free) plus hand-built components.
4. **Sound.** Whether interface sounds are in scope (default in these specs: off / muted by default).
