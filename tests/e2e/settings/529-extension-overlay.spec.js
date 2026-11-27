import { test, expect } from './_extension-fixture.js';

test('529 extension covers the still-mounted drawer and waterfall', async ({ page, settings }) => {
  const gallery = page.getByTestId('waterfall-masonry');
  const card = gallery.locator('[data-work-id]').first();
  await expect(card).toBeVisible();
  const previous = await card.elementHandle();
  await settings.getByRole('button', { name: '平台账号管理' }).click();
  await expect(page.getByTestId('settings-extension')).toBeVisible();
  await expect(settings).toBeAttached();
  expect(await previous.evaluate((element) => element.isConnected)).toBe(true);
});
