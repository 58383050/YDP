import { expect } from '../fixtures/proof.js';
import { installTaskRoutes } from './_task-payload.js';

export async function openLongHistory(page) {
  await installTaskRoutes(page, { historyRoundCount: 45 });
  await page.goto('/#/dashboard/task/1');
  await page.getByTestId('task-group-head-history').click();
  await page.getByTestId('task-history-page-2').click();
  for (const id of [80, 79, 78]) await page.getByTestId('task-history-head-' + id).click();
  const right = page.getByTestId('task-detail-scroll');
  const y = await right.evaluate((el) => { el.scrollTop = 650; });
  const actualY = await right.evaluate((el) => el.scrollTop);
  expect(actualY).toBeGreaterThan(300);
  return { right, y: actualY };
}
