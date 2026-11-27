// M2S10-01 补充探针：首屏取数失败仍走既有失败处理——不靠 []/0/1 修成成功画面，也不写半截视图。
// 运行：在仓根执行 node D:/tmp/m2s10-01-failure.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('@playwright/test');
const { startWaterfallEnv, seedWaterfall } = await import(
  pathToFileURL(path.join(process.cwd(), 'tests/e2e/fixtures/waterfall-env.js')).href
);

const env = await startWaterfallEnv();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  await seedWaterfall(env, { count: 45 });
  const page = await browser.newPage();
  await page.route('**/api/waterfall?*', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }));
  const first = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/waterfall');
  await page.goto(env.baseUrl);
  const status = (await first).status();
  await page.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.state === 'error');
  const observed = await page.evaluate(() => {
    const vm = document.querySelector('.waterfall-page').__vue__;
    return {
      state: vm.state,
      items: vm.items.length,
      pageCount: vm.pageCount,
      viewId: vm.wf.viewId,
      version: vm.wf.version,
      page: vm.wf.page,
      errorText: (document.querySelector('[data-testid="waterfall-error"]')?.textContent ?? '').trim(),
    };
  });
  const anchor = (await (await page.request.get(env.baseUrl + '/api/ui-prefs/waterfall_anchor')).json()).value;
  console.log('FAILURE_PATH=' + JSON.stringify({ status, ...observed, anchorPref: anchor }));
  assert.equal(status, 500);
  assert.equal(observed.state, 'error');
  assert.equal(observed.items, 0);
  assert.equal(observed.pageCount, 0);
  assert.equal(observed.viewId, null);
  assert.equal(observed.version, 0);
  assert.equal(observed.page, 1);
  assert.ok(observed.errorText.includes('HTTP 500'), observed.errorText);
  assert.equal(anchor, null); // 失败不写锚点：没有半截视图落到持久面
  console.log('M2S10_01_FAILURE_PATH: PASS');
} finally {
  await browser.close();
  await env.close();
}
