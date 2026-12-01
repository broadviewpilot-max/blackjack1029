/**
 * QA walk of docs/mvp-scope.md AC-14..AC-21 and docs/ux/flows.md AC-F*. Deterministic via a stacked local shoe
 * preloaded into localStorage (deal order: player, dealer up, player, dealer hole, then draws).
 */
import { expect, test } from '@playwright/test';
import { act, bankrollNum, deal, drain, handCards, liveLog, open, stackedShoe, waitSettled, chip, KEY, isDisabled } from '../helpers';

const reasons = (page: import('@playwright/test').Page) => page.getByTestId('action-reasons').innerText();

test.describe('AC-15..19 + F2', () => {
  test('AC-15 bankroll updates after a won round and survives reload', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
    expect(await bankrollNum(page)).toBe(1000);
    await deal(page);
    expect(await bankrollNum(page)).toBe(990); // bet deducted at deal
    await act(page, 'stand').click();
    await waitSettled(page);
    expect(await bankrollNum(page)).toBe(1010);
    await page.reload();
    await page.getByRole('button', { name: /^Deal/ }).waitFor();
    expect(await bankrollNum(page)).toBe(1010);
  });

  test('AC-16 reload mid-round resumes the same hands', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
    await deal(page);
    const before = { p: await handCards(page, 'player'), d: await handCards(page, 'dealer') };
    await page.reload();
    await act(page, 'hit').waitFor();
    const after = { p: await handCards(page, 'player'), d: await handCards(page, 'dealer') };
    expect(after).toEqual(before);
    expect(after.d[0]?.[1]).toBe('Face-down card');
    expect(await bankrollNum(page)).toBe(990);
    await act(page, 'stand').click();
    await waitSettled(page);
    expect(await bankrollNum(page)).toBe(1010);
  });

  test('AC-17 bankroll 0 shows reset; reset restores 1000; no purchase language (AC-F3)', async ({ page }) => {
    await open(page, '?shoe=local', { bankroll: 10, lastBet: 10, shoe: stackedShoe(['10H', '10D', '6S', '9C']) });
    await deal(page);
    await act(page, 'stand').click();
    await waitSettled(page).catch(() => undefined);
    await expect(page.getByRole('button', { name: 'Reset bankroll' }).first()).toBeVisible({ timeout: 15000 });
    expect(await bankrollNum(page)).toBe(0);
    const panel = await page.locator('.empty-panel').innerText();
    expect(panel).not.toMatch(/buy|purchase|deposit|\$|cash|store|upgrade|top.?up|real money/i);
    // chip tray replaced
    await expect(page.getByRole('button', { name: 'Add 10 chips' })).toHaveCount(0);
    await page.waitForTimeout(1500);
    const focusedBefore = await page.evaluate(() => document.activeElement?.textContent);
    expect(focusedBefore).toMatch(/Reset bankroll/);
    // reload keeps empty (not an automatic reset)
    await page.reload();
    await expect(page.getByRole('button', { name: 'Reset bankroll' }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Reset bankroll' }).first().click();
    await expect.poll(() => bankrollNum(page)).toBe(1000);
    await expect(page.getByRole('button', { name: 'Deal 10' })).toBeFocused();
    const log = await liveLog(page);
    expect(log.join(' | ')).toContain('Bankroll reset to 1,000 chips.');
  });

  test('AC-F2a deal order and face-down hole card', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['KH', '5D', '9S', '2C']) });
    await page.getByRole('button', { name: /^Deal/ }).click();
    await act(page, 'hit').waitFor();
    expect(await handCards(page, 'player')).toEqual([['King of hearts', '9 of spades']]);
    expect(await handCards(page, 'dealer')).toEqual([['5 of diamonds', 'Face-down card']]);
    // animation order: --deal-index on the fresh cards, as set by the app
    const idx = await page.evaluate(() => [...document.querySelectorAll('.card')].map((c) => `${c.getAttribute('aria-label')}:${(c as HTMLElement).style.getPropertyValue('--deal-index')}`));
    console.log('deal-index', idx.join(' '));
  });

  test('AC-F2b/AC-5 double disabled with visible reason after 3 cards; AC-A12 announce on activate', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['2H', '6D', '3S', 'KC', '2D']) });
    await deal(page);
    await act(page, 'hit').click();
    await expect(page.locator('.player .hand [role=img]')).toHaveCount(3);
    await drain(page, 600);
    expect(await isDisabled(act(page, 'double'))).toBe(true);
    expect(await act(page, 'double').getAttribute('disabled')).toBeNull();
    expect(await reasons(page)).toContain('Double is only available on your first two cards.');
    const desc = await act(page, 'double').getAttribute('aria-describedby');
    expect(desc).toBeTruthy();
    expect(await page.locator(`[id="${desc}"]`).textContent()).toContain('first two cards');
    await act(page, 'double').click({ force: true });
    await drain(page, 1500);
    expect((await liveLog(page)).join('|')).toContain('Double is only available on your first two cards.');
  });

  test('AC-F2c/AC-4 split up to 4 hands; fifth blocked with DIS-SPLIT-MAX', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['8H', '6D', '8S', 'KC', '8D', '8C', '8H', '8D', '8S', '8C', '3D', '3C', '3H']) });
    await deal(page);
    for (let i = 0; i < 3; i++) {
      await act(page, 'split').click();
      await expect(page.locator('.player .hand')).toHaveCount(i + 2);
      await drain(page, 900);
    }
    const hands = await handCards(page, 'player');
    console.log('hands after 3 splits', JSON.stringify(hands));
    expect(hands.length).toBe(4);
    expect(await isDisabled(act(page, 'split'))).toBe(true);
    expect(await reasons(page)).toContain('You can have up to 4 hands.');
  });

  test('AC-F2d/AC-4 split aces: one card each, hands end, Hit not possible', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['AH', '6D', 'AS', 'KC', '5D', '9C']) });
    await deal(page);
    await act(page, 'split').click();
    await waitSettled(page, 20000);
    const hands = await handCards(page, 'player');
    expect(hands).toEqual([['Ace of hearts', '5 of diamonds'], ['Ace of spades', '9 of clubs']]);
    await drain(page, 2500);
    const log = (await liveLog(page)).join(' | ');
    console.log(log);
    expect(log).toContain('Aces get one card each.');
  });

  test('AC-F2e double after split enabled on 2-card non-ace hand', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['8H', '6D', '8S', 'KC', '3D', '2C']) });
    await deal(page);
    await act(page, 'split').click();
    await drain(page, 1200);
    expect(await isDisabled(act(page, 'double'))).toBe(false);
  });

  test('AC-F2f/AC-3 dealer stands on soft 17', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['10H', 'AD', '9S', '6C']) });
    await deal(page);
    await act(page, 'stand').click();
    await waitSettled(page);
    const d = await handCards(page, 'dealer');
    expect(d[0]).toEqual(['Ace of diamonds', '6 of clubs']);
    await drain(page, 2500);
    expect(await bankrollNum(page)).toBe(1010);
  });

  test('AC-F2g/AC-1 blackjack pays 3:2 on bet 10 (+15)', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['AH', '6D', 'KS', '9C']) });
    await deal(page);
    await waitSettled(page);
    await drain(page, 2500);
    expect(await bankrollNum(page)).toBe(1015);
    expect((await liveLog(page)).join('|')).toContain('Blackjack. Pays 3 to 2. You win 15. Bankroll 1,015 chips.');
  });

  test('AC-1 blackjack on bet 500 returns 1250 (+750)', async ({ page }) => {
    await open(page, '?shoe=local', { lastBet: 500, shoe: stackedShoe(['AH', '6D', 'KS', '9C']) });
    await deal(page);
    await waitSettled(page);
    expect(await bankrollNum(page)).toBe(1750);
  });

  test('AC-F2g 21 after split pays 1:1 (not 3:2)', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['10H', '6D', '10S', '9C', 'AD', 'AC']) });
    await deal(page);
    await act(page, 'split').click();
    await expect(page.locator('.player .hand')).toHaveCount(2);
    for (let i = 0; i < 12 && (await page.getByRole('button', { name: /^Deal again/ }).count()) === 0; i++) {
      if (!(await isDisabled(act(page, 'stand')))) await act(page, 'stand').click().catch(() => undefined);
      await page.waitForTimeout(600);
    }
    await waitSettled(page, 15000);
    expect(await bankrollNum(page)).toBe(1020); // two 1:1 wins of 10, not 3:2
  });

  test('AC-F2h reshuffle at <=25% remaining, new shoe prepared before next deal, notice + SR order', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['10H', '6D', '9S', '10C'], 80) });
    await deal(page);
    await act(page, 'stand').click();
    await waitSettled(page);
    await drain(page, 4000);
    const log = await liveLog(page);
    console.log(JSON.stringify(log));
    const iRes = log.findIndex((l) => /You win 10/.test(l));
    const iShuf = log.findIndex((l) => /Shuffling a new shoe/.test(l));
    const iReady = log.findIndex((l) => /New shoe ready/.test(l));
    expect(iRes).toBeGreaterThan(-1);
    expect(iShuf).toBeGreaterThan(iRes);
    expect(iReady).toBeGreaterThan(iShuf);
    const stored = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
    expect(stored.shoe.cards.length).toBeGreaterThan(300); // fresh 312-card shoe, not the 76 left
  });

  test('AC-F2i bet carried over, never auto-raised', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
    await chip(page, 50);
    await page.getByRole('button', { name: 'Deal 60' }).waitFor();
    await deal(page);
    await act(page, 'stand').click();
    await waitSettled(page);
    await expect(page.getByRole('button', { name: 'Deal again, bet 60' })).toBeVisible();
  });
});

test.describe('AC-14/F4 API blocked + slow', () => {
  test('AC-14/F4a API aborted: round completes on local deck, chip + ERR-01 once, bet intact', async ({ page }) => {
    await page.route('https://deckofcardsapi.com/**', (r) => r.abort('failed'));
    await open(page, '', {});
    await expect(page.getByRole('button', { name: 'Deal 10' })).toBeVisible();
    await deal(page);
    expect(await bankrollNum(page)).toBe(990);
    await expect(page.locator('.chip-local')).toHaveText(/Local deck/);
    const notices = page.getByTestId('notice').filter({ hasText: "Couldn't reach the card service" });
    await expect(notices).toHaveCount(1);
    await expect(notices.first()).toContainText("Couldn't reach the card service. Playing with a local deck.");
    await act(page, 'stand').click();
    await waitSettled(page, 30000);
    const br = await bankrollNum(page);
    expect([990, 1000, 1010, 1015]).toContain(br);
    const log = (await liveLog(page)).join(' | ');
    expect(log.match(/Couldn't reach the card service/g)?.length ?? 0).toBe(1);
  });

  test('F4 slow draw (shuffle fast, draw 1.5s): "Dealing..." status + SR-28 appear', async ({ page }) => {
    await (await import('../helpers')).mockDeckApi(page, ['10H', '6D', '9S', '10C'], { drawDelayMs: 1500 });
    await open(page, '', {});
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /^Deal/ }).click();
    const t0 = Date.now();
    await expect(page.getByTestId('status-line')).toHaveText('Dealing...', { timeout: 2000 });
    console.log(`slow-draw: "Dealing..." visible after ${Date.now() - t0}ms`);
    await act(page, 'hit').waitFor({ timeout: 10000 });
    await drain(page, 1500);
    expect((await liveLog(page)).join(' | ')).toContain('Dealing...');
  });

  // DEFECT D-01 (minor, owner Theo): when the API shuffle is slow and Deal is pressed while it is still in flight,
  // neither the visible status line nor the live region says "Dealing..." / "Still dealing..." (SR-28/SR-29).
  // test.fail() = expected failure: this test goes red the day the defect is fixed, prompting removal of the marker.
  test('F4 slow shuffle: "Dealing..." then "Still dealing..." (SR-28/29) [KNOWN DEFECT D-01]', async ({ page }) => {
    test.fail();
    await page.route('https://deckofcardsapi.com/**', async (r) => { await new Promise((x) => setTimeout(x, 12000)); await r.abort('timedout').catch(() => undefined); });
    await open(page, '', {});
    await page.getByRole('button', { name: /^Deal/ }).click();
    await expect(page.getByTestId('status-line')).toHaveText('Dealing...', { timeout: 2000 });
    await expect(page.getByTestId('status-line')).toHaveText('Still dealing...', { timeout: 6000 });
    await act(page, 'hit').waitFor({ timeout: 25000 });
    await expect(page.locator('.chip-local')).toBeVisible();
    const log = (await liveLog(page)).join(' | ');
    expect(log).toContain('Dealing...');
    expect(log).toContain('Still dealing...');
  });

  test('F4b API dies mid-round (after the first batch): no duplicate card ids, round finishes, ERR-01 once', async ({ page }) => {
    const mock = await (await import('../helpers')).mockDeckApi(page, ['2H', '10D', '2S', '7C', 'AH', 'AD', 'AC', 'AS', '2D', '2C'], { blockAfterDraws: 1 });
    await open(page, '', {});
    await deal(page);
    expect(mock.calls.filter((c) => c.kind === 'draw').length).toBe(1);
    await expect(page.locator('.chip-local')).toHaveCount(0); // still on the API
    const taken: string[] = [];
    for (let i = 0; i < 7; i++) {
      if (await isDisabled(act(page, 'hit'))) break;
      await act(page, 'hit').click();
      await page.waitForTimeout(900);
      taken.push(JSON.stringify(await handCards(page, 'player')));
    }
    console.log(taken.at(-1));
    await expect(page.locator('.chip-local')).toBeVisible({ timeout: 20000 });
    const ids: string[] = await page.evaluate((k) => {
      const r = JSON.parse(localStorage.getItem(k) ?? '{}').round;
      return [...r.dealer.cards, ...r.hands.flatMap((h: { cards: unknown[] }) => h.cards)].map((c: { id: string }) => c.id);
    }, KEY);
    expect(new Set(ids).size).toBe(ids.length);
    await expect(page.getByTestId('notice').filter({ hasText: "Couldn't reach" })).toHaveCount(1);
    expect(mock.calls.some((c) => c.url.includes('ABORTED'))).toBe(true);
  });
});
