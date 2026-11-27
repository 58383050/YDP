// B04 M4 任务详情「最近一轮成果 / 整轮汇总」端到端（313/315/316/317/321/322/325/432）。
// 从 task-page.spec.js 按功能边界拆出（该文件已 19 KB，余量不足一次断言；本族是独立的
// 成果区渲染，与任务列表/详情主路径无关）。载荷仍由 _task-payload.js 唯一提供。
import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes } from './_task-payload.js';

const BASE = 'http://127.0.0.1:15199';

test.beforeEach(async ({ page }) => {
  await installTaskRoutes(page);
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
});

test('313/315/316/317/321/322/325/432 最近一轮与整轮汇总：三来源卡、通栏单开、三KPI未知不填0', async ({ page }) => {
  await page.getByTestId('task-row').first().click();
  await page.getByTestId('task-group-head-lastRound').click();
  await expect(page.getByTestId('task-last-round')).toBeVisible();
  await expect(page.getByTestId('task-last-round-source')).toHaveCount(3);
  // 316/317：通栏详情一次仅一个，点新替换旧
  await page.locator('[data-testid="task-last-round-source"][data-source="P"]').click();
  await expect(page.getByTestId('task-last-round-detail')).toHaveAttribute('data-source', 'P');
  // 315：详情＝完整来源详情（摘要三项＋已重复图片页＋完整/部分作品数、待确认图片页），不是摘要重复
  const detail = page.getByTestId('task-last-round-detail');
  await expect(page.getByTestId('task-last-round-detail-row')).toHaveCount(7);
  for (const label of ['新增收录', '实际检查', '新收录图片页', '已重复图片页', '完整收录作品', '部分收录作品', '待确认图片页']) {
    await expect(detail).toContainText(label);
  }
  // SR2-E01：无测量事实的「去重」已删，不得再出现在详情（反例：重新加回该行即红）
  await expect(detail).not.toContainText('去重');
  // G-CAND-217/D013：不得出现「总页数未知作品数」一类汇总指标
  await expect(detail).not.toContainText('待核实作品');
  await page.locator('[data-testid="task-last-round-source"][data-source="D"]').click();
  await expect(page.getByTestId('task-last-round-detail')).toHaveAttribute('data-source', 'D');
  // 318：再点同一来源收起
  await page.locator('[data-testid="task-last-round-source"][data-source="D"]').click();
  await expect(page.getByTestId('task-last-round-detail')).toHaveCount(0);
  // 321/322/323/432：三固定 KPI 卡位，缺可信数显示未知/待核实，不填 0
  await expect(page.getByTestId('task-round-summary')).toBeVisible();
  await expect(page.getByTestId('task-kpi')).toHaveCount(3);
  await expect(page.locator('[data-testid="task-kpi"][data-kpi="completeWorks"] [data-testid="task-kpi-value"]')).toContainText('未知');
  await expect(page.locator('[data-testid="task-kpi"][data-kpi="completeWorks"] [data-testid="task-kpi-value"]')).not.toContainText('0');
  // 325：其余指标统一纵向列表，不设类别分组标题
  await expect(page.getByTestId('task-summary-row')).toHaveCount(5);
});
