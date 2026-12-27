// B12 M1 F-03：PF-085 图片跨图切换与返回位置。真浏览器滚到可见卡→开预览→切下一张
// →关闭，断言详情作品 ID真的前进且关闭后回到瀑布流、滚动位置保持。
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startWaterfallEnv, seedWaterfall, PNG_2PX } from '../../e2e/fixtures/waterfall-env.js';

test('913 预览跨图切换后关闭，仍回到瀑布流原滚动位置', async (t) => {
  const env = await startWaterfallEnv();
  const ids = await seedWaterfall(env, { count: 20 });
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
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
  await page.waitForFunction(() => document.documentElement.scrollHeight >= 1200);
  await page.evaluate(() => window.scrollTo(0, 600));
  assert.equal(await page.evaluate(() => window.scrollY), 600);

  const point = await page.evaluate(() => {
    const cover = [...document.querySelectorAll('[data-testid="card-cover"]')].find((el) => {
      const rect = el.getBoundingClientRect();
      return rect.top > 80 && rect.bottom < window.innerHeight - 80 && rect.width > 0;
    });
    if (!cover) return null;
    const rect = cover.getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  });
  assert.ok(point, '滚动后没有可见卡片可打开预览');
  await page.mouse.click(point.x, point.y);

  await page.getByTestId('preview-dialog').waitFor({ state: 'visible' });
  const before = (await page.getByTestId('preview-post-id').textContent()).trim();
  await page.getByTestId('preview-next').click();
  await page.waitForFunction((prior) => {
    const el = document.querySelector('[data-testid="preview-post-id"]');
    return el && el.textContent.trim() !== prior;
  }, before);
  const after = (await page.getByTestId('preview-post-id').textContent()).trim();
  assert.notEqual(after, before, '下一张必须真实改变详情作品 ID');

  await page.getByTestId('preview-close').click();
  await page.getByTestId('preview-dialog').waitFor({ state: 'detached' });
  await page.getByTestId('waterfall-masonry').waitFor({ state: 'visible' });
  assert.equal(await page.evaluate(() => window.scrollY), 600);
  assert.ok(ids.workIds.length > 0);
});
