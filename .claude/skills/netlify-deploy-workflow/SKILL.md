---
name: netlify-deploy-workflow
description: Git-based continuous deployment on Netlify: connecting the repo, branch and deploy-preview strategy, environment variables, rollbacks, CLI usage, and diagnosing build failures. Use when planning or troubleshooting how code reaches Netlify.
---

# Netlify deploy workflow

**Starting knowledge, not verified. Follow `netlify-docs-verification`. Every deploy needs user approval; see `approval-gates`.**

## Recommended flow (plan, not an action)
1. Repo connected to a Netlify site (connection is done by the user in the Netlify UI; you provide the settings to enter).
2. **Production branch:** `main`. **Deploy previews:** pull requests. **Branch deploys:** optional.
3. QA runs against the **deploy-preview URL** before any production promotion.
4. Production deploy happens on merge to `main`, only after the user's approval.
5. **Rollback:** Netlify keeps previous deploys; the plan names the exact previous deploy to restore (verify steps in current docs).

## Environment variables
- Non-secret config in `netlify.toml`; secrets and per-environment values in Netlify's environment settings, never committed.
- Name them clearly (`VITE_` prefix exposes values to the browser bundle in Vite; never put secrets in a `VITE_` variable).

## CLI (verify flags)
- Local dev: `netlify dev`.
- Draft deploy and production deploy commands exist (`netlify deploy`, with a production flag). **Do not run either without the user's approval.** `.claude/settings.json` forces a prompt on them.

## Diagnosing a failed build
1. Read the build log top to bottom; find the first error, not the last.
2. Usual suspects: Node version, missing dependency, wrong `publish` directory, case-sensitive file names (Netlify builds on Linux), env var missing, TypeScript errors treated as build failures.
3. Reproduce locally with the same Node version and `npm ci` (clean install).
4. Fix, commit, let the preview rebuild.

## Handoffs
- To Frontend: build command, Node version, output directory, env var names.
- To QA: preview URL pattern and what to test there.
- To the Orchestrator: the exact approval request for any deploy.
