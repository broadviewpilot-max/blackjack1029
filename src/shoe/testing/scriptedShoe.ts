import type { Card, Rank, Result, ShoeError, ShoeProvider, ShoeSnapshot, ShoeStatus, Suit } from '../../types';
import { isRank, isSuit, makeCard } from '../mapCard';

/** Parse "AS KH 10D 0C" (0 = ten) into cards with unique ids. */
export function parseCodes(codes: string, startUid = 0): Card[] {
  return codes
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((tok, i) => {
      const suit = tok.slice(-1).toUpperCase();
      const rawRank = tok.slice(0, -1).toUpperCase();
      const rank = rawRank === '0' ? '10' : rawRank;
      if (!isRank(rank) || !isSuit(suit)) throw new Error(`bad card token "${tok}"`);
      return makeCard(rank as Rank, suit as Suit, startUid + i);
    });
}

/**
 * A ShoeProvider that deals a fixed sequence: no network, no RNG. For useGame tests.
 * reshuffle() restarts the same script (or `afterReshuffle` if given) with fresh ids.
 */
export class ScriptedShoe implements ShoeProvider {
  private cards: Card[];
  private uid: number;
  private reshuffles = 0;
  /** Set to make the next draw() fail with this error (then clears). */
  failNext: ShoeError | null = null;

  constructor(private readonly script: string, private readonly afterReshuffle?: string, private readonly total = 312) {
    this.cards = parseCodes(script);
    this.uid = this.cards.length;
  }

  get reshuffleCount(): number {
    return this.reshuffles;
  }

  draw(count: number): Promise<Result<Card[], ShoeError>> {
    if (this.failNext) {
      const e = this.failNext;
      this.failNext = null;
      return Promise.resolve({ ok: false, error: e });
    }
    if (count > this.cards.length) return Promise.resolve({ ok: false, error: 'exhausted' });
    return Promise.resolve({ ok: true, value: this.cards.splice(0, count) });
  }

  reshuffle(): Promise<Result<ShoeStatus, ShoeError>> {
    this.reshuffles++;
    this.cards = parseCodes(this.afterReshuffle ?? this.script, this.uid);
    this.uid += this.cards.length;
    return Promise.resolve({ ok: true, value: this.status() });
  }

  status(): ShoeStatus {
    return { kind: 'local', remaining: this.cards.length, total: this.total, degraded: false };
  }

  snapshot(): ShoeSnapshot {
    return { kind: 'local', cards: this.cards.map((c) => ({ ...c })), total: this.total, nextUid: this.uid };
  }
}

export function scriptedShoe(script: string, afterReshuffle?: string): ScriptedShoe {
  return new ScriptedShoe(script, afterReshuffle);
}
