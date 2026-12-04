import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startPlatformEnv, pixivHomepage } from '../../integration/platform/_fixture.js';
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
    await page.route(/\/api\/platform\/(?:ports\/\d+\/account|login\/[^/]+)$/, async (route) => {
      const { pathname } = new URL(route.request().url());
      await route.fulfill({ response: await route.fetch({ url: new URL(pathname, platform.origin).href }) });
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
    const loginButton = await row.getByRole('button', { name: '重新登录' }).boundingBox();
    const saveButton = await save.boundingBox();
    expect(saveButton.y).toBeCloseTo(loginButton.y, 0);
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
