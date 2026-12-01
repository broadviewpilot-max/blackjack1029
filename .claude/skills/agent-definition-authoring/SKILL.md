---
name: agent-definition-authoring
description: How to write or revise a Claude Code subagent file in .claude/agents/ with correct frontmatter, tools, skills, and a clear system prompt. Use when creating, changing, or auditing any agent definition.
---

# Agent definition authoring

Verify against https://code.claude.com/docs/en/sub-agents before relying on any field; fields change.

## File
`.claude/agents/<slug>.md`: YAML frontmatter, then the system prompt as Markdown.

## Frontmatter fields used on this team
- `name` (required, unique, no `:`, not starting with `-`) and `description` (required; says **when to delegate**).
- `tools`: an explicit allowlist. Omit and the agent inherits everything, including MCP tools; this team always lists tools explicitly.
- `skills`: names of skills to **preload** (full content injected at startup).
- `memory: project` (stores learnings in `.claude/agent-memory/<name>/`); `color`; optional `model`, `effort`, `maxTurns`.
- Field names are case-sensitive; unknown fields are silently ignored. Check with `claude --debug` if a field seems to do nothing.

## Rules for this team
- **Only the Orchestrator has `Agent`** (with an allowlist `Agent(a, b, c)`, which works only for the main-thread agent started via `claude --agent` or the `agent` setting).
- Never give deploy or write-capable Netlify tools; read-only tools only.
- Every agent preloads `handoff-format` and `approval-gates`.
- Do not list `Skill` in `tools`; use the `skills` field.

## System prompt checklist
1. Name and personality (voice, 2-3 traits). Personality never overrides accuracy or the gates.
2. Mission in one sentence.
3. How you work: numbered steps, including "read CLAUDE.md, your knowledge folder, shared knowledge, and relevant docs".
4. Hard rules: gates, phase gate, "never invent facts".
5. Knowledge folder path.

## After editing
Run `python3 scripts/validate-agents.py`. Subagents are re-read within seconds; the main-thread agent needs a new session.
