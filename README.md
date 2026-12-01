# blackjack1029

Play-money blackjack. React 19, Vite 8, TypeScript (strict), Tailwind 4. No real wagering.

## Develop

Requires Node >= 22.13.

```
npm ci            # install
npm run dev       # dev server (http://localhost:5173)
npm run build     # typecheck + production build into dist/
npm run preview   # serve dist/ (http://localhost:4173)
npm test          # vitest: engine, shoe, state/store, components (jsdom)
npm run typecheck # tsc --noEmit
npm run lint      # eslint
npm run e2e       # playwright (needs a built/preview server; see e2e/)
```

URL parameter for dev and tests: **`/?shoe=local`** skips the Deck of Cards API completely and deals from the local
shuffled 6-deck shoe (no network request is made). Without it the app tries the API first and falls back to the local
shoe (about 8 s worst case when the API is unreachable; the table is usable meanwhile).

Where things live: `src/state/` (`GameStore` = the round loop where engine, shoe, storage and announcements meet;
`useGame` wraps it for React), `src/components/` (UI), `src/hooks/` (keyboard shortcuts, count-up),
`src/styles/` (design tokens, glass, cards; `app-extra.css` is page layout). Saved game: `localStorage` key
`blackjack1029:v1` (bankroll, bet, settings, the round in progress, the shoe). Nothing is sent anywhere except the Deck
of Cards API calls the shoe makes.

Tests use `src/shoe/testing/scriptedShoe.ts` (fixed card order, no network, no RNG). Component tests run in jsdom via a
`// @vitest-environment jsdom` comment at the top of the file.

Docs: `docs/architecture.md` (contract), `docs/adr/`, `docs/mvp-scope.md`.
