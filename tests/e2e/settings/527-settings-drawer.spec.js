import { test, expect, shot } from '../fixtures/proof.js';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('527 顶栏打开右侧临时抽屉，黑名单和日志入口实际可用', async ({ page }, testInfo) => {
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env, { count: 3 });
    await page.goto(env.baseUrl);
    const gallery = page.getByTestId('waterfall-masonry');
    await expect(gallery.locator('[data-work-id]')).toHaveCount(3);
    const toggle = page.getByTestId('topbar-settings');
    const drawer = page.getByTestId('settings-drawer');
    await toggle.click();
    await expect(drawer).toBeVisible();
    await expect(drawer).toHaveCSS('width', '400px');
    await expect(drawer).toHaveClass(/v-navigation-drawer--right/);
    await expect(drawer).toHaveClass(/v-navigation-drawer--temporary/);
    await expect(drawer.getByTestId('settings-columns')).toHaveText(/自动（随窗口宽度）/);
    const selected = drawer.getByTestId('settings-columns').locator('.v-select__selection');
    expect(await selected.evaluate((label) => {
      const range = document.createRange();
      range.selectNodeContents(label);
      return range.getClientRects().length;
    })).toBe(1);
    await expect(drawer.getByTestId('binding-pageInput.prev')).toBeVisible();
    await shot(testInfo, page, 'drawer');
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
    await toggle.click();
    await expect(drawer.getByRole('region', { name: '本地标签黑名单' })).toBeVisible();
    await shot(testInfo, page, 'blacklist');
    await page.getByTestId('blacklist-input').fill('touhou');
    await page.getByTestId('blacklist-input').press('Enter');
    await expect(gallery.locator('[data-work-id]')).toHaveCount(0);
    await drawer.getByTestId('logs-toggle').click();
    await expect(drawer).toHaveCount(0);
    await expect(page.locator('.logs-modal__dialog')).toBeVisible();
    await shot(testInfo, page, 'logs');
  } finally {
    await env.close();
  }
});
