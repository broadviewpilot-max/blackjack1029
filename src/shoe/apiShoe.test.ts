import { describe, expect, it } from 'vitest';
import { ApiShoe, type ApiShoeOptions } from './apiShoe';
import { buildUrl } from './http';
import { apiCard, drawJson, newShuffleJson } from './fixtures';
import {
  FakeDeckServer, always, hang, json, mockFetch, offline, sequence, status, text, type Behavior,
} from './testing/mockFetch';

const FAST = { timeoutMs: 30, retryDelayMs: 1 } as const;

async function make(handler: (url: string, i: number) => Behavior, extra: Partial<ApiShoeOptions> = {}) {
  const m = mockFetch(handler);
  const r = await ApiShoe.create({ fetch: m.fetch, ...FAST, ...extra });
  if (!r.ok) throw new Error(`create failed: ${r.error.detail}`);
  return { shoe: r.value, m };
}

/** Shoe over a healthy fake server; `override` can hijack individual calls. */
async function withServer(extra: Partial<ApiShoeOptions> = {}, override?: (url: string, i: number, server: FakeDeckServer) => Behavior | undefined) {
  const server = new FakeDeckServer();
  const m = mockFetch((url, i) => override?.(url, i, server) ?? server.handler(url));
  const r = await ApiShoe.create({ fetch: m.fetch, ...FAST, ...extra });
  if (!r.ok) throw new Error(`create failed: ${r.error.detail}`);
  return { shoe: r.value, m, server };
}

describe('URL building', () => {
  it('uses URL/URLSearchParams for absolute and same-origin bases', () => {
    expect(buildUrl('https://deckofcardsapi.com/api/deck', 'new/shuffle/', { deck_count: 6 })).toBe(
      'https://deckofcardsapi.com/api/deck/new/shuffle/?deck_count=6',
    );
    expect(buildUrl('https://deckofcardsapi.com/api/deck/', 'abc/draw/', { count: 10 })).toBe(
      'https://deckofcardsapi.com/api/deck/abc/draw/?count=10',
    );
    expect(buildUrl('/deck-api', 'new/shuffle/', { deck_count: 6 })).toBe('/deck-api/new/shuffle/?deck_count=6');
  });

  it('requests the documented endpoints', async () => {
    const { shoe, m } = await withServer();
    await shoe.draw(1);
    expect(m.calls[0]).toBe('https://deckofcardsapi.com/api/deck/new/shuffle/?deck_count=6');
    expect(m.calls[1]).toBe('https://deckofcardsapi.com/api/deck/deck1/draw/?count=10');
  });

  it('encodes a hostile deck id in the path', async () => {
    const m = mockFetch((url) => (url.includes('new/shuffle') ? json(newShuffleJson('a/b?c')) : json(drawJson('a/b?c', ['AS'], 311))));
    const r = await ApiShoe.create({ fetch: m.fetch, ...FAST, batchSize: 1 });
    if (!r.ok) throw new Error('create');
    await r.value.draw(1);
    expect(m.calls[1]).toBe('https://deckofcardsapi.com/api/deck/a%2Fb%3Fc/draw/?count=1');
  });
});

describe('buffering', () => {
  it('first deal fetches a batch of 10, serves 4, keeps 6; status counts the buffer', async () => {
    const { shoe, m, server } = await withServer();
    const r = await shoe.draw(4);
    expect(r.ok && r.value.map((c) => c.code)).toEqual(server.drawn.slice(0, 4).map((c) => c.replace(/^0/, '10')));
    expect(m.calls).toHaveLength(2);
    expect(shoe.snapshot().kind === 'api' && shoe.snapshot().buffer).toHaveLength(6);
    expect(shoe.status()).toEqual({ kind: 'api', remaining: 308, total: 312, degraded: false });
  });

  it('serves later draws from the buffer without fetching, then refills', async () => {
    const { shoe, m } = await withServer();
    await shoe.draw(4);
    await shoe.draw(6);
    expect(m.calls).toHaveLength(2);
    await shoe.draw(1);
    expect(m.calls).toHaveLength(3);
    expect(m.calls[2]).toContain('count=10');
    expect(shoe.status().remaining).toBe(301);
  });

  it('fetches exactly what is needed when a request exceeds the batch', async () => {
    const { shoe, m } = await withServer();
    const r = await shoe.draw(12);
    expect(r.ok && r.value).toHaveLength(12);
    expect(m.calls[1]).toContain('count=12');
  });

  it('keeps card order across buffer boundaries and ids unique', async () => {
    const { shoe, server } = await withServer();
    const got: string[] = [];
    const ids: string[] = [];
    for (let i = 0; i < 25; i++) {
      const r = await shoe.draw(2);
      if (!r.ok) throw new Error('draw');
      got.push(...r.value.map((c) => c.code));
      ids.push(...r.value.map((c) => c.id));
    }
    expect(got).toEqual(server.drawn.slice(0, 50).map((c) => c.replace(/^0/, '10')));
    expect(new Set(ids).size).toBe(50);
  });

  it('caps the fetch at what the API has left, and over-draw is exhausted with no request', async () => {
    const { shoe, m } = await withServer();
    const snap = shoe.snapshot();
    if (snap.kind !== 'api') throw new Error('kind');
    const small = ApiShoe.restore({ ...snap, apiRemaining: 3, buffer: [] }, { fetch: m.fetch, ...FAST });
    const before = m.calls.length;
    expect(await small.draw(4)).toEqual({ ok: false, error: 'exhausted' });
    expect(m.calls).toHaveLength(before);
    expect(small.lastFailure()?.detail).toBe('exhausted');
  });

  it('exhausted counts the buffer: needs buffer + API, consumes nothing on failure', async () => {
    const { shoe } = await withServer();
    const snap = shoe.snapshot();
    if (snap.kind !== 'api') throw new Error('kind');
    const buf = [{ id: 'AS#0', code: 'AS', rank: 'A', suit: 'S' }] as const;
    const s = ApiShoe.restore({ ...snap, apiRemaining: 1, buffer: [...buf], nextUid: 5 });
    expect(await s.draw(3)).toEqual({ ok: false, error: 'exhausted' });
    expect(s.snapshot().buffer).toHaveLength(1);
    expect(s.snapshot().apiRemaining).toBe(1);
  });

  it('validates count', async () => {
    const { shoe } = await withServer();
    expect(await shoe.draw(-1)).toEqual({ ok: false, error: 'bad-response' });
    expect(await shoe.draw(0)).toEqual({ ok: true, value: [] });
  });
});

describe('response mapping', () => {
  it('maps the ten from code 0 to rank 10 / code "10X", with value "10" or "0"', async () => {
    for (const tenValue of ['10', '0']) {
      const m = mockFetch((url) =>
        url.includes('new/shuffle')
          ? json(newShuffleJson('d1'))
          : json({ success: true, deck_id: 'd1', remaining: 311, cards: [apiCard('0H', { tenValue })] }),
      );
      const c = await ApiShoe.create({ fetch: m.fetch, ...FAST, batchSize: 1 });
      if (!c.ok) throw new Error('create');
      const r = await c.value.draw(1);
      expect(r.ok && r.value[0]).toMatchObject({ rank: '10', suit: 'H', code: '10H' });
    }
  });

  it('accepts remaining as a numeric string everywhere', async () => {
    const server = new FakeDeckServer();
    server.stringRemaining = true;
    const m = mockFetch(server.handler);
    const c = await ApiShoe.create({ fetch: m.fetch, ...FAST });
    if (!c.ok) throw new Error('create');
    await c.value.draw(4);
    expect(c.value.snapshot().apiRemaining).toBe(302);
    expect(typeof c.value.snapshot().apiRemaining).toBe('number');
  });

  it('works when images are missing and does not leak image fields', async () => {
    const m = mockFetch((url) =>
      url.includes('new/shuffle')
        ? json(newShuffleJson('d1'))
        : json(drawJson('d1', ['AS', '2D'], 310, { noImages: true })),
    );
    const c = await ApiShoe.create({ fetch: m.fetch, ...FAST, batchSize: 2 });
    if (!c.ok) throw new Error('create');
    const r = await c.value.draw(2);
    expect(r.ok && r.value.every((x) => Object.keys(x).sort().join() === 'code,id,rank,suit')).toBe(true);
  });
});

describe('fault injection: create', () => {
  const create = (h: (u: string, i: number) => Behavior) => ApiShoe.create({ fetch: mockFetch(h).fetch, ...FAST });
  const kind = async (h: (u: string, i: number) => Behavior) => {
    const r = await create(h);
    if (r.ok) throw new Error('expected failure');
    return r.error;
  };

  it('403 -> bad-response / http-4xx, not retried', async () => {
    const m = mockFetch(always(status(403)));
    const r = await ApiShoe.create({ fetch: m.fetch, ...FAST });
    expect(!r.ok && r.error).toMatchObject({ error: 'bad-response', detail: 'http-4xx', httpStatus: 403, endpoint: 'new/shuffle/' });
    expect(m.calls).toHaveLength(1);
  });

  it('500 twice -> network / http-5xx after exactly one retry', async () => {
    const m = mockFetch(always(status(500)));
    const r = await ApiShoe.create({ fetch: m.fetch, ...FAST });
    expect(!r.ok && r.error).toMatchObject({ error: 'network', detail: 'http-5xx' });
    expect(m.calls).toHaveLength(2);
  });

  it('500 then success -> ok (retry works)', async () => {
    const m = mockFetch(sequence([status(500), json(newShuffleJson('d9'))]));
    const r = await ApiShoe.create({ fetch: m.fetch, ...FAST });
    expect(r.ok).toBe(true);
    expect(m.calls).toHaveLength(2);
  });

  it('timeout (hung server) -> timeout after one retry', async () => {
    const m = mockFetch(always(hang()));
    const t0 = Date.now();
    const r = await ApiShoe.create({ fetch: m.fetch, ...FAST });
    expect(!r.ok && r.error).toMatchObject({ error: 'timeout', detail: 'timeout' });
    expect(m.calls).toHaveLength(2);
    expect(Date.now() - t0).toBeLessThan(1000);
  });

  it('offline -> network, retried once', async () => {
    const m = mockFetch(always(offline()));
    const r = await ApiShoe.create({ fetch: m.fetch, ...FAST });
    expect(!r.ok && r.error.error).toBe('network');
    expect(m.calls).toHaveLength(2);
  });

  it('429 -> rate-limited, retried once', async () => {
    const m = mockFetch(always(status(429)));
    const r = await ApiShoe.create({ fetch: m.fetch, ...FAST });
    expect(!r.ok && r.error.error).toBe('rate-limited');
    expect(m.calls).toHaveLength(2);
  });

  it('404 on shuffle is bad-response, not expired-deck', async () => {
    expect((await kind(always(status(404)))).error).toBe('bad-response');
  });

  it('malformed JSON / html body -> bad-response, no retry', async () => {
    const m = mockFetch(always(text('<html>oops</html>')));
    const r = await ApiShoe.create({ fetch: m.fetch, ...FAST });
    expect(!r.ok && r.error.error).toBe('bad-response');
    expect(m.calls).toHaveLength(1);
  });

  it('missing fields, success:false, wrong totals -> bad-response', async () => {
    expect((await kind(always(json({ success: true, remaining: 312 })))).error).toBe('bad-response');
    expect((await kind(always(json({ success: true, deck_id: 'x' })))).error).toBe('bad-response');
    expect((await kind(always(json({ success: false })))).error).toBe('bad-response');
    expect((await kind(always(json(newShuffleJson('x', 52))))).error).toBe('bad-response');
    expect((await kind(always(json(newShuffleJson('x', 'many'))))).error).toBe('bad-response');
    expect((await kind(always(json([1, 2, 3])))).error).toBe('bad-response');
  });

  it('accepts a numeric-string remaining on shuffle', async () => {
    expect((await create(always(json(newShuffleJson('x', '312'))))).ok).toBe(true);
  });
});

describe('fault injection: draw', () => {
  const FAIL_DRAW = (b: Behavior) => (url: string, _i: number, _s: FakeDeckServer): Behavior | undefined =>
    url.includes('/draw/') ? b : undefined;

  it('timeout on draw -> timeout; buffer and counters untouched; works again afterwards', async () => {
    let broken = true;
    const { shoe } = await withServer({}, (url) => (broken && url.includes('/draw/') ? hang() : undefined));
    const before = JSON.stringify(shoe.snapshot());
    expect(await shoe.draw(4)).toEqual({ ok: false, error: 'timeout' });
    expect(JSON.stringify(shoe.snapshot())).toBe(before);
    expect(shoe.status().lastError).toBe('timeout');
    broken = false;
    expect((await shoe.draw(4)).ok).toBe(true);
    expect(shoe.status().lastError).toBeUndefined();
  });

  it('500 -> network/http-5xx; 403 -> bad-response without retry', async () => {
    const a = await withServer({}, FAIL_DRAW(status(500)));
    expect(await a.shoe.draw(1)).toEqual({ ok: false, error: 'network' });
    expect(a.shoe.lastFailure()?.detail).toBe('http-5xx');
    const b = await withServer({}, FAIL_DRAW(status(403)));
    const calls = b.m.calls.length;
    expect(await b.shoe.draw(1)).toEqual({ ok: false, error: 'bad-response' });
    expect(b.m.calls.length).toBe(calls + 1);
  });

  it('404 on draw and success:false -> expired-deck, not retried', async () => {
    const a = await withServer({}, FAIL_DRAW(status(404)));
    expect(await a.shoe.draw(1)).toEqual({ ok: false, error: 'expired-deck' });
    const b = await withServer();
    b.server.forget(b.server.lastDeckId);
    const calls = b.m.calls.length;
    expect(await b.shoe.draw(1)).toEqual({ ok: false, error: 'expired-deck' });
    expect(b.m.calls.length).toBe(calls + 1);
  });

  it('malformed or incomplete draw bodies -> bad-response and nothing is consumed', async () => {
    const bodies: unknown[] = [
      { success: true, deck_id: 'deck1', remaining: 300 },                                  // no cards
      { success: true, deck_id: 'deck1', remaining: 300, cards: [{ code: 'AS' }] },          // card missing fields
      { success: true, deck_id: 'deck1', remaining: 300, cards: [apiCard('AS')] },           // wrong count (asked 10)
      { success: true, deck_id: 'other', remaining: 300, cards: [] },                        // wrong deck
      { success: true, deck_id: 'deck1', cards: [] },                                        // no remaining
      { success: true, cards: [] },                                                          // no deck_id
      { deck_id: 'deck1', remaining: 300, cards: [] },                                       // no success
      'garbage',
    ];
    for (const body of bodies) {
      const { shoe } = await withServer({}, FAIL_DRAW(json(body)));
      const before = JSON.stringify(shoe.snapshot());
      expect(await shoe.draw(10)).toEqual({ ok: false, error: 'bad-response' });
      expect(JSON.stringify(shoe.snapshot())).toBe(before);
    }
    const { shoe } = await withServer({}, FAIL_DRAW(text('not json')));
    expect(await shoe.draw(1)).toEqual({ ok: false, error: 'bad-response' });
  });

  it('unknown card code in a draw -> bad-response', async () => {
    const { shoe } = await withServer({ batchSize: 1 }, FAIL_DRAW(json({ success: true, deck_id: 'deck1', remaining: 311, cards: [{ code: 'ZZ', value: 'ZZ', suit: 'ZZ' }] })));
    expect(await shoe.draw(1)).toEqual({ ok: false, error: 'bad-response' });
  });
});

describe('ambiguous draw (retry safety)', () => {
  it('lost response: retry draws the NEXT cards, the lost ones are burned and counted, remaining resyncs', async () => {
    let first = true;
    const { shoe, server } = await withServer({ batchSize: 10 }, (url, _i, s) => {
      if (url.includes('/draw/') && first) {
        first = false;
        s.handler(url); // server consumes 10 cards, then the response is lost
        return offline();
      }
      return undefined;
    });
    const r = await shoe.draw(4);
    expect(r.ok).toBe(true);
    // Server dealt 10 burned + 10 delivered.
    expect(server.drawn).toHaveLength(20);
    expect(r.ok && r.value.map((c) => c.code)).toEqual(server.drawn.slice(10, 14).map((c) => c.replace(/^0/, '10')));
    expect(shoe.diagnostics().burnedCards).toBe(10);
    expect(shoe.snapshot().apiRemaining).toBe(292);
    expect(shoe.status().remaining).toBe(286);
  });

  it('first attempt truly failed: no burn recorded', async () => {
    let first = true;
    const { shoe } = await withServer({}, (url) => {
      if (url.includes('/draw/') && first) {
        first = false;
        return status(503);
      }
      return undefined;
    });
    expect((await shoe.draw(4)).ok).toBe(true);
    expect(shoe.diagnostics().burnedCards).toBe(0);
  });

  it('never sends more than 2 draw requests for one draw()', async () => {
    const { shoe, m } = await withServer({}, (url) => (url.includes('/draw/') ? offline() : undefined));
    const before = m.calls.length;
    await shoe.draw(4);
    expect(m.calls.length - before).toBe(2);
  });

  it('concurrent draws are serialized (no overlapping requests)', async () => {
    const { shoe, m, server } = await withServer();
    const [a, b, c] = await Promise.all([shoe.draw(4), shoe.draw(4), shoe.draw(4)]);
    expect(a.ok && b.ok && c.ok).toBe(true);
    const all = [a, b, c].flatMap((r) => (r.ok ? r.value.map((x) => x.code) : []));
    expect(all).toEqual(server.drawn.slice(0, 12).map((x) => x.replace(/^0/, '10')));
    expect(m.calls.filter((u) => u.includes('/draw/'))).toHaveLength(2); // 10, then 10 more
  });
});

describe('abort', () => {
  it('abortInFlight cancels a hung draw: network/aborted, no retry, shoe still usable', async () => {
    let hangNext = true;
    const { shoe, m } = await withServer({ timeoutMs: 5000 }, (url) => (hangNext && url.includes('/draw/') ? hang() : undefined));
    const before = m.calls.length;
    const p = shoe.draw(4);
    await new Promise((r) => setTimeout(r, 10));
    shoe.abortInFlight();
    expect(await p).toEqual({ ok: false, error: 'network' });
    expect(shoe.lastFailure()?.detail).toBe('aborted');
    expect(m.calls.length - before).toBe(1);
    hangNext = false;
    expect((await shoe.draw(4)).ok).toBe(true);
  });

  it('an external signal fired during the retry delay cancels the retry', async () => {
    const ctl = new AbortController();
    const m2 = mockFetch(always(offline()));
    const p = ApiShoe.create({ fetch: m2.fetch, timeoutMs: 1000, retryDelayMs: 50, signal: ctl.signal });
    await new Promise((r) => setTimeout(r, 10));
    ctl.abort();
    const r = await p;
    expect(!r.ok && r.error.detail).toBe('aborted');
    expect(m2.calls).toHaveLength(1);
  });

  it('a pre-aborted signal makes no request', async () => {
    const ctl = new AbortController();
    ctl.abort();
    const m = mockFetch(always(json(newShuffleJson())));
    const r = await ApiShoe.create({ fetch: m.fetch, signal: ctl.signal });
    expect(!r.ok && r.error.detail).toBe('aborted');
    expect(m.calls).toHaveLength(0);
  });

  it('external signal aborts a hung request without waiting for the timeout', async () => {
    const ctl = new AbortController();
    const m = mockFetch(always(hang()));
    const p = ApiShoe.create({ fetch: m.fetch, timeoutMs: 5000, signal: ctl.signal });
    setTimeout(() => ctl.abort(), 10);
    const r = await p;
    expect(!r.ok && r.error).toMatchObject({ error: 'network', detail: 'aborted' });
  });
});

describe('reshuffle and snapshot', () => {
  it('reshuffle creates a NEW deck id, empties the buffer, keeps uids rising', async () => {
    const { shoe, m } = await withServer();
    await shoe.draw(4);
    const uidBefore = shoe.snapshot().nextUid;
    const r = await shoe.reshuffle();
    expect(r).toEqual({ ok: true, value: { kind: 'api', remaining: 312, total: 312, degraded: false } });
    expect(m.calls.at(-1)).toContain('/new/shuffle/?deck_count=6');
    expect(shoe.snapshot().deckId).toBe('deck2');
    expect(shoe.snapshot().buffer).toHaveLength(0);
    expect(shoe.snapshot().nextUid).toBe(uidBefore);
    await shoe.draw(1);
    expect(shoe.snapshot().nextUid).toBe(uidBefore + 10);
  });

  it('failed reshuffle leaves the old shoe intact', async () => {
    let down = false;
    const { shoe } = await withServer({}, (url) => (down && url.includes('new/shuffle') ? status(500) : undefined));
    await shoe.draw(4);
    const before = JSON.stringify(shoe.snapshot());
    down = true;
    expect((await shoe.reshuffle()).ok).toBe(false);
    expect(JSON.stringify(shoe.snapshot())).toBe(before);
  });

  it('snapshot survives JSON and restore continues the same deck with no extra call', async () => {
    const { shoe, m, server } = await withServer();
    await shoe.draw(4);
    const snap = JSON.parse(JSON.stringify(shoe.snapshot())) as ReturnType<typeof shoe.snapshot>;
    const restored = ApiShoe.restore(snap, { fetch: m.fetch, ...FAST });
    expect(m.calls).toHaveLength(2);
    expect(restored.status()).toEqual(shoe.status());
    const a = await restored.draw(8); // 6 buffered + refill of 10
    expect(a.ok && a.value.map((c) => c.code)).toEqual(server.drawn.slice(4, 12).map((c) => c.replace(/^0/, '10')));
    expect(restored.snapshot().nextUid).toBe(20);
  });
});
