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
  await expect(panel.getByLabel('导入平台').locator('option[value=D]')).toHaveText('Danbooru（推荐登录）');
  // Y 登录入口 0 命中（1044 (1) 不得新建）
  await expect(panel.getByTestId('login-Y')).toHaveCount(0);
  // 无备注/改名控件（1096 (1)）：输入框 0 命中
  await expect(panel.getByTestId('account-list').locator('input')).toHaveCount(0);
  // 无新增导航项（1099 (4)）：AppBar 保持既有单按钮，不含登录入口
  const header = page.getByTestId('topbar');
  await expect(header.getByRole('button', { name: '画师列表', exact: true })).toBeVisible();
  await expect(header).not.toContainText('登录');
  await expect(header).not.toContainText('账号');
});

test('1098：Pixiv 登录链接及导入会话后账号显示平台、UID 和用户名', async ({ page }) => {
  await page.goto(`${env.baseUrl}/#/settings/account`);
  await page.getByTestId('login-P').click();
  await expect(page.getByText(`${env.fakeP.origin}/login.php`, { exact: true })).toBeVisible();
  const pixiv = page.getByRole('form', { name: 'Pixiv Cookie 导入' });
  await pixiv.getByLabel('Pixiv Cookie', { exact: true }).fill('PHPSESSID=777_sid-ok-1');
  await pixiv.getByRole('button', { name: '导入并校验' }).click();
  await expect(page.getByTestId('account-row')).toHaveCount(1, { timeout: 5000 });
  // 恰三字段（1096 (2)）：稳定身份标识、平台当前用户名随平台列展示
  await expect(page.getByTestId('account-uid-P')).toHaveText('777');
  await expect(page.getByTestId('account-name-P')).toHaveText('pixiv-user');
  expect(env.db.prepare('SELECT COUNT(*) AS n FROM platform_account').get().n).toBe(1);
});

test('1097 (1)：停用需二次确认——取消不动、确认后行隐藏且服务端凭据移除、不触远端', async ({ page }) => {
  await page.goto(`${env.baseUrl}/#/settings/account`);
  await page.getByLabel('导入平台').selectOption('D');
  const danbooru = page.getByRole('form', { name: 'Danbooru Cookie 导入' });
  await danbooru.getByLabel('Danbooru Cookie', { exact: true }).fill('DSESS=d-ok-1');
  await danbooru.getByRole('button', { name: '导入并校验' }).click();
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
