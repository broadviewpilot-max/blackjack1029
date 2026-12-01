# Component ledger

Owner: Luna Ferreira (UI Designer). Last updated 2026-12-01.

## First draft: no third-party UI components adopted

Every surface, control, chip, card, switch, badge and overlay is custom CSS in `src/styles/` plus React in `src/components/`.
No React Bits component, no 21st.dev component (so no 21st.dev install was spent), no shadcn component, no icon or animation library.
The suit shapes, badge icons and card backs are inline SVG data-URI masks inside `src/styles/cards.css` and `src/styles/glass.css`.
The shadcn-style variable aliases in `src/styles/tokens.css` are unused placeholders for a future adoption.

Candidates from `docs/ui/component-shortlist.md` remain **not adopted**. Adoption of any of them is post-first-draft scope and needs a fresh license check (React Bits: MIT + Commons Clause per `docs/ui-ux-libraries-research.md`; 21st.dev: per-component licenses unverified, so do not adopt without reading the component page).

## Dependencies (from `package.json`; versions and licenses read from `node_modules/<pkg>/package.json` on 2026-12-01)

Runtime (`dependencies`):

| Package | Installed | License |
|---|---|---|
| react | 19.3.1 | MIT |
| react-dom | 19.3.1 | MIT |

Build, test and lint (`devDependencies`; none ships in the production bundle):

| Package | Installed | License |
|---|---|---|
| @eslint/js | 10.0.1 | MIT |
| @playwright/test | 1.65.2 | Apache-2.0 |
| @tailwindcss/vite | 4.3.5 | MIT |
| @testing-library/dom | 10.4.2 | MIT |
| @testing-library/react | 16.3.3 | MIT |
| @types/node | 26.6.11 | MIT |
| @types/react | 19.3.3 | MIT |
| @types/react-dom | 19.3.0 | MIT |
| @vitejs/plugin-react | 6.3.0 | MIT |
| eslint | 10.16.0 | MIT |
| eslint-plugin-react-hooks | 7.1.1 | MIT |
| globals | 17.15.0 | MIT |
| jsdom | 31.0.1 | MIT |
| tailwindcss | 4.3.5 | MIT |
| typescript | 6.0.3 | Apache-2.0 |
| typescript-eslint | 8.74.0 | MIT |
| vite | 8.4.0 | MIT |
| vitest | 5.1.2 | MIT |

Only the `license` field of each direct dependency was read. Transitive dependencies were not audited.

## Fonts and assets

System font stack only (`--font-ui` in `src/styles/tokens.css`); no webfont files, no image assets, no third-party CDN.
