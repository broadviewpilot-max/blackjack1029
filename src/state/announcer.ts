/**
 * Live-region queue (docs/ux/accessibility.md section 6):
 * one message at a time, at least `spacingMs` apart; a queued message is never dropped;
 * the same id+text within `dedupeMs` is dropped; chip messages are debounced (only the last is spoken).
 */
export type Announce = (id: string, text: string, opts?: { debounce?: boolean }) => void;

export interface AnnouncerOptions {
  spacingMs?: number;
  dedupeMs?: number;
  debounceMs?: number;
  now?: () => number;
}

export class Announcer {
  private readonly spacingMs: number;
  private readonly dedupeMs: number;
  private readonly debounceMs: number;
  private readonly now: () => number;
  private queue: { id: string; text: string }[] = [];
  private busy = false;
  private seen = new Map<string, number>();
  private pending: { id: string; text: string; timer: ReturnType<typeof setTimeout> } | null = null;
  private listeners = new Set<(text: string) => void>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private disposed = false;
  /** Everything ever spoken, in order (for tests and debugging). */
  readonly log: { id: string; text: string }[] = [];
  text = '';

  constructor(o: AnnouncerOptions = {}) {
    this.spacingMs = o.spacingMs ?? 300;
    this.dedupeMs = o.dedupeMs ?? 1000;
    this.debounceMs = o.debounceMs ?? 400;
    this.now = o.now ?? (() => Date.now());
  }

  readonly say: Announce = (id, text, opts) => {
    if (this.disposed || !text) return;
    if (opts?.debounce) {
      if (this.pending) clearTimeout(this.pending.timer);
      const timer = setTimeout(() => this.flushPending(), this.debounceMs);
      this.pending = { id, text, timer };
      return;
    }
    this.flushPending();
    this.enqueue(id, text);
  };

  private flushPending(): void {
    const p = this.pending;
    if (!p) return;
    clearTimeout(p.timer);
    this.pending = null;
    this.enqueue(p.id, p.text);
  }

  private enqueue(id: string, text: string): void {
    const key = `${id}|${text}`;
    const t = this.now();
    const last = this.seen.get(key);
    if (last !== undefined && t - last < this.dedupeMs) return;
    this.seen.set(key, t);
    this.queue.push({ id, text });
    this.pump();
  }

  private pump(): void {
    if (this.busy) return;
    const next = this.queue.shift();
    if (!next) return;
    this.busy = true;
    this.text = next.text;
    this.log.push(next);
    for (const l of this.listeners) l(next.text);
    this.timer = setTimeout(() => {
      this.busy = false;
      this.timer = null;
      this.pump();
    }, this.spacingMs);
  }

  subscribe(fn: (text: string) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  dispose(): void {
    this.disposed = true;
    if (this.timer) clearTimeout(this.timer);
    if (this.pending) clearTimeout(this.pending.timer);
    this.listeners.clear();
  }
}
