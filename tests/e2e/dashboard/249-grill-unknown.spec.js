import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes, taskDetail } from './_task-payload.js';

test('249 D010 未能核实的历史显示异常且没有假轮次', async ({ page }) => {
  await installTaskRoutes(page);
  const detail = taskDetail(1);
  detail.history = { confirmedEmpty: false, incomplete: true, rounds: [] };
  await page.route('**/api/dashboard/tasks/1', route => route.fulfill({ json: detail }));
  await page.goto('/#/dashboard/task/1');
  await page.getByTestId('task-group-head-history').click();
  await expect(page.getByTestId('task-history')).toContainText('无法核实');
  await expect(page.getByTestId('task-history-round')).toHaveCount(0);
});
