/**
 * Test doubles for fetch. Synthetic, derived from docs; not captured from the live API.
 */
import { shuffleInPlace, seededRandomInt } from '../random';
import { RANKS, SUITS } from '../mapCard';
import { apiCard, drawJson, newShuffleJson, successFalseJson } from '../fixtures';
import type { FetchLike } from '../http';

export type Behavior =
  | { kind: 'json'; body: unknown; status?: number }
  | { kind: 'text'; body: string; status?: number }
  | { kind: 'throw'; message?: string }
  | { kind: 'hang' };

export const json = (body: unknown, status = 200): Behavior => ({ kind: 'json', body, status });
export const status = (code: number): Behavior => ({ kind: 'json', body: {}, status: code });
export const text = (body: string, code = 200): Behavior => ({ kind: 'text', body, status: code });
export const offline = (): Behavior => ({ kind: 'throw', message: 'Failed to fetch' });
export const hang = (): Behavior => ({ kind: 'hang' });

export interface MockFetch {
  fetch: FetchLike;
  /** Every requested URL, in order. */
  calls: string[];
}

export function mockFetch(handler: (url: string, index: number) => Behavior): MockFetch {
  const calls: string[] = [];
  const fetchFn: FetchLike = (url, init) => {
    const i = calls.length;
    calls.push(url);
    const b = handler(url, i);
    switch (b.kind) {
      case 'json':
        return Promise.resolve(new Response(JSON.stringify(b.body), { status: b.status ?? 200 }));
      case 'text':
        return Promise.resolve(new Response(b.body, { status: b.status ?? 200 }));
      case 'throw':
        return Promise.reject(new TypeError(b.message ?? 'fetch failed'));
      case 'hang':
        return new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true });
        });
    }
  };
  return { fetch: fetchFn, calls };
}

/** Play the list in order, then `rest` (default: offline) for any further call. */
export function sequence(list: Behavior[], rest: Behavior = offline()): (url: string, index: number) => Behavior {
  return (_url, i) => list[i] ?? rest;
}

/** Everything fails the same way. */
export const always = (b: Behavior): ((url: string) => Behavior) => () => b;

/**
 * Stateful fake of the two documented endpoints. Over-draw and unknown-deck replies are guesses
 * (`success:false` with HTTP 200); the real shapes are open questions 1 and 4.
 */
export class FakeDeckServer {
  private decks = new Map<string, string[]>();
  private n = 0;
  /** Codes handed out by draw, in order, for assertions. */
  drawn: string[] = [];
  /** When set, every draw reply turns ten codes into this `value` string. */
  tenValue: string | undefined;
  /** When true, remaining is sent as a string. */
  stringRemaining = false;
  private readonly rng = seededRandomInt(42);

  constructor(private readonly overDrawAsError = true) {}

  remainingOf(deckId: string): number {
    return this.decks.get(deckId)?.length ?? -1;
  }
  forget(deckId: string): void {
    this.decks.delete(deckId);
  }
  get lastDeckId(): string {
    return `deck${this.n}`;
  }

  readonly handler = (rawUrl: string): Behavior => {
    const u = new URL(rawUrl, 'http://x.invalid');
    const rem = (n: number): number | string => (this.stringRemaining ? String(n) : n);
    const nm = u.pathname.match(/\/new\/shuffle\/$/);
    if (nm) {
      const count = Number(u.searchParams.get('deck_count') ?? '1');
      const codes: string[] = [];
      for (let d = 0; d < count; d++) for (const s of SUITS) for (const r of RANKS) codes.push(`${r === '10' ? '0' : r}${s}`);
      shuffleInPlace(codes, this.rng);
      const id = `deck${++this.n}`;
      this.decks.set(id, codes);
      return json(newShuffleJson(id, rem(codes.length)));
    }
    const dm = u.pathname.match(/\/([^/]+)\/draw\/$/);
    if (dm) {
      const id = decodeURIComponent(dm[1] ?? '');
      const deck = this.decks.get(id);
      if (!deck) return json(successFalseJson('unknown deck'));
      const count = Number(u.searchParams.get('count') ?? '1');
      if (count > deck.length && this.overDrawAsError) return json(successFalseJson('not enough cards'));
      const codes = deck.splice(0, count);
      this.drawn.push(...codes);
      const body = drawJson(id, codes, rem(deck.length));
      if (this.tenValue !== undefined) {
        body.cards = codes.map((c) => apiCard(c, { tenValue: this.tenValue as string }));
      }
      return json(body);
    }
    return status(404);
  };
}
