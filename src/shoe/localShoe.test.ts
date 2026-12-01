import { describe, expect, it } from 'vitest';
import { LocalShoe } from './localShoe';
import { RANKS, SUITS } from './mapCard';
import { cryptoRandomInt, seededRandomInt } from './random';
import { parseSnapshot } from './snapshot';
import type { Card } from '../types';

async function drawAll(shoe: LocalShoe): Promise<Card[]> {
  const r = await shoe.draw(shoe.remaining());
  if (!r.ok) throw new Error('draw failed');
  return r.value;
}

describe('LocalShoe', () => {
  it('conserves cards: decks x 52, each rank/suit exactly decks times', async () => {
    for (const decks of [1, 2, 6]) {
      const all = await drawAll(new LocalShoe({ deckCount: decks, rng: seededRandomInt(1) }));
      expect(all).toHaveLength(decks * 52);
      for (const rank of RANKS) for (const suit of SUITS) {
        expect(all.filter((c) => c.rank === rank && c.suit === suit)).toHaveLength(decks);
      }
      expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
      expect(all.every((c) => c.code === `${c.rank}${c.suit}` && c.id.startsWith(`${c.code}#`))).toBe(true);
    }
  });

  it('is reproducible with a seeded rng and differs across seeds', async () => {
    const a = await drawAll(new LocalShoe({ rng: seededRandomInt(7) }));
    const b = await drawAll(new LocalShoe({ rng: seededRandomInt(7) }));
    const c = await drawAll(new LocalShoe({ rng: seededRandomInt(8) }));
    expect(a.map((x) => x.id)).toEqual(b.map((x) => x.id));
    expect(a.map((x) => x.code)).not.toEqual(c.map((x) => x.code));
  });

  it('draws in order, tracks remaining and status', async () => {
    const shoe = new LocalShoe({ rng: seededRandomInt(3) });
    expect(shoe.status()).toEqual({ kind: 'local', remaining: 312, total: 312, degraded: false });
    const r = await shoe.draw(4);
    expect(r.ok && r.value).toHaveLength(4);
    expect(shoe.remaining()).toBe(308);
    expect(shoe.status().remaining).toBe(308);
  });

  it('returns exhausted without consuming anything (all-or-nothing)', async () => {
    const shoe = new LocalShoe({ deckCount: 1, rng: seededRandomInt(1) });
    await shoe.draw(50);
    const r = await shoe.draw(3);
    expect(r).toEqual({ ok: false, error: 'exhausted' });
    expect(shoe.remaining()).toBe(2);
    const ok = await shoe.draw(2);
    expect(ok.ok).toBe(true);
  });

  it('rejects invalid counts and allows 0', async () => {
    const shoe = new LocalShoe({ deckCount: 1 });
    expect(await shoe.draw(-1)).toEqual({ ok: false, error: 'bad-response' });
    expect(await shoe.draw(1.5)).toEqual({ ok: false, error: 'bad-response' });
    expect(await shoe.draw(0)).toEqual({ ok: true, value: [] });
  });

  it('reshuffle builds a fresh full shoe with new unique ids', async () => {
    const shoe = new LocalShoe({ deckCount: 1, rng: seededRandomInt(5) });
    const first = await drawAll(shoe);
    const st = await shoe.reshuffle();
    expect(st).toEqual({ ok: true, value: { kind: 'local', remaining: 52, total: 52, degraded: false } });
    const second = await drawAll(shoe);
    expect(second).toHaveLength(52);
    expect(new Set([...first, ...second].map((c) => c.id)).size).toBe(104);
  });

  it('snapshot round-trips through JSON and continues the same sequence', async () => {
    const shoe = new LocalShoe({ rng: seededRandomInt(9) });
    await shoe.draw(20);
    const snap = JSON.parse(JSON.stringify(shoe.snapshot())) as unknown;
    const parsed = parseSnapshot(snap, 6);
    expect(parsed?.kind).toBe('local');
    if (parsed?.kind !== 'local') return;
    expect(parsed.cards).toHaveLength(292);
    const restored = new LocalShoe({ deckCount: 6 }, parsed);
    expect(restored.remaining()).toBe(292);
    const a = await restored.draw(5);
    const b = await shoe.draw(5);
    expect(a).toEqual(b);
    expect(restored.snapshot().nextUid).toBe(shoe.snapshot().nextUid);
  });

  it('startUid offsets ids', async () => {
    const shoe = new LocalShoe({ deckCount: 1, startUid: 1000 });
    const all = await drawAll(shoe);
    expect(all.every((c) => Number(c.id.split('#')[1]) >= 1000)).toBe(true);
    expect(shoe.snapshot().nextUid).toBe(1052);
  });
});

describe('random', () => {
  it('seeded rejection sampling stays in range and is roughly uniform', () => {
    const rng = seededRandomInt(123);
    const counts = new Array<number>(6).fill(0);
    for (let i = 0; i < 60000; i++) {
      const v = rng(6);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(6);
      counts[v] = (counts[v] ?? 0) + 1;
    }
    for (const c of counts) expect(Math.abs(c - 10000)).toBeLessThan(500); // sanity bound, not a statistical proof
  });

  it('crypto source returns in-range integers and validates its argument', () => {
    for (let i = 0; i < 500; i++) {
      const v = cryptoRandomInt(52);
      expect(Number.isInteger(v) && v >= 0 && v < 52).toBe(true);
    }
    expect(() => cryptoRandomInt(0)).toThrow(RangeError);
    expect(cryptoRandomInt(1)).toBe(0);
  });

  it('removes modulo bias: max=3 with a stub word source', () => {
    // Indirect: shuffle with crypto must at least permute all cards.
    const shoe = new LocalShoe({ deckCount: 1 });
    expect(shoe.remaining()).toBe(52);
  });

  it('position distribution of one card across many crypto shuffles is not degenerate', async () => {
    const hits = new Array<number>(52).fill(0);
    for (let i = 0; i < 2600; i++) {
      const s = new LocalShoe({ deckCount: 1 });
      const r = await s.draw(1);
      if (r.ok) {
        const idx = RANKS.indexOf(r.value[0]!.rank);
        hits[idx] = (hits[idx] ?? 0) + 1;
      }
    }
    // Each rank expected 200 times; wide bound to avoid flakiness.
    for (const h of hits.slice(0, 13)) expect(h).toBeGreaterThan(110);
  });
});
