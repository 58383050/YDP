# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings\1098-account-port-binding.spec.js >> 1098 在下方选择代理、复制并重开系统浏览器链接、取消后重新登录并导入
- Location: tests\e2e\settings\1098-account-port-binding.spec.js:48:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('account-new-login').getByText('http://127.0.0.1:13849/login', { exact: true })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByTestId('account-new-login').getByText('http://127.0.0.1:13849/login', { exact: true }) with timeout 5000ms
  - waiting for getByTestId('account-new-login').getByText('http://127.0.0.1:13849/login', { exact: true })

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
- dialog "扩展设置":
  - banner:
    - heading "扩展设置" [level=2]
    - button "关闭扩展设置": 关闭
  - tablist "扩展设置分区":
    - tab "平台账号管理" [selected]
    - tab "来源优先级"
    - tab "数据管理"
  - tabpanel "平台账号管理":
    - heading "已有账号" [level=2]
    - region "Pixiv":
      - heading "Pixiv" [level=3]
      - text: 尚未登录
    - region "Danbooru":
      - heading "Danbooru" [level=3]
      - text: 尚未登录
    - region "新账号登录":
      - heading "新账号登录" [level=2]
      - heading "Pixiv" [level=3]
      - text: Pixiv 登录代理
      - combobox "Pixiv 登录代理":
        - option "默认连接" [selected]
        - option "7911"
        - option "7912"
        - option "7913"
        - option "7914"
        - option "7915"
        - option "7916"
        - option "7917"
        - option "7918"
      - link "Pixiv 登录（受控浏览器）":
        - /url: "#"
      - heading "Danbooru" [level=3]
      - text: Danbooru 登录代理
      - combobox "Danbooru 登录代理":
        - option "默认连接"
        - option "7907" [selected]
      - link "Danbooru 登录":
        - /url: "#"
      - textbox "Danbooru Cookie":
        - /placeholder: 粘贴 Danbooru Cookie
      - button "选择 Cookie 文件"
      - button "导入 Cookie" [disabled]
      - text: 登录失败：browser_launch_failed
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
  28 |     await page.getByTestId('topbar-settings').click();
  29 |     await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
  30 |     await expect(row.getByRole('button', { name: '解绑 7907' })).toBeVisible();
  31 |     await row.getByRole('button', { name: '解绑 7907' }).click();
  32 |     await expect(row.getByRole('status')).toHaveText('已解绑端口 7907');
  33 |     expect(await (await request.get(api + '/ports/7907/account')).json()).toBeNull();
  34 |     await shot(info, page, 'unbound');
  35 |     await login.getByLabel('Danbooru Cookie 文件').setInputFiles({
  36 |       name: 'danbooru.txt', mimeType: 'text/plain', buffer: Buffer.from('DSESS=d-ok-2\n'),
  37 |     });
  38 |     await login.getByRole('button', { name: '导入 Cookie' }).click();
  39 |     await expect(list.getByTestId('account-uid-D')).toHaveText(['d1', 'd2']);
  40 |     await list.getByTestId('account-row').filter({ hasText: 'd2' }).getByRole('button', { name: '刷新' }).click();
  41 |     await expect(login.getByTestId('account-message')).toHaveText('账号 d2 的登录状态已刷新');
  42 |     await shot(info, page, 'imported');
  43 |   } finally {
  44 |     await env.close();
  45 |   }
  46 | });
  47 | 
  48 | test('1098 在下方选择代理、复制并重开系统浏览器链接、取消后重新登录并导入', async ({ page, context }, info) => {
  49 |   const opened = [];
  50 |   const env = await startPlatformE2eEnv({
  51 |     request: (url, { egress, ...options }) => httpGet(url, options),
  52 |     openBrowser: async (url) => { opened.push(url); },
  53 |     browserLauncher: () => { throw new Error('unexpected controlled browser'); },
  54 |   });
  55 |   try {
  56 |     await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: env.baseUrl });
  57 |     await page.goto(`${env.baseUrl}/#/settings/account`);
  58 |     const login = page.getByTestId('account-new-login');
  59 |     await login.getByLabel('Danbooru 登录代理').selectOption({ label: '7907' });
  60 |     await login.getByTestId('login-D').click();
  61 |     const url = `${env.fakeD.origin}/login`;
> 62 |     await expect(login.getByText(url, { exact: true })).toBeVisible();
     |                                                         ^ Error: expect(locator).toBeVisible() failed
  63 |     expect(opened).toEqual([url]);
  64 |     await login.getByRole('button', { name: '复制链接' }).click();
  65 |     await expect(login.getByTestId('account-message')).toHaveText('已复制登录链接');
  66 |     expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  67 |     await login.getByRole('button', { name: '重新打开' }).click();
  68 |     await expect(login.getByTestId('account-message')).toHaveText('已打开系统默认浏览器');
  69 |     expect(opened).toEqual([url, url]);
  70 |     await shot(info, page, 'login-link');
  71 |     await login.getByRole('button', { name: '取消登录' }).click();
  72 |     await expect(login.getByText(url, { exact: true })).toHaveCount(0);
  73 |     await expect(login.getByTestId('account-message')).toHaveText('已取消登录');
  74 |     await login.getByTestId('login-D').click();
  75 |     await expect(login.getByText(url, { exact: true })).toBeVisible();
  76 |     await login.getByLabel('Danbooru Cookie', { exact: true }).fill('DSESS=d-ok-1');
  77 |     await login.getByRole('button', { name: '导入 Cookie' }).last().click();
  78 |     await expect(page.getByTestId('account-list').getByTestId('account-uid-D')).toHaveText('d1');
  79 |     await expect(login.getByRole('button', { name: '重新打开' })).toHaveCount(0);
  80 |   } finally {
  81 |     await env.close();
  82 |   }
  83 | });
  84 | 
```