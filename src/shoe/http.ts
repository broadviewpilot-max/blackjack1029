import type { Result } from '../types';
import { failure, isRetryable, type ShoeFailure } from './errors';

export type FetchLike = (input: string, init?: { signal?: AbortSignal }) => Promise<Response>;

export const DEFAULT_BASE_URL = 'https://deckofcardsapi.com/api/deck';
export const DEFAULT_TIMEOUT_MS = 4000;
export const DEFAULT_RETRY_DELAY_MS = 300;
export const DEFAULT_BATCH_SIZE = 10;
export const DEFAULT_DECK_COUNT = 6;

export interface HttpLogEvent {
  endpoint: string;
  attempt: number;
  ok: boolean;
  detail?: string;
}

export interface HttpOptions {
  fetch?: FetchLike;
  baseUrl?: string;
  timeoutMs?: number;
  retryDelayMs?: number;
  /** Aborts every call, now and later. For unmount. */
  signal?: AbortSignal;
  /** Log hook: endpoint and error kind only (no deck ids, nothing personal). */
  onEvent?: (e: HttpLogEvent) => void;
}

/** Build a URL with URL/URLSearchParams. `base` may be absolute or a same-origin path like "/deck-api". */
export function buildUrl(base: string, path: string, params: Record<string, string | number> = {}): string {
  const trimmed = base.replace(/\/+$/, '');
  const absolute = /^https?:\/\//i.test(trimmed);
  const u = new URL(`${trimmed}/${path}`, absolute ? undefined : 'http://relative.invalid');
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
  return absolute ? u.toString() : `${u.pathname}${u.search}`;
}

interface InFlight { ctl: AbortController; timedOut: boolean; userAborted: boolean }

/** One GET with timeout, optional single retry, and cancellation. Knows nothing about decks. */
export class HttpCore {
  readonly baseUrl: string;
  private readonly fetchFn: FetchLike;
  private readonly timeoutMs: number;
  private readonly retryDelayMs: number;
  private readonly signal: AbortSignal | undefined;
  private readonly onEvent: ((e: HttpLogEvent) => void) | undefined;
  private readonly active = new Set<InFlight>();
  private epoch = 0;
  requests = 0;

  constructor(opts: HttpOptions = {}) {
    this.baseUrl = opts.baseUrl ?? DEFAULT_BASE_URL;
    this.fetchFn = opts.fetch ?? ((input, init) => globalThis.fetch(input, init));
    this.timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.retryDelayMs = opts.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
    this.signal = opts.signal;
    this.onEvent = opts.onEvent;
  }

  /** Abort requests currently in flight (and pending retries). Later calls work normally. */
  abortInFlight(): void {
    this.epoch++;
    for (const r of this.active) {
      r.userAborted = true;
      r.ctl.abort();
    }
  }

  /**
   * GET json. Retries once after retryDelayMs on network, timeout, 5xx, 429 when `retry` is true.
   * Returns the attempt count so callers can reason about ambiguous draws.
   */
  async get(endpoint: string, url: string, retry: boolean): Promise<{ result: Result<unknown, ShoeFailure>; attempts: number }> {
    const epoch = this.epoch;
    let result = await this.attempt(endpoint, url, 1);
    if (retry && !result.ok && isRetryable(result.error)) {
      await new Promise<void>((r) => setTimeout(r, this.retryDelayMs));
      if (epoch !== this.epoch || this.signal?.aborted) {
        return { result: failure(endpoint, 'network', 'aborted', 'aborted before retry'), attempts: 1 };
      }
      result = await this.attempt(endpoint, url, 2);
      return { result, attempts: 2 };
    }
    return { result, attempts: 1 };
  }

  private async attempt(endpoint: string, url: string, n: number): Promise<Result<unknown, ShoeFailure>> {
    const res = await this.attemptInner(endpoint, url);
    this.onEvent?.({ endpoint, attempt: n, ok: res.ok, ...(res.ok ? {} : { detail: res.error.detail }) });
    return res;
  }

  private async attemptInner(endpoint: string, url: string): Promise<Result<unknown, ShoeFailure>> {
    if (this.signal?.aborted) return failure(endpoint, 'network', 'aborted', 'aborted');
    this.requests++;
    const req: InFlight = { ctl: new AbortController(), timedOut: false, userAborted: false };
    this.active.add(req);
    const onExternalAbort = (): void => {
      req.userAborted = true;
      req.ctl.abort();
    };
    this.signal?.addEventListener('abort', onExternalAbort, { once: true });
    const timer = setTimeout(() => {
      req.timedOut = true;
      req.ctl.abort();
    }, this.timeoutMs);

    const interrupted = (): Result<never, ShoeFailure> | null => {
      if (req.userAborted) return failure(endpoint, 'network', 'aborted', 'aborted');
      if (req.timedOut) return failure(endpoint, 'timeout', 'timeout', `no response within ${this.timeoutMs} ms`);
      return null;
    };

    try {
      let res: Response;
      try {
        res = await this.fetchFn(url, { signal: req.ctl.signal });
      } catch (e) {
        return interrupted() ?? failure(endpoint, 'network', 'network', e instanceof Error ? e.message : 'fetch failed');
      }
      if (!res.ok) {
        const s = res.status;
        if (s === 429) return failure(endpoint, 'rate-limited', 'http-429', 'HTTP 429', s);
        if (s === 404) return failure(endpoint, 'expired-deck', 'expired-deck', 'HTTP 404', s);
        if (s >= 500) return failure(endpoint, 'network', 'http-5xx', `HTTP ${s}`, s);
        return failure(endpoint, 'bad-response', 'http-4xx', `HTTP ${s}`, s);
      }
      try {
        return { ok: true, value: (await res.json()) as unknown };
      } catch {
        return interrupted() ?? failure(endpoint, 'bad-response', 'bad-response', 'body is not valid JSON');
      }
    } finally {
      clearTimeout(timer);
      this.signal?.removeEventListener('abort', onExternalAbort);
      this.active.delete(req);
    }
  }
}
