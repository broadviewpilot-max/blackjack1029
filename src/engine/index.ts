import type {
  Action,
  Card,
  Engine,
  EngineError,
  HandResult,
  PlayerHand,
  Result,
  RoundState,
  RuleConfig,
} from '../types';
import { handValue, isTenValue, rankPoints } from './hand';

export { handValue, rankPoints, isTenValue } from './hand';
export { defaultReshufflePolicy } from './reshuffle';

const ok = <T>(value: T): Result<T, EngineError> => ({ ok: true, value });
const err = (error: EngineError): Result<RoundState, EngineError> => ({ ok: false, error });
/** Indexed read that treats a missing element as a broken invariant (corrupt state), not a user error. */
function at<T>(a: readonly T[], i: number): T {
  const v = a[i];
  if (v === undefined) throw new Error(`engine invariant violated: no element at ${i}`);
  return v;
}
const clone = (s: RoundState): RoundState => structuredClone(s);

/** Deducts bet, returns phase 'dealing' with pending = 4. */
export function newRound(cfg: RuleConfig, bankroll: number, bet: number): Result<RoundState, EngineError> {
  const valid =
    Number.isInteger(bet) &&
    Number.isInteger(bankroll) &&
    bet >= cfg.minBet &&
    bet <= cfg.maxBet &&
    bet % cfg.betUnit === 0 &&
    bet <= bankroll;
  if (!valid) return err('invalid-bet');
  return ok({
    cfg: structuredClone(cfg),
    phase: 'dealing',
    pending: 4,
    dealer: { cards: [], holeRevealed: false },
    hands: [{ cards: [], bet, status: 'active', fromSplit: false, splitAces: false }],
    activeHand: -1,
    initialBet: bet,
    bankroll: bankroll - bet,
    results: null,
  });
}

function pairKey(c: Card, cfg: RuleConfig): string {
  return cfg.splitRule === 'same-rank' ? c.rank : c.rank === 'A' ? 'A' : String(rankPoints(c.rank));
}

function canDouble(s: RoundState, h: PlayerHand): boolean {
  if (h.cards.length !== 2 || s.bankroll < h.bet) return false;
  if (h.fromSplit && !s.cfg.doubleAfterSplit) return false;
  if (h.splitAces && s.cfg.splitAcesOneCardOnly) return false;
  return true;
}

function canSplit(s: RoundState, h: PlayerHand): boolean {
  if (h.cards.length !== 2 || s.bankroll < h.bet) return false;
  if (s.hands.length >= s.cfg.maxHands) return false;
  if (pairKey(at(h.cards, 0), s.cfg) !== pairKey(at(h.cards, 1), s.cfg)) return false;
  if (h.splitAces && !s.cfg.resplitAces) return false;
  return true;
}

/** Actions allowed now for the active hand. [] unless player-turn with pending 0. */
export function legalActions(state: RoundState): Action[] {
  if (state.phase !== 'player-turn' || state.pending !== 0) return [];
  const h = state.hands[state.activeHand];
  if (!h || h.status !== 'active') return [];
  const out: Action[] = [];
  if (!(h.splitAces && state.cfg.splitAcesOneCardOnly)) out.push('hit');
  out.push('stand');
  if (canDouble(state, h)) out.push('double');
  if (canSplit(state, h)) out.push('split');
  return out;
}

/** Player action. Stand advances directly; hit/double set pending 1; split sets pending 2. */
export function apply(state: RoundState, action: Action): Result<RoundState, EngineError> {
  if (state.phase !== 'player-turn') return err('wrong-phase');
  if (!legalActions(state).includes(action)) return err('illegal-action');
  const s = clone(state);
  const h = at(s.hands, s.activeHand);
  switch (action) {
    case 'stand':
      h.status = 'stood';
      return ok(advance(s));
    case 'hit':
      s.pending = 1;
      return ok(s);
    case 'double':
      s.bankroll -= h.bet;
      h.bet *= 2;
      h.status = 'doubled';
      s.pending = 1;
      return ok(s);
    case 'split': {
      const aces = at(h.cards, 0).rank === 'A';
      s.bankroll -= h.bet;
      const second: PlayerHand = {
        cards: [at(h.cards, 1)],
        bet: h.bet,
        status: 'active',
        fromSplit: true,
        splitAces: aces,
      };
      h.cards = [at(h.cards, 0)];
      h.fromSplit = true;
      h.splitAces = aces;
      s.hands.splice(s.activeHand + 1, 0, second);
      s.pending = 2;
      return ok(s);
    }
  }
}

/** Consume exactly state.pending cards. */
export function supply(state: RoundState, cards: Card[]): Result<RoundState, EngineError> {
  if (state.pending === 0 || state.phase === 'settled') return err('wrong-phase');
  if (cards.length !== state.pending) return err('wrong-card-count');
  const s = clone(state);
  s.pending = 0;
  if (s.phase === 'dealing') return ok(afterDeal(s, cards));
  if (s.phase === 'player-turn') return ok(afterPlayerDraw(s, cards));
  s.dealer.cards.push(at(cards, 0));
  return ok(dealerStep(s));
}

function afterDeal(s: RoundState, c: Card[]): RoundState {
  const hand = at(s.hands, 0);
  hand.cards = [at(c, 0), at(c, 2)];
  s.dealer.cards = [at(c, 1), at(c, 3)];
  const playerBJ = handValue(hand.cards).blackjack;
  const up = at(s.dealer.cards, 0);
  const peek = s.cfg.dealerPeeks && (up.rank === 'A' || isTenValue(up.rank));
  if (peek && handValue(s.dealer.cards).blackjack) {
    hand.status = playerBJ ? 'blackjack' : 'stood';
    return settle(s);
  }
  if (playerBJ) {
    hand.status = 'blackjack';
    return dealerStep(s);
  }
  s.phase = 'player-turn';
  s.activeHand = 0;
  return s;
}

function afterPlayerDraw(s: RoundState, c: Card[]): RoundState {
  const h = at(s.hands, s.activeHand);
  if (h.status === 'doubled') {
    h.cards.push(at(c, 0));
    if (handValue(h.cards).bust) h.status = 'busted';
    return advance(s);
  }
  if (c.length === 2) {
    const next = at(s.hands, s.activeHand + 1);
    h.cards.push(at(c, 0));
    next.cards.push(at(c, 1));
    for (const x of [h, next]) {
      if ((x.splitAces && s.cfg.splitAcesOneCardOnly) || handValue(x.cards, { fromSplit: true }).total === 21) {
        x.status = 'stood';
      }
    }
    return advance(s);
  }
  h.cards.push(at(c, 0));
  const v = handValue(h.cards, { fromSplit: h.fromSplit });
  if (v.bust) h.status = 'busted';
  else if (v.total === 21) h.status = 'stood';
  return advance(s);
}

/** Move to the first hand still awaiting decisions, else to dealer play. */
function advance(s: RoundState): RoundState {
  const idx = s.hands.findIndex((h) => h.status === 'active');
  if (idx >= 0) {
    s.phase = 'player-turn';
    s.activeHand = idx;
    s.pending = 0;
    return s;
  }
  return dealerStep(s);
}

function dealerStep(s: RoundState): RoundState {
  s.phase = 'dealer-turn';
  s.activeHand = -1;
  s.dealer.holeRevealed = true;
  s.pending = 0;
  const needsPlay = s.hands.some((h) => h.status !== 'busted' && h.status !== 'blackjack');
  if (needsPlay) {
    const v = handValue(s.dealer.cards);
    if (v.total < 17 || (v.total === 17 && v.soft && s.cfg.dealerHitsSoft17)) {
      s.pending = 1;
      return s;
    }
  }
  return settle(s);
}

/** Compute results and credit bankroll. Idempotent on a settled state. */
export function settle(state: RoundState): RoundState {
  if (state.phase === 'settled') return state;
  const s = clone(state);
  const { num, den } = s.cfg.blackjackPayout;
  const dv = handValue(s.dealer.cards);
  const dealerBJ = dv.blackjack;
  const results: HandResult[] = s.hands.map((h) => {
    const pv = handValue(h.cards, { fromSplit: h.fromSplit });
    let outcome: HandResult['outcome'];
    let returned: number;
    if (pv.bust) {
      outcome = 'bust';
      returned = 0;
    } else if (pv.blackjack) {
      if (dealerBJ) {
        outcome = 'push';
        returned = h.bet;
      } else {
        outcome = 'blackjack';
        returned = h.bet + Math.floor((h.bet * num) / den);
      }
    } else if (dealerBJ) {
      outcome = 'lose';
      returned = 0;
    } else if (dv.bust || pv.total > dv.total) {
      outcome = 'win';
      returned = 2 * h.bet;
    } else if (pv.total === dv.total) {
      outcome = 'push';
      returned = h.bet;
    } else {
      outcome = 'lose';
      returned = 0;
    }
    return { outcome, returned, net: returned - h.bet };
  });
  s.bankroll += results.reduce((a, r) => a + r.returned, 0);
  s.results = results;
  s.phase = 'settled';
  s.pending = 0;
  s.activeHand = -1;
  s.dealer.holeRevealed = true;
  return s;
}

export const engine: Engine = { newRound, supply, apply, legalActions, settle, handValue };
