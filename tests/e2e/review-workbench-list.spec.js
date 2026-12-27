// M4 审核工作台 e2e（列表/计数/筛选/备注/结论即存/撤销/主题复用/深链定位，seq 493/499 相关；
// review-changed 重取）。夹具＝m3-env 组合根同型装配（真实 API + 真库 + dist/web），
// 种子一律经真实端点建立（#2 受理/#4 结论），无一处直写库。
// UI 继承硬约束（2026-11-08 用户裁定）：样式值逐条对冻结原件 ydStyle（64 行）/customStyle（66 行），
// 断言以计算样式锁定；不新造设计语言。
// （自 review-workbench.spec.js 按交互面拆分，用例文本与断言逐字保留。）
import { test, expect, shot } from './fixtures/proof.js';
import { startM3Env, call } from './fixtures/m3-env.js';
import { seedReviewWorkbench } from './fixtures/workbench-seed.js';

let env;
let ids; // { owner: 受理事项 A id, link: 已确认事项 B id, issue: '70001', artistId: 种子画师 }

test.beforeAll(async () => {
  env = await startM3Env();
  ids = await seedReviewWorkbench(env);
});

test.afterAll(async () => {
  await env.close();
});

test('493 工作台功能清单：列表/计数/筛选/备注保存/结论即存/撤销/不可撤销真实反馈', async ({ page }, testInfo) => {
  await page.goto(`${env.baseUrl}#/review`);
  const workbench = page.getByTestId('review-workbench');
  await expect(workbench).toBeVisible();
  await expect(page.getByTestId('review-counts')).toContainText('待核 1'); // 计数（#1 counts）
  await expect(page.getByTestId('review-counts')).toContainText(`共 2`);
  // 逐条卡片：kind/subject/status 直陈（数据全部来自 #1，不做界面层合并）
  const items = page.getByTestId('review-item');
  await expect(items).toHaveCount(2);
  // 筛选：status 精确过滤（#1 契约透传）
  await page.getByTestId('review-filter-status').selectOption('resolved');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText('70002');
  await page.getByTestId('review-filter-status').selectOption('');
  await expect(items).toHaveCount(2);
  // 备注保存（#3 PATCH，与结论分离）
  const first = page.getByTestId('review-item').first();
  await first.getByTestId('review-note').fill('原始来源链接待核对');
  await first.getByTestId('review-note-save').click();
  await expect(first.getByTestId('review-note-feedback')).toContainText('备注已保存');
  // 结论下拉切换即存（492(1)，#4 确认，B01 携主作者参数）→ SSE review-changed → 列表重取为 resolved
  await first.getByTestId('review-param-main-artist').fill(String(ids.artistId));
  await first.getByTestId('review-verdict').selectOption('confirm');
  await expect(first.getByTestId('review-item-feedback')).toContainText('结论已保存');
  await expect(page.getByTestId('review-counts')).toContainText('待核 0');
  // 记录最新 decision id（经 #1 只读取面）
  const afterConfirm = await call(env.baseUrl, '/api/review/items');
  ids.ownerDecision = afterConfirm.body.items.find((e) => e.item.id === ids.owner).latestDecision.id;
  // 撤销（#5）：真实恢复 open；undo 行不可再撤销（服务端 409，API 面断言）＋界面不提供二次撤销入口
  await first.getByTestId('review-undo').click();
  await expect(first.getByTestId('review-item-feedback')).toContainText('已撤销');
  await expect(page.getByTestId('review-counts')).toContainText('待核 1');
  await expect(first.getByTestId('review-undo')).toHaveCount(0); // 二次撤销不可达（undo 行无可恢复 before）
  const reUndo = await call(env.baseUrl, `/api/review/decisions/${ids.ownerDecision}/undo`, { method: 'POST' });
  if (reUndo.status !== 409 || reUndo.body.error !== 'not_undoable') {
    throw new Error(`二次撤销应 409 not_undoable，实际 ${reUndo.status} ${JSON.stringify(reUndo.body)}`);
  }
  await shot(testInfo, page, '工作台功能清单');
});

test('493 主题复用：卡片圆角 4px、按钮 #c2e7ff、列表底 #e9eef6；反例不复用局部规则', async ({ page }, testInfo) => {
  await page.goto(`${env.baseUrl}#/review`);
  await expect(page.getByTestId('review-item').first()).toBeVisible();
  const cardStyle = await page.getByTestId('review-item').first().evaluate((el) => getComputedStyle(el));
  expect(cardStyle.borderRadius).toBe('4px'); // 原件 66 行 .posts-image-card{border-radius:4px}
  const listStyle = await page.getByTestId('review-list').evaluate((el) => getComputedStyle(el.parentElement));
  expect(listStyle.backgroundColor).toBe('rgb(233, 238, 246)'); // 原件 66 行 .theme--light.v-list{background:#e9eef6}
  const btnStyle = await page
    .getByTestId('review-item')
    .first()
    .getByTestId('review-note-save')
    .evaluate((el) => getComputedStyle(el));
  expect(btnStyle.backgroundColor).toBe('rgb(194, 231, 255)'); // 原件 66 行 .v-btn{background-color:#c2e7ff}
  expect(btnStyle.color).toBe('rgb(0, 29, 53)'); // 原件 66 行 .v-btn{color:#001d35}
  expect(btnStyle.borderRadius).toBe('10px'); // 原件 66 行 .v-btn{border-radius:10px}
  // 反例（493(2)）：不复用 S04 特定布局 / F17 画师浮层专用行为 / G129 字母快滑等局部规则
  expect(await page.locator('.wf-layout').count()).toBe(0);
  expect(await page.locator('.nav_drawer').count()).toBe(0);
  expect(await page.getByTestId('panel-toggle').count()).toBe(1); // 布局骨架未动（App.vue 内容槽切换）
  await shot(testInfo, page, '主题复用核对');
});

test('499 深链定位：#/review/:itemId 精确选中该记录，不弹二次摘要页', async ({ page }, testInfo) => {
  await page.goto(`${env.baseUrl}#/review/${ids.owner}`);
  await expect(page.getByTestId('review-not-found')).toHaveCount(0);
  await expect(page.locator(`[data-item-id="${ids.owner}"]`)).toBeVisible();
  const selected = await page.locator(`[data-item-id="${ids.owner}"]`).evaluate((el) => el.classList.contains('review-item--selected'));
  expect(selected).toBe(true); // 选中态（定位到真实记录）
  await shot(testInfo, page, '深链-itemId');
});

test('499 深链定位：#/review/?issue=<sharedIssueId> 精确匹配同一事项', async ({ page }, testInfo) => {
  await page.goto(`${env.baseUrl}#/review/?issue=${encodeURIComponent(ids.issue)}`);
  await expect(page.getByTestId('review-not-found')).toHaveCount(0);
  await expect(page.locator(`[data-item-id="${ids.owner}"]`)).toBeVisible(); // 同一事项（subject 精确匹配）
  await shot(testInfo, page, '深链-issue');
});

test('499 未找到退路：issue 无对应事项 → 未找到态＋列表退路，不猜测定位', async ({ page }, testInfo) => {
  await page.goto(`${env.baseUrl}#/review/?issue=${encodeURIComponent('acct:999:homepage_404')}`);
  const nf = page.getByTestId('review-not-found');
  await expect(nf).toBeVisible();
  await expect(nf).toContainText('acct:999:homepage_404'); // 同一 issue 的查找结果如实呈现
  await expect(page.getByTestId('review-list')).toBeVisible(); // 列表退路
  await page.getByTestId('review-notfound-back').click();
  expect(new URL(page.url()).hash).toBe('#/review');
  await shot(testInfo, page, '未找到退路');
});

test('493 review-changed 重取：另一客户端写入后列表无刷新更新', async ({ page }, testInfo) => {
  await page.goto(`${env.baseUrl}#/review`);
  await expect(page.getByTestId('review-item')).toHaveCount(2);
  await page.evaluate(() => { window.__m4NoReload = 'alive'; }); // 无刷新标记
  // 另一连接经真实受理端点新增事项（工作台只订阅 SSE，不轮询）
  await call(env.baseUrl, '/api/review/items', {
    method: 'POST',
    body: { kind: 'source_conflict', subjectKey: 'y:70003', evidence: [{ type: 'conflict_report', detail: '同作品两条冲突来源' }] },
  });
  await expect(page.getByTestId('review-item')).toHaveCount(3, { timeout: 5000 }); // review-changed → 重取
  expect(await page.evaluate(() => window.__m4NoReload)).toBe('alive'); // 全程无 reload
  expect(new URL(page.url()).hash).toBe('#/review'); // 路由未被重置
  await shot(testInfo, page, 'review-changed-重取');
});

test('499/520 深链定位与筛选协调：目标被筛选隐藏时清筛选显出目标卡，不误报不存在', async ({ page }, testInfo) => {
  await page.goto(`${env.baseUrl}#/review`);
  await page.getByTestId('review-filter-status').selectOption('resolved'); // 先把列表筛成只看已解决
  await page.goto(`${env.baseUrl}#/review/${ids.owner}`); // 目标是 open 记录（被当前筛选隐藏）
  await expect(page.getByTestId('review-not-found')).toHaveCount(0); // 不得把存在记录报成不存在
  const target = page.locator(`[data-item-id="${ids.owner}"]`);
  await expect(target).toBeVisible(); // 目标卡片显出
  const selected = await target.evaluate((el) => el.classList.contains('review-item--selected'));
  expect(selected).toBe(true);
  await shot(testInfo, page, '深链与筛选协调');
});
