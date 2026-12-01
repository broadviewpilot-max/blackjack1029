/** Robustness: corrupt/throwing storage, reload mid-round, key mashing, double-clicks, empty bankroll, reshuffle boundary. */
import { expect, test, type Page } from '@playwright/test';
import { act, bankrollNum, deal, drain, isDisabled, KEY, liveLog, open, persisted, ready, recordLive, seedStorage, stackedShoe, waitSettled } from '../helpers';

function watchErrors(page: Page) {
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(`console.error: ${m.text()}`); });
  return errs;
}
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), KEY);

test.describe('corrupt localStorage', () => {
  const CASES: Record<string, string> = {
    'not JSON': '{{{ not json',
    'empty string': '',
    'JSON null': 'null',
    'array': '[]',
    'wrong version': JSON.stringify({ ...persisted(), version: 2 }),
    'bankroll string': JSON.stringify({ ...persisted(), bankroll: '1000' }),
    'bankroll negative': JSON.stringify({ ...persisted(), bankroll: -50 }),
    'bankroll float': JSON.stringify({ ...persisted(), bankroll: 12.5 }),
    'bankroll huge': JSON.stringify({ ...persisted(), bankroll: 1e15 }),
    'round garbage': JSON.stringify({ ...persisted(), round: { phase: 'player-turn', hands: 'x' } }),
    'round forged cards (valid shape, wrong totals)': JSON.stringify({ ...persisted({ bankroll: 990 }), preRoundBankroll: 5000, round: { cfg: persisted().cfg, phase: 'player-turn', pending: 0, dealer: { cards: [{ id: 'a', code: 'KS', rank: 'K', suit: 'S' }, { id: 'b', code: 'KH', rank: 'K', suit: 'H' }], holeRevealed: false }, hands: [{ cards: [{ id: 'c', code: 'AS', rank: 'A', suit: 'S' }, { id: 'd', code: 'KS', rank: 'K', suit: 'S' }], bet: 10, status: 'active', fromSplit: false, splitAces: false }], activeHand: 0, initialBet: 10, bankroll: 990, results: null } }),
    'shoe garbage': JSON.stringify({ ...persisted(), shoe: { kind: 'local', cards: [{ x: 1 }], total: 312, nextUid: 1 } }),
    'shoe wrong total': JSON.stringify({ ...persisted(), shoe: { kind: 'local', cards: [], total: 52, nextUid: 1 } }),
    'lastBet larger than bankroll': JSON.stringify({ ...persisted({ bankroll: 30, lastBet: 500 }) }),
    'lastBet not multiple of 10': JSON.stringify({ ...persisted({ lastBet: 15 }) }),
    'settings garbage': JSON.stringify({ ...persisted(), settings: 'x', ui: 5 }),
  };
  for (const [name, raw] of Object.entries(CASES)) {
    test(`corrupt: ${name} -> app loads, no crash, a round can be played`, async ({ page }) => {
      const errs = watchErrors(page);
      await page.addInitScript(([k, v]) => localStorage.setItem(k as string, v as string), [KEY, raw]);
      await page.goto('/?shoe=local');
      await page.getByRole('button', { name: /^Deal|Reset bankroll|Start playing/ }).first().waitFor({ timeout: 8000 });
      const welcomed = (await page.getByRole('dialog', { name: 'Welcome to the table' }).count()) > 0; // corrupt data = fresh visit
      if (welcomed) await page.keyboard.press('Escape');
      const label = (await page.getByRole('button', { name: /^Deal/ }).first().getAttribute('aria-label').catch(() => null)) ?? '(no deal button)';
      const bk = await bankrollNum(page);
      console.log(`corrupt[${name}] bankroll=${bk} deal="${label}" welcome=${welcomed} notices=${JSON.stringify(await page.getByTestId('notice').allInnerTexts())}`);
      if (bk >= 10) {
        await deal(page);
        // random shoe: a natural may end the round at the deal, so only stand if the action bar is live
        if ((await page.locator('[data-action="stand"]').count()) > 0) await act(page, 'stand').click();
        await page.getByRole('button', { name: /^Deal again|Reset bankroll/ }).first().waitFor({ timeout: 25000 });
      }
      expect(errs, 'page errors').toEqual([]);
    });
  }
});

test('storage throws on every access (private mode/quota): game still plays, ERR-05 notice shown once', async ({ page }) => {
  const errs = watchErrors(page);
  await recordLive(page);
  await page.addInitScript(() => {
    const boom = () => { throw new DOMException('denied', 'SecurityError'); };
    Storage.prototype.getItem = boom;
    Storage.prototype.setItem = boom;
    Storage.prototype.removeItem = boom;
  });
  await page.goto('/?shoe=local');
  await page.getByRole('button', { name: /^Deal/ }).waitFor();
  await page.getByRole('button', { name: 'Start playing' }).click().catch(() => undefined);
  await deal(page);
  await act(page, 'stand').click();
  await waitSettled(page, 25000);
  const notices = await page.getByTestId('notice').allInnerTexts();
  const log = (await liveLog(page)).filter((l) => /save your progress/.test(l));
  console.log('throwing storage: notices', JSON.stringify(notices), 'SR-37 count', log.length, 'errors', JSON.stringify(errs));
  expect(notices.filter((n) => /save your progress/.test(n)).length).toBe(1);
  expect(log.length).toBe(1);
  expect(errs).toEqual([]);
});

test('window.localStorage getter throws (cookies blocked): game still plays', async ({ page }) => {
  const errs = watchErrors(page);
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }); });
  await page.goto('/?shoe=local');
  await page.getByRole('button', { name: /^Deal/ }).waitFor();
  await page.getByRole('button', { name: 'Start playing' }).click().catch(() => undefined);
  await deal(page);
  await act(page, 'stand').click();
  await waitSettled(page, 25000);
  expect(errs).toEqual([]);
});

test.describe('reload at awkward moments keeps money consistent', () => {
  for (const delay of [0, 60, 200, 450, 800, 1300, 2000]) {
    test(`reload ${delay}ms after Deal+Stand: no lost/duplicated chips, no stuck UI`, async ({ page }) => {
      const errs = watchErrors(page);
      await open(page, '?shoe=local', { shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
      await page.getByRole('button', { name: /^Deal/ }).click();
      await page.waitForTimeout(delay);
      await page.reload();
      await page.waitForSelector('[data-action="hit"], [data-focus-target="deal"]', { timeout: 10000 });
      // finish whatever state we are in
      for (let i = 0; i < 12; i++) {
        if (await page.getByRole('button', { name: /^Deal/ }).count()) { if (!(await page.locator('[data-action]').count())) break; }
        if (await page.locator('[data-action="stand"]').count()) {
          if (!(await isDisabled(act(page, 'stand')))) await act(page, 'stand').click().catch(() => undefined);
        }
        await page.waitForTimeout(500);
      }
      await page.getByRole('button', { name: /^Deal/ }).waitFor({ timeout: 20000 });
      await drain(page, 600);
      const bk = await bankrollNum(page);
      console.log(`reload@${delay}ms -> bankroll ${bk}`);
      // Either the round was resumed and won (1010) or the bet was refunded (1000). Anything else is lost/duplicated money.
      expect([1000, 1010]).toContain(bk);
      expect(errs).toEqual([]);
    });
  }
});

test('rapid key mashing (200 keys, no waits) leaves a consistent, unstuck game', async ({ page }) => {
  const errs = watchErrors(page);
  await open(page, '?shoe=local', {});
  const keys = ['Enter', 'h', 's', 'd', 'p', '1', '2', '3', 'c', 'r', 'Backspace', 'H', 'S', 'D', 'P'];
  for (let i = 0; i < 200; i++) await page.keyboard.press(keys[(i * 7 + 3) % keys.length] as string, { delay: 0 });
  await page.waitForTimeout(6000);
  const st = await stored(page);
  const view = await page.evaluate(() => ({ busy: !!document.querySelector('.action-bar__reasons') && /Dealing/.test(document.querySelector('.action-bar')?.textContent ?? ''), buttons: [...document.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.textContent).slice(0, 14) }));
  console.log('after mashing: bankroll', st.bankroll, 'round', st.round?.phase ?? 'none', 'hands', st.round?.hands?.length, 'view', JSON.stringify(view));
  expect(Number.isInteger(st.bankroll)).toBe(true);
  expect(st.bankroll).toBeGreaterThanOrEqual(0);
  if (st.round && st.round.phase !== 'settled') {
    const wagered = st.round.hands.reduce((a: number, h: { bet: number }) => a + h.bet, 0);
    expect(st.preRoundBankroll).toBe(st.round.bankroll + wagered); // money conserved mid-round
  }
  const ids: string[] = st.round ? [...st.round.dealer.cards, ...st.round.hands.flatMap((h: { cards: unknown[] }) => h.cards)].map((c: { id: string }) => c.id) : [];
  expect(new Set(ids).size).toBe(ids.length);
  expect(errs).toEqual([]);
  // not stuck: can still finish the round and start another
  for (let i = 0; i < 15; i++) {
    if (await page.getByRole('button', { name: /^Deal/ }).count()) break;
    await page.keyboard.press('s');
    await page.waitForTimeout(700);
  }
  await page.getByRole('button', { name: /^Deal/ }).waitFor({ timeout: 20000 });
});

test('double-click / rapid repeat: Deal charges once; Stand once; Double charges once', async ({ page }) => {
  const errs = watchErrors(page);
  await open(page, '?shoe=local', { shoe: stackedShoe(['5H', '6D', '6S', '10C', '9D', '2S', '3S']) });
  await page.getByRole('button', { name: /^Deal/ }).dblclick();
  await act(page, 'hit').waitFor();
  expect(await bankrollNum(page)).toBe(990); // not 980
  await drain(page, 800);
  await act(page, 'double').dblclick();
  await drain(page, 1500);
  const st = await stored(page);
  console.log('after double dblclick: bankroll', st.bankroll, 'bets', JSON.stringify(st.round?.hands?.map((h: { bet: number }) => h.bet)), 'cards', JSON.stringify(st.round?.hands?.map((h: { cards: unknown[] }) => h.cards.length)));
  expect(st.round.hands[0].bet).toBe(20);
  expect(st.round.hands[0].cards.length).toBe(3);
  await waitSettled(page, 25000);
  expect(await bankrollNum(page)).toBeLessThanOrEqual(1040);
  expect(errs).toEqual([]);
});

test('double-click Hit: second click is queued once and only if still legal (MI-03)', async ({ page }) => {
  await open(page, '?shoe=local', { shoe: stackedShoe(['2H', '6D', '2S', '10C', '2D', '2C', '2H', '2S']) });
  await deal(page);
  await act(page, 'hit').dblclick();
  await drain(page, 2000);
  const st = await stored(page);
  console.log('hit dblclick -> player cards', st.round.hands[0].cards.length);
  expect([3, 4]).toContain(st.round.hands[0].cards.length);
});

test('empty-ish bankroll: 5 chips shows EMPTY-03 with the amount and reset works', async ({ page }) => {
  await seedStorage(page, { bankroll: 5, shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
  await page.goto('/?shoe=local');
  const panel = page.locator('.empty-panel');
  await panel.waitFor();
  console.log('EMPTY-03:', await panel.innerText());
  await expect(panel).toContainText('You have 5 chips left, which is less than the smallest bet of 10.');
  await page.getByRole('button', { name: 'Reset bankroll' }).first().click();
  expect(await bankrollNum(page)).toBe(1000);
});

test.describe('reshuffle boundary (<= 25% = 78 of 312 cards)', () => {
  for (const [len, expectShuffle] of [[83, true], [84, false]] as const) {
    test(`${len} cards at start, round uses 5 -> ${len - 5} left -> reshuffle=${expectShuffle}`, async ({ page }) => {
      await open(page, '?shoe=local', { shoe: stackedShoe(['10H', '6D', '9S', '10C'], len) });
      await deal(page);
      await act(page, 'stand').click();
      await waitSettled(page);
      await drain(page, 3500);
      const log = (await liveLog(page)).join(' | ');
      const st = await stored(page);
      console.log(`len=${len}: stored shoe cards=${st.shoe.cards.length} shuffleMsg=${/Shuffling a new shoe/.test(log)}`);
      expect(/Shuffling a new shoe/.test(log)).toBe(expectShuffle);
      expect(st.shoe.cards.length).toBe(expectShuffle ? 312 : len - 5);
    });
  }
  test('no mid-round reshuffle: a low shoe (30 cards) is replaced BEFORE the deal, never between Dealt and the result', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['2H', '6D', '2S', '10C', 'AD', 'AC', 'AH', 'AS'], 30) });
    await deal(page); // the stacked cards are discarded by the pre-deal reshuffle, so play is random: just finish the round
    for (let i = 0; i < 8 && (await page.getByRole('button', { name: /^Deal again|Reset bankroll/ }).count()) === 0; i++) {
      if ((await page.locator('[data-action="stand"]').count()) > 0 && !(await isDisabled(act(page, 'stand')))) await act(page, 'stand').click().catch(() => undefined);
      await page.waitForTimeout(700);
    }
    await page.getByRole('button', { name: /^Deal again|Reset bankroll/ }).first().waitFor({ timeout: 20000 });
    await drain(page, 3500);
    const log = await liveLog(page);
    console.log('low-shoe log', JSON.stringify(log));
    const iDealt = log.findIndex((l) => /^Dealt\./.test(l));
    const iResult = log.findIndex((l) => /Bankroll [\d,]+ chips\./.test(l));
    const shuffles = log.map((l, i) => (/Shuffling a new shoe/.test(l) ? i : -1)).filter((i) => i >= 0);
    expect(iDealt).toBeGreaterThan(-1);
    for (const i of shuffles) expect(i < iDealt || i > iResult, `shuffle message at ${i} must not fall between Dealt (${iDealt}) and result (${iResult})`).toBe(true);
    await ready(page);
  });
});
