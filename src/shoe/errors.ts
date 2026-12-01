import type { Result, ShoeError } from '../types';

/**
 * Finer detail behind the contract's ShoeError. The contract (v1) has no 'http' or 'aborted'
 * member, so those map onto contract kinds and the detail keeps the distinction:
 *   http-5xx  -> 'network'        (retryable)
 *   http-429  -> 'rate-limited'   (retryable)
 *   http-4xx  -> 'bad-response'   (not retryable; e.g. 403 from a blocked host)
 *   aborted   -> 'network'        (caller cancelled; never triggers fallback)
 *   404 on a draw -> 'expired-deck'
 */
export type FailureDetail =
  | 'network'
  | 'timeout'
  | 'http-4xx'
  | 'http-5xx'
  | 'http-429'
  | 'bad-response'
  | 'expired-deck'
  | 'exhausted'
  | 'aborted';

export interface ShoeFailure {
  error: ShoeError;
  detail: FailureDetail;
  /** Request path without host, e.g. "new/shuffle/" or "draw/". No deck ids, no personal data. */
  endpoint: string;
  httpStatus?: number;
  message: string;
}

export type ShoeNotice = 'api' | 'local-fallback';

export function failure(
  endpoint: string,
  error: ShoeError,
  detail: FailureDetail,
  message: string,
  httpStatus?: number,
): Result<never, ShoeFailure> {
  const f: ShoeFailure = { error, detail, endpoint, message };
  if (httpStatus !== undefined) f.httpStatus = httpStatus;
  return { ok: false, error: f };
}

export function isRetryable(f: ShoeFailure): boolean {
  return f.detail === 'network' || f.detail === 'timeout' || f.detail === 'http-5xx' || f.detail === 'http-429';
}
