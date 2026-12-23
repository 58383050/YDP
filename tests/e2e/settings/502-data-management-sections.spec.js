import { test, expect } from './_extension-fixture.js';

const ITEM = {
  file: 'manual-502.db', name: 'manual-502.db', kind: 'manual', createdAt: 1700000000000, bytes: 1, downloadable: true,
};

async function openDataManagement(page, settings) {
  await page.route('**/api/backup/list', (route) => route.fulfill({ json: { items: [ITEM] } }));
  const writes = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET' && !request.url().includes('/api/perf/waterfall-ready')) {
      writes.push(`${request.method()} ${request.url()}`);
    }
  });
  await settings.getByRole('button', { name: '数据管理' }).click();
  await page.getByRole('button', { name: '打开备份、恢复与图库管理' }).click();
  const management = page.getByTestId('data-management-page');
  await expect(management.getByTestId('backup-item')).toHaveCount(1);
  return { management, writes };
}

test('502 进入数据管理只打开页面，备份、导入、检查、比较均可达且零写请求', async ({ page, settings }) => {
  const { management, writes } = await openDataManagement(page, settings);
  await expect(management.getByRole('button', { name: '立即备份' })).toBeVisible();
  await expect(management.getByRole('button', { name: '检查并预览' })).toBeVisible();
  await expect(management.getByRole('button', { name: '只读校验' })).toBeVisible();
  await expect(management.getByRole('button', { name: '只读比对' })).toBeVisible();
  // 观察窗覆盖导入状态轮询（500ms）与迁移状态轮询（1000ms）各至少一轮。
  await page.waitForTimeout(1200);
  expect(writes).toEqual([]);
});

test('502 页面清晰分为备份管理、导入与恢复、备份检查、备份比较四区，恢复动作归导入与恢复', async ({ page, settings }) => {
  const { management } = await openDataManagement(page, settings);
  const section = (title) => management.locator('section').filter({
    has: page.locator('.dm__section-title', { hasText: title }),
  });
  await expect(section(/备份管理|管理数据备份/)).toHaveCount(1);
  await expect(section(/导入与恢复/)).toHaveCount(1);
  await expect(section(/备份检查|只读校验/)).toHaveCount(1);
  await expect(section(/备份比较|只读比对/)).toHaveCount(1);
  await expect(section(/导入与恢复/).getByRole('button', { name: /恢复/ })).not.toHaveCount(0);
  await page.screenshot({ path: 'artifacts/B10/m3/502-sections.png' });
});
