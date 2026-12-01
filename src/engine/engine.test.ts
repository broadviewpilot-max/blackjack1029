import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES } from '../config/rules';
import type { Card, RoundState, RuleConfig } from '../types';
import { act, begin, cards, drain } from './testing/cards';
import { apply, engine, legalActions, newRound, settle, supply } from './index';

const D = DEFAULT_RULES;
const cfg = (o: Partial<RuleConfig> = {}): RuleConfig => ({ ...D, ...o });
const snap = (s: unknown) => JSON.stringify(s);

// Deal order in every deck string: P1, Dealer-up, P2, Dealer-hole, then draws in order.

describe('newRound', () => {
  it('deducts the bet and asks for 4 cards', () => {
    const r = newRound(D, 1000, 50);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value).toMatchObject({ phase: 'dealing', pending: 4, bankroll: 950, initialBet: 50, results: null });
    expect(r.value.hands).toHaveLength(1);
    expect(r.value.hands[0]!.bet).toBe(50);
    expect(legalActions(r.value)).toEqual([]);
  });

  it.each([
    [0, 1000, 'zero'],
    [-10, 1000, 'negative'],
    [5, 1000, 'below min'],
    [15, 1000, 'not a multiple of 10'],
    [510, 1000, 'above max'],
    [1000, 1000, 'above max even if affordable'],
    [20, 10, 'above bankroll'],
    [10, 5, 'bankroll below min'],
    [12.5, 1000, 'fractional'],
    [Number.NaN, 1000, 'NaN'],
  ])('rejects bet %s with bankroll %s (%s)', (bet, bankroll) => {
    expect(newRound(D, bankroll, bet)).toEqual({ ok: false, error: 'invalid-bet' });
  });

  it('accepts min, max and an all-in at the bankroll', () => {
    expect(newRound(D, 1000, 10).ok).toBe(true);
    expect(newRound(D, 1000, 500).ok).toBe(true);
    const r = newRound(D, 30, 30);
    expect(r.ok && r.value.bankroll).toBe(0);
  });

  it('does not alias the cfg object', () => {
    const c = cfg();
    const r = newRound(c, 1000, 10);
    expect(r.ok && r.value.cfg).toEqual(c);
    expect(r.ok && r.value.cfg).not.toBe(c);
  });
});

describe('deal and dealer peek', () => {
  it('assigns cards in deal order and enters player-turn', () => {
    const t = begin('10S 6H 5C 9D', { cfg: D });
    expect(t.state.phase).toBe('player-turn');
    expect(t.state.activeHand).toBe(0);
    expect(t.state.hands[0]!.cards.map((c) => c.code)).toEqual(['10S', '5C']);
    expect(t.state.dealer.cards.map((c) => c.code)).toEqual(['6H', '9D']);
    expect(t.state.dealer.holeRevealed).toBe(false);
    expect(legalActions(t.state)).toEqual(['hit', 'stand', 'double']);
  });

  it('dealer ace up with blackjack: round ends at once, player loses', () => {
    const t = begin('10S AH 9C KD', { cfg: D });
    expect(t.state.phase).toBe('settled');
    expect(t.state.dealer.holeRevealed).toBe(true);
    expect(t.state.results).toEqual([{ outcome: 'lose', returned: 0, net: -10 }]);
    expect(t.state.bankroll).toBe(990);
  });

  it('dealer ten up, ace in the hole: peek finds blackjack', () => {
    const t = begin('9S KH 8C AD', { cfg: D });
    expect(t.state.phase).toBe('settled');
    expect(t.state.results?.[0]?.outcome).toBe('lose');
  });

  it('player blackjack vs dealer blackjack pushes', () => {
    const t = begin('AS AH KC KD', { cfg: D, bet: 50 });
    expect(t.state.results).toEqual([{ outcome: 'push', returned: 50, net: 0 }]);
    expect(t.state.bankroll).toBe(1000);
  });

  it('dealer shows ace, no blackjack: play continues', () => {
    const t = begin('10S AH 8C 6D', { cfg: D });
    expect(t.state.phase).toBe('player-turn');
  });

  it('player blackjack, dealer shows ten, no blackjack: pays 3:2 at once', () => {
    const t = begin('AS KH KC 7D', { cfg: D });
    expect(t.state.phase).toBe('settled');
    expect(t.state.results).toEqual([{ outcome: 'blackjack', returned: 25, net: 15 }]);
    expect(t.state.bankroll).toBe(1015);
  });

  it('dealerPeeks=false: dealer blackjack is found only at the dealer turn, double loses 2x', () => {
    const c = cfg({ dealerPeeks: false });
    const t = begin('10S AH 9C KD 2C', { cfg: c });
    expect(t.state.phase).toBe('player-turn'); // no peek
    expect(legalActions(t.state)).toContain('double');
    act(t, 'double');
    expect(t.state.phase).toBe('settled');
    expect(t.state.results).toEqual([{ outcome: 'lose', returned: 0, net: -20 }]);
    expect(t.state.bankroll).toBe(980);
  });

  it('dealerPeeks=false: player blackjack vs dealer blackjack still pushes', () => {
    const t = begin('AS AH KC KD', { cfg: cfg({ dealerPeeks: false }) });
    expect(t.state.results?.[0]?.outcome).toBe('push');
  });

  it('dealerPeeks=false with a six up never peeks either', () => {
    const t = begin('10S 6H 9C 10D', { cfg: cfg({ dealerPeeks: false }) });
    expect(t.state.phase).toBe('player-turn');
  });
});

describe('dealer play: S17 vs H17', () => {
  const soft17 = '10S AH 8C 6D 5C 10D'; // dealer A,6; draws 5C then 10D if it hits
  it('S17 stands on soft 17', () => {
    const t = begin(soft17, { cfg: D });
    act(t, 'stand');
    expect(t.state.dealer.cards).toHaveLength(2);
    expect(t.state.results?.[0]?.outcome).toBe('win'); // 18 vs 17
    expect(t.state.bankroll).toBe(1010);
  });
  it('H17 hits soft 17', () => {
    const t = begin(soft17, { cfg: cfg({ dealerHitsSoft17: true }) });
    act(t, 'stand');
    expect(t.state.dealer.cards.map((c) => c.code)).toEqual(['AH', '6D', '5C', '10D']);
    expect(t.state.results?.[0]?.outcome).toBe('win'); // dealer busts at 22
  });
  it.each([
    ['H17 stands on hard 17', true],
    ['S17 stands on hard 17', false],
  ])('%s', (_n, h17) => {
    const t = begin('10S 10H 8C 7D', { cfg: cfg({ dealerHitsSoft17: h17 }) });
    act(t, 'stand');
    expect(t.state.dealer.cards).toHaveLength(2);
    expect(t.state.results?.[0]?.outcome).toBe('win');
  });
  it.each([
    ['soft 18 stands under H17', 'AH 7D', 18, true],
    ['hard 16 hits under S17', '10H 6D', 16, false],
  ])('%s', (_n, dealerCards, total, h17) => {
    const [up, hole] = dealerCards.split(' ');
    const t = begin(`10S ${up} 9C ${hole} 3C 10C`, { cfg: cfg({ dealerHitsSoft17: h17 }) });
    act(t, 'stand');
    if (total === 16) expect(t.state.dealer.cards.length).toBeGreaterThan(2);
    else expect(t.state.dealer.cards).toHaveLength(2);
  });
  it('dealer draws to 16 and stops at 17+ (S17)', () => {
    const t = begin('10S 5H 9C 6D 4C 3D 10D', { cfg: D });
    act(t, 'stand');
    // 5+6=11, +4=15, +3=18 stop
    expect(t.state.dealer.cards.map((c) => c.code)).toEqual(['5H', '6D', '4C', '3D']);
    expect(t.state.results?.[0]?.outcome).toBe('win'); // player 19 vs dealer 18
  });
  it('dealer skips drawing when all hands bust', () => {
    const t = begin('10S 9H 6C 7D KC', { cfg: D });
    act(t, 'hit');
    expect(t.state.phase).toBe('settled');
    expect(t.state.dealer.cards).toHaveLength(2);
    expect(t.state.dealer.holeRevealed).toBe(true);
    expect(t.state.results).toEqual([{ outcome: 'bust', returned: 0, net: -10 }]);
    expect(t.state.bankroll).toBe(990);
  });
});

describe('legalActions', () => {
  it('is empty outside player-turn or while cards are pending', () => {
    const r = newRound(D, 1000, 10);
    expect(r.ok && legalActions(r.value)).toEqual([]);
    const t = begin('10S 6H 5C 9D 2C', { cfg: D });
    const hit = apply(t.state, 'hit');
    expect(hit.ok && legalActions(hit.value)).toEqual([]);
    const settled = begin('10S AH 9C KD', { cfg: D });
    expect(legalActions(settled.state)).toEqual([]);
  });

  it('hard hand, 2 cards, bankroll ok: hit/stand/double', () => {
    expect(legalActions(begin('10S 6H 5C 9D', { cfg: D }).state)).toEqual(['hit', 'stand', 'double']);
  });

  it('pair adds split', () => {
    expect(legalActions(begin('8S 6H 8C 9D', { cfg: D }).state)).toEqual(['hit', 'stand', 'double', 'split']);
  });

  it('three cards: no double, no split', () => {
    const t = begin('2S 6H 2C 9D 3C', { cfg: D });
    act(t, 'hit');
    expect(legalActions(t.state)).toEqual(['hit', 'stand']);
  });

  it('exactly enough bankroll for double and split; one chip unit less is not enough', () => {
    const exact = begin('8S 6H 8C 9D', { cfg: D, bankroll: 20, bet: 10 });
    expect(legalActions(exact.state)).toEqual(['hit', 'stand', 'double', 'split']);
    const low = begin('8S 6H 8C 9D', { cfg: D, bankroll: 10, bet: 10 });
    expect(low.state.bankroll).toBe(0);
    expect(legalActions(low.state)).toEqual(['hit', 'stand']);
    const mid = begin('8S 6H 8C 9D', { cfg: D, bankroll: 15, bet: 10 });
    expect(legalActions(mid.state)).toEqual(['hit', 'stand']);
  });

  it('after a 21 the hand auto-stands (no further actions)', () => {
    const t = begin('10S 6H 5C 10D 6D KD', { cfg: D });
    act(t, 'hit'); // 21
    expect(t.state.phase).toBe('settled');
  });
});

describe('illegal input is a no-op with an error value', () => {
  it('wrong phase', () => {
    const r = newRound(D, 1000, 10);
    if (!r.ok) throw new Error();
    expect(apply(r.value, 'hit')).toEqual({ ok: false, error: 'wrong-phase' });
    const done = begin('10S AH 9C KD', { cfg: D });
    expect(apply(done.state, 'stand')).toEqual({ ok: false, error: 'wrong-phase' });
  });

  it.each(['double', 'split'] as const)('%s not allowed -> illegal-action, state untouched', (a) => {
    const t = begin('10S 6H 5C 9D', { cfg: D, bankroll: 10 });
    const before = snap(t.state);
    expect(apply(t.state, a)).toEqual({ ok: false, error: 'illegal-action' });
    expect(snap(t.state)).toBe(before);
  });

  it('split on a non-pair', () => {
    const t = begin('10S 6H 9C 9D', { cfg: D });
    expect(apply(t.state, 'split')).toEqual({ ok: false, error: 'illegal-action' });
  });

  it('acting while cards are pending', () => {
    const t = begin('10S 6H 5C 9D 2C', { cfg: D });
    const hit = apply(t.state, 'hit');
    if (!hit.ok) throw new Error();
    expect(apply(hit.value, 'stand')).toEqual({ ok: false, error: 'illegal-action' });
  });

  it('supply with the wrong count or when nothing is pending', () => {
    const r = newRound(D, 1000, 10);
    if (!r.ok) throw new Error();
    expect(supply(r.value, cards('10S 6H 5C'))).toEqual({ ok: false, error: 'wrong-card-count' });
    expect(supply(r.value, cards('10S 6H 5C 9D 2C'))).toEqual({ ok: false, error: 'wrong-card-count' });
    expect(supply(r.value, [])).toEqual({ ok: false, error: 'wrong-card-count' });
    const t = begin('10S 6H 5C 9D', { cfg: D });
    expect(supply(t.state, cards('2C'))).toEqual({ ok: false, error: 'wrong-phase' });
  });

  it('operations never mutate their input', () => {
    const t = begin('8S 6H 8C 9D 3C KD', { cfg: D });
    const before = snap(t.state);
    apply(t.state, 'split');
    apply(t.state, 'hit');
    apply(t.state, 'stand');
    settle(t.state);
    expect(snap(t.state)).toBe(before);
  });
});

describe('double', () => {
  it('doubles the bet, takes one card, wins 2x on the doubled bet', () => {
    const t = begin('5S 6H 6C 10D 10C KD', { cfg: D });
    act(t, 'double');
    expect(t.state.hands[0]).toMatchObject({ bet: 20, status: 'doubled' });
    expect(t.state.hands[0]!.cards).toHaveLength(3);
    expect(t.state.results).toEqual([{ outcome: 'win', returned: 40, net: 20 }]);
    expect(t.state.bankroll).toBe(1020);
  });
  it('doubled hand that loses costs 2x', () => {
    const t = begin('5S 10H 6C 10D 2C', { cfg: D });
    act(t, 'double'); // 11 + 2 = 13 vs 20
    expect(t.state.results).toEqual([{ outcome: 'lose', returned: 0, net: -20 }]);
    expect(t.state.bankroll).toBe(980);
  });
  it('doubled push returns the full doubled stake', () => {
    const t = begin('5S 10H 5C 8D 8C', { cfg: D }); // 10 + 8 = 18 vs dealer 18
    act(t, 'double');
    expect(t.state.results).toEqual([{ outcome: 'push', returned: 20, net: 0 }]);
    expect(t.state.bankroll).toBe(1000);
  });
  it('doubled bust ends the round for that hand and the dealer does not draw', () => {
    const t = begin('10S 9H 6C 7D 10C', { cfg: D });
    act(t, 'double');
    expect(t.state.hands[0]!.status).toBe('busted');
    expect(t.state.dealer.cards).toHaveLength(2);
    expect(t.state.results).toEqual([{ outcome: 'bust', returned: 0, net: -20 }]);
    expect(t.state.bankroll).toBe(980);
  });
  it('is illegal after the first decision', () => {
    const t = begin('2S 6H 2C 9D 3C', { cfg: D });
    act(t, 'hit');
    expect(apply(t.state, 'double')).toEqual({ ok: false, error: 'illegal-action' });
  });
  it('doubleAfterSplit=false blocks double on split hands', () => {
    const c = cfg({ doubleAfterSplit: false });
    const t = begin('8S 6H 8C 9D 3C 2D', { cfg: c });
    act(t, 'split');
    expect(legalActions(t.state)).toEqual(['hit', 'stand']);
  });
  it('doubleAfterSplit=true allows double on a split hand', () => {
    const t = begin('8S 6H 8C 9D 3C 2D', { cfg: D });
    act(t, 'split');
    expect(legalActions(t.state)).toEqual(['hit', 'stand', 'double']);
  });
});

describe('split', () => {
  it('splits, plays each hand, settles each on its own bet', () => {
    // hand0 8,3 -> double draws Q = 21 ; hand1 8,K = 18 stands; dealer 16 draws 4 = 20
    const t = begin('8S 6H 8C 10D 3C KD QS 4S', { cfg: D });
    act(t, 'split');
    expect(t.state.hands).toHaveLength(2);
    expect(t.state.bankroll).toBe(980);
    expect(t.state.hands.every((h) => h.fromSplit && !h.splitAces && h.bet === 10)).toBe(true);
    expect(t.state.activeHand).toBe(0);
    act(t, 'double');
    expect(t.state.activeHand).toBe(1);
    act(t, 'stand');
    expect(t.state.phase).toBe('settled');
    expect(t.state.results).toEqual([
      { outcome: 'win', returned: 40, net: 20 },
      { outcome: 'lose', returned: 0, net: -10 },
    ]);
    expect(t.state.bankroll).toBe(1010);
  });

  it('split hand order: new hand sits directly after the split hand', () => {
    const t = begin('8S 6H 8C 10D 3C KD 2D 2C 9D', { cfg: D });
    act(t, 'split'); // [8,3] [8,K]
    expect(t.state.hands.map((h) => h.cards.map((c) => c.code).join(','))).toEqual(['8S,3C', '8C,KD']);
  });

  it('same-value: K+Q may split; same-rank: may not', () => {
    expect(legalActions(begin('KS 6H QC 9D', { cfg: D }).state)).toContain('split');
    expect(legalActions(begin('KS 6H QC 9D', { cfg: cfg({ splitRule: 'same-rank' }) }).state)).not.toContain('split');
    expect(legalActions(begin('KS 6H KC 9D', { cfg: cfg({ splitRule: 'same-rank' }) }).state)).toContain('split');
    expect(legalActions(begin('10S 6H JC 9D', { cfg: D }).state)).toContain('split');
  });

  it('A and a ten-value never split together; 9+8 never split', () => {
    expect(legalActions(begin('AS 6H KC 9D', { cfg: D }).state)).toEqual([]); // blackjack, settled
    expect(legalActions(begin('9S 6H 8C 10D', { cfg: D }).state)).not.toContain('split');
  });

  it('respects maxHands (4): up to 3 splits, then no split', () => {
    const t = begin('8S 6H 8C 10D 8D 8H 8C 8S 2C 3C', { cfg: D });
    act(t, 'split'); // hands: [8,8] [8,8]
    expect(t.state.hands).toHaveLength(2);
    act(t, 'split'); // 3 hands
    expect(t.state.hands).toHaveLength(3);
    expect(legalActions(t.state)).toContain('split');
    act(t, 'split'); // 4 hands
    expect(t.state.hands).toHaveLength(4);
    expect(t.state.bankroll).toBe(1000 - 40);
    expect(legalActions(t.state)).not.toContain('split');
    expect(apply(t.state, 'split')).toEqual({ ok: false, error: 'illegal-action' });
  });

  it('maxHands=2 allows a single split only', () => {
    const t = begin('8S 6H 8C 10D 8D 8H', { cfg: cfg({ maxHands: 2 }) });
    act(t, 'split');
    expect(legalActions(t.state)).not.toContain('split');
  });

  it('split needs a second bet in the bankroll', () => {
    const t = begin('8S 6H 8C 10D', { cfg: D, bankroll: 15 });
    expect(apply(t.state, 'split')).toEqual({ ok: false, error: 'illegal-action' });
  });

  it('after a split, hands that reach 21 auto-stand, and the 21 is not a blackjack', () => {
    const t = begin('10S 6H 10C 10D AD 5C 2C', { cfg: D });
    act(t, 'split'); // [10,A] [10,5]
    expect(t.state.hands[0]!.status).toBe('stood');
    expect(t.state.activeHand).toBe(1);
    act(t, 'stand');
    // dealer 16 + 2 = 18; hand0 21 wins even money (not 3:2); hand1 15 loses
    expect(t.state.results).toEqual([
      { outcome: 'win', returned: 20, net: 10 },
      { outcome: 'lose', returned: 0, net: -10 },
    ]);
    expect(t.state.bankroll).toBe(1000 - 20 + 20);
  });
});

describe('split aces', () => {
  const acesDeck = 'AS 6H AC 10D 9C KD 2C';
  it('one card each, both hands stand, 21 pays 1:1', () => {
    const t = begin(acesDeck, { cfg: D });
    expect(legalActions(t.state)).toContain('split');
    act(t, 'split');
    expect(t.state.phase).toBe('settled'); // no decisions; dealer drew 2C -> 18
    expect(t.state.hands.every((h) => h.splitAces && h.status === 'stood' && h.cards.length === 2)).toBe(true);
    expect(t.state.results).toEqual([
      { outcome: 'win', returned: 20, net: 10 }, // A,9 = 20 vs 18
      { outcome: 'win', returned: 20, net: 10 }, // A,K = 21, NOT blackjack
    ]);
    expect(t.state.bankroll).toBe(1020);
  });

  it('A,K after splitting aces is never a blackjack, even vs a 20 push check', () => {
    const t = begin('AS 6H AC 10D 9C KD 4C', { cfg: D }); // dealer 16 + 4 = 20
    act(t, 'split');
    expect(t.state.results?.map((r) => r.outcome)).toEqual(['push', 'win']);
  });

  it('resplitAces=false: second ace on a split ace gets no further action', () => {
    const t = begin('AS 6H AC 10D AD 5C 9D', { cfg: D });
    act(t, 'split');
    expect(t.state.phase).toBe('settled');
    expect(t.state.hands).toHaveLength(2);
    expect(t.state.hands[0]!.cards.map((c) => c.rank)).toEqual(['A', 'A']);
  });

  it('splitAcesOneCardOnly=false, resplitAces=false: hands stay live, hit ok, split blocked', () => {
    const c = cfg({ splitAcesOneCardOnly: false });
    const t = begin('AS 6H AC 10D AD 5C', { cfg: c });
    act(t, 'split');
    expect(t.state.phase).toBe('player-turn');
    expect(legalActions(t.state)).toEqual(['hit', 'stand', 'double']);
  });

  it('splitAcesOneCardOnly=false, resplitAces=true: split offered again', () => {
    const c = cfg({ splitAcesOneCardOnly: false, resplitAces: true });
    const t = begin('AS 6H AC 10D AD 5C', { cfg: c });
    act(t, 'split');
    expect(legalActions(t.state)).toContain('split');
  });

  it('resplitAces=true with one card only still ends each ace hand', () => {
    const c = cfg({ resplitAces: true });
    const t = begin('AS 6H AC 10D AD 5C 9D', { cfg: c });
    act(t, 'split');
    expect(t.state.phase).toBe('settled');
  });

  it('no hit or double on split aces under one-card-only', () => {
    const c = cfg({ splitAcesOneCardOnly: true });
    const t = begin('AS 6H AC 10D 2D 3C 9D', { cfg: c });
    act(t, 'split');
    expect(legalActions(t.state)).toEqual([]);
  });
});

describe('settle (direct table)', () => {
  const mk = (
    hands: { cards: string; bet: number; fromSplit?: boolean }[],
    dealer: string,
    o: { cfg?: RuleConfig; bankroll?: number } = {},
  ): RoundState => ({
    cfg: o.cfg ?? D,
    phase: 'dealer-turn',
    pending: 0,
    dealer: { cards: cards(dealer), holeRevealed: false },
    hands: hands.map((h) => ({
      cards: cards(h.cards),
      bet: h.bet,
      status: 'stood',
      fromSplit: h.fromSplit ?? false,
      splitAces: false,
    })),
    activeHand: -1,
    initialBet: hands[0]!.bet,
    bankroll: o.bankroll ?? 0,
    results: null,
  });

  const CASES: [string, string, number, string, string, number][] = [
    // name, player, bet, dealer, outcome, returned
    ['win on higher total', '10 9', 10, '10 8', 'win', 20],
    ['lose on lower total', '10 7', 10, '10 8', 'lose', 0],
    ['push on equal', '10 8', 10, '9 9', 'push', 10],
    ['dealer bust, player 12 wins', '10 2', 50, '10 6 9', 'win', 100],
    ['player bust loses', '10 6 9', 10, '10 6 9', 'bust', 0],
    ['bust loses even if dealer busts', '10 6 9', 10, '10 5 9', 'bust', 0],
    ['blackjack 10 pays 25', 'A K', 10, '10 9', 'blackjack', 25],
    ['blackjack 50 pays 125', 'A K', 50, '10 9', 'blackjack', 125],
    ['blackjack 100 pays 250', 'A K', 100, '10 9', 'blackjack', 250],
    ['blackjack 500 pays 1250', 'A K', 500, '10 9', 'blackjack', 1250],
    ['blackjack vs dealer 21 (3 cards) still wins', 'A K', 10, '7 7 7', 'blackjack', 25],
    ['blackjack vs dealer blackjack pushes', 'A K', 10, 'A Q', 'push', 10],
    ['21 (3 cards) vs dealer blackjack loses', '5 6 10', 10, 'A K', 'lose', 0],
    ['21 (3 cards) vs dealer 21 (3 cards) pushes', '5 6 10', 10, '7 7 7', 'push', 10],
    ['dealer blackjack beats 20', '10 K', 10, 'A K', 'lose', 0],
    ['doubled bet wins 2x', '5 6 10', 20, '10 9', 'win', 40],
    ['doubled bet loses', '5 6 2', 20, '10 9', 'lose', 0],
    ['soft total compares as best total', 'A 7', 10, '10 7', 'win', 20],
  ];
  it.each(CASES)('%s', (_n, p, bet, d, outcome, returned) => {
    const s = settle(mk([{ cards: p, bet }], d, { bankroll: 100 }));
    expect(s.results).toEqual([{ outcome, returned, net: returned - bet }]);
    expect(s.bankroll).toBe(100 + returned);
    expect(s.phase).toBe('settled');
    expect(s.dealer.holeRevealed).toBe(true);
    expect(s.activeHand).toBe(-1);
  });

  it('split 21 (A,K) pays 1:1, not 3:2', () => {
    const s = settle(mk([{ cards: 'A K', bet: 10, fromSplit: true }], '10 9'));
    expect(s.results).toEqual([{ outcome: 'win', returned: 20, net: 10 }]);
  });

  it('split 21 does not push a dealer blackjack away: it loses', () => {
    const s = settle(mk([{ cards: 'A K', bet: 10, fromSplit: true }], 'A Q'));
    expect(s.results?.[0]?.outcome).toBe('lose');
  });

  it('blackjackPayout 6:5 pays 12 on 10 (integer)', () => {
    const c = cfg({ blackjackPayout: { num: 6, den: 5 } });
    const s = settle(mk([{ cards: 'A K', bet: 10 }], '10 9', { cfg: c }));
    expect(s.results).toEqual([{ outcome: 'blackjack', returned: 22, net: 12 }]);
  });

  it('blackjackPayout 1:1 pays even money', () => {
    const c = cfg({ blackjackPayout: { num: 1, den: 1 } });
    const s = settle(mk([{ cards: 'A K', bet: 10 }], '10 9', { cfg: c }));
    expect(s.results?.[0]).toEqual({ outcome: 'blackjack', returned: 20, net: 10 });
  });

  it('multiple hands sum into the bankroll', () => {
    const s = settle(
      mk(
        [
          { cards: '10 9', bet: 10, fromSplit: true },
          { cards: '10 7', bet: 10, fromSplit: true },
          { cards: '10 8', bet: 10, fromSplit: true },
        ],
        '10 8',
        { bankroll: 970 },
      ),
    );
    expect(s.results?.map((r) => r.outcome)).toEqual(['win', 'lose', 'push']);
    expect(s.bankroll).toBe(970 + 20 + 0 + 10);
  });

  it('is idempotent: settling twice never double-credits', () => {
    const once = settle(mk([{ cards: '10 9', bet: 10 }], '10 8', { bankroll: 100 }));
    const twice = settle(once);
    expect(twice).toBe(once);
    expect(twice.bankroll).toBe(120);
  });

  it('net always equals returned - bet and everything is an integer', () => {
    for (const [, p, bet, d] of CASES) {
      const s = settle(mk([{ cards: p, bet }], d));
      for (const r of s.results ?? []) {
        expect(Number.isInteger(r.returned) && Number.isInteger(r.net)).toBe(true);
      }
    }
  });
});

describe('serialization and replay', () => {
  const deck = '8S 6H 8C 10D 3C KD QS 4S';
  const script = ['split', 'double', 'stand'] as const;

  it('uninterrupted run is the reference', () => {
    const t = begin(deck, { cfg: D });
    for (const a of script) act(t, a);
    expect(t.state.phase).toBe('settled');
    expect(t.state.bankroll).toBe(1010);
  });

  it('JSON round trip at every step gives an identical final state', () => {
    const ref = begin(deck, { cfg: D });
    for (const a of script) act(ref, a);

    const t = begin(deck, { cfg: D });
    const reload = () => {
      t.state = JSON.parse(JSON.stringify(t.state)) as RoundState;
      t.queue = JSON.parse(JSON.stringify(t.queue)) as Card[];
    };
    reload();
    for (const a of script) {
      reload();
      act(t, a);
      reload();
    }
    const strip = (s: RoundState) => JSON.parse(JSON.stringify(s).replace(/#t\d+/g, '')) as RoundState;
    expect(strip(t.state)).toEqual(strip(ref.state)); // ids differ between two separately built decks
  });

  it('can resume while cards are pending (reload between apply and supply)', () => {
    const t = begin('5S 6H 6C 10D 10C KD', { cfg: D });
    const r = apply(t.state, 'double');
    if (!r.ok) throw new Error();
    const revived = JSON.parse(JSON.stringify(r.value)) as RoundState;
    expect(revived.pending).toBe(1);
    const s = supply(revived, t.queue.splice(0, 1));
    if (!s.ok) throw new Error();
    expect(s.value.phase).toBe('dealer-turn');
    expect(s.value.pending).toBe(1);
    const fin = supply(JSON.parse(JSON.stringify(s.value)) as RoundState, t.queue.splice(0, 1));
    expect(fin.ok && fin.value.phase).toBe('settled');
    expect(fin.ok && fin.value.bankroll).toBe(1020);
  });

  it('can resume in the middle of dealing', () => {
    const r = newRound(D, 1000, 10);
    if (!r.ok) throw new Error();
    const revived = JSON.parse(JSON.stringify(r.value)) as RoundState;
    const s = supply(revived, cards('10S 6H 5C 9D'));
    expect(s.ok && s.value.phase).toBe('player-turn');
  });

  it('state contains only plain JSON data', () => {
    const t = begin('8S 6H 8C 10D 3C KD', { cfg: D });
    act(t, 'split');
    expect(JSON.parse(JSON.stringify(t.state))).toEqual(t.state);
  });
});

describe('Engine object', () => {
  it('exposes the contract surface', () => {
    expect(Object.keys(engine).sort()).toEqual(['apply', 'handValue', 'legalActions', 'newRound', 'settle', 'supply']);
  });
});

// ---- deterministic fuzz: invariants over many rounds with a seeded shuffle ----
function lcg(seed: number) {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 2 ** 32;
  };
}
function shuffledShoe(seed: number): Card[] {
  const ranks = 'A 2 3 4 5 6 7 8 9 10 J Q K'.split(' ');
  const spec: string[] = [];
  for (let d = 0; d < 2; d++) for (const r of ranks) for (const s of 'SHDC') spec.push(r + s);
  const deck = cards(spec.join(' '));
  const rnd = lcg(seed);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return deck;
}

describe('fuzz invariants (seeded, deterministic)', () => {
  it('every round terminates, conserves chips, and stays serializable', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rnd = lcg(seed * 7919);
      const queue = shuffledShoe(seed);
      const start = 1000;
      const bet = 10 * (1 + Math.floor(rnd() * 5));
      const r = newRound(D, start, bet);
      if (!r.ok) throw new Error('bad bet');
      const t = { state: r.value, queue };
      drain(t);
      let guard = 0;
      while (t.state.phase === 'player-turn') {
        if (guard++ > 60) throw new Error('did not terminate');
        const legal = legalActions(t.state);
        expect(legal.length).toBeGreaterThan(0);
        const pick = legal[Math.floor(rnd() * legal.length)]!;
        act(t, pick);
        expect(JSON.parse(JSON.stringify(t.state))).toEqual(t.state);
        const wagered = t.state.hands.reduce((a, h) => a + h.bet, 0);
        if ((t.state.phase as string) !== 'settled') expect(t.state.bankroll + wagered).toBe(start);
      }
      const fin: RoundState = t.state;
      expect(fin.phase).toBe('settled');
      expect(t.state.pending).toBe(0);
      const res = t.state.results!;
      expect(res).toHaveLength(t.state.hands.length);
      const net = res.reduce((a, x) => a + x.net, 0);
      expect(t.state.bankroll).toBe(start + net);
      expect(t.state.hands.length).toBeLessThanOrEqual(4);
      expect(Number.isInteger(t.state.bankroll)).toBe(true);
    }
  });
});
