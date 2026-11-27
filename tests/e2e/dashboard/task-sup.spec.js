// B04 M4 续办第二轮：SUP-03/07/12/14/15 各自独立端到端断言（用例名含 SUP 编号）。
// 与 integration 真库快照族（sup-07-paging-no-side-effect.test.js，逐表 snapshotSideEffects）分账：
// 本族在浏览器层可观测口径＝「浏览动作只发 GET、零写请求」＋「重复只读重取的下发载荷逐字节相等」
// ＋「界面始终绑定真实任务身份」。四项各自独立登记、各自带断言，互不替代（DECISION_LEDGER §2）。
// S04 三处只读出口确定性拦截见 _task-payload.js；P1/P2（fixtures/proof.js）未改。
// 244/249（SR-B03）：SUP-07/12/15 改为真的翻历史页（45 轮≥3 页、往返 10 次、页码直达），
// 保留各自原有的「零写请求／载荷逐字节相等／轮次不增」断言；服务端不新增分页参数。
import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes } from './_task-payload.js';

const BASE = 'http://127.0.0.1:15199';

let rec;

// 各用例自行装配只读路由后再进页面：rounds=45 给 SUP-07/12/15 与 244/249 下发 ≥3 页历史，
// 其余保持既有 2 轮，避免改动 SUP-03/14 的既有断言数据。
async function open(page, { rounds } = {}) {
  rec = await installTaskRoutes(page, rounds == null ? {} : { historyRoundCount: rounds });
  await page.goto(`${BASE}/#/dashboard/task/1`);
  await expect(page.getByTestId('task-page')).toBeVisible();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  return rec;
}

async function gotoTask(page, id) {
  await page.evaluate((n) => { window.location.hash = `#/dashboard/task/${n}`; }, id);
  await expect(page.getByTestId('task-detail-id')).toHaveText(`任务 #${id}`);
}

test('SUP-03 确证空历史：分组标题本身禁用/低强调＋「暂无记录」；点击键盘均不展开；无假轮次/空白卡/无数据页码', async ({ page }) => {
  await open(page);
  await gotoTask(page, 2); // 该任务 history.confirmedEmpty=true
  const head = page.getByTestId('task-group-head-history');
  // SUP-03：禁用的是分组标题（不是展开后的正文）——标题即标「暂无记录」且不可展开。
  await expect(head).toContainText('暂无记录');
  await expect(head).toBeDisabled();
  await expect(head).toHaveAttribute('aria-disabled', 'true');
  // 低强调：透明度低于 1（.td__group-head--disabled）
  const opacity = await head.evaluate((el) => Number(getComputedStyle(el).opacity));
  expect(opacity).toBeLessThan(1);
  // 鼠标：原生 disabled 按钮 click() 不派发事件，正文不出现
  await head.evaluate((el) => el.click());
  await expect(page.getByTestId('task-group-body-history')).toHaveCount(0);
  // 键盘：disabled 按钮不可聚焦，Enter/Space 无从触发
  const focusable = await head.evaluate((el) => { el.focus(); return document.activeElement === el; });
  expect(focusable).toBe(false);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('task-group-body-history')).toHaveCount(0);
  // 不生成假历史轮次/空白卡/无数据页码
  await expect(page.getByTestId('task-history-round')).toHaveCount(0);
  await expect(page.locator('[data-testid^="task-history-detail-"]')).toHaveCount(0);
  await expect(page.getByTestId('task-history')).toHaveCount(0);
  // 浏览动作零写请求
  expect(rec.writes).toEqual([]);
});

test('SUP-07 历史翻页/直达/返回往返10次：请求计数、任务状态、轮次成果、整轮汇总四不变', async ({ page }) => {
  await open(page, { rounds: 45 });
  await page.getByTestId('task-group-head-history').click();
  await expect(page.getByTestId('task-history-pager')).toHaveCount(1); // 真的有页码条才谈得上翻页
  const base = await page.getByTestId('task-history-round').count(); // 第 1 页＝20 轮
  expect(base).toBe(20);
  const summaryBefore = await page.getByTestId('task-group-body-lastRound').count(); // 0（当前打开历史组）
  // 10 次 1↔3 页往返：每次＝页码直达第 3 页 + 返回第 1 页 + 切另一真实任务 + 返回。
  for (let i = 0; i < 10; i += 1) {
    await page.getByTestId('task-history-page-3').click();
    await expect(page.getByTestId('task-history-round')).toHaveCount(5); // 末页真实剩余
    await page.getByTestId('task-history-page-1').click();
    await expect(page.getByTestId('task-history-round')).toHaveCount(base);
    await gotoTask(page, 3);
    await gotoTask(page, 1);
  }
  // 历史分组在整段往返中保持打开（TaskDetail 跨任务继承组别），无需再点一次把它收起。
  // ① 请求计数：只读重取，零写请求
  expect(rec.writes).toEqual([]);
  expect(rec.details.length).toBeGreaterThan(0);
  // ② 任务状态／③ 轮次成果／④ 整轮汇总：同一任务每次下发载荷逐字节相等
  const byId = (id) => rec.details.filter((d) => d.id === id).map((d) => d.body);
  for (const id of [1, 3]) {
    const bodies = byId(id);
    expect(bodies.length).toBeGreaterThan(1);
    expect(new Set(bodies).size).toBe(1);
  }
  // 不添加不存在的旧轮次（切页/切任务都不增轮次；返回后仍在第 1 页）
  await expect(page.getByTestId('task-history-round')).toHaveCount(base);
  expect(summaryBefore).toBe(0);
});

test('SUP-12 页码切换/开合重置重复5次：抓取/下载/探活计数、后台任务、身份、成果统计四组不变', async ({ page }) => {
  await open(page, { rounds: 45 });
  const identity = [
    await page.getByTestId('task-detail-id').textContent(),
    await page.getByTestId('task-detail-status').textContent(),
    await page.getByTestId('task-detail-round').textContent(),
  ];
  // 5 次「开合重置」：反复开/收历史组、期间真的翻历史页（1→3→2→1），以及最近一轮组开合。
  for (let i = 0; i < 5; i += 1) {
    await page.getByTestId('task-group-head-history').click();
    await page.getByTestId('task-history-page-3').click();
    await expect(page.getByTestId('task-history-round')).toHaveCount(5);
    await page.getByTestId('task-history-page-2').click();
    await page.getByTestId('task-history-page-1').click();
    await expect(page.getByTestId('task-history-round')).toHaveCount(20);
    await page.getByTestId('task-group-head-history').click();
    await page.getByTestId('task-group-head-lastRound').click();
    await page.getByTestId('task-group-head-lastRound').click();
  }
  // ① 抓取/下载/探活计数不增：零写请求（dashboard 面无写路由可作入口）
  expect(rec.writes).toEqual([]);
  // ② 后台任务／③ 身份：任务 ID、状态、轮次归属逐项不变
  expect([
    await page.getByTestId('task-detail-id').textContent(),
    await page.getByTestId('task-detail-status').textContent(),
    await page.getByTestId('task-detail-round').textContent(),
  ]).toEqual(identity);
  // ④ 成果统计：整轮汇总 KPI 卡位与数值稳定（缺可信数仍显示未知，不填 0）
  await page.getByTestId('task-group-head-lastRound').click();
  await expect(page.getByTestId('task-kpi')).toHaveCount(3);
  await expect(page.locator('[data-testid="task-kpi"][data-kpi="newPages"] [data-testid="task-kpi-value"]')).toContainText('12');
  await expect(page.locator('[data-testid="task-kpi"][data-kpi="completeWorks"] [data-testid="task-kpi-value"]')).toContainText('未知');
});

test('SUP-14 切画师/任务：计数不增、任务快照逐项相等、旧轮次不因切换被改写', async ({ page }) => {
  await open(page);
  const bodiesOf = (id) => rec.details.filter((d) => d.id === id).map((d) => d.body);
  // A→B→A→B：每次详情只绑定当前真实任务 ID
  for (const id of [3, 1, 3, 1]) {
    await gotoTask(page, id);
    await expect(page.getByTestId('task-detail-id')).toHaveText(`任务 #${id}`);
  }
  // 计数不增：全程零写请求
  expect(rec.writes).toEqual([]);
  // 任务快照逐项相等：同一任务历次下发载荷一致（状态/身份/轮次/成果/历史全字段）
  for (const id of [1, 3]) {
    expect(new Set(bodiesOf(id)).size).toBe(1);
  }
  // 旧轮次不因切换被改写：切回任务 1 后真实旧轮次仍为 2 条、倒序不变
  await page.getByTestId('task-group-head-history').click();
  await expect(page.getByTestId('task-history-round')).toHaveCount(2);
  await expect(page.getByTestId('task-history-round').nth(0)).toHaveAttribute('data-round-id', '9');
});

test('SUP-15 切页/切画师前后后台任务快照逐项不变（与 SUP-12/14 各自独立断言）', async ({ page }) => {
  await open(page, { rounds: 45 });
  // 基线：先固定两任务各一次只读下发，作为切换前快照。
  await gotoTask(page, 3);
  await gotoTask(page, 1);
  const beforeBy = (id) => rec.details.filter((d) => d.id === id).map((d) => d.body);
  const before1 = beforeBy(1);
  const before3 = beforeBy(3);
  // 切页/切画师动作：真的翻历史页（直达第 3 页→返回第 1 页）、改选分组、开合历史轮次、
  // 切到另一真实任务再切回。
  await page.getByTestId('task-group-head-history').click();
  await page.getByTestId('task-history-page-3').click();
  await expect(page.getByTestId('task-history-round')).toHaveCount(5);
  await page.getByTestId('task-history-page-1').click();
  await expect(page.getByTestId('task-history-round')).toHaveCount(20);
  await page.getByTestId('task-group-head-failure').click();
  await page.getByTestId('task-timeline-head-5').click();
  await gotoTask(page, 3);
  await page.getByTestId('task-group-head-history').click();
  await gotoTask(page, 1);
  // 独立断言：切换前后同一任务的下发载荷逐字节相等（后台任务/历史/统计全表不变的可观测口径）
  for (const id of [1, 3]) {
    const after = beforeBy(id);
    expect(after.length).toBeGreaterThan(0);
    expect(new Set(after).size).toBe(1);
    expect(after[0]).toBe(id === 1 ? before1[0] : before3[0]);
  }
  // 不重置后台任务、不额外触发抓取/下载/网络探测：零写请求
  expect(rec.writes).toEqual([]);
});

// 244/249（SR-B03）：每页 20 轮 + 页码条 + 点页码一次直达；切任务回第 1 页。
test('244/249 历史轮次分页：45轮→3页、第3页直达一次到位、切任务回第1页', async ({ page }) => {
  await open(page, { rounds: 45 });
  await page.getByTestId('task-group-head-history').click();
  // 改前是 45 轮全渲染、无页码条：先断渲染条数（改前 Received: 45），再断页码条（改前 0）。
  await expect(page.getByTestId('task-history-round')).toHaveCount(20);
  await expect(page.getByTestId('task-history-pager')).toHaveCount(1);
  await expect(page.locator('[data-testid^="task-history-page-"]')).toHaveCount(3);
  await page.getByTestId('task-history-page-3').click();
  await expect(page.getByTestId('task-history-round')).toHaveCount(5);
  await expect(page.getByTestId('task-history-page-3')).toHaveAttribute('aria-current', 'page');
  // 切任务（D006/D007）重置到第 1 页并收起展开
  await gotoTask(page, 3);
  await gotoTask(page, 1);
  await expect(page.getByTestId('task-history-round')).toHaveCount(20);
  await expect(page.getByTestId('task-history-page-1')).toHaveAttribute('aria-current', 'page');
});

// 244/249：页数 ≤1 不渲染页码条（不产生「无数据页码」）。
test('244/249 页数≤1不渲染页码条（不产生无数据页码）', async ({ page }) => {
  await open(page); // 默认 2 轮 → 页数 1
  await page.getByTestId('task-group-head-history').click();
  await expect(page.getByTestId('task-history-round')).toHaveCount(2);
  await expect(page.getByTestId('task-history-pager')).toHaveCount(0);
});
