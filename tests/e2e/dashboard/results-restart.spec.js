// B04 M5 成果页重启语义端到端（SUP-09）：页码只在同次运行内有效，程序重启回第 1 页，
// 且不写入任何持久偏好（ui_pref 无成果页页码键）——刷新页面＝前端进程重建，等价重启口径。
import { test, expect } from '../fixtures/proof.js';
import { installResultsRoutes } from './_results-payload.js';

const BASE = 'http://127.0.0.1:15199';

test('SUP-09 翻到第 3 页后重启回第 1 页，页码不落 ui_pref', async ({ page }) => {
  const routes = await installResultsRoutes(page);
  await page.goto(`${BASE}/#/dashboard`);
  await page.getByTestId('dashboard-tab-results').click();
  await expect(page.getByTestId('artist-group')).toHaveCount(20);
  await page.getByTestId('results-page-3').click();
  await expect(page.getByTestId('results-page')).toHaveAttribute('data-page', '3');
  await expect.poll(() => routes.requests.at(-1)?.page, { timeout: 5000 }).toBe(3);

  // 页码不是持久事实：UI 偏好面只登记 task_split_ratio 一个键，成果页页码键不存在（404）。
  const pref = await page.request.get(`${BASE}/api/ui-prefs/results-page`);
  expect(pref.status()).toBe(404);
  expect((await pref.json()).error).toBe('pref_not_found');

  // 重启（整页重载＝前端进程重建）：回到第 1 页，不残留第 3 页。
  routes.reset();
  await page.reload();
  await page.getByTestId('dashboard-tab-results').click();
  await expect(page.getByTestId('results-page')).toHaveAttribute('data-page', '1');
  await expect.poll(() => routes.requests[0]?.page, { timeout: 5000 }).toBe(1);
  await expect(page.getByTestId('results-page-1')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('results-page-3')).toHaveAttribute('aria-current', 'false');
});
