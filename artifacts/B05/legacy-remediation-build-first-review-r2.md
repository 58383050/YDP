LEGACY_BUILD_FIRST_REVIEW_INCREMENTAL_R2: PASS/0
# 存量整改施工 · 一审（增量 r2）

日期：2026-11-17；工程：`D:\program files\tools\codeg-YDP`
对象：二审全量 r1 `LEGACY_BUILD_SECOND_REVIEW_FULL: FAIL/2`（`artifacts/B05/legacy-remediation-build-second-review-r1.md`）之后的两轮整改

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

---

## 0. 结论与写入边界

| 项 | 值 |
|---|---|
| 本轮判定 | **PASS/0**（阻断 0） |
| 45 条 | **45/45 CLOSED**：44 条维持 r1 判定；`1.3-17` 本轮由 OPEN 转 **CLOSED** |
| R1（`1.3-17` 登记载体） | 已闭合：登记表（§3.3）、索引（progress §2 第 11 行）、漂移说明三处均指向 `waterfall/domain.js`，与代码 import/实例化逐行相符 |
| R2（全量 e2e 0 failed） | 本次独立重跑 **2 轮**，均 `Running 227 tests using 4 workers` → **227 passed**；另逐份核对作者会话 9 份原样日志（7 绿、第 3/6 轮红），结论与自报一致 |
| gate | `node --test` 1024 / 1023 pass / **0 fail** / 1 skip；四个校验器末行 PASS；`COUNT=0` |
| 唯一写入 | 本报告。未改 `src/`、`tests/`、`ledger/`、`playwright.config.js`，未 `git add/commit/checkout/stash` |
| 运行副产物 | 依派单跑 e2e 时，auto fixture 覆写了 `artifacts/B03/screenshots/*`（运行前 `git status` 即为 M），并生成 untracked `test-results/`；均为测试自带产物，非手工改动，见观察 O-9 |

独立复算（本轮实测）：`ledger/legacy-remediation-plan.md` **100950 B / 869 行 / SHA-256 `ee747fb86e3e693d75c031b815995915a7613b57d78f52a96974ebf296a0c744`**，与 `ledger/legacy-remediation-plan-closeout.md:10` 逐字相同。

---

## 1. I1 改动完备性

### 1.1 改动只落授权面（mtime + 字节闭合双证）

授权面实测（本轮读取）：

| 文件 | 实测 | mtime | 说明 |
|---|---|---|---|
| `ledger/legacy-remediation-plan.md` | 100950 B / 869 行 / `ee747f86…a0c744` | 12:40:39 | 整改 r1 |
| `ledger/legacy-remediation-progress.md` | 4677 B | 12:40:42 | 整改 r1（§2 第 11 行） |
| `ledger/legacy-remediation-plan-closeout.md` | 3876 B / `ECFA1E6D…A670D5` | 12:40:51 | 整改 r1（指纹＋说明行） |
| `playwright.config.js` | 2248 B | 13:15:59 | 整改 r2 |

`ledger/` 下今天只有上述三件在 12:40 被写；其余 ledger 文件的最新 mtime 停在 02:04（二审 r4 方案报告），未被本轮触碰。

**字节闭合（证明 plan 的改动面精确等于声明项，无夹带）**：

```text
100950 − 100557 = +393 B
869 − 867 = +2 行
L441 空行 = 1 B；L442 漂移说明 = 392 B；1 + 392 = 393 B ✔
L435—437 三处 "waterfall/routes.js" → "waterfall/domain.js"，两者同为 19 字符 → 0 B 变化 ✔
```

即：r1 对 plan 的**净**改动＝三条载体同长替换 ＋ 空行 ＋ 漂移说明。（字节只能排除净增/净减；等长替换理论上不可见，故另做全文实读抽查：§3.3 `:429—438` 与 §1.2 相关行已逐行对照代码，未发现第四条改动。）

`git diff --numstat -- playwright.config.js` → `9  0  playwright.config.js`（仅新增 9 行注释＋`workers: 4,`，见 §3.4 原文）。

### 1.2 四处文本彼此一致（`1.3-17` 不再有"调用方＝routes.js"的写法）

| 载体 | 行 | 实读 | 是否把 routes.js 写作调用方 |
|---|---|---|---|
| plan §3.3 三条载体 | `:435` / `:436` / `:437` | `waterfall/domain.js` → `createGates` / `createPriorityResolver` / `createUiPrefs` | 否 |
| plan 表下漂移说明 | `:442` | "由 `waterfall/routes.js` 折回 `waterfall/domain.js`…`routes.js:22` 只消费 `{ domain, reveal }`，不再是调用方" | 否（明确否定） |
| progress §2 第 11 行 | `:34` | `waterfall/domain.js → gates／priority／ui-prefs` 三行（R03 折回） | 否 |
| closeout | `:10` / `:14` | 指纹 `100950 B / 869 行 / ee747f86…`；"r1 只改 §3.3 三条载体路径与一处漂移说明（`waterfall/routes.js` → `waterfall/domain.js`）" | 否（仅作箭头左侧的改前态） |

`rg -n "waterfall/routes\.js" ledger/legacy-remediation-plan.md` 命中三处：`:86`（§1.2 审计时点行）、`:103`（2-11 条目）、`:442`（漂移说明）。其中 `:86` 仍以"装配点登记为 `waterfall/routes.js`（域内装配折回，R03）"描述审计时点事实，未带指向 §3.3 的行内指针 —— 判定见观察 O-1（不阻断）。

### 1.3 closeout 新指纹与实测一致

`ledger/legacy-remediation-plan-closeout.md:10` 的 `100950 B / 869 行 / ee747f86…a0c744` 与本轮 `Get-Item` / `Get-FileHash` / 行分割计数完全一致（行数按 `\n` 分割得 870 段＝869 行）。

### 1.4 `src/`、`tests/` 零新增改动

`git diff HEAD` 对本仓不适用（`src/`、`tests/` 绝大多数文件从未提交，`git status` 会列出自建设期以来的全部 M/??）。改用两侧取证：

1. **mtime 侧**：`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.LastWriteTime -gt '2026-11-17 11:30' }` → **空**；`src/tests` 全树最新文件是 `tests/e2e/dashboard/results-kpi.spec.js`（`2026-11-17 11:22:41`），早于整改 r1（12:40）与 r2（13:15）。
2. **内容侧**：`results-kpi.spec.js` = 18223 B / `894C614BD871087AEC9DCF3C3CF1BA1BAF0D962E267CA877CF2ED91B8F42A468`，与 r1 审阅时看到的同一版本（r1 报告 §2.1 引用的 `:168/:170/:173/:175/:177/:180` 六行逐字仍在，见 §3.1）。

结论：**I1 = 符合**。四处授权文本一致、指纹可复算、改动面经字节闭合证明无夹带、`src/tests` 零改动。

---

## 2. I2 红→绿复现

### 2.1 独立重跑 2 轮（原样命令，不加任何参数）

```powershell
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard
```

第 1 轮（`D:\tmp\e2e-r2-review-a.log`）：

```text
Running 227 tests using 4 workers
  ok   1 [chromium] › tests\e2e\dashboard\port-card-states.spec.js:17:1 › 215 请求类型在主卡首层直接可读：有请求证据显真实类别，无证据显未知（不猜端口/空闲） (1.4s)
  …（此处省略中间 225 条 ok 行；全文件 ok 行计数 = 227，not ok／✘／skipped／flaky／retry = 0）
  ok 227 [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 (888ms)

  227 passed (5.4m)
```

第 2 轮（`D:\tmp\e2e-r2-review-b.log`）：

```text
Running 227 tests using 4 workers
  ok   1 [chromium] › tests\e2e\dashboard\port-card-states.spec.js:17:1 › 215 请求类型在主卡首层直接可读：有请求证据显真实类别，无证据显未知（不猜端口/空闲） (1.7s)
  …（同上，省略中间 ok 行；ok = 227，红/跳过 = 0）
  ok 227 [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 (875ms)

  227 passed (4.6m)
```

两轮均无 `not ok` / `✘` / `skipped` / `flaky` / `retry` 行；`ok` 计数各 227。

**已知 teardown 现象（按派单口径处理）**：用例全绿后 runner 停在 `node src/server/main.js` 未退出。两轮的 webServer PID 分别为 **42672**、**28680**（`netstat -ano | Select-String ":15199"` → LISTENING），停服后 runner 才打印末行；因此命令退出码为 1，**不是用例失败**（停服前统计已确认 227 ok / 0 failed）。

### 2.2 对整改 r2 §3.2「9 轮 7 绿、第 3／6 轮红」的核对

抽样口径：**独立重跑 2 轮**（上节）＋ **逐份读取作者会话留下的 9 份原样日志**（`D:\tmp\e2e-r2-run1…run9.log`，非重跑）。9 份日志的 `ok` 计数与末行：

| 轮 | 日志 | ok | 末行 | 红 |
|---|---|---|---|---|
| 1 | `e2e-r2-run1.log` | 227 | `227 passed (4.6m)` | — |
| 2 | `e2e-r2-run2.log` | 227 | `227 passed (4.7m)` | — |
| 3 | `e2e-r2-run3.log` | 226 | `226 passed (5.1m)` | `waterfall.spec.js:202`（断言 `:209`，`spawnCalls` 收到 `[]`） |
| 4 | `e2e-r2-run4.log` | 227 | `227 passed (5.1m)` | — |
| 5 | `e2e-r2-run5.log` | 227 | `227 passed (5.2m)` | — |
| 6 | `e2e-r2-run6.log` | 226 | `226 passed (5.2m)` | `paging.spec.js:129`（断言 `:152`，`spawnCalls` 收到 `[]`） |
| 7 | `e2e-r2-run7.log` | 227 | `227 passed (5.1m)` | — |
| 8 | `e2e-r2-run8.log` | 227 | `227 passed (5.1m)` | — |
| 9 | `e2e-r2-run9.log` | 227 | `227 passed (5.1m)` | — |

第 3 轮失败原文（`e2e-r2-run3.log`）：

```text
1) [chromium] › tests\e2e\waterfall\waterfall.spec.js:202:1 › 24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩）
Error: expect(received).toEqual(expected) // deep equality
- Expected  - 13
+ Received  +  1
> 209 |   expect(env.spawnCalls).toEqual([
```

第 6 轮失败原文（`e2e-r2-run6.log`）：

```text
1) [chromium] › tests\e2e\waterfall\paging.spec.js:129:1 › 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0）
> 152 |     expect(multi.spawnCalls).toEqual([
```

**判定**：整改 r2 §3.2 自报属实（9 轮、7 绿、第 3/6 轮红），且红点与本轮读到的用例代码逐字对应（`:209`、`:152`）。这是对 **9 份日志**的逐份核对，不是"已验证 9 轮"的重跑。

### 2.3 上一轮失败形态是否真被消除（而不是挪走）

上一轮（默认 7 worker）的失败形态是 `results-kpi.spec.js:100` 的 150ms 前提被打穿。用作者会话的 7 worker 日志核对（`D:\tmp\e2e-r2.log`—`e2e-r5.log`，对应 r2 报告 §1 的第 2—5 轮）：

| 日志 | 轮 | 结果 | 失败点与原文 |
|---|---|---|---|
| `e2e-r2.log` | 2 | `226 passed (5.5m)` | `results-kpi.spec.js:173:40`「高亮只允许点亮一次」；trace 两次点亮 `t=606.8`／`819.8`（Δ213.0 ms） |
| `e2e-r3.log` | 3 | `226 passed (4.6m)` | 同上；trace `t=1604.4`／`1770.5`（Δ166.1 ms） |
| `e2e-r4.log` | 4 | `226 passed (5.9m)` | `results-restart.spec.js:27:29` `TypeError: Cannot read properties of undefined (reading 'page')` |
| `e2e-r5.log` | 5 | `227 passed (5.7m)` | — |

（第 1 轮 12:47:35 的 `227 passed` 只有 `.last-run.json` 自述，未找到独立日志，不计为独立证据。）

机制：Δ213 / Δ166 都 >150，说明"第二次赋值"在 7 并发下真的落到了首闪窗口之外，产品按自己的规则**又亮了一次**（两次点亮都是合法行为），红的是**用例自身的数据投喂前提**（`:143—145` 注释声明 40ms + 110ms 预算）。这不是产品回归，也不是判据被放宽。

本轮的形态：`results-kpi` 在 9 轮 4 并发 ＋ 本轮 2 轮中 **11/11 未再红**；7 并发下暴露的"前提被打穿"形态消失。残余的 2 条红是**另一类**既有测试缺陷（零等待读注入桩），它在 7 并发时也出现过（`results-restart.spec.js:27`，第 4 轮），不是本轮"挪"出来的新形态 —— 归属与欠账见 §5。

### 2.4 没有靠 retries／放宽上界／加硬掩盖

```text
rg -n "^\s*(retries|timeout|workers|fullyParallel|test\.slow)\s*[:=(]?" playwright.config.js
23:   workers: 4,
rg -n "test\.slow|test\.skip|test\.fixme|\.skip\(" tests/e2e/waterfall tests/e2e/dashboard
（无输出，退出码 1）
```

上界 `results-kpi.spec.js:177`（`off.t - on.t < 200`）原样保留，未上调；`workers` 只在 `playwright.config.js:23` 表示一次，命令行不重复传参。

结论：**I2 = 符合**（0 failed 已取得；0 failed 的确定性不足由 §5/观察 O-3 承担，不阻断本单）。

---

## 3. I3 消费端反证：`workers: 4` 是否等于「降低并发掩盖判据缺陷」

### 3.1 断言与阈值一字未改（内容＋时间双证）

| 证 | 实测 |
|---|---|
| 文件 | `tests/e2e/dashboard/results-kpi.spec.js`：18223 B、mtime `2026-11-17 11:22:41`、SHA-256 `894C614BD871087AEC9DCF3C3CF1BA1BAF0D962E267CA877CF2ED91B8F42A468` |
| 时间 | 11:22:41 早于整改 r1（12:40）与 r2（13:15）；两轮整改期间 `src/tests` 无任何文件被写（§1.4） |
| 对照 r1 | r1 报告 §2.1 引用的 `:168`（δ≥30）／`:170`（assign2.flash）／`:173`（上升沿=1）／`:175`（≥120ms）／`:177`（<200ms）／`:180`（off−assign2<140）六行，与当前文件逐字相同 |
| 对照 r2 报告 §5 | 同六条，一条不多、一条不少，阈值未动 |

### 3.2 机制：4 并发下产品把窗口改坏，还会不会红

测量端点全在页面内：`on.t`／`off.t` 都是同一条 `MutationObserver` 回调里的 `performance.now()`（`results-kpi.spec.js:114—116`），不经 Node、不含假路由往返；并发只影响"第二次载荷何时到达"，不影响"窗口长度怎么测"。

| 破坏方式 | 4 并发下结果 | 机制 |
|---|---|---|
| 窗口缩到 20ms | **红** | 第二次赋值在 `on+40ms` 落窗外 → `:170` `assign2.flash=false`；且 `off−on≈20 < 120` → `:175` |
| 缩到 60ms | **红** | `off−on≈60 < 120` → `:175`（余量 60ms） |
| 缩到 119ms | **通常红** | `off−on≈119 < 120` → `:175`；余量只有 31ms，见观察 O-4 |
| 拉长到 ≥200ms | **红** | `:177` `off−on < 200` |
| 改成"从第二次赋值重新计时" | **红** | `off−assign2≈150 ≥ 140` → `:180`；若先灭再亮，`:173` 同时出现第二个上升沿 |
| 干脆不点亮／只换值不亮 | **红** | `:162`／`:170` |

方向性：负载对两个端点只可能"加时"（定时器与 observer 都排在同一条主线程队列），噪声多数把窗口量长 → 撞 `:177`，产生的是**假红**（7 并发的实际形态）；只有在"缩短量恰好被同量加时抵消"的窄带里才可能假绿（余量见 O-4）。`workers: 4` 缩小的是这种加时，不是把判据变松。

### 3.3 `[选择]` 注释与既有 `channel: 'chrome'` 同格式、同性质

```text
// [选择] 用系统已安装的 Chrome（channel: 'chrome'）承载端到端验收，而非下载 Playwright 内置浏览器。
//   理由：本环境已装 Chrome 且无 playwright 浏览器缓存；页面只访问 127.0.0.1 同源，通道与判定无关。
//   替代方案：npx playwright install chromium 下载内置浏览器后去掉本行（验收断言相同）。
//   该 [选择] 是运行形态，不作验收条件。

// [选择] workers: 4 —— 显式固定 e2e 并发为 4，不用 Playwright 默认（核数/2＝7）。
//   事实 1：…（playwright.config.js:16—17）
//   事实 2：…（:18—19）
//   事实 3：…（:20）
//   替代方案：npx playwright test --workers=4 每次手传（会漏进不带参数的 gate 调用，故取配置固定）。
//   该 [选择] 是运行形态，不作验收条件（与上方 channel: 'chrome' 同性质）。
```

同为三段式（理由/事实 → 替代方案 → 免责），同处一个 config 段落，末尾同样显式声明"运行形态，不作验收条件"；workers 条目因要记录三条实测事实而更长，但结构一致。

### 3.4 改动原文

```diff
@@ -12,6 +12,15 @@ export default defineConfig({
+  // [选择] workers: 4 …
+  workers: 4,
   projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
```

**结论：I3 = 符合，不构成"用降低并发掩盖判据缺陷"。** 断言与阈值零改动；4 并发下三类错误实现（立刻派发／重启窗口／窗口被截短）仍被 `:168/:170/:173/:175/:177/:180` 拦住；被消除的是 7 并发造成的**测量假红**。判据余量见 O-4。

---

## 4. I4 增量资格：44 条 CLOSED 是否被本轮改动推翻

前提事实：本轮零 `src/`／`tests/` 改动（§1.4：全树最新 mtime 11:22:41，早于两轮整改），唯一代码面改动是 `playwright.config.js` 的运行参数。按类复核：

| 类 | 编号 | 本轮复核 | 结论 |
|---|---|---|---|
| A（15） | 2-5、2-7、2-8、2-9、2-10、2-11、2-12、3-2、4-2、4-3、4-7、4-8、4-9、4-10、4-11 | "代码没动"仍成立：这些条目所在文件在 11:22 之后零写入；r1 的"本条涉及代码面未被 P5 改动"判定依据（逐点/逐面核对）不因文本与并发改动而变化 | 维持 CLOSED |
| A′（1） | 3-1 | `rename-undo.js` 与 `renamer.js` 未变；`UndoFailure` 仍只在 `rename-undo.js:6` 定义、`renamer.js:8` 导入 | 维持 CLOSED |
| B（12） | 1.1-2…1.1-8、1.3-16、**1.3-17**、4-4、4-5、4-12 | 登记面只改了 §3.3 的三条 `1.3-17` 行（字节闭合已证：净增 +393 B 全部落在漂移说明与空行）；§3.3 余四类行已全文实读并与代码对照（`undo.js:35/:40`、`confirm.js:8`、`repository.js:7/:43`、`danbooru.js:7`、`konachan.js:8`）；§2.1／§2.3 的登记描述的是零改动的代码，本轮无从漂移 | 11 条维持 CLOSED；`1.3-17` 本轮 **CLOSED** |
| B′（4） | 1.3-14、1.3-15、1.3-18、4-13 | 登记未动；`undo.js` 的 `unbindAccount`/`writeBinding` 与 §3.3 `:431/:432` 对应 | 维持 CLOSED |
| C（4） | 1.2-9、1.2-13、4-1、4-6 | 用例/代码文件零改动（`results-kpi.spec.js` 同哈希）；旧写法消失结论不受影响 | 维持 CLOSED |
| D（4） | 1.1-1、1.2-10、1.2-11、1.2-12 | 同上，17 个赋值点与 13 处读取的落点未变 | 维持 CLOSED |
| E（5） | 2-1、2-2、2-3、2-4、2-6 | 拆分面复核见 §4.2，均未回退 | 维持 CLOSED |

### 4.1 `1.3-17` 本轮判定

```text
1.3-17 | 方案判定=B | 实际=符合 | 证据=ledger/legacy-remediation-plan.md:435—437（domain.js 三条边）、:442（漂移说明：routes.js:22 只消费 {domain,reveal}，不再是调用方）、ledger/legacy-remediation-progress.md:34（索引同指 domain.js）；src/server/waterfall/domain.js:6/:7/:8 import、:15/:23/:22 实例化；src/server/waterfall/routes.js:22 只接收 { domain, reveal } | 结论=CLOSED
```

满足二审 R1 的解除判据：唯一有效登记与索引均覆盖 `domain.js` 的真实调用边，并明确旧 `routes.js` 归属不再代表当前事实；未靠改产品代码迁就登记（`src/` 零改动）。

### 4.2 P5 拆分面复核（未回退）

```text
rg -n "UndoFailure" src
src/server/library/rename-undo.js:6:export class UndoFailure extends Error {
src/server/library/renamer.js:8:import { UndoFailure, undoMoves, moveAll } from './rename-undo.js';
（其余命中均为 instanceof/注释）

rg -n "^export" src/server/library/renamer.js
76:export function createRenamer({ repo, pathConfig, fsOps = fs, schedule = (fn) => setTimeout(fn, 0) }) {
（`rg -n "export"` 同样只有这一行 → UndoFailure 在 renamer.js 既不再定义、也不再导出）

rg -n "^import" src/server/attribution/undo.js
3: import { badRequest, notFound, conflict } from '../errors.js';
4: import * as ownership from './ownership.js';
5: import { writeBinding, unbindAccount } from '../identity/binding.js';
（不 import review.js）

rg -n "CHROME_CANDIDATES" src
src/server/platform/accounts/browser.js:2:// CHROME_CANDIDATES 是 launcher 的唯一输入，随实现同文件持有（不形成反向依赖、不复制常量）。
src/server/platform/accounts/browser.js:6:const CHROME_CANDIDATES = [
src/server/platform/accounts/browser.js:14:  const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
（login.js 零命中）
```

结论：**I4 = 符合**；44 条 CLOSED 不被本轮改动推翻，`1.3-17` 本轮判 CLOSED（`§1.2:86` 的陈旧措辞见 O-1，不改变登记义务的交付事实）。

---

## 5. 额外必判一项：两条残余红的归因与处置

### (a) 归因是否成立

**成立。** 链路：

1. 产品侧 `reveal` 是异步请求：`src/web/waterfall/WaterfallPage.vue:357—363` `async reveal(card)` → `await fetch('/api/waterfall/reveal', …)`。
2. 注入桩记录发生在服务端处理请求之后：`tests/e2e/fixtures/waterfall-env.js:66—67`（`const spawnCalls = []`／`spawn = (...args) => spawnCalls.push(args)`）、`:167` 导出。
3. 用例在 `click()` 之后**同步、非重试**地读桩：

```text
tests/e2e/waterfall/waterfall.spec.js:207  await firstCard.getByTestId('card-reveal').click();
tests/e2e/waterfall/waterfall.spec.js:209  expect(env.spawnCalls).toEqual([...]);
tests/e2e/waterfall/paging.spec.js:151       await p1.getByTestId('card-reveal').click();
tests/e2e/waterfall/paging.spec.js:152       expect(multi.spawnCalls).toEqual([...]);
```

`page.click()` 只保证事件已派发；`fetch` 之后的服务端处理、`spawn` 注入、Node 侧数组可见都可能晚于下一行同步 `expect`。日志的 diff 为 `- Expected - 13` / `+ Received + 1`，接收侧只打印 1 行（即 `[]`），正是"请求尚未到达"的形态，而不是"spawn 参数错"。

独立佐证：本轮把两例各跑 10 次（同一 4 并发配置）→ `Running 20 tests using 4 workers` → **`20 passed (3.3m)`**，与作者会话"单跑 20 次 40/40 绿"方向一致。

### (b) 是否构成本次整改的阻断

**不构成。** 两条红的成因在 `tests/`，而本单写入面只授权 `playwright.config.js`（整改 r2）；`tests/` 改动须另派。且产品侧行为正确：两例在隔离重跑 20/20 与两轮全量中均通过，失败日志只有"数组尚未收到"一种形态，从未出现"收到错误的 spawn 参数"这类产品缺陷证据。

### (c) 是否必须立欠账

**必须。** 这是必跑 gate 的确定性缺陷（9 轮里 2 红，约 22%），不立账就等于把"gate 周期性红"留给后续 M 收口。欠账清单（三项，同一缺陷类："点击后同步读注入桩"）：

| # | 文件:行 | 现状 | 建议改法（另派"用例补等待"单） |
|---|---|---|---|
| 1 | `tests/e2e/waterfall/waterfall.spec.js:207—211` | click → 同步 `expect(spawnCalls)` | 改 `await expect.poll(() => env.spawnCalls.length).toBe(1)` 后再比参数，或先 `waitForResponse('/api/waterfall/reveal')` |
| 2 | `tests/e2e/waterfall/paging.spec.js:151—154`（及 `:158—160` 对照段） | 同上 | 同上 |
| 3 | `tests/e2e/dashboard/results-restart.spec.js:26—27`（另 `:13—15`） | DOM 断言后同步读 `routes.requests[0]` | 先 `await expect.poll(() => routes.requests.length).toBeGreaterThan(0)` 再取 `[0]` |

去向：主控另派「e2e 注入桩读等待」整改单（含 3 个文件），单独走一审→二审；不并入本整改单。归属：`@B05` 存量整改收口前的 gate 稳定性欠账。

---

## 6. 观察项（不阻断、不占阻断数）

| # | 观察 | 为什么不阻断 |
|---|---|---|
| **O-1** | `ledger/legacy-remediation-plan.md:86`（§1.2 `1.3-17` 行）仍写"装配点登记为 `waterfall/routes.js`（域内装配折回，R03）"，无行内指针；`rg "审计原件行"` 在 plan 内零命中（该文字只出现在整改 r1 报告的说明里） | §1.2 是审计时点快照（列名"位置（当前实读）"），派单把 r1 授权面限定为 §3.3＋漂移说明＋progress 第 11 行＋closeout，改 §1.2 属越面且会再次改写已过审方案正文；权威登记在 §3.3，`:442` 已声明"本表以 domain.js 为准"，故登记义务已交付。建议下次方案正文化时一并加指针（需重走内容层两审） |
| **O-2** | 指纹在多处留有旧值：`ledger/legacy-remediation-plan.md:11`（"v4 指纹：100557 B / 867 行"）、`ledger/legacy-remediation-progress.md:3`（依据：100557 B / 867 行 / `a02672e6…`）；权威值在 closeout `:10` | 判据载体（closeout）与实际字节一致；这两处不在 r1 授权面内，旧值也不影响任何一条 45 条判定或 gate。属"同一事实多处表示"的历史尾账（第 5 条），建议在主控下一次合法改写 ledger 时同步（给出改后文本：`100950 B / 869 行 / ee747f86…a0c744`） |
| **O-3** | gate 确定性：4 并发下 9 轮 2 红（§2.2），本轮 2 轮绿；红因是测试缺陷（§5a），不是产品 | 派单已定：`tests/` 改动非本单写入面，须另派；两条红均有明确归属与解除判据（§5c），且不推翻任何一条 45 条判定 |
| **O-4** | `:175` 下界 120ms 对"缩到 119ms"只有 31ms 余量：若 `on`/`off` 两次 observer 回调的差速 ≥1ms，119ms 可量成 ≥120ms 而通过；r2 报告 §5"（缩到 20/60/119ms）L175 必红"的措辞对 119ms 偏绝对 | 该六条断言是 P1 阶段既定判据，本轮**一字未改**（I3 已证），不是本次整改引入；20/60ms 缩短、≥200ms 拉长、重锚到第二次赋值仍被硬拦。要消除 31ms 余量只能改用例判据（如 ≥135 或双采样），属另派单，不影响本单"未放宽判据"的结论 |
| **O-5** | `playwright.config.js:20` 写"4 并行为经多轮全量验证的稳定形态"，同会话 9 轮实测为 7/9 绿；`:19` 写"trace 显示产品两次高亮的窗口仍为 ~150ms"，而存盘日志只打印两次点亮的时刻（Δ213.0／Δ166.1）与 `flash` 布尔，未打印窗口长度，该句属推断而非日志直读 | 注释是运行形态经验值，非验收断言；2 条红已归因到测试缺陷并立账（§5c）；"产品无错"的结论有独立支撑（第二次赋值落在窗外时产品另起一次高亮是规则行为，且隔离重跑 20/20）。建议下次触碰该注释时把"稳定形态"改成"较 7 并发显著减少假红"，并把 trace 那句标注为推断 |
| **O-6** | 二审首轮报告 R2（`artifacts/B05/legacy-remediation-build-second-review-r1.md:48`）的解除判据原文含"保持候选字节、auto fixture、断言、**默认 worker 数不变**，重新取得全套 0 failed"；整改 r2 改了 `playwright.config.js`（+9 行）并把默认并发固定为 4，字面上与该句冲突 | 主控的整改 r2 派单已明确授权改 `playwright.config.js`，视为对该句运行形态条款的覆盖；本轮不复述授权、直接验证其**目的**（不以降并发掩盖判据缺陷，§3）：断言不变、噪声多数造成假红（余量见 O-4）、三类错误实现仍被拦。属判断项，须由二审全量在结论中明确认可（建议在收口记录里写明"r2 覆盖 R2 解除判据的运行形态条款"），否则字面条款与交付事实会长期并存 |
| **O-7** | `HANDOFF.md:6` 把 R2 的 EPERM 根因写成"并发写同一 `test-results/.last-run.json` 与截图路径，删 `test-results/` 后消失" | HANDOFF 是主控状态页，不是被审交付物；本轮两轮 e2e 未复现 EPERM（截图正常覆写、`test-results/` 正常生成），"写入障碍已不存在"这一**结果**成立；但"根因＝并发写"这一**因果**本轮未独立验证，故只作观察，不建议据此写死结论 |
| **O-8** | 整改 r1 报告 §1.3 的 rg 回执把 `L86` 括注为"1.3-17 审计原件行（…现行归属以 §3.3 为准）"，看上去像 plan 内已有该标注；实读 plan `:86` 无此文字 | 报告是索引用文本、不作证据（派单口径），且其结论（§1.2 保留审计时点事实）与实读一致；只是排版容易被误读为"文件里已写"。不影响 I1 的四处一致性判定 |
| **O-9** | 跑 e2e 会覆写 `artifacts/B03/screenshots/*`（tracked）并生成 untracked `test-results/` | auto fixture 的既有设计（`tests/e2e/fixtures/proof.js`），派单要求的 gate 必然触发；运行前这些 PNG 已是 M 状态，本轮未手工编辑、未 add/commit。提醒主控在收口提交时区分"测试产物"与"产品改动" |
| **O-10** | `results-kpi.spec.js` 的注释仍多处写"7 worker"（`:117/:145/:166/:179/:316`） | 这些是历史实测值，用于解释用例为何用页面内派发与先 `await expect` 再读；数值本身不构成断言，也不影响 4 并发下的判定。纯措辞，随下次触碰该文件时更新即可 |

---

## 7. 本轮命令与原始输出（汇总）

```text
# 1) 全量 e2e ×2（不加 --workers；日志 D:\tmp\e2e-r2-review-a.log / -b.log）
Running 227 tests using 4 workers       → 227 passed (5.4m)   [teardown 卡住，停 webServer PID 42672]
Running 227 tests using 4 workers       → 227 passed (4.6m)   [teardown 卡住，停 webServer PID 28680]

# 2) 两例隔离 10 次
Running 20 tests using 4 workers        → 20 passed (3.3m)

# 3) 单测/集成
ℹ tests 1024
ℹ pass 1023
ℹ fail 0
ℹ skipped 1

# 4) 四校验器末行
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
统计：未实现 41 / 已实现 66 / 待依赖 15 / （待填） 30 / 不涉及 1
PASS BATCH-TABLE B05
PASS ZERO-READER keys=971

# 5) 体积
COUNT=0        （最大文件 tests/e2e/waterfall/waterfall.spec.js = 19914 B）

# 6) 指纹
ledger/legacy-remediation-plan.md      100950 B / 869 行 / ee747fb86e3e693d75c031b815995915a7613b57d78f52a96974ebf296a0c744
ledger/legacy-remediation-plan-closeout.md  3876 B / ECFA1E6DCA43B055C321E872ED9570E80DAFFE1490107B788961C6E75AA670D5
tests/e2e/dashboard/results-kpi.spec.js     18223 B / 894C614BD871087AEC9DCF3C3CF1BA1BAF0D962E267CA877CF2ED91B8F42A468 / mtime 11:22:41
playwright.config.js                    2248 B / 6B56B356C910682C243A8105399D7DDBFC98EAADB07C6DB62BEADF702E2EE7A9 / mtime 13:15:59
```

**最终判定：PASS/0。** 阻断项无；观察项 10 条（O-1—O-10）均不阻断，其中 O-2（指纹尾账）、O-3（3 个用例补等待）、O-6（运行形态条款覆盖需二审认可）需在收口记录中显式承接。
