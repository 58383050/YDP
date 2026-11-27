// B04 M4 任务页分栏比例（281/282）的 UI 路径证据：同次切页保持、关闭 S04 重开保持。
// 与 task-page.spec.js（骨架/拖动/持久化）、task-scroll.spec.js（滚动）、task-identity.spec.js
// （身份绑定）同属任务页 UI 族，按功能边界独立成文件（单文件 ≤20 KB）。
// 真实进程重启后的 UI 恢复不在本沙箱可验范围（报告如实登记），持久化本身由
// tests/integration/crawl/task-routes.test.js「282 GET/PUT」跨 reader 断言承载。
import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes } from './_task-payload.js';

const BASE = 'http://127.0.0.1:15199';

let rec;

async function openTasks(page) {
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
}

// 拖动分隔线一次（真实鼠标事件路径，与用户操作同源），返回落地后的比例。
async function dragSplit(page, dx) {
  const handle = page.getByTestId('task-split-handle');
  const hb = await handle.boundingBox();
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(hb.x + hb.width / 2 + dx, hb.y + hb.height / 2, { steps: 6 });
  await page.mouse.up();
  const root = page.getByTestId('task-page');
  return Number(await root.getAttribute('data-ratio'));
}

test.beforeEach(async ({ page }) => {
  rec = await installTaskRoutes(page);
  await openTasks(page);
});

test('281 同次切页保持：切走再回任务页，拖动后的分栏比例不变（不重载页面）', async ({ page }) => {
  const before = Number(await page.getByTestId('task-page').getAttribute('data-ratio'));
  const after = await dragSplit(page, 200);
  expect(after).toBeGreaterThan(before);
  // 等 PUT 真正落地（拦截记录器写入），再切页——切页不是重载，比例应原样保留。
  await expect.poll(() => rec.pref != null).toBe(true);
  await page.getByTestId('dashboard-tab-ports').click();
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toHaveAttribute('data-ratio', after.toFixed(4));
});

test('281/282 关闭 S04 重开保持：离开仪表盘再从顶栏入口打开，分栏比例仍为拖动后的值', async ({ page }) => {
  const after = await dragSplit(page, 240);
  expect(after).toBeGreaterThan(0.35);
  await expect.poll(() => rec.pref != null).toBe(true);
  // 关闭 S04（同次运行内改 hash，不刷新页面）→ 从顶栏入口重新打开 → 进任务页。
  await page.evaluate(() => { window.location.hash = '#/'; });
  await expect(page.getByTestId('content-slot')).toBeVisible();
  await page.getByTestId('dashboard-toggle').click();
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  // loadRatio() 是异步 GET：等属性真正恢复再读，避免读到挂载时的默认 0.35。
  await expect(page.getByTestId('task-page')).toHaveAttribute('data-ratio', after.toFixed(4));
});
