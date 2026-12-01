import { test, expect } from './_extension-fixture.js';

const BACKUP = {
  file: 'fixture.db', name: 'fixture.db', kind: 'manual', createdAt: 1700000000000,
  bytes: 10, schemaVersion: 1, downloadable: true,
};

test('502 设置内单一数据管理入口、四业务分区、打开零写入', async ({ page, settings }) => {
  await page.route('**/api/backup/list', (route) => route.fulfill({ json: { items: [BACKUP] } }));
  await page.route('**/api/library/status', (route) => route.fulfill({
    json: { status: { backupDir: 'C:/fixture-backup', backupDirSource: 'default' } },
  }));
  await page.route('**/api/import/status', (route) => route.fulfill({ json: { state: 'idle' } }));
  const writes = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (request.method() !== 'GET' && /^\/api\/(backup|import|library|settings|ui-prefs\/(?!waterfall_anchor))/.test(pathname)) {
      writes.push(`${request.method()} ${pathname}`);
    }
  });

  await expect(page.getByTestId('topbar').getByRole('button', { name: '数据管理' })).toHaveCount(0);
  const entry = settings.getByRole('button', { name: '数据管理' });
  await expect(entry).toHaveCount(1);
  await entry.click();
  await expect(page.getByRole('tab', { name: '数据管理' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('button', { name: '打开备份、恢复与图库管理' }).click();

  const management = page.getByTestId('data-management-page');
  await expect(management).toHaveCount(1);
  const backup = management.getByTestId('backup-panel');
  await expect(backup).toBeVisible();
  await expect(backup.getByTestId('backup-export-btn')).toHaveCount(1);
  await expect(backup.getByRole('button', { name: /恢复此备份/ })).toHaveCount(0);
  await expect(management.getByRole('region', { name: '导入与恢复' })
    .getByRole('button', { name: '恢复此备份' })).toHaveCount(1);
  await expect(management.getByTestId('check-panel')).toBeVisible();
  await expect(management.getByTestId('diff-panel')).toBeVisible();
  // 偏好设置包独立于管理数据备份，不在本页出现第二个入口。
  await expect(management.getByRole('button', { name: '导出偏好设置' })).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('502 导入与恢复分区的恢复动作沿用待恢复接口，成功与失败如实反馈', async ({ page, settings }) => {
  await page.route('**/api/backup/list', (route) => route.fulfill({ json: { items: [BACKUP] } }));
  await page.route('**/api/import/status', (route) => route.fulfill({ json: { state: 'idle' } }));
  const bodies = [];
  await page.route('**/api/backup/restore', (route) => {
    bodies.push(route.request().postDataJSON());
    return route.fulfill(bodies.length === 1
      ? { status: 409, json: { error: 'restore_pending_exists' } }
      : { json: { ok: true, pending: true, restartRequired: true } });
  });
  await settings.getByRole('button', { name: '数据管理' }).click();
  await page.getByRole('button', { name: '打开备份、恢复与图库管理' }).click();
  const section = page.getByTestId('data-management-page').getByRole('region', { name: '导入与恢复' });
  const restore = section.getByRole('button', { name: '恢复此备份' });
  const message = section.getByTestId('restore-message');

  await restore.click();
  await expect(message).toHaveText('恢复申请失败：restore_pending_exists');
  await restore.click();
  await expect(message).toHaveText('已登记待恢复请求，请重启后端以完成安全替换');
  expect(bodies).toEqual([{ file: BACKUP.file }, { file: BACKUP.file }]);
});
