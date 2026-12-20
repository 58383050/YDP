import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startPlatformEnv, pixivHomepage } from '../../integration/platform/_fixture.js';
import { invalidateSession } from '../../../src/server/platform/sessions.js';
import { encryptCredential } from '../../../src/server/platform/accounts/credential-cipher.js';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('1098 saves a note on the account row and reloads it from a restarted service', async ({ page }, info) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-note-'));
  const cleanups = [];
  const hooks = { after: (action) => cleanups.push(action) };
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`${message.location().url} ${message.text()}`);
  });
  try {
    let platform = await startPlatformEnv(hooks, {
      dataDir,
      request: async () => ({ status: 200, body: pixivHomepage({ id: '777', name: 'pixiv-user' }) }),
    });
    const dashboard = await startWaterfallEnv();
    cleanups.push(dashboard.close);
    await page.route('**/api/platform/connection', (route) => route.fulfill({ json: { status: 'ok' } }));
    await page.route((url) => /^\/api\/platform\/(?:port-accounts|ports|ports\/\d+\/account|login|login\/[^/]+)$/.test(url.pathname), async (route) => {
      const { pathname, search } = new URL(route.request().url());
      await route.fulfill({ response: await route.fetch({ url: new URL(pathname + search, platform.origin).href }) });
    });
    await page.goto(`${dashboard.baseUrl}/#/dashboard`);
    const row = page.locator('[data-port="7911"]').getByTestId('port-account');
    await row.getByRole('button', { name: '登录', exact: true }).click();
    await row.getByLabel('Pixiv Cookie', { exact: true }).fill('PHPSESSID=777_fixture');
    await row.getByRole('button', { name: '导入并校验' }).click();
    await expect(row).toContainText('pixiv-user');
    const note = row.getByRole('textbox', { name: '账号备注' });
    const save = row.getByRole('button', { name: '保存备注' });
    await expect(note).toBeVisible();
    const unbindButton = await row.getByRole('button', { name: '解绑' }).boundingBox();
    const saveButton = await save.boundingBox();
    expect(saveButton.y).toBeCloseTo(unbindButton.y, 0);
    await row.screenshot({ path: info.outputPath('note-before-save.png') });
    await note.fill('工作账号');
    const saved = page.waitForResponse((response) => response.request().method() === 'PATCH');
    await save.click();
    expect((await saved).ok()).toBeTruthy();
    await expect(save).toBeDisabled();
    await row.screenshot({ path: info.outputPath('note-after-save.png') });
    await platform.close();
    platform = await startPlatformEnv(hooks, { dataDir });
    await page.reload();
    await expect(note).toHaveValue('工作账号');
    await row.screenshot({ path: info.outputPath('note-after-restart.png') });
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    for (const close of cleanups.reverse()) await close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('1098 7912 updates an unknown UID in place and follows settings unbind without reload', async ({ page }) => {
  const cleanups = [];
  try {
    const platform = await startPlatformEnv({ after: close => cleanups.push(close) }, {
      request: async () => ({ status: 200, body: pixivHomepage({ id: '777', name: 'pixiv-user' }) }),
    });
    invalidateSession('P');
    const id = platform.repo.upsertAccount({ platform: 'P', accountUid: '777', platformUsername: 'old', now: Date.now() });
    platform.repo.saveCredential(id, { ...encryptCredential('test-key', 'PHPSESSID=777_old'), now: Date.now() });
    platform.repo.bindPortAccount(7911, { id });
    const app = await startWaterfallEnv();
    cleanups.push(app.close);
    await page.route((url) => /^\/api\/platform\/(?:accounts|login|port-accounts|ports|ports\/\d+\/account)$/.test(url.pathname), async route => {
      const { pathname, search } = new URL(route.request().url());
      const url = new URL(pathname + search, platform.origin).href;
      await route.fulfill({ response: await route.fetch({ url }) });
    });
    await page.goto(app.baseUrl + '/#/dashboard');
    const sibling = page.locator('[data-port="7911"]').getByTestId('port-account');
    await expect(sibling).toContainText('暂无可信状态');
    const card = page.locator('[data-port="7912"]').getByTestId('port-account');
    await card.getByRole('button', { name: '登录', exact: true }).click();
    await card.getByLabel('Pixiv Cookie', { exact: true }).fill('PHPSESSID=777_fixture');
    await card.getByRole('button', { name: '导入并校验' }).click();
    await expect(card).toContainText('平台绑定 · 登录有效');
    await expect(sibling).toContainText('平台绑定 · 登录有效');
    await expect(sibling).toContainText('pixiv-user');
    await page.getByTestId('topbar-settings').click();
    await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
    const group = page.getByRole('region', { name: 'Pixiv', exact: true });
    await expect(group.getByTestId('account-row')).toHaveCount(1);
    await expect(group.getByTestId('account-uid-P')).toHaveText('777');
    await expect(group.getByTestId('account-state')).toHaveText('登录有效');
    await expect(group).not.toContainText('独立登录');
    await group.getByRole('button', { name: '解绑 7912' }).click();
    await expect(card).toContainText('尚未登录');
    await expect(group.getByTestId('account-state')).toHaveText('登录有效');
  } finally {
    await page.close();
    for (const close of cleanups.reverse()) await close();
  }
});
