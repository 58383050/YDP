import { test, expect } from '../fixtures/proof.js';
import { openLongHistory } from './_grill-position.js';

test('277 D008 关闭重开仪表盘后恢复第二页展开内容与右栏位置', async ({ page }) => {
  const { right, y } = await openLongHistory(page);
  await page.evaluate(() => { location.hash = '#/'; });
  await expect(page.getByTestId('dashboard-page')).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#/dashboard'; });
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-history-detail-78')).toBeVisible();
  await expect.poll(() => right.evaluate(el => el.scrollTop)).toBe(y);
});
