// B12 M1 F-03：PF-060 详情页顺时针 90°。真浏览器打开真预览，观测可见图像 style 从 0°
// 变为 90°、再到 180°；断言的是可见面前后差，不读源码正则。
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startWaterfallEnv, seedWaterfall, PNG_2PX } from '../../e2e/fixtures/waterfall-env.js';

test('888 详情页旋转按钮令可见图像顺时针 +90°（两次累计到 180°）', async (t) => {
  const env = await startWaterfallEnv();
  const ids = await seedWaterfall(env, { count: 3 });
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  t.after(async () => {
    await browser.close();
    await env.close();
  });

  await page.route('**/api/preview/hd/**', (route) => route.fulfill({
    status: 200,
    contentType: 'image/png',
    body: PNG_2PX,
  }));
  await page.goto(env.baseUrl);
  await page.getByTestId('waterfall-masonry').waitFor({ state: 'visible' });
  await page.locator(`[data-testid="waterfall-item-${ids.workIds[0]}"]`).getByTestId('card-cover').click();
  await page.getByTestId('preview-dialog').waitFor({ state: 'visible' });
  const image = page.getByTestId('preview-image');
  await image.waitFor({ state: 'visible' });

  const angleOf = () => image.evaluate((el) => {
    const matched = /rotate\((-?\d+)deg\)/.exec(el.style.transform);
    return matched ? Number(matched[1]) : null;
  });
  assert.equal(await angleOf(), 0);
  await page.getByTestId('preview-rotate').click();
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="preview-image"]');
    return /rotate\(90deg\)/.test(el?.style.transform ?? '');
  });
  assert.equal(await angleOf(), 90);
  await page.getByTestId('preview-rotate').click();
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="preview-image"]');
    return /rotate\(180deg\)/.test(el?.style.transform ?? '');
  });
  assert.equal(await angleOf(), 180);
});
