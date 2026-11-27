import assert from 'node:assert/strict';
import { chromium } from 'file:///D:/program%20files/tools/codeg-YDP/node_modules/playwright/index.mjs';
import { startWaterfallEnv, seedWaterfall } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';
const env = await startWaterfallEnv();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  await seedWaterfall(env, { count: 45 });
  const context = await browser.newContext();
  const one = await context.newPage();
  const read = (p) => p.evaluate(() => {
    const v = document.querySelector('.waterfall-page').__vue__;
    return { viewId: v.wf.viewId, version: v.wf.version, page: v.page, items: v.items.length, error: v.refreshError };
  });
  await one.goto(env.baseUrl);
  await one.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.items.length === 40);
  const t1 = await read(one);
  console.log('C_TAB_ONE=' + JSON.stringify(t1));
  const two = await context.newPage();
  await two.goto(env.baseUrl);
  await two.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.items.length === 40);
  const t2 = await read(two);
  console.log('C_TAB_TWO=' + JSON.stringify(t2));
  assert.notEqual(t2.viewId, t1.viewId);
  const next = one.waitForResponse((r) => r.url().includes('/api/waterfall/page?'));
  await one.getByTestId('waterfall-load-more').click();
  const res = await next;
  console.log('C_TAB_ONE_LOAD=' + JSON.stringify({ status: res.status(), server: await res.json(), page: await read(one) }));
  assert.equal(res.status(), 200);
  assert.equal((await read(one)).items, 45);
  // 第一页签主动刷新：只替换自己（版本 +1），第二页签的快照仍可用
  const refreshed = one.waitForResponse((r) => r.url().endsWith('/api/waterfall/refresh'));
  await one.getByTestId('filter-lenient').click();
  const fresh = await (await refreshed).json();
  console.log('C_TAB_ONE_REFRESH=' + JSON.stringify({ viewId: fresh.viewId, version: fresh.version }));
  assert.equal(fresh.viewId, t1.viewId);
  assert.equal(fresh.version, t1.version + 1);
  // 第二页签「加载更多」仍 200（另一文档的快照没被替换）
  const next2 = two.waitForResponse((r) => r.url().includes('/api/waterfall/page?'));
  await two.getByTestId('waterfall-load-more').click();
  console.log('C_TAB_TWO_LOAD_AFTER=' + JSON.stringify({ status: (await next2).status(), page: await read(two) }));
  assert.equal((await read(two)).items, 45);
  // 同一文档旧版本 seek 仍 409（G122 不变）
  const stale = await one.evaluate(async (q) => {
    const r = await fetch('/api/waterfall/page?' + new URLSearchParams(q).toString());
    return { status: r.status, body: await r.json() };
  }, { viewId: t1.viewId, version: String(t1.version), page: '1' });
  console.log('C_SAME_DOC_OLD_VERSION=' + JSON.stringify(stale));
  assert.equal(stale.status, 409);
} finally { await browser.close(); await env.close(); }
