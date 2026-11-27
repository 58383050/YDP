import { test, expect } from '@playwright/test';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('527 顶栏打开右侧临时抽屉，黑名单和日志入口实际可用', async ({ page }) => {
  const env = await startWaterfallEnv();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) errors.push(message.text());
  });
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
    await expect(drawer.getByTestId('binding-pageInput.prev')).toBeVisible();
    await page.screenshot({ path: 'artifacts/B10/m1/527-r1-drawer.png' });
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
    await toggle.click();
    await drawer.getByTestId('settings-blacklist').click();
    await expect(drawer).toHaveCount(0);
    await expect(page.getByTestId('blacklist-modal')).toBeVisible();
    await page.screenshot({ path: 'artifacts/B10/m1/527-r1-blacklist.png' });
    await page.getByTestId('blacklist-input').fill('touhou');
    await page.getByTestId('blacklist-add').click();
    await expect(gallery.locator('[data-work-id]')).toHaveCount(0);
    await page.getByTestId('blacklist-close').click();
    await toggle.click();
    await drawer.getByTestId('logs-toggle').click();
    await expect(drawer).toHaveCount(0);
    await expect(page.locator('.logs-modal__dialog')).toBeVisible();
    await page.screenshot({ path: 'artifacts/B10/m1/527-r1-logs.png' });
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await env.close();
  }
});
