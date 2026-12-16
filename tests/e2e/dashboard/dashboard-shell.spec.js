// B04 M3 S04 壳端到端（seq 250/252/254/269/270/271/274/275/276/258）：进程真实服务
// （playwright webServer＝node src/server/main.js），页面只访问 127.0.0.1 同源。
// 断言对象＝壳结构与交互；端口数据随真实观测如实变化，不做数值绑定（e2e 只验存在性与终态，
// §14.3：计时/数值类断言由注入 clock 的 unit 承载）。
import { test, expect } from '../fixtures/proof.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installTaskRoutes } from './_task-payload.js';

const BASE = 'http://127.0.0.1:15199';

// 1.2-13：主题只走顶栏真实入口（topbar-theme），先读 aria-pressed 再点，不直写 $vuetify。
async function ensureTheme(page, wantDark) {
  const btn = page.getByTestId('topbar-theme');
  if ((await btn.getAttribute('aria-pressed')) !== String(wantDark)) await btn.click();
  await expect.poll(() => btn.getAttribute('aria-pressed')).toBe(String(wantDark));
}

async function openDashboard(page) {
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
}

test('134/218/1098 总览跨页常驻，端口账号合并读取，未打开运行页不请求其数据', async ({ page }) => {
  const reads = [];
  page.on('request', request => {
    if (request.method() === 'GET') reads.push(new URL(request.url()).pathname);
  });
  await openDashboard(page);
  const overview = page.getByTestId('dashboard-overview');
  await expect(overview).toContainText('托管画师');
  await expect(overview).toContainText('已完成');
  await expect(page.getByTestId('port-account').first()).toContainText('尚未登录');
  expect(reads.filter(path => path === '/api/platform/port-accounts')).toHaveLength(1);
  expect(reads.some(path => /^\/api\/platform\/ports\/\d+\/account$/.test(path))).toBe(false);
  expect(reads).not.toContain('/api/dashboard/runtime');
  await page.getByTestId('dashboard-tab-runtime').click();
  await expect(page.getByTestId('runtime-run-values')).toBeVisible();
  await expect(overview).toBeVisible();
  expect(reads.filter(path => path === '/api/dashboard/runtime')).toHaveLength(1);
});

test('269/270/271 四内页正式名称与固定顺序：S04 内容区顶部紧凑横向页签', async ({ page }) => {
  await openDashboard(page);
  const tabs = page.getByTestId('dashboard-tabs');
  await expect(tabs).toBeVisible();
  // seq 269（PG04=A）：四内页正式名称一对一（不得替换为网络监控/任务进度/收录成果/程序状态）。
  // seq 270（PG05=A）：从左到右固定 端口监控→抓取任务→抓取成果→运行状态。
  const labels = await tabs.locator('button').allTextContents();
  expect(labels.map((s) => s.trim())).toEqual(['端口监控', '抓取任务', '抓取成果', '运行状态']);
});

test('250/276 首次进入与每次重开默认「端口监控」；切换后内容只属当前内页', async ({ page }) => {
  await openDashboard(page);
  // 首次进入默认端口监控（页签激活态）
  await expect(page.getByTestId('dashboard-tab-ports')).toHaveClass(/dash-tabs__tab--active/);
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  // 切到运行状态再切走、离开 S04 回 home，重开 S04 → 激活页归位端口监控（PG11=B）
  await page.getByTestId('dashboard-tab-runtime').click();
  await expect(page.getByTestId('runtime-page')).toBeVisible();
  await page.goto(`${BASE}/`);
  await expect(page.getByTestId('content-slot')).toBeVisible();
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('dashboard-tab-ports')).toHaveClass(/dash-tabs__tab--active/);
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  await expect(page.getByTestId('runtime-page')).toBeHidden();
});

test('274 四内页各自滚动记忆：切走再回恢复原位，不跳页顶', async ({ page }) => {
  await openDashboard(page);
  const body = page.getByTestId('dashboard-body');
  // 端口监控页内容在挂载后才异步取数：内容未撑高时 scrollTop=300 会被浏览器钳到 0，
  // select() 保存 0、切回恢复 0。先轮询等「真实可滚动」（滚动余量 > 300 目标位）再赋值，
  // 验的是真实滚动记忆而非钳位假象（不缩小 300 这个位置去碰巧过关）。
  await expect.poll(() => body.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(320);
  // 端口监控页滚动到中部；上滑一像素让页签重现（275：下滑隐藏、上滑立即重现），
  // 否则页签 pointer-events:none 不可点击——用户真实切换路径同样是先上滑。
  // 两次赋值须落在各自的动画帧：scroll-visibility 以 rAF 节流、每帧只采一次方向，
  // 若 300→299 被合并进同一帧就只采到 299（相对基线判为下行→隐藏），首个 click 会挂在
  // pointer-events:none 上直到超时。显式等「隐藏→重现」两次状态迁移，逼出两帧采样
  //（与 275 用例同款 waitForFunction 同步口径）；不改断言，不改 300/299 位置。
  await body.evaluate((el) => { el.scrollTop = 300; });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="dashboard-tabs"]');
    return el != null && el.classList.contains('sv-hidden');
  });
  await body.evaluate((el) => { el.scrollTop = 299; });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="dashboard-tabs"]');
    return el != null && !el.classList.contains('sv-hidden');
  });
  await page.getByTestId('dashboard-tab-runtime').click();
  await expect(page.getByTestId('runtime-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-ports').click();
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  const restored = await body.evaluate((el) => el.scrollTop);
  expect(restored).toBeGreaterThan(0);
  // 四内页各自独立：成果页（本体随 M5 交付，此处只有空内容）位置为 0，不串用端口页位置
  await body.evaluate((el) => { el.scrollTop -= 1; });
  await page.getByTestId('dashboard-tab-results').click();
  expect(await body.evaluate((el) => el.scrollTop)).toBe(0);
  await page.getByTestId('dashboard-tab-ports').click();
  expect(await body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  // 任务页两栏滚动记忆由 task-scroll.spec.js「274/277」覆盖（内层滚动容器）。
  // 运行状态页独立记忆（互不串用）：其滚动起点为 0（先上滑重现页签再切）
  await body.evaluate((el) => { el.scrollTop -= 1; });
  await page.getByTestId('dashboard-tab-runtime').click();
  const runtimeTop = await body.evaluate((el) => el.scrollTop);
  expect(runtimeTop).toBe(0);
});

test('277 同次运行关闭 S04 再打开：滚动位置与会话态保留，激活页归位端口监控', async ({ page }) => {
  await openDashboard(page);
  const body = page.getByTestId('dashboard-body');
  await body.evaluate((el) => { el.scrollTop = 300; });
  await body.evaluate((el) => { el.scrollTop = 299; }); // 上滑让页签可点（275）
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
  // 关闭 S04（同次运行内改 hash，不刷新页面）→ 从顶栏入口重新打开
  await page.evaluate(() => { window.location.hash = '#/'; });
  await expect(page.getByTestId('content-slot')).toBeVisible();
  await page.getByTestId('dashboard-toggle').click();
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  // 276：重开激活页归位端口监控；277：该页滚动位置原样恢复
  await expect(page.getByTestId('dashboard-tab-ports')).toHaveClass(/dash-tabs__tab--active/);
  expect(await body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
});

test('275 页签滚动显隐：下滑隐藏、上滑立即重现、页顶正常可见', async ({ page }) => {
  await openDashboard(page);
  const tabs = page.getByTestId('dashboard-tabs');
  const body = page.getByTestId('dashboard-body');
  // 页顶正常可见
  await expect(tabs).toBeVisible();
  // 下滑隐藏（sv-hidden 类＋不可点击）
  await body.evaluate((el) => {
    el.scrollTop = 400;
  });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="dashboard-tabs"]');
    return el != null && el.classList.contains('sv-hidden');
  });
  await expect(tabs).toBeHidden();
  await expect(page.getByTestId('dashboard-overview')).toBeHidden();
  expect(await body.evaluate(el => {
    const parent = el.parentElement;
    return el.getBoundingClientRect().top - parent.getBoundingClientRect().top - parseFloat(getComputedStyle(parent).paddingTop);
  })).toBeCloseTo(0);
  // 上滑立即重现
  await body.evaluate((el) => {
    el.scrollTop = 200;
  });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="dashboard-tabs"]');
    return el != null && !el.classList.contains('sv-hidden');
  });
  await expect(tabs).toBeVisible();
  await expect(page.getByTestId('dashboard-overview')).toBeVisible();
});

test('252/254/258 壳负向：无独立大标题/副说明/徽标；页签不进顶栏；无手动重试控件', async ({ page }) => {
  await openDashboard(page);
  // seq 252：无「抓取仪表盘」独立大标题、副说明与「独立预览」徽标块（组件枚举 0 命中）。
  await expect(page.locator('h1')).toHaveCount(0);
  await expect(page.getByTestId('dashboard-page')).not.toContainText('独立预览');
  await expect(page.getByTestId('dashboard-page')).not.toContainText('全部数据为示例');
  // seq 254：S04 四内页页签不搬入全局顶栏（顶栏只有既有项＋S04 入口按钮）。
  const header = page.getByTestId('topbar');
  await expect(header.getByTestId('panel-toggle')).toBeVisible();
  for (const name of ['下载', '仪表盘', '设置']) {
    await expect(header.getByRole('button', { name, exact: true })).toBeVisible();
  }
  await expect(header.getByRole('button', { name: '日志', exact: true })).toHaveCount(0);
  await expect(header.getByRole('button', { name: 'S04', exact: true })).toHaveCount(0);
  await expect(header).not.toContainText('端口监控');
  await expect(header).not.toContainText('抓取任务');
  await expect(header).not.toContainText('运行状态');
  // seq 258：S04 无手动重试按钮/流程（控件文案枚举 0 命中）。
  const dash = page.getByTestId('dashboard-page');
  await expect(dash).not.toContainText('重试');
  await expect(dash).not.toContainText('手动刷新');
  // seq 1100/1102/1108（S09/S10-1/S14 负向）：无每日查新/来源覆盖统计/独立任务队列的
  // 独立导航或入口——顶栏文案枚举 0 命中（S04 内亦无此类导航，页签只四内页）。
  await expect(header).not.toContainText('统计');
  await expect(header).not.toContainText('查新');
  await expect(header).not.toContainText('队列');
});

test('251 S04 视觉走 tokens（S04_FOLLOW_ORIGINAL_WATERFALL_VISUAL）：cssVars 与 tokens.json 一致，不另起配色体系', async ({ page }) => {
  await openDashboard(page);
  // 251：S04 全部视觉唯一来源＝shell/tokens.json（沿用原瀑布流主题变量，明暗随 Vuetify 同步）。
  // 断言下发到 .dp 根元素的 CSS 变量取值与 tokens.json 逐项一致（组件零字面色值的可运行证据）。
  const tokens = JSON.parse(readFileSync(new URL('../../../src/web/shell/tokens.json', import.meta.url), 'utf8'));
  const vars = await page.getByTestId('dashboard-page').evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      border: s.getPropertyValue('--dash-border').trim(),
      surface: s.getPropertyValue('--dash-surface').trim(),
      primary: s.getPropertyValue('--dash-primary').trim(),
      gap: s.getPropertyValue('--dash-gap').trim(),
      radius: s.getPropertyValue('--dash-radius').trim(),
    };
  });
  const palette = tokens.colors.light;
  assert.equal(vars.border, palette.border);
  assert.equal(vars.surface, palette.surface);
  assert.equal(vars.primary, palette.primary);
  assert.equal(vars.gap, `${tokens.layout.gapPx}px`);
  assert.equal(vars.radius, `${tokens.layout.radiusPx}px`);
  // 暗色同步：dark 布尔切换后同一套变量改取 tokens.colors.dark（不是第二套配色）。
  await ensureTheme(page, true);
  const darkVars = await page.getByTestId('dashboard-page').evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      border: s.getPropertyValue('--dash-border').trim(),
      surface: s.getPropertyValue('--dash-surface').trim(),
      primary: s.getPropertyValue('--dash-primary').trim(),
    };
  });
  const darkPalette = tokens.colors.dark;
  assert.equal(darkVars.border, darkPalette.border);
  assert.equal(darkVars.surface, darkPalette.surface);
  assert.equal(darkVars.primary, darkPalette.primary);
  // 251 冻结基线核对：明暗主色/强调色逐字取自冻结原件主题块（sources/frozen/…:1354—1366），
  // 边框色逐字出现在原件样式块（ydStyle/customStyle：#dadada / #363636）——S04 只复用原件
  // 同类构件，不另立配色体系；暗色是同一套变量的另一取值，不是第二套设计语言。
  const frozen = readFileSync(new URL('../../../sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js', import.meta.url), 'utf8');
  assert.ok(frozen.includes(`primary: "${palette.primary}"`), '明色主色取自冻结原件主题块');
  assert.ok(frozen.includes(`accent: "${palette.accent}"`), '明色强调色取自冻结原件主题块');
  assert.ok(frozen.includes(`primary: "${darkPalette.primary}"`), '暗色主色取自冻结原件主题块');
  assert.ok(frozen.includes(`accent: "${darkPalette.accent}"`), '暗色强调色取自冻结原件主题块');
  assert.ok(frozen.includes(palette.border), '明色边框取自冻结样式块');
  assert.ok(frozen.includes(darkPalette.border), '暗色边框取自冻结样式块');
  assert.notEqual(darkVars.surface, vars.surface, '暗色取另一取值，不以明色冒充');
  await ensureTheme(page, false);
});

// B04-R1（方案 §1.2 行 49）：S04-A 独立抓取仪表盘入口可达、集中呈现可核信息（与 seq 1092 同一断言）。
// 命名等价用例：不复制 269/270/271 与 250/276 的实现，只把「入口可达 + 四内页集中呈现」
// 收成一条带 B04-R1 名的可运行证据（seq 1092 (1)(2)）。
test('B04-R1 S04-A 独立抓取仪表盘入口可达、集中呈现可核信息（与 seq 1092 同一断言）', async ({ page }) => {
  // 从应用首页经顶栏专属入口进入（不直接敲 #/dashboard hash）：断言「入口可达」。
  await page.goto(`${BASE}/`);
  await expect(page.getByTestId('content-slot')).toBeVisible();
  await expect(page.getByTestId('dashboard-toggle')).toBeVisible();
  await page.getByTestId('dashboard-toggle').click();
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  // 「集中呈现可核信息」＝四内页页签就位（端口监控/抓取任务/抓取成果/运行状态），
  // 且不以示例数据/独立预览冒充可核信息。
  const labels = await page.getByTestId('dashboard-tabs').locator('button').allTextContents();
  expect(labels.map((s) => s.trim())).toEqual(['端口监控', '抓取任务', '抓取成果', '运行状态']);
  const dash = page.getByTestId('dashboard-page');
  await expect(dash).not.toContainText('全部数据为示例');
  await expect(dash).not.toContainText('独立预览');
});

// B04-R5（方案 §1.2 行 820）：浏览器刷新不产生新轮（真实前端复核；与 seq 614/1100 同一判定、单一实现）。
// 不为断言新开产品面：复用既有只读出口（/api/dashboard/tasks）与既有夹具 installTaskRoutes，
// F5＝page.reload()，判定＝刷新前后任务列表不变＋刷新调用链零写请求（不触达轮次创建）。
test('B04-R5 浏览器刷新不产生新轮（与 seq 614/1100 同一判定、单一实现）', async ({ page }) => {
  const rec = await installTaskRoutes(page);
  await openDashboard(page);
  const readTasks = () => page.evaluate(async () => (await fetch('/api/dashboard/tasks')).json());
  const before = await readTasks();
  // 只保留 F5 这一段：清空此前浏览产生的写记录，专测刷新调用链。
  rec.writes.length = 0;
  // 轮次唯一触发位＝服务端进程启动（ensureStartupRound），页面重载只重载前端与已有数据。
  await page.reload();
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  // ① 不产生新一轮查新任务：刷新前后任务列表逐项相等（seq 820 (1)）。
  const after = await readTasks();
  assert.deepEqual(after, before, 'B04-R5：刷新前后任务列表不变（无新增查新任务/新轮）');
  // ② 刷新调用链不触达轮次创建写路径：无任何非 GET 请求（与 seq 614/1100 同一判定）。
  assert.deepEqual(rec.writes, [], 'B04-R5：刷新调用链零写请求（不触达轮次创建）');
});
