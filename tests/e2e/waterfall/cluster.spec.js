// B05 M5 与 R-16：相似簇默认展开、成员连续，只显示本组数量。
import { test, expect, shot } from '../fixtures/proof.js';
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

test('677/682 R-16 簇默认展开且连续，封面右上只显示本组数量', async ({ page }, testInfo) => {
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

  const counts = clusterItems.getByTestId('cluster-badge');
  await expect(counts).toHaveText(['3', '3', '3']);
  await expect(counts.first()).toHaveCSS('bottom', '0px');
  await expect(counts.first()).toHaveCSS('right', '0px');
  await expect(page.locator('[data-cluster]:not([data-cluster="true"])').getByTestId('cluster-badge')).toHaveCount(0);
  await expect(page.getByTestId('cluster-toggle')).toHaveCount(0);
  await expect(page.getByText(/对照\s*[·・]/)).toHaveCount(0);
  await shot(testInfo, page, 'cluster-count', { fullPage: false });
});
