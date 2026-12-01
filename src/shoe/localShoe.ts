import type { Card, Result, ShoeError, ShoeProvider, ShoeSnapshot, ShoeStatus } from '../types';
import { RANKS, SUITS, makeCard } from './mapCard';
import { cryptoRandomInt, shuffleInPlace, type RandomInt } from './random';

export interface LocalShoeOptions {
  deckCount?: number;
  /** Injectable for deterministic tests. Default: crypto.getRandomValues with rejection sampling. */
  rng?: RandomInt;
  /** First card uid. Fallback uses this to keep ids unique across sources. */
  startUid?: number;
}

type LocalSnapshot = Extract<ShoeSnapshot, { kind: 'local' }>;

/** Multi-deck shoe shuffled client-side (Fisher-Yates). Deals from the front of `cards`. */
export class LocalShoe implements ShoeProvider {
  private readonly deckCount: number;
  private readonly rng: RandomInt;
  private cards: Card[] = [];
  private pos = 0;
  private uid: number;

  constructor(opts: LocalShoeOptions = {}, restore?: LocalSnapshot) {
    this.deckCount = opts.deckCount ?? 6;
    this.rng = opts.rng ?? cryptoRandomInt;
    this.uid = opts.startUid ?? 0;
    if (restore) {
      this.cards = restore.cards.map((c) => ({ ...c }));
      this.uid = restore.nextUid;
    } else {
      this.build();
    }
  }

  private get total(): number {
    return this.deckCount * 52;
  }

  private build(): void {
    const fresh: Card[] = [];
    for (let d = 0; d < this.deckCount; d++) {
      for (const suit of SUITS) for (const rank of RANKS) fresh.push(makeCard(rank, suit, this.uid++));
    }
    shuffleInPlace(fresh, this.rng);
    this.cards = fresh;
    this.pos = 0;
  }

  remaining(): number {
    return this.cards.length - this.pos;
  }

  draw(count: number): Promise<Result<Card[], ShoeError>> {
    if (!Number.isInteger(count) || count < 0) return Promise.resolve({ ok: false, error: 'bad-response' });
    if (count > this.remaining()) return Promise.resolve({ ok: false, error: 'exhausted' });
    const out = this.cards.slice(this.pos, this.pos + count);
    this.pos += count;
    return Promise.resolve({ ok: true, value: out });
  }

  reshuffle(): Promise<Result<ShoeStatus, ShoeError>> {
    this.build();
    return Promise.resolve({ ok: true, value: this.status() });
  }

  status(): ShoeStatus {
    return { kind: 'local', remaining: this.remaining(), total: this.total, degraded: false };
  }

  snapshot(): LocalSnapshot {
    return { kind: 'local', cards: this.cards.slice(this.pos).map((c) => ({ ...c })), total: this.total, nextUid: this.uid };
  }
}
