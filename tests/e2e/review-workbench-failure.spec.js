// M4 审核工作台 e2e（失败与恢复面：网络失败、坏响应结果未知、导入导出 round-trip、明暗成对，
// seq 485/492/498/513/514 相关）。夹具＝m3-env 组合根同型装配（真实 API + 真库 + dist/web），
// 种子一律经真实端点建立（#2 受理/#4 结论），无一处直写库。
// UI 继承硬约束（2026-11-08 用户裁定）：样式值逐条对冻结原件 ydStyle（64 行）/customStyle（66 行），
// 断言以计算样式锁定；不新造设计语言。
// （自 review-workbench.spec.js 按交互面拆分，用例文本与断言逐字保留。）
import { test, expect, shot } from './fixtures/proof.js';
import { startM3Env, call } from './fixtures/m3-env.js';
import { seedReviewWorkbench } from './fixtures/workbench-seed.js';

// 1.2-13：主题只走顶栏真实入口（topbar-theme），先读 aria-pressed 再点，不直写 $vuetify。
async function ensureTheme(page, wantDark) {
  const btn = page.getByTestId('topbar-theme');
  if ((await btn.getAttribute('aria-pressed')) !== String(wantDark)) await btn.click();
  await expect.poll(() => btn.getAttribute('aria-pressed')).toBe(String(wantDark));
}

let env;
let ids; // { owner: 受理事项 A id, link: 已确认事项 B id, issue: '70001', artistId: 种子画师 }

test.beforeAll(async () => {
  env = await startM3Env();
  ids = await seedReviewWorkbench(env);
});

test.afterAll(async () => {
  await env.close();
});

test('485/491/492 网络失败反馈（UI）：写请求网络拒绝 → 真实反馈，未完成编辑保留，不自动重放', async ({ page }, testInfo) => {
  const d = await call(env.baseUrl, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '70007' } });
  if (d.status !== 200) throw new Error(`seed failed: ${JSON.stringify(d.body)}`);
  await page.goto(`${env.baseUrl}#/review`);
  const card = page.locator(`[data-item-id="${d.body.item.id}"]`);
  await card.getByTestId('review-param-main-artist').fill(String(ids.artistId));
  await card.getByTestId('review-note').fill('网络失败场景备注');
  await page.route('**/api/review/items/*/decision', (route) => route.abort('connectionrefused'));
  await card.getByTestId('review-verdict').selectOption('confirm');
  // 请求未送达时客户端同样只能确定「结果未知」（不断言未保存），并给出刷新核对入口
  await expect(card.getByTestId('review-item-feedback')).toContainText('结果未知');
  await expect(card.getByTestId('review-verify-refresh')).toBeVisible();
  await expect(card.getByTestId('review-note')).toHaveValue('网络失败场景备注'); // 未完成编辑保留
  // 不自动重放：解除拦截后状态保持待核，须人工再次操作
  await page.unroute('**/api/review/items/*/decision');
  await expect(card.getByTestId('review-item-status')).toContainText('待核');
  await shot(testInfo, page, '网络失败反馈');
});

test('485/492 坏响应反馈（UI）：服务端已提交但响应无法解析 → 结果未知需核对，提供刷新核对入口', async ({ page }, testInfo) => {
  const d = await call(env.baseUrl, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '70008', evidence: [{ type: 'coop', authorUid: 'u-8' }, { type: 'source', platform: 'y', sourceWorkId: '70008' }] } });
  if (d.status !== 200) throw new Error(`seed failed: ${JSON.stringify(d.body)}`);
  await page.goto(`${env.baseUrl}#/review`);
  const card = page.locator(`[data-item-id="${d.body.item.id}"]`);
  await card.getByTestId('review-param-main-artist').fill(String(ids.artistId));
  // 请求真实送达服务端（写入生效），但响应体不可解析：客户端不能断言「未保存」
  await page.route('**/api/review/items/*/decision', async (route) => {
    await route.fetch();
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"broken":' });
  });
  await card.getByTestId('review-verdict').selectOption('confirm');
  const feedback = card.getByTestId('review-item-feedback');
  await expect(feedback).toContainText('结果未知'); // 未知结果，不报已提交、也不谎称未保存
  await expect(feedback).not.toContainText('未保存');
  // 刷新核对入口：由列表真实状态核对（服务端已生效）
  await page.unroute('**/api/review/items/*/decision');
  await card.getByTestId('review-verify-refresh').click();
  await expect(card.getByTestId('review-item-status')).toContainText('已解决');
  await shot(testInfo, page, '坏响应结果未知');
});

test('493/514 明暗成对（UI）：dark 主题下卡片底/文字成对适配，白底白字不复现', async ({ page }, testInfo) => {
  await page.goto(`${env.baseUrl}#/review`);
  const card = page.getByTestId('review-item').first();
  await expect(card).toBeVisible();
  // 切换到 Vuetify 暗色主题（顶栏第四项真实入口，theme.js 既有 dark 主题定义）
  await ensureTheme(page, true);
  // 卡片构件带 0.4s 过渡（原件 66 行 .posts-image-actions{transition:.4s}），轮询等待终值
  await expect(card).toHaveCSS('background-color', 'rgb(30, 30, 30)'); // tokens dark.surface（不再固定白底）
  await expect(card).toHaveCSS('color', 'rgb(255, 255, 255)');        // 暗色主题白字（成对，非白底白字）
  // 回到 light：原浅色底不变
  await ensureTheme(page, false);
  await expect(card).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await shot(testInfo, page, '明暗成对');
});

test('492/498 导出导入 round-trip（UI）：导出文件经导入控件原样导回 → 导入完成', async ({ page }, testInfo) => {
  const exported = await call(env.baseUrl, '/api/review/records/export');
  if (exported.status !== 200) throw new Error('export failed');
  await page.goto(`${env.baseUrl}#/review`);
  await page.getByTestId('review-import-file').setInputFiles({
    name: 'review-records.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(exported.body)), // 导出文件原样导回（同一契约）
  });
  await expect(page.getByTestId('review-feedback')).toContainText('导入完成');
  await expect(page.getByTestId('review-feedback')).not.toContainText('invalid_records');
  await shot(testInfo, page, '导出导入round-trip');
});

test('492/513 坏响应导入（UI）：导入事务已提交但响应无法解析 → 结果未知需核对，刷新核对后可见已导入', async ({ page }, testInfo) => {
  // 种子经真实受理建立，导出文件即含该记录（导入 → merged 1，事务真实提交）
  const seed = await call(env.baseUrl, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '70010' } });
  if (seed.status !== 200) throw new Error(`seed failed: ${JSON.stringify(seed.body)}`);
  const exported = await call(env.baseUrl, '/api/review/records/export');
  if (exported.status !== 200) throw new Error('export failed');
  await page.goto(`${env.baseUrl}#/review`);
  // 请求真实送达服务端（导入事务生效），但响应体不可解析：客户端不能断言「导入失败/未送达」
  await page.route('**/api/review/records/import', async (route) => {
    await route.fetch();
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"broken":' });
  });
  await page.getByTestId('review-import-file').setInputFiles({
    name: 'review-records.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(exported.body)),
  });
  const feedback = page.getByTestId('review-feedback');
  await expect(feedback).toContainText('结果未知'); // 未知结果（feedback.js 唯一文案）
  await expect(feedback).not.toContainText('导入失败');
  await expect(feedback).not.toContainText('未送达');
  await expect(page.getByTestId('review-import-verify-refresh')).toBeVisible(); // 刷新核对入口
  // 刷新核对＝只读重取（不重放导入）：列表真实状态可见（种子记录仍在）
  await page.unroute('**/api/review/records/import');
  await page.getByTestId('review-import-verify-refresh').click();
  await expect(page.locator(`[data-item-id="${seed.body.item.id}"]`)).toBeVisible();
  await expect(feedback).not.toBeVisible(); // 核对动作清除未知结果提示
  await shot(testInfo, page, '坏响应导入结果未知');
});
