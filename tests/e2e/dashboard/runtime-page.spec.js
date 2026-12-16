// B04 M3 运行状态内页端到端（seq 134/263/268/264）：缓存健康与调度/请求计数可查；
// 「缓存命中」术语与防误读提示在场；封面域无采集如实未知；只读负向（无清理/重建/管理页）。
import { test, expect } from '../fixtures/proof.js';

const BASE = 'http://127.0.0.1:15199';

test.beforeEach(async ({ page }) => {
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-runtime').click();
  await expect(page.getByTestId('runtime-page')).toBeVisible();
});

test('134 请求计数与调度状态：口径注明「请求次数不等于作品或图片数量」', async ({ page }) => {
  const rt = page.getByTestId('runtime-page');
  await expect(rt.getByTestId('runtime-requests')).toBeVisible();
  // seq 264/C08=A + 134：必要防误读提示不丢失
  await expect(rt.getByTestId('runtime-requests-note')).toHaveText('请求次数不等于作品或图片数量');
  await expect(rt.getByTestId('runtime-scheduling')).toBeVisible();
  // 四类任务状态标签在场（计数来自真实库）
  await expect(rt.getByTestId('runtime-task-queued')).toContainText('排队');
  await expect(rt.getByTestId('runtime-task-running')).toContainText('运行中');
  await expect(rt.getByTestId('runtime-task-yielding')).toContainText('让位');
  await expect(rt.getByTestId('runtime-task-failed')).toContainText('失败待恢复');
});

test('263 缓存健康：封面任务与 Pixiv 响应缓存统计在场', async ({ page }) => {
  const rt = page.getByTestId('runtime-page');
  await expect(rt.getByTestId('runtime-cache-cover')).toContainText(/排队 \d+.*处理中 \d+.*等待重试 \d+/);
  await expect(rt.getByTestId('runtime-cache-response-title')).toContainText('Pixiv 目录/详情缓存');
  await expect(rt.getByTestId('runtime-cache-response')).toContainText('缓存条目');
});

test('268 内容归属：运行状态独立页承载缓存/调度健康，不并入端口监控页', async ({ page }) => {
  // 缓存/调度信息只在本页出现，端口监控页不含（内容归属不堆叠）
  await page.getByTestId('dashboard-tab-ports').click();
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  await expect(page.getByTestId('port-monitor-page')).not.toContainText('调度状态');
  await expect(page.getByTestId('port-monitor-page')).not.toContainText('Pixiv 目录/详情缓存');
  await page.getByTestId('dashboard-tab-runtime').click();
  await expect(page.getByTestId('runtime-page')).toBeVisible();
});

test('134/263 E05 未加载／缺失／读取失败一律未知：不以 0 冒充真实计数', async ({ page }) => {
  const payload = { asOf: 1, requests: null, scheduling: null, cache: { cover: null, response: null } };
  await page.route('**/api/dashboard/runtime', (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify(payload),
  }));
  await page.reload(); // 同 URL 只改 hash 不重载应用，用 reload 触发真实取数
  await page.getByTestId('dashboard-tab-runtime').click();
  const rt = page.getByTestId('runtime-page');
  await expect(rt.getByTestId('runtime-run-unknown')).toBeVisible();
  await expect(rt.getByTestId('runtime-scheduling-unknown')).toBeVisible();
  await expect(rt.getByTestId('runtime-cache-response-unknown')).toHaveText('暂无记录');
  await expect(rt.getByTestId('runtime-run-ok')).toHaveCount(0);
  await expect(rt.getByTestId('runtime-cache-response')).toHaveCount(0);
  // 读取失败：同样保持未知（不保留 0，不伪造成功）
  await page.unroute('**/api/dashboard/runtime');
  await page.route('**/api/dashboard/runtime', (route) => route.fulfill({ status: 503, body: '{}' }));
  await page.reload();
  await page.getByTestId('dashboard-tab-runtime').click();
  await expect(page.getByTestId('runtime-run-unknown')).toBeVisible();
  await expect(page.getByTestId('runtime-cache-response-unknown')).toBeVisible();
});

test('263(3) 只读负向：无缓存清理/重建/管理入口；无探活/重试控件', async ({ page }) => {
  const rt = page.getByTestId('runtime-page');
  await expect(rt).not.toContainText('清理缓存');
  await expect(rt).not.toContainText('重建');
  await expect(rt).not.toContainText('缓存管理');
  await expect(rt.getByRole('button', { name: '重试' })).toHaveCount(0);
  await expect(rt).not.toContainText('探活');
  // 无「缓存命中」字样被冒用为状态宣称（命中≠本地封面/新请求/已收录/下载成功——本页不宣称命中）
  await expect(rt).not.toContainText('缓存命中');
});
