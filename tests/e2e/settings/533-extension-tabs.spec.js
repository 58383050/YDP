import { test, expect } from './_extension-fixture.js';

test('533 three top-level tabs switch locally without producing writes', async ({ page, settings }) => {
  const writes = [];
  page.on('request', (request) => {
    if (['POST', 'PUT', 'DELETE'].includes(request.method())) writes.push(request.url());
  });
  await settings.getByRole('button', { name: '平台账号管理' }).click();
  const tabs = page.getByRole('tablist').getByRole('tab');
  await expect(tabs).toHaveText(['平台账号管理', '来源优先级', '数据管理']);
  await tabs.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.nth(1)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await tabs.nth(2).click();
  await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
  await page.screenshot({ path: 'artifacts/B10/m2/533-tabs.png' });
  await page.getByRole('button', { name: '打开备份、恢复与图库管理' }).click();
  await expect(page.getByTestId('data-management-page')).toBeVisible();
  await page.getByTestId('data-management-close').click();
  await expect(page.getByTestId('data-management-page')).toHaveCount(0);
  expect(writes).toEqual([]);
});
