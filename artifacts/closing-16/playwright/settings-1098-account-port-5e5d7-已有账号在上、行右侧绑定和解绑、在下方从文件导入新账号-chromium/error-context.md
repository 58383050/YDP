# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings\1098-account-port-binding.spec.js >> 1098 已有账号在上、行右侧绑定和解绑、在下方从文件导入新账号
- Location: tests\e2e\settings\1098-account-port-binding.spec.js:5:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('account-list').getByTestId('account-row').getByRole('button', { name: '解绑 7907' })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByTestId('account-list').getByTestId('account-row').getByRole('button', { name: '解绑 7907' }) with timeout 5000ms
  - waiting for getByTestId('account-list').getByTestId('account-row').getByRole('button', { name: '解绑 7907' })

```

```yaml
- banner:
  - button "画师": ≡
  - searchbox "当前勾选画师"
  - button "下载"
  - button "仪表盘"
  - button "暗色"
  - button "全屏"
  - button "设置"
  - button "退出"
- main:
  - text: 瀑布流读取失败：HTTP 404
  - button "仅排除已下载"
- button "通知"
```

# Test source

```ts
  1  | import { expect, shot, test } from '../fixtures/proof.js';
  2  | import { startPlatformE2eEnv } from '../fixtures/platform-env.js';
  3  | import { httpGet } from '../../../src/server/platform/http-get.js';
  4  | 
  5  | test('1098 已有账号在上、行右侧绑定和解绑、在下方从文件导入新账号', async ({ page }, info) => {
  6  |   const env = await startPlatformE2eEnv();
  7  |   try {
  8  |     const request = page.request;
  9  |     const api = env.baseUrl + '/api/platform';
  10 |     const seed = await request.post(api + '/login', { data: { platform: 'D', cookie: 'DSESS=d-ok-1' } });
  11 |     expect((await seed.json()).status).toBe('success');
  12 |     await page.goto(`${env.baseUrl}/#/settings/account`);
  13 |     const list = page.getByTestId('account-list');
  14 |     const login = page.getByTestId('account-new-login');
  15 |     const row = list.getByTestId('account-row');
  16 |     await expect(row.getByTestId('account-uid-D')).toHaveText('d1');
  17 |     await expect(login.getByTestId('login-P')).toBeVisible();
  18 |     await expect(login.getByTestId('login-D')).toBeVisible();
  19 |     expect((await list.boundingBox()).y).toBeLessThan((await login.boundingBox()).y);
  20 |     const input = row.getByRole('textbox', { name: '本地代理端口' });
  21 |     expect((await input.boundingBox()).x).toBeGreaterThan((await row.getByTestId('account-state').boundingBox()).x);
  22 |     await input.fill('7907');
  23 |     await row.getByRole('button', { name: '绑定', exact: true }).click();
  24 |     await expect(row.getByRole('status')).toHaveText('已绑定端口 7907');
  25 |     expect(await (await request.get(api + '/ports/7907/account')).json()).toMatchObject({ accountUid: 'd1' });
  26 |     await shot(info, page, 'bound');
  27 |     await page.reload();
> 28 |     await expect(row.getByRole('button', { name: '解绑 7907' })).toBeVisible();
     |                                                                ^ Error: expect(locator).toBeVisible() failed
  29 |     await row.getByRole('button', { name: '解绑 7907' }).click();
  30 |     await expect(row.getByRole('status')).toHaveText('已解绑端口 7907');
  31 |     expect(await (await request.get(api + '/ports/7907/account')).json()).toBeNull();
  32 |     await shot(info, page, 'unbound');
  33 |     await login.getByLabel('Danbooru Cookie 文件').setInputFiles({
  34 |       name: 'danbooru.txt', mimeType: 'text/plain', buffer: Buffer.from('DSESS=d-ok-2\n'),
  35 |     });
  36 |     await login.getByRole('button', { name: '导入 Cookie' }).click();
  37 |     await expect(list.getByTestId('account-uid-D')).toHaveText(['d1', 'd2']);
  38 |     await shot(info, page, 'imported');
  39 |   } finally {
  40 |     await env.close();
  41 |   }
  42 | });
  43 | 
  44 | test('1098 在下方选择代理，复制登录链接并重新打开受控浏览器', async ({ page, context }, info) => {
  45 |   let opened;
  46 |   let reopened = 0;
  47 |   let complete = false;
  48 |   const env = await startPlatformE2eEnv({
  49 |     request: (url, { egress, ...options }) => httpGet(url, options),
  50 |     browserLauncher: async (options) => {
  51 |       opened = options;
  52 |       return {
  53 |         cookies: async () => complete ? 'DSESS=d-ok-1' : '',
  54 |         reopen: async () => { reopened++; },
  55 |         close: async () => {},
  56 |       };
  57 |     },
  58 |   });
  59 |   try {
  60 |     await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: env.baseUrl });
  61 |     await page.goto(`${env.baseUrl}/#/settings/account`);
  62 |     const login = page.getByTestId('account-new-login');
  63 |     await login.getByLabel('Danbooru 登录代理').selectOption({ label: '7907' });
  64 |     await login.getByTestId('login-D').click();
  65 |     await expect(login.getByText(opened?.loginUrl ?? `${env.fakeD.origin}/login`, { exact: true })).toBeVisible();
  66 |     expect(opened.port).toBe(7907);
  67 |     await login.getByRole('button', { name: '复制链接' }).click();
  68 |     await expect(login.getByTestId('account-message')).toHaveText('已复制登录链接');
  69 |     expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(opened.loginUrl);
  70 |     await login.getByRole('button', { name: '重新打开' }).click();
  71 |     await expect(login.getByTestId('account-message')).toHaveText('已打开受控浏览器');
  72 |     expect(reopened).toBe(1);
  73 |     await shot(info, page, 'login-link');
  74 |     complete = true;
  75 |     await expect(page.getByTestId('account-list').getByTestId('account-uid-D')).toHaveText('d1');
  76 |     await expect(login.getByRole('button', { name: '重新打开' })).toHaveCount(0);
  77 |   } finally {
  78 |     await env.close();
  79 |   }
  80 | });
  81 | 
```