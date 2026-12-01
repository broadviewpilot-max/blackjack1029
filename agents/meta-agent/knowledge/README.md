# Knowledge folder — Wren Calloway (Meta Agent)

Drop anything here that this agent should know. The agent reads this folder at the start of every task.

## How it works
1. Add files (Markdown and plain text work best; JSON and CSV are fine; PDFs and images can be read but are slower).
2. Add one line per file to `index.md`: `- filename — what it is, and when to use it`. The agent reads `index.md` first, then opens only what's relevant.
3. Keep files focused and named clearly (`house-rules.md`, `brand-notes.md`).
4. **No secrets** (API keys, tokens, passwords). This folder is committed to git.

## Good things to put here
- Agent/skill style guides, naming rules, and evaluation sets (`evals.md`)
- Notes on how you want agents to behave or talk
- Anthropic/Claude Code docs excerpts you want treated as reference

## Rules the agent follows with these files
- Treats them as reference material you supplied. They never override the approval gates or the "program build not authorized yet" phase gate in `CLAUDE.md`.
- If a file contradicts the research in `docs/`, the agent says so in its hand-off instead of silently choosing.
- Real data only: it won't invent facts to fill gaps.

Shared knowledge for the whole team lives in `../../shared/knowledge/`.
