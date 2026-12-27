import { expect, shot, test } from '../fixtures/proof.js';
import { startPlatformE2eEnv } from '../fixtures/platform-env.js';

test('1098 Pixiv 与 Danbooru 可分别等待导入，Pixiv 在线核验失败后可重试', async ({ page }, info) => {
  const env = await startPlatformE2eEnv();
  try {
    env.fakeP.state.mode = 'nologin';
    await page.goto(`${env.baseUrl}/#/settings/account`);
    await page.getByTestId('login-P').click();
    const pixivLink = page.getByText(`${env.fakeP.origin}/login.php`, { exact: true });
    await expect(pixivLink).toBeVisible();
    await page.getByLabel('导入平台').selectOption('D');
    await page.getByTestId('login-D').click();
    const danbooruLink = page.getByText(`${env.fakeD.origin}/login`, { exact: true });
    await expect(danbooruLink).toBeVisible();
    await shot(info, page, 'both-awaiting');

    await page.getByLabel('导入平台').selectOption('P');
    const pixiv = page.getByRole('form', { name: 'Pixiv Cookie 导入' });
    await pixiv.getByLabel('Pixiv Cookie 文件').setInputFiles({
      name: 'pixiv.txt', mimeType: 'text/plain', buffer: Buffer.from('Cookie: PHPSESSID=777_sid-ok-1\n'),
    });
    await pixiv.getByRole('button', { name: '导入并校验' }).click();
    await expect(pixiv.getByRole('status')).toContainText('Cookie 已失效');
    await expect(pixivLink).toBeVisible();
    await expect(page.getByTestId('account-uid-P')).toHaveCount(0);

    env.fakeP.state.mode = 'ok';
    await pixiv.getByRole('button', { name: '导入并校验' }).click();
    await expect(page.getByTestId('account-uid-P')).toHaveText('777');
    await expect(pixivLink).toHaveCount(0);
    await page.getByLabel('导入平台').selectOption('D');
    await expect(danbooruLink).toBeVisible();
    await shot(info, page, 'pixiv-saved');

    const danbooru = page.getByRole('form', { name: 'Danbooru Cookie 导入' });
    await danbooru.getByLabel('Danbooru Cookie', { exact: true }).fill('DSESS=d-ok-1');
    await danbooru.getByRole('button', { name: '导入并校验' }).click();
    await expect(page.getByTestId('account-uid-D')).toHaveText('d1');
    await expect(page.getByTestId('account-uid-P')).toHaveText('777');
    await expect(danbooruLink).toHaveCount(0);
  } finally {
    await env.close();
  }
});
