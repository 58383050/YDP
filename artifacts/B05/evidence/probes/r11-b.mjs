import assert from 'node:assert/strict';
import { chromium } from 'file:///D:/program%20files/tools/codeg-YDP/node_modules/playwright/index.mjs';
import { startWaterfallEnv, seedWaterfall } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';
const env = await startWaterfallEnv();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  await seedWaterfall(env, { count: 45 });
  const page = await browser.newPage();
  let release; let ready; let done;
  const held = new Promise((r) => { release = r; });
  const got = new Promise((r) => { ready = r; });
  const finished = new Promise((r) => { done = r; });
  let calls = 0; let oldView = null;
  await page.route((url) => url.pathname === '/api/waterfall', async (route) => {
    const order = ++calls;
    const response = await route.fetch();
    if (order === 1) { const b = await response.json(); oldView = { viewId: b.viewId, version: b.version }; ready(); await held; }
    await route.fulfill({ response });
    if (order === 1) done();
  });
  await page.goto(env.baseUrl);
  await got;
  await page.getByTestId('dashboard-toggle').click();
  await page.waitForURL('**/#/dashboard');
  const artistId = env.seed.artist();
  const round = env.seed.round();
  const late = env.seed.work({ sourcePid: 999, postedAt: 1800000000000, tags: [] });
  env.seed.release({ roundId: round.id, artistId, source: 'Y', workId: late });
  const second = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/waterfall');
  await page.goBack();
  const fresh = await (await second).json();
  await page.waitForFunction((v) => document.querySelector('.waterfall-page')?.__vue__?.wf.version === v, fresh.version);
  const read = () => page.evaluate(() => {
    const v = document.querySelector('.waterfall-page').__vue__;
    return { viewId: v.wf.viewId, version: v.wf.version, page: v.page, items: v.items.length, pendingPage: v.pendingPage, error: v.refreshError };
  });
  console.log('B_NEW=' + JSON.stringify({ oldView, freshView: { viewId: fresh.viewId, version: fresh.version }, now: await read() }));
  assert.notEqual(fresh.viewId, oldView.viewId);
  release();
  await finished;
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const stale = await read();
  console.log('B_OLD_ARRIVED=' + JSON.stringify(stale));
  assert.equal(stale.viewId, fresh.viewId);   // 共享视图仍是新文档
  assert.equal(stale.version, fresh.version);
  assert.equal(stale.items, 40);
  const next = page.waitForResponse((r) => r.url().includes('/api/waterfall/page?'));
  await page.getByTestId('waterfall-load-more').click();
  const status = (await next).status();
  await page.waitForFunction(() => document.querySelector('.waterfall-page').__vue__.items.length === 46);
  console.log('B_LOAD=' + JSON.stringify({ status, ...(await read()) }));
  assert.equal(status, 200);
} finally { await browser.close(); await env.close(); }
