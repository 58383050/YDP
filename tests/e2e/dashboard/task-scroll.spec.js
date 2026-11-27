// B04 M4 任务内页「滚动与布局」子族（286/287/290/280/275/274/277/316/324/432 的 UI 实跑证据）。
// 与 task-page.spec.js（结构/交互）、task-sup.spec.js（SUP 专项）同属任务页 UI 族，按功能边界
// 独立成文件（单文件 ≤20 KB）；载荷仍由 _task-payload.js 唯一提供，未建第二套夹具。
import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes, taskList } from './_task-payload.js';

const BASE = 'http://127.0.0.1:15199';

// 左栏需要真实溢出才可滚：在既有确定性载荷上追加同形任务行（不新增夹具形状）。
async function installLongList(page) {
  const base = taskList();
  const extra = Array.from({ length: 12 }, (_, i) => ({
    ...base.tasks[0], id: 100 + i, artistId: 200 + i, artistName: `补${i}`, roundId: 50 + i,
  }));
  const body = { ...base, tasks: [...base.tasks, ...extra], allTasks: [...base.allTasks, ...extra] };
  await page.route('**/api/dashboard/tasks', (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify(body),
  }));
}

async function openTasks(page) {
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
}

const scrollTo = (page, testId, top) => page.getByTestId(testId).evaluate((el, y) => {
  el.scrollTop = y;
}, top);

test.beforeEach(async ({ page }) => {
  await installTaskRoutes(page);
  await installLongList(page);
  // 两栏高度＝视口可用高度；压低视口让两栏都真实溢出（滚动断言才有意义）。
  await page.setViewportSize({ width: 1280, height: 480 });
  await openTasks(page);
  await page.getByTestId('task-row').first().click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
});

test('287 纵向内容分组：四组标题与正文自上而下排列，不是右栏横向子页签', async ({ page }) => {
  const heads = page.locator('[data-testid^="task-group-head-"]');
  await expect(heads).toHaveCount(4);
  const boxes = [];
  for (let i = 0; i < 4; i += 1) boxes.push(await heads.nth(i).boundingBox());
  for (let i = 1; i < boxes.length; i += 1) {
    expect(boxes[i].y).toBeGreaterThanOrEqual(boxes[i - 1].y + boxes[i - 1].height);
    expect(Math.abs(boxes[i].x - boxes[0].x)).toBeLessThan(2);
  }
  // 正文紧跟本组标题之后（不是全部标题之后的一块共用正文）
  await page.getByTestId('task-group-head-progress').click();
  const head = await page.getByTestId('task-group-head-progress').boundingBox();
  const body = await page.getByTestId('task-group-body-progress').boundingBox();
  expect(body.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
  expect(body.y).toBeLessThan(boxes[1].y + boxes[1].height + 200);
});

test('286 左栏搜索筛选栏随列表下滑隐藏、上滑立即重现，且不改输入与筛选', async ({ page }) => {
  const bar = page.getByTestId('task-search-bar');
  await expect(bar).not.toHaveClass(/sv-hidden/);
  await page.getByTestId('task-search').fill('补'); // 仍匹配 12 行，列表保持可滚
  await scrollTo(page, 'task-list-scroll', 240);
  await expect(bar).toHaveClass(/sv-hidden/);
  await expect(bar).toHaveCSS('opacity', '0');
  // 显隐不改查看状态：输入文本与筛选值原样保留
  await expect(page.getByTestId('task-search')).toHaveValue('补');
  await scrollTo(page, 'task-list-scroll', 120); // 上滑：立即重现
  await expect(bar).not.toHaveClass(/sv-hidden/);
  await expect(bar).toHaveCSS('opacity', '1');
});

test('280 两栏独立滚动：左栏滚动不改右栏位置，右栏滚动不改左栏', async ({ page }) => {
  await page.getByTestId('task-group-head-lastRound').click(); // 右栏出现足够内容
  await scrollTo(page, 'task-list-scroll', 200);
  await expect(page.getByTestId('task-detail-scroll')).toHaveJSProperty('scrollTop', 0);
  await scrollTo(page, 'task-detail-scroll', 160);
  await expect(page.getByTestId('task-detail-scroll')).toHaveJSProperty('scrollTop', 160);
  await expect(page.getByTestId('task-list-scroll')).toHaveJSProperty('scrollTop', 200);
});

test('287/290 当前组标题与当前来源标题随右栏下滑隐藏、上滑重现（各自独立作用域）', async ({ page }) => {
  await page.getByTestId('task-group-head-progress').click();
  const head = page.getByTestId('task-group-head-progress');
  const source = page.getByTestId('task-source-head-Y'); // Y 有可信异常 → 自动展开
  await expect(source).toHaveAttribute('aria-expanded', 'true');
  await expect(head).not.toHaveClass(/sv-hidden/);
  await scrollTo(page, 'task-detail-scroll', 200);
  await expect(head).toHaveClass(/sv-hidden/);
  await expect(source).toHaveClass(/sv-hidden/);
  await scrollTo(page, 'task-detail-scroll', 100); // 上滑立即重现
  await expect(head).not.toHaveClass(/sv-hidden/);
  await expect(source).not.toHaveClass(/sv-hidden/);
});

test('275 任务页内滚动驱动四页签显隐：方向按容器分别判定，左栏停在中部时右栏下滑同样隐藏', async ({ page }) => {
  const tabs = page.getByTestId('dashboard-tabs');
  await scrollTo(page, 'task-list-scroll', 240);
  await expect(tabs).toHaveClass(/sv-hidden/);
  // E10 反例：左栏停在下滑后的 240，直接滚右栏 200——若跨容器比较绝对位置（200 < 240）会被
  // 误判成上滑而显示；右栏自身是下滑，必须隐藏。
  await page.getByTestId('task-group-head-lastRound').click();
  await scrollTo(page, 'task-detail-scroll', 200);
  await expect(tabs).toHaveClass(/sv-hidden/);
  // 各容器自己的上滑立即重现：先左栏（240→100），再右栏（200→120）。
  await scrollTo(page, 'task-list-scroll', 100);
  await expect(tabs).not.toHaveClass(/sv-hidden/);
  await scrollTo(page, 'task-detail-scroll', 120);
  await expect(tabs).not.toHaveClass(/sv-hidden/);
  await scrollTo(page, 'task-list-scroll', 0);
  await expect(tabs).not.toHaveClass(/sv-hidden/);
});

test('274/277 任务页两栏滚动位置：切走再返回各自恢复原位，不跳页顶', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 320 });
  await page.getByTestId('task-group-head-lastRound').click();
  await scrollTo(page, 'task-list-scroll', 120);
  await scrollTo(page, 'task-detail-scroll', 40);
  await expect(page.getByTestId('task-list-scroll')).toHaveJSProperty('scrollTop', 120);
  await expect(page.getByTestId('task-detail-scroll')).toHaveJSProperty('scrollTop', 40);
  // 上滑 1px 让页签可点（275：下滑隐藏、上滑立即重现；方向按容器各自判定）。
  await scrollTo(page, 'task-list-scroll', 119);
  await page.getByTestId('dashboard-tab-ports').click();
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  await expect(page.getByTestId('task-list-scroll')).toHaveJSProperty('scrollTop', 119);
  await expect(page.getByTestId('task-detail-scroll')).toHaveJSProperty('scrollTop', 40);
  await page.setViewportSize({ width: 1280, height: 720 });
});

test('274/E09 仅浏览左栏、未选任务：恢复一次性结束，后续刷新不把位置拉回旧值', async ({ page }) => {
  // 重载丢掉会话内所选任务（真实路径：用户只看列表、不选任务）。
  await page.reload();
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
  await expect(page.getByTestId('task-detail-id')).toHaveCount(0);
  await scrollTo(page, 'task-list-scroll', 240);
  await scrollTo(page, 'task-list-scroll', 239); // 上滑 1px 让页签可点（275：下滑隐藏）
  await page.getByTestId('dashboard-tab-ports').click();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-list-scroll')).toHaveJSProperty('scrollTop', 239);
  // 用户继续滚到列表底部；随后一次真实刷新（可见性恢复 → 重取列表）不得把位置拉回 239。
  const before = await page.getByTestId('task-list-scroll').evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    return el.scrollTop;
  });
  expect(before).toBeGreaterThan(239);
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(400);
  await expect(page.getByTestId('task-list-scroll')).toHaveJSProperty('scrollTop', before);
});

test('274/E09 详情不可用（404）：右栏待恢复结束，恢复可用后不再被旧位置拉回', async ({ page }) => {
  await page.getByTestId('task-group-head-lastRound').click();
  await scrollTo(page, 'task-detail-scroll', 40);
  await expect(page.getByTestId('task-detail-scroll')).toHaveJSProperty('scrollTop', 40);
  await scrollTo(page, 'task-detail-scroll', 39); // 上滑 1px 让页签可点（275）
  await page.getByTestId('dashboard-tab-ports').click();
  // 返回时该任务已不可用（真实 404 路径）：右栏无详情可恢复，待恢复必须就此结束。
  await page.route('**/api/dashboard/tasks/1', (route) =>
    route.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-detail-unavailable')).toBeVisible();
  // 任务恢复可用后一次刷新：若待恢复未结束，会把右栏重新拉到旧位置 40。
  await page.unroute('**/api/dashboard/tasks/1');
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.getByTestId('task-detail-id')).toHaveText('任务 #1');
  await page.waitForTimeout(400);
  await expect(page.getByTestId('task-detail-scroll')).toHaveJSProperty('scrollTop', 0);
});

test('316 通栏完整详情：位于三张来源卡下方、横跨整行，再下才是整轮汇总', async ({ page }) => {
  await page.getByTestId('task-group-head-lastRound').click();
  const cards = await page.getByTestId('task-last-round-cards').boundingBox();
  await page.locator('[data-testid="task-last-round-source"][data-source="Y"]').click();
  const detail = await page.getByTestId('task-last-round-detail').boundingBox();
  const summary = await page.getByTestId('task-round-summary').boundingBox();
  expect(detail.y).toBeGreaterThanOrEqual(cards.y + cards.height - 1);
  expect(Math.abs(detail.width - cards.width)).toBeLessThan(2); // 通栏＝与三卡同宽整行
  expect(summary.y).toBeGreaterThanOrEqual(detail.y + detail.height - 1);
});

test('432 窄栏三 KPI 纵排：每卡独占一行、顺序固定', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await page.getByTestId('task-row').first().click();
  await page.getByTestId('task-group-head-lastRound').click();
  const kpis = page.getByTestId('task-kpi');
  await expect(kpis).toHaveCount(3);
  const boxes = [];
  for (let i = 0; i < 3; i += 1) boxes.push(await kpis.nth(i).boundingBox());
  for (let i = 1; i < 3; i += 1) {
    expect(boxes[i].y).toBeGreaterThanOrEqual(boxes[i - 1].y + boxes[i - 1].height - 1);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
});

test('324 右侧可用区域变窄（宽视口拖窄右栏）触发三 KPI 纵排：逐张占满一行、顺序不变、分隔改上边框；宽屏默认比例仍横排', async ({ page }) => {
  // 触发条件＝本组件可用宽度（右侧可用区域），不是视口宽度：视口全程保持宽屏 1280。
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByTestId('task-group-head-lastRound').click();
  const kpis = page.getByTestId('task-kpi');
  await expect(kpis).toHaveCount(3);
  const boxesOf = async () => {
    const out = [];
    for (let i = 0; i < 3; i += 1) out.push(await kpis.nth(i).boundingBox());
    return out;
  };

  // 反例：宽屏默认比例下右栏足够宽 → 仍横排（同 y、x 递增），证明不是无条件纵排。
  const wide = await boxesOf();
  for (let i = 1; i < 3; i += 1) {
    expect(Math.abs(wide[i].y - wide[0].y)).toBeLessThan(2);
    expect(wide[i].x).toBeGreaterThan(wide[i - 1].x + wide[i - 1].width - 2);
  }
  await expect(kpis.nth(1)).toHaveCSS('border-left-width', '1px');
  await expect(kpis.nth(1)).toHaveCSS('border-top-width', '0px');

  // 真实拖拽把右栏拖到最窄（复用 task-split-ratio.spec.js 的 mousedown→mousemove→mouseup 路径，
  // 不绕过 UI 改样式）；ratio 经 clampRatio 钳到 0.8，右栏约 256px，视口仍是 1280。
  const root = await page.getByTestId('task-page').boundingBox();
  const hb = await page.getByTestId('task-split-handle').boundingBox();
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(root.x + root.width - 1, hb.y + hb.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByTestId('task-page')).toHaveAttribute('data-ratio', '0.8000');

  // 逐张占满一行、纵向排列：width≈容器宽、x 相同、y 递增；顺序仍 ①②③；分隔随纵排切换。
  const boxes = await boxesOf();
  const container = await page.getByTestId('task-round-summary').boundingBox();
  for (let i = 0; i < 3; i += 1) {
    expect(Math.abs(boxes[i].width - container.width)).toBeLessThan(4);
    expect(Math.abs(boxes[i].x - boxes[0].x)).toBeLessThan(2);
    if (i > 0) expect(boxes[i].y).toBeGreaterThanOrEqual(boxes[i - 1].y + boxes[i - 1].height - 1);
  }
  const order = await page.locator('[data-testid="task-kpi"]').evaluateAll(
    (els) => els.map((el) => el.getAttribute('data-kpi')));
  expect(order).toEqual(['newPages', 'completeWorks', 'partialWorks']);
  await expect(kpis.nth(0)).toContainText('新收录图片页');
  await expect(kpis.nth(1)).toContainText('完整收录作品');
  await expect(kpis.nth(1)).toContainText('未知/待核实'); // 缺可信数不填 0，单位与未知语义不丢
  await expect(kpis.nth(2)).toContainText('部分收录作品');
  for (const i of [1, 2]) {
    await expect(kpis.nth(i)).toHaveCSS('border-left-width', '0px');
    await expect(kpis.nth(i)).toHaveCSS('border-top-width', '1px');
  }
});

// 285（M6F-B04）：两栏独立滚动区域都尽量利用 S04 当前可用窗口高度、减少底部无谓留白。
// 阈值依据：分母＝「视口可用高度」（window.innerHeight − dashboard-body 顶部，属视口相对量），
// 比例下限 0.9 能区分「占满」与「固定小框」（小框约 0.2—0.3）；底部留白上限 0.1×视口高。
// 全程用比例/与视口比较，不写死某次运行的像素值，不用 waitForTimeout 凑稳定；失败信息带实际值。
test('285 两栏高度占用：各栏 ≥0.9×S04 可用高度、底部留白 ≤0.1×视口高（比例抗抖动）', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const g = await page.evaluate(() => {
    const rect = (id) => document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect();
    const left = rect('task-list-pane');
    const right = rect('task-detail-pane');
    const body = rect('dashboard-body');
    return {
      vh: window.innerHeight,
      top: body.top,
      lh: left.height, rh: right.height,
      lb: left.bottom, rb: right.bottom,
    };
  });
  const availH = g.vh - g.top; // S04 可用窗口高度（内容区起点→视口底部，与视口比较、非某次观测像素）
  const minH = Math.min(g.lh, g.rh);
  const ratio = minH / availH;
  expect(ratio, `285 两栏高 ${g.lh}/${g.rh}px、可用高 ${availH}px，最小占比 ${ratio.toFixed(3)} 应 ≥0.9（占满而非固定小框）`)
    .toBeGreaterThanOrEqual(0.9);
  const whitespace = g.vh - Math.max(g.lb, g.rb);
  expect(whitespace, `285 底部留白 ${whitespace}px（视口 ${g.vh}px）应 ≤${Math.round(0.1 * g.vh)}px`)
    .toBeLessThanOrEqual(0.1 * g.vh);
});
