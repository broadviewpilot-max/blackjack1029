import type { Card, HandValue, Rank } from '../types';

/** Points for a rank, aces counted as 1 (the "hard" count). */
export function rankPoints(rank: Rank): number {
  if (rank === 'A') return 1;
  if (rank === 'K' || rank === 'Q' || rank === 'J' || rank === '10') return 10;
  return Number(rank);
}

/** True for 10, J, Q, K. */
export function isTenValue(rank: Rank): boolean {
  return rankPoints(rank) === 10 && rank !== 'A';
}

/**
 * Value of a hand. Pure. Algorithm: hard = aces as 1; if any ace and hard + 10 <= 21,
 * total = hard + 10 (soft). Blackjack = exactly two cards totalling 21, not from a split.
 */
export function handValue(cards: Card[], opts: { fromSplit?: boolean } = {}): HandValue {
  let hard = 0;
  let aces = 0;
  for (const c of cards) {
    hard += rankPoints(c.rank);
    if (c.rank === 'A') aces += 1;
  }
  const soft = aces > 0 && hard + 10 <= 21;
  const total = soft ? hard + 10 : hard;
  return {
    total,
    soft,
    blackjack: !opts.fromSplit && cards.length === 2 && total === 21,
    bust: hard > 21,
  };
}
