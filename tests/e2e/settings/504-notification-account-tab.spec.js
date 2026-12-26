import { test, expect } from '@playwright/test';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

function loginLapseCard(platform, at) {
  return {
    code: 'A02',
    zone: 'important',
    label: '登录已失效，需要重新登录',
    key: `A02:${platform}`,
    count: 1,
    lastAt: at,
    state: null,
    target: { kind: 'platform-login', platform },
    aggregate: false,
    rank: 0,
  };
}

test('504 A02 opens the account tab above the current gallery and can be opened again', async ({ page }) => {
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env, { count: 3 });
    const cards = [loginLapseCard('P', 1)];
    await page.route('**/api/notifications', (route) => route.fulfill({ json: { runId: 'settings-test', cards } }));
    const accounts = [['P', '1', 'lapsed'], ['D', '2', 'valid'], ['D', '3', 'unknown']]
      .map(([platform, accountUid, loginState]) => ({ platform, accountUid, platformUsername: 'u', loginState }));
    await page.route('**/api/platform/accounts', (route) => route.fulfill({ json: accounts }));
    await page.goto(env.baseUrl);
    const gallery = page.getByTestId('waterfall-masonry');
    const card = gallery.locator('[data-work-id]').first();
    await expect(card).toBeVisible();
    const element = await card.elementHandle();
    for (let i = 0; i < 2; i += 1) {
      const handle = page.getByTestId('notification-handle');
      await expect(handle).toBeVisible();
      const box = await handle.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.locator('[data-code="A02"]').getByTestId('notification-main').click();
      await expect(page.getByRole('tab', { name: '平台账号管理' })).toHaveAttribute('aria-selected', 'true');
      // A02 指向的账号显示已失效，其余按各自事实显示。
      await expect(page.getByTestId('account-state')).toHaveText(['登录已失效', '登录有效', '暂无可信状态']);
      expect(await element.evaluate((node) => node.isConnected)).toBe(true);
      await page.getByRole('button', { name: '关闭扩展设置' }).click();
      await expect(page.getByTestId('settings-drawer')).toHaveCount(0);
      await expect(card).toBeVisible();
      const panel = page.getByTestId('notification-panel');
      if (await panel.isVisible()) await panel.getByRole('button', { name: '关闭' }).click();
      await page.mouse.move(0, 0);
    }
    await expect(page).toHaveURL(env.baseUrl + '/');
  } finally {
    await page.close();
    await env.close();
  }
});
