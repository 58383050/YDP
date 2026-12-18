import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes } from './_task-payload.js';

async function history(page) {
  await installTaskRoutes(page, { historyRoundCount: 45 });
  await page.goto('/#/dashboard/task/1');
  await page.getByTestId('task-group-head-history').click();
}

test('244/249/328 D007 同页保留多开，跨页往返全收起', async ({ page }) => {
  await history(page);
  for (const id of [100, 99]) await page.getByTestId('task-history-head-' + id).click();
  const details = page.locator('[data-testid^="task-history-detail-"]');
  await page.getByTestId('task-history-page-1').click();
  await expect(details).toHaveCount(2);
  for (const p of [2, 1]) await page.getByTestId('task-history-page-' + p).click();
  await expect(details).toHaveCount(0);
});

