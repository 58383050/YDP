// B05 M5 e2e：右键设置 DPY 历史标记点，确认前不生效（seq 752/754，GM-040/046）。
// 夹具＝waterfall-env（进程内真实服务＋真实库＋dist/web），确认框取消路径不触账号提供方。
import { test, expect } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

let env;

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  await seedWaterfall(env, { count: 6 });
});

test.afterAll(async () => {
  await env.close();
});

test('752/754 右键设置 DPY 历史标记点，确认后才生效', async ({ page }) => {
  const markRequests = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/waterfall/dpy/mark')) markRequests.push(request.method());
  });
  await page.goto(env.baseUrl);
  const firstCard = page.locator('[data-testid="waterfall-card"]').first();
  await firstCard.click({ button: 'right' });
  await page.getByTestId('context-menu').waitFor();
  await page.getByTestId('menu-mark-dpy').click();
  await page.getByTestId('dpy-confirm-dialog').waitFor();
  // 确认前不生效（754：更新前需用户确认）——取消即关闭且不落账。
  await page.getByTestId('dpy-confirm-cancel').click();
  await expect(page.getByTestId('dpy-confirm-dialog')).toHaveCount(0);
  expect(markRequests).toEqual([]);
});
