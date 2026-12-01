# blackjack1029

Play-money blackjack. React 19, Vite 8, TypeScript (strict), Tailwind 4. No real wagering.

## Develop

Requires Node >= 22.13.

```
npm ci            # install
npm run dev       # dev server
npm run build     # typecheck + production build into dist/
npm run preview   # serve dist/
npm test          # vitest
npm run typecheck # tsc --noEmit
npm run lint      # eslint
npm run e2e       # playwright (needs a built/preview server; see e2e/)
```

Docs: `docs/architecture.md` (contract), `docs/adr/`, `docs/mvp-scope.md`.
