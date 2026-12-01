import type { ShoeSnapshot } from '../types';
import { isValidCard } from './mapCard';

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0;
}

/**
 * Validate untrusted persisted data (localStorage). Returns a clean snapshot or null.
 * `deckCount` guards against a snapshot made under different rules.
 */
export function parseSnapshot(raw: unknown, deckCount: number): ShoeSnapshot | null {
  if (!isRecord(raw)) return null;
  const total = deckCount * 52;
  if (!isCount(raw.nextUid)) return null;

  if (raw.kind === 'api') {
    if (typeof raw.deckId !== 'string' || raw.deckId.length === 0) return null;
    if (!isCount(raw.apiRemaining)) return null;
    if (!Array.isArray(raw.buffer) || !raw.buffer.every(isValidCard)) return null;
    if (raw.apiRemaining + raw.buffer.length > total) return null;
    return {
      kind: 'api',
      deckId: raw.deckId,
      apiRemaining: raw.apiRemaining,
      buffer: raw.buffer.map((c) => ({ ...c })),
      nextUid: raw.nextUid,
    };
  }
  if (raw.kind === 'local') {
    if (raw.total !== total) return null;
    if (!Array.isArray(raw.cards) || !raw.cards.every(isValidCard)) return null;
    if (raw.cards.length > total) return null;
    return { kind: 'local', cards: raw.cards.map((c) => ({ ...c })), total, nextUid: raw.nextUid };
  }
  return null;
}
