import { test, expect } from './_extension-fixture.js';

test('534 each explicit entry overrides the last viewed tab', async ({ page, settings }) => {
  for (const [entry, last] of [['来源优先级', '平台账号管理'], ['数据管理', '来源优先级'], ['平台账号管理', '数据管理']]) {
    await settings.getByRole('button', { name: entry, exact: true }).click();
    await expect(page.getByRole('tab', { name: entry })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('tab', { name: last }).click();
    await page.getByRole('button', { name: '关闭扩展设置' }).click();
    await expect(settings).toBeVisible();
  }
});
