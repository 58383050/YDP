// r14 E04：真浏览器，首屏 GET /api/waterfall 返 500 → 必须 error 态、不提交 []/0、不写锚点
import { chromium } from 'file:///D:/program%20files/tools/codeg-YDP/node_modules/playwright/index.mjs';
import { startWaterfallEnv, seedWaterfall } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';

const env = await startWaterfallEnv();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
let fails = 0;
try {
  await seedWaterfall(env);
  const readPref = async () => {
    const r = await fetch(env.baseUrl + '/api/ui-prefs/waterfall_anchor');
    return (await r.json()).value;
  };

  // ---- 控制组：正常首屏 ----
  const p1 = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await p1.goto(env.baseUrl);
  await p1.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.state === 'ready');
  const control = await p1.evaluate(() => {
    const vm = document.querySelector('.waterfall-page').__vue__;
    const wf = vm.wf;
    return { state: vm.state, items: vm.items.length, pageCount: vm.pageCount, pageCountKnown: vm.pageCountKnown, viewId: wf.viewId, version: wf.version, page: wf.page, errorMessage: vm.errorMessage, refreshError: vm.refreshError };
  });
  console.log('E04_CONTROL=' + JSON.stringify(control));
  await p1.close();

  // 清空锚点，使「失败页未写锚点」可证伪（否则旧值 "1" 与写入值相同）
  await fetch(env.baseUrl + '/api/ui-prefs/waterfall_anchor', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ value: '' }),
  });
  const anchorBefore = await readPref();

  // ---- 实验组：首屏 GET 500 ----
  const p2 = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  let intercepted = 0;
  await p2.route('**/api/waterfall?**', async (route) => {
    intercepted += 1;
    await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'boom' }) });
  });
  await p2.goto(env.baseUrl);
  await p2.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.state !== 'loading');
  const after = await p2.evaluate(() => {
    const vm = document.querySelector('.waterfall-page').__vue__;
    const wf = vm.wf;
    return {
      state: vm.state,
      errorMessage: vm.errorMessage,
      refreshError: vm.refreshError,
      items: vm.items.length,
      pageCount: vm.pageCount,
      pageCountKnown: vm.pageCountKnown,
      wf: { viewId: wf.viewId, version: wf.version, page: wf.page },
      cards: document.querySelectorAll('[data-testid="waterfall-card"]').length,
      emptyState: !!document.querySelector('[data-testid="waterfall-empty"]'),
      errorText: (document.querySelector('.waterfall-page__state')?.textContent || '').trim(),
    };
  });
  console.log('E04_INTERCEPTED=' + intercepted);
  console.log('E04_FAILURE=' + JSON.stringify(after));
  const anchorAfter = await readPref();
  console.log('E04_ANCHOR=' + JSON.stringify({ before: anchorBefore, after: anchorAfter }));

  const checks = [
    ['state error', after.state === 'error'],
    ['items not committed', after.items === 0 && after.cards === 0],
    ['pageCount not committed', after.pageCount === 0],
    ['wf untouched', after.wf.viewId === null && after.wf.version === 0 && after.wf.page === 1],
    ['no empty-success frame', after.emptyState === false],
    ['error text from existing handler', /HTTP 500/.test(after.errorMessage) && /HTTP 500/.test(after.errorText)],
    ['anchor not written', anchorAfter === anchorBefore],
    ['control is ready', control.state === 'ready' && control.items === 12],
  ];
  for (const [name, ok] of checks) {
    console.log(`E04_CHECK ${name}=${ok ? 'PASS' : 'FAIL'}`);
    if (!ok) fails += 1;
  }
  await p2.close();
} finally {
  await browser.close();
  await env.close();
}
console.log(`E04_RESULT=${fails === 0 ? 'PASS' : 'FAIL/' + fails}`);
process.exit(fails === 0 ? 0 : 1);
