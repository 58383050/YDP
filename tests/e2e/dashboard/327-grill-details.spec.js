import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes, taskDetail } from './_task-payload.js';

test('327/330 D009 直接展示作品、失败恢复及独立整轮值', async ({ page }) => {
  await installTaskRoutes(page);
  const detail = taskDetail(1);
  const r = detail.history.rounds[0];
  r.summary = { newPages: 678, workCounts: { completeWorks: 42, partialWorks: null } };
  r.snapshot.sources[0].evidence = [
    { kind: 'work', sourcePid: '556677', workId: 8, status: 'released', ts: r.startedAt },
    { kind: 'failure', taskId: 3, reason: '实测超时', ts: r.startedAt },
    { kind: 'recovery', taskId: 3, reason: '重取成功', ts: r.endedAt },
  ];
  await page.route('**/api/dashboard/tasks/1', route => route.fulfill({ json: detail }));
  await page.goto('/#/dashboard/task/1');
  await page.getByTestId('task-group-head-history').click();
  await expect(page.getByTestId('task-history-detail-9')).toHaveCount(0);
  await page.getByTestId('task-history-head-9').click();
  for (const text of ['556677', '实测超时', '重取成功']) {
    await expect(page.getByTestId('task-history-source').first()).toContainText(text);
  }
  await expect(page.getByTestId('task-history-summary')).toContainText('678');
});

