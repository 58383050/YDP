# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard\1098-danbooru-cookie-import.spec.js >> 1098 imports Danbooru cookies from settings and the Danbooru port card
- Location: tests\e2e\dashboard\1098-danbooru-cookie-import.spec.js:6:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.fill: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('region', { name: 'Danbooru', exact: true }).getByLabel('Danbooru Cookie')

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - generic:
    - banner [ref=e4]:
      - generic [ref=e6]:
        - generic [ref=e7]:
          - button "画师" [ref=e8] [cursor=pointer]: ≡
          - generic [ref=e9]:
            - generic [ref=e10]: 40 Posts - Page
            - generic [aria-hidden] [ref=e11]: "["
            - textbox "页码" [ref=e12]: "1"
            - generic [aria-hidden] [ref=e13]: "]"
        - searchbox "当前勾选画师" [ref=e15]
        - generic [ref=e17]:
          - button "下载" [ref=e18] [cursor=pointer]
          - button "仪表盘" [ref=e21] [cursor=pointer]
          - button "暗色" [ref=e24] [cursor=pointer]
          - button "全屏" [ref=e27] [cursor=pointer]
          - button "设置" [ref=e30] [cursor=pointer]
          - button "退出" [ref=e33] [cursor=pointer]
    - dialog [ref=e36]:
      - generic [ref=e37]:
        - banner [ref=e38]:
          - heading "扩展设置" [level=2] [ref=e39]
          - button "关闭扩展设置" [active] [ref=e40] [cursor=pointer]: 关闭
        - tablist "扩展设置分区" [ref=e41]:
          - tab "平台账号管理" [selected] [ref=e42] [cursor=pointer]
          - tab "来源优先级" [ref=e43] [cursor=pointer]
          - tab "数据管理" [ref=e44] [cursor=pointer]
        - tabpanel "平台账号管理" [ref=e46]:
          - generic [ref=e48]:
            - region [ref=e49]:
              - heading "Pixiv" [level=3] [ref=e50]
              - generic [ref=e51]: 尚未登录
              - link "Pixiv 登录（受控浏览器）" [ref=e53] [cursor=pointer]:
                - /url: "#"
            - region [ref=e54]:
              - heading "Danbooru" [level=3] [ref=e55]
              - generic [ref=e56]: 尚未登录
              - link "Danbooru 登录" [ref=e58] [cursor=pointer]:
                - /url: "#"
  - main [ref=e59]:
    - generic [ref=e62]:
      - generic [ref=e63]: 当前勾选画师暂无已发布作品
      - button "仅排除已下载" [ref=e65] [cursor=pointer]
  - button "通知" [ref=e67] [cursor=pointer]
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
  16 |       browserLauncher: () => { throw new Error('unexpected browser launcher'); },
  17 |     });
  18 |     const app = await startWaterfallEnv();
  19 |     cleanups.push(app.close);
  20 |     await page.route('**/api/platform/connection', (route) => route.fulfill({ json: { status: 'ok' } }));
  21 |     await page.route(/\/api\/platform\/(?:accounts|login|ports\/\d+\/account)$/, async (route) => {
  22 |       const { pathname } = new URL(route.request().url());
  23 |       await route.fulfill({ response: await route.fetch({ url: new URL(pathname, platform.origin).href }) });
  24 |     });
  25 | 
  26 |     await page.goto(`${app.baseUrl}/#/settings/account`);
  27 |     const danbooru = page.getByRole('region', { name: 'Danbooru', exact: true });
  28 |     await expect(page.getByRole('region', { name: 'Pixiv', exact: true })
  29 |       .getByLabel('Danbooru Cookie')).toHaveCount(0);
  30 |     const settingsCookie = danbooru.getByLabel('Danbooru Cookie');
> 31 |     await settingsCookie.fill('DSESS=expired');
     |                          ^ Error: locator.fill: Test timeout of 30000ms exceeded.
  32 |     await danbooru.getByRole('button', { name: '导入 Cookie' }).click();
  33 |     await expect(danbooru.getByRole('status')).toContainText('Cookie 已失效');
  34 |     await page.screenshot({ path: info.outputPath('settings-rejected.png') });
  35 |     await settingsCookie.fill('DSESS=d-ok-1');
  36 |     await danbooru.getByRole('button', { name: '导入 Cookie' }).click();
  37 |     await expect(danbooru.getByRole('status')).toHaveText('Cookie 已导入');
  38 |     await expect(danbooru.getByTestId('account-uid-D')).toHaveText('d1');
  39 |     await expect(danbooru.getByTestId('account-state')).toHaveText('登录有效');
  40 |     await expect(settingsCookie).toHaveValue('');
  41 |     await page.screenshot({ path: info.outputPath('settings-imported.png') });
  42 | 
  43 |     await page.goto(`${app.baseUrl}/#/dashboard`);
  44 |     const row = page.locator('[data-port="7907"]').getByTestId('port-account');
  45 |     await expect(page.locator('[data-port="7911"]').getByLabel('Danbooru Cookie')).toHaveCount(0);
  46 |     await row.getByLabel('Danbooru Cookie').fill('DSESS=d-ok-1');
  47 |     await row.getByRole('button', { name: '导入 Cookie' }).click();
  48 |     await expect(row.getByRole('status')).toHaveText('Cookie 已导入');
  49 |     await expect(row).toContainText('dan');
  50 |     await expect(row.getByLabel('Danbooru Cookie')).toHaveValue('');
  51 |     await page.screenshot({ path: info.outputPath('port-imported.png') });
  52 |     await page.reload();
  53 |     await expect(row).toContainText('dan');
  54 |     await expect(row.getByRole('button', { name: '重新登录' })).toBeEnabled();
  55 |     expect(errors).toEqual([]);
  56 |   } finally {
  57 |     await page.close();
  58 |     for (const close of cleanups.reverse()) await close();
  59 |   }
  60 | });
  61 | 
```