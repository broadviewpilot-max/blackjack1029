import { DEFAULT_RULES } from '../config/rules';
import type { Card, HandResult, HandStatus, PersistedV1, Phase, PlayerHand, Rank, RoundState, RuleConfig, ShoeSnapshot, Suit } from '../types';

export const STORAGE_KEY = 'blackjack1029:v1';

/** PersistedV1 (contract) plus the extra fields this app needs. All extras are optional on read. */
export interface Persisted extends Omit<PersistedV1, 'settings'> {
  /** Bankroll plus every chip wagered in `round` when it was dealt: the exact refund amount. */
  preRoundBankroll: number | null;
  settings: PersistedV1['settings'] & { fast: boolean; shortcuts: boolean };
  ui: { welcomeSeen: boolean; tourSeen: boolean; tipDouble: boolean; tipSplit: boolean };
}

export type LoadResult =
  | { kind: 'empty' }
  | { kind: 'unavailable' }
  | { kind: 'corrupt' }
  | { kind: 'ok'; data: LoadedData };

/** What the store needs after validation. `round` is null when absent OR invalid; `roundInvalid` says which. */
export interface LoadedData {
  bankroll: number;
  lastBet: number;
  round: RoundState | null;
  roundInvalid: boolean;
  /** Refund target when the round could not be resumed. */
  refundBankroll: number;
  shoe: ShoeSnapshot | null;
  settings: Persisted['settings'];
  ui: Persisted['ui'];
}

export const DEFAULT_SETTINGS: Persisted['settings'] = { reducedMotion: 'system', sound: false, fast: false, shortcuts: true };
export const DEFAULT_UI: Persisted['ui'] = { welcomeSeen: false, tourSeen: false, tipDouble: false, tipSplit: false };

export function getDefaultStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const isNonNegInt = (v: unknown): v is number => isInt(v) && v >= 0;
const RANKS: readonly string[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS: readonly string[] = ['S', 'H', 'D', 'C'];
const STATUSES: readonly string[] = ['active', 'stood', 'busted', 'blackjack', 'doubled'];
const PHASES: readonly string[] = ['dealing', 'player-turn', 'dealer-turn', 'settled'];
const OUTCOMES: readonly string[] = ['blackjack', 'win', 'push', 'lose', 'bust'];

function parseCard(v: unknown): Card | null {
  if (!isObj(v)) return null;
  const { id, code, rank, suit } = v;
  if (typeof id !== 'string' || typeof code !== 'string') return null;
  if (typeof rank !== 'string' || !RANKS.includes(rank)) return null;
  if (typeof suit !== 'string' || !SUITS.includes(suit)) return null;
  if (code !== `${rank}${suit}`) return null;
  return { id, code, rank: rank as Rank, suit: suit as Suit };
}

function parseCards(v: unknown, max: number): Card[] | null {
  if (!Array.isArray(v) || v.length > max) return null;
  const out: Card[] = [];
  for (const x of v) {
    const c = parseCard(x);
    if (!c) return null;
    out.push(c);
  }
  return out;
}

const sameConfig = (a: unknown, b: RuleConfig): boolean =>
  isObj(a) && (Object.keys(b) as (keyof RuleConfig)[]).every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]));

/**
 * Validate a saved RoundState structurally AND for the invariants the engine relies on
 * (the engine throws on a missing element). Returns null for anything doubtful.
 */
export function parseRound(v: unknown, cfg: RuleConfig = DEFAULT_RULES): RoundState | null {
  if (!isObj(v)) return null;
  if (!sameConfig(v.cfg, cfg)) return null;
  const { phase, pending, activeHand, initialBet, bankroll } = v;
  if (typeof phase !== 'string' || !PHASES.includes(phase)) return null;
  if (!isInt(pending) || pending < 0 || pending > 4) return null;
  if (!isInt(activeHand) || !isNonNegInt(initialBet) || !isNonNegInt(bankroll)) return null;
  if (!isObj(v.dealer) || typeof v.dealer.holeRevealed !== 'boolean') return null;
  const dealerCards = parseCards(v.dealer.cards, 12);
  if (!dealerCards) return null;
  if (!Array.isArray(v.hands) || v.hands.length < 1 || v.hands.length > cfg.maxHands) return null;
  const hands: PlayerHand[] = [];
  for (const h of v.hands) {
    if (!isObj(h)) return null;
    const cards = parseCards(h.cards, 12);
    if (!cards) return null;
    if (!isNonNegInt(h.bet) || h.bet === 0 || h.bet % cfg.betUnit !== 0) return null;
    if (typeof h.status !== 'string' || !STATUSES.includes(h.status)) return null;
    if (typeof h.fromSplit !== 'boolean' || typeof h.splitAces !== 'boolean') return null;
    hands.push({ cards, bet: h.bet, status: h.status as HandStatus, fromSplit: h.fromSplit, splitAces: h.splitAces });
  }
  if (activeHand < -1 || activeHand >= hands.length) return null;

  let results: HandResult[] | null = null;
  if (v.results !== null && v.results !== undefined) {
    if (!Array.isArray(v.results) || v.results.length !== hands.length) return null;
    results = [];
    for (const r of v.results) {
      if (!isObj(r) || typeof r.outcome !== 'string' || !OUTCOMES.includes(r.outcome)) return null;
      if (!isNonNegInt(r.returned) || !isInt(r.net)) return null;
      results.push({ outcome: r.outcome as HandResult['outcome'], returned: r.returned, net: r.net });
    }
  }

  // Phase-specific invariants.
  const ph = phase as Phase;
  if (ph === 'dealing') {
    if (pending !== 4 || hands.length !== 1 || dealerCards.length !== 0 || (hands[0]?.cards.length ?? 1) !== 0) return null;
  } else {
    if (dealerCards.length < 2 || hands.some((h) => h.cards.length < 1)) return null;
  }
  if (ph === 'player-turn') {
    const h = hands[activeHand];
    if (!h || h.status !== 'active') return null;
    if (pending > 2) return null;
  }
  if (ph === 'dealer-turn' && (activeHand !== -1 || pending > 1)) return null;
  if (ph === 'settled' && (results === null || pending !== 0)) return null;
  if (ph !== 'settled' && results !== null) return null;

  return {
    cfg: structuredClone(cfg),
    phase: ph,
    pending,
    dealer: { cards: dealerCards, holeRevealed: v.dealer.holeRevealed },
    hands,
    activeHand,
    initialBet,
    bankroll,
    results,
  };
}

function parseSettings(v: unknown): Persisted['settings'] {
  const s: Persisted['settings'] = { ...DEFAULT_SETTINGS };
  if (!isObj(v)) return s;
  if (v.reducedMotion === 'system' || v.reducedMotion === 'on' || v.reducedMotion === 'off') s.reducedMotion = v.reducedMotion;
  if (typeof v.fast === 'boolean') s.fast = v.fast;
  if (typeof v.shortcuts === 'boolean') s.shortcuts = v.shortcuts;
  return s;
}

function parseUi(v: unknown): Persisted['ui'] {
  const u = { ...DEFAULT_UI };
  if (!isObj(v)) return u;
  for (const k of Object.keys(u) as (keyof typeof u)[]) if (typeof v[k] === 'boolean') u[k] = v[k];
  return u;
}

/** Read and validate. Never throws. */
export function loadStored(storage: Storage | null, cfg: RuleConfig = DEFAULT_RULES): LoadResult {
  if (!storage) return { kind: 'unavailable' };
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { kind: 'unavailable' };
  }
  if (raw === null) return { kind: 'empty' };
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { kind: 'corrupt' };
  }
  if (!isObj(json) || json.version !== 1) return { kind: 'corrupt' };
  if (!isNonNegInt(json.bankroll) || json.bankroll > 1e9) return { kind: 'corrupt' };

  const lastBet = isNonNegInt(json.lastBet) ? json.lastBet : cfg.minBet;
  const hasRound = json.round !== null && json.round !== undefined;
  let round: RoundState | null = null;
  let roundInvalid = false;
  let refund = json.bankroll;
  if (hasRound) {
    round = parseRound(json.round, cfg);
    const pre = json.preRoundBankroll;
    if (round && round.phase !== 'settled') {
      // Integrity: chips on the table plus unwagered chips must equal the bankroll before the deal.
      const wagered = round.hands.reduce((a, h) => a + h.bet, 0);
      if (!isNonNegInt(pre) || pre !== round.bankroll + wagered || round.bankroll !== json.bankroll) round = null;
    }
    if (round && round.phase === 'settled' && round.bankroll !== json.bankroll) round = null;
    if (!round) {
      roundInvalid = true;
      refund = isNonNegInt(pre) ? pre : json.bankroll + (isNonNegInt(lastBet) ? lastBet : 0);
    }
  }
  return {
    kind: 'ok',
    data: {
      bankroll: json.bankroll,
      lastBet,
      round,
      roundInvalid,
      refundBankroll: refund,
      shoe: isObj(json.shoe) ? (json.shoe as unknown as ShoeSnapshot) : null,
      settings: parseSettings(json.settings),
      ui: parseUi(json.ui),
    },
  };
}

/** Write. Returns false when storage refused (quota, private mode). Never throws. */
export function saveStored(storage: Storage | null, data: Persisted): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
