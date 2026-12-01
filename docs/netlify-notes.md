# Netlify notes (first draft)

Author: Priya Raman (Netlify Expert). Date: 2026-12-01.
No account IDs, site IDs, or tokens belong in this file.

## Verification status

**docs.netlify.com and www.netlify.com were unreachable from this session** (DNS failure, host not in the session's allowed domains). The primary doc pages were therefore NOT fetched directly. Sources actually used:

- **Netlify's own read-only coding-context tool** (`get-netlify-coding-context`, topics `netlify-config` and `netlify-deploy`), which is rendered from the Netlify docs and cites the doc URLs below. Read 2026-12-01.
- A web search result snippet (2026-12-01) from Netlify docs and knowledge-base pages.

Label meaning: **[confirmed via Netlify coding-context tool, 2026-12-01]** = stated there, not re-read on the live docs page. **[unverified]** = not confirmed anywhere this session.

### Verified facts

| Claim | Status | Reference URL |
|---|---|---|
| `netlify.toml` at repo root; `[build]` keys `command`, `publish`; Node via `[build.environment] NODE_VERSION`; reserved var `NODE_VERSION` sets the build Node version | confirmed via coding-context tool, 2026-12-01 | https://docs.netlify.com/build/configure-builds/file-based-configuration/ |
| `netlify.toml` values override the Netlify UI settings | confirmed via coding-context tool, 2026-12-01 | same |
| `"$schema" = "https://open-api.netlify.com/netlify.schema.json"` as first line is supported and ignored at build | confirmed via coding-context tool, 2026-12-01 | same |
| `[[headers]]` with `for` and `[headers.values]`; `[[headers]]` and `[[redirects]]` are global, not per deploy context | confirmed via coding-context tool, 2026-12-01 | https://docs.netlify.com/manage/routing/headers/ |
| Headers apply only to files served from Netlify's store, not to proxied content or function responses | confirmed via coding-context tool, 2026-12-01 | same |
| Redirect rules: first match top-to-bottom wins; `_redirects` is processed before `netlify.toml` | confirmed via coding-context tool, 2026-12-01 | https://docs.netlify.com/manage/routing/redirects/overview/ |
| SPA fallback `/* /index.html 200` is needed for history/`pushState` client routing ("required for clean URLs") | confirmed via coding-context tool, 2026-12-01 | https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/ |
| `netlify.toml` env vars are NOT available to functions/edge functions at runtime; never put secrets in `VITE_` vars | confirmed via coding-context tool (org house rules), 2026-12-01 | n/a |
| Ways to create a deploy: Git continuous deployment (GitHub App/OAuth), CLI, drag and drop (https://app.netlify.com/drop), API (file digest or ZIP), build hooks, Deploy to Netlify button, Agent Runners | confirmed via coding-context tool, 2026-12-01 | https://docs.netlify.com/deploy/create-deploys/ |
| `netlify deploy` (draft) and `netlify deploy --prod` do NOT run the build command; drag-and-drop while logged in is the only manual path that builds | confirmed via coding-context tool, 2026-12-01 | same |
| Production deploys come from pushes to the production branch (often the default branch, `main`); Deploy Previews build for PRs; branch deploys need opt-in | confirmed via coding-context tool, 2026-12-01 | same |
| A failed deploy never publishes; previous deploy stays live. Team rule: fix forward (revert commit), do not use restore/publish APIs | confirmed via coding-context tool, 2026-12-01 | https://docs.netlify.com/resources/troubleshooting/fix-a-failed-deploy/ |
| Linking a site writes `.netlify/state.json`; add `.netlify` to `.gitignore` | confirmed via coding-context tool, 2026-12-01 | n/a |
| Secrets scanning fails a build if a secret-like value lands in build output | confirmed via coding-context tool, 2026-12-01 | https://docs.netlify.com/build/environment-variables/secrets-controller/ |
| Publish directory limit: 54,000 files per directory | confirmed via coding-context tool, 2026-12-01 | n/a |
| Deploys are auto-deleted after 30 days (90 on paid plans), except the published deploy and latest successful production/branch deploys | confirmed via coding-context tool, 2026-12-01 | https://docs.netlify.com/deploy/deploy-overview/ |
| Latest branch deploy can be indexed by search engines; Deploy Previews get `X-Robots-Tag: noindex` | confirmed via coding-context tool, 2026-12-01 | n/a |

### Unverified (do not rely on)

- **Free-plan numbers** (credits, bandwidth, build minutes): pricing page unreachable. Not quoted. Check https://www.netlify.com/pricing/ before promising capacity. The plan label the API returns for the user's team is `nf_team_dev`; what that means in limits is **[unverified]**.
- **Which Node versions Netlify currently supports** (Node 22 is the project's choice; a search snippet showed `NODE_VERSION = "24"` as an example, so 22 is very likely fine, but **[unverified]**). A build log line showing the Node version is the check.
- **How multiple matching `[[headers]]` rules merge** (for example `/*` plus `/assets/*`). Expected: values combine and the more specific path wins on conflicts, but **[unverified]**. Check with `curl -I` after the first deploy (checklist below).
- **CSP `style-src-attr`** browser support; not used.
- **Whether `deckofcardsapi.com` sends CORS headers**: unknown (see docs/deck-of-cards-api.md; research session could not call it). The CSP only permits the request; CORS is the server's decision. The app's local-deck fallback covers failure.

## Design decisions in `netlify.toml`

- **No SPA fallback.** Single screen, no client routes, so no `/* /index.html 200`. If Theo adds routes, add the rule (see snippet in "If routes are added" below). A catch-all rewrite would also hide real 404s.
- **No Functions.** The Deck API is called from the browser; fallback is a local deck. A proxy function is warranted only if the first live test shows a CORS block and the user wants the API path to work. That is new scope.
- **CSP**, exact value in `netlify.toml`:
  - `script-src 'self'`: Vite builds external hashed scripts; no inline scripts or eval. If a library injects inline scripts, the build/QA will show a console CSP violation; fix the library choice, do not add `'unsafe-inline'` to scripts.
  - `style-src 'self' 'unsafe-inline'`: Tailwind output is an external CSS file, but React `style` attributes (and some animation libraries) need inline styles. Cost: weaker style injection protection, scripts stay strict.
  - `connect-src 'self' https://deckofcardsapi.com`: the only external network call.
  - `img-src 'self' data:`: cards are CSS-drawn; `data:` covers inline SVG data URIs. Card images from deckofcardsapi.com are NOT allowed; if anyone uses them, `img-src` must add the origin.
  - `font-src 'self' data:`: system fonts assumed; bundled fonts work, Google Fonts would not (would need `fonts.googleapis.com` and `fonts.gstatic.com`).
  - `object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`: lock down plugins, base tag, form posts, framing. `X-Frame-Options: DENY` is kept as a legacy duplicate.
- **Caching**: `/assets/*` is immutable for a year (Vite fingerprints filenames); `/` and `/index.html` use `max-age=0, must-revalidate`. Assumes Vite's default `build.assetsDir` of `assets` (Theo must not change it).
- **Node**: `.nvmrc` = `22` and `NODE_VERSION = "22"` agree.
- **Forms/Blobs**: not used. The `forms: not enabled` state on the account is irrelevant.

### If routes are added later

```toml
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

## Account observations (read-only tools)

Kept out of this file on purpose; reported in the hand-off message only.

## Deploy options, ranked for this situation

All deploys need the user's approval relayed by the Orchestrator. The user's 2026-12-01 authorization covers the first draft only (push to `main` and deploy).

1. **Git-connected site from GitHub `main` (recommended).** Needs: a Netlify account (exists), the Netlify GitHub App authorized for the repo, and the repo's `main` branch containing the code. After linking, every push to `main` auto-builds; PRs get Deploy Previews. Reversible: unlink the repo or revert the commit (fix forward). No tokens in this session.

   Steps for the user (Netlify UI, one time):
   1. https://app.netlify.com > Add new project > Import an existing project > GitHub.
   2. Authorize the Netlify GitHub App for the repository `blackjack1029`.
   3. Production branch: `main`.
   4. Build command: `npm run build`. Publish directory: `dist`. (Both are also in `netlify.toml`, which overrides the UI.)
   5. Environment variables: none needed. Do not add any `VITE_` secrets.
   6. Pick a clear site name (optional), Deploy.
   7. After the first deploy, run the checklist below against the live URL.

   Note: the first push to `main` must happen first (user authorized this for the first draft), otherwise the site builds an empty branch.

2. **CLI (`netlify deploy --prod --dir=dist`)** needs `netlify login` (browser OAuth) or a personal access token in `NETLIFY_AUTH_TOKEN`, plus a linked or created site. Does not run the build: run `npm ci && npm run build` first. An agent session cannot do this unattended (no token, and deploy commands are gated by `.claude/settings.json`). If used on a Git-connected site, the next push to `main` replaces the manual deploy. Add `.netlify` to `.gitignore` when linking. Fallback only.

3. **Drag and drop** `dist/` onto https://app.netlify.com/drop. Needs the user's browser session and a locally built `dist/`. Fine as a quick one-off, but no continuous deploys. Fallback only.

4. **API / MCP.** The read-only Netlify tools available to specialists cannot deploy. Deploying via the API needs a write-capable token and is out of scope for this agent.

### What an agent session can do

- Read project, deploy, and request-log data with the read-only tools.
- Prepare config, build locally (`npm ci && npm run build`), and run local header/CSP checks.
- Cannot: link a repo, create a site, or deploy. The Orchestrator performs any approved deploy action itself; the one-time Git link in option 1 is a UI step for the user.

## Pre-deploy checklist (Orchestrator)

1. [ ] User approval for push to `main` and the deploy is on record (2026-12-01, first draft only).
2. [ ] Local clean build passes on Node 22: `npm ci && npm run build`; `dist/index.html` and `dist/assets/` exist.
3. [ ] `dist/assets/` is the assets folder (Vite default); no file named `_headers` or secrets in `dist/`.
4. [ ] `grep -r "VITE_" .env* ` shows no secrets; no `.env` file is committed; `.netlify` is in `.gitignore` if anyone linked a site.
5. [ ] `npm run preview` (or any static server of `dist/`) loaded with the CSP header: browser console shows no CSP violations, cards render, a hand can be played, Deck API call either succeeds or falls back cleanly. CSP only applies when served by Netlify or a server that sets it; a plain `vite preview` does not apply `netlify.toml`, so the first real check is on the Netlify URL.
6. [ ] QA signed off.
7. [ ] Push to `main` (approved) and confirm the Netlify build log shows Node 22, command `npm run build`, publish `dist`.
8. [ ] On the live URL: `curl -sI https://<site>.netlify.app/ | grep -i -E "content-security|x-frame|x-content-type|referrer|permissions|cache-control"` shows all headers; `curl -sI https://<site>.netlify.app/assets/<some hashed file>` shows `immutable`; `/` shows `max-age=0, must-revalidate`.
9. [ ] Open the live URL in a browser with devtools: no CSP errors; test the Deck API call (CORS result goes into docs/deck-of-cards-api.md).
10. [ ] If broken: fix forward by reverting the commit and pushing; a failed build never publishes, so the previous deploy stays live.
