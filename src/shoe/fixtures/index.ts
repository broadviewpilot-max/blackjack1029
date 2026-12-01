/**
 * Synthetic API JSON. Derived from docs/deck-of-cards-api.md, NOT captured from the live API
 * (deckofcardsapi.com was unreachable from the build sandbox: HTTP 403 from the egress proxy).
 * Anything marked "guess" is a placeholder for behavior the docs do not show.
 */

const SUIT_WORD: Record<string, string> = { S: 'SPADES', H: 'HEARTS', D: 'DIAMONDS', C: 'CLUBS' };
const VALUE_WORD: Record<string, string> = { A: 'ACE', K: 'KING', Q: 'QUEEN', J: 'JACK', '0': '10' }; // ten as "10" is a guess

export interface ApiCardJson {
  code: string;
  image: string;
  images?: { svg: string; png: string };
  value: string;
  suit: string;
}

/** `code` uses the API form: "6H", "AS", "0D" (0 = ten). */
export function apiCard(code: string, opts: { noImages?: boolean; tenValue?: string } = {}): ApiCardJson {
  const c = code.toUpperCase();
  const r = c.charAt(0);
  const s = c.charAt(1);
  let value = VALUE_WORD[r] ?? r;
  if (r === '0' && opts.tenValue !== undefined) value = opts.tenValue;
  const base = `https://deckofcardsapi.com/static/img/${c}`;
  const card: ApiCardJson = { code: c, image: `${base}.png`, value, suit: SUIT_WORD[s] ?? s };
  if (!opts.noImages) card.images = { svg: `${base}.svg`, png: `${base}.png` };
  return card;
}

export function newShuffleJson(deckId = 'abc123def456', remaining: number | string = 312): Record<string, unknown> {
  return { success: true, deck_id: deckId, shuffled: true, remaining };
}

export function drawJson(
  deckId: string,
  codes: string[],
  remaining: number | string,
  opts: { noImages?: boolean; tenValue?: string } = {},
): Record<string, unknown> {
  return { success: true, deck_id: deckId, cards: codes.map((c) => apiCard(c, opts)), remaining };
}

/** Guess: the docs show no error body. Only `success: false` is certain from the docs' contract. */
export function successFalseJson(error = 'synthetic failure'): Record<string, unknown> {
  return { success: false, error };
}
