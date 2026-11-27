import { test, expect } from './_extension-fixture.js';

test('530 keyboard, backdrop and close preserve drawer draft, scroll and focus on a narrow window', async ({ page, settings }) => {
  await page.setViewportSize({ width: 390, height: 480 });
  const draft = settings.getByTestId('hd-cache-max-mib');
  await draft.fill('123');
  const entry = settings.getByRole('button', { name: '平台账号管理' });
  await entry.scrollIntoViewIfNeeded();
  const readScroll = () => settings.locator('.v-navigation-drawer__content').evaluate((element) => element.scrollTop);
  const position = await readScroll();
  const waterfallScroll = () => page.evaluate(() => window.scrollY);
  await page.evaluate(() => window.scrollTo(0, 200));
  const galleryPosition = await waterfallScroll();
  expect(galleryPosition).toBeGreaterThan(0);
  await entry.click();
  const modal = page.getByTestId('settings-extension');
  await expect(modal).toBeVisible();
  const box = await modal.boundingBox();
  expect(box.x + box.width / 2).toBeCloseTo(195, 0);
  expect(box.y + box.height / 2).toBeCloseTo(240, 0);
  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press('Tab');
    await expect(settings.locator(':focus')).toHaveCount(0);
  }
  await page.screenshot({ path: 'artifacts/B10/m2/530-narrow.png' });
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(settings).toBeVisible();
  await expect(entry).toBeFocused();
  await expect(draft).toHaveValue('123');
  expect(await readScroll()).toBe(position);
  expect(await waterfallScroll()).toBe(galleryPosition);
  await entry.click();
  await page.mouse.click(0, 0);
  await expect(modal).toBeHidden();
  await expect(settings).toBeVisible();
});
