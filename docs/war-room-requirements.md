# War room — requirements (from the user, 2026-12-01)

Status: requirements only; design and build start after the first draft is deployed.

## What the user asked for
A page in the app where the user can:
1. Talk to the **Orchestrator**, which calls the other agents as needed (a "war room" where agents discuss).
2. Talk to **individual agents** directly on the same page.
3. Tell the agents to **fix or change the app**, and have them do it. "Anything I can do from within Claude, I want to do from that page."

## Decisions
- **Claude API costs:** pay-per-use is acceptable.
- **Git:** agents push **directly to `main`** (always). No branch/PR approval step.
- **Secrets:** an Anthropic API key and a fine-grained GitHub token (this repository only; contents read/write) live in Netlify environment variables. They are never committed, never sent to the browser, never pasted in chat.

## Constraints and risks to design for (Architect + Netlify Expert)
- The page must be **authenticated** before it can spend API credits or change code. Options to verify against current docs.
- Netlify serverless functions have time limits [unverified]; long agent runs may need background functions or streaming. Verify.
- Because every push to `main` can trigger a production deploy: run typecheck, lint, tests, and build before pushing; keep an audit log of every agent action and push; provide one-click revert; rate-limit and cap API spend; restrict the GitHub token to this repo.
- "Everything Claude does" is not literally possible inside a serverless function; define the supported tool set (read repo, edit files, run checks, commit, push) and say what is out of scope.
- Prompt-injection: agent input may include repo text or web content; tools that write or push must not be steerable by untrusted text.

## Deliverables (when started)
ADR 0004 (architecture + threat model), verified Netlify limits, then a build plan.
