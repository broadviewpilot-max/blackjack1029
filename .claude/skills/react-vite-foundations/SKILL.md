---
name: react-vite-foundations
description: Structure a React + Vite + TypeScript + Tailwind app for this project: folders, state, wiring the engine and API client, storage, and build for Netlify. Use when planning or reviewing the app's code structure. The app is not to be scaffolded until the user says go.
---

# React + Vite foundations (plan only until the build is authorized)

## Proposed layout (the Architect confirms)
```
src/
  engine/        pure game logic (Game Logic Engineer), no React imports
  shoe/          ShoeProvider implementations: apiShoe.ts, localShoe.ts
  state/         useGame reducer hook; persistence adapter
  components/    UI components (glass primitives, table, card, controls)
  components/ui/ library-sourced components (React Bits / 21st.dev copies)
  styles/        tokens.css, glass.css
  a11y/          live-region announcer, focus helpers
  main.tsx, App.tsx
```

## Wiring
`UI event → dispatch(action) → useGame calls shoe.draw() when needed → engine.apply(state, action, cards) → render`. The engine is never async; the hook handles async draws and loading states.

## State
Start with `useReducer` plus context; no external store unless complexity demands it (the Architect decides). Keep state serializable for persistence.

## Persistence
`localStorage` for `deck_id`, bankroll, settings; wrap every access in try/catch and render correctly without it.

## Tooling
TypeScript strict; ESLint; Vitest for unit tests; Playwright for E2E (QA owns). Tailwind configured with the design tokens (UI Designer). `npx shadcn@latest` initialization is needed before adding registry components (see `ui-library-installation`).

## Netlify handoff
`npm run build` outputs `dist/`; Node version pinned; env vars prefixed `VITE_` are public; no secrets in the bundle.

## Quality gates
Type-check clean, lint clean, tests pass, bundle size reported, Lighthouse run on the preview.

## Phase gate
Until the user authorizes the build: produce the plan, estimates, and risks; do not create the project.
