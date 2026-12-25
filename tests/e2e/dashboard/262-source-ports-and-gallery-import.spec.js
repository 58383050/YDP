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
  await page.getByTestId('dashboard-tab-other').click();
  const cards = page.getByTestId('port-monitor-other-cards').getByTestId('port-card');
  await expect(cards.getByTestId('port-card-title')).toHaveText([/D.*7907/, /Y.*8377/]);
  await expect(cards.getByTestId('port-card-status-dual')).toHaveText([/D 待核验/, /Y 待核验/]);
  await page.getByTestId('port-monitor-other-cards').screenshot({ path: info.outputPath('source-ports.png') });
});

testWithLibrary('262 / R-24：十张端口卡按端口显示账号并发起登录与退出', async ({ page, env }, info) => {
  const sessions = new Set();
  const requests = [];
  let batches = 0;
  await page.route('**/api/platform/port-accounts', route => {
    batches++;
    return route.fulfill({ json: {} });
  });
  await page.route('**/api/platform/ports/*/account', async (route) => {
    const request = route.request();
    const port = new URL(request.url()).pathname.split('/')[4];
    switch (request.method()) {
      case 'POST':
        requests.push(['login', port]);
        if (!request.postDataJSON().cookie) return route.fulfill({ json: { status: 'awaiting', flowId: 'port-' + port } });
        sessions.add(port);
        return route.fulfill({ json: { status: 'success' } });
      case 'DELETE':
        if (port !== '8377') expect(request.postDataJSON()).toEqual({ platform: port === '7907' ? 'D' : 'P', accountUid: port });
        requests.push(['logout', port]);
        sessions.delete(port);
        return route.fulfill({ json: { loggedOut: true } });
      default:
        return route.fulfill({ contentType: 'application/json', body: JSON.stringify(sessions.has(port)
          ? { accountUid: port, ...(port === '8377' ? {} : { bound: true, savedLoginState: 'valid' }),
              name: `account-${port}`, email: `${port}@example.test` } : null) });
    }
  });
  await page.goto(`${env.baseUrl}/#/dashboard`);
  const ports = [7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918, 7907, 8377];
  for (const port of ports) {
    if (port === 7907) await page.getByTestId('dashboard-tab-other').click();
    const portCard = page.locator(`[data-port="${port}"]`);
    const head = portCard.getByTestId(`port-card-head-${port}`);
    const card = portCard.getByTestId('port-account');
    await expect(card).toBeVisible();
    await expect(portCard.getByTestId('port-card-exit')).toContainText(`代理入口 ${port} · 出口 IP`);
    await card.getByRole('button', { name: '登录', exact: true }).click();
    await expect(card.getByTestId('browser-login-message')).toContainText('无痕窗口');
    await card.locator('input[type=password]').fill('sid=' + port);
    await card.getByRole('button', { name: '导入并校验' }).click();
    await expect(card).toContainText(`${port}@example.test`);
    await expect(card).toContainText(`account-${port}`);
    await expect(head).toHaveAttribute('aria-expanded', 'false');
    const titleBox = await portCard.getByTestId('port-card-title').boundingBox();
    const accountBox = await card.boundingBox();
    const badgeBox = await portCard.getByTestId(`port-card-status-${port}`).boundingBox();
    expect(accountBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width);
    expect(accountBox.x + accountBox.width).toBeLessThanOrEqual(badgeBox.x);
    expect(titleBox.y + titleBox.height / 2).toBeGreaterThan(accountBox.y);
    expect(titleBox.y + titleBox.height / 2).toBeLessThan(accountBox.y + accountBox.height);
    if ([7911, 7907, 8377].includes(port)) {
      await portCard.screenshot({ path: info.outputPath(`account-${port}.png`) });
    }
    if (port === 8377) await expect(card.getByRole('button', { name: '重新登录' })).toBeEnabled();
    else await expect(card).toContainText('平台绑定 · 登录有效');
    await expect(head).toHaveAttribute('aria-expanded', 'false');
    await card.getByRole('button', { name: port === 8377 ? '退出' : '解绑', exact: true }).click();
    await expect(card).toContainText('尚未登录');
  }
  expect(batches).toBeLessThanOrEqual(2);
  expect(requests).toEqual(ports.flatMap((port) => [['login', String(port)], ['login', String(port)], ['logout', String(port)]]));
});

testWithLibrary('654 / R-24：首次读取失败后在 7911 卡内重试并登录', async ({ page, env }, info) => {
  const methods = [];
  let signedIn = false;
  await page.route('**/api/platform/port-accounts', route => {
    methods.push('GET');
    return route.fulfill({ status: 503, json: { error: 'temporarily_unavailable' } });
  });
  await page.route('**/api/platform/ports/7911/account', (route) => {
    const method = route.request().method();
    methods.push(method);
    if (method === 'POST') {
      if (!route.request().postDataJSON().cookie) return route.fulfill({ json: { status: 'awaiting', flowId: 'retry' } });
      signedIn = true;
      return route.fulfill({ json: { status: 'success' } });
    }
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(signedIn
      ? { accountUid: '9001', bound: true, savedLoginState: 'valid', email: null, name: 'Pixiv Tester' } : null) });
  });
  await page.goto(`${env.baseUrl}/#/dashboard`);
  const port = page.locator('[data-port="7911"]');
  const card = port.getByTestId('port-account');
  await expect(card.getByRole('status')).toContainText('temporarily_unavailable');
  await expect(card).not.toContainText('正在读取端口账号');
  await card.screenshot({ path: info.outputPath('account-read-failed.png') });
  await card.getByRole('button', { name: '重试读取', exact: true }).click();
  await expect(card).toContainText('尚未登录');
  await card.getByRole('button', { name: '登录', exact: true }).click();
  await card.getByLabel('Pixiv Cookie', { exact: true }).fill('PHPSESSID=9001_test');
  await card.getByRole('button', { name: '导入并校验' }).click();
  await expect(card).toContainText('Pixiv Tester');
  await expect(card.getByRole('button', { name: '解绑', exact: true })).toBeEnabled();
  await expect(port.getByTestId('port-card-head-7911')).toHaveAttribute('aria-expanded', 'false');
  expect(methods).toEqual(['GET', 'GET', 'POST', 'POST', 'GET']);
  await card.screenshot({ path: info.outputPath('account-read-recovered.png') });
});

test('262 / R-24：生产组合根为十张卡返回实际未登录状态', async ({ page }, info) => {
  const root = info.outputPath('server');
  fs.mkdirSync(root, { recursive: true });
  const server = await startMainServer(root);
  try {
    await page.goto(`${server.baseUrl}/#/dashboard`);
    const ports = [7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918, 7907, 8377];
    for (const port of ports) {
      if (port === 7907) await page.getByTestId('dashboard-tab-D').click();
      if (port === 8377) await page.getByTestId('dashboard-tab-Y').click();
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
