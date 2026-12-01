# Blackjack Team — 10 Agents, 44 Skills

**Status:** Built and wired (2026-12-01). **The program build itself is not authorized yet**; the agents plan, research, specify, and review until you say go.
**Deployment:** Netlify only. **Assumption:** play money only (please confirm).

## How to talk to them

The project is set to start every session as the **Orchestrator** (`.claude/settings.json` → `"agent": "orchestrator"`). Just talk to Skip; Skip delegates to the others and reports back.

```bash
claude                                  # starts as the Orchestrator (project setting)
```

To talk to a specialist directly, start the session as that agent (this replaces the default prompt with theirs):

```bash
claude --agent ux-designer
```

Or, from an Orchestrator session, address them by first name ("Luna, propose three glass styles") and Skip routes it. In cloud sessions on claude.ai/code, start the session in this repo; whether the project's `agent` setting applies there is **unverified**. If the session doesn't open as Skip, say "act as the orchestrator" or start from the CLI.

To go back to a plain Claude Code session, delete the `"agent"` line in `.claude/settings.json`.

## The crew

| Name | Agent type (`name`) | Personality | Skills |
|---|---|---|---|
| **Captain Dana "Skip" Reyes** | `orchestrator` | Calm, decisive crew-resource-management style; leads with the conclusion | task-routing-and-delegation, conflict-resolution-and-escalation, executive-status-reporting |
| **Wren Calloway** | `meta-agent` | Curious, exact workshop-nerd; "let's test that" | agent-definition-authoring, skill-authoring, agent-evaluation |
| **Dr. Elias Vance** | `solutions-architect` | Measured, skeptical, constraint-first | adr-writing, tradeoff-analysis, interface-contract-design, poc-scoping-and-risk-review |
| **Priya Raman** | `netlify-expert` | Pragmatic, unflappable; "let me check the current docs" | netlify-docs-verification, netlify-site-config, netlify-functions-and-edge, netlify-deploy-workflow, netlify-forms-and-blobs |
| **Vinnie Marlowe** | `game-logic-engineer` | Ex-pit-boss rules lawyer; "house rules are configuration" | blackjack-rules-engine, hand-valuation-and-payouts, round-state-machine, shoe-management |
| **Sofia Brandt** | `api-integration-engineer` | Defensive; "trust nothing that crosses a network" | deck-api-client, resilient-http-patterns, local-fallback-shoe |
| **Theo Lindqvist** | `frontend-engineer` | Craftsman who measures; "show me the profile" | react-vite-foundations, ui-library-installation, motion-and-performance, accessibility-implementation |
| **Hattie Cho** | `qa-test-engineer` | Evidence-first, cheerfully skeptical; "passed means I ran it" | rules-test-design, api-mocking-and-e2e, accessibility-audit, performance-and-visual-checks, release-gate-checklist |
| **Luna Ferreira** | `ui-designer` | Warm, taste-driven, light-obsessed; backs taste with tokens | glass-design-language, glass-css-and-fallbacks, design-tokens-and-theming, component-sourcing, visual-microinteractions |
| **Marcus Adeyemi** | `ux-designer` | Empathetic, ethical, accessibility-firm; "what does the player feel?" | journey-mapping, flows-and-onboarding, microinteraction-spec, accessibility-requirements, microcopy-and-trust, usability-testing-and-metrics |

Every agent also preloads the shared skills **handoff-format** and **approval-gates**. (Names and personalities are fictional personas for the agents; they are not real people.)

## Where things live

| What | Path |
|---|---|
| Agent definitions (what Claude Code loads) | `.claude/agents/<name>.md` |
| Skills (what Claude Code loads) | `.claude/skills/<skill>/SKILL.md` |
| Project protocol every agent reads | `CLAUDE.md` |
| Default agent + permission prompts | `.claude/settings.json` |
| Human-readable role specs | `agents/<name>/spec.md` |
| **Your knowledge for each agent** | `agents/<name>/knowledge/` (start with `index.md`) |
| Knowledge for the whole team | `agents/shared/knowledge/` |
| Durable agent-to-agent hand-off notes | `agents/shared/handoffs/` |
| Research | `docs/` |
| Change history | `agents/CHANGELOG.md` |
| Wiring check | `python3 scripts/validate-agents.py` |

### Adding knowledge to an agent
1. Put files in `agents/<name>/knowledge/` (for example `agents/game-logic-engineer/knowledge/house-rules.md`).
2. Add one line to that folder's `index.md`: `- house-rules.md — my preferred table rules`.
3. That's it. The agent reads `index.md` first at the start of every task and opens only what's relevant.
No secrets in these folders; they are committed to git.

## How the wiring works

```
You ──► Orchestrator (main session; tools: Agent(...9 specialists), Read, Write, Edit, Glob, Grep)
            │  delegates with full context (specialists don't see your chat)
            ├─► Meta · Architect · Netlify · Game Logic · API · Frontend · QA · UI · UX
            ◄─  each returns Result / Assumptions / Open questions / Next step
```
- **Hub and spoke.** Only the Orchestrator has the `Agent` tool. Per the Claude Code docs, an `Agent(name, …)` allowlist works only for an agent running as the main session; a subagent that had `Agent` could spawn anything. So specialists don't delegate.
- **Specialists "talk" through** the Orchestrator and through shared files: `docs/` (research), `docs/adr/` (decisions), `agents/shared/handoffs/` (notes).
- **Direct agent-to-agent messaging** would need Claude Code's *agent teams* feature, which I did not enable or verify. See https://code.claude.com/docs/en/agent-teams if you want that later.
- **Skills** listed in each agent's `skills:` field are injected in full at startup, so each agent has its playbooks without searching for them.
- **Memory:** every agent has `memory: project`, so it can save what it learns to `.claude/agent-memory/<name>/` across sessions. Your curated knowledge goes in the knowledge folders instead.

## Guardrails that are actually enforced
- Tool lists are explicit allowlists per agent. The Netlify Expert gets **read-only** Netlify tools only.
- `.claude/settings.json` forces a permission prompt on `git push` and Netlify deploy/API commands.
- `CLAUDE.md` states the phase gate (no app build yet) and approval gates; every agent's prompt repeats them.

## What is verified, and what is not
- **Verified:** all 10 agent files and 44 skills parse, every referenced skill exists, only the Orchestrator has `Agent`, the allowlist names real agents, every agent has its knowledge folder (`scripts/validate-agents.py` reports OK; `claude plugin validate .claude/agents` reports "Validation passed").
- **Not verified:** a live conversation with each agent. I did not run the agents in this session, so their real behavior (voice, delegation quality) is untested. After you try them, ask Wren to evaluate and tune them (skill `agent-evaluation`).
- **Netlify skills** contain starting knowledge from general training and instruct Priya to verify against current docs before recommending anything.
- **Names in skills** such as the `@react-bits` registry URL and library facts come from the sites as of 2026-12-01 (`docs/ui-ux-libraries-research.md`).

## Open decisions for you
1. Play money only? 2. Deck API vs local shoe. 3. 21st.dev paid plan or React Bits-first. 4. Sound in scope (default off). 5. Whether to push this work to `main` (currently on the session branch).
