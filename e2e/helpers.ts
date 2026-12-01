import type { Locator, Page, Request } from '@playwright/test';
import { DEFAULT_RULES } from '../src/config/rules';

export const KEY = 'blackjack1029:v1';

/** Card code like "AS", "10H", "KD" (rank + suit letter). */
export type Code = string;

export function card(code: Code, uid: number) {
  const m = /^(10|[A2-9JQK])([SHDC])$/.exec(code);
  if (!m) throw new Error(`bad card code ${code}`);
  return { id: `${code}#${uid}`, code, rank: m[1], suit: m[2] };
}

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['S', 'H', 'D', 'C'];

/**
 * A local-shoe snapshot whose first cards are `top` (deal order: player, dealer up, player, dealer hole,
 * then hits...). The rest is filler (low cards cycle) so the 312-card total check passes.
 * `length` caps how many cards remain (use a small number to force the reshuffle path).
 */
export function stackedShoe(top: Code[], length = 312) {
  const filler: Code[] = [];
  let i = 0;
  while (top.length + filler.length < length) {
    // 2,3,4,5,6 filler keeps accidental blackjack/bust paths unlikely after the scripted cards.
    const r = ['2', '3', '4', '5', '6'][i % 5] as string;
    const s = SUITS[Math.floor(i / 5) % 4] as string;
    filler.push(`${r}${s}`);
    i++;
  }
  const codes = [...top, ...filler].slice(0, length);
  return { kind: 'local', cards: codes.map((c, n) => card(c, 5000 + n)), total: 312, nextUid: 9000 };
}

export interface Seed {
  bankroll?: number;
  lastBet?: number;
  shoe?: ReturnType<typeof stackedShoe> | null;
  ui?: Partial<{ welcomeSeen: boolean; tourSeen: boolean; tipDouble: boolean; tipSplit: boolean }>;
  settings?: Partial<{ reducedMotion: 'system' | 'on' | 'off'; fast: boolean; shortcuts: boolean }>;
  round?: unknown;
  preRoundBankroll?: number | null;
}

export function persisted(seed: Seed = {}) {
  return {
    version: 1,
    cfg: DEFAULT_RULES,
    bankroll: seed.bankroll ?? 1000,
    lastBet: seed.lastBet ?? 10,
    round: seed.round ?? null,
    preRoundBankroll: seed.preRoundBankroll ?? null,
    shoe: seed.shoe === undefined ? null : seed.shoe,
    settings: { reducedMotion: 'system', sound: false, fast: false, shortcuts: true, ...seed.settings },
    ui: { welcomeSeen: true, tourSeen: true, tipDouble: true, tipSplit: true, ...seed.ui },
  };
}

/** Pre-load localStorage once per context (only if the key is absent, so reloads keep real state). */
export async function seedStorage(page: Page, seed: Seed) {
  const json = JSON.stringify(persisted(seed));
  await page.addInitScript(
    ([k, v]) => {
      try {
        if (localStorage.getItem(k as string) === null && !sessionStorage.getItem('qa-seeded')) {
          localStorage.setItem(k as string, v as string);
          sessionStorage.setItem('qa-seeded', '1');
        }
      } catch { /* storage blocked */ }
    },
    [KEY, json],
  );
}

/** Record every live-region text change, in order, plus every card flight. Read with liveLog(). */
export async function recordLive(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __live: string[] }).__live = [];
    const hook = () => {
      const el = document.querySelector('[data-testid="live-region"]');
      if (!el) return false;
      const push = () => {
        const txt = (el.textContent ?? '').trim();
        const log = (window as unknown as { __live: string[] }).__live;
        if (txt && log[log.length - 1] !== txt) log.push(txt);
      };
      new MutationObserver(push).observe(el, { childList: true, characterData: true, subtree: true });
      push();
      return true;
    };
    const iv = setInterval(() => { if (hook()) clearInterval(iv); }, 5);
  });
}
export const liveLog = (page: Page) => page.evaluate(() => (window as unknown as { __live: string[] }).__live.slice());

/** Collect all requests made by the page. */
export function trackRequests(page: Page) {
  const urls: string[] = [];
  page.on('request', (r: Request) => urls.push(r.url()));
  return urls;
}

export const btn = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
export const bankroll = (page: Page) => page.getByTestId('bankroll-final');
export const bankrollNum = async (page: Page) => {
  const t = (await bankroll(page).textContent()) ?? '';
  return Number(t.replace(/[^0-9]/g, ''));
};

/** Wait until the app has settled enough for input: Deal button is aria-enabled. */
export async function ready(page: Page) {
  await page.getByRole('button', { name: /^Deal/ }).first().waitFor();
}

export async function open(page: Page, query = '?shoe=local', seed: Seed = {}) {
  await seedStorage(page, seed);
  await recordLive(page);
  await page.goto('/' + query);
  await ready(page);
}

export const isDisabled = async (l: Locator) => (await l.getAttribute('aria-disabled')) === 'true';

/** Click Deal and wait for the player turn or the settled state. */
export async function deal(page: Page) {
  await page.getByRole('button', { name: /^Deal/ }).click();
  await page.waitForFunction(() => {
    const hit = document.querySelector('[data-action="hit"]');
    const again = [...document.querySelectorAll('button')].some((b) => /Deal again/.test(b.getAttribute('aria-label') ?? ''));
    return (hit && hit.getAttribute('aria-disabled') !== 'true') || again;
  }, null, { timeout: 15000 });
}
export async function waitSettled(page: Page, timeout = 20000) {
  await page.getByRole('button', { name: /^Deal again/ }).waitFor({ timeout });
}

// ---------------------------------------------------------------- mocked Deck API
const TO_API = (c: string) => (c.startsWith('10') ? '0' + c.slice(2) : c);
const SUIT_WORD: Record<string, string> = { S: 'SPADES', H: 'HEARTS', D: 'DIAMONDS', C: 'CLUBS' };
const VALUE_WORD: Record<string, string> = { A: 'ACE', K: 'KING', Q: 'QUEEN', J: 'JACK', '10': '10' };
const apiCardJson = (c: string) => {
  const rank = c.slice(0, -1);
  const suit = c.slice(-1);
  const code = TO_API(c);
  return { code, image: `https://deckofcardsapi.com/static/img/${code}.png`, images: { svg: '', png: '' }, value: VALUE_WORD[rank] ?? rank, suit: SUIT_WORD[suit] };
};

export interface MockDeck {
  calls: { kind: 'new' | 'draw'; url: string }[];
  /** After this returns true the mock aborts every request (simulates the API dying mid-round). */
  blockAfterDraws: number | null;
}

/**
 * Stateful fake of deckofcardsapi.com (synthetic: derived from docs/deck-of-cards-api.md, NOT the live API).
 * `script` is the first cards served in order; after that it serves 2-6 filler.
 */
export async function mockDeckApi(page: Page, script: Code[], opts: { delayMs?: number; drawDelayMs?: number; blockAfterDraws?: number } = {}) {
  const state: MockDeck = { calls: [], blockAfterDraws: opts.blockAfterDraws ?? null };
  let pos = 0;
  let draws = 0;
  const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
  await page.route('https://deckofcardsapi.com/**', async (route) => {
    const url = route.request().url();
    if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs));
    if (/\/new\/shuffle/.test(url)) {
      state.calls.push({ kind: 'new', url });
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ success: true, deck_id: 'qa-deck', shuffled: true, remaining: 312 }) });
    }
    const m = /\/deck\/([^/]+)\/draw\/\?count=(\d+)/.exec(url);
    if (m) {
      if (opts.drawDelayMs) await new Promise((r) => setTimeout(r, opts.drawDelayMs));
      if (state.blockAfterDraws !== null && draws >= state.blockAfterDraws) {
        state.calls.push({ kind: 'draw', url: url + ' [ABORTED]' });
        return route.abort('failed');
      }
      draws++;
      state.calls.push({ kind: 'draw', url });
      const n = Number(m[2]);
      const codes: string[] = [];
      for (let i = 0; i < n; i++) codes.push(script[pos] ?? `${['2', '3', '4', '5', '6'][(pos - script.length) % 5]}${['S', 'H', 'D', 'C'][Math.floor((pos - script.length) / 5) % 4]}`), pos++;
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ success: true, deck_id: m[1], cards: codes.map(apiCardJson), remaining: 312 - pos }) });
    }
    return route.fulfill({ status: 404, headers: cors, body: '{}' });
  });
  return state;
}

// ---------------------------------------------------------------- DOM readers
export async function handCards(page: Page, which: 'dealer' | 'player'): Promise<string[][]> {
  return page.evaluate((w) => {
    const sel = w === 'dealer' ? '.dealer .hand' : '.player .hand';
    return [...document.querySelectorAll(sel)].map((h) => [...h.querySelectorAll('[role=img]')].map((c) => c.getAttribute('aria-label') ?? ''));
  }, which);
}
export const act = (page: Page, a: 'hit' | 'stand' | 'double' | 'split') => page.locator(`[data-action="${a}"]`);
export async function chip(page: Page, v: number) {
  await page.getByRole('button', { name: `Add ${v} chips` }).click();
}
export async function drain(page: Page, ms = 2500) {
  await page.waitForTimeout(ms);
}
