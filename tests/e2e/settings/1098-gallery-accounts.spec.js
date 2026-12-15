import { test, expect } from '@playwright/test';
import { startPlatformE2eEnv } from '../fixtures/platform-env.js';

let env;
test.beforeAll(async () => {
  env = await startPlatformE2eEnv({ probe: async ({ platform, auth }) => {
    if (platform === 'TWITTER') return auth.cookies.auth_token === 'synthetic' ? 'valid' : 'lapsed';
    const expected = platform === 'G' ? ['2114945', '2114954'] : ['7182005'];
    return expected.includes(auth['user-id']) && auth['api-key'] === 'synthetic' ? 'valid' : 'lapsed';
  } });
});
test.afterAll(async () => env.close());

test('1098 save and verify multiple native Booru accounts', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.getByTestId('topbar-settings').click();
  await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
  const panel = page.getByTestId('gallery-accounts');
  for (const [site, uid] of [['G','2114945'],['G','2114954'],['R34','7182005']]) {
    await panel.getByRole('combobox').selectOption(site);
    await panel.getByPlaceholder('user_id').fill(uid);
    await panel.getByPlaceholder('api_key').fill('synthetic');
    await panel.getByText('保存凭证').click();
    const row = panel.locator('.gallery-row').filter({ hasText: uid });
    await row.getByText('校验', { exact: true }).click();
    await expect(row.getByText('登录有效')).toBeVisible();
  }
  await expect(panel.locator('.gallery-row')).toHaveCount(3);
  for (const row of (await panel.locator('.gallery-row').all()).reverse()) {
    page.once('dialog', dialog => dialog.accept());
    await row.getByText('删除', { exact: true }).click();
    await expect(row).toHaveCount(0);
  }
});

test('1098 import a scoped Netscape file, pause, resume and remove', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.getByTestId('topbar-settings').click();
  await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
  const panel = page.getByTestId('gallery-accounts');
  await panel.getByRole('combobox').selectOption('TWITTER');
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
