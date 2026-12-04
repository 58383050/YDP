# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings\1098-pixiv-home-login.spec.js >> 1098 受控 Chrome 停在 Pixiv 首页，慢登录仍显示已保存
- Location: tests\e2e\settings\1098-pixiv-home-login.spec.js:5:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByTestId('account-message')
Expected substring: "请在受控浏览器窗口完成登录"
Received string:    "已打开系统默认浏览器"
Timeout: 5000ms

Call log:
  - Expect "toContainText" getByTestId('account-message') with timeout 5000ms
  - waiting for getByTestId('account-message')
    14 × locator resolved to <div data-v-0ca70531="" aria-live="polite" data-testid="account-message" class="account-panel__feedback">已打开系统默认浏览器</div>
       - unexpected value "已打开系统默认浏览器"

```

```yaml
- text: 已打开系统默认浏览器
```

# Test source

```ts
  1  | import { expect, shot, test } from '../fixtures/proof.js';
  2  | import { startPlatformE2eEnv } from '../fixtures/platform-env.js';
  3  | 
  4  | test('1098 Pixiv 与 Danbooru 可分别等待导入，Pixiv 在线核验失败后可重试', async ({ page }, info) => {
  5  |   const env = await startPlatformE2eEnv();
  6  |   try {
  7  |     env.fakeP.state.mode = 'nologin';
  8  |     await page.goto(`${env.baseUrl}/#/settings/account`);
  9  |     await page.getByTestId('login-P').click();
  10 |     const pixivLink = page.getByText(`${env.fakeP.origin}/login.php`, { exact: true });
  11 |     await expect(pixivLink).toBeVisible();
  12 |     await page.getByTestId('login-D').click();
  13 |     const danbooruLink = page.getByText(`${env.fakeD.origin}/login`, { exact: true });
  14 |     await expect(danbooruLink).toBeVisible();
  15 |     await shot(info, page, 'both-awaiting');
  16 | 
  17 |     const pixiv = page.getByRole('form', { name: 'Pixiv Cookie 导入' });
  18 |     await pixiv.getByLabel('Pixiv Cookie 文件').setInputFiles({
  19 |       name: 'pixiv.txt', mimeType: 'text/plain', buffer: Buffer.from('Cookie: PHPSESSID=777_sid-ok-1\n'),
  20 |     });
  21 |     await pixiv.getByRole('button', { name: '导入 Cookie' }).click();
  22 |     await expect(pixiv.getByRole('status')).toContainText('Cookie 已失效');
  23 |     await expect(pixivLink).toBeVisible();
  24 |     await expect(page.getByTestId('account-uid-P')).toHaveCount(0);
  25 | 
  26 |     env.fakeP.state.mode = 'ok';
  27 |     await pixiv.getByRole('button', { name: '导入 Cookie' }).click();
  28 |     await expect(page.getByTestId('account-uid-P')).toHaveText('777');
  29 |     await expect(pixivLink).toHaveCount(0);
  30 |     await expect(danbooruLink).toBeVisible();
> 31 |     await shot(info, page, 'pixiv-saved');
     |                            ^ Error: expect(locator).toContainText(expected) failed
  32 | 
  33 |     const danbooru = page.getByRole('form', { name: 'Danbooru Cookie 导入' });
  34 |     await danbooru.getByLabel('Danbooru Cookie', { exact: true }).fill('DSESS=d-ok-1');
  35 |     await danbooru.getByRole('button', { name: '导入 Cookie' }).click();
  36 |     await expect(page.getByTestId('account-uid-D')).toHaveText('d1');
  37 |     await expect(page.getByTestId('account-uid-P')).toHaveText('777');
  38 |     await expect(danbooruLink).toHaveCount(0);
  39 |   } finally {
  40 |     await env.close();
  41 |   }
  42 | });
  43 | 
```