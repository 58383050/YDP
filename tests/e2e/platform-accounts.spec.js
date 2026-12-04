// B02 账号管理面板端到端验收（M1 段验收；方案卷一 §3.3/§5，seq 1096/1097/1098/1099/1044）。
// 进程内真实服务 + 本地假站点（真实 socket，不连真实平台）；页面只访问 127.0.0.1 同源（裁定三）。
// 1044 (1)：P/D 登录入口恰两处、Y 无登录入口；1099 (4)：顶栏无新增登录入口。
import { platformTest as test, expect } from './settings/_extension-fixture.js';
import { startPlatformE2eEnv } from './fixtures/platform-env.js';

let env;

test.beforeAll(async () => {
  env = await startPlatformE2eEnv();
});
test.afterAll(async () => {
  await env.close();
});

test('1096/1044：面板渲染——P/D 登录入口恰两处、Y 无入口、无备注/改名控件、无新增导航项', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.getByTestId('topbar-settings').click();
  await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
  const panel = page.getByTestId('account-panel');
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId('login-P')).toBeVisible();
  await expect(panel.getByTestId('login-D')).toBeVisible();
  // Y 登录入口 0 命中（1044 (1) 不得新建）
  await expect(panel.getByTestId('login-Y')).toHaveCount(0);
  // 无备注/改名控件（1096 (1)）：输入框 0 命中
  await expect(panel.locator('input')).toHaveCount(0);
  // 无新增导航项（1099 (4)）：AppBar 保持既有单按钮，不含登录入口
  const header = page.getByTestId('topbar');
  await expect(header.getByRole('button', { name: '画师', exact: true })).toBeVisible();
  await expect(header).not.toContainText('登录');
  await expect(header).not.toContainText('账号');
});

test('1098 (1)(2)(3)：Pixiv 登录——受控窗口流程自动完成（无手贴）、账号恰三字段出现', async ({ page }) => {
  await page.goto(`${env.baseUrl}/#/settings/account`);
  await page.getByTestId('login-P').click();
  // 流程经服务端登录链（假站点真实 socket）自动完成：全程无手贴 Cookie 输入步骤（1098 (2)）
  await expect(page.getByTestId('account-message')).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId('account-row')).toHaveCount(1, { timeout: 5000 });
  // 恰三字段（1096 (2)）：稳定身份标识、平台当前用户名随平台列展示
  await expect(page.getByTestId('account-uid-P')).toHaveText('777');
  await expect(page.getByTestId('account-name-P')).toHaveText('pixiv-user');
  expect(env.db.prepare('SELECT COUNT(*) AS n FROM platform_account').get().n).toBe(1);
});

test('1097 (1)：停用需二次确认——取消不动、确认后行隐藏且服务端凭据移除、不触远端', async ({ page }) => {
  await page.goto(`${env.baseUrl}/#/settings/account`);
  await page.getByTestId('login-D').click();
  await expect(page.getByTestId('account-uid-D')).toHaveText('d1', { timeout: 5000 });
  const rowsBefore = await page.getByTestId('account-row').count();
  const credBefore = env.db.prepare('SELECT COUNT(*) AS n FROM platform_credential').get().n;
  expect(credBefore).toBeGreaterThan(0);
  const logBefore = env.fakeD.requests.length;

  await page.getByTestId('account-disable-D').click();
  const dialog = page.getByTestId('disable-confirm');
  await expect(dialog).toBeVisible(); // 二次确认出现（1097 (1)）
  await page.getByTestId('disable-cancel').click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('account-uid-D')).toBeVisible();
  expect(env.db.prepare('SELECT COUNT(*) AS n FROM platform_credential').get().n).toBe(credBefore);

  await page.getByTestId('account-disable-D').click();
  await expect(dialog).toBeVisible();
  await page.getByTestId('disable-ok').click();
  await expect(page.getByTestId('account-uid-D')).toHaveCount(0, { timeout: 5000 }); // D 行隐藏
  await expect(page.getByTestId('account-row')).toHaveCount(rowsBefore - 1);
  expect(env.db.prepare('SELECT COUNT(*) AS n FROM platform_credential').get().n).toBe(credBefore - 1);
  // 停用不触远端（1097 (3)）：假站点无任何注销/解绑类请求
  expect(env.fakeD.requests.slice(logBefore).map((r) => r.path)).toEqual([]);
});
