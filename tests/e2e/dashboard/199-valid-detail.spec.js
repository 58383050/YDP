import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes, taskDetail } from './_task-payload.js';

for (const value of [0, null]) {
  test(`199 S04 displays valid Pixiv details as ${value === null ? 'unknown' : 'zero'}`, async ({ page }, testInfo) => {
    await installTaskRoutes(page);
    await page.route(/\/api\/dashboard\/tasks\/1$/, (route) => {
      const detail = taskDetail(1);
      detail.sourceProgress.find(({ key }) => key === 'P').validDetail = value;
      detail.lastRound.sources.find(({ key }) => key === 'P').validDetail = value;
      return route.fulfill({ json: detail });
    });
    await page.goto('/#/dashboard/task/1');
    await page.getByTestId('task-group-head-progress').click();
    await page.getByTestId('task-source-head-P').click();
    const progress = page.getByTestId('task-source-value-validDetail');
    await expect(progress).toHaveText(value === null ? '当前未知' : '0');
    await progress.locator('..').screenshot({ path: testInfo.outputPath('progress.png') });
    await page.getByTestId('task-group-head-lastRound').click();
    await page.locator('[data-testid="task-last-round-source"][data-source="P"]').click();
    const metric = page.getByTestId('task-last-round-detail').getByText('成功取得有效详情的作品数');
    const row = metric.locator('..');
    await expect(row.locator('span').last()).toHaveText(value === null ? '未知' : '0');
    await row.screenshot({ path: testInfo.outputPath('last-round.png') });
  });
}
