// B05 M5 e2e：相似簇默认展开、成员连续、无折叠开关与组别标记（seq 677/682，GM-032/136）。
import { test, expect } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

let env;
let clusteredWorkIds;

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  const ids = await seedWaterfall(env, { count: 6 });
  clusteredWorkIds = ids.workIds.slice(1, 4); // 3 张落入同一簇（不取首尾，验证块内连续）
  env.seed.cluster({ artistId: ids.artistId, workIds: clusteredWorkIds });
});

test.afterAll(async () => {
  await env.close();
});

test('677/682 簇默认展开：成员连续渲染，无折叠开关、无组别徽标', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.waitForSelector('[data-testid^="waterfall-item-"]');

  const clusterItems = page.locator('[data-testid^="waterfall-item-"][data-cluster="true"]');
  await expect(clusterItems).toHaveCount(clusteredWorkIds.length);

  // 默认展开＝成员卡片无需任何交互即可见，且在文档序中连续成块。
  for (const workId of clusteredWorkIds) {
    await expect(page.getByTestId(`waterfall-item-${workId}`).getByTestId('waterfall-card')).toBeVisible();
  }
  const orderedWorkIds = await page
    .locator('[data-testid^="waterfall-item-"]')
    .evaluateAll((els) => els.map((el) => el.getAttribute('data-work-id')));
  const positions = clusteredWorkIds.map((workId) => orderedWorkIds.indexOf(String(workId)));
  expect(positions.every((position) => position >= 0)).toBe(true);
  expect(positions[positions.length - 1] - positions[0]).toBe(clusteredWorkIds.length - 1);

  // GM-136：不额外加组别标记；GM-032：不设折叠/展开控件。
  await expect(page.locator('[data-testid="cluster-badge"], [data-testid="cluster-toggle"]')).toHaveCount(0);
});
