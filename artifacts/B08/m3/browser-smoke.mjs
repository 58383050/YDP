import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { startWaterfallEnv } from '../../../tests/e2e/fixtures/waterfall-env.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';

const env = await startWaterfallEnv();
let browser;
try {
  const artistId = env.seed.artist();
  const rounds = createSimilarityStores(env.db).rounds;
  const { roundId } = rounds.startRound({ artistId, cards: [] });
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (event) => {
    if (event.type() === 'error') consoleErrors.push(`${event.location().url}: ${event.text()}`);
  });
  await page.route('**/api/notifications', (route) => route.fulfill({ json: { runId: 'smoke', cards: [] } }));
  await page.route('**/api/platform/connection', (route) => route.fulfill({ json: {} }));
  await page.route('**/api/dashboard/ports', (route) => route.fulfill({ json: { pixiv: [], other: [] } }));
  await page.route('**/api/dashboard/runtime', (route) => route.fulfill({ json: {} }));
  await page.addInitScript(() => {
    const openEventSource = window.EventSource;
    window.EventSource = function (...args) {
      const source = new openEventSource(...args);
      window.smokeStream = source;
      return source;
    };
  });
  await page.goto(env.baseUrl);
  const handle = page.getByTestId('notification-handle');
  await expect(handle).toBeVisible();
  const { x, y, width, height } = await handle.boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  const badge = page.getByTestId('notification-similarity-count');
  const detail = page.getByTestId('notification-detail');
  await expect(badge).toHaveClass(/nf-badge--red/);
  await expect(badge).toHaveText('1');
  await expect(detail).toContainText('相似度检索中');
  await page.screenshot({ path: fileURLToPath(new URL('a01-running.png', import.meta.url)) });

  await page.evaluate(() => { location.hash = '/dashboard'; });
  await expect(page.getByTestId('waterfall-page')).toHaveCount(0);
  assert.equal(rounds.markCompleted({ roundId, reordered: true }), true);
  const roundRead = page.waitForResponse((response) =>
    response.url().includes(`/api/waterfall/similarity/round?artistId=${artistId}&roundId=${roundId}`));
  await page.evaluate(({ artistId, roundId }) => {
    window.smokeStream.dispatchEvent(new MessageEvent('waterfall-changed', {
      data: JSON.stringify({ kind: 'similarity-complete', artistId, roundId, reordered: false }),
    }));
  }, { artistId, roundId });
  assert.equal((await roundRead).ok(), true);
  await expect(badge).toHaveClass(/nf-badge--green/);
  await expect(badge).toHaveText('0');
  await expect(detail).toHaveCount(1);
  await expect(detail).toContainText('相似度检索完成，瀑布流顺序已重排');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.screenshot({ path: fileURLToPath(new URL('a01-completed-away.png', import.meta.url)) });
  await page.getByTestId('notification-clear').click();
  await expect(detail).toHaveCount(0);
  await expect(badge).toHaveText('0');
  await page.screenshot({ path: fileURLToPath(new URL('a01-cleared.png', import.meta.url)) });
  assert.deepEqual(pageErrors, []);
  assert.deepEqual(consoleErrors, []);
  console.log('B08 M3 Chrome smoke PASS: running → route change → verified completion → clear');
} finally {
  await browser?.close();
  await env.close();
}
