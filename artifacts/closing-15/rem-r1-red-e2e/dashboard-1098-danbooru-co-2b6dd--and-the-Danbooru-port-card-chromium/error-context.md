# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard\1098-danbooru-cookie-import.spec.js >> 1098 imports Danbooru cookies from settings and the Danbooru port card
- Location: tests\e2e\dashboard\1098-danbooru-cookie-import.spec.js:6:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByRole('region', { name: 'Danbooru', exact: true }).getByRole('status')
Expected substring: "Cookie 已失效，请重新登录"
Received string:    "导入失败：无法确认 Danbooru 登录身份"
Timeout: 5000ms

Call log:
  - Expect "toContainText" getByRole('region', { name: 'Danbooru', exact: true }).getByRole('status') with timeout 5000ms
  - waiting for getByRole('region', { name: 'Danbooru', exact: true }).getByRole('status')
    14 × locator resolved to <span role="status" data-v-2f5efe42="" class="cookie-import__status">导入失败：无法确认 Danbooru 登录身份</span>
       - unexpected value "导入失败：无法确认 Danbooru 登录身份"

```

```yaml
- status: 导入失败：无法确认 Danbooru 登录身份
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
  26 |     await page.route(/\/api\/platform\/(?:accounts|login|ports\/\d+\/account)$/, async (route) => {
  27 |       const { pathname } = new URL(route.request().url());
  28 |       await route.fulfill({ response: await route.fetch({ url: new URL(pathname, platform.origin).href }) });
  29 |     });
  30 | 
  31 |     await page.goto(`${app.baseUrl}/#/settings/account`);
  32 |     const danbooru = page.getByRole('region', { name: 'Danbooru', exact: true });
  33 |     await expect(page.getByRole('region', { name: 'Pixiv', exact: true })
  34 |       .getByLabel('Danbooru Cookie')).toHaveCount(0);
  35 |     const settingsCookie = danbooru.getByLabel('Danbooru Cookie');
  36 |     await settingsCookie.fill('DSESS=d-ok-1');
  37 |     await danbooru.getByRole('button', { name: '导入 Cookie' }).click();
  38 |     await expect(danbooru.getByRole('status')).toHaveText('Cookie 已导入');
  39 |     await expect(danbooru.getByTestId('account-uid-D')).toHaveText('d1');
  40 |     await expect(danbooru.getByTestId('account-state')).toHaveText('登录有效');
  41 |     await expect(settingsCookie).toHaveValue('');
  42 |     await page.screenshot({ path: info.outputPath('settings-imported.png') });
  43 |     await settingsCookie.fill('DSESS=expired');
  44 |     await danbooru.getByRole('button', { name: '导入 Cookie' }).click();
> 45 |     await expect(danbooru.getByRole('status')).toContainText('Cookie 已失效，请重新登录');
     |                                                ^ Error: expect(locator).toContainText(expected) failed
  46 |     await expect(danbooru.getByTestId('account-uid-D')).toHaveText('d1');
  47 |     await expect(danbooru.getByTestId('account-state')).toHaveText('登录有效');
  48 |     await page.screenshot({ path: info.outputPath('settings-rejected.png') });
  49 | 
  50 |     await page.goto(`${app.baseUrl}/#/dashboard`);
  51 |     const card = page.locator('[data-port="7907"]');
  52 |     const row = card.getByTestId('port-account');
  53 |     await expect(page.locator('[data-port="7911"]').getByLabel('Danbooru Cookie')).toHaveCount(0);
  54 |     await row.getByRole('button', { name: '登录', exact: true }).click();
  55 |     await expect(row.getByText('dan@example.test', { exact: true })).toBeVisible();
  56 |     await row.getByLabel('Danbooru Cookie').fill('DSESS=d-ok-1');
  57 |     await row.getByRole('button', { name: '导入 Cookie' }).click();
  58 |     await expect(row.getByRole('status')).toHaveText('Cookie 已导入');
  59 |     await expect(row.getByText('dan@example.test', { exact: true })).toBeVisible();
  60 |     await expect(row.getByLabel('Danbooru Cookie')).toHaveValue('');
  61 |     await card.screenshot({ path: info.outputPath('port-imported.png') });
  62 |     await page.reload();
  63 |     await expect(row.getByText('dan@example.test', { exact: true })).toBeVisible();
  64 |     await expect(row.getByRole('button', { name: '重新登录' })).toBeEnabled();
  65 |     await row.getByLabel('Danbooru Cookie').fill('DSESS=d-ok-2');
  66 |     await row.getByRole('button', { name: '导入 Cookie' }).click();
  67 |     await expect(row.getByText('second', { exact: true })).toBeVisible();
  68 |     await expect(row.getByText('dan@example.test', { exact: true })).toHaveCount(0);
  69 |     await card.screenshot({ path: info.outputPath('port-account-changed.png') });
  70 |     expect(errors).toEqual([]);
  71 |   } finally {
  72 |     await page.close();
  73 |     for (const close of cleanups.reverse()) await close();
  74 |   }
  75 | });
  76 | 
```