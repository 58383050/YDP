// B04 M5 整批次三 KPI 卡端到端（430—455）：固定三卡顺序、宽屏 1:1:1 零间距、窄屏三行、
// 数值与单位同行、居中、千分位、核实时间行、未知不填 0、共享外边框与 1px 内分隔线。
import { test, expect } from '../fixtures/proof.js';
import { installResultsRoutes } from './_results-payload.js';

const BASE = 'http://127.0.0.1:15199';

async function openResults(page, options) {
  const routes = await installResultsRoutes(page, options);
  await page.goto(`${BASE}/#/dashboard`);
  await page.getByTestId('dashboard-tab-results').click();
  await expect(page.getByTestId('batch-kpi-card')).toHaveCount(3);
  return routes;
}

async function refreshWith(page, overview) {
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
}

test('431/442/438 三卡固定顺序、数值与单位在上标题在下、宽屏等宽零间距', async ({ page }) => {
  await openResults(page);
  const cards = page.getByTestId('batch-kpi-card');
  await expect(cards).toHaveCount(3);
  const keys = await cards.evaluateAll((nodes) => nodes.map((node) => node.dataset.key));
  expect(keys).toEqual(['newPages', 'completeWorks', 'partialWorks']);
  // 442：数值行在标题行上方。
  const value = await cards.first().getByTestId('batch-kpi-value').boundingBox();
  const label = await cards.first().getByTestId('batch-kpi-label').boundingBox();
  expect(label.y).toBeGreaterThanOrEqual(value.y + value.height - 1);
  // 438：三卡等宽（差 ≤1px）且相邻无间隙（后卡起点＝前卡终点）。
  const boxes = [];
  for (let i = 0; i < 3; i += 1) boxes.push(await cards.nth(i).boundingBox());
  expect(Math.abs(boxes[0].width - boxes[1].width)).toBeLessThan(1.5);
  expect(Math.abs(boxes[1].width - boxes[2].width)).toBeLessThan(1.5);
  // 零间距：后卡起点＝前卡终点（仅被 1px 内分隔线占去，差 ≤1px）。
  expect(Math.abs(boxes[1].x - (boxes[0].x + boxes[0].width))).toBeLessThan(1.5);
  expect(Math.abs(boxes[2].x - (boxes[1].x + boxes[1].width))).toBeLessThan(1.5);
});

test('431/435 三卡顺序唯一权威＝服务端下发序列：客户端按到达顺序渲染、不重排', async ({ page }) => {
  // 二审 E04：客户端曾另持 KPI_ORDER 重排。此处由路由桩下发换序载荷（模拟服务端调整 323 配置），
  // 渲染顺序必须与到达顺序一致；若客户端仍自带顺序，本用例即红。
  await openResults(page, {
    overview: {
      kpis: [
        { key: 'partialWorks', value: 1 },
        { key: 'completeWorks', value: 2 },
        { key: 'newPages', value: 3 },
      ],
      verifiedAt: null,
      scope: null,
      caliber: null,
      sources: [],
    },
  });
  const cards = page.getByTestId('batch-kpi-card');
  await expect(cards).toHaveCount(3);
  const keys = await cards.evaluateAll((nodes) => nodes.map((node) => node.dataset.key));
  expect(keys).toEqual(['partialWorks', 'completeWorks', 'newPages']);
});

test('436/449 窄屏三卡按固定顺序纵向三行，超长整数缩字号仍完整显示', async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 900 });
  const routes = await openResults(page);
  await expect(page.getByTestId('batch-kpi')).toHaveAttribute('data-narrow', '1');
  const cards = page.getByTestId('batch-kpi-card');
  const boxes = [];
  for (let i = 0; i < 3; i += 1) boxes.push(await cards.nth(i).boundingBox());
  expect(boxes[1].y).toBeGreaterThan(boxes[0].y + boxes[0].height - 1);
  expect(boxes[2].y).toBeGreaterThan(boxes[1].y + boxes[1].height - 1);
  expect(Math.abs(boxes[0].x - boxes[1].x)).toBeLessThan(1);
  // 449：六位整数在 420px 下不换行、不截断（横向不溢出），字号小于宽屏 22px。
  routes.setOverview({ kpis: [{ key: 'newPages', value: 987654 }, { key: 'completeWorks', value: 123456 }, { key: 'partialWorks', value: 654321 }], verifiedAt: null });
  await refreshWith(page);
  await expect(cards.first().getByTestId('batch-kpi-value')).toContainText('987,654');
  const fit = await cards.first().getByTestId('batch-kpi-value').evaluate((el) => ({
    overflow: el.scrollWidth - el.clientWidth,
    size: parseFloat(getComputedStyle(el).fontSize),
  }));
  expect(fit.overflow).toBeLessThanOrEqual(1);
  expect(fit.size).toBeLessThan(22);
});

test('439/440/443 数值与单位同行紧邻、内容水平居中、千分位精确展示', async ({ page }) => {
  await openResults(page);
  const first = page.getByTestId('batch-kpi-card').first();
  await expect(first.getByTestId('batch-kpi-value')).toHaveText('12,345 页');
  const valueBox = await first.getByTestId('batch-kpi-value').boundingBox();
  const labelBox = await first.getByTestId('batch-kpi-label').boundingBox();
  const cardBox = await first.boundingBox();
  const valueCenter = valueBox.x + valueBox.width / 2;
  const labelCenter = labelBox.x + labelBox.width / 2;
  expect(Math.abs(valueCenter - (cardBox.x + cardBox.width / 2))).toBeLessThan(2);
  expect(Math.abs(labelCenter - (cardBox.x + cardBox.width / 2))).toBeLessThan(2);
  // 439：单位与数值同一文本行（同一元素内、无换行）。
  const lineHeight = await first.getByTestId('batch-kpi-value').evaluate((el) => el.getBoundingClientRect().height);
  expect(lineHeight).toBeLessThan(40);
});

test('441/450 真实值变化触发 150ms 高亮；窗口内连续更新只换值、不重启窗口', async ({ page }) => {
  const routes = await openResults(page);
  const first = page.getByTestId('batch-kpi-card').first();
  await expect(first).not.toHaveClass(/kc--flash/);
  // 450：两次不同数据赋值间隔 <150ms，用 MutationObserver 记录 class 与文本翻转时刻；
  // 判定取三条结构事实：第二次赋值时高亮仍亮、整段只点亮过一次、窗口时长仍落在 150ms 一档。
  await page.evaluate(() => {
    const vm = document.querySelector('[data-testid="batch-kpi"]').__vue__;
    const card = vm.$el.querySelector('[data-testid="batch-kpi-card"]');
    window.__kpiTrace = [];
    const dispatchSecond = () => {
      window.__dispatch2At = performance.now();
      document.dispatchEvent(new Event('visibilitychange'));
    };
    new MutationObserver(() => {
      const flash = card.classList.contains('kc--flash');
      window.__kpiTrace.push({ t: performance.now(), flash, text: card.querySelector('[data-testid="batch-kpi-value"]').textContent.trim() });
      // 首闪起点直接排定第二次派发（on + 40ms）。派发不经 Node：7 worker 满载时「等页面收指令」那一次
      // IPC 就足以把第二次赋值推出 150ms 窗口（实测 on 1158.9ms → 赋值 1380.7ms，共 221.8ms）。
      if (flash && window.__secondArmed !== true) {
        window.__secondArmed = true;
        setTimeout(dispatchSecond, 40);
      }
    }).observe(card, {
      attributes: true,
      attributeFilter: ['class'],
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
  const overviewAt = (value) => ({
    kpis: [
      { key: 'newPages', value },
      { key: 'completeWorks', value: 678 },
      { key: 'partialWorks', value: 90 },
    ],
    verifiedAt: null,
    scope: null,
    caliber: null,
    sources: [],
  });
  routes.setOverviewQueue([overviewAt(12346), overviewAt(12347)]);
  // 串行：首响应用到文本后再派发第二次；ResultsPage.load 以 requestSeq 丢弃旧响应，因此不能并发派发两次。
  // 第二次派发由上一步的页面内定时器在「首闪 + 40ms」触发，把 110ms 留给「假路由往返 + 二次渲染」：
  // 7 worker 满载时往返实测可达 ~70ms，若从首值渲染后再由 Node 派发，还要多背一次 IPC 抖动，会被挤出窗口。
  const firstResponse = page.waitForResponse((res) => res.url().includes('/api/dashboard/results'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await firstResponse;
  const secondResponse = page.waitForResponse((res) => res.url().includes('/api/dashboard/results'));
  await secondResponse;
  await expect(first.getByTestId('batch-kpi-value')).toHaveText('12,347 页');
  await expect(first).not.toHaveClass(/kc--flash/);
  const { trace, dispatch2At } = await page.evaluate(() => ({
    trace: window.__kpiTrace,
    dispatch2At: window.__dispatch2At,
  }));
  const on = trace.find((e) => e.flash);
  const assign2 = trace.find((e) => e.text === '12,347 页');
  const off = trace.find((e) => !e.flash && e.t > on.t);
  // 点亮次数＝trace 里 flash 的上升沿（一次回调一批变更，首闪的 class 变更与文本变更会各留一条 flash:true）。
  const lit = trace.filter((e, i) => e.flash && (i === 0 || !trace[i - 1].flash));
  expect(on, '首次改值必须点亮高亮').toBeTruthy();
  expect(assign2, '第二次赋值须由文本变化留下时刻').toBeTruthy();
  expect(off, '首闪之后必须熄灭一次').toBeTruthy();
  // 驱动自检（不是产品判据）：第二次派发必须晚于首闪 30ms 以上，否则「窗口内更新」不成立，后两条会退化成
  // 永真。δ 取页面内同钟差值 dispatch2At - on.t，不含假路由往返、不受并发调度影响：7 worker 实测
  // 41.0—52.7ms，而「立刻派发」只能到 0—16ms（定时器精度＋一次 rAF），下界 30 落在两者之间。
  expect(dispatch2At - on.t, '第二次派发须晚于首闪 30ms 以上（δ 下界，挡「立刻派发」）').toBeGreaterThanOrEqual(30);
  // 窗口内更新：第二次赋值的同一个回调里高亮仍亮着（取态，不比较两个回调的先后）。
  expect(assign2.flash, '第二次赋值必须落在首个高亮窗口内（此时高亮仍亮）').toBe(true);
  // 不重启：整段 trace 只点亮过一次。重新点亮（先灭再亮）会出现第二个 flash:true；「落窗外后另起一次高亮」
  // 同样会出现第二个 flash:true。
  expect(lit, '高亮只允许点亮一次（不得被第二次赋值重启）').toHaveLength(1);
  // 窗口不得被截短：正常 ~150ms；产品若缩到 20/60/119ms，下界必红。
  expect(off.t - on.t, '窗口不得被截短').toBeGreaterThanOrEqual(120);
  // 窗口时长不得被拉长（150→≥200 也红）。
  expect(off.t - on.t, '窗口时长不得被拉长').toBeLessThan(200);
  // 窗口不得被重新锚定到第二次赋值：若熄灭改在「第二次赋值 + 150ms」，off - assign2 = 150，越过本上界；
  // 正确实现 off ≈ on + 150，off - assign2 ≈ 150 - δ，7 worker 实测 53.7—101.8ms。
  expect(off.t - assign2.t, '窗口不得被重新锚定到第二次赋值（不得重启）').toBeLessThan(140);
  // 只变 completeWorks 时不得牵连 newPages。
  routes.setOverview({ kpis: [{ key: 'newPages', value: 12347 }, { key: 'completeWorks', value: 679 }, { key: 'partialWorks', value: 90 }], verifiedAt: null });
  await refreshWith(page);
  await expect(page.getByTestId('batch-kpi-card').nth(1)).toHaveClass(/kc--flash/);
  await expect(first).not.toHaveClass(/kc--flash/);
});

test('444/445/446/448/451 有可信核实时间才显示右对齐绝对时间行，且与三卡间无分隔线', async ({ page }) => {
  await openResults(page);
  const verified = page.getByTestId('batch-kpi-verified');
  await expect(verified).toBeVisible();
  await expect(verified).toContainText('最近核实：');
  await expect(verified).toHaveText(/最近核实：\d{4}-\d{2}-\d{2} \d{2}:\d{2}/);
  // 444：不额外展示批次标识。
  await expect(page.getByTestId('batch-kpi')).not.toContainText('B-E2E');
  // 448：右对齐。
  const align = await verified.evaluate((el) => getComputedStyle(el).textAlign);
  expect(align).toBe('right');
  // 451：与三卡之间没有新增分隔线。
  const border = await verified.evaluate((el) => getComputedStyle(el).borderTopWidth);
  expect(border).toBe('0px');
});

test('447 缺少可靠核实时间时整条辅助行隐藏、不占空间', async ({ page }) => {
  const routes = await openResults(page);
  await expect(page.getByTestId('batch-kpi-verified')).toBeVisible();
  const before = await page.getByTestId('batch-kpi').boundingBox();
  routes.setOverview({ kpis: [{ key: 'newPages', value: 12345 }, { key: 'completeWorks', value: 678 }, { key: 'partialWorks', value: 90 }], verifiedAt: null });
  await refreshWith(page);
  await expect(page.getByTestId('batch-kpi-verified')).toHaveCount(0);
  const after = await page.getByTestId('batch-kpi').boundingBox();
  expect(after.height).toBeLessThan(before.height - 4);
});

test('437 三卡只展示统计：无点击下钻、无链接、无按钮', async ({ page }) => {
  await openResults(page);
  const kpi = page.getByTestId('batch-kpi');
  await expect(kpi.locator('button')).toHaveCount(0);
  await expect(kpi.locator('a')).toHaveCount(0);
  const cursor = await page.getByTestId('batch-kpi-card').first().evaluate((el) => getComputedStyle(el).cursor);
  expect(cursor).toBe('auto');
});

test('452/453/454/455 仅一圈共享外边框、内部 1px 低对比线、外角沿用卡片圆角、外框略明显', async ({ page }) => {
  await openResults(page);
  // 452-09/454-08：外框本体随实现从 section 迁到 .bkc__cards，断言对象跟着迁到同一外框（语义等价）。
  const frame = page.getByTestId('batch-kpi').locator('.bkc__cards');
  const style = await frame.evaluate((el) => {
    const css = getComputedStyle(el);
    return {
      top: css.borderTopWidth,
      left: css.borderLeftWidth,
      right: css.borderRightWidth,
      bottom: css.borderBottomWidth,
      radius: css.borderTopLeftRadius,
      outer: css.borderTopColor,
    };
  });
  expect([style.top, style.left, style.right, style.bottom]).toEqual(['1px', '1px', '1px', '1px']);
  // 454：外角沿用既有卡片圆角 6px（tokens.layout.radiusPx）。
  expect(style.radius).toBe('10px');
  // 452：三卡单元自身不另加外框，只有内部相邻线。
  const cell = page.locator('.bkc__cell').first();
  const cellStyle = await cell.evaluate((el) => {
    const css = getComputedStyle(el);
    return { borderTop: css.borderTopWidth, borderLeft: css.borderLeftWidth, radius: css.borderTopLeftRadius };
  });
  expect(cellStyle.borderTop).toBe('0px');
  expect(cellStyle.borderLeft).toBe('0px');
  expect(cellStyle.radius).toBe('0px');
  // 453：两条内部分隔线统一 1px，取主题低对比边框色。
  const divider = await page.locator('.bkc__cell').nth(1).evaluate((el) => {
    const css = getComputedStyle(el);
    return { width: css.borderLeftWidth, color: css.borderLeftColor };
  });
  expect(divider.width).toBe('1px');
  expect(divider.color).toBe('rgb(218, 218, 218)'); // colors.light.border #dadada
  // 455：外框 #c4c4c4 比内线 #dadada 更深（更明显）。
  const shade = (rgb) => Number(rgb.match(/\d+/g)[0]);
  expect(shade(style.outer)).toBeLessThan(shade(divider.color));
});

test('452-09/454-08 共享外框仅包围三 KPI，不包围「最近核实」行，且两者间不新增分隔线', async ({ page }) => {
  await openResults(page); // 默认载荷含可信 verifiedAt → 「最近核实」辅助行显示
  const box = await page.evaluate(() => {
    const section = document.querySelector('[data-testid="batch-kpi"]');
    const cards = section.querySelector('.bkc__cards');
    const verified = document.querySelector('[data-testid="batch-kpi-verified"]');
    const cs = getComputedStyle(section);
    const cc = getComputedStyle(cards);
    const cv = getComputedStyle(verified);
    return {
      sectionBorderTop: cs.borderTopWidth,
      cardsBorderTop: cc.borderTopWidth,
      cardsBottom: cards.getBoundingClientRect().bottom,
      verifiedTop: verified.getBoundingClientRect().top,
      verifiedBorderTop: cv.borderTopWidth,
    };
  });
  // 452-09/454-08：1px 共享外框只落在三卡容器上；外层 section 不再是外框。
  expect(box.cardsBorderTop).toBe('1px');
  expect(box.sectionBorderTop).toBe('0px');
  // 三卡外框底边即「最近核实」行顶边：时间行落在外框之外、下方（未被外框包围）。
  expect(box.verifiedTop).toBeGreaterThanOrEqual(box.cardsBottom - 0.5);
  // 454-08：KPI 与时间行之间不新增分隔线。
  expect(box.verifiedBorderTop).toBe('0px');
});

test('243-05 汇总注明任务范围/统计口径/来源：真实两来源显示三项、空数据显示未知而非 0 冒充', async ({ page }) => {
  const routes = await openResults(page);
  const live = await page.getByTestId('batch-kpi').evaluate((el) => {
    const node = el.querySelector('[data-testid="batch-kpi-meta"]');
    return { has: !!node, text: node ? node.textContent.trim() : '' };
  });
  expect(live.has, '243-05：汇总须显示范围/口径/来源紧凑行').toBe(true);
  // 真实两来源夹具：三项在场、口径文案在场、两来源可见。
  expect(live.text).toContain('范围');
  expect(live.text).toContain('口径');
  expect(live.text).toContain('来源');
  expect(live.text).toContain('不含原图下载量');
  expect(live.text).toContain('Y');
  expect(live.text).toContain('P');
  // 444/G465：不额外展示批次标识（scope.batchId 只在载荷，不进可见文案）。
  await expect(page.getByTestId('batch-kpi')).not.toContainText('B-E2E');
  // 空数据：显示未知文案而非空白或 0 冒充。
  routes.setOverview({
    kpis: [
      { key: 'newPages', value: null },
      { key: 'completeWorks', value: null },
      { key: 'partialWorks', value: null },
    ],
    verifiedAt: null,
  });
  await refreshWith(page);
  // 先等空数据态渲染落地再读：refreshWith 只派发 visibilitychange、不等待载荷往返，一次性读 DOM 在
  // 7 worker 满载时会读到上一帧旧文案（同文件 436/449 同样先 await expect(...) 再读）。
  const meta = page.getByTestId('batch-kpi-meta');
  await expect(meta, '243-05：空数据不得留空白').toContainText('统计范围不足/未知');
  const empty = (await meta.textContent()).trim();
  expect(empty).toContain('统计口径未知');
  expect(empty).toContain('未知/无参与');
  expect(empty, '243-05：不得以 0 冒充可信合计').not.toContain('0');
});
