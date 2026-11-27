// B04 M4 续办第二轮：抓取任务内页 UI 族端到端（§6.1 八件组件的生产接线与交互）。
// 进程＝playwright webServer（node src/server/main.js）；S04 三处只读出口以确定性载荷拦截
// （_task-payload.js），文档/静态/SSE/artist-panel 走真实服务。断言结构与终态，不绑真实观测数值。
// 全部用例经 fixtures/proof.js 的 consoleGuard＋shotAfterEach 自动夹具，P1/P2 未改。
import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes, taskDetail } from './_task-payload.js';

const BASE = 'http://127.0.0.1:15199';

let rec;

async function openTasks(page) {
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  rec = await installTaskRoutes(page);
  await openTasks(page);
});

test('278/279/280/281/282 宽屏双栏骨架＋可拖分隔线：比例钳制、持久化与重开恢复', async ({ page }) => {
  const root = page.getByTestId('task-page');
  await expect(root).toHaveAttribute('data-narrow', '0');
  await expect(root).toHaveAttribute('data-ratio', '0.3500');
  const left = page.getByTestId('task-list-pane');
  const handle = page.getByTestId('task-split-handle');
  const right = page.getByTestId('task-detail-pane');
  await expect(left).toBeVisible();
  await expect(handle).toBeVisible();
  await expect(right).toBeVisible();
  // 280：左右两栏各自独立（左栏宽度按占比，右栏 flex 剩余；中间分隔线在两者之间）。
  const lb = await left.boundingBox();
  const hb = await handle.boundingBox();
  const rb = await right.boundingBox();
  expect(lb.x).toBeLessThan(hb.x);
  expect(hb.x).toBeLessThan(rb.x);
  const before = Number(await root.getAttribute('data-ratio'));
  // 279/284：拖动按容器实测宽度换算占比；mousemove 监听挂在 window（TasksPage）。
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(hb.x + hb.width / 2 + 200, hb.y + hb.height / 2, { steps: 6 });
  await page.mouse.up();
  const after = Number(await root.getAttribute('data-ratio'));
  expect(after).toBeGreaterThan(before);
  expect(after).toBeLessThanOrEqual(0.8); // 284：可读上界钳制，不无限放大
  // 282：等 PUT 真实落地（拦截记录器写入）再重载，避免 fetch 未完成即导航的竞态。
  await expect.poll(() => rec.pref != null).toBe(true);
  // 282：拖动结束写 ui_pref；硬重载后由 GET 恢复同一比例（不写页码）。
  await page.reload();
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  // loadRatio() 是异步 GET；等属性真正恢复再读，避免读到挂载时的默认 0.35。
  await expect(page.getByTestId('task-page')).toHaveAttribute('data-ratio', after.toFixed(4));
  const restored = Number(await page.getByTestId('task-page').getAttribute('data-ratio'));
  expect(Math.abs(restored - after)).toBeLessThan(0.0001);
});

test('283 窄屏二级视图：先列表→点任务进详情→返回列表，不上下堆叠', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  const root = page.getByTestId('task-page');
  await expect(root).toHaveAttribute('data-narrow', '1');
  await expect(page.getByTestId('task-narrow-list')).toBeVisible();
  await expect(page.getByTestId('task-narrow-detail')).toHaveCount(0);
  await page.getByTestId('task-row').first().click();
  await expect(page.getByTestId('task-narrow-detail')).toBeVisible();
  await expect(page.getByTestId('task-back')).toBeVisible();
  await expect(page.getByTestId('task-detail-id')).toContainText('任务 #1');
  await page.getByTestId('task-back').click();
  await expect(page.getByTestId('task-narrow-list')).toBeVisible();
  await expect(page.getByTestId('task-narrow-detail')).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 720 });
});

test('131/260/132/286/208 左栏默认集合、24h最近完成、全部可查、搜索筛选显隐、无下载指标', async ({ page }) => {
  await expect(page.getByTestId('task-groups')).toBeVisible();
  await expect(page.getByTestId('task-search-bar')).toBeVisible();
  await expect(page.getByTestId('task-search')).toBeVisible();
  await expect(page.getByTestId('task-filter')).toBeVisible();
  const rows = page.getByTestId('task-row');
  await expect(rows).toHaveCount(2); // 默认＝需关注 1 ＋ 滚动 24h 最近完成 1
  await expect(page.getByTestId('task-row-recent')).toHaveCount(1); // 260：最近完成标记
  // 132：已完成页数无可靠事实源→如实未知，不填 0
  await expect(page.getByTestId('task-row-pages').first()).toContainText('未知');
  // 208/216：抓取与下载工作流分离，任务列表不含原图下载结果
  await expect(page.getByTestId('task-crawl-note')).toContainText('不含原图文件下载结果');
  // 286：搜索（默认集合内匹配）
  await page.getByTestId('task-search').fill('丙');
  await expect(page.getByTestId('task-list-empty')).toBeVisible();
  await page.getByTestId('task-search').fill('乙');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveAttribute('data-task-id', '2');
  await page.getByTestId('task-search').fill('');
  // 131：切「全部」→ 全量集合可查（更早完成的丙不被默认筛选删除）
  await page.getByTestId('task-filter').selectOption('all');
  await expect(rows).toHaveCount(3);
  await expect(page.locator('[data-testid="task-row"][data-task-id="3"]')).toHaveAttribute('data-recent', '0');
});

test('287/288/289/278 右侧主分组手风琴：单开、新开旧关、再点收起、跨任务继承组别、真实任务身份', async ({ page }) => {
  await page.getByTestId('task-row').first().click();
  await expect(page.getByTestId('task-detail-identity')).toBeVisible();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  await expect(page.getByTestId('task-detail-round')).toContainText('轮次 #11');
  await expect(page.locator('[data-testid^="task-group-head-"]')).toHaveCount(4);
  // 289：首次选择默认全部收起，不自动展开进度组
  await expect(page.locator('[data-testid^="task-group-body-"]')).toHaveCount(0);
  // 287：单开，新组开旧组关
  await page.getByTestId('task-group-head-progress').click();
  await expect(page.getByTestId('task-group-body-progress')).toBeVisible();
  await page.getByTestId('task-group-head-failure').click();
  await expect(page.getByTestId('task-group-body-progress')).toHaveCount(0);
  await expect(page.getByTestId('task-group-body-failure')).toBeVisible();
  // 287：再点当前组收起（允许全收起）
  await page.getByTestId('task-group-head-failure').click();
  await expect(page.locator('[data-testid^="task-group-body-"]')).toHaveCount(0);
  // 288：改选另一真实任务，继续打开刚才查看的同类分组，数据换为新任务
  await page.getByTestId('task-group-head-lastRound').click();
  await page.locator('[data-testid="task-row"][data-task-id="2"]').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #2');
  await expect(page.getByTestId('task-group-body-lastRound')).toBeVisible();
});

test('290/262/292/293 来源进度：Y>P>D 纵排、可信异常自动展开Y、未知不填0、次级单开', async ({ page }) => {
  await page.getByTestId('task-row').first().click();
  await page.getByTestId('task-group-head-progress').click();
  const blocks = page.getByTestId('task-source-block');
  await expect(blocks).toHaveCount(3);
  const keys = [];
  for (let i = 0; i < 3; i += 1) keys.push(await blocks.nth(i).getAttribute('data-source'));
  expect(keys).toEqual(['Y', 'P', 'D']); // 290：固定次序，不按返回序猜序
  // 290/291：Y 有可信异常 → 首次打开自动展开 Y
  await expect(page.getByTestId('task-source-head-Y')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByTestId('task-source-anomaly')).toBeVisible();
  await expect(page.getByTestId('task-source-body-Y')).toBeVisible();
  // 262/135：无可靠事实字段如实显示当前未知，不填 0
  await expect(page.getByTestId('task-source-value-cursor')).toHaveText('当前未知');
  await expect(page.getByTestId('task-source-value-checked')).toHaveText('10');
  // 292/293：次级单开，点新替换旧、再点当前收起到零
  await page.getByTestId('task-source-head-P').click();
  await expect(page.getByTestId('task-source-body-Y')).toHaveCount(0);
  await expect(page.getByTestId('task-source-body-P')).toBeVisible();
  await page.getByTestId('task-source-head-P').click();
  await expect(page.locator('[data-testid^="task-source-body-"]')).toHaveCount(0);
});

test('299/300/306/308/309/310 失败恢复时间线：倒序、恢复合并、内部步骤正序、单开', async ({ page }) => {
  await page.getByTestId('task-row').first().click();
  await page.getByTestId('task-group-head-failure').click();
  await expect(page.getByTestId('task-failure-timeline')).toBeVisible();
  const items = page.getByTestId('task-timeline-item');
  await expect(items).toHaveCount(2); // 1 条合并恢复 ＋ 1 条独立失败
  // 299/311：合并恢复按真实恢复确认时间参加倒序，排在最前
  await expect(items.first()).toHaveAttribute('data-merged', '1');
  await expect(page.getByTestId('task-timeline-merge')).toBeVisible();
  // 306/308：展开后内部步骤按真实发生时间正序逐条展示，末位为最终确认恢复步
  await page.getByTestId('task-timeline-head-5').click();
  await expect(page.getByTestId('task-timeline-body-5')).toBeVisible();
  const steps = page.getByTestId('task-timeline-step');
  await expect(steps).toHaveCount(3);
  await expect(steps.last()).toContainText('已恢复');
  const times = await page.locator('[data-testid="task-timeline-step"] .tft__step-head span:first-child').allTextContents();
  expect(times.length).toBe(3);
  expect(times[0] <= times[1]).toBe(true); // 时间字符串 HH:MM:SS 正序
  expect(times[1] <= times[2]).toBe(true);
  // 309/310：单步原始技术细节一次最多展开一个
  await page.locator('[data-testid^="task-timeline-step-head-"]').nth(0).click();
  await expect(page.getByTestId('task-timeline-step-detail')).toHaveCount(1);
  await page.locator('[data-testid^="task-timeline-step-head-"]').nth(1).click();
  await expect(page.getByTestId('task-timeline-step-detail')).toHaveCount(1);
  // 300/301：顶层事件详情单开，点独立失败后合并恢复收起
  await page.getByTestId('task-timeline-head-2').click();
  await expect(page.getByTestId('task-timeline-body-5')).toHaveCount(0);
  await expect(page.getByTestId('task-timeline-body-2')).toBeVisible();
});


test('326/327/328/329/330 历史轮次：倒序、默认摘要、多开、按来源分区、末尾整轮汇总', async ({ page }) => {
  await page.getByTestId('task-row').first().click();
  await page.getByTestId('task-group-head-history').click();
  await expect(page.getByTestId('task-history')).toBeVisible();
  const rounds = page.getByTestId('task-history-round');
  await expect(rounds).toHaveCount(2);
  // 326：最近历史在前（真实开始时间倒序 roundId 9 → 8）
  await expect(rounds.nth(0)).toHaveAttribute('data-round-id', '9');
  await expect(rounds.nth(1)).toHaveAttribute('data-round-id', '8');
  // 327：默认只显摘要
  await expect(page.locator('[data-testid^="task-history-detail-"]')).toHaveCount(0);
  await page.getByTestId('task-history-head-9').click();
  await expect(page.getByTestId('task-history-detail-9')).toBeVisible();
  // 330：按来源分区＋末尾可信整轮汇总
  await expect(page.getByTestId('task-history-detail-9').getByTestId('task-history-source')).not.toHaveCount(0);
  await expect(page.getByTestId('task-history-detail-9').getByTestId('task-history-summary')).toBeVisible();
  // 328：允许多个旧轮次同时展开
  await page.getByTestId('task-history-head-8').click();
  await expect(page.locator('[data-testid^="task-history-detail-"]')).toHaveCount(2);
  // 329：再点同一轮只收该轮，其他轮不受影响
  await page.getByTestId('task-history-head-9').click();
  await expect(page.getByTestId('task-history-detail-9')).toHaveCount(0);
  await expect(page.getByTestId('task-history-detail-8')).toBeVisible();
});

test('§5.4 深链 #/dashboard/task/:id 与 openTarget：落到真实任务详情；不可用任务如实提示', async ({ page }) => {
  // 深链直达即激活抓取任务内页，无需点页签（DashboardPage tabForRoute＋TasksPage route watcher）。
  await page.goto(`${BASE}/#/dashboard/task/1`);
  await expect(page.getByTestId('task-page')).toBeVisible();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  // 同页内改深链（ROWST openTarget 形态）→ 选中另一真实任务
  await page.evaluate(() => { window.location.hash = '#/dashboard/task/3'; });
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #3');
  // 404：确已不可用 → 如实提示，不伪造成功
  await page.evaluate(() => { window.location.hash = '#/dashboard/task/99'; });
  await expect(page.getByTestId('task-detail-unavailable')).toBeVisible();
});

// 272 义务段 (1)：切到其他 S04 内页再返回——恢复先前选中的画师同一真实任务（不自动跳转/
// 不换选）与搜索文本、状态筛选；会话态唯一持有者＝shell/store.js，返回时按 store 恢复。
test('272 切走再返回任务页：恢复所选任务、搜索与筛选，不自动跳转不换选', async ({ page }) => {
  await page.getByTestId('task-row').first().click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  await page.getByTestId('task-search').fill('乙');
  await page.getByTestId('task-filter').selectOption('all');
  await page.getByTestId('dashboard-tab-ports').click();
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
  // 不自动跳转：hash 未被改成任务深链；选中仍是同一真实任务，不自动改选
  await expect(page).toHaveURL(/#\/dashboard$/);
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  // 搜索文本与状态筛选随会话态恢复（非重置为默认）
  await expect(page.getByTestId('task-search')).toHaveValue('乙');
  await expect(page.getByTestId('task-filter')).toHaveValue('all');
});

// 272 义务段 (2)：返回时呈现真实最新任务状态/进度——返回即按当前真实数据重取详情，
// 离开前的旧视觉不残留冒充当前。
test('272 返回后呈现真实最新状态：按当前数据重取，非离开前视觉残留', async ({ page }) => {
  await page.getByTestId('task-row').first().click();
  await expect(page.getByTestId('task-detail-round')).toContainText('轮次 #11');
  await page.getByTestId('dashboard-tab-ports').click();
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  // 离开期间任务真实状态前进（当前轮次 11 → 14）：后登记的拦截器优先命中该详情出口
  await page.route('**/api/dashboard/tasks/1', (route) => {
    const d = taskDetail(1);
    d.round = { ...d.round, id: 14 };
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
  });
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
  // 返回时实时重取：轮次呈现 #14，不是离开前的 #11 残留
  await expect(page.getByTestId('task-detail-round')).toContainText('轮次 #14');
});

// 272 义务段 (3)：返回时真实任务已不存在/不可访问——如实提示不可用，不伪造成功。
test('272 返回时任务已不可访问：如实提示不可用，不冒充成功', async ({ page }) => {
  await page.getByTestId('task-row').first().click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  await page.getByTestId('dashboard-tab-ports').click();
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  // 离开期间任务变为不可访问：返回后选中不变（不自动改选），详情如实提示
  await page.route('**/api/dashboard/tasks/1', (route) =>
    route.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
  await expect(page.getByTestId('task-detail-unavailable')).toBeVisible();
});

// 307（M6F-B01）：展开失败事件 → 同链可信恢复到达并合并 → 合并恢复条目仍展开。
// 反例：改前组件以 e.id 作展开键，合并后恢复事件 id 变化 → 展开态丢失（aria-expanded=false/body 隐藏）。
test('307 故障链展开状态继承：展开失败→同链恢复合并→合并条目 aria-expanded=true 且 body 可见', async ({ page }) => {
  const ev = (p) => ({ ts: 1700000000000 - 7000, kind: 'failure', chainId: null, summary: 'x', detail: {}, source: 'Y', ...p });
  const failed = [ev({ id: 3, chainId: 'c9', summary: '超时' })];
  const recovered = [...failed, ev({ id: 6, ts: 1700000000000 - 3000, kind: 'recovery', chainId: 'c9', summary: '已恢复' })];
  let calls = 0;
  await page.route('**/api/dashboard/tasks/1', (route) => {
    calls += 1;
    const d = taskDetail(1);
    d.events = (calls === 1 ? failed : recovered).map((e) => ({ ...e }));
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
  });
  await page.getByTestId('task-row').first().click();
  await page.getByTestId('task-group-head-failure').click();
  await expect(page.getByTestId('task-timeline-item')).toHaveCount(1);
  await page.getByTestId('task-timeline-head-3').click();
  await expect(page.getByTestId('task-timeline-body-3')).toBeVisible();
  // 同链恢复到达（触发详情重取）→ 合并为一条恢复条目（id＝真实恢复事件 6）
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByTestId('task-timeline-head-6')).toBeVisible();
  await expect(page.getByTestId('task-timeline-head-6')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByTestId('task-timeline-body-6')).toBeVisible();
});
