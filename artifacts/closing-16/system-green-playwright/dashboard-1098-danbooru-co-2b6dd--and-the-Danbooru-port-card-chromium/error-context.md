# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard\1098-danbooru-cookie-import.spec.js >> 1098 imports Danbooru cookies from settings and the Danbooru port card
- Location: tests\e2e\dashboard\1098-danbooru-cookie-import.spec.js:6:1

# Error details

```
Error: locator.fill: Error: strict mode violation: locator('[data-port="7907"]').getByTestId('port-account').getByLabel('Danbooru Cookie') resolved to 2 elements:
    1) <form data-v-e2b60ed0="" data-v-b06f7e3a="" class="cookie-import" aria-label="Danbooru Cookie 导入">…</form> aka getByRole('form', { name: 'Danbooru Cookie 导入' })
    2) <input id="input-88" type="password" autocomplete="off" aria-label="Danbooru Cookie" placeholder="粘贴 Danbooru Cookie"/> aka getByRole('textbox', { name: 'Danbooru Cookie' })

Call log:
  - waiting for locator('[data-port="7907"]').getByTestId('port-account').getByLabel('Danbooru Cookie')

```

# Test source

```ts
  1  | import { expect, test } from '@playwright/test';
  2  | import { startPlatformEnv } from '../../integration/platform/_fixture.js';
  3  | import { httpGet } from '../../../src/server/platform/http-get.js';
  4  | import { startWaterfallEnv } from '../fixtures/waterfall-env.js';
  5  | 
  6  | test('1098 imports Danbooru cookies from settings and the Danbooru port card', async ({ page }, info) => {
  7  |   const cleanups = [];
  8  |   const errors = [];
  9  |   page.on('pageerror', (error) => errors.push(error.message));
  10 |   page.on('console', (message) => {
  11 |     if (message.type() === 'error') errors.push(message.text());
  12 |   });
  13 |   try {
  14 |     const platform = await startPlatformEnv({ after: (close) => cleanups.push(close) }, {
  15 |       request: (url, { egress, ...opts }) => httpGet(url, opts),
  16 |       browserLauncher: async ({ loginUrl }) => ({
  17 |         cookies: async () => 'DSESS=d-ok-1',
  18 |         pageUrl: async () => new URL('/', loginUrl).href,
  19 |         accountDetails: async () => ({ uid: 'd1', email: 'dan@example.test' }),
  20 |         close: async () => {},
  21 |       }),
  22 |     });
  23 |     const app = await startWaterfallEnv();
  24 |     cleanups.push(app.close);
  25 |     await page.route('**/api/platform/connection', (route) => route.fulfill({ json: { status: 'ok' } }));
  26 |     await page.route(/\/api\/platform\/(?:accounts|login(?:\/[^/]+)?|ports(?:\/\d+\/account)?)$/, async (route) => {
  27 |       const { pathname } = new URL(route.request().url());
  28 |       await route.fulfill({ response: await route.fetch({ url: new URL(pathname, platform.origin).href }) });
  29 |     });
  30 | 
  31 |     await page.goto(`${app.baseUrl}/#/settings/account`);
  32 |     const danbooru = page.getByRole('region', { name: 'Danbooru', exact: true });
  33 |     const login = page.getByRole('form', { name: 'Danbooru Cookie 导入' });
  34 |     await expect(page.getByRole('region', { name: 'Pixiv', exact: true })
  35 |       .getByLabel('Danbooru Cookie')).toHaveCount(0);
  36 |     const settingsCookie = login.getByLabel('Danbooru Cookie', { exact: true });
  37 |     await settingsCookie.fill('DSESS=d-ok-1');
  38 |     await login.getByRole('button', { name: '导入 Cookie' }).click();
  39 |     await expect(login.getByRole('status')).toHaveText('Cookie 已导入');
  40 |     await expect(danbooru.getByTestId('account-uid-D')).toHaveText('d1');
  41 |     await expect(danbooru.getByTestId('account-state')).toHaveText('登录有效');
  42 |     await expect(settingsCookie).toHaveValue('');
  43 |     await page.screenshot({ path: info.outputPath('settings-imported.png') });
  44 |     await settingsCookie.fill('DSESS=expired');
  45 |     await login.getByRole('button', { name: '导入 Cookie' }).click();
  46 |     await expect(login.getByRole('status')).toContainText('Cookie 已失效，请重新登录');
  47 |     await expect(danbooru.getByTestId('account-uid-D')).toHaveText('d1');
  48 |     await expect(danbooru.getByTestId('account-state')).toHaveText('登录有效');
  49 |     await page.screenshot({ path: info.outputPath('settings-rejected.png') });
  50 | 
  51 |     await page.goto(`${app.baseUrl}/#/dashboard`);
  52 |     const card = page.locator('[data-port="7907"]');
  53 |     const row = card.getByTestId('port-account');
  54 |     await expect(page.locator('[data-port="7911"]').getByLabel('Danbooru Cookie')).toHaveCount(0);
  55 |     await row.getByRole('button', { name: '登录', exact: true }).click();
  56 |     await expect(row.getByText('dan@example.test', { exact: true })).toBeVisible();
> 57 |     await row.getByLabel('Danbooru Cookie').fill('DSESS=d-ok-1');
     |                                             ^ Error: locator.fill: Error: strict mode violation: locator('[data-port="7907"]').getByTestId('port-account').getByLabel('Danbooru Cookie') resolved to 2 elements:
  58 |     await row.getByRole('button', { name: '导入 Cookie' }).click();
  59 |     await expect(row.getByRole('status')).toHaveText('Cookie 已导入');
  60 |     await expect(row.getByText('dan@example.test', { exact: true })).toBeVisible();
  61 |     await expect(row.getByLabel('Danbooru Cookie')).toHaveValue('');
  62 |     await card.screenshot({ path: info.outputPath('port-imported.png') });
  63 |     await page.reload();
  64 |     await expect(row.getByText('dan@example.test', { exact: true })).toBeVisible();
  65 |     await expect(row.getByRole('button', { name: '重新登录' })).toBeEnabled();
  66 |     await row.getByLabel('Danbooru Cookie').fill('DSESS=d-ok-2');
  67 |     await row.getByRole('button', { name: '导入 Cookie' }).click();
  68 |     await expect(row.getByText('second', { exact: true })).toBeVisible();
  69 |     await expect(row.getByText('dan@example.test', { exact: true })).toHaveCount(0);
  70 |     await card.screenshot({ path: info.outputPath('port-account-changed.png') });
  71 |     expect(errors).toEqual([]);
  72 |   } finally {
  73 |     await page.close();
  74 |     for (const close of cleanups.reverse()) await close();
  75 |   }
  76 | });
  77 | 
```