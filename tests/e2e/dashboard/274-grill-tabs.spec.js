import { test, expect } from '../fixtures/proof.js';
import { openLongHistory } from './_grill-position.js';

test('274 D008 切页签后恢复第二页展开内容与右栏位置', async ({ page }) => {
  const { right, y } = await openLongHistory(page);
  for (const tab of ['runtime', 'tasks']) await page.getByTestId('dashboard-tab-' + tab).evaluate(el => el.click());
  await expect(page.getByTestId('task-history-detail-78')).toBeVisible();
  await expect.poll(() => right.evaluate(el => el.scrollTop)).toBe(y);
});
