/**
 * Durable e2e smoke suite (QA, Hattie Cho). Runs against `vite preview` of the built app (see playwright.config.ts).
 *   npm run e2e                 (set PW_CHROMIUM_PATH in this sandbox, see playwright.config.ts)
 *   npx playwright test e2e/smoke.spec.ts --trace off
 * Deterministic: a stacked local shoe is preloaded into localStorage; no live Deck API is used (blocked here, and
 * CI must not depend on a third party). Covers AC-14..AC-18, AC-21 and the play-money wording.
 */
import { expect, test } from '@playwright/test';
import { act, bankrollNum, deal, open, stackedShoe, waitSettled } from './helpers';

test('loads with play-money wording, no page errors, no third-party requests (?shoe=local)', async ({ page }) => {
  const errs: string[] = [];
  const hosts = new Set<string>();
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('request', (r) => hosts.add(new URL(r.url()).host));
  await page.goto('/?shoe=local');
  await expect(page.getByRole('dialog', { name: 'Welcome to the table' })).toContainText('Play money only. No real money is bet, won, or lost.');
  await expect(page.locator('.chip-playmoney')).toHaveText('Play money only');
  await expect(page).toHaveTitle('Blackjack: play-money table');
  expect(errs).toEqual([]);
  expect([...hosts]).toEqual([new URL(page.url()).host]);
});

test('first visit: Start playing then Deal (2 interactions); round settles; bankroll survives reload (AC-15)', async ({ page }) => {
  await open(page, '?shoe=local', { ui: { welcomeSeen: false }, shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
  await page.getByRole('button', { name: 'Start playing' }).click();
  await page.getByRole('button', { name: 'Deal 10' }).click();
  await act(page, 'hit').waitFor();
  expect(await bankrollNum(page)).toBe(990);
  await act(page, 'stand').click();
  await waitSettled(page);
  expect(await bankrollNum(page)).toBe(1010);
  await expect(page.locator('.result__banner')).toContainText('You win 10.');
  await page.reload();
  await page.getByRole('button', { name: /^Deal/ }).waitFor();
  expect(await bankrollNum(page)).toBe(1010);
});

test('reload mid-round resumes the same hands (AC-16)', async ({ page }) => {
  await open(page, '?shoe=local', { shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
  await deal(page);
  const names = () => page.locator('.player .card').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  const before = await names();
  await page.reload();
  await act(page, 'hit').waitFor();
  expect(await names()).toEqual(before);
});

test('Deck API unreachable: round completes on the local deck, chip + notice once (AC-14)', async ({ page }) => {
  await page.route('https://deckofcardsapi.com/**', (r) => r.abort('failed'));
  await open(page, '', {});
  await deal(page);
  await expect(page.locator('.chip-local')).toHaveText(/Local deck/);
  await expect(page.getByTestId('notice').filter({ hasText: "Couldn't reach the card service" })).toHaveCount(1);
  if ((await page.locator('[data-action="stand"]').count()) > 0) await act(page, 'stand').click(); // a natural may end the round at the deal
  await page.getByRole('button', { name: /^Deal again|Reset bankroll/ }).first().waitFor({ timeout: 30_000 });
});

test('keyboard only: bet chips, deal, hit, stand without a mouse (AC-18)', async ({ page }) => {
  await open(page, '?shoe=local', { shoe: stackedShoe(['5H', '6D', '6S', '10C', '9D', '3S', '2S']) });
  await page.keyboard.press('2'); // +50 chip (bet 60)
  await page.keyboard.press('Backspace'); // remove it again
  await page.keyboard.press('Enter'); // Deal (focus starts on Deal)
  await act(page, 'hit').waitFor();
  await page.keyboard.press('h');
  await expect(page.locator('.player .card')).toHaveCount(3);
  await page.keyboard.press('s');
  await waitSettled(page);
  await expect(page.getByRole('button', { name: /^Deal again/ })).toBeFocused();
});

test('bankroll 0 shows Reset; reset restores 1000 and focuses Deal (AC-17)', async ({ page }) => {
  await open(page, '?shoe=local', { bankroll: 10, shoe: stackedShoe(['10H', '10D', '6S', '9C']) });
  await deal(page);
  await act(page, 'stand').click();
  await page.getByRole('button', { name: 'Reset bankroll' }).first().click();
  expect(await bankrollNum(page)).toBe(1000);
  await expect(page.getByRole('button', { name: 'Deal 10' })).toBeFocused();
});

test('OS reduced motion: card animations are short fades without movement (AC-19)', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await open(page, '?shoe=local', { shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
  await page.getByRole('button', { name: /^Deal/ }).click();
  const seen = await page.evaluate(async () => {
    const out: { dur: number; moves: boolean }[] = [];
    for (let i = 0; i < 12; i++) {
      for (const a of document.getAnimations()) {
        const kf = (a.effect as KeyframeEffect).getKeyframes();
        out.push({ dur: Number(a.effect!.getTiming().duration), moves: kf.some((k) => typeof k.transform === 'string' && k.transform !== 'none' && !/^translate\(0px\) rotate\(0deg\) scale\(1\)$/.test(k.transform)) });
      }
      await new Promise((r) => setTimeout(r, 20));
    }
    return out;
  });
  expect(seen.some((s) => s.moves)).toBe(false);
  expect(Math.max(0, ...seen.map((s) => s.dur))).toBeLessThanOrEqual(150);
  await ctx.close();
});

test('375px: betting screen has no horizontal scroll (AC-21)', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 800 } });
  const page = await ctx.newPage();
  await open(page, '?shoe=local', {});
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(m.sw).toBeLessThanOrEqual(m.cw);
  await ctx.close();
});
