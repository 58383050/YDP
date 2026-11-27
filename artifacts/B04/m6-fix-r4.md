# B04 M6 整改 r4 出口报告（二审 r3 FAIL/2 之 B01：失败隔离被删除 → 关闭）

> 角色：执行 Agent（读规格 → 改代码 → 跑测试 → 写报告）。来源：`artifacts/B04/m6-review-sr3-b02-ruling.md` §3 保留项「B01 成立且阻断」，及二审 r3 两画师真库复现。
> 判据 = 项目最高要求五项（原文照抄）：
> ①**功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
> ②**模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。
> ③**禁止补丁套补丁**：同一业务规则只有一个权威实现，不用覆写、旁路、兼容层。
> ④**禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
> ⑤**必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
> 红→绿证据：`artifacts/B04/evidence/m6-r4-before.txt` / `m6-r4-after.txt`（复现脚本 `m6-r4-repro.mjs`）、`m6-r4-test-before.txt` / `m6-r4-test-after.txt`（正式用例）；gate 全文 `m6-r4-gate-*.txt`。

---

## 零、角色锁与边界自查

- 未监控进程、未读 `HANDOFF.md`/`PLAYBOOK.md` 恢复角色、未派单。
- 未写 `fill.json`、`rule-table.md`、`ledger/**`、`m6-obligations*.md`、`SCHEDULE.md`、`AGENTS.md`（`git status` 中这些呈 `M`/`??` 为早先批次累计工作区状态，非本轮改动；本轮 `Write`/`Edit` 未触及）。
- 本轮实际落盘：`src/server/crawl/engine.js`、`tests/integration/crawl/rescan-queue.test.js`、`artifacts/B04/evidence/m6-r4-*`、`artifacts/B04/m6-fix-r4.md`。**未改 `labels.js`、未改 `scheduler.js`、未改任何 UI/平台/其它源文件**。

---

## 一、事实与根因（二审 r3 实测，主控已读码确认）

整改 r3 在 `engine.js` 新增 `stage()` 分阶段标注时，把 `executeRescanEntry` 原有的 entry 级 `try/catch` 删除了；`pairs.similarity(ref)`（改前 `engine.js:91`）是唯一**没有阶段标注**的执行失败点。二者叠加：

- `pairs.similarity` 抛 `TypeError: fetch failed` → 无 `err.failureStage` → `executeTask` 的 `engine.js:145`（改前）`if (err?.failureStage == null) throw err;` **原样 re-throw**；
- `executeRescanEntry`（改前）对 `await executeTask(task)` 及结算后续**无 try 包住** → 异常一路冒出 `enqueueRescan()`；
- `claimNextRescan()` 已把 entry 置 `running`，结算未执行 → **running 残留**；`failRetryable` 未调用 → **失败事件 0 条**；后续画师不执行；调用方收到 rejection。

本机复现（真库 `:memory:` SQLite + `migrate`、真 `fetch` 到 accept 即销毁 socket 的本地端口）逐字命中二审 current：

```
result="TypeError: fetch failed"
visited=["u1"]
queue=[{"artist_id":1,"status":"running"},{"artist_id":2,"status":"queued"}]
tasks=[{"artist_id":1,"status":"queued","fail_count":0}]
events=[]
```

（全文 `m6-r4-before.txt`；`m6-r4-test-before.txt` 中正式用例 FAIL/1 并打印同一 `STATE`。）

---

## 二、改的文件:行（3 处，均在 `engine.js`；另 1 处正式用例）

| # | 文件:行 | 改动 | 对应改法 |
|---|---|---|---|
| 1 | `src/server/crawl/engine.js:96`（注释 `:92-95`） | `const similarityReceipt = await stage('crawl', () => pairs.similarity(ref));` —— 把唯一无阶段标注的失败点**显式标注阶段 `crawl`**（改前为 `await pairs.similarity(ref)`） | 改法 2 |
| 2 | `src/server/crawl/engine.js:146-154` | `executeTask` 的 catch 去掉 `if (err?.failureStage == null) throw err;`，改为**一律经唯一写者落账**：`scheduler.failRetryable(task, String(err?.message ?? err), err?.failureStage ?? null); return;` —— 任何异常都不逃出 `executeTask`，从而 `runTasks`/`enqueueRescan` 调用方正常返回；有阶段按真实 `failureStage`，无阶段传 `null`→「未知」，**不臆造类型、不一律标 crawl、不按 reason 字符串判别** | 改法 2、3 |
| 3 | `src/server/crawl/engine.js:200-218` | **恢复 entry 级失败隔离**：把 `executeTask(task)` 及其结算后续整体包进 `try`；`catch` 把 entry 从 `running` 结清为 `failed_retryable`、异常不外抛、循环继续下一条（= M1 两审 PASS 的原结构，见 `git show 1f3a277`）。失败事件由 `executeTask` 经唯一写者按真实阶段落账，本处**只结清队列态、不重复落账**（同一失败不写两条事件） | 改法 1、3 |
| 4 | `tests/integration/crawl/rescan-queue.test.js:201-262`（新增 1 条） | 二审复现写成正式用例（真库 + 真 `fetch` 失败） | 改法 4 |

引擎头注（`engine.js:22-24`）同步把 `crawl` 的可达写入方补为 `fetchRecordsFor / pairs.similarity`，并注明「有阶段按真实 failureStage、无阶段传 null→未知、不外抛」——注释与代码一致，非第二套判定。

### 2.1 新增阶段标注及理由（判断，按改法 2）

**标注 = 既有 `crawl` 阶段，未新增阶段、未改 `labels.js`、未借「封面下载失败」。**

> 一句理由：`pairs.similarity(ref)` 是抓取流水线里对作品**相似度数据的取数调用**（引擎头注「相似检索与封面缓存的被调方经组合根注入 pairs」），与 `fetchRecordsFor`（拉取记录）同属「抓取/取数」阶段，故归入既有 `crawl` 类型，标签「抓取收录失败」即其真实失败阶段；它是取数而非封面获取，故不标 `cover`/不借「封面下载失败」；本批无原图下载路径，不设第四阶段。

- 分类**由代码位置/阶段**在 `stage()` 包裹处显式标注，读取的是结构化 `err.failureStage`，**不按 reason 字符串判别**：`grep -rnE "reason.*match|RegExp\(reason\)" src/server/crawl/` → `GREP_EXIT=1`（无命中）；`failure-stage.test.js:71` 的永久断言在 `node --test` 全量中通过。
- 不新增阶段/标签 → `FAILURE_TYPE_LABELS`（`labels.js:210-214`）仍只有 `crawl`/`cover`/`save` 三类；`failureLabel('original')===TASK_UNKNOWN` 断言仍通过。**r3 的分类与「删除 original」决定未回退**（改法 5）。

### 2.2 为什么失败事件仍由 `executeTask`（而非外层 catch）落账

`executeTask` 是任务失败的**唯一权威**（`engine.test.js:121` 直接调用它即要求任务置 `failed_retryable`）；三类阶段错误（crawl/cover/save）一直在它的 catch 经唯一写者 `scheduler.failRetryable` 落 `detail.type`。r4 让这个 catch 对**所有**任务异常都生效（含无阶段的意外错误，传 `null`→「未知」），于是：
- `runTasks`、`enqueueRescan` 两个 drain 都自动不外抛（改法 3，一处改动覆盖两处调用）；
- entry 级 catch 若再写一次失败事件会**重复落账**、违反最高要求 3/5 的单一表示，故它只承担「隔离 + 清 running + 继续」（改法 1），这是 M1 原结构与 r3 单一写者结构的.clean 合并，不是补丁覆盖。

---

## 三、新用例名:行（把二审复现写成正式用例，真库 + 真 fetch 失败）

`tests/integration/crawl/rescan-queue.test.js:201`
`test('632 失败隔离：相似度取数真 fetch 失败不中断重扫队列（双到／2 条 crawl 失败事件／无 running／双终态正确）', ...)`

- 真库：`setupCrawl(t)` → `openDatabase(':memory:')` + `migrate(db)`（非 mock）。
- 真 `fetch` 失败：`http.createServer()` 监听 `127.0.0.1:0`，`connection` 即 `socket.destroy()`；`pairs.similarity` 对画师 1（`sourcePid='101'`）走 `await fetch(...)` → 实抛 `TypeError: fetch failed`（`cause=ECONNRESET`），非 `throw new Error` 冒充。
- 断言：`result='fulfilled'`（不外抛）、`visited=['u1','u2','u1']`（双到 + 失败项独立重试）、`events=['crawl','crawl']`（2 条失败事件、按真实阶段）、`running=0`、画师 1 `queued`（可重试回队）、画师 2 `done`、画师 1 任务 `failed_retryable` 且 `fail_count=1`、画师 2 任务 `done`。
- 红→绿两段同命令 `node --test --test-name-pattern="632 失败隔离" tests/integration/crawl/rescan-queue.test.js`：改前 FAIL/1，改后 PASS/0（全文 `m6-r4-test-before.txt` / `m6-r4-test-after.txt`）。该用例在 `node --test` 全量中亦通过（`m6-r4-gate-node.txt` 内「✔ 632 失败隔离…」）。

---

## 四、改前输出 / 改后输出（逐字）

命令：`node artifacts/B04/evidence/m6-r4-repro.mjs`（复现脚本，输出与二审复现同形）

**改前（`m6-r4-before.txt`，现状）**
```
result="TypeError: fetch failed"
visited=["u1"]
queue=[{"artist_id":1,"status":"running"},{"artist_id":2,"status":"queued"}]
tasks=[{"artist_id":1,"status":"queued","fail_count":0}]
events=[]
```

**改后（`m6-r4-after.txt`）**
```
result="fulfilled"
visited=["u1","u2","u1"]
queue=[{"artist_id":1,"status":"queued"},{"artist_id":2,"status":"done"}]
tasks=[{"artist_id":1,"status":"failed_retryable","fail_count":1},{"artist_id":2,"status":"done","fail_count":0},{"artist_id":1,"status":"failed_retryable","fail_count":1}]
events=[{"type":"crawl"},{"type":"crawl"}]
```

改后逐项对齐二审 `对照（恢复旧 entry 级 catch）`：`result=fulfilled` ✓、`visited=["u1","u2","u1"]` ✓、`queue=[{1,queued},{2,done}]` ✓、**failure 事件 2 条** ✓、artist1 `failed_retryable fail_count=1` ✓、artist2 `done` ✓、无 `running` 残留 ✓。且 2 条失败事件 `type=crawl` 为**真实阶段分类**，未用「外层一律标 crawl」把任意异常混报。

正式用例红→绿（`m6-r4-test-before.txt` / `m6-r4-test-after.txt`，同形 `STATE` 诊断）：
```
改前 STATE {"result":"TypeError: fetch failed","visited":["u1"],"queue":[{"artist_id":1,"status":"running"},{"artist_id":2,"status":"queued"}],"running":1,"events":[],...}   → fail 1
改后 STATE {"result":"fulfilled","visited":["u1","u2","u1"],"queue":[{"artist_id":1,"status":"queued"},{"artist_id":2,"status":"done"}],"running":0,"events":["crawl","crawl"],...}   → pass 1
```

---

## 五、gate（逐字；全文 `artifacts/B04/evidence/m6-r4-gate-*.txt`）

```
node --test                                              NODE_EXIT=0
  ℹ tests 883 / pass 882 / fail 0 / cancelled 0 / skipped 1 / todo 0   (m6-r4-gate-node.txt)
  （含：✔ 632 失败隔离…；✔ 261-09/261-10 真实失败阶段分类…；✔ 261-09/261-10 分类只由代码位置/阶段决定…）

node tools/verify-batch-plan.mjs       → PASS V1–V7                                    EXIT=0
node tools/verify-schedule.mjs         → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）      EXIT=0
node tools/verify-batch-table.mjs B04  → PASS BATCH-TABLE B04（T1–T7）                  EXIT=0
node tools/verify-readers.mjs          → PASS ZERO-READER keys=823                       EXIT=0
  （四校验器全文 m6-r4-gate-validators.txt，均 EXIT=0）

体积（代码扩展名 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）
  CODE_FILES=338  GT20000_CODE=0  MAX=src/server/main.js 19946B   → count=0   (m6-r4-gate-size.txt)
  engine.js=13598B  rescan-queue.test.js=13435B（两处改动文件均 ≤20KB）

npm.cmd run build                                        BUILD_EXIT=0
  ✓ built in 14.15s                                       (m6-r4-gate-build.txt)

npx.cmd playwright test --reporter=line                  E2E_EXIT=0
  232 passed (1.1m)                                       (m6-r4-gate-e2e.txt)
```

分类未回退核对（改法 5）：`labels.js:210-214` 仍 `crawl`/`cover`/`save` 三类（无 `original`）；`failure-stage.test.js` 两条点名用例在 `node --test` 全量通过；261-10「原图下载」仍按未实现登记去向，未把 261-10 原图子项改回已实现（本轮未触及 `m6-obligations*.md`、未改 `labels.js` 该分支）。

---

## 六、第 2—5 项逐条表态（报告末尾自证）

- **第 2 项 模块化（依赖单向、职责分层、领域可脱 UI、单文件 ≤20 KB）**：改动只在 `engine.js` 一个 `stage()` 包裹点 + `executeTask` 一个 catch + `executeRescanEntry` 一处 try/catch；`labels.js`/`scheduler.js`/UI 零改动，依赖仍 `engine → scheduler → repository` 单向。失败分类仍 `stage()`（一处）、唯一写者 `scheduler.failRetryable`（一处）、唯一映射 `failureLabel`（一处），领域可脱 UI 测试（新用例用内存库真注入，`node --test` 通过）。`GT20000_CODE=0`（338 文件，最大 `main.js` 19946B 未增大）。**不违反。**
- **第 3 项 禁止补丁套补丁**：无覆写/旁路/兼容层/后置迁移。`pairs.similarity` 用 r3 既有 `stage()` 根因标注（不是外层一律标 crawl 的旁路）；entry 级 try/catch 是恢复 M1 两审 PASS 的原隔离结构、按真实阶段分类，不复制第二套判定；`executeTask` catch 是唯一落账点，entry catch 不重复落账（同一失败不写两条事件）。改前 `:145` 的 `throw err` 与「外层一律标 crawl」二选一的旧旁路均**已删除/未恢复**。**不违反。**
- **第 4 项 禁止给不存在的东西加判定/校验**：未新增公开面、未新增阶段/标签；`null`→「未知」是**既有** `failureLabel` 对无阶段错误的诚实回落（r3 已建），非为「以后可能」写的新回退；`executeRescanEntry` catch 只隔离真实存在的 entry 执行/结算异常（二审实测破坏点），不是不可达分支；未对上层已保证的不变量重复校验；`grep reason.*match/RegExp(reason)` 无命中，分类不按 reason 字符串。**不违反。**
- **第 5 项 必须留下良好的修改空间**：失败类型→标签单一映射仍在 `labels.js` 一处、阶段标注集中在 `engine.js` 的 `stage()` 一处、`detail.type` 只在 `scheduler.failRetryable` 一处落库、`running` 结清只在 `executeRescanEntry` catch 一处。改一个失败点只动对应 `stage()` 包裹行，改隔离只动 entry 一处 try，不牵连其余文件；同一事实（失败阶段、队列态）不多处重复表示。**不违反。**

---

FIX: 1/1 已关闭
