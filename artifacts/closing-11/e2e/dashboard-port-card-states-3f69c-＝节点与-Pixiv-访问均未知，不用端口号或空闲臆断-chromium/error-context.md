# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard\port-card-states.spec.js >> 226/227/228 双事实并列：无观测＝节点与 Pixiv 访问均未知，不用端口号或空闲臆断
- Location: tests\e2e\dashboard\port-card-states.spec.js:36:1

# Error details

```
Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:15199/#/dashboard
Call log:
  - navigating to "http://127.0.0.1:15199/#/dashboard", waiting until "load"

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - generic [ref=e6]:
    - heading "无法访问此网站" [level=1] [ref=e7]
    - paragraph [ref=e8]:
      - strong [ref=e9]: 127.0.0.1
      - text: 拒绝了我们的连接请求。
    - generic [ref=e10]:
      - paragraph [ref=e11]: 请试试以下办法：
      - list [ref=e12]:
        - listitem [ref=e13]: 检查网络连接
        - listitem [ref=e14]:
          - link "检查代理服务器和防火墙" [ref=e15] [cursor=pointer]:
            - /url: "#buttons"
    - generic [ref=e16]: ERR_CONNECTION_REFUSED
  - generic [ref=e17]:
    - button "重新加载" [ref=e19] [cursor=pointer]
    - button "详情" [ref=e20] [cursor=pointer]
```

# Test source

```ts
  1   | // B04 M3 端口卡「状态与观测呈现」子族（215/219/226—230/234/235/241 的 UI 实跑证据）。
  2   | // 与 port-monitor.spec.js（布局/展开/事件列表）同属端口监控 UI 族，按功能边界独立成文件；
  3   | // 载荷由 _port-payload.js 唯一提供（与 buildPortView 同形），不改产品逻辑。
  4   | import { test, expect } from '../fixtures/proof.js';
  5   | import { installPortRoutes, LONG_ERROR } from './_port-payload.js';
  6   | 
  7   | const BASE = 'http://127.0.0.1:15199';
  8   | const card = (page, port) => page.locator(`[data-testid="port-card"][data-port="${port}"]`);
  9   | 
  10  | test.beforeEach(async ({ page }) => {
  11  |   await installPortRoutes(page);
> 12  |   await page.goto(`${BASE}/#/dashboard`);
      |              ^ Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:15199/#/dashboard
  13  |   await expect(page.getByTestId('port-monitor-page')).toBeVisible();
  14  |   await expect(page.getByTestId('port-card')).toHaveCount(8);
  15  | });
  16  | 
  17  | test('215 请求类型在主卡首层直接可读：有请求证据显真实类别，无证据显未知（不猜端口/空闲）', async ({ page }) => {
  18  |   await expect(card(page, 7911).getByTestId('port-card-request-kind')).toHaveText('请求类型 AJAX 请求');
  19  |   await expect(card(page, 7916).getByTestId('port-card-request-kind')).toContainText('未知／未采集');
  20  |   // 首层即可读：未展开详情
  21  |   await expect(card(page, 7911).getByTestId('port-card-detail')).toHaveCount(0);
  22  | });
  23  | 
  24  | test('219/227 最后更新时间与最后可靠观测时间各自呈现：无观测不显示时间、不代 0', async ({ page }) => {
  25  |   const running = card(page, 7911);
  26  |   await expect(running.getByTestId('port-card-last-update')).toContainText('最后更新');
  27  |   await expect(running.getByTestId('port-card-observed-at')).toContainText('最后可靠观测');
  28  |   await expect(running.getByTestId('port-card-observed-at')).not.toContainText('未知／未采集');
  29  |   // 无观测证据：两项都如实未知，不显示伪造时间
  30  |   const unknown = card(page, 7916);
  31  |   await expect(unknown.getByTestId('port-card-observed-at')).toContainText('未知／未采集');
  32  |   await expect(unknown.getByTestId('port-card-last-update')).toHaveCount(0);
  33  | });
  34  | 
  35  | test('226/227/228 双事实并列：无观测＝节点与 Pixiv 访问均未知，不用端口号或空闲臆断', async ({ page }) => {
  36  |   const dual = card(page, 7916).getByTestId('port-card-status-dual');
  37  |   await expect(dual).toContainText('未知');
  38  |   await expect(dual).not.toContainText('7916');
  39  |   await expect(card(page, 7911).getByTestId('port-card-status-dual')).not.toBeEmpty();
  40  | });
  41  | 
  42  | test('229/230 频率异常只在受影响卡显示，恢复后转「已恢复」', async ({ page }) => {
  43  |   await expect(card(page, 7914).getByTestId('port-card-frequency')).toBeVisible();
  44  |   await expect(card(page, 7914).getByTestId('port-card-frequency-recovered')).toHaveCount(0);
  45  |   await expect(card(page, 7915).getByTestId('port-card-frequency-recovered')).toBeVisible();
  46  |   await expect(card(page, 7915).getByTestId('port-card-frequency')).toHaveCount(0);
  47  |   // 未受影响卡不出现任何频率短句（不扩散异常）
  48  |   await expect(card(page, 7911).getByTestId('port-card-frequency')).toHaveCount(0);
  49  |   await expect(card(page, 7911).getByTestId('port-card-frequency-recovered')).toHaveCount(0);
  50  | });
  51  | 
  52  | test('235 节点身份三态：当前未知 / 最后已知（数据已过期）互不冒充', async ({ page }) => {
  53  |   await expect(card(page, 7911).getByTestId('port-card-node')).toHaveText(/当前节点未知/);
  54  |   await expect(card(page, 7913).getByTestId('port-card-node')).toContainText('node-B');
  55  |   await expect(card(page, 7913).getByTestId('port-card-node')).toContainText('已过期');
  56  |   await expect(card(page, 7913).getByTestId('port-card-stale')).toBeVisible();
  57  | });
  58  | 
  59  | test('234 429 恢复只依据本口事实：7911 显示已恢复＋切换成功，7912 无恢复历史', async ({ page }) => {
  60  |   const recovered = card(page, 7911).getByTestId('port-card-last-429');
  61  |   await expect(recovered).toContainText('已恢复');
  62  |   await expect(recovered).toContainText('节点切换成功');
  63  |   // 切换目标口＝真实事实（与 429 恢复分列显示，不合并成一句）
  64  |   await expect(card(page, 7911).getByTestId('port-card-switch')).toContainText('7912');
  65  |   await expect(card(page, 7912).getByTestId('port-card-last-429')).toHaveCount(0);
  66  | });
  67  | 
  68  | test('221/233 事件默认倒序：相邻两行时间后者不得晚于前者（注入 2 条同形事件，不设空态兜底）', async ({ page }) => {
  69  |   const five = card(page, 7917);
  70  |   await five.getByTestId('port-card-head-7917').click();
  71  |   const rows = five.getByTestId('port-card-detail').getByTestId('port-card-detail-event');
  72  |   // 硬断言事件数：本用例要求 ≥2 条事件真的渲染出来。真实服务无观测行时（events 全 0）
  73  |   // 该用例必须失败——不得用「断言空态」替代倒序义务（m3m4-fix-review-r1.md M3M4-FR-E01）。
  74  |   await expect(rows).toHaveCount(2);
  75  |   const secs = (t) => {
  76  |     const m = /(\d{2}):(\d{2}):(\d{2})/.exec(t ?? '');
  77  |     return m == null ? NaN : Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  78  |   };
  79  |   const times = [];
  80  |   for (let i = 0; i < 2; i += 1) {
  81  |     times.push(secs(await rows.nth(i).getByTestId('port-card-event-time').textContent()));
  82  |   }
  83  |   expect(times.every((n) => Number.isFinite(n))).toBe(true);
  84  |   // 严格递减：两条时间必须不同，否则「后者不晚于前者」对相等值空转。
  85  |   expect(times[0], '首行必须严格晚于次行').toBeGreaterThan(times[1]);
  86  | });
  87  | 
  88  | test('215/220/241 HTTP 5xx 独立成类：窗口、运行累计、筛选三处同一口径', async ({ page }) => {
  89  |   const five = card(page, 7917);
  90  |   await expect(five.getByTestId('port-card-server-error')).toHaveText('失败（5xx） 1');
  91  |   await expect(five.getByTestId('port-card-client-error')).toHaveText('失败（4xx） 0');
  92  |   await five.getByTestId('port-card-head-7917').click();
  93  |   const detail = five.getByTestId('port-card-detail');
  94  |   await expect(detail.getByTestId('port-card-detail-run-5xx')).toHaveText('失败（5xx） 1');
  95  |   const filter = detail.getByTestId('port-card-detail-filter');
  96  |   await expect(filter.locator('option[value="5xx"]')).toHaveText('HTTP 5xx');
  97  |   await filter.selectOption('5xx');
  98  |   const rows = detail.getByTestId('port-card-detail-event');
  99  |   await expect(rows).toHaveCount(1);
  100 |   await expect(rows.first()).toHaveAttribute('data-outcome', '5xx');
  101 |   await expect(rows.first().getByTestId('port-card-event-status')).toHaveText('HTTP 503');
  102 | });
  103 | 
  104 | test('222/246 冷却剩余与最近错误摘要：主卡单行截断、详情保留完整原文，不泄露凭据', async ({ page }) => {
  105 |   const cooling = card(page, 7918);
  106 |   await expect(cooling.getByTestId('port-card-cooldown')).toContainText('冷却剩余 1 分 5 秒');
  107 |   const summary = cooling.getByTestId('port-card-last-error');
  108 |   // 246：主卡摘要单行省略号截断——真实溢出（内容宽 > 可视宽）且样式为 nowrap+ellipsis。
  109 |   const style = await summary.evaluate((el) => {
  110 |     const s = getComputedStyle(el);
  111 |     return {
  112 |       ellipsis: s.textOverflow, overflow: s.overflow, nowrap: s.whiteSpace,
```