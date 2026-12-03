import { test, expect } from '@playwright/test';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('504 opening A02 twice adds no history entry', async ({ page }) => {
  const env = await startWaterfallEnv();
  try {
    const cards = buildCards({ loginLapses: [{ platform: 'P', at: 1 }] });
    await page.route('**/api/notifications', (route) => route.fulfill({ json: { runId: 'history-test', cards } }));
    await page.goto(env.baseUrl);
    for (const hash of ['/misc-search', '/review']) {
      await page.evaluate((next) => { location.hash = next; }, hash);
      await expect(page).toHaveURL(env.baseUrl + '/#' + hash);
    }
    const length = await page.evaluate(() => history.length);
    for (let i = 0; i < 2; i += 1) {
      const panel = page.getByTestId('notification-panel');
      if (await panel.isVisible()) await panel.getByRole('button', { name: '关闭' }).click();
      await page.mouse.move(0, 0);
      await page.getByTestId('notification-handle').press('Enter');
      await page.locator('[data-code="A02"]').getByTestId('notification-main').click();
      await expect(page.getByRole('tab', { name: '平台账号管理' })).toHaveAttribute('aria-selected', 'true');
      await page.getByRole('button', { name: '关闭扩展设置' }).click();
    }
    expect(await page.evaluate(() => history.length)).toBe(length);
    await expect(page).toHaveURL(env.baseUrl + '/#/review');
    await page.goBack();
    await expect(page).toHaveURL(env.baseUrl + '/#/misc-search');
  } finally {
    await page.close();
    await env.close();
  }
});
