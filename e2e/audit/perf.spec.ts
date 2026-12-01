/**
 * Frame-rate / long-task sample around the deal animation, dealer reveal and result at 4x CPU throttle (CDP).
 * Headless Chromium here renders in software (no GPU), so absolute numbers are NOT representative of a phone; the
 * comparison between modes (normal vs Reduce effects) and the long-task counts are the useful signal.
 */
import { test } from '@playwright/test';
import fs from 'node:fs';
import { act, open, stackedShoe, waitSettled } from '../helpers';

interface Sample { mode: string; throttle: number; viewport: string; frames: number; meanMs: number; p95Ms: number; maxMs: number; over33: number; over50: number; longTasks: number; longTaskTotalMs: number; wallMs: number }
const out: Sample[] = [];
const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] as number;

async function run(browser: import('@playwright/test').Browser, mode: 'normal' | 'reduce-effects' | 'reduced-motion', throttle: number, vw: number, vh: number): Promise<Sample> {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, reducedMotion: mode === 'reduced-motion' ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await open(page, '?shoe=local', { settings: { reducedMotion: mode === 'reduce-effects' ? 'on' : 'system' }, shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
  await page.waitForTimeout(500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await page.evaluate(() => {
    const w = window as unknown as { __f: number[]; __lt: number[]; __stop: boolean };
    w.__f = []; w.__lt = []; w.__stop = false;
    let last = performance.now();
    const tick = (t: number) => { w.__f.push(t - last); last = t; if (!w.__stop) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    new PerformanceObserver((l) => l.getEntries().forEach((e) => w.__lt.push(e.duration))).observe({ entryTypes: ['longtask'] });
  });
  const t0 = Date.now();
  await page.getByRole('button', { name: /^Deal/ }).click();
  await act(page, 'stand').waitFor();
  await page.waitForTimeout(900);
  await act(page, 'stand').click();
  await waitSettled(page, 40000);
  await page.waitForTimeout(800);
  const wall = Date.now() - t0;
  const r = await page.evaluate(() => { const w = window as unknown as { __f: number[]; __lt: number[]; __stop: boolean }; w.__stop = true; return { f: w.__f.slice(1), lt: w.__lt }; });
  await ctx.close();
  const f = [...r.f].sort((a, b) => a - b);
  const r1 = (n: number) => Math.round(n * 10) / 10;
  return { mode, throttle, viewport: `${vw}x${vh}`, frames: f.length, meanMs: r1(f.reduce((a, b) => a + b, 0) / f.length), p95Ms: r1(f[Math.floor(f.length * 0.95)] as number), maxMs: r1(f[f.length - 1] as number), over33: f.filter((x) => x > 33.4).length, over50: f.filter((x) => x > 50).length, longTasks: r.lt.length, longTaskTotalMs: r1(r.lt.reduce((a, b) => a + b, 0)), wallMs: wall };
}

test.describe.configure({ mode: 'serial' });
test('frame/long-task sample: deal -> stand -> dealer reveal -> result, 3 runs per cell (median reported)', async ({ browser }) => {
  test.setTimeout(240_000);
  for (const [vw, vh] of [[1280, 800], [360, 800]] as const) {
    for (const throttle of [1, 4]) {
      for (const mode of ['normal', 'reduce-effects', 'reduced-motion'] as const) {
        const runs: Sample[] = [];
        for (let i = 0; i < 3; i++) runs.push(await run(browser, mode, throttle, vw, vh));
        const pick = (k: keyof Sample) => median(runs.map((r) => r[k] as number));
        const s: Sample = { mode, throttle, viewport: `${vw}x${vh}`, frames: pick('frames'), meanMs: pick('meanMs'), p95Ms: pick('p95Ms'), maxMs: pick('maxMs'), over33: pick('over33'), over50: pick('over50'), longTasks: pick('longTasks'), longTaskTotalMs: pick('longTaskTotalMs'), wallMs: pick('wallMs') };
        out.push(s);
        console.log('perf', JSON.stringify(s));
      }
    }
  }
  fs.writeFileSync('docs/qa/evidence/perf-frames.json', JSON.stringify(out, null, 1));
});
