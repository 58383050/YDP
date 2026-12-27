import { test, expect } from '@playwright/test';
import { startPlatformE2eEnv } from '../fixtures/platform-env.js';

let env;
test.beforeAll(async () => { env = await startPlatformE2eEnv(); });
test.afterAll(async () => { await env.close(); });

test('52 accounts show identity and port binding without a preferred-account or identity editor', async ({ page }, info) => {
  await page.goto(env.baseUrl);
  await page.getByTestId('topbar-settings').click();
  await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
  const panel = page.getByTestId('account-panel');
  const pixiv = panel.getByRole('region', { name: 'Pixiv', exact: true });
  const danbooru = panel.getByRole('region', { name: 'Danbooru', exact: true });
  const login = panel.getByTestId('account-new-login');
  await login.getByLabel('Pixiv Cookie', { exact: true }).fill('PHPSESSID=777_sid-ok-1');
  await login.getByRole('form', { name: 'Pixiv Cookie 导入' }).getByRole('button', { name: '导入并校验' }).click();
  await expect(pixiv.getByTestId('account-uid-P')).toHaveText('777');
  await login.getByLabel('导入平台').selectOption('D');
  await login.getByLabel('Danbooru Cookie', { exact: true }).fill('DSESS=d-ok-1');
  await login.getByRole('form', { name: 'Danbooru Cookie 导入' }).getByRole('button', { name: '导入并校验' }).click();
  await expect(danbooru.getByTestId('account-uid-D')).toHaveText('d1');
  for (const group of [pixiv, danbooru]) {
    await expect(group.getByTestId('account-state')).toHaveText('登录有效');
  }
  for (const group of [pixiv, danbooru]) {
    await expect(group.locator('input, select, textarea')).toHaveCount(0);
    await expect(group.getByText('端口绑定')).toBeVisible();
  }
  await expect(login.getByLabel('Danbooru Cookie', { exact: true })).toHaveAttribute('type', 'password');
  await expect(panel.getByText(/默认账号|首选账号|备注|改名|画师来源UID/)).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('52-account.png') });
});
