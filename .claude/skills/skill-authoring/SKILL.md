---
name: skill-authoring
description: How to write a Claude Code skill (SKILL.md) that triggers correctly and stays small. Use when creating, splitting, or improving any skill in .claude/skills/.
---

# Skill authoring

Verify against https://code.claude.com/docs/en/skills before relying on a field.

## Layout
```
.claude/skills/<skill-name>/
  SKILL.md        required; under 500 lines
  reference.md    optional detail, loaded when needed
  examples.md     optional
  scripts/        optional helpers
```

## Frontmatter
- `name` (defaults to the folder name), `description` (**the trigger**: what it does and when to use it; key use case first; the listing truncates around 1,536 characters).
- Optional: `when_to_use`, `argument-hint`, `allowed-tools`, `disable-model-invocation`, `user-invocable`, `context: fork`.
- Never name a skill folder `synced` or `anthropic-skills`. Don't put `<` or `>` in the description.
- A skill with `disable-model-invocation: true` cannot be preloaded into an agent; this team doesn't use it.

## Writing a good skill
1. **One job per skill.** If you need "and", split it.
2. Description starts with the situation: "Use when ...".
3. Body: the procedure, decision rules, templates, and the **mistakes to avoid**. Prefer checklists and tables over prose.
4. Put long reference material in a supporting file and link it from `SKILL.md`.
5. State what is verified vs. unverified; never embed invented facts.
6. Preloaded skills cost context in every launch; keep each skill tight.

## Test
Ask a sample question that should trigger it, and one that should not. Run `python3 scripts/validate-agents.py`.
