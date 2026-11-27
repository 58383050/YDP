// B04 M4 任务内页滚动边界（274/277 全量筛选恢复、290 切换来源后旧标题回显、
// 275/290 右栏已滚动时切换来源后的首次上滑）。
// 与 task-scroll.spec.js（286/280/275/274 主路径）同属滚动族，按功能边界独立成文件；
// 载荷仍由 _task-payload.js 唯一提供，未建第二套夹具。
// 分工：指令内部语义（含「基线在 DOM 更新结束后采」的钳位时序）由
// tests/unit/web/scroll-visibility.test.js 覆盖；本文件覆盖真实点击/滚动路径。
import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes, taskList } from './_task-payload.js';

const BASE = 'http://127.0.0.1:15199';
const scrollTo = (page, testId, top) => page.getByTestId(testId).evaluate((el, y) => {
  el.scrollTop = y;
}, top);
const scrollTopOf = (page, testId) => page.getByTestId(testId).evaluate((el) => el.scrollTop);

async function openTasks(page) {
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
}

async function openTaskWithProgress(page) {
  await openTasks(page);
  await page.getByTestId('task-row').first().click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  await page.getByTestId('task-group-head-progress').click();
  await expect(page.getByTestId('task-source-head-Y')).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  // 两栏高度＝视口可用高度；压低视口让左栏与右栏都真实溢出。
  await page.setViewportSize({ width: 1280, height: 480 });
});

test('274/277 E09 全量筛选有记录时左栏立即恢复，后续刷新不把位置拉回', async ({ page }) => {
  const base = taskList();
  // 50 条全量记录，默认集合为空（筛「全部」时左栏实际有可滚动记录）。
  const rows = Array.from({ length: 50 }, (_, i) => ({
    ...base.tasks[0], id: 200 + i, artistId: 300 + i, artistName: `全${i}`, roundId: 60 + i,
  }));
  let withDefault = false;
  await installTaskRoutes(page);
  // 后注册的路由优先：列表出口按 withDefault 切换默认集合是否已有新任务。
  await page.route('**/api/dashboard/tasks', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ ...base, tasks: withDefault ? [base.tasks[0]] : [], allTasks: rows }),
  }));

  await openTasks(page);
  await page.getByTestId('task-filter').selectOption('all');
  await expect(page.getByTestId('task-row')).toHaveCount(50);
  // 页签随下滑隐藏，先下滑再上滑 1px 让它可点（275 同一口径），离页位置＝239。
  await scrollTo(page, 'task-list-scroll', 300);
  await scrollTo(page, 'task-list-scroll', 239);
  await expect(page.getByTestId('dashboard-tabs')).not.toHaveClass(/sv-hidden/);

  // 离页再回：恢复依据＝当前渲染的 50 行（不是空的默认集合）。
  await page.getByTestId('dashboard-tab-ports').click();
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-row')).toHaveCount(50);
  await expect(page.getByTestId('task-list-scroll')).toHaveJSProperty('scrollTop', 239);

  // 用户继续滚到 500；默认集合此时新增一条（触发一次真实重取），位置不得被旧待恢复值拉回。
  await scrollTo(page, 'task-list-scroll', 500);
  withDefault = true;
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByTestId('task-list-scroll')).toHaveJSProperty('scrollTop', 500);
});

test('290 E04 切换来源后旧来源标题回到可见可点，不保留半隐藏态', async ({ page }) => {
  await installTaskRoutes(page);
  await openTaskWithProgress(page);
  await expect(page.getByTestId('task-source-head-Y')).toHaveAttribute('aria-expanded', 'true');
  await scrollTo(page, 'task-detail-scroll', 240);
  await expect(page.getByTestId('task-source-head-Y')).toHaveClass(/sv-hidden/);
  // P 未展开 → 从未隐藏，可直接点开；旧 Y 标题必须随之回到可见可点。
  await page.getByTestId('task-source-head-P').click();
  await expect(page.getByTestId('task-source-head-P')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByTestId('task-source-head-Y')).not.toHaveClass(/sv-hidden/);
  await expect(page.getByTestId('task-source-head-Y')).toHaveCSS('pointer-events', 'auto');
  // 旧标题仍可作为折叠/展开入口：点它重新展开 Y。
  await page.getByTestId('task-source-head-Y').click();
  await expect(page.getByTestId('task-source-head-Y')).toHaveAttribute('aria-expanded', 'true');
  // 再上滑不得把旧标题重新藏起来：先滚到非零位置并确认真的滚动了（否则断言恒真），再上滑。
  await scrollTo(page, 'task-detail-scroll', 200);
  await expect(page.getByTestId('task-source-head-Y')).toHaveClass(/sv-hidden/);
  const top = await scrollTopOf(page, 'task-detail-scroll');
  expect(top).toBeGreaterThan(40);
  await scrollTo(page, 'task-detail-scroll', top - 40);
  expect(await scrollTopOf(page, 'task-detail-scroll')).toBe(top - 40); // 上滑真发生
  await expect(page.getByTestId('task-source-head-Y')).not.toHaveClass(/sv-hidden/);
});

test('275/290 E03 右栏已滚动时切换来源，第一次上滑不隐藏当前来源标题', async ({ page }) => {
  await installTaskRoutes(page);
  await openTaskWithProgress(page);
  // 右栏先处于非零位置并下滑（Y 标题按 275 隐藏）。
  await scrollTo(page, 'task-detail-scroll', 300);
  await expect(page.getByTestId('task-source-head-Y')).toHaveClass(/sv-hidden/);
  // 切到 P：attach 发生在本次 patch 中途，容器 scrollTop 会被瞬时钳位——
  // 基线必须采于 patch 结束之后，否则用户接下来的第一次上滑会被判成下滑。
  await page.getByTestId('task-source-head-P').click();
  await expect(page.getByTestId('task-source-head-P')).toHaveAttribute('aria-expanded', 'true');
  const top = await scrollTopOf(page, 'task-detail-scroll');
  expect(top).toBeGreaterThan(60); // 守卫：确保随后真的能上滑（不能靠钳位后的 0 位置空转）
  await scrollTo(page, 'task-detail-scroll', top - 60);
  expect(await scrollTopOf(page, 'task-detail-scroll')).toBe(top - 60); // 上滑真发生
  await expect(page.getByTestId('task-source-head-P')).not.toHaveClass(/sv-hidden/);
});
