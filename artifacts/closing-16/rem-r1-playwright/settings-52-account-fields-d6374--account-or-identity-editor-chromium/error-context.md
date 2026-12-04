# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings\52-account-fields.spec.js >> 52 accounts show identity and port binding without a preferred-account or identity editor
- Location: tests\e2e\settings\52-account-fields.spec.js:8:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByTestId('account-panel').getByTestId('account-new-login').getByRole('form', { name: 'Pixiv Cookie 导入' }).getByRole('button', { name: '导入 Cookie' })

```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { startPlatformE2eEnv } from '../fixtures/platform-env.js';
  3  | 
  4  | let env;
  5  | test.beforeAll(async () => { env = await startPlatformE2eEnv(); });
  6  | test.afterAll(async () => { await env.close(); });
  7  | 
  8  | test('52 accounts show identity and port binding without a preferred-account or identity editor', async ({ page }, info) => {
  9  |   await page.goto(env.baseUrl);
  10 |   await page.getByTestId('topbar-settings').click();
  11 |   await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
  12 |   const panel = page.getByTestId('account-panel');
  13 |   const pixiv = panel.getByRole('region', { name: 'Pixiv', exact: true });
  14 |   const danbooru = panel.getByRole('region', { name: 'Danbooru', exact: true });
  15 |   const login = panel.getByTestId('account-new-login');
  16 |   await login.getByLabel('Pixiv Cookie', { exact: true }).fill('PHPSESSID=777_sid-ok-1');
> 17 |   await login.getByRole('form', { name: 'Pixiv Cookie 导入' }).getByRole('button', { name: '导入并校验' }).click();
     |                                                                                                         ^ Error: locator.click: Test timeout of 30000ms exceeded.
  18 |   await expect(pixiv.getByTestId('account-uid-P')).toHaveText('777');
  19 |   await login.getByLabel('Danbooru Cookie', { exact: true }).fill('DSESS=d-ok-1');
  20 |   await login.getByRole('form', { name: 'Danbooru Cookie 导入' }).getByRole('button', { name: '导入并校验' }).click();
  21 |   await expect(danbooru.getByTestId('account-uid-D')).toHaveText('d1');
  22 |   for (const group of [pixiv, danbooru]) {
  23 |     await expect(group.getByTestId('account-state')).toHaveText('登录有效');
  24 |   }
  25 |   for (const group of [pixiv, danbooru]) {
  26 |     await expect(group.locator('input, select, textarea')).toHaveCount(1);
  27 |     await expect(group.getByLabel('本地代理端口')).toBeVisible();
  28 |   }
  29 |   await expect(login.getByLabel('Danbooru Cookie', { exact: true })).toHaveAttribute('type', 'password');
  30 |   await expect(panel.getByText(/默认账号|首选账号|备注|改名|画师来源UID/)).toHaveCount(0);
  31 |   await page.screenshot({ path: info.outputPath('52-account.png') });
  32 | });
  33 | 
```