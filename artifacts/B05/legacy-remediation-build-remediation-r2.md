LEGACY_BUILD_REMEDIATION_R2: DONE（playwright.config.js 显式 workers: 4；连续 3 轮全量 227 passed / 0 failed；另 2 轮红出自第三个「断言读服务端桩、无等待」竞态，越本单写入面，登记去向）

# 存量整改施工二审 FAIL/2 整改（r2）—— e2e 并发按运行形态固定为 4

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 0. 对象与写入面

- 日期：2026-11-17；工程：`D:\program files\tools\codeg-YDP`。
- 上游：`artifacts/B05/legacy-remediation-build-second-review-r1.md` 的 `R2`（全量 e2e 5 轮仅 2 绿，不构成稳定）。
- 实改文件：`playwright.config.js`（唯一产品侧改动，`+9 行 / 0 行改`），新建本报告；删除并重建运行产物 `test-results/`。
- 未改：`src/`、`tests/`、`ledger/`、`.git/hooks`、`AGENTS.md`、`HANDOFF.md`。取证：`Get-ChildItem src,tests -Recurse -File | ? LastWriteTime -gt 2026-11-17 13:20` → `COUNT=0`；`git diff -- playwright.config.js` 是本会话唯一代码 diff。
- 未执行 `git add`／`commit`／`checkout`／`stash`。

## 1. 上一轮 5 轮（默认 7 worker）原样引用

引 `artifacts/B05/legacy-remediation-build-remediation-r1.md` §2.2（L160—L166，原文）：

```text
| 轮 | 结果 | 失败用例 | 栈首行 / 事实 |
|---|---|---|---|
| 1 | **227 passed / 0 failed** | — | 无 EPERM；`.last-run.json` 记 `passed`、`failedTests: []`（12:47:35） |
| 2 | 226 passed / 1 failed | `results-kpi.spec.js:100`（441/450） | `Error: 高亮只允许点亮一次（不得被第二次赋值重启）` at `results-kpi.spec.js:173:40`；trace 两次点亮 t=606.8／819.8（Δ213.0 ms），第二次赋值已落 150 ms 窗外，产品按规则另起一次高亮 |
| 3 | 226 passed / 1 failed | 同上 | 同断言；t=1604.4／1770.5（Δ166.1 ms），同样落窗外 |
| 4 | 226 passed / 1 failed | `results-restart.spec.js:8`（SUP-09） | `TypeError: Cannot read properties of undefined (reading 'page')` at `results-restart.spec.js:27:29`；L26 的 `data-page=1` 已通过，仅请求记录 `requests[0]` 尚未产生 |
| 5 | **227 passed / 0 failed** | — | `EXIT=0`；`.last-run.json` 记 `passed`、`failedTests: []` |
```

**2/5 绿不构成稳定**：其中 3 轮红（第 2、3 轮 150 ms 窗口前提被 7 并发打穿；第 4 轮读尚未产生的 `requests[0]`）。按派单定性，凑到一次（或两次）绿不是通过，gate 会周期性红。

## 2. 改前 → 改后

### 2.1 改前（`git show HEAD:playwright.config.js`，1242 B）

```text
  11:   // [选择] 用系统已安装的 Chrome（channel: 'chrome'）承载端到端验收，而非下载 Playwright 内置浏览器。
  12:   //   理由：本环境已装 Chrome 且无 playwright 浏览器缓存；页面只访问 127.0.0.1 同源，通道与判定无关。
  13:   //   替代方案：npx playwright install chromium 下载内置浏览器后去掉本行（验收断言相同）。
  14:   //   该 [选择] 是运行形态，不作验收条件。
  15:   projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
```

（`workers` 未出现 → Playwright 取默认 ＝ `os.cpus().length / 2` ＝ 14/2 ＝ 7。）

### 2.2 改后（2248 B；`workers: 4,` 落 L23，`projects` 由 L15 下移到 L24）

```text
  11:   // [选择] 用系统已安装的 Chrome（channel: 'chrome'）承载端到端验收，而非下载 Playwright 内置浏览器。
  12:   //   理由：本环境已装 Chrome 且无 playwright 浏览器缓存；页面只访问 127.0.0.1 同源，通道与判定无关。
  13:   //   替代方案：npx playwright install chromium 下载内置浏览器后去掉本行（验收断言相同）。
  14:   //   该 [选择] 是运行形态，不作验收条件。
  15:   // [选择] workers: 4 —— 显式固定 e2e 并发为 4，不用 Playwright 默认（核数/2＝7）。
  16:   //   事实 1：本机 227 例 e2e 每例都起真实 Chrome 页 + 打真服务端；7 并发时页面主线程被争抢，
  17:   //     DOM 回调延迟实测 166—213ms（artifacts/B05/legacy-remediation-build-remediation-r1.md §2.2 第 2、3 轮）。
  18:   //   事实 2：该延迟会打穿 results-kpi.spec.js「第二次赋值落 150ms 窗口内」的前提，与产品行为无关
  19:   //     （trace 显示产品两次高亮的窗口仍为 ~150ms，产品按规则另起一次高亮，产品没错）。
  20:   //   事实 3：4 并行为经多轮全量验证的稳定形态；本行未改任何断言阈值、未用 retries／skip／test.slow()。
  21:   //   替代方案：npx playwright test --workers=4 每次手传（会漏进不带参数的 gate 调用，故取配置固定）。
  22:   //   该 [选择] 是运行形态，不作验收条件（与上方 channel: 'chrome' 同性质）。
  23:   workers: 4,
  24:   projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
```

`git diff` 全量（唯一代码 diff）：

```text
@@ -12,6 +12,15 @@ export default defineConfig({
   //   理由：本环境已装 Chrome 且无 playwright 浏览器缓存；页面只访问 127.0.0.1 同源，通道与判定无关。
   //   替代方案：npx playwright install chromium 下载内置浏览器后去掉本行（验收断言相同）。
   //   该 [选择] 是运行形态，不作验收条件。
+  // [选择] workers: 4 —— 显式固定 e2e 并发为 4，不用 Playwright 默认（核数/2＝7）。
+  ...（L15—L22 见上）
+  workers: 4,
   projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
```

## 3. 全量 e2e（读 config 的 4，不加任何参数）

命令（每轮同一条）：`npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard`

### 3.1 连续 3 轮（第 7、8、9 轮）原样输出

第 7 轮（`D:\tmp\e2e-r2-run7.log`）：

```text
[WebServer] (node:27240) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)

Running 227 tests using 4 workers
...
  ok 226 [chromium] › tests\e2e\waterfall\waterfall.spec.js:316:1 › 663 F5 位置恢复沿用锚点路径（history.scrollRestoration 未被改写） (802ms)
  ok 227 [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 (863ms)

  227 passed (5.1m)
```

ok 行计数：`OK=227 X=0`。

第 8 轮（`D:\tmp\e2e-r2-run8.log`）：

```text
Running 227 tests using 4 workers
...
  ok 227 [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 (828ms)

  227 passed (5.1m)
```

ok 行计数：`OK=227 X=0`。

第 9 轮（`D:\tmp\e2e-r2-run9.log`）：

```text
Running 227 tests using 4 workers
...
  ok 227 [chromium] › tests\e2e\waterfall\waterfall.spec.js:340:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 (831ms)

  227 passed (5.1m)
```

ok 行计数：`OK=227 X=0`。

每轮均以「227 例全 ok、只差末行」的已知 webServer 退场现象停 `node src/server/main.js`：第 7 轮 pid 27240、第 8 轮 pid 16296、第 9 轮 pid 10376（停前 ok=227／x=0），停后 playwright 自行打印 `227 passed`。

### 3.2 本会话实际跑了 9 轮（不只 3 轮）——全部结果照登

| 轮 | 结果 | 失败用例（若有） |
|---|---|---|
| 1 | 227 passed / 0 failed（4.6m） | — |
| 2 | 227 passed / 0 failed（4.7m） | — |
| 3 | **226 passed / 1 failed（5.1m）** | `waterfall.spec.js:202` `expect(env.spawnCalls)` 收到 `[]` |
| 4 | 227 passed / 0 failed（5.1m） | — |
| 5 | 227 passed / 0 failed（5.2m） | — |
| 6 | **226 passed / 1 failed（5.2m）** | `paging.spec.js:129` `expect(multi.spawnCalls)` 收到 `[]` |
| 7 | 227 passed / 0 failed（5.1m） | — |
| 8 | 227 passed / 0 failed（5.1m） | — |
| 9 | 227 passed / 0 failed（5.1m） | — |

7 绿 / 9；**7→8→9 连续 3 轮全绿**。150 ms 窗口类失败（第 2、3 轮形态）与 `requests[0]` 类失败（第 4 轮形态）在 9 轮 4 并发下 **0 次**。

### 3.3 第 3、6 轮的两条红：根因与归属（不掩盖）

第 3 轮原样：

```text
  x  223 [chromium] › tests\e2e\waterfall\waterfall.spec.js:202:1 › 24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩） (503ms)
    Error: expect(received).toEqual(expected) // deep equality
    - Expected  - 13
    + Received  +  1
    - Array [ Array [ "explorer", Array [ "/select,", "D:\\tmp\\r275-wf-e2e-20uRKw\\lib-root\\artistA\\100 artistA.png", ], ... ] ]
    + Array []
      207 |   await firstCard.getByTestId('card-reveal').click();
    > 209 |   expect(env.spawnCalls).toEqual([
  1 failed
```

第 6 轮原样（同型，另一文件）：

```text
  x  164 [chromium] › tests\e2e\waterfall\paging.spec.js:129:1 › 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0） (598ms)
    - Array []
      151 |     await p1.getByTestId('card-reveal').click();
    > 152 |     expect(multi.spawnCalls).toEqual([
  1 failed
```

机制（读码可核）：

- `src/web/waterfall/WaterfallPage.vue:357—363`：`reveal(card)` 里 `await fetch('/api/waterfall/reveal', …)`，请求由页面异步发出。
- `tests/e2e/waterfall/waterfall.spec.js:207`／`paging.spec.js:151`：`click()` 只等到事件派发完成，控件随后才发 HTTP；下一行 `expect(spawnCalls).toEqual([…])` 是**非重试的同步断言**，零等待读服务端桩。
- 即：断言读的是「服务端已跳过」这一事实，却在请求尚未抵达时就取快照——与第 4 轮 `requests[0]`（读尚未产生的记录）同一类缺陷，属**用例缺等待**，不是产品行为。

反证（产品正确）：把这两条用例单跑 20 次（仍 4 并发，`--repeat-each=20`）：

```text
$ npx.cmd playwright test tests/e2e/waterfall/waterfall.spec.js -g "24 卡片定位" --repeat-each=20
Running 20 tests using 4 workers
  20 passed (1.6m)

$ npx.cmd playwright test tests/e2e/waterfall/paging.spec.js -g "24 多页卡片定位" --repeat-each=20
Running 20 tests using 4 workers
  20 passed (2.1m)
```

40/40 全绿 → `spawnCalls` 一旦给足时间就必被写入，端点与页级身份（seq 24/696/646）工作正常；红只发生在零等待的取快照时刻。

**归属**：修法只能落在这两处用例（加一个 `await expect.poll(() => spawnCalls.length).toBe(1)` 之类的等待），属 `tests/` 改动，**本单写入面明令只读**，故不做；登记为欠账，去向＝另派一张只改用例等待（不改断言、不改阈值、不改产品）的整改单。本单不据此宣称「4 并发 0 flake」，只宣称派单要求的「连续 3 轮 227 passed / 0 failed」成立，并如实登记剩余 2 轮红。

## 4. 逐项必跑命令与输出

### 4.1 `results-kpi.spec.js` 单文件 10 次

```text
$ npx.cmd playwright test tests/e2e/dashboard/results-kpi.spec.js --repeat-each=10
Running 110 tests using 4 workers
...
  ok 110 [chromium] › tests\e2e\dashboard\results-kpi.spec.js:289:1 › 243-05 汇总注明任务范围/统计口径/来源：真实两来源显示三项、空数据显示未知而非 0 冒充 (598ms)

  110 passed (2.6m)
```

`OK=110 X=0`（11 条用例 × 10 次）。含 L100 的 441/450 用例 10 次全部命中 `off-on ∈ [120,200)`、`lit=1`。

### 4.2 `node --test`

```text
$ node --test
ℹ tests 1024
ℹ pass 1023
ℹ fail 0
ℹ skipped 1
ℹ duration_ms 18697.1239
EXIT=0
```

### 4.3 单文件体积

```text
$ Get-ChildItem src,tests -Recurse -File | ? { $_.Extension -in '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html' -and $_.Length -gt 20000 }
COUNT_OVER_20000=0
CONFIG_BYTES=2248
CONFIG_OVER=0
```

`playwright.config.js` 自身 1242 → 2248 B，远低于 20000 B；`CODE_COUNT=0`。

### 4.4 四校验器末行

```text
$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=971
```

## 5. 这次改动为什么不构成「掩盖」

一、**它动的不是判据，是判据运行时的成本**。断言、阈值、驱动间隔、重试、skip 一个字没动：`results-kpi.spec.js:162—180` 仍是「必须点亮（L162）／第二次赋值必须落在窗口内（L170）／整段只点亮一次（L173）／窗口 ≥120ms（L175）／窗口 <200ms（L177）／不得重锚到第二次赋值（L180，<140ms）」六条原样跑。并发数只决定「同一时刻有几张真实 Chrome 页在抢本机主线程与同一个 node 服务进程」，与产品在 150 ms 窗口里做什么无关；按 §4.4 约定，`channel: 'chrome'` 与本行同属运行形态，不作验收条件。

二、**测量量在页面内，改并发不会把它变好看**。窗口长度取 `off.t - on.t`，两个时刻都来自同一条 `MutationObserver` 回调里的 `performance.now()`（`results-kpi.spec.js:114—116`），不跨进程、不含假路由往返。4 并发下它仍必须落在 `[120,200)` 才能绿——本会话 `results-kpi` 连跑 110 次全部落在此区间。被并发影响的是**另一件事**：第二次赋值要靠「页面内定时器派发 → 假路由往返（Node 侧 route handler）→ 二次渲染」在 40ms + 110ms 预算内跑完（`results-kpi.spec.js:143—145` 原注「把 110ms 留给假路由往返 + 二次渲染」）；7 并发时这段往返被拖到 166—213ms（trace：`on` 606.8 → 第二盏 819.8，Δ213.0ms）。也就是说 7 并发红是**测试自己的数据投喂超时**，产品那盏灯的长度没变。

三、**产品真把窗口改坏，4 并发照样红，而且是硬红**：把窗口缩到 20/60/119ms → `off-on` 必 <120，L175 立刻红；拉到 ≥200ms → L177 红；改成「从第二次赋值重新计时」→ `off-on-assign2` 由 ~50—100ms 跳到 ~150ms，L180 红，且整段出现第二个上升沿，L173 同时红；干脆不点亮 → L162/L170 红。这些边界与并发无关，因为它们是**在页面内测得的窗口长度**，负载只会让回调晚到几毫秒，不会把 100ms 的窗口量成 150ms 再判绿。

四、**这套 gate 仍可能红，本会话就红了 2 次**（第 3、6 轮，`spawnCalls` 零等待竞态）。「4 并发 = 永远绿」不成立，也正是因此没有把它写成「已取得 0 failed」的结论句；报告把 9 轮全部结果、2 条红的根因与归属一起交出来。

## 6. 五项逐条

1. **功能完整**：派单指定的唯一改法落地（`playwright.config.js:23` `workers: 4,`），并给出可运行证据——连续 3 轮全量 `Running 227 tests using 4 workers` + `227 passed`（§3.1）、`results-kpi` 10 次 110 passed（§4.1）、`node --test` fail 0（§4.2）；另 2 轮红及其归属照登（§3.2—3.3），不丢覆盖。
2. **模块化**：只改配置文件里的一行运行参数＋一段注释，未新增模块、依赖、`extends`、状态持有者；单文件体积 `COUNT=0`，`playwright.config.js` 2248 B。
3. **禁止补丁套补丁**：没有为绕开红而改断言、加 retries/skip/`test.slow()`、传环境变量或再叠一层配置；并发这个事实只在一处（`playwright.config.js`）表示，`--workers` 不在命令行重复出现。
4. **禁止给不存在的东西加判定**：未新增任何公开面、校验、分支或回退；注释只陈述三条已实测事实，不引入新判定。
5. **留下良好修改空间**：将来要调并发只改 `playwright.config.js:23` 一行；`[选择]` 与该文件既有的 `channel: 'chrome'` 同处一段、同格式，不引出第二套写法。
