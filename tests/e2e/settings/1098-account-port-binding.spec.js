import http from 'node:http';
import { expect, shot, test } from '../fixtures/proof.js';
import { startPlatformE2eEnv } from '../fixtures/platform-env.js';

function localHttpGet(url, { headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(url, { method: 'GET', headers }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        resolve({
          status: res.statusCode ?? 0,
          body: Buffer.concat(chunks).toString('utf8'),
          headers: {
            contentType: res.headers['content-type'],
            'cf-mitigated': res.headers['cf-mitigated'],
          },
        });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

test('1098 已有账号在上、行右侧绑定和解绑、在下方从文件导入新账号', async ({ page }, info) => {
  const env = await startPlatformE2eEnv();
  try {
    const request = page.request;
    const api = env.baseUrl + '/api/platform';
    const seed = await request.post(api + '/login', { data: { platform: 'D', cookie: 'DSESS=d-ok-1' } });
    expect((await seed.json()).status).toBe('success');
    await page.goto(`${env.baseUrl}/#/settings/account`);
    const list = page.getByTestId('account-list');
    const login = page.getByTestId('account-new-login');
    const row = list.getByTestId('account-row');
    await expect(row.getByTestId('account-uid-D')).toHaveText('d1');
    await expect(login.getByTestId('login-P')).toBeVisible();
    await login.getByLabel('导入平台').selectOption('D');
    await expect(login.getByTestId('login-D')).toBeVisible();
    expect((await list.boundingBox()).y).toBeLessThan((await login.boundingBox()).y);
    await row.getByText('端口绑定').click();
    const input = row.getByLabel('已有端口');
    await expect(input.locator('option')).toHaveText(['7907']);
    await input.selectOption('7907');
    await row.getByRole('button', { name: '绑定', exact: true }).click();
    await expect(row.getByRole('status')).toHaveText('已绑定端口 7907');
    expect(await (await request.get(api + '/ports/7907/account')).json()).toMatchObject({ accountUid: 'd1' });
    await shot(info, page, 'bound');
    await page.reload();
    await page.getByTestId('topbar-settings').click();
    await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
    await expect(row.getByRole('button', { name: '解绑 7907' })).toBeVisible();
    await row.getByRole('button', { name: '解绑 7907' }).click();
    await expect(row.getByRole('status')).toHaveText('已解绑端口 7907');
    expect(await (await request.get(api + '/ports/7907/account')).json()).toBeNull();
    await shot(info, page, 'unbound');
    await row.getByText('端口绑定').click();
    await row.getByText('新建端口').click();
    await row.getByLabel('新端口号').fill('18543');
    await row.getByText('新建并绑定').click();
    await expect(row.getByText('解绑 18543')).toBeVisible();
    expect(await (await request.get(api + '/ports/18543/account')).json()).toMatchObject({ accountUid: 'd1' });
    await login.getByLabel('导入平台').selectOption('D');
    await login.getByLabel('Danbooru Cookie 文件').setInputFiles({
      name: 'danbooru.txt', mimeType: 'text/plain', buffer: Buffer.from('DSESS=d-ok-2\n'),
    });
    await login.getByRole('form', { name: ['Danbooru Cookie ', String.fromCodePoint(23548,20837)].join('') }).getByRole('button', { name: '导入并校验' }).click();
    await expect(list.getByTestId('account-uid-D')).toHaveText(['d1', 'd2']);
    const firstAccount = list.getByTestId('account-row').filter({ hasText: 'd1' });
    await firstAccount.getByRole('button', { name: '刷新' }).click();
    await expect(login.getByTestId('account-message')).toHaveText('账号 d1 的登录状态已刷新');
    await expect(list.getByTestId('account-state')).toHaveText(['登录有效', '登录有效']);
    await shot(info, page, 'imported');
  } finally {
    await env.close();
  }
});

test('1098 在下方选择代理、复制并重开系统浏览器链接、取消后重新登录并导入', async ({ page, context }, info) => {
  const opened = [];
  const env = await startPlatformE2eEnv({
    request: (url, { egress, ...options }) => localHttpGet(url, options),
    openBrowser: async (url) => { opened.push(url); },
  });
  try {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: env.baseUrl });
    await page.goto(`${env.baseUrl}/#/settings/account`);
    const login = page.getByTestId('account-new-login');
    await login.getByLabel('导入平台').selectOption('D');
    await login.getByLabel('Danbooru 校验代理').selectOption({ label: '7907' });
    await login.getByTestId('login-D').click();
    const url = `${env.fakeD.origin}/login`;
    await expect(login.getByText(url, { exact: true })).toBeVisible();
    await expect(login.getByTestId('account-login-group-D').getByText('在系统浏览器登录后，请选择 Cookie 文件或粘贴 Cookie，再点击「导入并校验」。')).toBeVisible();
    expect(opened).toEqual([url]);
    await login.getByRole('button', { name: '复制链接' }).click();
    await expect(login.getByTestId('account-login-group-D').getByTestId('browser-login-message')).toHaveText('已复制登录链接');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
    await login.getByRole('button', { name: '重新打开' }).click();
    await expect(login.getByTestId('account-login-group-D').getByTestId('browser-login-message')).toContainText('无痕窗口');
    expect(opened).toEqual([url, url]);
    await shot(info, page, 'login-link');
    await login.getByRole('button', { name: '取消登录' }).click();
    await expect(login.getByText(url, { exact: true })).toHaveCount(0);
    await expect(login.getByTestId('account-login-group-D').getByTestId('browser-login-message')).toHaveText('已取消登录');
    await login.getByTestId('login-D').click();
    await expect(login.getByText(url, { exact: true })).toBeVisible();
    await login.getByLabel('Danbooru Cookie', { exact: true }).fill('DSESS=d-ok-1');
    await login.getByRole('form', { name: ['Danbooru Cookie ', String.fromCodePoint(23548,20837)].join('') }).getByRole('button', { name: '导入并校验' }).click();
    await expect(page.getByTestId('account-list').getByTestId('account-uid-D')).toHaveText('d1');
    await expect(login.getByRole('button', { name: '重新打开' })).toHaveCount(0);
  } finally {
    await env.close();
  }
});
