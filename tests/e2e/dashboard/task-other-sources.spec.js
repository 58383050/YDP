// 331/332/338 任务面「其他来源」统一组端到端：当前任务进度、最近一轮、更早历史三面同一判定。
// 主/其他由服务端 main 标记唯一给出；UI 只按标记分区（不再自带 Y/P/D 白名单）。
// 334 同语义：没有真实低频来源时整组不渲染（不留空标题/占位）。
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

test('334 只有主来源的任务：进度/最近一轮/历史三面都不渲染空的「其他来源」组', async ({ page }) => {
  await page.getByTestId('task-row').first().click();
  // 进度面：三主来源卡在场，无其他来源组。
  await page.getByTestId('task-group-head-progress').click();
  await expect(page.getByTestId('task-source-block')).toHaveCount(3);
  await expect(page.getByTestId('other-sources')).toHaveCount(0);
  // 最近一轮面：三张主来源卡在场，无其他来源组。
  await page.getByTestId('task-group-head-lastRound').click();
  await expect(page.getByTestId('task-last-round-source')).toHaveCount(3);
  await expect(page.getByTestId('other-sources')).toHaveCount(0);
  // 历史面：真实旧轮次只按主来源分区，无其他来源组。
  await page.getByTestId('task-group-head-history').click();
  await page.getByTestId('task-history-head-9').click();
  await expect(page.getByTestId('task-history-source')).toHaveCount(2);
  await expect(page.getByTestId('other-sources')).toHaveCount(0);
});

test('331/332/333 低频来源 K/Q：三面都进统一父组、默认收起、三主卡身份不变', async ({ page }) => {
  await page.getByTestId('task-filter').selectOption('all');
  await page.locator('[data-testid="task-row"][data-task-id="3"]').click();

  // 进度面：三主卡仍为 3 个独立卡；K/Q 归入其他来源父组，默认收起并给出可核实数量。
  await page.getByTestId('task-group-head-progress').click();
  await expect(page.getByTestId('task-source-block')).toHaveCount(3);
  const progressOther = page.getByTestId('task-source-progress').getByTestId('other-sources');
  await expect(progressOther).toHaveAttribute('data-open', '0');
  await expect(progressOther.getByTestId('other-sources-body')).toBeHidden();
  await expect(progressOther.getByTestId('other-sources-count')).toHaveText('2');
  await progressOther.getByTestId('other-sources-header').click();
  await expect(progressOther.getByTestId('other-source-row')).toHaveCount(2);
  await expect(progressOther.getByTestId('other-source-row').nth(0)).toContainText('K');
  await expect(progressOther.getByTestId('other-source-row').nth(1)).toContainText('Q');

  // 最近一轮面：三张主来源卡不变，K/Q 进同一父组。
  await page.getByTestId('task-group-head-lastRound').click();
  await expect(page.getByTestId('task-last-round-source')).toHaveCount(3);
  const lastOther = page.getByTestId('task-last-round').getByTestId('other-sources');
  await expect(lastOther.getByTestId('other-sources-count')).toHaveText('2');
  await expect(lastOther).toHaveAttribute('data-open', '0');

  // 历史面：该旧轮次的主来源区仍只含主来源，K 进其他来源父组。
  await page.getByTestId('task-group-head-history').click();
  await page.getByTestId('task-history-head-9').click();
  await expect(page.getByTestId('task-history-source')).toHaveCount(2);
  const histOther = page.getByTestId('task-history-detail-9').getByTestId('other-sources');
  await expect(histOther.getByTestId('other-sources-count')).toHaveText('1');
  await expect(histOther).toHaveAttribute('data-open', '0');
});

test('304 进度面低频来源详情：与主来源同一字段集，逐 UID 访问状态无真实项显示当前未知', async ({ page }) => {
  await page.getByTestId('task-filter').selectOption('all');
  await page.locator('[data-testid="task-row"][data-task-id="3"]').click();
  await page.getByTestId('task-group-head-progress').click();
  const osg = page.getByTestId('task-source-progress').getByTestId('other-sources');
  await osg.getByTestId('other-sources-header').click();
  await osg.getByTestId('other-source-row').nth(0).click();
  const detail = osg.locator('[data-source="K"]').getByTestId('other-source-detail');
  await expect(detail).toHaveCount(1);
  // G304[1]：每个来源（不限 Y/P/D）都保留 UID 状态；无真实项如实显示未知，不省略字段位置。
  await expect(detail).toContainText('逐 UID 访问状态');
  await expect(detail).toContainText('当前未知');
});

test('306/338/339 进度面单开：Y/P/D 与低频来源共用展开键；切换对象后子详情重置、父组展开态继承', async ({ page }) => {
  await page.getByTestId('task-filter').selectOption('all');
  await page.locator('[data-testid="task-row"][data-task-id="3"]').click();
  await page.getByTestId('task-group-head-progress').click();
  const osg = page.getByTestId('task-source-progress').getByTestId('other-sources');
  await osg.getByTestId('other-sources-header').click();
  const rows = osg.getByTestId('other-source-row');
  const detailOf = (key) => osg.locator(`[data-source="${key}"]`).getByTestId('other-source-detail');
  // 306（G306[1]）：同一时刻最多只允许展开一个次级来源——点 K 后点 Q，K 自动收起。
  await rows.nth(0).click();
  await expect(detailOf('K')).toHaveCount(1);
  await rows.nth(1).click();
  await expect(detailOf('K')).toHaveCount(0);
  await expect(detailOf('Q')).toHaveCount(1);
  // 306：主来源与低频来源共用同一展开键——点 Y 后 Q 收起，再点 Q 后 Y 收起。
  await page.getByTestId('task-source-head-Y').click();
  await expect(page.getByTestId('task-source-body-Y')).toBeVisible();
  await expect(osg.getByTestId('other-source-detail')).toHaveCount(0);
  await rows.nth(1).click();
  await expect(detailOf('Q')).toHaveCount(1);
  await expect(page.getByTestId('task-source-body-Y')).toHaveCount(0);

  // 338/339：切到无低频的任务 1（进度组按 288 继承保持打开）——
  // 该对象没有真实低频来源，整组按 G348 隐藏，但父组开合状态不被改写；
  // 再切回任务 3 → 父组仍展开（G353），子详情全部清空（G352）。
  await page.locator('[data-testid="task-row"][data-task-id="1"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  await expect(page.getByTestId('task-group-body-progress')).toBeVisible();
  await expect(page.getByTestId('task-source-block')).toHaveCount(3);
  await expect(page.getByTestId('other-sources')).toHaveCount(0);
  await page.locator('[data-testid="task-row"][data-task-id="3"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #3');
  const reopened = page.getByTestId('task-source-progress').getByTestId('other-sources');
  await expect(reopened).toHaveAttribute('data-open', '1');
  await expect(reopened.getByTestId('other-sources-body')).toBeVisible();
  await expect(reopened.getByTestId('other-source-detail')).toHaveCount(0);
});

test('336/337 最近一轮面（无更具体局部 Locked）：多个低频来源详情可同时展开、再点只收自身', async ({ page }) => {
  await page.getByTestId('task-filter').selectOption('all');
  await page.locator('[data-testid="task-row"][data-task-id="3"]').click();
  await page.getByTestId('task-group-head-lastRound').click();
  const osg = page.getByTestId('task-last-round').getByTestId('other-sources');
  await osg.getByTestId('other-sources-header').click();
  const rows = osg.getByTestId('other-source-row');
  // 336（G350/G351）：该面无更具体局部 Locked，多低频来源详情可同时展开（后开不关闭先开）。
  await rows.nth(0).click();
  await rows.nth(1).click();
  await expect(osg.getByTestId('other-source-detail')).toHaveCount(2);
  // 337：再点只收自身，另一条保持。
  await rows.nth(0).click();
  await expect(osg.getByTestId('other-source-detail')).toHaveCount(1);
  await rows.nth(0).click();
  await expect(osg.getByTestId('other-source-detail')).toHaveCount(2);
});

test('339 最近一轮面：切到无低频任务再切回，父组展开态继承、子详情重置', async ({ page }) => {
  await page.getByTestId('task-filter').selectOption('all');
  await page.locator('[data-testid="task-row"][data-task-id="3"]').click();
  await page.getByTestId('task-group-head-lastRound').click();
  const lastOther = page.getByTestId('task-last-round').getByTestId('other-sources');
  await expect(lastOther).toHaveAttribute('data-open', '0');
  await lastOther.getByTestId('other-sources-header').click();
  await expect(lastOther).toHaveAttribute('data-open', '1');
  await lastOther.getByTestId('other-source-row').nth(0).click();
  await expect(lastOther.getByTestId('other-source-detail')).toHaveCount(1);

  // 切到无低频的任务 1：整组隐藏（G348），但开合状态不被改写。
  await page.locator('[data-testid="task-row"][data-task-id="1"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  await expect(page.getByTestId('task-last-round').getByTestId('other-sources')).toHaveCount(0);

  await page.locator('[data-testid="task-row"][data-task-id="3"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #3');
  const reopened = page.getByTestId('task-last-round').getByTestId('other-sources');
  await expect(reopened).toHaveAttribute('data-open', '1');
  await expect(reopened.getByTestId('other-sources-body')).toBeVisible();
  await expect(reopened.getByTestId('other-source-detail')).toHaveCount(0);
});

test('339 历史面：跨画师重新打开同一旧轮次，内层「其他来源」父组仍展开、子详情重置', async ({ page }) => {
  await page.getByTestId('task-filter').selectOption('all');
  await page.locator('[data-testid="task-row"][data-task-id="3"]').click();
  await page.getByTestId('task-group-head-history').click();
  await page.getByTestId('task-history-head-8').click();
  const osg = page.getByTestId('task-history-detail-8').getByTestId('other-sources');
  await expect(osg.getByTestId('other-sources-count')).toHaveText('1');
  await expect(osg).toHaveAttribute('data-open', '0');
  await osg.getByTestId('other-sources-header').click();
  await expect(osg).toHaveAttribute('data-open', '1');
  await osg.getByTestId('other-source-row').nth(0).click();
  await expect(osg.getByTestId('other-source-detail')).toHaveCount(1);

  // 切到任务 1：同一 roundId 8 也有真实低频来源；旧轮次按 327 全部收起，
  // 但内层「其他来源」父组开合是会话态（G353），重新展开同一旧轮次后仍保持展开。
  await page.locator('[data-testid="task-row"][data-task-id="1"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  await expect(page.getByTestId('task-group-body-history')).toBeVisible();
  await page.getByTestId('task-history-head-8').click();
  const reopened = page.getByTestId('task-history-detail-8').getByTestId('other-sources');
  await expect(reopened).toHaveAttribute('data-open', '1');
  await expect(reopened.getByTestId('other-sources-body')).toBeVisible();
  // 338（G352）：子详情不继承，新画师数据需再次点击才展开。
  await expect(reopened.getByTestId('other-source-detail')).toHaveCount(0);
});
