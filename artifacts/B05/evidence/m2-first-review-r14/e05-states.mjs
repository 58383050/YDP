// r14 E05 补充：删兜底后三种真实状态（空列表／首屏／末页）与 store 初始态
import { chromium } from 'file:///D:/program%20files/tools/codeg-YDP/node_modules/playwright/index.mjs';
import { startWaterfallEnv, seedWaterfall } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
let fails = 0;
const check = (n, ok, d) => { console.log(`E05S_CHECK ${n}=${ok ? 'PASS' : 'FAIL'} ${d ?? ''}`); if (!ok) fails += 1; };

// A) 空列表（0 已发布）
{
  const env = await startWaterfallEnv();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(env.baseUrl);
    await page.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.state === 'ready');
    const s = await page.evaluate(() => {
      const vm = document.querySelector('.waterfall-page').__vue__;
      return {
        state: vm.state, items: vm.items.length, pageCount: vm.pageCount, pageCountKnown: vm.pageCountKnown,
        wf: { viewId: vm.wf.viewId, version: vm.wf.version, page: vm.wf.page },
        emptyVisible: !!document.querySelector('[data-testid="waterfall-empty"]'),
        moreVisible: !!document.querySelector('[data-testid="waterfall-load-more"]'),
        emptyText: (document.querySelector('[data-testid="waterfall-empty"]')?.textContent || '').trim(),
      };
    });
    console.log('E05S_EMPTY=' + JSON.stringify(s));
    check('empty-items', s.items === 0);
    check('empty-pageCount-1', s.pageCount === 1 && s.pageCountKnown === true);
    check('empty-state-visible', s.emptyVisible && s.emptyText.length > 0);
    check('empty-no-load-more', s.moreVisible === false);
    check('empty-wf-committed', s.wf.viewId !== null && s.wf.version === 1 && s.wf.page === 1);
    await page.close();
  } finally { await env.close(); }
}

// B) 首屏 12 张（单页）
{
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env);
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(env.baseUrl);
    await page.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.state === 'ready');
    const s = await page.evaluate(() => {
      const vm = document.querySelector('.waterfall-page').__vue__;
      return {
        state: vm.state, items: vm.items.length, pageCount: vm.pageCount, cards: document.querySelectorAll('[data-testid^="waterfall-item-"]').length,
        more: !!document.querySelector('[data-testid="waterfall-load-more"]'),
        wf: { viewId: vm.wf.viewId, version: vm.wf.version, page: vm.wf.page },
      };
    });
    console.log('E05S_INITIAL=' + JSON.stringify(s));
    check('initial-12', s.items === 12 && s.cards === 12);
    check('initial-pageCount-1', s.pageCount === 1);
    check('initial-no-load-more', s.more === false);
    check('initial-wf-committed', s.wf.viewId !== null && s.wf.version === 1 && s.wf.page === 1);
    await page.close();
  } finally { await env.close(); }
}

// C) 末页（45 张 → 加载更多后 page===pageCount，入口消失）
{
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env, { count: 45 });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(env.baseUrl);
    await page.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.state === 'ready');
    const before = await page.evaluate(() => {
      const vm = document.querySelector('.waterfall-page').__vue__;
      return { items: vm.items.length, pageCount: vm.pageCount, page: vm.wf.page, more: !!document.querySelector('[data-testid="waterfall-load-more"]') };
    });
    await page.getByTestId('waterfall-load-more').click();
    await page.waitForFunction(() => document.querySelector('.waterfall-page').__vue__.items.length === 45);
    const after = await page.evaluate(() => {
      const vm = document.querySelector('.waterfall-page').__vue__;
      return { items: vm.items.length, pageCount: vm.pageCount, page: vm.wf.page, more: !!document.querySelector('[data-testid="waterfall-load-more"]'), version: vm.wf.version };
    });
    console.log('E05S_LAST_BEFORE=' + JSON.stringify(before));
    console.log('E05S_LAST_AFTER=' + JSON.stringify(after));
    check('last-before-40', before.items === 40 && before.page === 1 && before.more === true);
    check('last-after-45', after.items === 45 && after.page === 2 && after.pageCount === 2);
    check('last-no-load-more', after.more === false);
    check('last-same-version', after.version === 1);
    await page.close();
  } finally { await env.close(); }
}

await browser.close();
console.log(`E05S_RESULT=${fails === 0 ? 'PASS' : 'FAIL/' + fails}`);
process.exit(fails === 0 ? 0 : 1);
