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

// ---------- Persistence (localStorage key "blackjack1029:v1"; hook-owned) ----------
export interface PersistedV1 {
  version: 1;
  cfg: RuleConfig;
  bankroll: number;          // unwagered chips; equals round.bankroll when a round is saved
  lastBet: number;
  round: RoundState | null;  // saved after every state change so a reload resumes the round
  shoe: ShoeSnapshot | null;
  settings: { reducedMotion: 'system' | 'on' | 'off'; sound: boolean };
}
