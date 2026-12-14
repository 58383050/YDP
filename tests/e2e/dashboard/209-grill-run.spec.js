import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes, taskDetail } from './_task-payload.js';

test('209/272 同页换代退出旧任务深链，逐件显示已核页数', async ({ page }) => {
  await installTaskRoutes(page);
  let runId = 'first';
  await page.route('**/api/notifications', route => route.fulfill({ json: { runId, cards: [] } }));
  await page.route('**/api/dashboard/tasks/1', route => {
    const detail = taskDetail(1);
    detail.sourceProgress.find(s => s.key === 'P').pidPages = [
      { pid: '73', complete: 3, total: null }, { pid: '74', complete: null, total: null },
    ];
    return route.fulfill({ json: detail });
  });
  await page.goto('/#/dashboard/task/1');
  await page.getByTestId('task-group-head-progress').click();
  await page.getByTestId('task-source-head-P').click();
  await expect(page.getByTestId('task-pid-pages')).toHaveText(['PID 73已确认3张／总数未知', 'PID 74当前未知']);
  runId = 'second';
  await page.getByTestId('notification-handle').dispatchEvent('mouseenter');
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-row').first()).toBeVisible();
  await expect(page.getByTestId('task-detail-id')).toHaveCount(0);
});
