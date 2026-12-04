import { test, expect } from '@playwright/test';
import { startPlatformE2eEnv } from '../fixtures/platform-env.js';

let env;
test.beforeAll(async () => { env = await startPlatformE2eEnv(); });
test.afterAll(async () => { await env.close(); });

test('52 accounts retain controlled login and identity without a preferred-account or identity editor', async ({ page }, info) => {
  await page.goto(env.baseUrl);
  await page.getByTestId('topbar-settings').click();
  await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
  const panel = page.getByTestId('account-panel');
  const pixiv = panel.getByRole('region', { name: 'Pixiv', exact: true });
  const danbooru = panel.getByRole('region', { name: 'Danbooru', exact: true });
  await pixiv.getByTestId('login-P').click();
  await expect(pixiv.getByTestId('account-uid-P')).toHaveText('777');
  await danbooru.getByTestId('login-D').click();
  await expect(danbooru.getByTestId('account-uid-D')).toHaveText('d1');
  for (const group of [pixiv, danbooru]) {
    await expect(group.getByTestId('account-state')).toHaveText('登录有效');
  }
  await expect(pixiv.locator('input, select, textarea')).toHaveCount(0);
  await expect(danbooru.locator('input, select, textarea')).toHaveCount(1);
  await expect(danbooru.getByLabel('Danbooru Cookie')).toHaveAttribute('type', 'password');
  await expect(panel.getByText(/默认账号|首选账号|备注|改名|画师来源UID/)).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('52-account.png') });
});
