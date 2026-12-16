import { test, expect } from '@playwright/test';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('699 详情下载四档均与触发器同尺寸，选档后收起并保留详情', async ({ page }) => {
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env, { count: 1 });
    await page.goto(env.baseUrl);
    await page.getByTestId('card-cover').click();
    const trigger = page.getByTestId('preview-download');
    await trigger.hover();
    const menu = page.getByTestId('preview-download-menu');
    await expect(menu.getByRole('button')).toHaveText(['2', '3', '4', '5']);
    for (const button of [trigger, ...await menu.getByRole('button').all()]) {
      await expect(button).toHaveCSS('width', '36px');
      await expect(button).toHaveCSS('height', '36px');
    }
    await page.route('**/api/download/request', route => route.fulfill({ json: { created: true } }));
    await page.getByTestId('preview-download-2').click();
    await expect(menu).toHaveCount(0);
    await expect(trigger).toBeFocused();
  } finally {
    await page.close();
    await env.close();
  }
});
