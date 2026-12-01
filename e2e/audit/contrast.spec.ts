/**
 * Real rendered contrast over the glass (A-04, WCAG 1.4.3). Method: for each text element, hide its glyphs, screenshot its box
 * (so the pixels include the real backdrop blur, tint, gradients, cards behind), then composite the element's computed text
 * colour over every sampled pixel and compute the WCAG ratio. Reports min, 5th percentile, median. Worst case = min.
 * Axe reports color-contrast as "incomplete" on this UI (cannot resolve glass), so this is the evidence.
 */
import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import { act, deal, drain, open, seedStorage, stackedShoe, waitSettled } from '../helpers';

interface Row { state: string; selector: string; text: string; fg: string; sizePx: number; weight: number; large: boolean; min: number; p5: number; median: number; need: number; pass: boolean }
const rows: Row[] = [];

async function measure(page: Page, state: string, selector: string, opts: { nth?: number; need?: number; box?: boolean } = {}) {
  const loc = page.locator(selector).nth(opts.nth ?? 0);
  if ((await loc.count()) === 0) { rows.push({ state, selector, text: '(absent)', fg: '', sizePx: 0, weight: 0, large: false, min: NaN, p5: NaN, median: NaN, need: 0, pass: false }); return; }
  await loc.scrollIntoViewIfNeeded().catch(() => undefined);
  const info = await loc.evaluate((el, useBox) => {
    const cs = getComputedStyle(el);
    // Sample only the glyph area (union of the text ranges), not the pill border / rounded corners around it.
    const rg = document.createRange();
    rg.selectNodeContents(el);
    const rects = Array.from(rg.getClientRects()).filter((q) => q.width > 0 && q.height > 0);
    const r = rects.length && !useBox
      ? { x: Math.min(...rects.map((q) => q.x)), y: Math.min(...rects.map((q) => q.y)), width: Math.max(...rects.map((q) => q.right)) - Math.min(...rects.map((q) => q.x)), height: Math.max(...rects.map((q) => q.bottom)) - Math.min(...rects.map((q) => q.y)) }
      : el.getBoundingClientRect();
    const color = cs.color;
    el.setAttribute('data-qa-hide', '1');
    return { color, size: parseFloat(cs.fontSize), weight: Number(cs.fontWeight), text: (el.textContent ?? '').trim().slice(0, 40), x: r.x, y: r.y, w: r.width, h: r.height };
  }, !!opts.box);
  await page.addStyleTag({ content: '[data-qa-hide], [data-qa-hide] * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; }' }).catch(() => undefined);
  await page.waitForTimeout(60);
  const clip = { x: Math.max(0, info.x), y: Math.max(0, info.y), width: Math.max(1, Math.min(info.w, page.viewportSize()!.width - Math.max(0, info.x))), height: Math.max(1, Math.min(info.h, page.viewportSize()!.height - Math.max(0, info.y))) };
  const png = await page.screenshot({ clip });
  await loc.evaluate((el) => el.removeAttribute('data-qa-hide'));
  const stats = await page.evaluate(async ({ b64, color }) => {
    const img = new Image();
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('img')); img.src = 'data:image/png;base64,' + b64; });
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    const m = /rgba?\(([^)]+)\)/.exec(color)!;
    const p = (m[1] as string).split(/[ ,/]+/).filter(Boolean).map(Number);
    const fr = p[0] as number, fg = p[1] as number, fb = p[2] as number, fa = p[3] ?? 1;
    const lin = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
    const lum = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const ratios: number[] = [];
    const step = Math.max(1, Math.floor((d.length / 4) / 4000));
    for (let i = 0; i < d.length; i += 4 * step) {
      const br = d[i] as number, bg = d[i + 1] as number, bb = d[i + 2] as number;
      const r = fr * fa + br * (1 - fa), g = fg * fa + bg * (1 - fa), b = fb * fa + bb * (1 - fa);
      const L1 = lum(r, g, b), L2 = lum(br, bg, bb);
      ratios.push((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05));
    }
    ratios.sort((a, b) => a - b);
    return { min: ratios[0] as number, p5: ratios[Math.floor(ratios.length * 0.05)] as number, median: ratios[Math.floor(ratios.length / 2)] as number };
  }, { b64: png.toString('base64'), color: info.color });
  const large = info.size >= 24 || (info.size >= 18.66 && info.weight >= 700);
  const need = opts.need ?? (large ? 3 : 4.5);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  rows.push({ state, selector, text: info.text, fg: info.color, sizePx: info.size, weight: info.weight, large, min: r2(stats.min), p5: r2(stats.p5), median: r2(stats.median), need, pass: stats.min >= need });
}

test.afterAll(() => {
  fs.writeFileSync('docs/qa/evidence/contrast.json', JSON.stringify(rows, null, 1));
  const fails = rows.filter((r) => !r.pass);
  console.log(`contrast rows=${rows.length} below-threshold(min)=${fails.length}`);
  for (const r of rows) console.log(`${r.pass ? 'ok  ' : 'LOW '} ${r.state.padEnd(14)} ${r.selector.padEnd(34)} "${r.text}" ${r.sizePx}px/${r.weight} min=${r.min} p5=${r.p5} med=${r.median} need=${r.need}`);
});

test.describe.configure({ mode: 'serial' });
const SHOE = stackedShoe(['8H', '6D', '8S', 'KC', '3D', '2C', '9D', '5C', '4S', '2S']);

test('contrast: desktop betting + notice + header', async ({ page }) => {
  await open(page, '?shoe=local', { shoe: SHOE });
  for (const s of ['.brand', '.chip-playmoney', '.bankroll__label', '.bankroll__value', '.bankroll__unit', '.chip-local', '.banner__text', '.banner__action', '.hand--empty .hand__label', '.bet__label', '.bet-spot--empty .bet-spot__hint', '.chip--50 .chip__face', '.chip--10 .chip__face', '.chip--100 .chip__face', '.chip--500 .chip__face', '.bet__tray .glass-button', '.action-deal span', '.bet__reasons .helper', '.status-line']) await measure(page, 'betting-1280', s);
  expect(rows.length).toBeGreaterThan(5);
});

test('contrast: desktop player turn + cards', async ({ page }) => {
  await open(page, '?shoe=local', { shoe: SHOE });
  await deal(page);
  await drain(page, 1200);
  for (const s of ['.player .total', '.player .hand__bet', '.player .tag--active', '.player .hand__label', '.dealer .total', '.player .card__rank', '.dealer .card__rank', '[data-action=hit] span', '[data-action=stand] span', '[data-action=double] span', '[data-action=split] span', '.action-bar__reason', '.glass-button__key']) await measure(page, 'turn-1280', s);
  await measure(page, 'turn-1280', '.player .card[data-suit="hearts"] .card__rank');
  await measure(page, 'turn-1280', '.dealer .card__corner--tl .card__rank', { box: true });
});

test('contrast: desktop result (win) + badges', async ({ page }) => {
  await open(page, '?shoe=local', { shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
  await deal(page);
  await act(page, 'stand').click();
  await waitSettled(page);
  await drain(page, 1500);
  for (const s of ['.result__banner', '.result__lines li', '.badge', '.delta', '.hand__bet', '.status-line', '.action-deal span']) await measure(page, 'win-1280', s);
});

test('contrast: desktop result (lose) + (bust) badges', async ({ browser }) => {
  for (const [name, shoe, hit] of [['lose', ['10H', '10D', '6S', '9C'], false], ['bust', ['10H', '6D', '6S', '10C', 'KD'], true]] as const) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await open(page, '?shoe=local', { shoe: stackedShoe([...shoe]) });
    await deal(page);
    await act(page, hit ? 'hit' : 'stand').click();
    await waitSettled(page, 20000);
    await drain(page, 1500);
    for (const s of ['.result__banner', '.result__lines li', '.badge', '.delta', '.hand__bet', '.total', '.tag']) await measure(page, `${name}-1280`, s);
    await ctx.close();
  }
});

test('contrast: dialogs (welcome, rules, settings) + coach', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto('/?shoe=local');
  await page.getByRole('dialog').waitFor();
  for (const s of ['.sheet__title', '.welcome__money', '.sheet__text', '.sheet .glass-button--primary', '.sheet .glass-button:not(.glass-button--primary)']) await measure(page, 'welcome', s);
  await page.getByRole('button', { name: 'Show me around' }).click();
  await page.waitForTimeout(500);
  for (const s of ['.coach__step', '.coach__body', '.coach .glass-button--primary', '.coach .glass-button:not(.glass-button--primary)']) await measure(page, 'coach', s);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Rules and help' }).click();
  for (const s of ['.sheet__title', '.sheet__body h3', '.sheet__body p', '.sheet__body li']) await measure(page, 'rules', s);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Settings' }).click();
  for (const s of ['.setting-row__label', '.setting-row__help', '.setting-row__state', '.sheet__body .glass-button', '.sheet__body .helper']) await measure(page, 'settings', s);
  await ctx.close();
});

test('contrast: empty bankroll panel', async ({ page }) => {
  await seedStorage(page, { bankroll: 0, shoe: SHOE });
  await page.goto('/?shoe=local');
  await page.getByRole('button', { name: 'Reset bankroll' }).first().waitFor();
  for (const s of ['.empty-panel__text', '.empty-panel .glass-button']) await measure(page, 'empty-1280', s);
});

test('contrast: mobile 360 header over cards when scrolled (worst case: sticky header over white card faces)', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 } });
  const page = await ctx.newPage();
  await open(page, '?shoe=local', { shoe: stackedShoe(['8H', '6D', '8S', 'KC', '8D', '8C', '8H', '8D', '8S', '8C', '3D', '3C', '3H']) });
  for (const s of ['.chip-playmoney', '.bankroll__value', '.bankroll__label', '.chip-local']) await measure(page, 'mobile-betting', s);
  await deal(page);
  for (let i = 0; i < 3; i++) { await act(page, 'split').click(); await drain(page, 900); }
  await drain(page, 1500);
  await page.screenshot({ path: 'docs/qa/evidence/mobile-360-4hands-header-over-cards.png' });
  for (const s of ['.chip-playmoney', '.bankroll__value', '.bankroll__label', '.bankroll__unit', '.chip-local', '.hand__label', '.player .total', '.hand__bet', '[data-action=split] span', '.action-bar__reasons .helper']) await measure(page, 'mobile-4hands', s);
  // scroll up so the sticky header sits over the dealer's cards
  await page.evaluate(() => window.scrollTo(0, 120));
  await page.waitForTimeout(200);
  for (const s of ['.chip-playmoney', '.bankroll__value', '.bankroll__label', '.bankroll__unit', '.chip-local']) await measure(page, 'mobile-hdr-over-cards', s);
  await ctx.close();
});
