#!/usr/bin/env python3
"""Validate the agent team wiring. Run from the repo root: python3 scripts/validate-agents.py

Checks:
- every .claude/agents/*.md has frontmatter with name + description, and the name is valid
- every skill listed in an agent's `skills:` exists as .claude/skills/<name>/SKILL.md
- every skill has a description and a body, and SKILL.md is under 500 lines
- only the orchestrator has the Agent tool, and its allowlist names real agents
- each agent has agents/<name>/spec.md and agents/<name>/knowledge/{README.md,index.md}
- every skill is used by at least one agent (warns if orphaned)
Exit code 0 = OK, 1 = problems found.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AGENTS_DIR = ROOT / ".claude" / "agents"
SKILLS_DIR = ROOT / ".claude" / "skills"
problems, warnings = [], []


def parse_frontmatter(text):
    """Minimal YAML subset: scalars and `key:` followed by `- item` lists."""
    if not text.startswith("---\n"):
        return None, text
    end = text.find("\n---", 4)
    if end == -1:
        return None, text
    block, body = text[4:end], text[end + 4:]
    data, key = {}, None
    for line in block.splitlines():
        if re.match(r"^\s+-\s+", line) and key:
            data.setdefault(key, []).append(re.sub(r"^\s+-\s+", "", line).strip())
        elif ":" in line and not line.startswith(" "):
            k, v = line.split(":", 1)
            key, v = k.strip(), v.strip()
            data[key] = v if v else []
    return data, body


agents = {}
for f in sorted(AGENTS_DIR.glob("*.md")):
    fm, body = parse_frontmatter(f.read_text())
    if not fm:
        problems.append(f"{f.name}: missing or unparsable frontmatter")
        continue
    name = fm.get("name", "")
    if not name or name.startswith("-") or ":" in name or len(name) > 256:
        problems.append(f"{f.name}: invalid name {name!r}")
    if not fm.get("description"):
        problems.append(f"{f.name}: missing description")
    if not body.strip():
        problems.append(f"{f.name}: empty system prompt")
    agents[name] = (f, fm)

names = set(agents)
used_skills = set()
for name, (f, fm) in agents.items():
    for s in fm.get("skills", []) or []:
        used_skills.add(s)
        if not (SKILLS_DIR / s / "SKILL.md").exists():
            problems.append(f"{f.name}: skill '{s}' not found in .claude/skills/")
    tools = fm.get("tools", "")
    tools = ", ".join(tools) if isinstance(tools, list) else tools
    has_agent_tool = re.search(r"(^|,\s*)Agent(\(|,|$)", tools) is not None
    if name == "orchestrator":
        if not has_agent_tool:
            problems.append("orchestrator: must have the Agent tool")
        m = re.search(r"Agent\(([^)]*)\)", tools)
        if m:
            for t in [x.strip() for x in m.group(1).split(",") if x.strip()]:
                if t not in names:
                    problems.append(f"orchestrator: Agent allowlist names unknown agent '{t}'")
            missing = names - {"orchestrator"} - {x.strip() for x in m.group(1).split(",")}
            for t in sorted(missing):
                warnings.append(f"orchestrator cannot spawn '{t}' (not in Agent allowlist)")
        else:
            warnings.append("orchestrator: Agent has no allowlist (can spawn any subagent)")
    elif has_agent_tool:
        problems.append(f"{name}: only the orchestrator may have the Agent tool")
    if not tools:
        problems.append(f"{name}: no explicit tools list (would inherit everything)")
    for p in ("spec.md", "knowledge/README.md", "knowledge/index.md"):
        if not (ROOT / "agents" / name / p).exists():
            problems.append(f"{name}: missing agents/{name}/{p}")

skill_count = 0
for d in sorted(p for p in SKILLS_DIR.iterdir() if p.is_dir()):
    skill_count += 1
    f = d / "SKILL.md"
    if not f.exists():
        problems.append(f"skill {d.name}: missing SKILL.md")
        continue
    text = f.read_text()
    fm, body = parse_frontmatter(text)
    if not fm:
        problems.append(f"skill {d.name}: missing or unparsable frontmatter")
        continue
    if fm.get("name") and fm["name"] != d.name:
        problems.append(f"skill {d.name}: frontmatter name {fm['name']!r} != folder name")
    desc = fm.get("description", "")
    if not desc:
        problems.append(f"skill {d.name}: missing description")
    if len(desc) > 1536:
        problems.append(f"skill {d.name}: description over 1,536 characters")
    if "<" in desc or ">" in desc:
        warnings.append(f"skill {d.name}: angle brackets in description")
    if not body.strip():
        problems.append(f"skill {d.name}: empty body")
    if text.count("\n") > 500:
        problems.append(f"skill {d.name}: over 500 lines")
    if d.name not in used_skills:
        warnings.append(f"skill {d.name}: not preloaded by any agent")

print(f"agents: {len(agents)}   skills: {skill_count}")
for w in warnings:
    print("WARN  ", w)
for p in problems:
    print("ERROR ", p)
if problems:
    sys.exit(1)
print("OK: wiring valid")
