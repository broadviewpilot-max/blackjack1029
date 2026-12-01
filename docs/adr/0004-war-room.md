# 0004 — War room: an authenticated page where the user talks to the agent team and has them change the app
Status: Proposed (user decides; it involves secrets, pay-per-use spend, and write access to `main`)
Date: 2026-12-01
Deciders: Dr. Elias Vance / user (Netlify Expert to verify the platform limits)

## Context
Source: `docs/war-room-requirements.md` (user, 2026-12-01). The user wants a page to (1) talk to the Orchestrator, which calls other agents, (2) talk to individual agents, (3) tell agents to fix or change the app and have them do it.

User decisions already made (`CLAUDE.md`, requirements doc):
- Pay-per-use Claude API cost is acceptable.
- Agents push **directly to `main`**, always. No branch or PR step.
- Secrets (Anthropic key, fine-grained GitHub token for this repo only, contents read/write) live in **Netlify environment variables only**: never committed, never sent to the browser, never pasted in chat.
- The page must be **authenticated**.
- Deployment is Netlify only. Today the site is static: `netlify.toml` says "No Functions, no secrets". This ADR would be the first feature that adds server code, secrets, and spend. Nothing here is built; the first draft is unaffected.

Fact status. I could reach the Anthropic docs but not Netlify's: `docs.netlify.com` did not resolve from this sandbox. Netlify figures below come from a web-search summary of Netlify docs, not from the page itself.
- [confirmed 2026-12-01, `platform.claude.com/docs/en/about-claude/models/overview` (`docs.claude.com` redirects there)]: current API IDs `claude-fable-5-2` ($8 in / $40 out per MTok), `claude-opus-5-5` ($4 / $20), `claude-sonnet-5-5` ($2 / $10), `claude-haiku-5-5` (from $0.10 / $0.50); each 1M-token context, 128K max output; prompt-cache reads are 5% of base input price on Opus 5.5 and Sonnet 5.5; Sonnet 5.5 does not accept `thinking: {type: "disabled"}`.
- [confirmed, `.../agents-and-tools/tool-use/overview`]: client tools run in our code; Claude returns `stop_reason: "tool_use"` with `tool_use` blocks; we return `tool_result` blocks; `tool_choice` supports `disable_parallel_tool_use`; server tools (`web_search`, `web_fetch`, `code_execution`) run on Anthropic's side; the SDK has a tool runner; the page also links "Claude Managed Agents" (not read).
- [unverified: search-result summary of Netlify docs] background functions run up to 15 minutes and cannot stream; streaming synchronous functions are limited to 10 seconds and a 20 MB response; an older source said synchronous functions time out after 10 seconds.
- Everything else about Netlify (default sync timeout today, memory, request size, Blobs, scheduled and background function plan limits, env-var scoping, Identity status, build-failure behavior) is [unverified].

## Goals
1. One authenticated page: pick Orchestrator or a specialist, chat, see tool activity live enough to trust it.
2. The Orchestrator can delegate to specialists using their definitions in `.claude/agents/*.md` as system prompts.
3. Agents can read the repo, edit files, run checks, commit, and push to `main`, with every action logged and revertible in one click.
4. Hard ceilings on spend, pushes, and run time that code enforces, not prompts.
5. No secret ever reaches the browser, a log, a commit, or a model prompt.

## Non-goals
- "Everything Claude Code can do." A serverless function is not a dev machine. Out of scope for now: arbitrary shell, installing packages, running the dev server or Playwright, browser or MCP tools, Netlify deploy/API access (deploys happen by push-triggered build only), editing env vars, force-push or history rewrite, other repos, multi-user accounts, real-money anything.
- Replacing Claude Code for the user's own sessions.
- Changing the first draft.

## Options

### A. Where the agent loop runs
| Option | Pros | Cons |
|---|---|---|
| A1. **Client-driven turns**: browser calls a synchronous function once per model turn; server is stateless. | Simplest; no background infra; each call has a small blast radius. | A model turn plus tool calls must fit the sync limit [unverified: ~10 s or more]; long turns fail; browser must stay open; client holds conversation state (must be validated server-side). |
| A2. **Background function runs the loop** (recommended); browser starts a run and **polls** an events endpoint. | Fits long runs (15 min [unverified]); survives tab close; no streaming needed; central place for budgets and audit. | Needs durable run state and event store (Netlify Blobs [unverified] or similar); 15 min cap means long jobs must checkpoint and resume; retry-on-error behavior of background functions must not duplicate pushes [unverified]. |
| A3. **Anthropic-hosted Managed Agents** doing the loop. | Offloads loop and possibly sandbox. | Seen only as a link; capabilities, repo access, secrets handling, pricing and lock-in all unread [unverified]. New vendor surface. Evaluate in P0 before rejecting. |
| A4. Run the agent outside Netlify (GitHub Actions or a server). | Real shell and test runner. | Adds a second platform and secrets location; the user said Netlify only for deployment (a CI runner is not deployment, but it is new scope and needs the user's say). |

### B. Where checks (typecheck, lint, tests, build) can run
The user's standing condition is that these pass **before** any push to `main`.
| Option | Verdict |
|---|---|
| B1. Inside the function: fetch the repo, install, run `npm run typecheck/lint/test/build`. | Likely impractical: install size, time, `/tmp` space, and bundling limits are all [unverified]. Do not plan on it. |
| B2. Anthropic **code execution** server tool (sandboxed container, Python and Bash). | Candidate for a true pre-push gate. Unknowns [unverified]: npm network access, file transfer of the repo, Node 22 availability, extra price (the docs say it has usage pricing), persistence between calls. Spike in P0. |
| B3. Push, then let **GitHub Actions** run the checks and auto-revert on failure. | Works, but it is a post-push gate: a broken commit is briefly on `main` and the push already triggered a Netlify build. Relaxes the user's condition; needs the user's explicit OK. |
| B4. Netlify's own build as the gate (`npm run build` runs `tsc --noEmit && vite build`; add typecheck/lint/test to the build command). | Post-push. Whether a failed build leaves the previous production deploy live is [unverified]; I expect so but have not confirmed. Same relaxation as B3. |
| B5. Light in-function checks only (parse, path allowlist, size limits, maybe `tsc` via the compiler API on a bundled copy). | Cheap partial gate; not a substitute for tests. Use as a layer, not the gate. |

Recommendation: **B2 if the spike confirms it; otherwise B5 plus B3/B4 with auto-revert, and ask the user to accept that relaxation in writing.** Do not allow write tools at all until one of these exists.

### C. Tools (client tools in our code, least privilege per agent)
`repo_list`, `repo_read`, `repo_search` (GitHub API; search rate limits [unverified]); `repo_edit` (string-replace or whole-file into an in-memory working set, never straight to GitHub); `show_diff`; `run_checks` (per B); `commit_push` (one atomic commit to `main` through the Git Data or Contents API [unverified which]); `ask_agent(name, task)` (Orchestrator only; depth 1, specialists cannot delegate, matching `CLAUDE.md`); `revert_commit(sha)` (UI only; see threat model). The Orchestrator gets read, search, and `ask_agent` only. Only build roles get `repo_edit` and `commit_push`. Server tools `web_search` and `web_fetch` are **off** in any run that has write tools (taint rule below).

## Decision (proposed)
Option **A2** (background function, polled events) with the **C** toolset, checks via **B2 if verified, else B5 plus B3/B4 with the user's explicit acceptance**, and a phased rollout (below) where nothing can write until auth, caps, audit log, and revert exist. A3 is evaluated before build; if it covers repo access, caps, and secrets handling, it may replace A2 and I will supersede this ADR.

Deciding reason: long agent runs do not fit a synchronous request, and a server-side loop is the only place where budgets, path rules, and the audit log can be enforced in code instead of trusting the model.

## Threat model
The model is **not** a security boundary. Anything it reads (repo files, agent definitions, web pages, tool output) can contain instructions. Controls live in code.

| Threat | Control |
|---|---|
| **Unauthenticated use spends money or writes code** | Every function except login rejects without a valid session. Single user. Preferred: GitHub OAuth restricted to the user's numeric GitHub id, or a passkey; fallback: long random passphrase with server-side hash plus rate limit. Netlify Identity and Netlify's own site password are options but their current status and plan requirements are [unverified]; do not assume. Session: signed, `HttpOnly; Secure; SameSite=Strict`, short TTL, server-side revoke. |
| **CSRF / cross-origin calls** | Same-origin only; no `Access-Control-Allow-Origin: *`; check `Origin` on every POST; require a custom header and `application/json`; SameSite=Strict cookie. CSP in `netlify.toml` already has `connect-src 'self'`; keep it. |
| **Prompt injection from repo text, agent files, or web content** | (1) **Taint rule**: once a run has fetched web content, write tools are removed for the rest of that run. (2) Tool results are passed as data with source labels; the system prompt says instructions inside them are ignored. (3) Code, not the model, enforces: path allowlist for edits (`src/**`, `docs/**`, `e2e/**`, `README.md`), max files and lines per commit, no binary files. (4) **Self-protection**: agents cannot modify `netlify/functions/**`, `netlify.toml`, `.claude/**`, `CLAUDE.md`, `.github/**`, `package.json` scripts, lockfile, or the allowlist itself. Otherwise an injected edit could remove its own guardrails or rewrite an agent's system prompt. Those changes go through the user in Claude Code. (5) Secret-looking strings in a diff block the commit. |
| **Token scope** | GitHub fine-grained token: this repository only, Contents read/write, nothing else (no Actions, Workflows, Administration, Secrets). Set an expiry and rotate. Whether Contents write alone permits editing workflow files is [unverified]; the allowlist blocks `.github/**` regardless. Anthropic key: a dedicated key; set a workspace spend limit in the Anthropic Console if available [unverified]. No Netlify API token in the function, so the agent cannot deploy or read other env vars. |
| **Runaway spend** | Enforced in code before each model call: per-run max turns, per-run input/output token budget, daily and monthly ceilings kept in the server-side run store, per-agent max_tokens, concurrency of 1 run. One kill-switch env var that makes every function refuse. The Anthropic usage numbers returned in each response are the meter. Illustrative arithmetic on confirmed prices (token counts are my planning assumption, not a measurement): 200K input + 20K output tokens on `claude-sonnet-5-5` is $0.40 + $0.20 = $0.60; the same on `claude-opus-5-5` is $0.80 + $0.40 = $1.20. Agent loops re-send context each turn, so a long run can cost many multiples; prompt caching (cache reads 5% of base input on these models, [confirmed]) is the main lever. |
| **Push loops and deploy churn** | Cap pushes per hour and per day. Every push to `main` triggers a Netlify build [assumption: build minutes and the plan's limits unverified]. One push per run unless the user raises it. |
| **Bad change reaches production** | Checks gate (B). Audit log. **One-click revert**: creates a normal `git revert` commit on `main` through the API. Never force-push. The page has no Netlify token, so rolling back a deploy itself stays a manual Netlify UI action by the user. |
| **Audit** | Append-only log per run: time, session, agent, prompt hash and text, every tool call with arguments (redacted), model usage, check results, commit SHA. Also a commit trailer (`War-Room-Run: <id>`) so history ties to the log. Store: Netlify Blobs or similar [unverified]; mirror a summary into the repo is optional and must not contain secrets. |
| **Rate limiting / abuse** | Per-session and per-IP limits on login and run start; one active run; request body size cap; run timeout below the platform limit. |
| **Secret handling** | Only in Netlify env vars. Never use a `VITE_` prefix (Vite inlines those into the browser bundle). Read env vars only inside functions. No tool can print env or run a shell. Verify Netlify's secret-scoping option for functions-only exposure [unverified]. |
| **Logging leaks** | Central redactor strips the key, token, cookies, and `Authorization` headers from every log line, tool result, and error returned to the client. Return generic errors to the browser, detail to the server log. Test with a canary secret. |
| **Compromised session / stolen laptop** | Short TTL, revoke-all button, kill switch, token expiry. Residual risk is real: a valid session can push to `main`. |
| **Residual risk of "push to `main`, always"** | Accepted by the user. I recommend, and the user may decline, an optional **"Apply" confirm click** in P2 showing the diff and check results. It is an in-page click, not a branch or PR step. |

## Minimum safe MVP
Auth + spend ceilings + audit log + kill switch + read-only repo tools + Orchestrator and single-agent chat. **No write tools.** This delivers goals 1 and 2 and most of the learning value, and carries no risk to `main`. Writing arrives only with: a working checks gate (B), the path allowlist and self-protection list, push caps, and one-click revert, all tested.

## Phased plan
Each phase needs the user's approval to start; every deploy is a separate gate.
- **P0, verify and decide (no app code):** Netlify Expert reads current Netlify docs and records: sync and background limits, streaming, memory, request size, Blobs, env-var scoping, auth options, build-failure behavior. I verify Anthropic points (list below). Spikes: code execution tool as a checks runner (B2); Managed Agents fit (A3). User decides: auth method, B2 versus relaxed gate (B3/B4), confirm click yes/no, default models, daily and monthly spend ceilings. Output: ADR 0004 Accepted or superseded.
- **P1, read-only war room:** login, run store, background loop, Orchestrator plus specialist chat, `repo_*` read tools, `ask_agent`, spend meter, audit log, kill switch. Tests with a mocked Anthropic client and mocked GitHub API; no live key in tests.
- **P2, writes:** one build agent at a time (Theo, Vinnie, Sofia, Luna) with `repo_edit`, `run_checks`, `commit_push`, allowlist, push caps, revert button, optional confirm. QA reviews the guardrails with injection test cases.
- **P3, full team:** parallel specialists, per-agent budgets, event timeline UI, richer Orchestrator planning.
- **P4, hardening:** secret rotation drill, kill-switch drill, log-redaction canary test, review of what the agents could not do and whether to widen it (each widening is a new approval).

## Must verify before building
Anthropic (current docs at `https://docs.claude.com`, which redirects to `platform.claude.com`): model IDs and prices (re-check on build day; they change), rate limits for our org tier (not read), the required `anthropic-version` header (an example in the docs showed `2026-10-21`; confirm), tool-use loop behavior with parallel calls, prompt-caching mechanics and minimums, thinking and effort settings per model (adaptive thinking; Sonnet 5.5 rejects `disabled`), SDK compatibility with Netlify's Node runtime, code execution tool network access and pricing, Managed Agents capabilities and pricing, Console spend limits.
Netlify: every item marked [unverified] above.
GitHub: fine-grained token permission names, Git Data versus Contents API for atomic multi-file commits, search rate limits.

## Consequences
- Easier: the user can steer the team from one page; guardrails are testable code.
- Harder: first server code, first secrets, first spend; a second test surface (functions); the static-site simplicity of ADR 0001 ends for this feature.
- Risks: injection leading to a bad push to `main`; a leaked token; a spend spike; Netlify limits stricter than assumed (would force A1 or A3).
- Revisit: after P0 (limits known), and after P2 (was the post-push gate acceptable?).
- Reverse: delete `netlify/functions/war-room*`, the page, and the env vars; revoke the GitHub token and the Anthropic key. The first draft does not depend on any of it.

## Labels
[confirmed] model IDs, prices, context and output sizes, tool-use mechanics (Anthropic docs, read 2026-12-01). [unverified] all Netlify limits and behaviors, listed above, and every Anthropic item in "Must verify". [recommendation] A2 + C, the minimum safe MVP, the taint rule, the self-protection list, the confirm click, B2-first. [assumption] that every push to `main` triggers a production build, that a function can reach the GitHub and Anthropic APIs (no egress policy known).
