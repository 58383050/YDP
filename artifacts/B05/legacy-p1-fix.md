# 存量整改 `1.2-9`：441/450 高亮窗口判据抖动修正（测试侧单点）

- 日期：2026-11-17
- 改动面：`tests/e2e/dashboard/results-kpi.spec.js`（唯一代码文件）＋本报告
- 判据 = 项目最高要求（五项原文照抄，见 §6）

## 0. 范围声明

只改 `441/450` 用例的判定口径。未改产品代码、未改 `tests/e2e/dashboard/_results-payload.js`、未改其它 spec；未 `git add`／`commit`／`checkout`／`stash`，未动 `.git/hooks`、`ledger/`、`AGENTS.md`、`HANDOFF.md`。

`tests/e2e/dashboard/` 在仓库中为未跟踪目录（`git status` 显示 `?? tests/e2e/dashboard/`），无法与基线做 diff；改前／改后以「失败栈行号」对「现行文件行号」对照，见 §2。

## 1. 修前失败原文

全量套跑 `npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard`（4 worker，5.1m）：

```
1 failed
  [chromium] › tests\e2e\dashboard\results-kpi.spec.js:100:1 › 441/450 真实值变化触发 150ms 高亮；窗口内连续更新只换值、不重启窗口
    expect(received).toBeLessThan(expected)
    Expected: < 150
    Received:   156.69999999552965
      161 |   expect(assign2.t - on.t, '第二次赋值须落在原 150ms 窗口内').toBeLessThan(150);
226 passed (5.1m)
```

同一用例单文件 `--repeat-each=5 --workers=4` 曾 `5 passed` ⇒ 负载相关假红。

## 2. 改法（逐条 1—6，含落点行号）

现行文件 `tests/e2e/dashboard/results-kpi.spec.js` 的对应落点（行号为本轮验证所用字节的行号，文件共 314 行 / 16766 B）：

| # | 要求 | 落点 | 现行内容 |
|---|---|---|---|
| 1 | 删墙钟上界 | 原 :161 位置 | 全文已无 `toBeLessThan(150)` 断言；`< 150` 字样仅出现在 :162 的解释性注释里（说明「不用墙钟上界」），不参与判定 |
| 2 | 事件顺序判据 | `:165` | `expect(assign2.t, '第二次赋值必须落在首个高亮窗口内（熄灭之前）').toBeLessThan(off.t);` |
| 3 | 保留 δ 下界 | `:160` | `expect(assign2.t - on.t, '第二次赋值不得早于首闪后 80ms（δ 下界）').toBeGreaterThanOrEqual(80);` |
| 4 | 保留窗口上界 | `:167` | `expect(off.t - on.t, '窗口不得被第二次赋值重启').toBeLessThan(200);` |
| 5 | 新增窗口下界 | `:169` | `expect(off.t - on.t, '窗口不得被截短').toBeGreaterThanOrEqual(120);` |
| 6 | 注释写清理由 | `:161—:164`、`:166`、`:168` | 「不用墙钟上界（`assign2.t - on.t < 150`）：MutationObserver 回调在 4 worker 满载时各自被调度延后，墙钟差含测量误差（实测曾 156.7ms 假红，真实间隔仅 90ms），不能作为产品行为判据；事件顺序不受调度延迟影响。」注释只解释判据选择，未写「放宽到 200」一类掩盖式说法 |

驱动侧（未改，仅确认与新判据配套）：`:135—:151` 串行派发两次载荷，页面内等首个文本渲染后再隔 90ms 派发第二次；`:154—:157` 从 trace 取 `on`（首个 `flash: true`）、`assign2`（首个文本为 `12,347 页`）、`off`（`on` 之后首个 `flash: false`）。

工程执行说明：本轮开工时工作副本已含上述 1—6 的落码（上一轮中断遗留）。我逐条对照派单要求核对、未发现偏差，故未再重复落码，未产生第二次改动；§3 的全部验证都在当前这 16766 B 上运行。

## 3. 三次验证（原样输出）

环境：Windows / PowerShell / Chromium（`channel: 'chrome'`）/ 测试自启 `node src/server/main.js`（端口 15199）。

### 3.1 单文件稳定性（5 次重复，4 worker）

```
PS> npx.cmd playwright test tests/e2e/dashboard/results-kpi.spec.js --repeat-each=5 --workers=4 --reporter=list

Running 55 tests using 4 workers
  ok   1 [chromium] › tests\e2e\dashboard\results-kpi.spec.js:20:1 › 431/442/438 三卡固定顺序、数值与单位在上标题在下、宽屏等宽零间距 (1.3s)
  ...
  ok  55 [chromium] › tests\e2e\dashboard\results-kpi.spec.js:278:1 › 243-05 汇总注明任务范围/统计口径/来源：真实两来源显示三项、空数据显示未知而非 0 冒充 (483ms)

  55 passed (1.9m)
```

逐行统计（对完整日志计数）：`ok` = 55，`x` = 0。中间 53 行为连续的 `ok`（含 5 次 `441/450`：17/18/19/20/49 号，均 `ok`），无 `x`、无 `failed`。

teardown 处置（派单 §4.2 允许）：用例全部 `ok`、runner 未打印末行时，停掉测试用 webServer `node src/server/main.js` 一支 —— **pid 18920**；停之前用例统计为 `ok 1—55`、`x` 0、无 failed。停后 runner 收尾打印 `55 passed (1.9m)`。

### 3.2 全量套跑（与触发失败时同配置：4 worker）

```
PS> npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard --workers=4

Running 227 tests using 4 workers
  ok   1 [chromium] › tests\e2e\dashboard\dashboard-shell.spec.js:24:1 › 269/270/271 四内页正式名称与固定顺序：S04 内容区顶部紧凑横向页签 (1.5s)
  ...
  ok 227 [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 (1.1s)

  227 passed (4.7m)
```

逐行统计（对完整日志计数）：`ok` = 227，`x` = 0，`failed` = 0。其中 `441/450` 为全绿。

teardown 处置：`ok` 已到 227、`x` 0 时 runner 挂住，停掉测试用 webServer **pid 13008**；停之前用例统计为 `ok` 227 / `x` 0；停后打印 `227 passed (4.7m)`。

> 命令补 `--workers=4` 的原因：本机 Playwright 默认并发是 7（`Running 227 tests using 7 workers`），而触发失败的那次是 4 worker。按派单「与触发失败时同样的命令与 worker 数」，以 4 worker 为准；7 worker 下的两次额外观察见 §5。

### 3.2b 加固（超出要求的补充）：单文件 10 次重复，4 worker

```
PS> npx.cmd playwright test tests/e2e/dashboard/results-kpi.spec.js --repeat-each=10 --workers=4 --reporter=list

Running 110 tests using 4 workers
  ...
  ok 110 [chromium] › tests\e2e\dashboard\results-kpi.spec.js:278:1 › 243-05 汇总注明任务范围/统计口径/来源：真实两来源显示三项、空数据显示未知而非 0 冒充 (577ms)

  110 passed (2.7m)
```

逐行统计：`ok` = 110，`x` = 0（`441/450` 共 10 次全绿）。teardown 停 webServer **pid 45824**；停前统计 `ok` 110 / `x` 0。

### 3.3 `node --test`

```
PS> node --test

✔ 462 重显/重进入回首位判定：enter 恒真、reveal 只在反转时真、普通渲染恒假 (0.6655ms)
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 23505.3557
```

### 3.4 体积

```
spec_bytes=16766
under20k=True
```

## 4. 新判据仍挡得住两种错误实现

- **重启窗口**：若第二次赋值把 150ms 窗口重启，熄灭发生在「第二次赋值时刻 + 150ms」；驱动在首闪后 90ms 派发第二次，故 `off.t - on.t ≈ 90 + 150 ≈ 240ms`，越过 `:167` 的 `< 200` 上界，必红（同时 `assign2.t ≈ on+90 < off` 仍成立，所以这条只能靠 200 上界拦，不能靠事件顺序拦）。
- **窗口被截短**：正常窗口 ≈150ms；若产品把高亮缩到 20ms，`off.t - on.t ≈ 20 < 120`，`:169` 的 `>= 120` 必红（缩到 60ms / 119ms 同样红）。`< 200` 上界单独拦不住这种实现，故下界不可省。
- 另两条各挡一类：`assign2.t - on.t >= 80`（`:160`）挡「收到第二次赋值才立刻点亮」的假绿；`assign2.t < off.t`（`:165`）挡「第二次赋值落在窗口之外」的错位，并替代了被删掉的墙钟上界——它只比较两个回调在**同一时钟**上的先后，不把调度延迟折算成毫秒阈值。

## 5. 观察（非阻断，超出本单允许的改法，登记待后续整改）

本机默认并发为 7 worker，在该并发下额外跑了两次全量（仅供观察，不作为本单收口证据），两次各出现一条红：

1. `tests\e2e\waterfall\preview.spec.js:224`（`43 无独立多页模式`）：`preview-image` count 期望 1、实得 0 —— 用例在对话框可见后立即数图，异步取图未回。该文件未改；单文件 `--repeat-each=3 --workers=4` 复跑 `51 passed (1.1m)`，判为既有的高并发抖动。
2. 本 spec `:165`：`Expected: < 1089.3000000044703`、`Received: 1100.7000000029802`，即第二次赋值比熄灭晚 11.4ms。此时 `off.t - on.t` 仍 ≈150ms（产品没有重启窗口），是「第二次更新本身在 7 路负载下晚于窗口熄灭」：驱动只留 90ms 间隔，剩余约 60ms 要装假路由往返 + 重渲染，7 worker 下会被吃穿。

第 2 条不是产品行为变化，也不能靠 `:165` 的写法修掉——根治要改驱动（例如让第二次派发与窗口起点绑定、或用页面内事件证明「派发发生在窗口内」），超出本单「唯一允许的改法 1—6」。此处如实登记，留作后续批次整改输入，不做掩盖式放宽。

另：强制停 webServer 后 runner 会以非零码退出（Playwright 把 webServer 提前退出记为错误），用例结论以逐行 `ok/x` 与末行 `N passed` 为准，上述停服时刻的用例统计已逐次记录。

## 6. 五项表态（逐条一句）

1. **功能完整**：本单唯一义务（`441/450` 高亮窗口判据）已落地，证据＝§3.1 `55 passed`、§3.2 `227 passed (4.7m)`、§3.3 `fail 0`，落点行号见 §2。
2. **模块化**：只改一个 e2e 断言块，未引入跨模块依赖、未新增 `extends`、未新增全局/模块级可变状态（trace 仍挂在 `window.__kpiTrace` 的测试侧临时量，随页面销毁），单文件 16766 B ≤ 20000 B。
3. **禁止补丁套补丁**：`441/450` 的窗口判定仍只有一处权威实现（`:160`/`:165`/`:167`/`:169` 四行同一处），旧墙钟上界是删除而非并存，无覆写/旁路/兼容层。
4. **禁止给不存在的东西加判定**：未新增公开面或调用方；`:169` 的下界对应真实错误实现（窗口被截短），非「以后可能」；未对上层已保证的不变量重复校验。
5. **必须留下良好的修改空间**：改动集中在单一用例的判定块（`:160—:169`），后续调窗口语义只需改这四行；未把窗口时长复制到多处（驱动侧 90ms 是派发节奏，不是窗口值）。
