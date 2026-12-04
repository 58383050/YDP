import { expect, test } from '@playwright/test';
import { startPlatformEnv } from '../../integration/platform/_fixture.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('1098 imports Danbooru cookies from settings and the Danbooru port card', async ({ page }, info) => {
  const cleanups = [];
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  try {
    const platform = await startPlatformEnv({ after: (close) => cleanups.push(close) }, {
      request: (url, { egress, ...opts }) => httpGet(url, opts),
      browserLauncher: async ({ loginUrl }) => ({
        cookies: async () => 'DSESS=d-ok-1',
        pageUrl: async () => new URL('/', loginUrl).href,
        accountDetails: async () => ({ uid: 'd1', email: 'dan@example.test' }),
        close: async () => {},
      }),
    });
    const app = await startWaterfallEnv();
    cleanups.push(app.close);
    await page.route('**/api/platform/connection', (route) => route.fulfill({ json: { status: 'ok' } }));
    await page.route(/\/api\/platform\/(?:accounts|login(?:\/[^/]+)?|ports\/\d+\/account)$/, async (route) => {
      const { pathname } = new URL(route.request().url());
      await route.fulfill({ response: await route.fetch({ url: new URL(pathname, platform.origin).href }) });
    });

    await page.goto(`${app.baseUrl}/#/settings/account`);
    const danbooru = page.getByRole('region', { name: 'Danbooru', exact: true });
    await expect(page.getByRole('region', { name: 'Pixiv', exact: true })
      .getByLabel('Danbooru Cookie')).toHaveCount(0);
    const settingsCookie = danbooru.getByLabel('Danbooru Cookie');
    await settingsCookie.fill('DSESS=d-ok-1');
    await danbooru.getByRole('button', { name: '导入 Cookie' }).click();
    await expect(danbooru.getByRole('status')).toHaveText('Cookie 已导入');
    await expect(danbooru.getByTestId('account-uid-D')).toHaveText('d1');
    await expect(danbooru.getByTestId('account-state')).toHaveText('登录有效');
    await expect(settingsCookie).toHaveValue('');
    await page.screenshot({ path: info.outputPath('settings-imported.png') });
    await settingsCookie.fill('DSESS=expired');
    await danbooru.getByRole('button', { name: '导入 Cookie' }).click();
    await expect(danbooru.getByRole('status')).toContainText('Cookie 已失效，请重新登录');
    await expect(danbooru.getByTestId('account-uid-D')).toHaveText('d1');
    await expect(danbooru.getByTestId('account-state')).toHaveText('登录有效');
    await page.screenshot({ path: info.outputPath('settings-rejected.png') });

    await page.goto(`${app.baseUrl}/#/dashboard`);
    const card = page.locator('[data-port="7907"]');
    const row = card.getByTestId('port-account');
    await expect(page.locator('[data-port="7911"]').getByLabel('Danbooru Cookie')).toHaveCount(0);
    await row.getByRole('button', { name: '登录', exact: true }).click();
    await expect(row.getByText('dan@example.test', { exact: true })).toBeVisible();
    await row.getByLabel('Danbooru Cookie').fill('DSESS=d-ok-1');
    await row.getByRole('button', { name: '导入 Cookie' }).click();
    await expect(row.getByRole('status')).toHaveText('Cookie 已导入');
    await expect(row.getByText('dan@example.test', { exact: true })).toBeVisible();
    await expect(row.getByLabel('Danbooru Cookie')).toHaveValue('');
    await card.screenshot({ path: info.outputPath('port-imported.png') });
    await page.reload();
    await expect(row.getByText('dan@example.test', { exact: true })).toBeVisible();
    await expect(row.getByRole('button', { name: '重新登录' })).toBeEnabled();
    await row.getByLabel('Danbooru Cookie').fill('DSESS=d-ok-2');
    await row.getByRole('button', { name: '导入 Cookie' }).click();
    await expect(row.getByText('second', { exact: true })).toBeVisible();
    await expect(row.getByText('dan@example.test', { exact: true })).toHaveCount(0);
    await card.screenshot({ path: info.outputPath('port-account-changed.png') });
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    for (const close of cleanups.reverse()) await close();
  }
});
