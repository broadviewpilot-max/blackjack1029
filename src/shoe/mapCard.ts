import type { Card, Rank, Result, Suit } from '../types';

export const RANKS: readonly Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const SUITS: readonly Suit[] = ['S', 'H', 'D', 'C'];

const VALUE_TO_RANK: Readonly<Record<string, Rank>> = {
  ACE: 'A', KING: 'K', QUEEN: 'Q', JACK: 'J',
  '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
  '10': '10',
  '0': '10', // tolerated; the ten's `value` string is unverified (docs open question 3)
};
const SUIT_WORD: Readonly<Record<string, Suit>> = { SPADES: 'S', HEARTS: 'H', DIAMONDS: 'D', CLUBS: 'C' };
const CODE_RANK: Readonly<Record<string, Rank>> = {
  A: 'A', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
  '0': '10', J: 'J', Q: 'Q', K: 'K',
};

export function isRank(v: unknown): v is Rank {
  return typeof v === 'string' && (RANKS as readonly string[]).includes(v);
}
export function isSuit(v: unknown): v is Suit {
  return typeof v === 'string' && (SUITS as readonly string[]).includes(v);
}

export function makeCard(rank: Rank, suit: Suit, uid: number): Card {
  const code = `${rank}${suit}`;
  return { id: `${code}#${uid}`, code, rank, suit };
}

export interface RankSuit { rank: Rank; suit: Suit }

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Map one API card object to rank and suit. Image fields are ignored (ADR 0003).
 * The code (`0` = ten) and the value/suit words must agree, else the card is rejected.
 */
export function mapApiCard(raw: unknown): Result<RankSuit, string> {
  if (!isRecord(raw)) return { ok: false, error: 'card is not an object' };
  const { code, value, suit } = raw;
  if (typeof code !== 'string' || code.length !== 2) return { ok: false, error: 'card.code missing or malformed' };
  if (typeof value !== 'string') return { ok: false, error: 'card.value missing' };
  if (typeof suit !== 'string') return { ok: false, error: 'card.suit missing' };

  const up = code.toUpperCase();
  const codeRank = CODE_RANK[up.charAt(0)];
  const codeSuit = SUITS.find((s) => s === up.charAt(1));
  const valueRank = VALUE_TO_RANK[value.toUpperCase()];
  const suitFromWord = SUIT_WORD[suit.toUpperCase()];
  if (!codeRank || !codeSuit) return { ok: false, error: `unknown card code "${code}"` };
  if (!valueRank) return { ok: false, error: `unknown card value "${value}"` };
  if (!suitFromWord) return { ok: false, error: `unknown card suit "${suit}"` };
  if (codeRank !== valueRank || codeSuit !== suitFromWord) {
    return { ok: false, error: `card code "${code}" disagrees with value "${value}" / suit "${suit}"` };
  }
  return { ok: true, value: { rank: codeRank, suit: codeSuit } };
}

/** Validate a Card that came from persisted data. */
export function isValidCard(v: unknown): v is Card {
  if (!isRecord(v)) return false;
  return (
    typeof v.id === 'string' && v.id.length > 0 &&
    isRank(v.rank) && isSuit(v.suit) &&
    v.code === `${v.rank}${v.suit}`
  );
}
