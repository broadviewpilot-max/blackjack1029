import type { Card, Result, ShoeError, ShoeProvider, ShoeSnapshot, ShoeStatus } from '../types';
import { failure, type ShoeFailure } from './errors';
import { DEFAULT_BATCH_SIZE, DEFAULT_DECK_COUNT, HttpCore, buildUrl, type HttpOptions } from './http';
import { mapApiCard, makeCard, type RankSuit } from './mapCard';

export interface ApiShoeOptions extends HttpOptions {
  deckCount?: number;
  /** Cards fetched per call when the buffer runs low. Default 10 (ADR 0002). */
  batchSize?: number;
}

export interface ApiShoeInit {
  /** First card uid (keeps ids unique across sources). */
  startUid?: number;
  /** Retry the shuffle call once on retryable failures. Default true. */
  retry?: boolean;
}

type ApiSnapshot = Extract<ShoeSnapshot, { kind: 'api' }>;
type Fail<T> = Result<T, ShoeFailure>;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** `remaining` may be a number or a numeric string (docs show both). */
function parseRemaining(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\s*\d+\s*$/.test(v) ? Number(v) : NaN;
  return Number.isInteger(n) && n >= 0 ? n : null;
}

function apiMessage(json: Record<string, unknown>): string {
  return typeof json.error === 'string' ? json.error.slice(0, 120) : 'success was false';
}

function parseNewDeck(json: unknown, endpoint: string, expectedTotal: number): Fail<{ deckId: string; remaining: number }> {
  if (!isRecord(json)) return failure(endpoint, 'bad-response', 'bad-response', 'response is not an object');
  if (json.success !== true) return failure(endpoint, 'bad-response', 'bad-response', apiMessage(json));
  if (typeof json.deck_id !== 'string' || json.deck_id.length === 0) {
    return failure(endpoint, 'bad-response', 'bad-response', 'deck_id missing');
  }
  const remaining = parseRemaining(json.remaining);
  if (remaining === null) return failure(endpoint, 'bad-response', 'bad-response', 'remaining missing or not numeric');
  if (remaining !== expectedTotal) {
    return failure(endpoint, 'bad-response', 'bad-response', `expected ${expectedTotal} cards, API reports ${remaining}`);
  }
  return { ok: true, value: { deckId: json.deck_id, remaining } };
}

function parseDraw(json: unknown, endpoint: string, deckId: string, requested: number): Fail<{ cards: RankSuit[]; remaining: number }> {
  if (!isRecord(json)) return failure(endpoint, 'bad-response', 'bad-response', 'response is not an object');
  if (json.success === false) return failure(endpoint, 'expired-deck', 'expired-deck', apiMessage(json));
  if (json.success !== true) return failure(endpoint, 'bad-response', 'bad-response', 'success missing');
  if (typeof json.deck_id !== 'string') return failure(endpoint, 'bad-response', 'bad-response', 'deck_id missing');
  if (json.deck_id !== deckId) return failure(endpoint, 'bad-response', 'bad-response', 'deck_id does not match the request');
  const remaining = parseRemaining(json.remaining);
  if (remaining === null) return failure(endpoint, 'bad-response', 'bad-response', 'remaining missing or not numeric');
  if (!Array.isArray(json.cards)) return failure(endpoint, 'bad-response', 'bad-response', 'cards missing');
  if (json.cards.length !== requested) {
    return failure(endpoint, 'bad-response', 'bad-response', `asked for ${requested} cards, got ${json.cards.length}`);
  }
  const cards: RankSuit[] = [];
  for (const raw of json.cards) {
    const m = mapApiCard(raw);
    if (!m.ok) return failure(endpoint, 'bad-response', 'bad-response', m.error);
    cards.push(m.value);
  }
  return { ok: true, value: { cards, remaining } };
}

/**
 * ShoeProvider backed by the Deck of Cards API (documented endpoints only):
 *   GET {base}/new/shuffle/?deck_count=N
 *   GET {base}/<deck_id>/draw/?count=N
 *
 * Draw safety (see docs/shoe-notes.md): a draw mutates server state and has no idempotency key.
 * On an ambiguous failure (timeout, network, 5xx, 429) the request is retried at most once. If the
 * first attempt actually succeeded, its cards were never shown to anyone, so they are "burned":
 * the shoe stays fair and `remaining` is resynced from the retry response. Burned counts are in
 * diagnostics(). Calls are serialized so two draws never overlap.
 */
export class ApiShoe implements ShoeProvider {
  private readonly core: HttpCore;
  private readonly deckCount: number;
  private readonly batchSize: number;
  private deckId: string;
  private apiRemaining: number;
  private buffer: Card[];
  private uid: number;
  private lastFail: ShoeFailure | undefined;
  private lastErr: ShoeError | undefined;
  private burned = 0;
  private chain: Promise<unknown> = Promise.resolve();

  private constructor(core: HttpCore, o: ApiShoeOptions, deckId: string, apiRemaining: number, buffer: Card[], uid: number) {
    this.core = core;
    this.deckCount = o.deckCount ?? DEFAULT_DECK_COUNT;
    this.batchSize = Math.max(1, o.batchSize ?? DEFAULT_BATCH_SIZE);
    this.deckId = deckId;
    this.apiRemaining = apiRemaining;
    this.buffer = buffer;
    this.uid = uid;
  }

  /** Create a new shuffled shoe on the API. Fails with the detailed ShoeFailure. */
  static async create(opts: ApiShoeOptions = {}, init: ApiShoeInit = {}): Promise<Fail<ApiShoe>> {
    const core = new HttpCore(opts);
    const deckCount = opts.deckCount ?? DEFAULT_DECK_COUNT;
    const r = await ApiShoe.requestNewDeck(core, deckCount, init.retry ?? true);
    if (!r.ok) return r;
    return { ok: true, value: new ApiShoe(core, opts, r.value.deckId, r.value.remaining, [], init.startUid ?? 0) };
  }

  /** Rebuild from a validated snapshot. No network call. */
  static restore(snapshot: ApiSnapshot, opts: ApiShoeOptions = {}): ApiShoe {
    return new ApiShoe(new HttpCore(opts), opts, snapshot.deckId, snapshot.apiRemaining, snapshot.buffer.map((c) => ({ ...c })), snapshot.nextUid);
  }

  private static async requestNewDeck(core: HttpCore, deckCount: number, retry: boolean): Promise<Fail<{ deckId: string; remaining: number }>> {
    const endpoint = 'new/shuffle/';
    const url = buildUrl(core.baseUrl, endpoint, { deck_count: deckCount });
    const { result } = await core.get(endpoint, url, retry);
    if (!result.ok) {
      // A 404 here is not an "expired deck": there is no deck yet.
      return result.error.detail === 'expired-deck'
        ? failure(endpoint, 'bad-response', 'http-4xx', 'HTTP 404', 404)
        : result;
    }
    return parseNewDeck(result.value, endpoint, deckCount * 52);
  }

  private serialize<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.chain.then(fn);
    this.chain = run.catch(() => undefined);
    return run;
  }

  private record(f: ShoeFailure | undefined): void {
    this.lastFail = f;
    this.lastErr = f?.error;
  }

  /** Detail of the most recent failed call, cleared by the next success. */
  lastFailure(): ShoeFailure | undefined {
    return this.lastFail;
  }

  diagnostics(): { burnedCards: number; requests: number } {
    return { burnedCards: this.burned, requests: this.core.requests };
  }

  abortInFlight(): void {
    this.core.abortInFlight();
  }

  /** Same as draw() but returns the detailed failure. */
  drawDetailed(count: number): Promise<Fail<Card[]>> {
    return this.serialize(async (): Promise<Fail<Card[]>> => {
      const res = await this.drawInner(count);
      this.record(res.ok ? undefined : res.error);
      return res;
    });
  }

  async draw(count: number): Promise<Result<Card[], ShoeError>> {
    const r = await this.drawDetailed(count);
    return r.ok ? r : { ok: false, error: r.error.error };
  }

  private async drawInner(count: number): Promise<Fail<Card[]>> {
    const endpoint = 'draw/';
    if (!Number.isInteger(count) || count < 0) return failure(endpoint, 'bad-response', 'bad-response', 'count must be a non-negative integer');
    if (count === 0) return { ok: true, value: [] };

    if (this.buffer.length < count) {
      const need = count - this.buffer.length;
      if (need > this.apiRemaining) {
        return failure(endpoint, 'exhausted', 'exhausted', `need ${need} more cards, API has ${this.apiRemaining}`);
      }
      const fetchCount = Math.min(Math.max(need, this.batchSize), this.apiRemaining);
      const url = buildUrl(this.core.baseUrl, `${encodeURIComponent(this.deckId)}/${endpoint}`, { count: fetchCount });
      const { result, attempts } = await this.core.get(endpoint, url, true);
      if (!result.ok) return result;
      const parsed = parseDraw(result.value, endpoint, this.deckId, fetchCount);
      if (!parsed.ok) return parsed;

      // Reconcile an ambiguous retry: if the server is further along than one draw explains,
      // the lost first attempt consumed cards that nobody saw (burned).
      const expected = this.apiRemaining - fetchCount;
      if (attempts > 1 && parsed.value.remaining < expected) this.burned += expected - parsed.value.remaining;

      this.apiRemaining = parsed.value.remaining;
      for (const c of parsed.value.cards) this.buffer.push(makeCard(c.rank, c.suit, this.uid++));
    }
    return { ok: true, value: this.buffer.splice(0, count) };
  }

  /** New shuffled shoe, new deck_id; the old deck and the buffer are dropped. Keeps card uids rising. */
  reshuffleDetailed(opts: { retry?: boolean } = {}): Promise<Fail<ShoeStatus>> {
    return this.serialize(async (): Promise<Fail<ShoeStatus>> => {
      const r = await ApiShoe.requestNewDeck(this.core, this.deckCount, opts.retry ?? true);
      if (!r.ok) {
        this.record(r.error);
        return r;
      }
      this.deckId = r.value.deckId;
      this.apiRemaining = r.value.remaining;
      this.buffer = [];
      this.record(undefined);
      return { ok: true, value: this.status() };
    });
  }

  async reshuffle(opts: { retry?: boolean } = {}): Promise<Result<ShoeStatus, ShoeError>> {
    const r = await this.reshuffleDetailed(opts);
    return r.ok ? r : { ok: false, error: r.error.error };
  }

  status(): ShoeStatus {
    const s: ShoeStatus = { kind: 'api', remaining: this.apiRemaining + this.buffer.length, total: this.deckCount * 52, degraded: false };
    if (this.lastErr) s.lastError = this.lastErr;
    return s;
  }

  snapshot(): ApiSnapshot {
    return { kind: 'api', deckId: this.deckId, apiRemaining: this.apiRemaining, buffer: this.buffer.map((c) => ({ ...c })), nextUid: this.uid };
  }
}
