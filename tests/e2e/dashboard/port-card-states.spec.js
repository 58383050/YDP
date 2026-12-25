// B04 M3 端口卡「状态与观测呈现」子族（215/219/226—230/234/235/241 的 UI 实跑证据）。
// 与 port-monitor.spec.js（布局/展开/事件列表）同属端口监控 UI 族，按功能边界独立成文件；
// 载荷由 _port-payload.js 唯一提供（与 buildPortView 同形），不改产品逻辑。
import { test, expect } from '../fixtures/proof.js';
import { installPortRoutes, LONG_ERROR } from './_port-payload.js';

const BASE = 'http://127.0.0.1:15199';
const card = (page, port) => page.locator(`[data-testid="port-card"][data-port="${port}"]`);

test.beforeEach(async ({ page }) => {
  await installPortRoutes(page);
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  await expect(page.getByTestId('port-card')).toHaveCount(8);
});

test('215 请求类型在主卡首层直接可读：有请求证据显真实类别，无证据显未知（不猜端口/空闲）', async ({ page }) => {
  await expect(card(page, 7911).getByTestId('port-card-request-kind')).toHaveText('最近请求 目录/详情');
  await expect(card(page, 7916).getByTestId('port-card-request-kind')).toHaveCount(0);
  await expect(card(page, 7911).getByTestId('port-card-inflight')).toContainText('排队 4');
  await expect(card(page, 7911).getByTestId('port-card-latency')).toContainText('平均 50 ms · 最长 80 ms');
  await expect(card(page, 7911).getByTestId('port-card-throughput')).toHaveText('速率 86.1%（161/187）');
  await expect(card(page, 7916).getByTestId('port-card-throughput')).toHaveCount(0);
  // 首层即可读：未展开详情
  await expect(card(page, 7911).getByTestId('port-card-detail')).toHaveCount(0);
});

test('219/227 最后更新时间与最后可靠观测时间各自呈现：无观测不显示时间、不代 0', async ({ page }) => {
  const running = card(page, 7911);
  await expect(running.getByTestId('port-card-last-update')).toContainText('最后更新');
  await expect(running.getByTestId('port-card-observed-at')).toContainText('最后可靠观测');
  await expect(running.getByTestId('port-card-observed-at')).not.toContainText('未知／未采集');
  // 无观测证据：两项都如实未知，不显示伪造时间
  const unknown = card(page, 7916);
  await expect(unknown.getByTestId('port-card-observed-at')).toHaveCount(0);
  await expect(unknown.getByTestId('port-card-last-update')).toHaveCount(0);
});

test('226/227/228 双事实并列：无观测＝节点与 Pixiv 访问均未知，不用端口号或空闲臆断', async ({ page }) => {
  const dual = card(page, 7916).getByTestId('port-card-status-dual');
  await expect(dual).toHaveText('节点待核验 · Pixiv 待核验');
  await expect(dual).not.toContainText('7916');
  await expect(card(page, 7911).getByTestId('port-card-status-dual')).not.toBeEmpty();
});

test('229/230 频率异常只在受影响卡显示，恢复后转「已恢复」', async ({ page }) => {
  await expect(card(page, 7914).getByTestId('port-card-frequency')).toBeVisible();
  await expect(card(page, 7914).getByTestId('port-card-frequency-recovered')).toHaveCount(0);
  await expect(card(page, 7915).getByTestId('port-card-frequency-recovered')).toBeVisible();
  await expect(card(page, 7915).getByTestId('port-card-frequency')).toHaveCount(0);
  // 未受影响卡不出现任何频率短句（不扩散异常）
  await expect(card(page, 7911).getByTestId('port-card-frequency')).toHaveCount(0);
  await expect(card(page, 7911).getByTestId('port-card-frequency-recovered')).toHaveCount(0);
});

test('235 节点身份三态：当前未知 / 最后已知（数据已过期）互不冒充', async ({ page }) => {
  await expect(card(page, 7911).getByTestId('port-card-node')).toHaveText(/当前节点未知/);
  await expect(card(page, 7913).getByTestId('port-card-node')).toContainText('node-B');
  await expect(card(page, 7913).getByTestId('port-card-node')).toContainText('已过期');
  await expect(card(page, 7913).getByTestId('port-card-stale')).toBeVisible();
});

test('234 429 恢复只依据本口事实：7911 显示已恢复＋切换成功，7912 无恢复历史', async ({ page }) => {
  const recovered = card(page, 7911).getByTestId('port-card-last-429');
  await expect(recovered).toContainText('已恢复');
  await expect(recovered).toContainText('节点切换成功');
  // 切换目标口＝真实事实（与 429 恢复分列显示，不合并成一句）
  await expect(card(page, 7911).getByTestId('port-card-switch')).toContainText('7912');
  await expect(card(page, 7912).getByTestId('port-card-last-429')).toHaveCount(0);
});

test('221/233 事件默认倒序：相邻两行时间后者不得晚于前者（注入 2 条同形事件，不设空态兜底）', async ({ page }) => {
  const five = card(page, 7917);
  await five.getByTestId('port-card-head-7917').click();
  const rows = five.getByTestId('port-card-detail').getByTestId('port-card-detail-event');
  // 硬断言事件数：本用例要求 ≥2 条事件真的渲染出来。真实服务无观测行时（events 全 0）
  // 该用例必须失败——不得用「断言空态」替代倒序义务（m3m4-fix-review-r1.md M3M4-FR-E01）。
  await expect(rows).toHaveCount(2);
  const secs = (t) => {
    const m = /(\d{2}):(\d{2}):(\d{2})/.exec(t ?? '');
    return m == null ? NaN : Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  };
  const times = [];
  for (let i = 0; i < 2; i += 1) {
    times.push(secs(await rows.nth(i).getByTestId('port-card-event-time').textContent()));
  }
  expect(times.every((n) => Number.isFinite(n))).toBe(true);
  // 严格递减：两条时间必须不同，否则「后者不晚于前者」对相等值空转。
  expect(times[0], '首行必须严格晚于次行').toBeGreaterThan(times[1]);
});

test('215/220/241 HTTP 5xx 独立成类：窗口、运行累计、筛选三处同一口径', async ({ page }) => {
  const five = card(page, 7917);
  await expect(five.getByTestId('port-card-server-error')).toHaveText('失败（5xx） 1');
  await expect(five.getByTestId('port-card-client-error')).toHaveText('失败（4xx） 0');
  await five.getByTestId('port-card-head-7917').click();
  const detail = five.getByTestId('port-card-detail');
  await expect(detail.getByTestId('port-card-detail-run-5xx')).toHaveText('失败（5xx） 1');
  const filter = detail.getByTestId('port-card-detail-filter');
  await expect(filter.locator('option[value="5xx"]')).toHaveText('HTTP 5xx');
  await filter.selectOption('5xx');
  const rows = detail.getByTestId('port-card-detail-event');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveAttribute('data-outcome', '5xx');
  await expect(rows.first().getByTestId('port-card-event-status')).toHaveText('HTTP 503');
});

test('222/246 冷却剩余与最近错误摘要：主卡单行截断、详情保留完整原文，不泄露凭据', async ({ page }) => {
  const cooling = card(page, 7918);
  await expect(cooling.getByTestId('port-card-cooldown')).toContainText('冷却剩余 1 分 5 秒');
  const summary = cooling.getByTestId('port-card-last-error');
  // 246：主卡摘要单行省略号截断——真实溢出（内容宽 > 可视宽）且样式为 nowrap+ellipsis。
  const style = await summary.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      ellipsis: s.textOverflow, overflow: s.overflow, nowrap: s.whiteSpace,
      scrollWidth: el.scrollWidth, clientWidth: el.clientWidth,
    };
  });
  expect(style.ellipsis).toBe('ellipsis');
  expect(style.overflow).toBe('hidden');
  expect(style.nowrap).toBe('nowrap');
  expect(style.scrollWidth).toBeGreaterThan(style.clientWidth);
  // 摘要文本仍是同一段原文（截断只发生在呈现层，不在渲染时改写/截字符串）。
  await expect(summary).toContainText(LONG_ERROR.slice(0, 40));
  // 详情：同一条错误以完整原文呈现，信息不被摘要截断丢失。
  await cooling.getByTestId('port-card-head-7918').click();
  const detail = cooling.getByTestId('port-card-detail');
  await expect(detail.getByTestId('port-card-event-error')).toHaveText(LONG_ERROR);
  const text = await page.getByTestId('port-monitor-page').textContent();
  for (const banned of ['Cookie:', 'token=', 'Basic ']) expect(text).not.toContain(banned);
});
