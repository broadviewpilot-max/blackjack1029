import { describe, expect, it } from 'vitest';
import { createShoe, type CreateShoeOptions } from './fallbackShoe';
import { seededRandomInt } from './random';
import { newShuffleJson } from './fixtures';
import { FakeDeckServer, always, hang, json, mockFetch, offline, status, type Behavior } from './testing/mockFetch';
import type { Card } from '../types';

const FAST = { timeoutMs: 30, retryDelayMs: 1, rng: seededRandomInt(11) } as const;

function setup(override?: (url: string, i: number, s: FakeDeckServer) => Behavior | undefined, extra: Partial<CreateShoeOptions> = {}) {
  const server = new FakeDeckServer();
  const m = mockFetch((url, i) => override?.(url, i, server) ?? server.handler(url));
  const opts: CreateShoeOptions = { fetch: m.fetch, ...FAST, ...extra };
  return { server, m, opts };
}
const isDraw = (u: string): boolean => u.includes('/draw/');
const isShuffle = (u: string): boolean => u.includes('new/shuffle');
const ids = (cs: Card[]): string[] => cs.map((c) => c.id);

describe('startup', () => {
  it('uses the API when healthy: notice "api", not degraded', async () => {
    const { opts } = setup();
    const shoe = await createShoe(opts);
    expect(shoe.notice()).toBe('api');
    expect(shoe.status()).toEqual({ kind: 'api', remaining: 312, total: 312, degraded: false });
  });

  it.each([
    ['403 (blocked host)', always(status(403)), 'bad-response'],
    ['offline', always(offline()), 'network'],
    ['timeout', always(hang()), 'timeout'],
    ['500', always(status(500)), 'network'],
    ['malformed', always(json({ nope: true })), 'bad-response'],
  ] as const)('starts local when the API is %s', async (_n, b, err) => {
    const m = mockFetch(b);
    const shoe = await createShoe({ fetch: m.fetch, ...FAST });
    expect(shoe.notice()).toBe('local-fallback');
    expect(shoe.status()).toEqual({ kind: 'local', remaining: 312, total: 312, degraded: true, lastError: err });
    const r = await shoe.draw(4);
    expect(r.ok && r.value).toHaveLength(4);
  });

  it('mode "local" never touches the network and is not "degraded"', async () => {
    const m = mockFetch(always(json(newShuffleJson())));
    const shoe = await createShoe({ fetch: m.fetch, mode: 'local', rng: seededRandomInt(1) });
    expect(m.calls).toHaveLength(0);
    expect(shoe.status().degraded).toBe(false);
    expect(shoe.notice()).toBe('local-fallback');
    await shoe.reshuffle();
    expect(m.calls).toHaveLength(0);
  });
});

describe('failure rules (ADR 0002)', () => {
  it('rule 2/4: a draw that keeps failing retries once, then switches to local and still deals', async () => {
    let broken = false;
    const { opts, m } = setup((url) => (broken && isDraw(url) ? hang() : undefined));
    const shoe = await createShoe(opts);
    const first = await shoe.draw(4);
    broken = true;
    const before = m.calls.length;
    const second = await shoe.draw(6); // 6 buffered after the first deal: served from the buffer
    expect(second.ok).toBe(true);
    expect(m.calls.length).toBe(before);
    const third = await shoe.draw(1); // buffer empty: hits the broken API
    expect(third.ok).toBe(true);
    expect(m.calls.length - before).toBe(2); // one try + one retry, no more
    expect(shoe.notice()).toBe('local-fallback');
    expect(shoe.status()).toMatchObject({ kind: 'local', degraded: true, lastError: 'timeout' });
    expect(shoe.lastFailure()?.detail).toBe('timeout');
    // ids stay unique across the switch
    const all = [first, second, third].flatMap((r) => (r.ok ? ids(r.value) : []));
    expect(new Set(all).size).toBe(11);
    const more = await shoe.draw(50);
    expect(more.ok && more.value.every((c) => !all.includes(c.id))).toBe(true);
  });

  it('stays local for the rest of the round: no further API calls on draws', async () => {
    const { opts, m } = setup((url) => (isDraw(url) ? status(500) : undefined));
    const shoe = await createShoe(opts);
    await shoe.draw(2);
    const n = m.calls.length;
    for (let i = 0; i < 5; i++) await shoe.draw(1);
    expect(m.calls.length).toBe(n);
  });

  it('bad-response on draw falls back without a retry loop', async () => {
    const { opts, m } = setup((url) => (isDraw(url) ? json({ success: true }) : undefined));
    const shoe = await createShoe(opts);
    const r = await shoe.draw(2);
    expect(r.ok).toBe(true);
    expect(m.calls.filter(isDraw)).toHaveLength(1);
    expect(shoe.status().lastError).toBe('bad-response');
  });

  it('rule 3: expired deck -> one new API shoe, original draw retried once, stays on the API', async () => {
    const { opts, m, server } = setup();
    const shoe = await createShoe(opts);
    server.forget(server.lastDeckId);
    const r = await shoe.draw(4);
    expect(r.ok).toBe(true);
    expect(shoe.notice()).toBe('api');
    expect(shoe.status().degraded).toBe(false);
    expect(m.calls.filter(isShuffle)).toHaveLength(2);
    expect(shoe.snapshot()).toMatchObject({ kind: 'api', deckId: 'deck2' });
  });

  it('rule 3 then rule 4: expired deck and the replacement fails -> local', async () => {
    let down = false;
    const { opts, server } = setup((url) => (down && isShuffle(url) ? status(503) : undefined));
    const shoe = await createShoe(opts);
    server.forget(server.lastDeckId);
    down = true;
    const r = await shoe.draw(4);
    expect(r.ok).toBe(true);
    expect(shoe.status()).toMatchObject({ kind: 'local', degraded: true });
  });

  it('rule 3 then the retried draw fails -> local', async () => {
    const { opts, server } = setup((url) => (isDraw(url) && url.includes('deck2') ? status(500) : undefined));
    const shoe = await createShoe(opts);
    server.forget('deck1');
    const r = await shoe.draw(4);
    expect(r.ok).toBe(true);
    expect(shoe.notice()).toBe('local-fallback');
  });

  it('rule 6: API exhausted mid-round -> new shoe and continue', async () => {
    const { opts } = setup();
    const first = await createShoe(opts);
    const snap = first.snapshot();
    if (snap.kind !== 'api') throw new Error('kind');
    const shoe = await createShoe(opts, { ...snap, apiRemaining: 2, buffer: [] });
    const r = await shoe.draw(3);
    expect(r.ok && r.value).toHaveLength(3);
    expect(shoe.snapshot()).toMatchObject({ kind: 'api', deckId: 'deck2' });
  });

  it('rule 6 on the local shoe: reshuffles and continues', async () => {
    const shoe = await createShoe({ mode: 'local', deckCount: 1, rng: seededRandomInt(2) });
    await shoe.draw(50);
    const r = await shoe.draw(5);
    expect(r.ok && r.value).toHaveLength(5);
    expect(shoe.status().remaining).toBe(47);
  });

  it('over-asking more than a whole shoe stays an exhausted error', async () => {
    const shoe = await createShoe({ mode: 'local', deckCount: 1 });
    expect(await shoe.draw(53)).toEqual({ ok: false, error: 'exhausted' });
  });

  it('abort does not trigger fallback', async () => {
    let hangDraws = false;
    const { opts } = setup((url) => (hangDraws && isDraw(url) ? hang() : undefined), { timeoutMs: 5000 });
    const shoe = await createShoe(opts);
    hangDraws = true;
    const p = shoe.draw(4);
    await new Promise((r) => setTimeout(r, 10));
    shoe.abortInFlight();
    expect(await p).toEqual({ ok: false, error: 'network' });
    expect(shoe.notice()).toBe('api');
    expect(shoe.lastFailure()?.detail).toBe('aborted');
    hangDraws = false;
    expect((await shoe.draw(4)).ok).toBe(true);
  });

  it('success clears lastError', async () => {
    let flaky = true;
    const { opts } = setup((url) => (flaky && isDraw(url) ? status(403) : undefined), { });
    const shoe = await createShoe(opts);
    // first draw fails with 403 -> falls back. Use reshuffle to recover.
    await shoe.draw(1);
    expect(shoe.status().lastError).toBe('bad-response');
    flaky = false;
    await shoe.reshuffle();
    expect(shoe.status().lastError).toBeUndefined();
  });
});

describe('rule 5: recovery at reshuffle', () => {
  it('local -> API on the next reshuffle when the API is back, with unique ids', async () => {
    let down = true;
    const { opts } = setup(() => (down ? status(500) : undefined));
    const shoe = await createShoe(opts);
    expect(shoe.notice()).toBe('local-fallback');
    const a = await shoe.draw(30);
    down = false;
    const st = await shoe.reshuffle();
    expect(st.ok && st.value).toEqual({ kind: 'api', remaining: 312, total: 312, degraded: false });
    expect(shoe.notice()).toBe('api');
    const b = await shoe.draw(4);
    expect(a.ok && b.ok && new Set([...ids(a.value), ...ids(b.value)]).size).toBe(34);
  });

  it('API still down: ONE attempt (no retry loop), stays local with a fresh shoe', async () => {
    const { opts, m } = setup(() => offline());
    const shoe = await createShoe(opts);
    const before = m.calls.length;
    expect(before).toBe(2); // startup: try + one retry
    await shoe.draw(100);
    const st = await shoe.reshuffle();
    expect(m.calls.length - before).toBe(1);
    expect(st.ok && st.value).toMatchObject({ kind: 'local', remaining: 312, degraded: true });
  });

  it('API-mode reshuffle that fails falls back to a fresh local shoe and still succeeds', async () => {
    let down = false;
    const { opts } = setup((url) => (down && isShuffle(url) ? status(500) : undefined));
    const shoe = await createShoe(opts);
    down = true;
    const st = await shoe.reshuffle();
    expect(st.ok && st.value).toMatchObject({ kind: 'local', degraded: true, remaining: 312 });
  });
});

describe('persistence', () => {
  it('api snapshot round-trips through JSON without a network call', async () => {
    const { opts, m } = setup();
    const shoe = await createShoe(opts);
    await shoe.draw(4);
    const snap = JSON.parse(JSON.stringify(shoe.snapshot())) as ReturnType<typeof shoe.snapshot>;
    const calls = m.calls.length;
    const restored = await createShoe(opts, snap);
    expect(m.calls.length).toBe(calls);
    expect(restored.status()).toEqual(shoe.status());
    const a = await restored.draw(3);
    const b = await shoe.draw(3);
    expect(a).toEqual(b);
  });

  it('local snapshot restores as local; degraded when the API was wanted', async () => {
    const m = mockFetch(always(status(500)));
    const shoe = await createShoe({ fetch: m.fetch, ...FAST });
    await shoe.draw(10);
    const snap = JSON.parse(JSON.stringify(shoe.snapshot())) as ReturnType<typeof shoe.snapshot>;
    const calls = m.calls.length;
    const restored = await createShoe({ fetch: m.fetch, ...FAST }, snap);
    expect(m.calls.length).toBe(calls);
    expect(restored.status()).toMatchObject({ kind: 'local', remaining: 302, degraded: true });
    const a = await restored.draw(5);
    const b = await shoe.draw(5);
    expect(a).toEqual(b);
  });

  it('a corrupt or mismatched snapshot is ignored and the shoe starts fresh', async () => {
    const { opts } = setup();
    for (const bad of [{ kind: 'api' }, 'x', { kind: 'local', cards: [], total: 52, nextUid: 0 }, null]) {
      const shoe = await createShoe(opts, bad as never);
      expect(shoe.status().remaining).toBe(312);
    }
  });

  it('an api snapshot with mode "local" is not used (no API)', async () => {
    const { opts } = setup();
    const api = await createShoe(opts);
    const shoe = await createShoe({ ...opts, mode: 'local' }, api.snapshot());
    expect(shoe.status()).toMatchObject({ kind: 'local', degraded: false });
  });
});

describe('contract details', () => {
  it('draw is all-or-nothing on failure after fallback is impossible (local exhausted)', async () => {
    const shoe = await createShoe({ mode: 'local', deckCount: 1 });
    await shoe.draw(10);
    const r = await shoe.draw(60);
    expect(r).toEqual({ ok: false, error: 'exhausted' });
  });

  it('serializes concurrent calls', async () => {
    const { opts, server } = setup();
    const shoe = await createShoe(opts);
    const rs = await Promise.all([shoe.draw(4), shoe.reshuffle(), shoe.draw(4)]);
    expect(rs.every((r) => r.ok)).toBe(true);
    expect(server.drawn.length).toBeGreaterThan(0);
  });
});
