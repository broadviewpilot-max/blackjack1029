import type { Card, Result, ShoeError, ShoeProvider, ShoeSnapshot, ShoeStatus } from '../types';
import { ApiShoe, type ApiShoeOptions } from './apiShoe';
import type { ShoeFailure, ShoeNotice } from './errors';
import { LocalShoe } from './localShoe';
import { DEFAULT_DECK_COUNT } from './http';
import type { RandomInt } from './random';
import { parseSnapshot } from './snapshot';

export interface CreateShoeOptions extends ApiShoeOptions {
  /** Injectable RNG for the local shoe (tests). */
  rng?: RandomInt;
  /** 'api' (default): API first, local fallback. 'local': never touch the network. */
  mode?: 'api' | 'local';
}

/**
 * ADR 0002 wrapper. Serves from the API while it works; on failure moves to a fresh local shoe
 * for the rest of the round; tries the API once more at the next reshuffle.
 * Never exposes ShoeError semantics beyond status().lastError and lastFailure().
 */
export class FallbackShoe implements ShoeProvider {
  private api: ApiShoe | null;
  private local: LocalShoe | null;
  private lastErr: ShoeError | undefined;
  private lastFail: ShoeFailure | undefined;
  private chain: Promise<unknown> = Promise.resolve();
  private readonly wantApi: boolean;
  private readonly opts: CreateShoeOptions;

  private constructor(opts: CreateShoeOptions, api: ApiShoe | null, local: LocalShoe | null, wantApi: boolean) {
    this.opts = opts;
    this.api = api;
    this.local = local;
    this.wantApi = wantApi;
  }

  /**
   * Startup. With a valid snapshot, restores without a network call. Otherwise tries the API
   * (4 s timeout + one retry) and starts local if that fails. Never rejects.
   */
  static async create(opts: CreateShoeOptions = {}, snapshot?: ShoeSnapshot | null): Promise<FallbackShoe> {
    const deckCount = opts.deckCount ?? DEFAULT_DECK_COUNT;
    const wantApi = (opts.mode ?? 'api') === 'api';
    const localOpts = { deckCount, ...(opts.rng ? { rng: opts.rng } : {}) };
    const snap = snapshot ? parseSnapshot(snapshot, deckCount) : null;

    if (snap?.kind === 'api' && wantApi) return new FallbackShoe(opts, ApiShoe.restore(snap, opts), null, true);
    if (snap?.kind === 'local') return new FallbackShoe(opts, null, new LocalShoe(localOpts, snap), wantApi);

    if (!wantApi) return new FallbackShoe(opts, null, new LocalShoe(localOpts), false);
    const r = await ApiShoe.create(opts);
    if (r.ok) return new FallbackShoe(opts, r.value, null, true);
    const shoe = new FallbackShoe(opts, null, new LocalShoe(localOpts), true);
    shoe.noteFailure(r.error);
    return shoe;
  }

  private serialize<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.chain.then(fn);
    this.chain = run.catch(() => undefined);
    return run;
  }

  /** Caller cancelled: report it, keep the source, do not fall back. */
  private aborted(f: ShoeFailure): { ok: false; error: ShoeError } {
    this.lastFail = f;
    return { ok: false, error: f.error };
  }

  private noteFailure(f: ShoeFailure): void {
    this.lastFail = f;
    this.lastErr = f.error;
  }

  private localOpts(startUid: number): { deckCount: number; startUid: number; rng?: RandomInt } {
    return { deckCount: this.opts.deckCount ?? DEFAULT_DECK_COUNT, startUid, ...(this.opts.rng ? { rng: this.opts.rng } : {}) };
  }

  /** Move to a fresh local shoe. Cards already dealt stay in play (ADR 0002 rule 4). */
  private switchToLocal(f: ShoeFailure): LocalShoe {
    const startUid = this.api?.snapshot().nextUid ?? 0;
    this.noteFailure(f);
    this.api = null;
    this.local = new LocalShoe(this.localOpts(startUid));
    return this.local;
  }

  private async drawLocal(local: LocalShoe, count: number): Promise<Result<Card[], ShoeError>> {
    const r = await local.draw(count);
    if (r.ok || r.error !== 'exhausted') return r;
    await local.reshuffle(); // rule 6: new shoe and continue
    return local.draw(count);
  }

  draw(count: number): Promise<Result<Card[], ShoeError>> {
    return this.serialize(async (): Promise<Result<Card[], ShoeError>> => {
      if (this.local) return this.drawLocal(this.local, count);
      const api = this.api;
      if (!api) return { ok: false, error: 'network' };

      let r = await api.drawDetailed(count);
      if (r.ok) {
        this.lastErr = undefined;
        this.lastFail = undefined;
        return r;
      }
      if (r.error.detail === 'aborted') return this.aborted(r.error);

      // Rules 3 and 6: expired deck or exhausted: one new API shoe, one retry of the draw.
      if (r.error.detail === 'expired-deck' || r.error.detail === 'exhausted') {
        const fresh = await api.reshuffleDetailed();
        if (!fresh.ok) {
          if (fresh.error.detail === 'aborted') return this.aborted(fresh.error);
          r = fresh;
        } else {
          r = await api.drawDetailed(count);
          if (r.ok) {
            this.lastErr = undefined;
            this.lastFail = undefined;
            return r;
          }
          if (r.error.detail === 'aborted') return this.aborted(r.error);
        }
      }
      // Rule 4: retries spent.
      return this.drawLocal(this.switchToLocal(r.error), count);
    });
  }

  reshuffle(): Promise<Result<ShoeStatus, ShoeError>> {
    return this.serialize(async (): Promise<Result<ShoeStatus, ShoeError>> => {
      if (this.api) {
        const r = await this.api.reshuffleDetailed();
        if (r.ok) {
          this.lastErr = undefined;
          this.lastFail = undefined;
          return { ok: true, value: this.status() };
        }
        if (r.error.detail === 'aborted') return this.aborted(r.error);
        this.switchToLocal(r.error);
        return { ok: true, value: this.status() };
      }
      const local = this.local;
      if (!local) return { ok: false, error: 'network' };
      if (this.wantApi) {
        // Rule 5: one attempt, no retry loop.
        const r = await ApiShoe.create(this.opts, { startUid: local.snapshot().nextUid, retry: false });
        if (r.ok) {
          this.api = r.value;
          this.local = null;
          this.lastErr = undefined;
          this.lastFail = undefined;
          return { ok: true, value: this.status() };
        }
        this.noteFailure(r.error);
      }
      await local.reshuffle();
      return { ok: true, value: this.status() };
    });
  }

  status(): ShoeStatus {
    if (this.local) {
      const s = this.local.status();
      s.degraded = this.wantApi;
      if (s.degraded && this.lastErr) s.lastError = this.lastErr;
      return s;
    }
    const s = (this.api as ApiShoe).status();
    delete s.lastError;
    if (this.lastErr) s.lastError = this.lastErr;
    return s;
  }

  /** What the UI should say: 'api', or 'local-fallback' ("Playing with a local deck"). */
  notice(): ShoeNotice {
    return this.local ? 'local-fallback' : 'api';
  }

  /** Detail of the failure that caused the current notice or last error, if any. */
  lastFailure(): ShoeFailure | undefined {
    return this.lastFail;
  }

  /** Cancel in-flight API calls (unmount, new round). The shoe stays usable. */
  abortInFlight(): void {
    this.api?.abortInFlight();
  }

  snapshot(): ShoeSnapshot {
    return (this.local ?? (this.api as ApiShoe)).snapshot();
  }
}

/** Contract entry point: `createShoe(opts, snapshot?)`. */
export function createShoe(opts: CreateShoeOptions = {}, snapshot?: ShoeSnapshot | null): Promise<FallbackShoe> {
  return FallbackShoe.create(opts, snapshot);
}
