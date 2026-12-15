import { test, expect } from '@playwright/test';
import { startPlatformE2eEnv } from '../fixtures/platform-env.js';

let env;
test.beforeAll(async () => {
  env = await startPlatformE2eEnv({ probe: async ({ auth }) => auth.cookies.auth_token === 'synthetic' ? 'valid' : 'lapsed' });
});
test.afterAll(async () => env.close());

test('1098 import a scoped Netscape file, pause, resume and remove', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.getByTestId('topbar-settings').click();
  await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
  const panel = page.getByTestId('gallery-accounts');
  await panel.getByLabel('一手平台').selectOption('TWITTER');
  await panel.getByLabel('账号标识', { exact: true }).fill('fixture-account');
  await panel.locator('input[type=file]').setInputFiles({ name: 'cookies.txt', mimeType: 'text/plain',
    buffer: Buffer.from('.x.com\tTRUE\t/\tTRUE\t0\tauth_token\tsynthetic') });
  await panel.getByText('保存凭证').click();
  await expect(panel.getByText('fixture-account')).toBeVisible();
  await panel.getByText('校验', { exact:true }).click();
  await expect(panel.getByText('登录有效')).toBeVisible();
  await panel.getByText('停用', { exact:true }).click();
  await panel.getByText('启用', { exact:true }).click();
  await expect(panel.getByText('停用', { exact:true })).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await panel.getByText('删除', { exact:true }).click();
  await expect(panel.getByText('fixture-account')).toHaveCount(0);
});
