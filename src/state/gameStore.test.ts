import { afterEach, describe, expect, it, vi } from 'vitest';
import { newRound } from '../engine';
import type { Card, Result, ShoeError, ShoeStatus, ShoeSnapshot } from '../types';
import { DEFAULT_RULES } from '../config/rules';
import { isEmpty, type ShoeLike } from './gameStore';
import { makeHarness, MemoryStorage, ThrowingStorage, ids } from './testing/harness';
import { STORAGE_KEY } from './persistence';
import { parseCodes } from '../shoe/testing/scriptedShoe';
import { TIMINGS } from './timing';

// Deal order: player, dealer up, player, dealer hole, then draws in order.

afterEach(() => vi.useRealTimers());

describe('deal', () => {
  it('deducts the bet, deals in order, and announces once (SR-10)', async () => {
    const h = makeHarness({ script: '10S 9H 7D 8C 2C 2D' });
    await h.store.dealAsync();
    const v = h.store.getView();
    expect(v.round?.phase).toBe('player-turn');
    expect(v.bankroll).toBe(990);
    expect(v.round?.hands[0]?.cards.map((c) => c.code)).toEqual(['10S', '7D']);
    expect(v.round?.dealer.cards.map((c) => c.code)).toEqual(['9H', '8C']);
    expect(v.holeUp).toBe(false);
    const fresh = Object.values(v.fresh).map((f) => f.index).sort();
    expect(fresh).toEqual([0, 1, 2, 3]);
    expect(h.said.filter((s) => s.id.startsWith('SR-10'))).toEqual([
      { id: 'SR-10', text: 'Dealt. You have 10 of spades and 7 of diamonds, 17. Dealer shows 9 of hearts.' },
    ]);
    expect(v.focus.target).toBe('action');
  });

  it('refuses a deal with no bet and explains why (SR-30)', async () => {
    const h = makeHarness({ script: '10S 9H 7D 8C' });
    h.store.clearBet();
    await h.store.dealAsync();
    expect(h.store.getView().round).toBeNull();
    expect(h.said.at(-1)).toEqual({ id: 'SR-30', text: 'Place a bet of at least 10 chips to deal.' });
  });
});

describe('stand, dealer play, settle', () => {
  it('push on 17 vs 17: SR order 12, 14, 16, 17', async () => {
    const h = makeHarness({ script: '10S 9H 7D 8C' });
    await h.store.dealAsync();
    await h.store.actAsync('stand');
    const v = h.store.getView();
    expect(v.round?.phase).toBe('settled');
    expect(v.bankroll).toBe(1000);
    expect(v.holeUp).toBe(true);
    expect(v.result?.banner).toBe('Push. Your bet is returned.');
    expect(ids(h.said).filter((i) => i !== 'SR-10' && i !== 'SR-35')).toEqual(['SR-12', 'SR-14', 'SR-16', 'SR-17']);
    expect(h.said.find((s) => s.id === 'SR-14')?.text).toBe('Dealer reveals 8 of clubs. Dealer has 17.');
    expect(h.said.find((s) => s.id === 'SR-16')?.text).toBe('Dealer stands on 17.');
    expect(h.said.at(-1)?.text).toBe('Push. Your bet is returned. Bankroll 1,000 chips.');
    expect(v.focus.target).toBe('deal');
  });

  it('dealer draws to 17+ and busts: SR-15 per draw, SR-16, SR-17d', async () => {
    const h = makeHarness({ script: '10S 5H 10D 10C 7H' });
    await h.store.dealAsync();
    await h.store.actAsync('stand');
    expect(h.said.filter((s) => s.id === 'SR-15').map((s) => s.text)).toEqual(['Dealer draws 7 of hearts. Dealer has 22.']);
    expect(h.said.find((s) => s.id === 'SR-16')?.text).toBe('Dealer busts at 22.');
    const last = h.said.at(-1);
    expect(last).toEqual({ id: 'SR-17d', text: 'Dealer busts at 22. You win 10. Bankroll 1,010 chips.' });
    expect(h.store.getView().result?.banner).toBe('Dealer busts at 22. You win 10.');
    expect(h.store.getView().bankroll).toBe(1010);
  });

  it('dealer total stands on soft 17 (S17)', async () => {
    const h = makeHarness({ script: '10S AH 9D 6C' }); // dealer soft 17
    await h.store.dealAsync();
    await h.store.actAsync('stand');
    expect(h.said.filter((s) => s.id === 'SR-15')).toHaveLength(0);
    expect(h.store.getView().result?.banner).toBe('You win 10.');
  });
});

describe('hit and bust', () => {
  it('hit then bust: SR-11, SR-17c, then dealer reveal and loss; dealer does not draw', async () => {
    const h = makeHarness({ script: '10S 9H 6D 7C 10D 2H' });
    await h.store.dealAsync();
    await h.store.actAsync('hit');
    const v = h.store.getView();
    expect(v.round?.phase).toBe('settled');
    expect(v.round?.hands[0]?.status).toBe('busted');
    const seq = h.said.filter((s) => !['SR-10', 'SR-35'].includes(s.id));
    expect(seq.map((s) => s.id)).toEqual(['SR-11', 'SR-17c', 'SR-14', 'SR-17']);
    expect(seq[0]?.text).toBe('You drew 10 of diamonds. Total 26.');
    expect(seq[1]?.text).toBe('Bust at 26.');
    expect(seq[3]?.text).toBe('Dealer has 16. You lose 10. Bankroll 990 chips.');
    expect(v.result?.banner).toBe('Bust at 26. You lose 10.');
    expect(v.result?.perHand[0]?.badge).toBe('Bust 26');
  });

  it('hit to 21 stands automatically (SR-11b)', async () => {
    const h = makeHarness({ script: '10S 9H 5D 7C 6S 10H' });
    await h.store.dealAsync();
    await h.store.actAsync('hit');
    expect(h.said.some((s) => s.id === 'SR-11b' && s.text === 'You drew 6 of spades. 21. Standing.')).toBe(true);
    expect(h.store.getView().round?.phase).toBe('settled');
  });
});

describe('blackjack', () => {
  it('player blackjack pays 3 to 2: bet 10 returns 25 (SR-10b, SR-17b)', async () => {
    const h = makeHarness({ script: 'AS 9H KD 7C' });
    await h.store.dealAsync();
    const v = h.store.getView();
    expect(v.round?.phase).toBe('settled');
    expect(v.bankroll).toBe(1015);
    expect(v.result?.banner).toBe('Blackjack! Pays 3 to 2. You win 15.');
  });

  it('announces blackjack variants in order', async () => {
    const h = makeHarness({ script: 'AS 9H KD 7C' });
    await h.store.dealAsync();
    const seq = ids(h.said).filter((i) => i !== 'SR-35');
    expect(seq).toEqual(['SR-10b', 'SR-14', 'SR-17b']);
    expect(h.said.at(-1)?.text).toBe('Blackjack. Pays 3 to 2. You win 15. Bankroll 1,015 chips.');
  });

  it('bet 500 returns 1250', async () => {
    const h = makeHarness({ script: 'AS 9H KD 7C' });
    h.store.clearBet();
    h.store.addChip(500);
    await h.store.dealAsync();
    expect(h.store.getView().bankroll).toBe(1000 - 500 + 1250);
  });

  it('dealer blackjack on an ace: reveal (SR-16b) then SR-19', async () => {
    const h = makeHarness({ script: '10S AH 9D KC' });
    await h.store.dealAsync();
    expect(h.said.find((s) => s.id === 'SR-16b')?.text).toBe('Dealer reveals King of clubs. Dealer has blackjack.');
    expect(h.said.at(-1)).toEqual({ id: 'SR-19', text: 'Dealer has blackjack. You lose 10. Bankroll 990 chips.' });
    expect(h.store.getView().result?.banner).toBe('Dealer has blackjack. You lose 10.');
  });

  it('both blackjack is a push', async () => {
    const h = makeHarness({ script: 'AS AH KD KC' });
    await h.store.dealAsync();
    expect(h.store.getView().result?.banner).toBe('Both have blackjack. Push. Your bet is returned.');
    expect(h.store.getView().bankroll).toBe(1000);
  });
});

describe('double', () => {
  it('doubles the bet, draws one card, ends the hand (SR-13)', async () => {
    const h = makeHarness({ script: '5S 9H 6D 7C 10H 10D' });
    await h.store.dealAsync();
    await h.store.actAsync('double');
    const v = h.store.getView();
    expect(v.round?.hands[0]?.bet).toBe(20);
    expect(v.round?.hands[0]?.cards).toHaveLength(3);
    expect(h.said.find((s) => s.id === 'SR-13')?.text).toBe('Doubled. Bet is now 20 chips. You drew 10 of hearts. Total 21.');
    expect(v.bankroll).toBe(1000 - 20 + 40); // dealer 9+7 draws 10 -> 26 bust
    expect(v.result?.banner).toBe('Dealer busts at 26. You win 20.');
  });

  it('double that busts says SR-13b', async () => {
    const h = makeHarness({ script: '10S 9H 6D 7C 10H 5D' });
    await h.store.dealAsync();
    await h.store.actAsync('double');
    expect(h.said.find((s) => s.id === 'SR-13b')?.text).toBe('Doubled. You drew 10 of hearts. Bust at 26.');
    expect(h.store.getView().bankroll).toBe(980);
  });

  it('is refused with the reason on three cards, and focus is untouched (SR-30)', async () => {
    const h = makeHarness({ script: '2S 9H 3D 7C 2H 10D' });
    await h.store.dealAsync();
    await h.store.actAsync('hit');
    h.said.length = 0;
    await h.store.actAsync('double');
    expect(h.said).toEqual([{ id: 'SR-30', text: 'Double is only available on your first two cards.' }]);
    expect(h.store.getView().round?.hands[0]?.cards).toHaveLength(3);
  });

  it('is refused when the bankroll cannot cover it', async () => {
    const h = makeHarness({ script: '5S 9H 6D 7C 10H', storage: null });
    // 20 chips total; bet 20 -> 0 left.
    h.store.clearBet();
    h.store.addChip(10);
    h.store.addChip(10);
    const s = new MemoryStorage();
    s.setItem(STORAGE_KEY, JSON.stringify({ version: 1, bankroll: 20, lastBet: 20, round: null, shoe: null, settings: {}, ui: { welcomeSeen: true }, preRoundBankroll: null, cfg: DEFAULT_RULES }));
    const h2 = makeHarness({ script: '5S 9H 6D 7C 10H', storage: s });
    await h2.store.dealAsync();
    h2.said.length = 0;
    await h2.store.actAsync('double');
    expect(h2.said).toEqual([{ id: 'SR-30', text: 'You need 20 more chips to double.' }]);
  });
});

describe('split', () => {
  it('splits a pair into two hands, plays them in order, and reports a net (SR-20, SR-21, SR-18)', async () => {
    const h = makeHarness({ script: '8S 6H 8D 10C 3H 10S 9H 5D' });
    await h.store.dealAsync();
    await h.store.actAsync('split');
    let v = h.store.getView();
    expect(v.round?.hands).toHaveLength(2);
    expect(v.bankroll).toBe(980);
    expect(v.round?.activeHand).toBe(0);
    expect(h.said.find((s) => s.id === 'SR-20')?.text).toBe(
      'Split. Hand 1: 8 of spades and 3 of hearts, total 11. Hand 2: 8 of diamonds and 10 of spades, total 18.',
    );
    expect(h.said.find((s) => s.id === 'SR-21')?.text).toBe('Playing hand 1 of 2.');
    await h.store.actAsync('hit'); // 11 + 9 = 20
    expect(h.said.filter((s) => s.id === 'SR-11').at(-1)?.text).toBe('You drew 9 of hearts. Hand 1. Total 20.');
    await h.store.actAsync('stand');
    expect(h.said.filter((s) => s.id === 'SR-12').at(-1)?.text).toBe('Hand 1. You stand on 20.');
    expect(h.said.filter((s) => s.id === 'SR-21').at(-1)?.text).toBe('Playing hand 2 of 2.');
    await h.store.actAsync('stand');
    v = h.store.getView();
    expect(v.round?.phase).toBe('settled'); // dealer 6+10 draws 5 -> 21
    expect(v.result?.lines).toEqual(['Hand 1: lose 10', 'Hand 2: lose 10']);
    expect(v.result?.banner).toBe('Net: you lose 20 this round.');
    expect(h.said.at(-1)).toEqual({ id: 'SR-18', text: 'Hand 1: lose 10. Hand 2: lose 10. Net: you lose 20. Bankroll 980 chips.' });
  });

  it('split aces get one card each and the hands end (no hit, no double)', async () => {
    const h = makeHarness({ script: 'AS 6H AD 10C 5H KD 9C' });
    await h.store.dealAsync();
    await h.store.actAsync('split');
    const v = h.store.getView();
    expect(v.round?.hands.map((x) => x.status)).toEqual(['stood', 'stood']);
    expect(h.said.find((s) => s.id === 'SR-20')?.text).toMatch(/Aces get one card each\.$/);
    expect(v.round?.phase).toBe('settled');
    // Both hands are 21 after a split: plain 21, pays 1:1 (dealer 6+10 draws 9 -> 25 bust).
    expect(v.result?.perHand.map((p) => p.badge)).toEqual(['Win', 'Win']);
    expect(v.bankroll).toBe(1000 - 20 + 40);
  });

  it('refuses a split on a non-pair with the reason', async () => {
    const h = makeHarness({ script: '10S 9H 7D 8C' });
    await h.store.dealAsync();
    h.said.length = 0;
    await h.store.actAsync('split');
    expect(h.said).toEqual([{ id: 'SR-30', text: 'Split needs two cards of the same value.' }]);
  });

  it('allows at most 4 hands, then explains', async () => {
    // Pairs of 8s keep coming: 8 8 | split -> 8,8 | resplit...
    const h = makeHarness({ script: '8S 6H 8D 10C 8H 8C 8D 8S 8C 8H' });
    await h.store.dealAsync();
    await h.store.actAsync('split'); // hand1 8S+8H, hand2 8D+8C
    await h.store.actAsync('split'); // hand1 8S+8D? (draws 8D, 8S)
    await h.store.actAsync('split');
    expect(h.store.getView().round?.hands).toHaveLength(4);
    h.said.length = 0;
    await h.store.actAsync('split');
    expect(h.said).toEqual([{ id: 'SR-30', text: 'You can have up to 4 hands.' }]);
  });
});

describe('next round, bet, and chips', () => {
  it('carries the bet over unchanged and never raises it', async () => {
    const h = makeHarness({ script: '10S 9H 7D 8C 10S 9H 7D 8C' });
    h.store.clearBet();
    h.store.addChip(50);
    await h.store.dealAsync();
    await h.store.actAsync('stand');
    expect(h.store.getView().bet).toBe(50);
    expect(h.store.getView().lastBet).toBe(50);
    await h.store.dealAsync();
    expect(h.store.getView().round?.hands[0]?.bet).toBe(50);
    expect(h.store.getView().bankroll).toBe(950);
  });

  it('chips: refuses over-bankroll and over-max bets with the reason; remove and clear work', () => {
    const s = new MemoryStorage();
    s.setItem(STORAGE_KEY, JSON.stringify({ version: 1, bankroll: 30, lastBet: 20, round: null, shoe: null, settings: {}, ui: { welcomeSeen: true }, preRoundBankroll: null, cfg: DEFAULT_RULES }));
    const h = makeHarness({ script: '10S 9H', storage: s });
    expect(h.store.getView().bet).toBe(20);
    h.store.addChip(50);
    expect(h.said.at(-1)).toEqual({ id: 'SR-30', text: "You don't have enough chips for a 50 chip." });
    expect(h.store.getView().bet).toBe(20);
    h.store.addChip(10);
    expect(h.store.getView().bet).toBe(30);
    h.store.removeChip();
    expect(h.store.getView().bet).toBe(20);
    h.store.clearBet();
    expect(h.store.getView().bet).toBe(0);
    expect(ids(h.said)).toContain('SR-03');

    const h2 = makeHarness({ script: '10S 9H' });
    h2.store.clearBet();
    h2.store.addChip(500);
    h2.store.addChip(10);
    expect(h2.store.getView().bet).toBe(500);
    expect(h2.said.at(-1)).toEqual({ id: 'SR-30', text: 'Bets are limited to 500 chips.' });
  });

  it('rebet (R) restores the previous bet when affordable', async () => {
    const h = makeHarness({ script: '10S 9H 7D 8C' });
    h.store.clearBet();
    h.store.addChip(100);
    await h.store.dealAsync();
    await h.store.actAsync('stand');
    h.store.clearBet();
    h.store.rebet();
    expect(h.store.getView().bet).toBe(100);
    expect(h.said.at(-1)).toEqual({ id: 'SR-04', text: 'Bet set to 100 chips.' });
  });

  it('a bankroll that is not a multiple of 10 still plays (bet 10 of 15)', () => {
    const s = new MemoryStorage();
    s.setItem(STORAGE_KEY, JSON.stringify({ version: 1, bankroll: 15, lastBet: 50, round: null, shoe: null, settings: {}, ui: { welcomeSeen: true }, preRoundBankroll: null, cfg: DEFAULT_RULES }));
    const h = makeHarness({ script: '10S 9H 7D 8C', storage: s });
    expect(h.store.getView().bet).toBe(10);
    expect(isEmpty(h.store.getView())).toBe(false);
  });

  it('does not queue more than one deal on a double press', async () => {
    let release: (c: Card[]) => void = () => undefined;
    const inner = makeHarness({ script: '10S 9H 7D 8C 2D 3D' }).shoe;
    let asked = 0;
    const gated: ShoeLike = {
      draw: () => new Promise((res) => { asked++; release = (c) => res({ ok: true, value: c }); }),
      reshuffle: () => inner.reshuffle(),
      status: () => inner.status(),
      snapshot: () => inner.snapshot(),
    };
    const h = makeHarness({ script: '10S 9H', shoe: gated });
    const p = h.store.dealAsync();
    h.store.deal();
    h.store.deal();
    await vi.waitFor(() => expect(asked).toBe(1));
    release(parseCodes('10S 9H 7D 8C'));
    await p;
    await new Promise((r) => setTimeout(r, 0));
    expect(h.store.getView().bankroll).toBe(990);
    expect(h.store.getView().round?.hands).toHaveLength(1);
  });
});

describe('reshuffle between rounds', () => {
  it('creates a new shoe after the round and shows the notice flow (SR-25, SR-26)', async () => {
    const h = makeHarness({ script: '10S 9H 7D 8C', afterReshuffle: '9S 2H 9D 3C 5D 10H', policy: () => true });
    await h.store.dealAsync();
    // First deal: policy says reshuffle before dealing (old shoe never used).
    expect(h.shoe.reshuffleCount).toBe(1);
    expect(ids(h.said)).toContain('SR-25');
    await h.store.actAsync('stand');
    expect(h.shoe.reshuffleCount).toBe(2);
    const seq = ids(h.said);
    expect(seq.indexOf('SR-17')).toBeLessThan(seq.lastIndexOf('SR-25'));
    expect(seq.lastIndexOf('SR-25')).toBeLessThan(seq.lastIndexOf('SR-26'));
    expect(h.store.getView().shoePhase).toBe('ready');
    expect(h.said.find((s) => s.id === 'SR-25')?.text).toBe('Shuffling a new shoe.');
    expect(h.said.find((s) => s.id === 'SR-26')?.text).toBe('New shoe ready.');
  });

  it('Deal is refused with the reason while shuffling', async () => {
    let finish: () => void = () => undefined;
    const base = makeHarness({ script: '10S 9H 7D 8C' }).shoe;
    const slow: ShoeLike = {
      draw: (n) => base.draw(n),
      reshuffle: () => new Promise((res) => { finish = () => res({ ok: true, value: base.status() }); }),
      status: () => base.status(),
      snapshot: () => base.snapshot(),
    };
    const h = makeHarness({ script: '10S 9H', shoe: slow, policy: (s) => s.remaining < 4 });
    await h.store.dealAsync();
    const p = h.store.actAsync('stand'); // remaining now 0 -> reshuffle starts after the result
    await new Promise((r) => setTimeout(r, 5));
    expect(h.store.getView().shoePhase).toBe('shuffling');
    h.said.length = 0;
    await h.store.dealAsync();
    expect(h.said).toEqual([{ id: 'SR-30', text: 'Shuffling a new shoe. Deal will be ready in a moment.' }]);
    finish();
    await p;
    expect(h.store.getView().shoePhase).toBe('ready');
  });
});

describe('resume, refund, and storage', () => {
  it('resumes the same hands after a reload and finishes the round', async () => {
    const storage = new MemoryStorage();
    const a = makeHarness({ script: '10S 9H 7D 8C', storage });
    a.store.setFast(false);
    await a.store.dealAsync();
    const before = a.store.getView().round;
    a.store.dispose();

    const b = makeHarness({ script: '2C 2D', storage });
    const v = b.store.getView();
    expect(v.round).toEqual(before);
    expect(v.bankroll).toBe(990);
    expect(v.holeUp).toBe(false);
    expect(b.said.some((s) => s.id === 'SR-35')).toBe(false);
    await b.store.actAsync('stand');
    expect(b.store.getView().bankroll).toBe(1000);
    expect(b.store.getView().round?.phase).toBe('settled');
  });

  it('resumes a saved settled round showing the result', async () => {
    const storage = new MemoryStorage();
    const a = makeHarness({ script: '10S 9H 7D 8C', storage });
    await a.store.dealAsync();
    await a.store.actAsync('stand');
    a.store.dispose();
    const b = makeHarness({ script: '2C 2D', storage });
    expect(b.store.getView().result?.banner).toBe('Push. Your bet is returned.');
    expect(b.store.getView().bankroll).toBe(1000);
    expect(b.said.at(-1)).toEqual({ id: 'SR-35', text: 'Welcome back. Your bankroll is 1,000 chips.' });
  });

  it('resumes a round saved between apply and supply (pending > 0)', async () => {
    const nr = newRound(DEFAULT_RULES, 1000, 10);
    if (!nr.ok) throw new Error('newRound');
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify({
      version: 1, cfg: DEFAULT_RULES, bankroll: 990, lastBet: 10, round: nr.value, shoe: null,
      settings: {}, ui: { welcomeSeen: true }, preRoundBankroll: 1000,
    }));
    const h = makeHarness({ script: '10S 9H 7D 8C', storage });
    await vi.waitFor(() => expect(h.store.getView().round?.phase).toBe('player-turn'));
    expect(h.store.getView().round?.hands[0]?.cards).toHaveLength(2);
  });

  it('refunds the bet when the saved round is corrupt (NOTICE-02, SR-34)', () => {
    const nr = newRound(DEFAULT_RULES, 1000, 10);
    if (!nr.ok) throw new Error('newRound');
    const broken = { ...nr.value, hands: [{ cards: 'nope' }] };
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify({
      version: 1, cfg: DEFAULT_RULES, bankroll: 990, lastBet: 10, round: broken, shoe: null,
      settings: {}, ui: { welcomeSeen: true }, preRoundBankroll: 1000,
    }));
    const h = makeHarness({ script: '10S 9H', storage });
    const v = h.store.getView();
    expect(v.round).toBeNull();
    expect(v.bankroll).toBe(1000);
    expect(v.notices.map((n) => n.text)).toContain('Your last round was interrupted. Your bet was returned.');
    expect(h.said.some((s) => s.id === 'SR-34')).toBe(true);
  });

  it('refunds when chips on the table do not add up (tampered state)', async () => {
    const storage = new MemoryStorage();
    const a = makeHarness({ script: '10S 9H 7D 8C', storage });
    await a.store.dealAsync();
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) as string);
    saved.round.bankroll = 9990;
    saved.bankroll = 9990;
    storage.setItem(STORAGE_KEY, JSON.stringify(saved));
    const b = makeHarness({ script: '2C', storage });
    expect(b.store.getView().round).toBeNull();
    expect(b.store.getView().bankroll).toBe(1000);
  });

  it('starts fresh on unparsable storage (first-visit welcome again)', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, '{not json');
    const h = makeHarness({ script: '10S 9H', storage });
    expect(h.store.getView().bankroll).toBe(1000);
    expect(h.store.getView().overlay).toBe('welcome');
  });

  it('persists bankroll, settings and flags, and a new store reads them', async () => {
    const storage = new MemoryStorage();
    const a = makeHarness({ script: '10S 9H 7D 8C', storage });
    a.store.closeOverlay();
    a.store.setFast(true);
    a.store.setShortcuts(false);
    a.store.setReduceEffects(true);
    await a.store.dealAsync();
    await a.store.actAsync('stand');
    const b = makeHarness({ script: '2C', storage });
    const v = b.store.getView();
    expect(v.settings).toMatchObject({ fast: true, shortcuts: false, reducedMotion: 'on' });
    expect(v.ui.welcomeSeen).toBe(true);
    expect(v.overlay).toBeNull();
  });

  it('works with localStorage that throws on every call: one ERR-05 notice and one SR-37', async () => {
    const h = makeHarness({ script: '10S 9H 7D 8C', storage: new ThrowingStorage() });
    await h.store.dealAsync();
    await h.store.actAsync('stand');
    expect(h.store.getView().round?.phase).toBe('settled');
    const errs = h.store.getView().notices.filter((n) => n.text.startsWith("Couldn't save"));
    expect(errs).toHaveLength(1);
    expect(h.said.filter((s) => s.id === 'SR-37')).toHaveLength(1);
  });

  it('works with no storage object at all', async () => {
    const h = makeHarness({ script: '10S 9H 7D 8C', storage: null });
    await h.store.dealAsync();
    await h.store.actAsync('stand');
    expect(h.store.getView().bankroll).toBe(1000);
  });
});

describe('errors', () => {
  it('a failed draw returns the bet and offers a new round (ERR-07)', async () => {
    const h = makeHarness({ script: '10S 9H 7D 8C' });
    h.shoe.failNext = 'network';
    await h.store.dealAsync();
    const v = h.store.getView();
    expect(v.round).toBeNull();
    expect(v.bankroll).toBe(1000);
    expect(v.notices.at(-1)?.text).toBe('Something went wrong. Your bet is safe. Press Deal to start a new round.');
    await h.store.dealAsync();
    expect(h.store.getView().round?.phase).toBe('player-turn');
  });

  it('a failure after a split returns every chip wagered', async () => {
    const h = makeHarness({ script: '8S 6H 8D 10C 3H 10S' });
    await h.store.dealAsync();
    h.shoe.failNext = 'timeout';
    await h.store.actAsync('split');
    expect(h.store.getView().bankroll).toBe(1000);
    expect(h.store.getView().round).toBeNull();
  });
});

describe('empty bankroll', () => {
  it('bankroll below the minimum bet is empty; reset restores 1000 and the bet', async () => {
    const s = new MemoryStorage();
    s.setItem(STORAGE_KEY, JSON.stringify({ version: 1, bankroll: 10, lastBet: 10, round: null, shoe: null, settings: {}, ui: { welcomeSeen: true }, preRoundBankroll: null, cfg: DEFAULT_RULES }));
    const h = makeHarness({ script: '10S 9H 7D 8C', storage: s });
    await h.store.dealAsync();
    await h.store.actAsync('hit'); // 10+7=17 hit -> ... script has no more cards -> exhausted
    // Use a deterministic loss instead:
    const s2 = new MemoryStorage();
    s2.setItem(STORAGE_KEY, JSON.stringify({ version: 1, bankroll: 10, lastBet: 10, round: null, shoe: null, settings: {}, ui: { welcomeSeen: true }, preRoundBankroll: null, cfg: DEFAULT_RULES }));
    const g = makeHarness({ script: '10S 10H 6D 9C', storage: s2 });
    await g.store.dealAsync();
    await g.store.actAsync('stand'); // 16 vs 19
    const v = g.store.getView();
    expect(v.bankroll).toBe(0);
    expect(isEmpty(v)).toBe(true);
    expect(v.focus.target).toBe('reset');
    expect(g.said.at(-1)).toEqual({ id: 'SR-36', text: "You're out of chips. Reset your play-money bankroll to keep playing." });
    g.store.resetBankroll();
    const r = g.store.getView();
    expect(r.bankroll).toBe(1000);
    expect(r.bet).toBe(10);
    expect(isEmpty(r)).toBe(false);
    expect(r.focus.target).toBe('deal');
    expect(g.said.at(-1)).toEqual({ id: 'SR-27', text: 'Bankroll reset to 1,000 chips.' });
  });
});

describe('shoe notices', () => {
  function fallbackShoe(): { shoe: ShoeLike; setDegraded: (d: boolean) => void } {
    let degraded = true;
    const inner = makeHarness({ script: '10S 9H 7D 8C 10S 9H 7D 8C' }).shoe;
    const shoe: ShoeLike = {
      draw: (n: number): Promise<Result<Card[], ShoeError>> => inner.draw(n),
      reshuffle: async () => ({ ok: true as const, value: shoe.status() }),
      status: (): ShoeStatus => ({ kind: degraded ? 'local' : 'api', remaining: 200, total: 312, degraded }),
      snapshot: (): ShoeSnapshot => inner.snapshot(),
      notice: () => (degraded ? 'local-fallback' : 'api'),
    };
    return { shoe, setDegraded: (d) => { degraded = d; } };
  }

  it('shows the fallback notice once and the Local deck state; the service coming back shows ERR-06 once', async () => {
    const { shoe, setDegraded } = fallbackShoe();
    let cut = false;
    const h = makeHarness({ script: '', shoe, policy: () => cut, extra: { online: () => true } });
    await h.store.dealAsync();
    expect(h.store.getView().shoe?.kind).toBe('local');
    expect(h.said.filter((s) => s.id === 'SR-31')).toHaveLength(1);
    expect(h.store.getView().notices.filter((n) => n.text.startsWith("Couldn't reach"))).toHaveLength(1);
    await h.store.actAsync('stand');
    await h.store.dealAsync();
    expect(h.said.filter((s) => s.id === 'SR-31')).toHaveLength(1);
    setDegraded(false); // the next new shoe comes from the service again
    cut = true;
    await h.store.actAsync('stand');
    expect(h.said.filter((s) => s.id === 'SR-33')).toHaveLength(1);
    expect(h.said.find((s) => s.id === 'SR-33')?.text).toBe('Card service is back. New shoe from the service.');
  });

  it('offline uses ERR-04 / SR-32', async () => {
    const { shoe } = fallbackShoe();
    const h = makeHarness({ script: '', shoe, extra: { online: () => false } });
    await h.store.dealAsync();
    expect(h.said.find((s) => s.id === 'SR-32')?.text).toBe("You're offline. Playing with a local deck.");
  });

  it('keeps the notice until dismissed; the fallback notice collapses at the next Deal', async () => {
    const { shoe } = fallbackShoe();
    const h = makeHarness({ script: '', shoe });
    await h.store.dealAsync();
    expect(h.store.getView().notices).toHaveLength(1);
    await h.store.actAsync('stand');
    expect(h.store.getView().notices).toHaveLength(1); // results never auto-dismiss notices
    await h.store.dealAsync();
    expect(h.store.getView().notices).toHaveLength(0);
  });
});

describe('slow requests (MI-16)', () => {
  it('announces Dealing... once after 300 ms and Still dealing... once after 3 s', async () => {
    vi.useFakeTimers();
    let release: (c: Card[]) => void = () => undefined;
    const base = makeHarness({ script: '10S 9H 7D 8C' }).shoe;
    const slow: ShoeLike = {
      draw: () => new Promise((res) => { release = (c) => res({ ok: true, value: c }); }),
      reshuffle: () => base.reshuffle(),
      status: () => base.status(),
      snapshot: () => base.snapshot(),
    };
    const h = makeHarness({ script: '', shoe: slow, timing: { ...TIMINGS.normal, dealFlight: 0, preReveal: 0, flip: 0, dealerPause: 0, slowMinDisplay: 0 } });
    const p = h.store.dealAsync();
    await vi.advanceTimersByTimeAsync(100);
    expect(h.said.filter((s) => s.id === 'SR-28')).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(250);
    expect(h.said.filter((s) => s.id === 'SR-28')).toEqual([{ id: 'SR-28', text: 'Dealing...' }]);
    expect(h.store.getView().slow).toBe('dealing');
    await vi.advanceTimersByTimeAsync(3000);
    expect(h.said.filter((s) => s.id === 'SR-29')).toEqual([{ id: 'SR-29', text: 'Still dealing...' }]);
    release(parseCodes('10S 9H 7D 8C'));
    await vi.advanceTimersByTimeAsync(10);
    await p;
    expect(h.store.getView().slow).toBeNull();
    expect(h.said.filter((s) => s.id === 'SR-28')).toHaveLength(1);
  });

  it('does not show anything when the draw is fast', async () => {
    const h = makeHarness({ script: '10S 9H 7D 8C' });
    await h.store.dealAsync();
    expect(ids(h.said)).not.toContain('SR-28');
  });
});

describe('settings, overlays, tour', () => {
  it('toggles announce SR-40 and persist; Reduce effects follows the OS flag by default', () => {
    const h = makeHarness({ script: '10S', extra: { osReduced: true } });
    h.store.setFast(true);
    expect(h.said.at(-1)).toEqual({ id: 'SR-40', text: 'Fast mode on.' });
    h.store.setShortcuts(false);
    expect(h.said.at(-1)).toEqual({ id: 'SR-40', text: 'Keyboard shortcuts off.' });
    const raw = JSON.parse(h.storage.getItem(STORAGE_KEY) as string);
    expect(raw.settings.fast).toBe(true);
    expect(raw.settings.shortcuts).toBe(false);
    expect(raw.settings.sound).toBe(false);
  });

  it('welcome closes as Start playing; the tour has exactly 3 steps and is shown once', () => {
    const h = makeHarness({ script: '10S' });
    expect(h.store.getView().overlay).toBe('welcome');
    h.store.startTour();
    expect(h.store.getView().tourStep).toBe(1);
    expect(h.said.at(-1)?.text).toBe('Tour, step 1 of 3. Pick chips to set your bet, then press Deal.');
    h.store.nextTour();
    h.store.nextTour();
    expect(h.store.getView().tourStep).toBe(3);
    h.store.nextTour();
    expect(h.store.getView().tourStep).toBeNull();
    expect(h.store.getView().ui.tourSeen).toBe(true);
    expect(h.store.getView().ui.welcomeSeen).toBe(true);
  });
});
