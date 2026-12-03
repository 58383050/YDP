// B05 M5 e2e：封面供货未就位时不构造相似域——进入瀑布流照常出卡，且不启动相似轮
// （seq 683，GM-300）。夹具与组合根同型：coverProvider=null → similarity.runner=null。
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

test('683 封面未就位：瀑布流照常渲染，不启动相似轮', async ({ page }) => {
  const similarityRequests = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/waterfall/similarity/')) similarityRequests.push(request.method());
  });
  await page.goto(env.baseUrl);
  await expect(page.locator('[data-testid="waterfall-card"]')).toHaveCount(6);
  expect(similarityRequests.filter((method) => method !== 'GET')).toEqual([]);
  expect(env.db.prepare('SELECT COUNT(*) AS count FROM similarity_round').get().count).toBe(0);
});
