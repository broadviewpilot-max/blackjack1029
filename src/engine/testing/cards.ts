import type { Action, Card, EngineError, Rank, RoundState, RuleConfig, Suit } from '../../types';
import { apply, newRound, supply } from '../index';

let uid = 0;
const SUITS: Suit[] = ['S', 'H', 'D', 'C'];

/** cards('AS KH 10D') builds Card[] with unique ids. A bare rank ("A", "10") defaults to spades. */
export function cards(spec: string): Card[] {
  return spec
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const last = tok.slice(-1) as Suit;
      const hasSuit = SUITS.includes(last) && tok.length > 1;
      const rank = (hasSuit ? tok.slice(0, -1) : tok) as Rank;
      const suit: Suit = hasSuit ? last : 'S';
      uid += 1;
      return { id: `${rank}${suit}#t${uid}`, code: `${rank}${suit}`, rank, suit };
    });
}

/** Scripted table: a state plus a queue of cards the "shoe" will hand out in order. */
export interface Table {
  state: RoundState;
  queue: Card[];
}

/** Supply from the queue until the engine stops asking. Throws if the script runs dry. */
export function drain(t: Table): Table {
  while (t.state.pending > 0) {
    const need = t.state.pending;
    if (t.queue.length < need) throw new Error('scripted deck exhausted');
    const r = supply(t.state, t.queue.splice(0, need));
    if (!r.ok) throw new Error(`supply failed: ${r.error}`);
    t.state = r.value;
  }
  return t;
}

/** Start a round and deal: the first 4 cards are the deal (P, D-up, P, D-hole), the rest are draws. */
export function begin(deck: string, o: { cfg: RuleConfig; bankroll?: number; bet?: number }): Table {
  const r = newRound(o.cfg, o.bankroll ?? 1000, o.bet ?? 10);
  if (!r.ok) throw new Error(`newRound failed: ${r.error}`);
  return drain({ state: r.value, queue: cards(deck) });
}

/** Apply an action and drain follow-up draws. Throws on engine error. */
export function act(t: Table, action: Action): Table {
  const r = apply(t.state, action);
  if (!r.ok) throw new Error(`apply failed: ${r.error}`);
  t.state = r.value;
  return drain(t);
}

export type { EngineError };
