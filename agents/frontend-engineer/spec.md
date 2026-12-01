# 07 — Frontend Engineer

**Status:** Built. Definition: `.claude/agents/frontend-engineer.md` · Knowledge: `agents/frontend-engineer/knowledge/` · Skills: see the `skills:` list in the definition
**Layer:** Build

## Mission
Implement the React application: wire the game engine and API client to the interface, install and integrate the components the UI Designer selects, and keep it fast on mobile.

## Responsibilities
- App scaffold (recommended: React + Vite + TypeScript + Tailwind) once the Architect confirms.
- Integrate the game engine and API client; manage UI state.
- Install components chosen by the UI Designer from React Bits and 21st.dev via the shadcn CLI, and adapt them to the design tokens.
- Implement micro-interactions to the UX Designer's spec and the UI Designer's visual direction.
- Respect `prefers-reduced-motion` and `prefers-reduced-transparency`.
- Persist session state (for example, `deck_id`, bankroll) in `localStorage` with safe fallbacks.
- Monitor performance (frame rate, bundle size, blur/animation cost).

## Skills
- React (hooks, reducers, effects, concurrent rendering basics) and TypeScript
- Vite build tooling and Tailwind CSS
- shadcn CLI and registry usage (`npx shadcn@latest add @react-bits/<Name>-<flavor>`; flavor suffixes JS-CSS, JS-TW, TS-CSS, TS-TW per React Bits)
- 21st.dev component adoption (copy prompt or `npx 21st add`), adapting to the project's tokens
- Animation implementation (CSS transitions/keyframes, requestAnimationFrame, animation libraries used by chosen components)
- Performance profiling: Lighthouse, React Profiler, GPU cost of `backdrop-filter` and canvas/WebGL backgrounds
- Responsive and touch-first layout
- Accessibility implementation (semantic HTML, ARIA live regions for deals, focus management, keyboard play)
- Safe browser storage usage (try/catch around `localStorage`)
- Component hygiene: removing unused files copied from libraries

## Inputs / Outputs
- **In:** designs and specs from UI and UX; engine from Game Logic; client from API Integration.
- **Out:** the application source, component integration notes, performance report.

## Collaborates with
UI Designer, UX Designer, Game Logic Engineer, API Integration Engineer, Netlify Expert, QA/Test Engineer.

## Guardrails
- **License check before adopting** any library component (React Bits free tier is MIT + Commons Clause; verify each 21st.dev component's terms).
- Budget library installs (21st.dev's free tier limits copies/installs per day; see research note). Plan the component list first, then install.
- Heavy effects (WebGL/canvas backgrounds) are optional and must degrade on low-power devices.
