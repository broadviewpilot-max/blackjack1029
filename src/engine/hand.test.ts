import { describe, expect, it } from 'vitest';
import { handValue, isTenValue, rankPoints } from './index';
import { cards } from './testing/cards';

// [spec, total, soft, blackjack, bust, note]
const TABLE: [string, number, boolean, boolean, boolean, string][] = [
  ['A', 11, true, false, false, 'lone ace'],
  ['A A', 12, true, false, false, 'A,A is soft 12, never 22'],
  ['A A 9', 21, true, false, false, 'A,A,9 is soft 21'],
  ['A A A A 7', 21, true, false, false, 'four aces + 7'],
  ['A 6', 17, true, false, false, 'soft 17'],
  ['A 6 10', 17, false, false, false, 'ace forced to 1: hard 17'],
  ['10 10 A', 21, false, false, false, 'three-card 21 is not blackjack'],
  ['A K', 21, true, true, false, 'blackjack'],
  ['K A', 21, true, true, false, 'blackjack, ace second'],
  ['A 10', 21, true, true, false, 'blackjack with a ten'],
  ['A Q', 21, true, true, false, 'blackjack with a queen'],
  ['A J', 21, true, true, false, 'blackjack with a jack'],
  ['10 K', 20, false, false, false, 'two tens'],
  ['5 6 10', 21, false, false, false, 'hard 21'],
  ['10 6 K', 26, false, false, true, 'bust'],
  ['K Q 2', 22, false, false, true, 'bust at 22'],
  ['A 9 9 9', 28, false, false, true, 'ace as 1 still busts'],
  ['7 7 7', 21, false, false, false, 'three sevens'],
  ['2 3', 5, false, false, false, 'low hand'],
  ['A 5 5', 21, true, false, false, 'soft 21 on three cards'],
  ['A 2 3 4 5', 15, false, false, false, 'five-card hard 15'],
];

describe('handValue', () => {
  it.each(TABLE)('%s', (spec, total, soft, blackjack, bust) => {
    expect(handValue(cards(spec))).toEqual({ total, soft, blackjack, bust });
  });

  it('empty hand is 0', () => {
    expect(handValue([])).toEqual({ total: 0, soft: false, blackjack: false, bust: false });
  });

  it('split A,K is 21 but not blackjack', () => {
    const v = handValue(cards('AS KH'), { fromSplit: true });
    expect(v).toEqual({ total: 21, soft: true, blackjack: false, bust: false });
  });

  it('fromSplit does not change totals', () => {
    for (const [spec, total] of TABLE) {
      expect(handValue(cards(spec), { fromSplit: true }).total).toBe(total);
    }
  });
});

describe('rank points', () => {
  it('maps ranks', () => {
    expect(rankPoints('A')).toBe(1);
    expect(rankPoints('2')).toBe(2);
    expect(rankPoints('9')).toBe(9);
    for (const r of ['10', 'J', 'Q', 'K'] as const) {
      expect(rankPoints(r)).toBe(10);
      expect(isTenValue(r)).toBe(true);
    }
    expect(isTenValue('A')).toBe(false);
    expect(isTenValue('9')).toBe(false);
  });
});
