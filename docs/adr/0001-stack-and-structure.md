# 0001 — Stack, versions, and source layout
Status: Proposed (first-draft build authorized 2026-12-01; user has not reviewed this ADR)
Date: 2026-12-01
Deciders: Dr. Elias Vance (Solutions Architect) / user

## Context
Constraints: Netlify only; static site; play money; first draft; Node 22 requested; Playwright is preinstalled in the sandbox. UI research (`docs/ui-ux-libraries-research.md`) says React Bits and 21st.dev are React + TypeScript + Tailwind, installed by shadcn CLI.

Version check, 2026-12-01. I had no shell, so I read the npm registry over HTTP (`registry.npmjs.org/<pkg>/latest`, summarized by the fetch tool), not `npm view`. Treat as [confirmed] to the registry but re-run `npm view <pkg> version` at scaffold time.

| Package | Latest stable | Engines / peer constraint seen |
|---|---|---|
| react, react-dom | 19.3.1 | none |
| vite | 8.4.0 | node ^20.19 or >=22.12 |
| @vitejs/plugin-react | 6.3.0 | node ^20.19 or >=22.12; peer vite ^8 |
| typescript | 7.0.2 (`latest`) | see below |
| tailwindcss | 4.3.5 | n/a |
| @tailwindcss/vite | 4.3.5 | peer vite ^5.2 to ^8 |
| vitest | 5.1.2 | node ^22.12 or ^24 or >=26; peer vite ^6.4 / ^7 / ^8 |
| playwright, @playwright/test | 1.65.2 | n/a |
| eslint | 10.16.0 | node ^20.19 or ^22.13 or >=24 |
| typescript-eslint | 8.74.0 | peer typescript >=4.8.4 **<6.1.0**; eslint 8.57 / 9 / 10 |

Findings that change the plan:
1. `typescript@latest` is 7.0.2, but `typescript-eslint` 8.74.0 only accepts TypeScript below 6.1.0. Installing `latest` would fail peer resolution or force `--legacy-peer-deps`. TypeScript 6.0.2 and 6.0.3 exist on the registry (checked directly); I did not find a newer 6.x.
2. Vitest 5 needs Node 22.12 or later and ESLint 10 needs 22.13 or later. Node 22 works only at 22.13 or later.
3. Vite 8, plugin-react 6, and Vitest 5 line up on Vite 8 by peer ranges.

## Options
Tailwind major version:
1. **v4** (`@tailwindcss/vite` plugin, `@import "tailwindcss"` in CSS, theme via `@theme`, no `tailwind.config.js`, no PostCSS or autoprefixer step). Pros: current line (4.3.5), fewest config files, plugin peer range covers Vite 8. Cons: targets modern browsers only (Tailwind documents Safari 16.4+, Chrome 111+, Firefox 128+; [assumption], not re-verified today); fewer copy-paste v3 snippets online.
2. **v3** (`tailwind.config.js`, `postcss.config.js`, `autoprefixer`, `@tailwind base/components/utilities`). Pros: older snippets match. Cons: legacy line, more files, version is not in this check so its Vite 8 behavior is unknown.

TypeScript:
1. Pin `~6.0.3`. Works with typescript-eslint. Cost: one major behind `latest`.
2. Use 7.0.2 and drop lint. Rejected: lint is a required script.

## Decision
- **Tailwind v4** with `@tailwindcss/vite`. Deciding reason: the plugin's peer range explicitly includes Vite 8, so install is reliable; v3 offers nothing the glass UI needs. Glass is custom CSS (`backdrop-filter`) in both.
- **TypeScript pinned to `~6.0.3`** until typescript-eslint's peer range admits 7.x. Revisit at the next dependency refresh.
- Stack: React 19 + Vite 8 + TypeScript (strict) + Tailwind 4 + Vitest 5 + Playwright test. npm, committed `package-lock.json`, `npm ci` in Netlify.
- **Node 22**, declared as `engines.node: ">=22.13"`, `.nvmrc` containing `22`, and `NODE_VERSION = "22"` in `netlify.toml` (Netlify honoring `.nvmrc` / `NODE_VERSION` is [assumption]; Theo confirms against Netlify docs).
- **shadcn CLI**: not initialized by default. Add `components.json` and `src/lib/utils.ts` (`cn` from clsx + tailwind-merge) only when the UI Designer adopts a registry component. The `@/` alias to `src/` is configured from day one so that works without rework.
- Vitest runs in the `node` environment (engine and shoe are DOM-free). Add jsdom only if component tests are written.
- Playwright: `@playwright/test` against `vite preview`. The sandbox's preinstalled browser build may not match 1.65.2 [unknown]. Theo must not run `playwright install`; match the devDependency to the installed version if browser launch fails.

### Scripts (package.json)
| Script | Command |
|---|---|
| dev | `vite` |
| build | `tsc --noEmit && vite build` |
| preview | `vite preview` |
| test | `vitest run` |
| typecheck | `tsc --noEmit` |
| lint | `eslint .` |
| e2e | `playwright test` |

### Layout under src/ (ownership detail in `docs/architecture.md`)
```
src/
  main.tsx  App.tsx            Theo
  types.ts                     shared contract, verbatim from docs/architecture.md (Theo writes)
  config/rules.ts              DEFAULT_RULES (Theo, verbatim)
  engine/                      Vinnie  (pure, no DOM, no network)
  shoe/                        Sofia   (adapters: API shoe, local shoe, fallback wrapper)
  styles/                      Luna    (index.css, glass, motion, card art CSS)
  components/                  Theo    (components/ui/ for adopted registry code)
  hooks/                       Theo    (useGame, useShoe)
  persistence/                 Theo
  lib/                         Theo
e2e/                           QA smoke spec
```
Tests sit next to their module as `*.test.ts`.

## Consequences
- Easier: fewer config files; typecheck, lint, and build gate each other.
- Harder: TS pin is a deliberate lag; the first dependency refresh must re-check typescript-eslint.
- Risks: Tailwind 4 browser floor excludes old browsers (acceptable for a glass UI); shadcn CLI and React Bits support for Tailwind 4 is [assumption] (React Bits advertises TS-TW flavors; not tested here).
- Reverse: Tailwind v3 downgrade touches `vite.config.ts`, one CSS file, and two new config files.

## Labels
Versions and peer ranges: [confirmed] via registry HTTP, 2026-12-01. Tailwind browser floor, Netlify `.nvmrc` behavior, shadcn compatibility: [assumption]. TS 6.0.x compile behavior with Vite 8: [not run] (no shell).
