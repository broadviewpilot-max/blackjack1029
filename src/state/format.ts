import { handValue } from '../engine';
import type { Card, HandValue, PlayerHand, Rank, Suit } from '../types';

export const SUIT_WORD: Record<Suit, string> = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' };
export const RANK_WORD: Record<Rank, string> = {
  A: 'Ace', K: 'King', Q: 'Queen', J: 'Jack',
  '10': '10', '9': '9', '8': '8', '7': '7', '6': '6', '5': '5', '4': '4', '3': '3', '2': '2',
};

/** "Queen of hearts" (accessibility.md: `{card}`). */
export const cardName = (c: Card): string => `${RANK_WORD[c.rank]} of ${SUIT_WORD[c.suit]}`;

/** Spoken total: "17" or "soft 18". */
export const totalSpeech = (v: HandValue): string => (v.soft ? `soft ${v.total}` : String(v.total));

export function listAnd(items: string[]): string {
  if (items.length <= 1) return items.join('');
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

export const valueOfHand = (h: PlayerHand): HandValue => handValue(h.cards, { fromSplit: h.fromSplit });

/** Decompose a bet into chip values, largest first (used to rebuild the "remove last chip" stack). */
export function decompose(bet: number, chips: readonly number[]): number[] {
  const out: number[] = [];
  let left = bet;
  for (const c of [...chips].sort((a, b) => b - a)) {
    while (c > 0 && left >= c) {
      out.push(c);
      left -= c;
    }
  }
  return out;
}
