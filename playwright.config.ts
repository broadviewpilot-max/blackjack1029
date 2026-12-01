import { defineConfig } from '@playwright/test';

/**
 * QA e2e config (Hattie Cho).
 *
 * Browser workaround: the sandbox ships Chromium revision 1243 but @playwright/test 1.65.2 expects 1255.
 * Do NOT run `playwright install`. Instead point at the installed binary:
 *   PW_CHROMIUM_PATH=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell npm run e2e
 * When PW_CHROMIUM_PATH is unset, Playwright's own browser is used (normal CI / dev machine).
 *
 * Server: builds and serves `dist/` with `vite preview` on 4173 (reuses a running one).
 * Traces are off (pass `--trace on` only when debugging a failure).
 */
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;
const PORT = Number(process.env.E2E_PORT ?? 4173);

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
    launchOptions: executablePath ? { executablePath } : {},
  },
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
