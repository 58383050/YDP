# 存量整改 `1.2-9` 二次整改：441/450 在默认并发（7 worker）下稳定绿

- 日期：2026-11-17
- 改动面：`tests/e2e/dashboard/results-kpi.spec.js`（唯一代码文件，324 行 / 18223 B / SHA256 `894c614b…f42a468`）＋本报告
- 判据 = 项目最高要求（五项原文照抄）

## 0. 范围声明

只改 `tests/e2e/dashboard/results-kpi.spec.js` 一个文件。未改产品代码、未改 `tests/e2e/dashboard/_results-payload.js`、未改 `playwright.config.js`（`workers`／`retries`／`timeout` 一字未动）、未改其它 spec 文件；未 `git add`／`commit`／`checkout`／`stash`，未动 `.git/hooks`、`ledger/`、`AGENTS.md`、`HANDOFF.md`。

需单独声明一处（`§2.4`）：同文件 `243-05` 用例的「刷新后一次性读 DOM」改为先等渲染落地。它不是顺手改：不修它，本单验收命令 1（默认并发单文件 10 次全绿）单靠运气（实测该用例 42 次执行红 3 次），属本单必达结果的阻断项。

`test-results/` 是 Playwright 每次开跑自动清空重建的运行产物（未跟踪、非源码），未做其它写入。

## 1. 上一轮遗留失败原文（事实）

默认并发（7 worker）全量跑两次、各红一条，行号为上一轮文件的判定段：

```
Expected: < 1089.3000000044703
Received:   1100.7000000029802      // results-kpi.spec.js:165  expect(assign2.t).toBeLessThan(off.t)
```

即 `on.t ≈ 939.3ms`、`off.t = 1089.3ms`（`off - on = 150.0ms`，窗口没重启、没截短）、`assign2.t = 1100.7ms`：第二次赋值比窗口熄灭晚 11.4ms。驱动在页面内只等 90ms 就派发第二次，150ms 的窗口里只剩 60ms 装「假路由往返 + 二次渲染 + 两个 MutationObserver 回调」，7 路并发时被吃穿。

定性：产品行为正确，错在用例的外壳时间预算；后果是默认命令周期性红，靠「手动降到 4 worker」才绿属掩盖。

## 2. 选的方向与逐行改动

### 2.1 方向：A（缩预算）＋ B（换判据），并去掉一处 IPC

- **A 缩预算**：第二次派发的锚点从「首值渲染后再等 90ms」改为「**首闪起点 + 40ms**」，把 `150 - 40 = 110ms` 留给往返。
- **A 的必要补充**：派发不再由 Node 经 `page.evaluate` 触发，而是**在页面内的首闪回调里直接 `setTimeout(dispatchSecond, 40)`**。实测证明这一步不可省，见 `§2.3`。
- **B 换判据**：删掉 `assign2.t < off.t`（它比的是两个回调的时刻先后，测的是「测试基础设施延迟」），改为三条**结构事实**：
  1. `assign2.flash === true`：第二次赋值的**同一个回调里**高亮仍亮着（同回调取态，不做跨回调时刻比较）；
  2. `lit`（trace 里 `flash` 的**上升沿**计数）`=== 1`：整段只点亮过一次；
  3. 窗口自身：`off - on ∈ [120, 200)`，且 `off - assign2 < 140`（窗口的截止点没有被重新锚到第二次赋值）。
- 保留一条**驱动自检**：`dispatch2At - on.t >= 30`，用页面内同钟差值表示「第二次派发确实发生在首闪之后」，不含假路由往返，挡「立刻派发」。

### 2.2 逐行改前 → 改后

| # | 改前（上一轮 314 行版） | 改后（现行 324 行版） |
|---|---|---|
| 1 | `:96—:97` 注释：以「首闪起点 → 熄灭时刻」实测时长判定重启 | `:104—:105` 注释：判定取三条结构事实（同回调取态／只点亮一次／窗口时长） |
| 2 | `:106—:123` 观察器只 push `{t, flash, text}` | `:106—:130` 观察器先取 `flash`，push 后若为首闪则 `__secondArmed` 置位并 `setTimeout(dispatchSecond, 40)`（`:110—:113` 定义 `dispatchSecond`，`:117—:122` 排定） |
| 3 | `:136—:139` 注释：δ＝`assign2.t - on.t`，留 90ms | `:142—:150` 注释＋派发：锚点＝首闪 + 40ms，页面内触发，Node 只负责首次派发与收响应 |
| 4 | `:142—:150` 页面内 `while (text !== '12,346 页')` 轮询 + `setTimeout(90)` 后派发 | 整段删除（派发已由 `:121` 的页面内定时器完成） |
| 5 | `:154` `const trace = await page.evaluate(() => window.__kpiTrace)` | `:153—:156` 一并取回 `dispatch2At`（页面内同钟） |
| 6 | `:155—:157` 取 `on`／`assign2`／`off` | `:157—:161` 同上，并新增 `lit`＝`flash` 上升沿过滤（`:160—:161` 注释说明「一次回调一批变更」） |
| 7 | `:158—:160` `expect(assign2.t - on.t).toBeGreaterThanOrEqual(80)` | `:165—:168` `expect(dispatch2At - on.t).toBeGreaterThanOrEqual(30)`（δ 改为纯驱动量，10ms 余量） |
| 8 | `:161—:165` 注释＋`expect(assign2.t).toBeLessThan(off.t)` | `:169—:173` `expect(assign2.flash).toBe(true)` ＋ `expect(lit).toHaveLength(1)` |
| 9 | `:166—:167` 注释「若重启则 90+150≈240ms」＋`expect(off.t - on.t).toBeLessThan(200)` | `:176—:177` 同一条上界，改成「窗口时长不得被拉长」 |
| 10 | `:168—:169` 注释＋`expect(off.t - on.t).toBeGreaterThanOrEqual(120)` | `:174—:175` 同一条下界（`>= 120`）＋`:178—:180` 新增 `expect(off.t - assign2.t).toBeLessThan(140)`（窗口不得被重新锚定到第二次赋值） |

### 2.3 为什么派发必须挪进页面内（本轮实测逼出来的）

第一版只做了 A（锚点改首闪 + 40ms，但仍由 Node `page.evaluate` 触发），默认并发 10 次全绿，逐次打印的
δ（`dispatch2At - on.t`）为 `40.4—46.9ms`。

但随后的一次运行出现：

```
Error: 高亮只允许点亮一次（不得被第二次赋值重启）
Expected length: 1   Received length: 2
Received array: [{"flash": true, "t": 1158.8999999985099, "text": "12,346 页"},
                 {"flash": true, "t": 1380.6999999955297, "text": "12,347 页"}]
```

`on = 1158.9ms`、`assign2 = 1380.7ms`，间隔 **221.8ms**。40ms 的间隔设定只占 40ms，多出来的 ≈182ms 全是「Node 把 `page.evaluate` 指令送到页面」那一次 IPC 加假路由往返——指令到得晚，页面才开始计时，于是第二次赋值被推到窗口外，产品按 441 正常重新点亮，于是 `lit = 2`。**同一个病灶（外壳预算）换了个位置。** 把排定放回首闪回调内（`:121`）后，派发前不再有跨进程等待。

### 2.4 必须一并修的同文件 `243-05`（否则验收命令 1 不可达）

事实：`243-05` 在默认并发下也抖。三次单文件 10 次重复共 40 次执行，它红 3 次（另加两次全量各 1 次执行，合计 42 次执行 / 3 次红 ≈ 7%）：

```
Error: expect(received).toContain(expected) // indexOf
Expected substring: "统计范围不足/未知"
Received string:    "范围：当前批次第 1 轮 · 覆盖 45 项画师/来源任务 · 口径：可信去重新增（不含原图下载量／请求次数／缓存使用数） · 来源：Y、P"
   at tests/e2e/dashboard/results-kpi.spec.js:326  expect(empty).toContain('统计范围不足/未知')
```

原因与 441/450 同类，但位置不同：`refreshWith` 只派发 `visibilitychange`、**不等待载荷往返**，紧接着一次性读 `textContent`，满载时读到上一帧旧文案。

改法（对齐同文件 `436/449` 的既有写法：`:73—:75` 先 `await expect(...).toContainText(...)` 再读）：

| 改前（`:315—:320`） | 改后（`:314—:322`） |
|---|---|
| `const empty = await page.getByTestId('batch-kpi').evaluate(...)` 一次性读 | `const meta = page.getByTestId('batch-kpi-meta')`；`await expect(meta, '243-05：空数据不得留空白').toContainText('统计范围不足/未知')`；再 `const empty = (await meta.textContent()).trim()` |
| `expect(empty, '…不得留空白').not.toBe('')`、`expect(empty).toContain('统计范围不足/未知')` | 删除——等待用的 `toContainText` 已同时是这两条断言，不重复表示同一事实 |

覆盖不变：`统计口径未知`、`未知/无参与`、不出现 `0` 三条仍在。

## 3. 验证（原样输出）

环境：Windows / PowerShell / Chromium（`channel: 'chrome'`）/ 测试自启 `node src/server/main.js`（端口 15199）。以下全部在最终字节 `18223 B / SHA256 894c614b…f42a468` 上跑出。

### 3.1 要求 1：单文件 10 次重复，**默认并发 7 worker**

```
PS> npx.cmd playwright test tests/e2e/dashboard/results-kpi.spec.js --repeat-each=10 --reporter=list

Running 110 tests using 7 workers
  ok  29 [chromium] › tests\e2e\dashboard\results-kpi.spec.js:100:1 › 441/450 真实值变化触发 150ms 高亮；窗口内连续更新只换值、不重启窗口 (1.6s)
  ok  31 [chromium] › tests\e2e\dashboard\results-kpi.spec.js:100:1 › 441/450 真实值变化触发 150ms 高亮；窗口内连续更新只换值、不重启窗口 (1.8s)
  ok  32 [chromium] › tests\e2e\dashboard\results-kpi.spec.js:100:1 › 441/450 真实值变化触发 150ms 高亮；窗口内连续更新只换值、不重启窗口 (1.6s)
  ...
  110 passed (2.6m)
```

逐行统计（对完整日志计数）：`ok` = **110**，`x` = **0**，`failed` = 0；`441/450` 出现 10 次、全部 `ok`。

teardown 处置（派单 §5 允许）：用例已全 `ok`、runner 只差末行时，停掉测试用 webServer 一支 —— **pid 48540**；停之前统计 `ok` 110 / `x` 0 / 无 failed，停后打印 `110 passed (2.6m)`。

### 3.2 要求 2：全量套跑，**默认并发 7 worker**

```
PS> npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard --reporter=list

Running 227 tests using 7 workers
  ok  37 [chromium] › tests\e2e\dashboard\results-kpi.spec.js:100:1 › 441/450 真实值变化触发 150ms 高亮；窗口内连续更新只换值、不重启窗口 (1.7s)
  ...
  ok 227 [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 (875ms)

  227 passed (5.6m)
```

逐行统计：`ok` = **227**，`x` = **0**，`failed` = 0。

teardown 处置：`ok` 到 227、`x` 0 时停掉 webServer **pid 10112**；停前统计 `ok` 227 / `x` 0；停后打印 `227 passed (5.6m)`。

### 3.3 要求 3：同命令 `--workers=4`

```
PS> npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard --workers=4 --reporter=list

Running 227 tests using 4 workers
  ok  52 [chromium] › tests\e2e\dashboard\results-kpi.spec.js:100:1 › 441/450 真实值变化触发 150ms 高亮；窗口内连续更新只换值、不重启窗口 (1.0s)
  ...
  ok 227 [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 (826ms)

  227 passed (5.6m)
```

逐行统计：`ok` = **227**，`x` = **0**，`failed` = 0。

teardown 处置：停掉 webServer **pid 44920**；停前统计 `ok` 227 / `x` 0；停后打印 `227 passed (5.6m)`。

### 3.4 `node --test`

```
PS> node --test
✔ 460 吸附停在按钮起始边界（含两端），不越过可滚上限 (2.2127ms)
✔ 462 重显/重进入回首位判定：enter 恒真、reveal 只在反转时真、普通渲染恒假 (0.519ms)
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 19804.3677
```

### 3.5 体积

```
spec_bytes=18223
under20k=True
CODE_COUNT=0
```

## 4. 新判据靠什么挡住三类错误实现（各给数字）

测量基线（最终形态、默认 7 worker、10 次重复逐次打印）：

```
d    = dispatch2At - on.t = 41.0, 41.5, 43.1, 43.1, 43.5, 44.1, 41.0, 41.1, 52.7, 41.0   → 41.0—52.7
a2   = assign2.t - on.t  = 79.7, 78.8, 89.5, 66.3, 98.1, 82.0, 66.1, 54.6, 54.5, 51.3   → 51.3—98.1
win  = off.t - on.t      = 140.3,151.6,155.0,155.2,151.8,147.9,148.1,151.0,150.2,153.1  → 140.3—155.2
tail = off.t - assign2.t = 60.6, 72.8, 65.5, 88.9, 53.7, 65.9, 82.0, 96.4, 95.7, 101.8  → 53.7—101.8
lit  = 1（10/10）
```

1. **立刻派发**（收到值就重设窗口／驱动不留间隔）：`dispatch2At - on.t` ≈ **0—4ms**（`setTimeout(0)` 精度），即便先等一帧 rAF 也只有 **0—16ms**；下界 `>= 30`（`:168`）必红。正确实现实测 41.0—52.7ms，距下界仍有 11.0ms 余量。
2. **重启窗口**（熄灭改在「第二次赋值 + 150ms」）：`off - assign2 = 150.0`，越过 `:180` 的 `< 140` 必红（正确实现实测 53.7—101.8）；同时 `off - on = δ + 150 = 201.3—248.1`，也越过 `:177` 的 `< 200`。第二条覆盖「上界」口径，第一条覆盖 δ 偏小（如 45ms）时上界仍可能漏掉的边界。
3. **窗口被截短**（150 → 20/60/119ms）：`off - on` = **20 / 60 / 119**，均 `< 120`，`:175` 必红（正确实现实测 140.3—155.2，最小余量 20.3ms）。截到 20ms 时 `:170` 也会红——第二次赋值发生在 51.3—98.1ms，那时高亮早已熄灭。
4. **另带一类**（重新点亮：先灭再亮）：`lit` 上升沿 = **2**，`:173` 必红；这同时兜住「第二次赋值落到窗口外、产品按 441 另起一次高亮」——`§2.3` 里那次 221.8ms 的异常正是这样被抓到的。

## 5. 为什么这次不会再把「测试自身的时间预算不足」误当成「产品行为」

1. **判据分层**：**产品事实**＝同回调取态（`assign2.flash`）＋上升沿计数（`lit`）＋窗口时长与截止点（`win`、`tail`）；**驱动事实**＝`dispatch2At - on.t`。时间预算不足只可能落在驱动侧：报错会先带出 `dispatch2At`／`on`／`assign2`／`off` 的原始时间戳与 `assign2.flash`／`lit` 的取值，能直接读出「测试来晚了」还是「产品重启了」。
2. **派发不再跨进程**：排定在首闪回调内（`:121`），派发前没有 IPC。上一版 221.8ms 的失败直接来源就是这一次「等页面收指令」，已随 `§2.3` 的改动消失。
3. **余量有数**：最坏 `a2 = 98.1ms`、窗口 150ms → 51.9ms 余量；`win` 实测 140.3—155.2 落在 `[120, 200)` 中段（两侧余量 20.3ms / 44.8ms）；`tail` 实测 53.7—101.8 距 `< 140` 至少 38.2ms。
4. **失败可辨**：若渲染进程整体停顿 > 110ms，第二次赋值仍可能落到窗口外，此时 `:170`（高亮已灭）与 `:173`（`lit = 2`）会同时红，报错直接给出 `on`／`assign2`／`off` 的时间戳与文本——读一眼就能判「环境停顿」还是「产品重启」。此类红不得靠放宽上界或加 `retries` 解决，须回到驱动预算。

## 6. 五项表态（逐条一句）

1. **功能完整**：441/450 的窗口语义（150ms 高亮、窗口内只换值不重启）已由六条断言落地（`:168`／`:170`／`:173`／`:175`／`:177`／`:180`），证据＝§3.1 `110 passed`（`441/450` 10/10 `ok`）、§3.2 `227 passed`、§3.3 `227 passed`、§3.4 `fail 0`，落点见 §2.2；一并修的 `243-05` 三条未知文案断言全部保留（§2.4）。
2. **模块化**：只改一个 e2e spec，无新增跨模块依赖、无新增 `extends`、无登记外的全局可变状态（`__kpiTrace`／`__dispatch2At`／`__secondArmed` 都是测试页内临时量，随页面销毁；生产代码零改动），单文件 18223 B ≤ 20000 B。
3. **禁止补丁套补丁**：441/450 的窗口判定只有一处权威实现（`:165—:180` 六个断言同一块），旧的 `assign2.t < off.t` 是删除而非并存；没有兼容层、没有旁路。
4. **禁止给不存在的东西加判定**：未新增公开面或调用方；`tail < 140`、`lit === 1` 各对应可复现的错误实现（重启窗口、重新点亮），不是「以后可能」；删掉了因等待断言而重复的两条 243-05 断言。
5. **必须留下良好的修改空间**：窗口语义仍集中在 `:165—:180` 一处、阈值只出现一次；驱动侧只留「锚点 40ms」与「δ 下界 30」两个数，且两者相邻可一起调；未把窗口时长复制到多处。

## 7. 观察（非阻断，未改）

- `src/server/*.json` 两个数据表（`pinyin-table.json` 266981 B、`tag-cn.json` 388749 B）超 20 KB，但不在 pre-commit 钩子的扩展名清单内（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`），`CODE_COUNT=0` 成立。
- 强制停 webServer 后 runner 以非零码退出（Playwright 把 webServer 提前退出记为错误）；用例结论以逐行 `ok/x` 与末行 `N passed` 为准，各次停服时刻的统计已在 §3 逐条记录。
