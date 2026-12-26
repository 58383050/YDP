import http from 'node:http';
import { expect, test } from '@playwright/test';
import { startPlatformEnv } from '../../integration/platform/_fixture.js';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';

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

test('1098 imports Danbooru cookies from settings and the Danbooru port card', async ({ page }, info) => {
  const cleanups = [];
  const errors = [];
  const opened = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  try {
    const platform = await startPlatformEnv({ after: (close) => cleanups.push(close) }, {
      request: (url, { egress, ...opts }) => localHttpGet(url, opts),
      openBrowser: (url) => opened.push(url),
    });
    const app = await startWaterfallEnv();
    cleanups.push(app.close);
    await page.route('**/api/platform/gallery-accounts', route =>
      route.fulfill({ json: { formats: {}, accounts: [] } }));
    await page.route('**/api/platform/connection', (route) => route.fulfill({ json: { status: 'ok' } }));
    await page.route('**/api/perf/waterfall-ready', (route) => route.fulfill({ status: 204, body: '' }));
    await page.route((url) => /^\/api\/platform\/(?:accounts|login|login\/[^/]+(?:\/reopen)?|ports|ports\/\d+\/account|port-accounts)$/.test(url.pathname), async (route) => {
      const { pathname, search } = new URL(route.request().url());
      await route.fulfill({ response: await route.fetch({ url: new URL(pathname + search, platform.origin).href }) });
    });

    await page.goto(`${app.baseUrl}/#/settings/account`);
    await page.getByLabel('导入平台').selectOption('D');
    const danbooru = page.getByRole('region', { name: 'Danbooru', exact: true });
    const login = page.getByRole('form', { name: 'Danbooru Cookie 导入' });
    await expect(page.getByRole('region', { name: 'Pixiv', exact: true })
      .getByLabel('Danbooru Cookie')).toHaveCount(0);
    const settingsCookie = login.getByLabel('Danbooru Cookie', { exact: true });
    await settingsCookie.fill('DSESS=d-ok-1');
    await login.getByRole('button', { name: '导入并校验' }).click();
    await expect(login.getByRole('status')).toHaveText('Cookie 已导入');
    await expect(danbooru.getByTestId('account-uid-D')).toHaveText('d1');
    await expect(danbooru.getByTestId('account-state')).toHaveText('登录有效');
    await expect(settingsCookie).toHaveValue('');
    await page.screenshot({ path: info.outputPath('settings-imported.png') });
    await settingsCookie.fill('DSESS=expired');
    await login.getByRole('button', { name: '导入并校验' }).click();
    await expect(login.getByRole('status')).toContainText('Cookie 已失效，请重新登录');
    await expect(danbooru.getByTestId('account-uid-D')).toHaveText('d1');
    await expect(danbooru.getByTestId('account-state')).toHaveText('登录有效');
    await page.screenshot({ path: info.outputPath('settings-rejected.png') });

    await page.goto(`${app.baseUrl}/#/dashboard`);
    await expect(page.locator('[data-port="7911"]').getByLabel('Danbooru Cookie')).toHaveCount(0);
    await page.getByTestId('dashboard-tab-other').click();
    const card = page.locator('[data-port="7907"]');
    const row = card.getByTestId('port-account');
    await page.getByTestId('topbar-settings').click();
    await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
    await danbooru.getByText('端口绑定').click();
    await danbooru.getByLabel('已有端口').selectOption('7907');
    await danbooru.getByRole('button', { name: '绑定', exact: true }).click();
    await expect(row).toContainText('平台绑定');
    await expect(row).toContainText('登录有效');
    await expect(row.getByRole('button', { name: '重新登录', includeHidden: true })).toHaveCount(0);
    await danbooru.getByRole('button', { name: '解绑 7907' }).click();
    await expect(row).toContainText('尚未登录');
    await page.getByRole('button', { name: '关闭扩展设置' }).click();
    await page.getByTestId('settings-close').click();
    await row.getByRole('button', { name: '登录', exact: true }).click();
    await expect(row.getByText('在系统浏览器登录后，请选择 Cookie 文件或粘贴 Cookie，再点击「导入并校验」。')).toBeVisible();
    await expect(row.getByText(platform.fakeD.origin + '/login', { exact: true })).toBeVisible();
    expect(opened).toEqual([platform.fakeD.origin + '/login']);
    await row.getByLabel('Danbooru Cookie 文件').setInputFiles({
      name: 'session.txt', mimeType: 'text/plain', buffer: Buffer.from('DSESS=d-ok-1'),
    });
    await row.getByRole('button', { name: '导入并校验' }).click();
    await expect(row.getByText('dan', { exact: true })).toBeVisible();
    await expect(row.getByLabel('Danbooru Cookie', { exact: true })).toHaveCount(0);
    await card.screenshot({ path: info.outputPath('port-imported.png') });
    await page.goto(`${app.baseUrl}/#/settings/account`);
    await expect(page.getByTestId('account-uid-D')).toHaveText('d1');
    await expect(danbooru.getByRole('button', { name: '解绑 7907' })).toBeVisible();
    await expect(danbooru.getByTestId('account-state')).toHaveText('登录有效');
    await page.goto(`${app.baseUrl}/#/dashboard`);
    await page.reload();
    await page.getByTestId('dashboard-tab-other').click();
    await expect(row.getByText('dan', { exact: true })).toBeVisible();
    await row.getByRole('button', { name: '解绑', exact: true }).click();
    await row.getByRole('button', { name: '登录', exact: true }).click();
    await row.getByLabel('Danbooru Cookie', { exact: true }).fill('DSESS=d-ok-2');
    await row.getByRole('button', { name: '导入并校验' }).click();
    await expect(row.getByText('second', { exact: true })).toBeVisible();
    await card.screenshot({ path: info.outputPath('port-account-changed.png') });
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    for (const close of cleanups.reverse()) await close();
  }
});
