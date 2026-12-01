import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES } from '../config/rules';
import { newRound } from '../engine';
import { loadStored, parseRound, saveStored, STORAGE_KEY, type Persisted } from './persistence';
import { MemoryStorage, ThrowingStorage } from './testing/harness';

const fresh = () => {
  const r = newRound(DEFAULT_RULES, 1000, 10);
  if (!r.ok) throw new Error('newRound');
  return r.value;
};
const base = (over: Record<string, unknown> = {}) => ({
  version: 1, cfg: DEFAULT_RULES, bankroll: 1000, lastBet: 10, round: null, shoe: null,
  settings: { reducedMotion: 'system', sound: false, fast: false, shortcuts: true },
  ui: { welcomeSeen: true, tourSeen: false, tipDouble: false, tipSplit: false },
  preRoundBankroll: null, ...over,
});

describe('parseRound', () => {
  it('accepts an engine state after a JSON round trip', () => {
    const s = fresh();
    expect(parseRound(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  it.each([
    ['null', null],
    ['an array', []],
    ['unknown phase', { ...fresh(), phase: 'nope' }],
    ['negative pending', { ...fresh(), pending: -1 }],
    ['hands not an array', { ...fresh(), hands: 3 }],
    ['five hands', { ...fresh(), hands: Array.from({ length: 5 }, () => fresh().hands[0]) }],
    ['a changed rule config', { ...fresh(), cfg: { ...DEFAULT_RULES, deckCount: 1 } }],
    ['player-turn with no active hand', { ...fresh(), phase: 'player-turn', pending: 0, activeHand: -1 }],
    ['settled without results', { ...fresh(), phase: 'settled', pending: 0 }],
  ])('rejects %s', (_n, v) => {
    expect(parseRound(v)).toBeNull();
  });
  it('rejects a card whose code disagrees with its rank and suit', () => {
    const s = fresh();
    const bad = JSON.parse(JSON.stringify({ ...s, phase: 'player-turn', pending: 0, activeHand: 0, dealer: { cards: [{ id: 'a', code: 'AS', rank: 'K', suit: 'S' }, { id: 'b', code: 'KS', rank: 'K', suit: 'S' }], holeRevealed: false } }));
    bad.hands[0].cards = [{ id: 'c', code: 'KS', rank: 'K', suit: 'S' }, { id: 'd', code: 'KS', rank: 'K', suit: 'S' }];
    expect(parseRound(bad)).toBeNull();
  });
});

describe('loadStored / saveStored', () => {
  it('empty, unavailable, corrupt', () => {
    expect(loadStored(new MemoryStorage()).kind).toBe('empty');
    expect(loadStored(null).kind).toBe('unavailable');
    expect(loadStored(new ThrowingStorage()).kind).toBe('unavailable');
    const s = new MemoryStorage();
    s.setItem(STORAGE_KEY, 'garbage');
    expect(loadStored(s).kind).toBe('corrupt');
    s.setItem(STORAGE_KEY, JSON.stringify({ version: 2 }));
    expect(loadStored(s).kind).toBe('corrupt');
    s.setItem(STORAGE_KEY, JSON.stringify(base({ bankroll: -5 })));
    expect(loadStored(s).kind).toBe('corrupt');
    s.setItem(STORAGE_KEY, JSON.stringify(base({ bankroll: 'lots' })));
    expect(loadStored(s).kind).toBe('corrupt');
  });
  it('fills defaults for missing or wrong settings', () => {
    const s = new MemoryStorage();
    s.setItem(STORAGE_KEY, JSON.stringify(base({ settings: { fast: 'yes', shortcuts: false }, ui: null })));
    const r = loadStored(s);
    if (r.kind !== 'ok') throw new Error('expected ok');
    expect(r.data.settings).toEqual({ reducedMotion: 'system', sound: false, fast: false, shortcuts: false });
    expect(r.data.ui.welcomeSeen).toBe(false);
  });
  it('a live round needs preRoundBankroll = bankroll + wagered; otherwise it is refunded', () => {
    const round = fresh();
    const s = new MemoryStorage();
    s.setItem(STORAGE_KEY, JSON.stringify(base({ bankroll: 990, round, preRoundBankroll: 1000 })));
    const ok = loadStored(s);
    expect(ok.kind === 'ok' && ok.data.round).toEqual(round);
    s.setItem(STORAGE_KEY, JSON.stringify(base({ bankroll: 990, round, preRoundBankroll: 2000 })));
    const bad = loadStored(s);
    expect(bad.kind === 'ok' && bad.data.roundInvalid).toBe(true);
    expect(bad.kind === 'ok' && bad.data.refundBankroll).toBe(2000);
    s.setItem(STORAGE_KEY, JSON.stringify(base({ bankroll: 990, round, preRoundBankroll: undefined, lastBet: 10 })));
    const noPre = loadStored(s);
    expect(noPre.kind === 'ok' && noPre.data.refundBankroll).toBe(1000);
  });
  it('save returns false instead of throwing', () => {
    const data = base() as unknown as Persisted;
    expect(saveStored(new ThrowingStorage(), data)).toBe(false);
    expect(saveStored(null, data)).toBe(false);
    const s = new MemoryStorage();
    expect(saveStored(s, data)).toBe(true);
    expect(s.getItem(STORAGE_KEY)).not.toBeNull();
  });
});
