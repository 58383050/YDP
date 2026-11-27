import { chromium } from 'file:///D:/program%20files/tools/codeg-YDP/node_modules/playwright/index.mjs';
import { startWaterfallEnv, seedWaterfall } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';
const env = await startWaterfallEnv();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  await seedWaterfall(env);
  const page = await browser.newPage();
  await page.goto(env.baseUrl);
  await page.waitForFunction(() => document.querySelector('.waterfall-page')?.__vue__?.items.length === 12);
  // DOM 嵌套：封面元素的子节点数（冻结原件里 type/wh/actions 是 posts-image-card 的兄弟，不是封面的子节点）
  const dom = await page.evaluate(() => {
    const cover = document.querySelector('[data-testid="card-cover"]');
    const card = document.querySelector('[data-testid="waterfall-card"]');
    return {
      coverTag: cover.tagName,
      coverChildren: [...cover.children].map((el) => el.className || el.tagName),
      cardChildren: [...card.children].map((el) => el.className || el.tagName),
      typeInsideCover: !!cover.querySelector('[data-testid="card-source"]'),
    };
  });
  console.log('D_DOM=' + JSON.stringify(dom));
  await page.getByTestId('filter-blacklist').click();
  await page.getByTestId('blacklist-input').waitFor();
  let puts = 0;
  const abortOnce = { done: false };
  await page.route('**/api/ui-prefs/waterfall_blacklist', async (route) => {
    if (route.request().method() !== 'PUT') { await route.continue(); return; }
    puts += 1;
    if (!abortOnce.done) { abortOnce.done = true; await route.abort('failed'); return; } // 第一次写入：网络失败
    const response = await route.fetch();
    await route.fulfill({ response });
  });
  await page.getByTestId('blacklist-input').fill('touhou');
  await page.getByTestId('blacklist-add').click();
  await page.waitForTimeout(600);
  const afterFail = {
    puts,
    chips: await page.getByTestId('blacklist-chip').count(),
    message: await page.getByTestId('blacklist-message').count(),
    msgText: await page.getByTestId('blacklist-message').count() ? await page.getByTestId('blacklist-message').innerText() : null,
  };
  console.log('D_AFTER_FAILED_WRITE=' + JSON.stringify(afterFail));
  // 第二次编辑：串行链是否仍活着（应再发一次 PUT）
  await page.getByTestId('blacklist-input').fill('hakurei');
  await page.getByTestId('blacklist-add').click();
  await page.waitForTimeout(800);
  const pref = await (await page.request.get(env.baseUrl + '/api/ui-prefs/waterfall_blacklist')).json();
  console.log('D_AFTER_SECOND_EDIT=' + JSON.stringify({ puts, stored: pref.value, chips: await page.getByTestId('blacklist-chip').count() }));
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.waitForTimeout(200);
  console.log('D_PAGE_ERRORS=' + JSON.stringify(errs));
} finally { await browser.close(); await env.close(); }
