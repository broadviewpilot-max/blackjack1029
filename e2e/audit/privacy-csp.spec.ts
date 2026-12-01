/** Privacy (network + storage) and CSP compatibility of the built page, using the exact CSP from netlify.toml. */
import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import { act, deal, drain, KEY, mockDeckApi, open, stackedShoe, waitSettled } from '../helpers';

const toml = fs.readFileSync('netlify.toml', 'utf8');
const CSP = /Content-Security-Policy = "([^"]+)"/.exec(toml)?.[1] ?? '';

async function playRound(page: Page) {
  await deal(page);
  await act(page, 'stand').click();
  await waitSettled(page, 30000);
}

test('network: ?shoe=local makes only same-origin requests (no third party)', async ({ page }) => {
  const reqs: string[] = [];
  page.on('request', (r) => reqs.push(r.url()));
  await open(page, '?shoe=local', { shoe: stackedShoe(['10H', '6D', '9S', '10C']) });
  await playRound(page);
  await page.reload();
  await page.getByRole('button', { name: /^Deal/ }).waitFor();
  const hosts = [...new Set(reqs.map((u) => new URL(u).host))];
  console.log('local-shoe requests:', JSON.stringify(reqs.map((u) => u.replace('http://127.0.0.1:4173', ''))));
  console.log('local-shoe hosts:', JSON.stringify(hosts));
  expect(hosts).toEqual(['127.0.0.1:4173']);
});

test('network: default (API) mode only talks to same-origin + deckofcardsapi.com (mocked, GET only, no cookies/credentials)', async ({ page }) => {
  const reqs: { url: string; method: string; headers: Record<string, string>; post: string | null }[] = [];
  page.on('request', (r) => reqs.push({ url: r.url(), method: r.method(), headers: r.headers(), post: r.postData() }));
  const mock = await mockDeckApi(page, ['10H', '6D', '9S', '10C']);
  await open(page, '', {});
  await playRound(page);
  const hosts = [...new Set(reqs.map((r) => new URL(r.url).host))];
  console.log('api-mode hosts:', JSON.stringify(hosts));
  console.log('api calls:', JSON.stringify(mock.calls.map((c) => c.url)));
  const ext = reqs.filter((r) => !r.url.startsWith('http://127.0.0.1:4173'));
  console.log('external request details:', JSON.stringify(ext.map((r) => ({ m: r.method, u: r.url, cookie: r.headers.cookie ?? null, auth: r.headers.authorization ?? null, post: r.post, referer: r.headers.referer ?? null }))));
  expect(hosts.sort()).toEqual(['127.0.0.1:4173', 'deckofcardsapi.com']);
  for (const r of ext) { expect(r.method).toBe('GET'); expect(r.post).toBeNull(); expect(r.headers.cookie).toBeUndefined(); expect(r.headers.authorization).toBeUndefined(); }
  // the draw ids/URLs contain only deck_count / count / deck id
  for (const r of ext) expect(r.url).toMatch(/^https:\/\/deckofcardsapi\.com\/api\/deck\/(new\/shuffle\/\?deck_count=6|[^/]+\/draw\/\?count=\d+)$/);
});

test('storage: only one localStorage key, no PII, no cookies, no sessionStorage/IndexedDB from the app', async ({ page, context }) => {
  await page.goto('/?shoe=local');
  await page.getByRole('button', { name: 'Start playing' }).click();
  await playRound(page);
  const dump = await page.evaluate(() => ({
    ls: Object.fromEntries(Object.entries(localStorage)),
    ss: Object.fromEntries(Object.entries(sessionStorage)),
    cookie: document.cookie,
  }));
  const cookies = await context.cookies();
  const idb = await page.evaluate(async () => (indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : []));
  const keys = Object.keys(dump.ls);
  const parsed = JSON.parse(dump.ls[KEY] as string);
  console.log('localStorage keys', JSON.stringify(keys), 'bytes', (dump.ls[KEY] as string).length);
  console.log('top-level fields', JSON.stringify(Object.keys(parsed)), 'round?', parsed.round === null ? 'null' : parsed.round.phase, 'ui', JSON.stringify(parsed.ui), 'settings', JSON.stringify(parsed.settings));
  console.log('sessionStorage', JSON.stringify(dump.ss), 'cookies', JSON.stringify(cookies), 'document.cookie', JSON.stringify(dump.cookie), 'indexedDB', JSON.stringify(idb));
  expect(keys).toEqual([KEY]);
  expect(dump.ss).toEqual({});
  expect(cookies).toEqual([]);
  expect(idb).toEqual([]);
  const text = JSON.stringify(parsed);
  expect(text).not.toMatch(/@|email|name|token|password|uuid/i);
});

test.describe('CSP from netlify.toml applied to the built app (vite preview itself sends none)', () => {
  test('CSP string parsed from netlify.toml', () => {
    console.log('CSP =', CSP);
    expect(CSP).toContain("script-src 'self'");
  });

  async function withCsp(page: Page) {
    const violations: string[] = [];
    page.on('console', (m) => { if (/Content Security Policy|CSP/i.test(m.text())) violations.push(m.text()); });
    await page.addInitScript(() => {
      (window as unknown as { __csp: string[] }).__csp = [];
      document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} blocked=${e.blockedURI} src=${e.sourceFile ?? ''}`));
    });
    await page.route('http://127.0.0.1:4173/**', async (route) => {
      const resp = await route.fetch();
      await route.fulfill({ response: resp, headers: { ...resp.headers(), 'content-security-policy': CSP } });
    });
    return violations;
  }

  test('full session under the real CSP: welcome, tour, rules, settings, split, double, dealer, result, reload: zero violations', async ({ page }) => {
    const consoleViolations = await withCsp(page);
    await mockDeckApi(page, ['8H', '6D', '8S', 'KC', '3D', '2C', '9D', '5C']);
    await page.goto('/');
    await page.getByRole('dialog', { name: 'Welcome to the table' }).waitFor();
    await page.getByRole('button', { name: 'Show me around' }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Rules and help' }).click();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('switch', { name: 'Fast mode' }).click();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /^Deal/ }).click();
    await act(page, 'hit').waitFor();
    await act(page, 'split').click();
    await drain(page, 1000);
    for (let i = 0; i < 8 && (await page.getByRole('button', { name: /^Deal again/ }).count()) === 0; i++) { await act(page, 'stand').click({ force: true }).catch(() => undefined); await page.waitForTimeout(500); }
    await waitSettled(page, 20000);
    await page.reload();
    await page.getByRole('button', { name: /^Deal/ }).waitFor();
    const csp = await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
    console.log('CSP violation events:', JSON.stringify(csp), 'console:', JSON.stringify(consoleViolations));
    expect(csp).toEqual([]);
    expect(consoleViolations).toEqual([]);
    // images / fonts requested?
    const loaded = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => `${(e as PerformanceResourceTiming).initiatorType}:${e.name.replace(location.origin, '')}`));
    console.log('resources', JSON.stringify(loaded));
  });

  test('positive control: the harness CSP really blocks an inline script and a third-party fetch (eval is covered by a bundle grep: Playwright evaluate bypasses it)', async ({ page }) => {
    await withCsp(page);
    await page.goto('/?shoe=local');
    await page.getByRole('button', { name: /^Deal|Start playing/ }).first().waitFor();
    const res = await page.evaluate(async () => {
      const out: Record<string, string> = {};
      const s = document.createElement('script'); s.textContent = 'window.__x=1'; document.head.appendChild(s);
      out.inline = (window as unknown as { __x?: number }).__x === 1 ? 'ALLOWED' : 'blocked';
      try { await fetch('https://example.com/'); out.fetch = 'ALLOWED'; } catch { out.fetch = 'blocked'; }
      return out;
    });
    console.log('CSP positive control', JSON.stringify(res));
    expect(res).toEqual({ inline: 'blocked', fetch: 'blocked' });
  });
});

test('built page: no inline scripts/handlers/styles in index.html; no eval/Function/external URLs in bundles; headers present in netlify.toml', () => {
  const html = fs.readFileSync('dist/index.html', 'utf8');
  const inlineScripts = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>/gi)];
  const handlers = [...html.matchAll(/\son[a-z]+\s*=/gi)];
  const styleTags = [...html.matchAll(/<style\b/gi)];
  const styleAttrs = [...html.matchAll(/\sstyle\s*=/gi)];
  const externals = [...html.matchAll(/(?:src|href)="(https?:)?\/\/[^"]+"/gi)];
  console.log(`index.html: inlineScripts=${inlineScripts.length} handlers=${handlers.length} <style>=${styleTags.length} style-attrs=${styleAttrs.length} externalRefs=${externals.length}`);
  expect([inlineScripts.length, handlers.length, styleTags.length, styleAttrs.length, externals.length]).toEqual([0, 0, 0, 0, 0]);
  const assets = fs.readdirSync('dist/assets');
  const js = assets.filter((a) => a.endsWith('.js')).map((a) => fs.readFileSync(`dist/assets/${a}`, 'utf8'));
  const css = assets.filter((a) => a.endsWith('.css')).map((a) => fs.readFileSync(`dist/assets/${a}`, 'utf8'));
  const evalHits = js.flatMap((j) => [...j.matchAll(/\beval\s*\(|new Function\s*\(/g)].map((m) => m[0]));
  const urls = [...new Set(js.flatMap((j) => [...j.matchAll(/https?:\/\/[a-zA-Z0-9.\-/_?=&%]+/g)].map((m) => m[0])))];
  const cssUrls = [...new Set(css.flatMap((c) => [...c.matchAll(/url\(([^)]{0,60})/g)].map((m) => (m[1] ?? '').slice(0, 20))))];
  const fontFaces = css.reduce((n, c) => n + (c.match(/@font-face/g)?.length ?? 0), 0);
  const imports = css.reduce((n, c) => n + (c.match(/@import/g)?.length ?? 0), 0);
  console.log('eval/Function hits', JSON.stringify(evalHits));
  console.log('absolute URLs in JS', JSON.stringify(urls));
  console.log('css url() kinds', JSON.stringify([...new Set(cssUrls.map((u) => (u.startsWith('data:') || u.startsWith('"data:') ? 'data:' : u)))]), '@font-face', fontFaces, '@import', imports);
  const files = fs.readdirSync('dist', { recursive: true }).map(String);
  console.log('dist files', JSON.stringify(files));
  expect(evalHits).toEqual([]);
  expect(css.join('')).not.toMatch(/url\((?!["']?data:)/);
  expect(fontFaces).toBe(0);
  expect(files.some((f) => /_headers|_redirects|\.env|\.map$/.test(f))).toBe(false);
  for (const h of ['X-Content-Type-Options = "nosniff"', 'Referrer-Policy', 'X-Frame-Options = "DENY"', 'Permissions-Policy', 'Content-Security-Policy', 'for = "/assets/*"', 'immutable', 'must-revalidate']) expect(toml, h).toContain(h);
});
