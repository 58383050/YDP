import { chromium } from 'file:///D:/program%20files/tools/codeg-YDP/node_modules/playwright/index.mjs';
import { startWaterfallEnv, seedWaterfall } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';
const env = await startWaterfallEnv();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  await seedWaterfall(env);
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.request.put(env.baseUrl + '/api/ui-prefs/waterfall_blacklist', { data: { value: [] } });
  await page.goto(env.baseUrl);
  await page.getByTestId('filter-blacklist').click();
  let puts = 0;
  let mode = 'abort';
  await page.route('**/api/ui-prefs/waterfall_blacklist', async (route) => {
    if (route.request().method() !== 'PUT') { await route.continue(); return; }
    puts += 1;
    if (mode === 'abort' && puts === 1) { await route.abort('failed'); return; }
    if (mode === 'http' && puts === 3) { await route.fulfill({ status: 500, body: 'down' }); return; }
    await route.continue();
  });
  await page.getByTestId('blacklist-input').fill('touhou');
  await page.getByTestId('blacklist-add').click();
  await page.waitForTimeout(400);
  const afterFail = {
    puts,
    message: await page.getByTestId('blacklist-message').count() ? await page.getByTestId('blacklist-message').innerText() : null,
    chips: await page.getByTestId('blacklist-chip').count(),
  };
  console.log('B_AFTER_NET_FAIL=' + JSON.stringify(afterFail));
  await page.getByTestId('blacklist-input').fill('hakurei');
  await page.getByTestId('blacklist-add').click();
  await page.waitForTimeout(600);
  const pref1 = await (await page.request.get(env.baseUrl + '/api/ui-prefs/waterfall_blacklist')).json();
  console.log('B_AFTER_SECOND_EDIT=' + JSON.stringify({ puts, stored: pref1.value, chips: await page.getByTestId('blacklist-chip').count() }));
  // HTTP 500 分支：提示必须是「保存失败（HTTP 500）」且链继续
  mode = 'http';
  await page.getByTestId('blacklist-input').fill('marisa');
  await page.getByTestId('blacklist-add').click();
  await page.waitForTimeout(400);
  const httpMsg = await page.getByTestId('blacklist-message').count() ? await page.getByTestId('blacklist-message').innerText() : null;
  await page.getByTestId('blacklist-input').fill('sakuya');
  await page.getByTestId('blacklist-add').click();
  await page.waitForTimeout(600);
  const pref2 = await (await page.request.get(env.baseUrl + '/api/ui-prefs/waterfall_blacklist')).json();
  console.log('B_HTTP_BRANCH=' + JSON.stringify({ puts, httpMsg, stored: pref2.value, chips: await page.getByTestId('blacklist-chip').count() }));
  console.log('B_PAGE_ERRORS=' + JSON.stringify(errs));
} finally { await browser.close(); await env.close(); }
