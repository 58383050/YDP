import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';
import { startMainServer } from '../fixtures/main-server.js';

const testWithLibrary = test.extend({
  env: async ({ page }, use) => {
    const env = await startWaterfallEnv();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await use(env);
      expect(errors).toEqual([]);
    } finally {
      await page.close();
      await env.close();
    }
  },
});

testWithLibrary('262 / R-26：浏览器显示 D 7907 和 Y 8377', async ({ page, env }, info) => {
  await page.goto(`${env.baseUrl}/#/dashboard`);
  const cards = page.getByTestId('port-monitor-other').getByTestId('port-card');
  await expect(cards.getByTestId('port-card-title')).toHaveText([/D.*7907/, /Y.*8377/]);
  await expect(cards.getByTestId('port-card-status-dual')).toHaveText([/D 当前未知/, /Y 当前未知/]);
  await page.getByTestId('port-monitor-other').screenshot({ path: info.outputPath('source-ports.png') });
});

testWithLibrary('262 / R-24：十张端口卡按端口显示账号并发起登录与退出', async ({ page, env }, info) => {
  const sessions = new Set();
  const requests = [];
  await page.route('**/api/platform/login/port-7911', async (route) => {
    sessions.add('7911');
    await route.fulfill({ json: { status: 'success' } });
  });
  await page.route('**/api/platform/ports/*/account', async (route) => {
    const request = route.request();
    const port = new URL(request.url()).pathname.split('/')[4];
    switch (request.method()) {
      case 'POST':
        requests.push(['login', port]);
        if (port === '7911') return route.fulfill({ json: { status: 'awaiting', flowId: 'port-7911' } });
        sessions.add(port);
        return route.fulfill({ json: { status: 'success' } });
      case 'DELETE':
        requests.push(['logout', port]);
        sessions.delete(port);
        return route.fulfill({ json: { loggedOut: true } });
      default:
        return route.fulfill({ contentType: 'application/json', body: JSON.stringify(sessions.has(port)
          ? { name: `account-${port}`, email: `${port}@example.test` } : null) });
    }
  });
  await page.goto(`${env.baseUrl}/#/dashboard`);
  const ports = [7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918, 7907, 8377];
  for (const port of ports) {
    await page.getByTestId(`port-card-head-${port}`).click();
    const card = page.locator(`[data-port="${port}"]`).getByTestId('port-account');
    await card.getByRole('button', { name: '登录', exact: true }).click();
    await expect(card).toContainText(`名字：account-${port}`);
    await expect(card).toContainText(`邮箱：${port}@example.test`);
    if ([7911, 7907, 8377].includes(port)) {
      await card.screenshot({ path: info.outputPath(`account-${port}.png`) });
    }
    await card.getByRole('button', { name: '退出', exact: true }).click();
    await expect(card).toContainText('尚未登录');
  }
  expect(requests).toEqual(ports.flatMap((port) => [['login', String(port)], ['logout', String(port)]]));
});

test('262 / R-24：生产组合根为十张卡返回实际未登录状态', async ({ page }, info) => {
  const root = info.outputPath('server');
  fs.mkdirSync(root, { recursive: true });
  const server = await startMainServer(root);
  try {
    await page.goto(`${server.baseUrl}/#/dashboard`);
    const ports = [7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918, 7907, 8377];
    for (const port of ports) {
      const state = page.waitForResponse((reply) =>
        new URL(reply.url()).pathname === `/api/platform/ports/${port}/account`);
      await page.getByTestId(`port-card-head-${port}`).click();
      expect(await (await state).json()).toBeNull();
      const account = page.locator(`[data-port="${port}"]`).getByTestId('port-account');
      await expect(account).toContainText('尚未登录');
      await expect(account.getByRole('button', { name: '登录', exact: true })).toBeEnabled();
    }
  } finally {
    await page.close();
    await server.close();
  }
});

testWithLibrary('262：核验切换后刷新已打开的画师列表', async ({ page, env }, info) => {
  fs.mkdirSync(env.libRoot, { recursive: true });
  const target = path.join(path.dirname(env.libRoot), 'new-library');
  fs.mkdirSync(path.join(target, 'closing-nine-local'), { recursive: true });
  await page.route('**/api/backup/list', (route) => route.fulfill({ json: { items: [] } }));
  await page.goto(env.baseUrl);
  const artists = page.getByTestId('artist-panel');
  if (!(await artists.isVisible())) await page.getByTestId('panel-toggle').click();
  await expect(artists).toBeVisible();
  await expect(artists.getByText('closing-nine-local', { exact: true })).toHaveCount(0);

  await page.getByTestId('topbar-settings').click();
  await page.getByRole('button', { name: '数据管理', exact: true }).click();
  await page.getByRole('button', { name: '打开备份、恢复与图库管理' }).click();
  const migration = page.getByTestId('migration-panel');
  await migration.getByTestId('migration-target-gallery').fill(target);
  await migration.locator('input[name="migration-mode-gallery"][value="manual"]').check();
  await migration.getByTestId('migration-start').click();
  await expect(migration.getByTestId('migration-status')).toContainText('迁移完成');
  await expect(migration.getByTestId('migration-scan-result')).toContainText('新增 1，移除 0');
  await expect(migration.getByTestId('migration-current-gallery')).toHaveText(target);
  await migration.screenshot({ path: info.outputPath('gallery-switch.png') });
  await page.getByTestId('data-management-close').click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('settings-extension')).toBeHidden();
  await page.getByTestId('settings-close').click();
  await expect(page.getByTestId('settings-drawer')).toBeHidden();
  await expect(artists.getByText('closing-nine-local', { exact: true })).toBeVisible();
  await artists.screenshot({ path: info.outputPath('imported-artist.png') });
});
