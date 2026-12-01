# Architecture — Blackjack first draft

Owner: Dr. Elias Vance. Decisions: `docs/adr/0001` (stack), `0002` (shoe), `0003` (cards), `0004` (war room, Proposed). Contract version: **v1.1** (2026-12-01 review: `PersistedV1` extended, see section 8). A change to anything in section 2 goes back through the Architect.

## 1. Boxes and arrows

```
 Browser (static React app on Netlify)
 ┌────────────────────────────────────────────────────────────────┐
 │ components/ + App  ──uses──▶  hooks/useGame (orchestrator)     │
 │   (Theo, styles by Luna)        │            │           │     │
 │                                 ▼            ▼           ▼     │
 │                         engine/ (pure)   shoe/ (async)  persistence/
 │                         Vinnie           Sofia          (localStorage)
 │                                             │                  │
 │                                  FallbackShoe                  │
 │                                  ├─ ApiShoe ──fetch──▶ deckofcardsapi.com (unverified)
 │                                  └─ LocalShoe (Fisher-Yates)   │
 └────────────────────────────────────────────────────────────────┘
```
Rules: engine imports only `types.ts`. shoe imports only `types.ts`. Neither imports React, DOM, storage, or each other. Only `hooks/` connects engine to shoe.

Round loop (owned by `useGame`):
```
bet ─▶ if shoe needs reshuffle: shoe.reshuffle()
    ─▶ state = newRound(cfg, bankroll, bet)
    ─▶ while state.pending > 0: cards = shoe.draw(state.pending); state = supply(state, cards)
    ─▶ while phase == 'player-turn': action = (user) ; state = apply(state, action)
          └ after each apply, again drain state.pending via draw + supply (dealer turn included)
    ─▶ phase == 'settled': read state.results, state.bankroll; persist; back to bet
```
The engine never draws. It declares how many cards it needs (`pending`) and consumes exactly that many (`supply`). This keeps it pure and lets Vinnie and Sofia work and test independently.

## 2. Shared contract: `src/types.ts` (copy verbatim)

```ts
// src/types.ts  — CONTRACT v1. Types only. Do not edit without the Architect.

export type Suit = 'S' | 'H' | 'D' | 'C';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

/** Our own card type; API quirks never cross this boundary. */
export interface Card {
  /** Unique within a shoe session, e.g. "AS#17". Stable React key; 6 decks means codes repeat. */
  id: string;
  /** Canonical rank+suit, e.g. "AS", "10H". (The API's "0" for ten is mapped away.) */
  code: string;
  rank: Rank;
  suit: Suit;
}

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

// ---------- Rules ----------
export interface RuleConfig {
  deckCount: number;                  // 6
  dealerHitsSoft17: boolean;          // false: dealer stands on all 17s
  dealerPeeks: boolean;               // true: with A or 10-value up, dealer checks for blackjack before play
  blackjackPayout: { num: number; den: number }; // 3:2
  doubleOn: 'any-two';                // v1 supports only 'any-two'
  doubleAfterSplit: boolean;          // true
  maxHands: number;                   // 4 (i.e. up to 3 splits)
  splitRule: 'same-value' | 'same-rank'; // 'same-value': K+Q may split
  resplitAces: boolean;               // false
  splitAcesOneCardOnly: boolean;      // true
  insurance: false;                   // not implemented in v1
  surrender: false;                   // not implemented in v1
  betUnit: number;                    // 10: bets must be a multiple
  chips: readonly number[];           // [10, 50, 100, 500]
  minBet: number;                     // 10
  maxBet: number;                     // 500
  startingBankroll: number;           // 1000
  reshuffleAtRemainingFraction: number; // 0.25: reshuffle when remaining/total <= this
}

// ---------- Hands and round ----------
export type Action = 'hit' | 'stand' | 'double' | 'split';
export type Phase = 'dealing' | 'player-turn' | 'dealer-turn' | 'settled';
export type HandStatus = 'active' | 'stood' | 'busted' | 'blackjack' | 'doubled';
export type Outcome = 'blackjack' | 'win' | 'push' | 'lose' | 'bust';

export interface HandValue {
  total: number;        // best total <= 21 if possible, else the hard total
  soft: boolean;        // an ace is currently counted as 11
  blackjack: boolean;   // exactly 2 cards, A + 10-value, and NOT from a split
  bust: boolean;        // total > 21
}

export interface PlayerHand {
  cards: Card[];
  bet: number;               // chips wagered on this hand (doubles update it)
  status: HandStatus;
  fromSplit: boolean;
  splitAces: boolean;        // true for hands made by splitting aces
}

export interface DealerHand {
  cards: Card[];             // cards[0] = up card, cards[1] = hole card
  holeRevealed: boolean;     // UI draws cards[1] face-down while false
}

export interface HandResult {
  outcome: Outcome;
  returned: number;          // chips credited back to bankroll (stake + winnings); 0 on loss
  net: number;               // returned - bet; negative on loss
}

export interface RoundState {
  cfg: RuleConfig;
  phase: Phase;
  /** Cards the engine needs next. Caller must supply exactly this many. 0 while awaiting player input or settled. */
  pending: number;
  dealer: DealerHand;
  hands: PlayerHand[];
  activeHand: number;        // index into hands; -1 when none
  initialBet: number;
  /** Unwagered chips. Bets are deducted at newRound/double/split; payouts credited at settle. */
  bankroll: number;
  /** Present only when phase === 'settled'; same indexing as hands. */
  results: HandResult[] | null;
}

export type EngineError =
  | 'invalid-bet'          // not a multiple of betUnit, outside min/max, or above bankroll
  | 'illegal-action'
  | 'wrong-phase'
  | 'wrong-card-count';    // supply() got a different number than state.pending

// ---------- Engine (pure; implemented in src/engine/index.ts by Vinnie) ----------
export interface Engine {
  /** Deducts bet, returns phase 'dealing' with pending = 4. Deal order: player, dealer up, player, dealer hole. */
  newRound(cfg: RuleConfig, bankroll: number, bet: number): Result<RoundState, EngineError>;
  /** Consume exactly state.pending cards. Handles deal, dealer peek, split/double/hit draws, dealer draws, settle. */
  supply(state: RoundState, cards: Card[]): Result<RoundState, EngineError>;
  /** Player action. Either advances directly (stand) or sets pending > 0 (hit 1, double 1, split 2). */
  apply(state: RoundState, action: Action): Result<RoundState, EngineError>;
  /** Actions allowed now for the active hand, including bankroll checks for double and split. [] unless phase === 'player-turn' and pending === 0. */
  legalActions(state: RoundState): Action[];
  /** Compute results and credit bankroll. Called internally when a round ends; exported for tests.
      Precondition: no player decisions remain and dealer play is complete (or not required). */
  settle(state: RoundState): RoundState;
  /** Scoring helper for UI and tests. */
  handValue(cards: Card[], opts?: { fromSplit?: boolean }): HandValue;
}

/** Called by the hook BETWEEN rounds only, never mid-round. */
export type ReshufflePolicy = (shoe: { remaining: number; total: number }, cfg: RuleConfig) => boolean;

// ---------- Shoe (async adapter; implemented in src/shoe/ by Sofia) ----------
export type ShoeError =
  | 'network'        // fetch failed, including a CORS block
  | 'timeout'
  | 'rate-limited'   // HTTP 429 (behavior unverified)
  | 'expired-deck'   // success:false / 404 / unknown deck_id
  | 'bad-response'   // unparsable, wrong card count, unknown code
  | 'exhausted';     // asked for more than remains

export interface ShoeStatus {
  kind: 'api' | 'local';     // which source is serving right now
  remaining: number;         // cards left, including any prefetched buffer
  total: number;             // deckCount * 52
  degraded: boolean;         // true if we wanted 'api' but fell back
  lastError?: ShoeError;
}

export type ShoeSnapshot =
  | { kind: 'api'; deckId: string; apiRemaining: number; buffer: Card[]; nextUid: number }
  | { kind: 'local'; cards: Card[]; total: number; nextUid: number }; // cards = remaining, in deal order

export interface ShoeProvider {
  /** Draw `count` cards in order. All-or-nothing: on error, no cards are consumed. */
  draw(count: number): Promise<Result<Card[], ShoeError>>;
  /** New shuffled shoe (never a shuffle-in-place). Between rounds only. */
  reshuffle(): Promise<Result<ShoeStatus, ShoeError>>;
  status(): ShoeStatus;
  snapshot(): ShoeSnapshot;
}

// ---------- Persistence (localStorage key "blackjack1029:v1"; store-owned) ----------
// v1.1: additive. Every added field is optional ON READ (a v1.0 blob without them loads with defaults),
// so the key stays "blackjack1029:v1" and `version` stays 1.
export interface PersistedV1 {
  version: 1;
  cfg: RuleConfig;
  bankroll: number;          // unwagered chips; equals round.bankroll when a round is saved. May be a multiple of 5 (3:2 on a 10 bet pays 25).
  lastBet: number;
  round: RoundState | null;  // saved after every state change so a reload resumes the round
  shoe: ShoeSnapshot | null;
  settings: { reducedMotion: 'system' | 'on' | 'off'; sound: boolean; fast: boolean; shortcuts: boolean };
  /** v1.1. Bankroll plus every chip wagered in `round` at deal time: the exact refund if the round cannot be resumed. null when no live round. */
  preRoundBankroll: number | null;
  /** v1.1. First-run and coaching flags. */
  ui: { welcomeSeen: boolean; tourSeen: boolean; tipDouble: boolean; tipSplit: boolean };
}
```

### Defaults: `src/config/rules.ts` (Theo, verbatim)
```ts
import type { RuleConfig } from '../types';

export const DEFAULT_RULES: RuleConfig = {
  deckCount: 6,
  dealerHitsSoft17: false,
  dealerPeeks: true,
  blackjackPayout: { num: 3, den: 2 },
  doubleOn: 'any-two',
  doubleAfterSplit: true,
  maxHands: 4,
  splitRule: 'same-value',
  resplitAces: false,
  splitAcesOneCardOnly: true,
  insurance: false,
  surrender: false,
  betUnit: 10,
  chips: [10, 50, 100, 500],
  minBet: 10,
  maxBet: 500,
  startingBankroll: 1000,
  reshuffleAtRemainingFraction: 0.25,
};
```
Items I set that the brief did not state, flagged [assumption]: `dealerPeeks: true`, `resplitAces: false`, `splitRule: 'same-value'`, `maxBet: 500`, a 21 after a split pays 1:1 (not 3:2; `HandValue.blackjack` is false for split hands), and that a persisted mid-round state resumes on reload. User or Orchestrator may overrule.

### Engine rules the contract implies (for Vinnie's tests)
- Payout: win returns `2 x bet`; blackjack returns `bet + floor(bet * num / den)` (10 gives 25 returned, net 15); push returns `bet`; lose and bust return 0. Returned chips are integers for any bet that is a multiple of 10 at 3:2. Bets stay multiples of 10 but **the bankroll may end on a multiple of 5** (v1.1 note; accepted, see section 8).
- Auto-stand on 21 (v1.1, accepted): a hand that reaches 21 by hit, or by either card of a split deal, gets status `stood` with no further actions. A dealt natural is handled by the peek/blackjack rules above.
- Double: legal on the first two cards of a hand if `bankroll >= hand.bet`; bet doubles, one card, status `doubled`, hand ends. Not legal on split aces.
- Split: legal if two cards matching `splitRule`, `hands.length < maxHands`, `bankroll >= hand.bet`, and (for aces) `resplitAces`. Each new hand gets one card (`pending = 2`). Split aces receive exactly one card each and end. Doubling after split follows `doubleAfterSplit`.
- Dealer peek: with A or 10-value up, a dealer blackjack ends the round at once (player blackjack pushes, all else loses). A player blackjack versus no dealer blackjack settles at once.
- Dealer draws only if at least one player hand is neither busted nor a blackjack; stands on all 17s while `dealerHitsSoft17` is false. Hole card is revealed whenever the dealer turn or settle begins.
- Dealt 21 with two cards on a split hand is a plain 21, not a blackjack.

## 3. Reshuffle policy hook
`defaultReshufflePolicy` in `src/engine/reshuffle.ts` (Vinnie): `remaining / total <= cfg.reshuffleAtRemainingFraction`. `useGame` calls it after a round settles and before the next `newRound`, using `shoe.status()`. `reshuffle()` creates a new shoe (ADR 0002). The policy is injectable into `useGame` for tests.

## 4. Fixtures both sides use
- `src/engine/testing/cards.ts` (Vinnie): `cards('AS KH 10D')` builds `Card[]` with unique ids.
- `src/shoe/fixtures/` (Sofia): synthetic API JSON (new-shuffle, draw, ten as `"0"`, `success:false`, missing `images`, string `remaining`). Header comment: "synthetic, derived from docs, not captured from the live API".
- `src/shoe/testing/scriptedShoe.ts` (Sofia): a `ShoeProvider` that returns a scripted card sequence, so Theo can test `useGame` with no network and no RNG.

## 5. File ownership map (src/ and root)

| Path | Owner | Notes |
|---|---|---|
| `src/types.ts` | **Theo writes at scaffold, copied verbatim from section 2** | Everyone else read-only. Changes go through the Architect, who re-issues this doc. |
| `src/config/rules.ts` | Theo (verbatim from section 2) | |
| `src/engine/**` (`index.ts`, `hand.ts`, `reshuffle.ts`, `testing/`, `*.test.ts`) | Vinnie (game-logic-engineer) | Pure. May import `src/types.ts` and `src/config/rules.ts` (tests only). |
| `src/shoe/**` (`index.ts` exports `createShoe`, `apiShoe.ts`, `localShoe.ts`, `fallbackShoe.ts`, `mapCard.ts`, `fixtures/`, `testing/`, `*.test.ts`) | Sofia (api-integration-engineer) | `createShoe(opts, snapshot?): Promise<FallbackShoe>` (v1.1; `FallbackShoe` implements `ShoeProvider` and adds `notice()`, `lastFailure()`, `abortInFlight()`; consumers must depend only on `ShoeProvider` plus those optional extras); `opts` includes `fetch?`, `rng?`, `baseUrl?`, `batchSize?`, `timeoutMs?`, `mode?`. |
| `src/styles/**` (`index.css`, `glass.css`, `motion.css`, `cards.css`) | Luna (ui-designer) | Tailwind `@import` and `@theme` tokens live in `index.css`. |
| `src/assets/suits.tsx` | Luna | Suit SVG paths. |
| `src/components/**` (incl. `PlayingCard.tsx`, `ui/` for adopted registry code) | Theo (frontend-engineer) | Use Luna's classes and tokens; ask Luna for new ones. Log adopted components in `docs/component-ledger.md`. |
| `src/hooks/**` (`useGame.ts`, `useShoe.ts`) | Theo | Only place engine meets shoe. |
| `src/persistence/**` | Theo | Reads and writes `PersistedV1`; must tolerate corrupt or old data by resetting. |
| `src/lib/**`, `src/main.tsx`, `src/App.tsx`, `src/vite-env.d.ts` | Theo | |
| Root: `package.json`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `index.html`, `netlify.toml`, `.nvmrc`, `playwright.config.ts` | Theo | Per ADR 0001. Netlify deploy itself is gated (Orchestrator and user). |
| `e2e/**` | QA agent | Smoke test only. |
| Each module's `*.test.ts` | The module's owner | Colocated. |
| `docs/adr/**`, `docs/architecture.md`, `docs/mvp-scope.md` | Architect | |

Collision rules: no one edits another owner's path; request via the Orchestrator. `src/index.css` does not exist; `main.tsx` imports `./styles/index.css`.

## 6. Who implements, who consumes
| Interface | Implements | Consumes |
|---|---|---|
| `Engine`, `ReshufflePolicy` | Vinnie | `useGame`, `PlayingCard`/hand views (`handValue`) |
| `ShoeProvider`, `ShoeSnapshot` | Sofia | `useGame`, persistence |
| `PersistedV1` | Theo | Theo |
| `RuleConfig` | Theo (defaults) | Vinnie, Theo |

Independence check: Vinnie tests with `cards()`; Sofia tests with injected `fetch` and fixtures; Theo tests `useGame` with `scriptedShoe` and the real engine. No module waits on another.

## 7. Open design notes
- `Engine` deviates from the skill's illustrative `apply(state, action, drawn?)` on purpose: dealer play needs an unknown number of cards, so the engine exposes `pending` and `supply` instead of guessing.
- Hole-card privacy is UI-only (play money, client-held state); the shoe snapshot in localStorage is inspectable. Acceptable for play money; not for any future stakes.

## 8. As-built deviations (2026-12-01)

Method: I compared sections 2, 5 and 6 against `src/types.ts`, `src/config/rules.ts`, `src/engine/index.ts`, `src/shoe/index.ts`, `src/shoe/fallbackShoe.ts`, `src/shoe/errors.ts`, `src/state/persistence.ts`, `src/state/gameStore.ts`, and the notes in `docs/engine-rules.md` and `docs/shoe-notes.md`. Read only; I did not run the app or the tests [not run]. `src/types.ts` and `src/config/rules.ts` match section 2 for every type except `PersistedV1` (see a).

| # | Deviation | Decision | Contract bump | Who changes what |
|---|---|---|---|---|
| a | Theo extended the persisted blob (key unchanged, `blackjack1029:v1`): `settings.fast`, `settings.shortcuts`, `preRoundBankroll`, `ui{...}`. Implemented as `Persisted extends Omit<PersistedV1,'settings'>` in `src/state/persistence.ts`. | **Accept.** The extras are needed: `preRoundBankroll` is the only exact refund amount for an unresumable round (the contract had no way to return a wager). Every extra is optional on read and `loadStored` falls back to defaults, so a v1.0 blob still loads and the key and `version: 1` stay. | **Yes, v1.1** (additive; no key change, no migration). | Architect: section 2 `PersistedV1` text updated (done). Theo: replace `PersistedV1` in `src/types.ts` with the section 2 text verbatim, then make `Persisted` an alias of it (drop the `extends Omit`). Cosmetic and non-blocking; do it with the next types touch. |
| b | `createShoe` returns `Promise<FallbackShoe>`, not `Promise<ShoeProvider>`. Adds `notice()`, `lastFailure()`, `abortInFlight()`. | **Accept.** It is a strict superset of `ShoeProvider`, and `GameStore` already types it as `ShoeProvider & { notice?; abortInFlight? }` (`ShoeLike`), so nothing depends on the concrete class. The extras exist for ADR 0002 (indicator) and unmount cancellation. Do not add them to `ShoeProvider` or `ShoeStatus` (rejects Sofia's request 2). | Yes, v1.1 (section 5 row reworded; no `types.ts` change because `FallbackShoe` lives in `src/shoe`). | Architect: section 5 updated (done). Sofia: none. Theo: keep consuming via `ShoeLike`; do not import `FallbackShoe` outside `useGame.ts`. |
| c | `ShoeError` has no `http` or `aborted`; Sofia folded them into `network`/`bad-response` and kept `ShoeFailure.detail` (`src/shoe/errors.ts`). | **Accept as built; reject adding members.** `ShoeError` crosses the shoe/hook boundary and the hook only maps to coarse UI states. `detail` is private to `src/shoe` and its tests; `aborted` mapped to `network` never triggers fallback (verified in code: `FallbackShoe.aborted()`). Adding union members would force exhaustive-switch changes in every consumer for no user-visible gain. | No. | Sofia: keep `ShoeFailure` out of `src/types.ts`; `src/shoe/index.ts` may keep exporting its type. |
| d | `FallbackShoe` gives the UI no expired-deck signal. | **Acceptable for the first draft.** `expired-deck` is recovered inside the shoe (ADR 0002 rule 3: new API shoe and one retry of the draw; otherwise local). The UI only needs "API or local", which `notice()` and `status().degraded` provide. Known cost, accepted: after a mid-round recovery the cards already in play came from the old deck, so a duplicate card is possible for the rest of that round (same trade-off as ADR 0002 rule 4); no notice is shown. Revisit only if the live check (AC-23) shows decks expire within a normal session. | No. | None. QA: add one test for "expired deck mid-round keeps dealing" if not covered (Sofia's suite reports it covered with mocked fetch). |
| e | Engine auto-stands on 21 (hit or split deal). Bankroll can be a multiple of 5 after a 3:2 payout; bets are still validated against `betUnit` 10. | **Accept both.** Auto-stand is conventional, removes a dead choice, and is documented in `docs/engine-rules.md` and tested. Multiple-of-5 bankroll: my earlier sentence "integers guaranteed" was true but implied tens; corrected. Consequence: a bankroll of 5 cannot bet. `isEmpty` uses `bankroll < minBet`, so the reset option appears at 5 as well as 0. | Yes, v1.1 (text only: the auto-stand bullet and the payout bullet in section 2). | Architect: done. QA: AC-17 reads "bankroll below the minimum bet (0 to 9)". Luna/Theo: confirm the UI copy never promises "multiples of 10" for the bankroll. |
| f1 | Store and hook live in `src/state/` (`gameStore.ts`, `useGame.ts`, `persistence.ts`, plus `copy.ts`, `narration.ts`, `announcer.ts`, `timing.ts`), not `src/hooks/useGame.ts` and `src/persistence/`. | **Accept.** The framework-free `GameStore` class is a better test seam than a hook. The rule that matters still holds: engine and shoe import only `types.ts` (grep of non-test `src/` shows engine/shoe imported only from `src/state/*` and the two components in f2). Section 5 ownership map: read `src/state/**` as Theo's, replacing `src/persistence/**` and `useGame.ts`/`useShoe.ts` in `src/hooks/`. | No. | Theo: none. Architect: ownership note here (done). |
| f2 | Components `ActionBar`, `DealerArea` import `legalActions`/`handValue` from `src/engine` directly. | **Accept.** Both are pure read helpers named in the contract for UI use (`handValue` "for UI and tests"). Components still never call `newRound`, `supply`, `apply` or touch the shoe. | No. | Theo: keep it to pure selectors. |
| f3 | `GameStore` may reshuffle at the start of `dealAsync` (after the bet is deducted and persisted, before any card is drawn) as well as after settle. The contract said "between rounds only". | **Accept.** No cards are in play at that point, so fairness is unaffected; it covers a restored snapshot already under the cut. | No. | None. |
| f4 | `parseSettings` never reads a stored `sound` value (always the default `false`). `sound` stays in the type. | **Accept for the draft** (no sound UI). Becomes a bug the day a toggle exists. | No. | Theo: read `sound` in `parseSettings` when a sound toggle is added. |
| f5 | `sameConfig` in `loadStored`: a saved round is discarded (and its wager refunded) if any `RuleConfig` field differs from the running config. | **Accept; this is the right behavior** for rule changes between deploys. Note for the war room: any agent change to `DEFAULT_RULES` invalidates in-progress rounds once. | No. | None. |
| f6 | `settle` is idempotent on a settled state; the contract said "precondition: dealer play complete". | **Accept** (superset). | No. | None. |

Summary: contract is now **v1.1**, all additive and backward compatible. Only Theo has a follow-up edit (`PersistedV1` in `src/types.ts`), and it is non-blocking.
