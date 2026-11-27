# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: platform-accounts.spec.js >> 1096/1044：面板渲染——P/D 登录入口恰两处、Y 无入口、无备注/改名控件、无新增导航项
- Location: tests\e2e\platform-accounts.spec.js:16:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('header')
Expected substring: "画师"
Error: strict mode violation: locator('header') resolved to 2 elements:
    1) <header data-v-421fea13="" data-booted="true" data-testid="topbar" class="topbar v-sheet theme--light v-toolbar v-toolbar--dense v-toolbar--flat v-app-bar v-app-bar--fixed appBar">…</header> aka getByTestId('topbar')
    2) <header class="extension-header">…</header> aka getByText('扩展设置关闭')

Call log:
  - Expect "toContainText" locator('header') with timeout 5000ms
  - waiting for locator('header')

```

# Test source

```ts
  1  | // B02 账号管理面板端到端验收（M1 段验收；方案卷一 §3.3/§5，seq 1096/1097/1098/1099/1044）。
  2  | // 进程内真实服务 + 本地假站点（真实 socket，不连真实平台）；页面只访问 127.0.0.1 同源（裁定三）。
  3  | // 1044 (1)：P/D 登录入口恰两处、Y 无登录入口；1099 (4)：顶栏无新增登录入口。
  4  | import { platformTest as test, expect } from './settings/_extension-fixture.js';
  5  | import { startPlatformE2eEnv } from './fixtures/platform-env.js';
  6  | 
  7  | let env;
  8  | 
  9  | test.beforeAll(async () => {
  10 |   env = await startPlatformE2eEnv();
  11 | });
  12 | test.afterAll(async () => {
  13 |   await env.close();
  14 | });
  15 | 
  16 | test('1096/1044：面板渲染——P/D 登录入口恰两处、Y 无入口、无备注/改名控件、无新增导航项', async ({ page }) => {
  17 |   await page.goto(env.baseUrl);
  18 |   await page.getByTestId('topbar-settings').click();
  19 |   await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
  20 |   const panel = page.getByTestId('account-panel');
  21 |   await expect(panel).toBeVisible();
  22 |   await expect(panel.getByTestId('login-P')).toBeVisible();
  23 |   await expect(panel.getByTestId('login-D')).toBeVisible();
  24 |   // Y 登录入口 0 命中（1044 (1) 不得新建）
  25 |   await expect(panel.getByTestId('login-Y')).toHaveCount(0);
  26 |   // 无备注/改名控件（1096 (1)）：输入框 0 命中
  27 |   await expect(panel.locator('input')).toHaveCount(0);
  28 |   // 无新增导航项（1099 (4)）：AppBar 保持既有单按钮，不含登录入口
  29 |   const header = page.locator('header');
> 30 |   await expect(header).toContainText('画师');
     |                        ^ Error: expect(locator).toContainText(expected) failed
  31 |   await expect(header).not.toContainText('登录');
  32 |   await expect(header).not.toContainText('账号');
  33 | });
  34 | 
  35 | test('1098 (1)(2)(3)：Pixiv 登录——受控窗口流程自动完成（无手贴）、账号恰三字段出现', async ({ page }) => {
  36 |   await page.goto(`${env.baseUrl}/#/settings/account`);
  37 |   await page.getByTestId('login-P').click();
  38 |   // 流程经服务端登录链（假站点真实 socket）自动完成：全程无手贴 Cookie 输入步骤（1098 (2)）
  39 |   await expect(page.getByTestId('account-message')).toBeVisible({ timeout: 5000 });
  40 |   await expect(page.getByTestId('account-row')).toHaveCount(1, { timeout: 5000 });
  41 |   // 恰三字段（1096 (2)）：稳定身份标识、平台当前用户名随平台列展示
  42 |   await expect(page.getByTestId('account-uid-P')).toHaveText('777');
  43 |   await expect(page.getByTestId('account-name-P')).toContainText('777');
  44 |   expect(env.db.prepare('SELECT COUNT(*) AS n FROM platform_account').get().n).toBe(1);
  45 | });
  46 | 
  47 | test('1097 (1)：停用需二次确认——取消不动、确认后行隐藏且服务端凭据移除、不触远端', async ({ page }) => {
  48 |   await page.goto(`${env.baseUrl}/#/settings/account`);
  49 |   await page.getByTestId('login-D').click();
  50 |   await expect(page.getByTestId('account-uid-D')).toHaveText('d1', { timeout: 5000 });
  51 |   const rowsBefore = await page.getByTestId('account-row').count();
  52 |   const credBefore = env.db.prepare('SELECT COUNT(*) AS n FROM platform_credential').get().n;
  53 |   expect(credBefore).toBeGreaterThan(0);
  54 |   const logBefore = env.fakeD.requests.length;
  55 | 
  56 |   await page.getByTestId('account-disable-D').click();
  57 |   const dialog = page.getByTestId('disable-confirm');
  58 |   await expect(dialog).toBeVisible(); // 二次确认出现（1097 (1)）
  59 |   await page.getByTestId('disable-cancel').click();
  60 |   await expect(dialog).toBeHidden();
  61 |   await expect(page.getByTestId('account-uid-D')).toBeVisible();
  62 |   expect(env.db.prepare('SELECT COUNT(*) AS n FROM platform_credential').get().n).toBe(credBefore);
  63 | 
  64 |   await page.getByTestId('account-disable-D').click();
  65 |   await expect(dialog).toBeVisible();
  66 |   await page.getByTestId('disable-ok').click();
  67 |   await expect(page.getByTestId('account-uid-D')).toHaveCount(0, { timeout: 5000 }); // D 行隐藏
  68 |   await expect(page.getByTestId('account-row')).toHaveCount(rowsBefore - 1);
  69 |   expect(env.db.prepare('SELECT COUNT(*) AS n FROM platform_credential').get().n).toBe(credBefore - 1);
  70 |   // 停用不触远端（1097 (3)）：假站点无任何注销/解绑类请求
  71 |   expect(env.fakeD.requests.slice(logBefore).map((r) => r.path)).toEqual([]);
  72 | });
  73 | 
```