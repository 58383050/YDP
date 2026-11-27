// r14 一审增量探针 A：M2S10-01 删兜底后的真实契约与三种状态（真 Chrome + 真服务）
import { chromium } from 'file:///D:/program%20files/tools/codeg-YDP/node_modules/playwright/index.mjs';
import { startWaterfallEnv, seedWaterfall } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';

const out = (k, v) => console.log(k + '=' + JSON.stringify(v));
let failures = 0;
const check = (name, fn) => {
  try { fn(); console.log('RESULT ' + name + '=PASS'); }
  catch (e) { failures += 1; console.log('RESULT ' + name + '=FAIL ' + e.message); }
};

const SNAP = [
  '(function () {',
  '  var vm = document.querySelector(".waterfall-page").__vue__;',
  '  return {',
  '    wf: { viewId: vm.wf.viewId, version: vm.wf.version, page: vm.wf.page, strict: vm.wf.strict },',
  '    items: vm.items.length, pageCount: vm.pageCount, pageCountKnown: vm.pageCountKnown,',
  '    state: vm.state, refreshError: vm.refreshError, errorMessage: vm.errorMessage,',
  '  };',
  '})()',
].join('\n');

const READY = 'document.querySelector(".waterfall-page") && document.querySelector(".waterfall-page").__vue__ && document.querySelector(".waterfall-page").__vue__.state === "ready"';

const browser = await chromium.launch({ channel: 'chrome', headless: true });

// ---------- A：45 张 → 首屏 / 加载更多 / 跳页(replace) / 刷新 ----------
{
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env, { count: 45 });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const snap = () => page.evaluate(SNAP);
    const items = () => page.locator('[data-testid^="waterfall-item-"]');
    await page.goto(env.baseUrl);
    await page.waitForFunction(READY);
    const s0 = await snap();
    out('A_INITIAL', s0);
    await page.getByTestId('waterfall-load-more').click();
    await page.waitForFunction(() => document.querySelector('.waterfall-page').__vue__.items.length === 45);
    const s1 = await snap();
    out('A_LOAD_MORE', s1);
    const moreGone = await page.getByTestId('waterfall-load-more').count();
    out('A_LAST_PAGE_ENTRY', { loadMoreButtons: moreGone, cards: await items().count() });
    // 跳页＝replace 分支（M2 壳尚无跳页输入，M3 才接；此处调用同一 seekTo(append:false)）
    await page.evaluate(() => document.querySelector('.waterfall-page').__vue__.seekTo(1, { append: false }));
    await page.waitForFunction(() => document.querySelector('.waterfall-page').__vue__.page === 1 && document.querySelector('.waterfall-page').__vue__.items.length === 40);
    const s2 = await snap();
    out('A_JUMP', s2);
    await page.evaluate(() => document.querySelector('.waterfall-page').__vue__.refreshView());
    await page.waitForFunction((v) => document.querySelector('.waterfall-page').__vue__.wf.version > v, s2.wf.version);
    const s3 = await snap();
    out('A_REFRESH', s3);

    check('A_INITIAL_CONTRACT', () => {
      if (!(s0.items === 40 && s0.pageCount === 2 && s0.wf.page === 1 && s0.wf.version === 1)) throw new Error('initial=' + JSON.stringify(s0));
      if (typeof s0.wf.viewId !== 'string' || s0.wf.viewId === '') throw new Error('viewId=' + s0.wf.viewId);
    });
    check('A_LOAD_MORE_SAME_DOC', () => {
      if (!(s1.items === 45 && s1.wf.page === 2 && s1.pageCount === 2)) throw new Error('more=' + JSON.stringify(s1));
      if (!(s1.wf.version === s0.wf.version && s1.wf.viewId === s0.wf.viewId)) throw new Error('doc switched');
    });
    check('A_LAST_PAGE_NO_ENTRY', () => {
      if (moreGone !== 0) throw new Error('loadMore=' + moreGone);
      if (s1.wf.page !== s1.pageCount) throw new Error('page!=pageCount');
    });
    check('A_JUMP_REPLACE', () => {
      if (!(s2.items === 40 && s2.wf.page === 1 && s2.wf.viewId === s0.wf.viewId)) throw new Error('jump=' + JSON.stringify(s2));
    });
    check('A_REFRESH_VERSION_MONOTONIC', () => {
      if (!(s3.wf.version === s2.wf.version + 1 && s3.wf.viewId === s2.wf.viewId && s3.wf.page === 1)) throw new Error('refresh=' + JSON.stringify(s3));
    });

    // ---------- 失败路径 409：服务端版本被推进 → 加载更多拿 stale_view ----------
    const bumped = await fetch(env.baseUrl + '/api/waterfall/refresh', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ viewId: s3.wf.viewId }),
    }).then((r) => r.json());
    const before409 = await snap();
    await page.getByTestId('waterfall-load-more').click();
    await page.waitForFunction(() => document.querySelector('.waterfall-page').__vue__.refreshError !== '');
    const after409 = await snap();
    out('A_FAIL_409', { serverVersion: bumped.version, before: before409, after: after409 });
    check('A_FAIL_409_NO_WRITE', () => {
      if (!/HTTP 409/.test(after409.refreshError)) throw new Error('msg=' + after409.refreshError);
      if (after409.items !== before409.items) throw new Error('items ' + before409.items + '->' + after409.items);
      if (after409.pageCount !== before409.pageCount) throw new Error('pageCount changed');
      if (after409.wf.version !== before409.wf.version || after409.wf.page !== before409.wf.page) throw new Error('wf changed');
      if (after409.state !== 'ready') throw new Error('state=' + after409.state);
    });

    // ---------- 失败路径 500：刷新失败 → 旧页保留 ----------
    await page.route('**/api/waterfall/refresh', (route) => route.fulfill({ status: 500, body: 'refresh-down' }));
    const before500 = await snap();
    await page.evaluate(() => document.querySelector('.waterfall-page').__vue__.refreshView());
    await page.waitForFunction(() => /HTTP 500/.test(document.querySelector('.waterfall-page').__vue__.refreshError));
    const after500 = await snap();
    out('A_FAIL_500', { before: before500, after: after500 });
    check('A_FAIL_500_NO_WRITE', () => {
      if (after500.items !== before500.items) throw new Error('items changed');
      if (after500.pageCount !== before500.pageCount) throw new Error('pageCount changed');
      if (after500.wf.version !== before500.wf.version) throw new Error('version changed');
      if (after500.state !== 'ready') throw new Error('state=' + after500.state);
    });
    await page.close();
  } finally { await env.close(); }
}

// ---------- B：空列表（0 张）→ items=[] / pageCount=1 / page=1 ----------
{
  const env = await startWaterfallEnv();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(env.baseUrl);
    await page.waitForFunction(READY);
    const s = await page.evaluate(SNAP);
    const emptyVisible = await page.getByTestId('waterfall-empty').count();
    out('B_EMPTY', { ...s, emptyState: emptyVisible });
    check('B_EMPTY_CONTRACT', () => {
      if (!(s.items === 0 && s.pageCount === 1 && s.wf.page === 1 && s.wf.version === 1)) throw new Error('empty=' + JSON.stringify(s));
      if (typeof s.wf.viewId !== 'string') throw new Error('viewId');
      if (emptyVisible !== 1) throw new Error('emptyState=' + emptyVisible);
    });
    await page.close();
  } finally { await env.close(); }
}

// ---------- C：首屏 GET 500 → 不写半截视图（wf 仍是启动初值） ----------
{
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env, { count: 45 });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.route('**/api/waterfall?*', (route) => route.fulfill({ status: 500, body: 'boot-down' }));
    await page.goto(env.baseUrl);
    await page.waitForFunction(() => document.querySelector('.waterfall-page').__vue__.state === 'error');
    const s = await page.evaluate(SNAP);
    const anchor = await fetch(env.baseUrl + '/api/ui-prefs/waterfall_anchor').then((r) => r.json());
    out('C_BOOT_500', { ...s, anchorPref: anchor.value });
    check('C_BOOT_500_NO_HALF_STATE', () => {
      if (!(s.items === 0 && s.pageCount === 0 && s.wf.viewId === null && s.wf.version === 0 && s.wf.page === 1)) throw new Error(JSON.stringify(s));
      if (!/HTTP 500/.test(s.errorMessage)) throw new Error('msg=' + s.errorMessage);
      if (anchor.value !== null) throw new Error('anchor=' + anchor.value);
    });
    await page.close();
  } finally { await env.close(); }
}

// ---------- D：首屏在途时 store 仍是启动初值（setWaterfallView 未被提前调用） ----------
{
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env, { count: 45 });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.route('**/api/waterfall?*', async (route) => {
      await new Promise((r) => setTimeout(r, 900));
      await route.continue();
    });
    await page.goto(env.baseUrl, { waitUntil: 'commit' });
    await page.waitForSelector('.waterfall-page');
    await page.waitForTimeout(200);
    const s = await page.evaluate(SNAP);
    out('D_IN_FLIGHT', s);
    check('D_STORE_INITIAL_BEFORE_COMMIT', () => {
      if (s.state !== 'loading') throw new Error('state=' + s.state);
      if (!(s.wf.viewId === null && s.wf.version === 0 && s.wf.page === 1 && s.wf.strict === '')) throw new Error('wf=' + JSON.stringify(s.wf));
    });
    await page.waitForFunction(READY);
    const s2 = await page.evaluate(SNAP);
    out('D_AFTER_COMMIT', s2);
    check('D_COMMIT_WRITES_ONCE', () => {
      if (!(s2.wf.version === 1 && s2.wf.page === 1 && typeof s2.wf.viewId === 'string' && s2.items === 40)) throw new Error(JSON.stringify(s2));
    });
    await page.close();
  } finally { await env.close(); }
}

await browser.close();
console.log('');
console.log('R14A_FAILURES=' + failures);
process.exit(failures === 0 ? 0 : 1);
