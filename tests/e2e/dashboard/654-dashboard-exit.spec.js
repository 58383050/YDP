import { test, expect, shot } from '../fixtures/proof.js';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('654 仪表盘可用同一顶栏图标与 Esc 退出', async ({ page }, info) => {
  const env = await startWaterfallEnv();
  try {
    await page.goto(env.baseUrl);
    const toggle = page.getByTestId('dashboard-toggle');
    for (const close of [() => toggle.click(), () => page.keyboard.press('Escape')]) {
      await toggle.click();
      await expect(page.getByTestId('dashboard-page')).toBeVisible();
      await close();
      await expect(page.getByTestId('waterfall-page')).toBeVisible();
    }
    await shot(info, page, 'dashboard-exited');
  } finally {
    await env.close();
  }
});
