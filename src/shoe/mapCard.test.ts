import { describe, expect, it } from 'vitest';
import { apiCard } from './fixtures';
import { isValidCard, makeCard, mapApiCard } from './mapCard';
import { parseSnapshot } from './snapshot';
import { parseCodes, scriptedShoe } from './testing/scriptedShoe';

describe('mapApiCard', () => {
  it('maps words and digits', () => {
    expect(mapApiCard(apiCard('AS'))).toEqual({ ok: true, value: { rank: 'A', suit: 'S' } });
    expect(mapApiCard(apiCard('KH'))).toEqual({ ok: true, value: { rank: 'K', suit: 'H' } });
    expect(mapApiCard(apiCard('QD'))).toEqual({ ok: true, value: { rank: 'Q', suit: 'D' } });
    expect(mapApiCard(apiCard('JC'))).toEqual({ ok: true, value: { rank: 'J', suit: 'C' } });
    expect(mapApiCard(apiCard('7H'))).toEqual({ ok: true, value: { rank: '7', suit: 'H' } });
  });

  it('maps the ten from code 0 whatever value string the API uses', () => {
    for (const tenValue of ['10', '0']) {
      expect(mapApiCard(apiCard('0H', { tenValue }))).toEqual({ ok: true, value: { rank: '10', suit: 'H' } });
    }
  });

  it('accepts a card without images', () => {
    expect(mapApiCard(apiCard('2C', { noImages: true })).ok).toBe(true);
  });

  it('rejects malformed and inconsistent cards', () => {
    expect(mapApiCard(null).ok).toBe(false);
    expect(mapApiCard({ code: 'AS', suit: 'SPADES' }).ok).toBe(false);
    expect(mapApiCard({ code: 'AS', value: 'ACE' }).ok).toBe(false);
    expect(mapApiCard({ value: 'ACE', suit: 'SPADES' }).ok).toBe(false);
    expect(mapApiCard({ code: 'XS', value: 'ACE', suit: 'SPADES' }).ok).toBe(false);
    expect(mapApiCard({ code: 'AS', value: 'ACE', suit: 'STARS' }).ok).toBe(false);
    expect(mapApiCard({ code: 'AS', value: 'KING', suit: 'SPADES' }).ok).toBe(false);
    expect(mapApiCard({ code: 'AH', value: 'ACE', suit: 'SPADES' }).ok).toBe(false);
    expect(mapApiCard({ code: 'JK', value: 'JOKER', suit: 'JOKER' }).ok).toBe(false);
  });
});

describe('cards and snapshots', () => {
  it('makeCard has no image fields and a unique id format', () => {
    expect(makeCard('10', 'H', 17)).toEqual({ id: '10H#17', code: '10H', rank: '10', suit: 'H' });
    expect(isValidCard(makeCard('A', 'S', 1))).toBe(true);
    expect(isValidCard({ id: 'x', code: 'AH', rank: 'A', suit: 'S' })).toBe(false);
  });

  it('parseSnapshot rejects garbage and wrong-size shoes', () => {
    expect(parseSnapshot(null, 6)).toBeNull();
    expect(parseSnapshot('x', 6)).toBeNull();
    expect(parseSnapshot({ kind: 'api', deckId: '', apiRemaining: 1, buffer: [], nextUid: 0 }, 6)).toBeNull();
    expect(parseSnapshot({ kind: 'api', deckId: 'd', apiRemaining: 400, buffer: [], nextUid: 0 }, 6)).toBeNull();
    expect(parseSnapshot({ kind: 'api', deckId: 'd', apiRemaining: 5, buffer: [{ id: 'a' }], nextUid: 0 }, 6)).toBeNull();
    expect(parseSnapshot({ kind: 'local', cards: [], total: 52, nextUid: 0 }, 6)).toBeNull();
    expect(parseSnapshot({ kind: 'local', cards: [], total: 312, nextUid: -1 }, 6)).toBeNull();
    expect(parseSnapshot({ kind: 'api', deckId: 'd', apiRemaining: 5, buffer: parseCodes('AS 0H'), nextUid: 2 }, 6)?.kind).toBe('api');
  });
});

describe('ScriptedShoe', () => {
  it('deals the script in order, fails with exhausted, restarts on reshuffle', async () => {
    const shoe = scriptedShoe('AS KH 10D', '2C 3C');
    const a = await shoe.draw(2);
    expect(a.ok && a.value.map((c) => c.code)).toEqual(['AS', 'KH']);
    expect(await shoe.draw(2)).toEqual({ ok: false, error: 'exhausted' });
    await shoe.reshuffle();
    const b = await shoe.draw(2);
    expect(b.ok && b.value.map((c) => c.code)).toEqual(['2C', '3C']);
    expect(shoe.reshuffleCount).toBe(1);
    shoe.failNext = 'timeout';
    expect(await shoe.draw(1)).toEqual({ ok: false, error: 'timeout' });
  });
});
