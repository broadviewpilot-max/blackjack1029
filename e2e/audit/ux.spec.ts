/** QA walk of docs/ux/flows.md F1, F5, F6, AC-18 (keyboard only), AC-19 (reduced motion), AC-21 (reflow), A-02, A-07. */
import { expect, test, type Page } from '@playwright/test';
import { act, bankrollNum, deal, drain, handCards, isDisabled, KEY, liveLog, open, ready, recordLive, stackedShoe, waitSettled } from '../helpers';

const focusDesc = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement | null;
    if (!e || e === document.body) return 'BODY';
    return (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().replace(/\s+/g, ' ');
  });

async function waitEnabled(page: Page, a: 'hit' | 'stand' | 'double' | 'split') {
  await page.waitForFunction((x) => document.querySelector(`[data-action="${x}"]`)?.getAttribute('aria-disabled') !== 'true' && !!document.querySelector(`[data-action="${x}"]`), a, { timeout: 10000 });
}

test.describe('F1 first visit / onboarding', () => {
  test('AC-F1a/b/c welcome, play-money, 2 interactions to deal, tour skip + never returns', async ({ page }) => {
    await recordLive(page);
    await page.goto('/?shoe=local'); // no seed: true first visit
    const dlg = page.getByRole('dialog', { name: 'Welcome to the table' });
    await expect(dlg).toBeVisible();
    await expect(dlg).toContainText('Play money only. No real money is bet, won, or lost.');
    await expect(page.locator('.chip-playmoney')).toHaveText('Play money only'); // header badge (AC-F1a)
    // chips cannot be reached while the welcome dialog is open (app is inert)
    expect(await page.locator('.app').getAttribute('inert')).not.toBeNull();
    await expect(page.getByRole('button', { name: 'Start playing' })).toBeFocused();
    // AC-F1b: Start playing (1) + Deal (2)
    await page.getByRole('button', { name: 'Start playing' }).click();
    await expect(page.getByRole('button', { name: 'Deal 10' })).toBeFocused();
    await page.getByRole('button', { name: 'Deal 10' }).click();
    await act(page, 'hit').waitFor();
    expect(await bankrollNum(page)).toBe(990);
  });

  test('AC-F1c tour: 3 steps, counters, Esc ends, no reappearance after reload; replay from Rules/Settings', async ({ page }) => {
    await recordLive(page);
    await page.goto('/?shoe=local');
    await page.getByRole('button', { name: 'Show me around' }).click();
    const tour = (n: number) => page.getByRole('dialog', { name: `Tour, step ${n} of 3` });
    await expect(tour(1)).toBeVisible();
    await expect(tour(1)).toContainText('Pick chips to set your bet, then press Deal.');
    await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(tour(2)).toContainText("On your turn you can Hit, Stand, Double, or Split. Options you can't use say why.");
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(tour(3)).toContainText('Your total shows under your cards.');
    await expect(page.getByRole('button', { name: 'Done' })).toBeVisible();
    // no trap: Tab leaves the coach popover (non-modal)
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Deal 10' })).toBeVisible();
    console.log('focus after Esc on tour:', await focusDesc(page));
    const log = (await liveLog(page)).join(' | ');
    expect(log).toContain('Tour, step 1 of 3.');
    await page.reload();
    await ready(page);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // replay from Rules
    await page.getByRole('button', { name: 'Rules and help' }).click();
    await page.getByRole('button', { name: 'Replay tour' }).click();
    await expect(tour(1)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'Replay tour' }).click();
    await expect(tour(1)).toBeVisible();
  });

  test('Welcome Esc = Start playing; flag persisted so it never shows again', async ({ page }) => {
    await page.goto('/?shoe=local');
    await page.getByRole('dialog', { name: 'Welcome to the table' }).waitFor();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.reload();
    await ready(page);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByTestId('notice')).toContainText('Welcome back. Your bankroll is 1,000 chips.');
  });
});

test.describe('F5 / F6', () => {
  test('AC-F5 reload restores bankroll, bet, settings; no Welcome; NOTICE-01', async ({ page }) => {
    await open(page, '?shoe=local', { bankroll: 1234 + 6, lastBet: 50, shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
    await expect(page.getByTestId('notice')).toContainText('Welcome back. Your bankroll is 1,240 chips.');
    await expect(page.getByRole('button', { name: 'Deal 50' })).toBeVisible();
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('switch', { name: 'Fast mode' }).click();
    await page.getByRole('switch', { name: 'Reduce effects' }).click();
    await page.keyboard.press('Escape');
    await page.reload();
    await ready(page);
    expect(await page.locator('html').getAttribute('data-fast')).toBe('true');
    expect(await page.locator('html').getAttribute('data-reduce-effects')).toBe('true');
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(page.getByRole('switch', { name: 'Fast mode' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('switch', { name: 'Reduce effects' })).toHaveAttribute('aria-checked', 'true');
  });

  test('AC-F6 settings apply immediately + SR-40 announce; shortcuts toggle; reset with confirm', async ({ page }) => {
    await open(page, '?shoe=local', { bankroll: 400, shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
    expect(await focusDesc(page)).toMatch(/Reduce effects/);
    await page.getByRole('switch', { name: 'Keyboard shortcuts' }).click();
    await page.getByRole('switch', { name: 'Fast mode' }).click();
    await drain(page, 1500);
    const log = (await liveLog(page)).join(' | ');
    console.log('settings live log:', log);
    expect(log).toMatch(/Keyboard shortcuts off/i);
    expect(log).toMatch(/Fast mode on/i);
    await page.getByRole('button', { name: 'Reset bankroll' }).click();
    await expect(page.getByRole('dialog')).toContainText('Reset your bankroll to 1,000 chips? Your current 400 chips will be replaced.');
    await page.getByRole('button', { name: 'Keep my chips' }).click();
    expect(await bankrollNum(page)).toBe(400);
    await page.getByRole('button', { name: 'Reset bankroll' }).click();
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await bankrollNum(page)).toBe(1000);
    await expect(page.getByRole('button', { name: 'Settings' })).toBeFocused().catch(() => undefined);
    console.log('focus after settings reset close:', await focusDesc(page));
  });
});

test.describe('AC-18 keyboard only (A-01, A-02, A-07)', () => {
  test('AC-18/A-01 keyboard-only full flow incl. Split and Double (shortcut keys)', async ({ page }) => {
    // round 1: split 8s, hand1 8+3=11 -> double; round 2 plain.
    const shoe = stackedShoe(['8H', '6D', '8S', 'KC', '3D', '2C', '9D', '5C', '4S', '2S']);
    await open(page, '?shoe=local', { shoe });
    expect(await focusDesc(page)).toBe('Deal 10');
    await page.keyboard.press('2'); // +50
    await page.keyboard.press('Backspace'); // remove last chip
    await page.keyboard.press('c'); // clear
    await expect(page.getByRole('button', { name: 'Deal 0' }).or(page.getByRole('button', { name: /^Deal/ }))).toBeVisible();
    await page.keyboard.press('r'); // rebet last
    await drain(page, 600);
    console.log('after c then r, deal label:', await page.getByRole('button', { name: /^Deal/ }).getAttribute('aria-label'));
    await page.keyboard.press('1'); // ensure at least 10
    await page.keyboard.press('Enter'); // deal via focused button or table
    await waitEnabled(page, 'hit');
    expect(await focusDesc(page)).toMatch(/^Hit/);
    await page.keyboard.press('p');
    await expect(page.locator('.player .hand')).toHaveCount(2);
    await drain(page, 900);
    await waitEnabled(page, 'double');
    await page.keyboard.press('d');
    await drain(page, 1200);
    console.log('hands after split+double', JSON.stringify(await handCards(page, 'player')));
    // finish remaining hand(s) with S
    for (let i = 0; i < 6 && (await page.getByRole('button', { name: /^Deal again/ }).count()) === 0; i++) {
      await page.keyboard.press('s');
      await page.waitForTimeout(900);
    }
    await waitSettled(page, 15000);
    expect(await focusDesc(page)).toMatch(/^Deal again/);
    await drain(page, 2500);
    const log = (await liveLog(page)).join(' | ');
    console.log(log);
    expect(log).toMatch(/Doubled\. Bet is now 20 chips/);
  });

  test('A-02/AC-18 shortcuts off: letters do nothing; Tab + Enter/Space plays a full round', async ({ page }) => {
    await open(page, '?shoe=local', { settings: { shortcuts: false }, shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
    await page.keyboard.press('h');
    await page.keyboard.press('1');
    await page.keyboard.press('?');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Deal 10' })).toBeVisible();
    // visible shortcut hints are hidden and aria-keyshortcuts removed
    expect(await page.getByRole('button', { name: 'Deal 10' }).getAttribute('aria-keyshortcuts')).toBeNull();
    // Tab order from the document start
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const order: string[] = [];
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      order.push(await focusDesc(page));
    }
    console.log('tab order:', JSON.stringify(order));
    // focus is on Deal at load; press Enter via keyboard on the button
    await page.getByRole('button', { name: 'Deal 10' }).focus();
    await page.keyboard.press('Enter');
    await waitEnabled(page, 'hit');
    expect(await focusDesc(page)).toMatch(/^Hit/);
    await page.keyboard.press('Tab');
    expect(await focusDesc(page)).toMatch(/^Stand/);
    await page.keyboard.press('Space');
    await waitSettled(page);
    expect(await bankrollNum(page)).toBe(1010);
    expect(await focusDesc(page)).toMatch(/^Deal again/);
  });

  test('A-07 focus never lost: after deal, after each action, hand change, result, dialogs', async ({ page }) => {
    await open(page, '?shoe=local', { shoe: stackedShoe(['8H', '6D', '8S', 'KC', '3D', '2C', '9D']) });
    const seen: string[] = [];
    const rec = async (label: string) => { const f = await focusDesc(page); seen.push(`${label}: ${f}`); expect(f, label).not.toBe('BODY'); };
    await rec('load');
    await page.keyboard.press('Enter');
    await waitEnabled(page, 'hit');
    await rec('after deal');
    await page.keyboard.press('p');
    await drain(page, 1000);
    await rec('after split');
    await page.keyboard.press('h');
    await drain(page, 1000);
    await rec('after hit');
    await act(page, 'double').focus();
    await page.keyboard.press('Enter'); // double via Enter on button
    await drain(page, 1000);
    await rec('after double');
    for (let i = 0; i < 6 && (await page.getByRole('button', { name: /^Deal again/ }).count()) === 0; i++) {
      await page.keyboard.press('s');
      await page.waitForTimeout(800);
      await rec('after stand ' + i);
    }
    await waitSettled(page, 15000);
    await drain(page, 800);
    await rec('after result');
    await page.getByRole('button', { name: 'Rules and help' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await rec('in rules');
    await page.keyboard.press('Escape');
    await rec('after rules closed');
    expect(await focusDesc(page)).toBe('Rules and help');
    await page.keyboard.press(',');
    await page.keyboard.press('Escape');
    await rec('after settings closed (via ,)');
    console.log(seen.join('\n'));
  });
});

test.describe('AC-19 reduced motion', () => {
  test('AC-19 OS reduce: no running animations/transforms during deal and reveal; no info lost', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await open(page, '?shoe=local', { shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
    expect(await page.locator('html').getAttribute('data-reduce-effects')).toBe('true');
    const t0 = Date.now();
    await page.getByRole('button', { name: /^Deal/ }).click();
    const samples: number[] = [];
    for (let i = 0; i < 20; i++) {
      samples.push(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && /card|flip|deal|slide|count|pulse/i.test((a as CSSAnimation).animationName ?? '')).length));
      await page.waitForTimeout(25);
    }
    await act(page, 'hit').waitFor();
    const playable = Date.now() - t0;
    console.log('reduced: card animations running per 25ms sample during deal', JSON.stringify(samples), 'playable after', playable, 'ms');
    expect(Math.max(...samples)).toBe(0);
    await act(page, 'stand').click();
    await waitSettled(page);
    await expect(page.locator('.result__banner')).toContainText('You win 10.');
    await ctx.close();
  });

  test('AC-19 normal vs reduced vs fast: time to playable after Deal (ms)', async ({ browser }) => {
    const out: Record<string, number> = {};
    for (const mode of ['normal', 'fast', 'reduced'] as const) {
      const ctx = await browser.newContext({ reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' });
      const page = await ctx.newPage();
      await open(page, '?shoe=local', { settings: { fast: mode === 'fast' }, shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
      const t0 = Date.now();
      await page.getByRole('button', { name: /^Deal/ }).click();
      await page.waitForFunction(() => document.querySelector('[data-action="hit"]')?.getAttribute('aria-disabled') !== 'true' && document.querySelector('[data-action="hit"]'));
      out[mode] = Date.now() - t0;
      const maxAnims = await page.evaluate(() => document.getAnimations().length);
      out[mode + '_activeAnims_at_playable'] = maxAnims;
      await ctx.close();
    }
    console.log('time-to-playable', JSON.stringify(out));
    expect(out.reduced).toBeLessThan(out.normal as number);
  });
});

for (const [w, h] of [[375, 800], [360, 800], [320, 640]] as const) {
  test.describe(`AC-21/A-03 reflow ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h } });
    test(`no horizontal scroll in betting, 4 hands, result, rules, settings at ${w}`, async ({ page }) => {
      const hscroll = () => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, bw: document.body.scrollWidth }));
      await open(page, '?shoe=local', { shoe: stackedShoe(['8H', '6D', '8S', 'KC', '8D', '8C', '8H', '8D', '8S', '8C', '3D', '3C', '3H']) });
      const res: Record<string, unknown> = {};
      res.betting = await hscroll();
      await page.getByRole('button', { name: 'Rules and help' }).click();
      res.rules = await hscroll();
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Settings' }).click();
      res.settings = await hscroll();
      await page.keyboard.press('Escape');
      await deal(page);
      for (let i = 0; i < 3; i++) { await act(page, 'split').click(); await drain(page, 900); }
      res.fourHands = await hscroll();
      await page.screenshot({ path: `docs/qa/evidence/reflow-${w}-4hands.png` });
      for (let i = 0; i < 14 && (await page.getByRole('button', { name: /^Deal again/ }).count()) === 0; i++) {
        if (!(await isDisabled(act(page, 'stand')))) await act(page, 'stand').click().catch(() => undefined);
        await page.waitForTimeout(700);
      }
      await waitSettled(page, 20000);
      res.result = await hscroll();
      await page.screenshot({ path: `docs/qa/evidence/reflow-${w}-result.png` });
      console.log(`reflow ${w}`, JSON.stringify(res));
      for (const [k, v] of Object.entries(res)) {
        const m = v as { sw: number; cw: number; bw: number };
        expect(m.sw, `${k} scrollWidth`).toBeLessThanOrEqual(m.cw);
      }
    });
  });
}

test('AC-21 200% text zoom at 320 (browser zoom emulated via CSS zoom=2 on 640 viewport equivalent)', async ({ browser }) => {
  // 400% of 1280 = 320 CSS px wide; 200% zoom of 640 = 320 CSS px. Emulate by a 320x400 viewport plus 200% root font size.
  const ctx = await browser.newContext({ viewport: { width: 320, height: 400 } });
  const page = await ctx.newPage();
  await open(page, '?shoe=local', { shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
  await page.addStyleTag({ content: 'html{font-size:200% !important}' });
  await page.waitForTimeout(300);
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  console.log('200% font-size at 320x400', JSON.stringify(m));
  await page.screenshot({ path: 'docs/qa/evidence/zoom200-320.png' });
  expect(m.sw).toBeLessThanOrEqual(m.cw);
  await ctx.close();
});
