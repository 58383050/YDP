// B04 M4 任务身份绑定子族（272/278/288 的 E01 反例路径：改选任务后旧详情不得冒充当前）。
// 与 task-page.spec.js（结构/交互）、task-sup.spec.js（SUP 专项）同属任务页 UI 族，按功能边界
// 独立成文件；载荷仍由 _task-payload.js 唯一提供。
import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes, taskDetail } from './_task-payload.js';

const BASE = 'http://127.0.0.1:15199';

test.beforeEach(async ({ page }) => {
  await installTaskRoutes(page);
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
});

test('272/278 过期响应不覆盖后来的选择：先发的旧任务响应后到即丢弃', async ({ page }) => {
  // 任务 1 的详情慢返回（后登记的拦截器优先命中该路径）
  await page.route('**/api/dashboard/tasks/1', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.fulfill({
      status: 200, contentType: 'application/json', body: JSON.stringify(taskDetail(1)),
    });
  });
  await page.locator('[data-testid="task-row"][data-task-id="1"]').click();
  await page.locator('[data-testid="task-row"][data-task-id="2"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #2');
  // 旧响应到达后仍必须是当前选择（不得回跳 #1）
  await page.waitForTimeout(1200);
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #2');
});

test('272/278 同一任务再次选中（1→2→1）：最早请求后到的失败不得清掉最新详情', async ({ page }) => {
  // 任务 1 的首次请求最慢且失败（后登记的拦截器优先命中该路径）；第二次请求立即成功。
  let calls = 0;
  await page.route('**/api/dashboard/tasks/1', async (route) => {
    calls += 1;
    if (calls === 1) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
      return;
    }
    await route.fulfill({
      status: 200, contentType: 'application/json', body: JSON.stringify(taskDetail(1)),
    });
  });
  await page.locator('[data-testid="task-row"][data-task-id="1"]').click();
  await page.locator('[data-testid="task-row"][data-task-id="2"]').click();
  await page.locator('[data-testid="task-row"][data-task-id="1"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  // 最早那次 1 的失败响应最后到达：请求身份按序号（不是任务 ID），不得覆盖最新详情。
  await page.waitForTimeout(2000);
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  await expect(page.getByTestId('task-detail-unavailable')).toHaveCount(0);
});

test('272/278 详情读取失败：如实提示不可用，不保留上一个任务的详情冒充', async ({ page }) => {
  await page.locator('[data-testid="task-row"][data-task-id="1"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  await page.route('**/api/dashboard/tasks/2', (route) =>
    route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.locator('[data-testid="task-row"][data-task-id="2"]').click();
  await expect(page.getByTestId('task-detail-unavailable')).toBeVisible();
  // 旧任务身份不得残留
  await expect(page.getByTestId('task-detail-id')).toHaveCount(0);
  await expect(page.getByTestId('task-detail')).not.toContainText('任务 #1');
});
