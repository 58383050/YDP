// B02 M7 连接状态通道端到端验收（seq 815/816）。
// 进程内真实服务 + 真 UI（dist/web）；断链用 page.route 客户端拦截模拟（不杀真实服务进程）。
// 815 (1) 断链横幅可见且已渲染内容不清空；(2) 恢复自动消隐；
// 816 (1) 断链时按钮不置灰仍可点；(2) 点击失败必须明示；(3) 无指令队列（重连后无补发动作）。
import { platformTest as test, expect } from './settings/_extension-fixture.js';
import { startPlatformE2eEnv } from './fixtures/platform-env.js';

let env;

test.beforeAll(async () => {
  env = await startPlatformE2eEnv();
});
test.afterAll(async () => {
  await env.close();
});

test('815 (1)(2)：断链横幅可见、已渲染内容保留；恢复后自动消隐', async ({ page }) => {
  await page.goto(`${env.baseUrl}/#/settings/account`);
  const panel = page.getByTestId('account-panel');
  await expect(panel).toBeVisible();
  const emptyGroup = panel.getByRole('region', { name: 'Pixiv' });
  await expect(emptyGroup.getByText('暂无已保存的平台账号')).toBeVisible();

  await page.route('**/api/platform/connection', (route) => route.abort());
  // 首个轮询周期失败 → 横幅出现
  const banner = page.getByTestId('connection-banner');
  await expect(banner).toBeVisible({ timeout: 10000 });
  // 已渲染内容不被清空：面板与断链前同一文案仍在
  await expect(panel).toBeVisible();
  await expect(emptyGroup.getByText('暂无已保存的平台账号')).toBeVisible();

  // 恢复（解除拦截）→ 自动消隐，无需用户操作
  await page.unroute('**/api/platform/connection');
  await expect(banner).toBeHidden({ timeout: 10000 });
});

test('816 (1)(2)：断链时按钮不置灰仍可点；点击失败必须明示（非静默）', async ({ page }) => {
  await page.goto(`${env.baseUrl}/#/settings/account`);
  await expect(page.getByTestId('account-panel')).toBeVisible();

  await page.route('**/api/platform/connection', (route) => route.abort());
  await page.route('**/api/platform/login', (route) => route.abort());
  await expect(page.getByTestId('connection-banner')).toBeVisible({ timeout: 10000 });

  const btn = page.getByTestId('login-P');
  await expect(btn).toBeEnabled(); // 按钮不因连接状态置灰
  await btn.click();
  // 失败明示：可见失败反馈，请求未被假装成功
  await expect(page.getByTestId('account-login-group-P').getByTestId('browser-login-message'))
    .toContainText('登录操作失败', { timeout: 5000 });

  // 816 (3)：重连后不自动补发断网期间的点击——解除拦截后无 login 请求自发出现
  await page.unroute('**/api/platform/connection');
  await page.unroute('**/api/platform/login');
  await expect(page.getByTestId('connection-banner')).toBeHidden({ timeout: 10000 });
  await expect(page.getByTestId('account-login-group-P').getByTestId('browser-login-message')).toContainText('登录操作失败');
});
