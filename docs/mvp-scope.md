# MVP scope — Blackjack first draft

Owner: Dr. Elias Vance. Authorized by the user 2026-12-01 (first draft only; push to `main` and Netlify deploy authorized for this draft only, per `CLAUDE.md`). Anything beyond this page goes to `docs/backlog.md` and is reported to the Orchestrator.

## Goal
A playable single-player blackjack vs dealer, play money only, glassmorphic Apple-inspired UI with micro-interactions, static React site on Netlify, using the Deck of Cards API as the shoe with a local fallback.

## In
- Table, betting with chips 10/50/100/500, hit/stand/double/split, dealer play, settle, new round.
- Rules (all configurable via `RuleConfig`, defaults in `docs/architecture.md`): 6 decks; dealer stands on all 17s; blackjack 3:2; double on any two cards; double after split; up to 4 hands; split aces one card each; no insurance, no surrender; dealer peeks (assumption).
- Bankroll 1000, bet multiples of 10, reshuffle to a new shoe when remaining <= 25%.
- Shoe: API primary, local fallback, visible "Local shoe" indicator when degraded (ADR 0002).
- Cards drawn in CSS/SVG (ADR 0003).
- Persistence of bankroll, settings, and in-progress round in localStorage; "Reset bankroll" when broke.
- Micro-interactions: card deal and flip, chip press and stack, bankroll ticker, win/lose feedback; respects `prefers-reduced-motion`.
- Visible "Play money, no real wagering" label.
- Light a11y: keyboard play, focus styles, `aria-live` for outcomes, card labels.

## Out (explicitly)
Real money, accounts, multiplayer, leaderboards, insurance, surrender, side bets, card counting aids or basic-strategy hints, sound (flag exists in settings, UI optional), shader/WebGL backgrounds, Netlify Functions, analytics, i18n, native mobile.

## Acceptance criteria (QA)
Engine (unit, Vinnie):
- AC-1 Bet 10 with blackjack returns 25 (net +15); bet 500 returns 1250. Push returns the bet. Lose and bust return 0.
- AC-2 Soft/hard totals: A+6 is soft 17; A+6+10 is hard 17; A+A+9 is 21 soft; A+K is blackjack only on an unsplit two-card hand.
- AC-3 Dealer stands on soft 17 and on all 17s; draws on 16.
- AC-4 Split gives up to 4 hands; a fifth is illegal; split aces get one card each and cannot be hit; a 21 after split is not blackjack.
- AC-5 Double is illegal with insufficient bankroll; double adds one card and ends the hand.
- AC-6 Dealer blackjack with A or 10 up ends the round immediately.
- AC-7 Dealer does not draw when every player hand has busted.
- AC-8 `newRound` rejects bets that are not multiples of 10, below 10, above 500, or above bankroll.

Shoe (unit, Sofia):
- AC-9 Local shoe has 312 cards, correct rank/suit counts (24 of each rank, 78 of each suit), and shuffles differently across seeds.
- AC-10 API mapping handles code `0` as ten, `ACE/KING/QUEEN/JACK` values, missing `images`, and string `remaining`; rejects unknown codes as `bad-response`.
- AC-11 With a mocked failing `fetch`, `FallbackShoe` switches to local after one retry, sets `degraded`, and keeps dealing; the next reshuffle retries the API once.
- AC-12 `draw` is all-or-nothing on error.
- AC-13 Reshuffle creates a new shoe (never calls plain `/shuffle/` or `/return/`).

App (Playwright smoke, QA, runs against `vite preview`):
- AC-14 With the Deck API unreachable (route-blocked), the app loads, a round can be bet, dealt, and finished to a settled outcome, and the "Local shoe" indicator shows.
- AC-15 Bankroll updates correctly after a settled round and survives a page reload.
- AC-16 Reload mid-round resumes the same hands.
- AC-17 Bankroll of 0 shows a reset option; reset restores 1000.
- AC-18 Keyboard-only: place a bet, deal, hit, and stand without a mouse.
- AC-19 With `prefers-reduced-motion: reduce`, deal animations are disabled or shortened.
- AC-20 `npm run typecheck`, `lint`, `test`, and `build` pass with no errors on Node 22.
- AC-21 Layout is usable at 375 px width with no horizontal scroll.

Live-API checks, [not run] until a network allows; owner Sofia then QA:
- AC-22 One real `new/shuffle?deck_count=6` and `draw` from a browser origin succeed (proves CORS).
- AC-23 Record the draw-over-remaining response, the ten's `value`, and the expired-deck response in `docs/deck-of-cards-api.md`.

Deploy (gated; Orchestrator runs it): AC-24 Netlify build succeeds with `npm run build` publishing `dist`, and the production URL passes AC-14 and AC-22.

## Risk register
Likelihood and impact are my judgment [assumption], not measurements.

| # | Risk | L | I | Mitigation | Owner |
|---|---|---|---|---|---|
| R1 | Deck API behavior unverified (over-draw shape, ten's `value`, expired deck, plain shuffle) | High | Med | Avoid unverified calls; defensive parser; fixtures labeled synthetic; AC-23 once reachable | Sofia |
| R2 | CORS unknown | Med | High (API path dead) | Auto-fallback to local; Netlify rewrite contingency (ADR 0002); test at first deploy preview | Sofia, Theo |
| R3 | No rate limit/SLA documented; API slow or down | Med | Med | Batch draws, 4 s timeout, one retry, local fallback | Sofia |
| R4 | `backdrop-filter` and animation cost on mobile GPUs | Med | Med | Limit blur layers (panels and table only, none per card); transform/opacity animations; reduced-motion; optional heavy effects; check on a throttled profile | Luna, Theo |
| R5 | Library licenses and install limits: React Bits is MIT + Commons Clause (do not redistribute components); 21st.dev free tier is 2 installs/day and per-component license unverified | Med | Low | Prefer React Bits and custom CSS; list components before installing; log in `docs/component-ledger.md` | Luna, Theo |
| R6 | Dependency install: TS 7 vs typescript-eslint peer conflict; Vite 8 / Vitest 5 need Node >= 22.12 (ESLint 10 >= 22.13) | Med | Med | Pin TS `~6.0.3`; Node 22.13+; re-run `npm view` at scaffold; fall back to `--legacy-peer-deps` only with Architect sign-off | Theo |
| R7 | Playwright preinstalled browser may not match `@playwright/test` 1.65.2 | Med | Low | Match devDependency to installed version; do not run `playwright install` | Theo, QA |
| R8 | Netlify limits (build minutes, bandwidth, proxy rewrites) unverified; features change | Low | Med | Static site is small; check current Netlify docs before relying; deploy is user-gated | Skip (Orchestrator) |
| R9 | Tailwind 4 browser floor excludes old browsers | Low | Low | Accept; note in README | Theo |
| R10 | localStorage state corrupt or from an older version | Low | Low | Versioned key; reset on parse failure | Theo |
| R11 | Scope creep (sounds, shaders, strategy hints) | Med | Med | Backlog rule above | Architect |

## Go / no-go on dependencies
- Go: react, react-dom, vite, @vitejs/plugin-react, tailwindcss, @tailwindcss/vite, vitest, @playwright/test, eslint, typescript-eslint, typescript `~6.0.3`, clsx and tailwind-merge only if a registry component is adopted. Licenses of these packages not checked this session [assumption: permissive]; Theo records `npm ls`/license output at scaffold.
- No-go for the first draft: any paid plan (React Bits Pro, 21st.dev paid), Netlify Functions, WebGL backgrounds.
