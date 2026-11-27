// B04 M5 整改 r7b / R3-B01：进度面低频来源「当前标题」的滚动显隐（seq331/332 保留局部义务，G304[2]）。
// 与主来源标题同一语义：只在它是当前展开来源时绑定右栏滚动容器，下滚隐藏、上滚立即重现、
// 页顶可见；各来源互不影响。行为级断言直接读 DOM class，不用 VNode/SFC 探针。
import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes } from './_task-payload.js';

const BASE = 'http://127.0.0.1:15199';
const scrollTo = (page, testId, top) => page.getByTestId(testId).evaluate((el, y) => {
  el.scrollTop = y;
}, top);

test.beforeEach(async ({ page }) => {
  await installTaskRoutes(page);
  // 压低视口让右栏真实溢出（滚动断言才有意义；载荷仍由 _task-payload.js 唯一提供）。
  await page.setViewportSize({ width: 1280, height: 360 });
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
});

test('G304[2] R7B-B01 低频来源当前标题随右栏下滚隐藏、上滚立即重现、各来源互不影响', async ({ page }) => {
  // 任务 3 有真实低频来源 K/Q（_task-payload.js 唯一载荷）。
  await page.getByTestId('task-filter').selectOption('all');
  await page.locator('[data-testid="task-row"][data-task-id="3"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #3');
  await page.getByTestId('task-group-head-progress').click();

  const osg = page.getByTestId('task-source-progress').getByTestId('other-sources');
  await osg.getByTestId('other-sources-header').click();
  const kRow = osg.locator('[data-source="K"]').getByTestId('other-source-row');
  const qRow = osg.locator('[data-source="Q"]').getByTestId('other-source-row');
  // 展开低频来源 K，使其成为「当前展开来源」（单一权威仍是 TaskSourceProgress.expandedKey）。
  await kRow.click();
  await expect(kRow).toHaveAttribute('aria-expanded', 'true');
  await expect(osg.locator('[data-source="K"]').getByTestId('other-source-detail')).toHaveCount(1);

  const maxTop = await page.getByTestId('task-detail-scroll').evaluate((el) => el.scrollHeight - el.clientHeight);
  expect(maxTop).toBeGreaterThan(40); // 真实可滚，不靠容器宽冒充
  const down = Math.min(200, maxTop);
  await scrollTo(page, 'task-detail-scroll', down);
  // 当前来源 K 标题获得 sv-hidden；非当前来源 Q 不受牵连（各来源互不影响）。
  await expect(kRow).toHaveClass(/sv-hidden/);
  await expect(qRow).not.toHaveClass(/sv-hidden/);
  // 上滑立即重现；回到页顶正常可见。
  await scrollTo(page, 'task-detail-scroll', Math.max(0, down - 40));
  await expect(kRow).not.toHaveClass(/sv-hidden/);
  await scrollTo(page, 'task-detail-scroll', 0);
  await expect(kRow).not.toHaveClass(/sv-hidden/);
});
