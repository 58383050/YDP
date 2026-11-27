import { test, expect } from './_extension-fixture.js';

test('530/533 the first Escape closes only data management, however it was opened', async ({ page, settings }) => {
  await page.setViewportSize({ width: 390, height: 480 });
  await settings.getByRole('button', { name: '数据管理', exact: true }).click();
  const modal = page.getByTestId('settings-extension');
  const entry = page.getByRole('button', { name: '打开备份、恢复与图库管理' });
  const data = page.getByTestId('data-management-page');

  for (const open of [() => entry.click(), () => entry.press('Enter')]) {
    await open();
    await expect(data).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(data).toHaveCount(0);
    await expect(modal).toBeVisible();
    await expect(entry).toBeFocused();
  }
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
});
