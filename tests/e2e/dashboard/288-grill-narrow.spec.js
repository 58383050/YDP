import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes } from './_task-payload.js';

test('288 D005/D006 窄屏返回后继承主组，换任务重置轮次，空组不自动开启', async ({ page }) => {
  const rec = await installTaskRoutes(page, { historyRoundCount: 45 });
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto('/#/dashboard/task/1');
  const head = page.getByTestId('task-group-head-history');
  const rounds = page.getByTestId('task-history-round');
  async function select(id) {
    await page.getByTestId('task-back').click();
    await page.getByTestId('task-filter').selectOption('all');
    await page.locator(`[data-testid="task-row"][data-task-id="${id}"]`).click();
    await expect(page.getByTestId('task-detail-id')).toHaveText(`任务 #${id}`);
  }
  await head.click();
  await page.getByTestId('task-history-page-3').click();
  await expect(rounds).toHaveCount(5);
  await rounds.first().getByRole('button').first().click();
  await select(3);
  await expect(head).toHaveAttribute('aria-expanded', 'true');
  await expect(rounds).toHaveCount(20);
  await expect(page.locator('[data-testid^="task-history-detail-"]')).toHaveCount(0);
  await head.click();
  await select(1);
  await expect(head).toHaveAttribute('aria-expanded', 'false');
  await head.click();
  await select(1);
  await expect(head).toHaveAttribute('aria-expanded', 'true');
  await select(2);
  await expect(head).toBeDisabled();
  await select(3);
  await expect(head).toHaveAttribute('aria-expanded', 'false');
  expect(rec.writes).toEqual([]);
});
