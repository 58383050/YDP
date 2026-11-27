# B04 M6 整改 r5 — 二审 r4 FAIL（R4-B01：准入事务保存失败丢类型）关闭报告

判据 = 项目最高要求（五项）：功能完整 / 模块化（单文件 ≤ 20 KB，代码扩展名）/ 禁止补丁套补丁 / 禁止给不存在的东西加判定、校验 / 必须留下良好的修改空间。本报告关闭二审 r4 唯一 FAIL（R4-B01）。

## 一、缺陷与根因

- 二审 r4 R4-B01：`engine.js:51`（改前行号）`const result = admission.admitSourceRecord(record, { now: clock() });` **裸在任何 `stage(...)` 之外**。
- 准入事务 `admitSourceRecord`（`src/server/platform/works/admission.js:109–213`，`withTransaction`）内真写 `INSERT INTO work`（`:121` / `:162`）、`INSERT INTO work_source`（`:46–52`）、`work_version`。二审用 `TEMP TRIGGER deny_work BEFORE INSERT ON work … RAISE(FAIL,'work_write_rejected')` 复现真实保存失败。
- 该异常无 `failureStage` → `engine.js:157`（改后行号，原 `:152`）`scheduler.failRetryable(task, reason, err?.failureStage ?? null)` 落 `detail.type = null` → `failureLabel(null)` → 「未知」。
- 违 `G-CAND-275 rule[4]` / `artifacts/B04/m6-obligations.md:254` 的 `261-10`：「本地数据写盘/保存失败…仍按自己的真实错误类型表示，不得混报为封面下载失败」。

根因：分类机制是「代码位置/阶段」——只有被 `stage(stageName, fn)` 包裹的写点抛错才带 `failureStage`，且只有在 `executeTask` 分类 `try`（改后 `:127–150`）内抛出的错误才经唯一写者 `failRetryable`（`:157`）消费该标记。准入事务是确定落库写点，却漏包 stage → 丢类型。

## 二、改法（唯一权威）

把 `admission.admitSourceRecord(...)` 纳入 `stage('save', …)`（`engine.js:54–56`）。`stage`（`:29–37`）是 async、`return await fn()` 同时捕获同步/异步抛错；`admitSourceRecord` 同步事务抛错被 `catch` 标记 `failureStage='save'` 后经 `await` 冒泡到 `executeTask` 的 `try`，由 `:157` 落 `type='save'` → `failureLabel('save')` = 「写盘/保存失败」。`scheduler.failRetryable` 仍是唯一写者，`failureLabel` 仍是唯一标签映射——未新增实现、未改 UI、未动判定层。

**顺带自查后未再包任何调用**：`processRecord` / `executeTask` 分类 `try` 内所有确定 save 写点（候选登记、页事实、逐对回执、参与登记、进度游标）在 r3/r4 已全部在 `stage('save')` 内；本次只补这一个漏点。逐条见第四节。

## 三、改的文件:行

产品代码（2 处，均在 crawl 域单一权威文件内）：
- `src/server/crawl/engine.js:23` — 顶部「可达生产写入方」注释补 `save ← admission.admitSourceRecord（准入事务写 work/work_source/work_version）`，使说明与实际一致（只改注释、不另造第二份事实）。
- `src/server/crawl/engine.js:52–56` — L52–53 行注释标注该写点阶段；**L54–56 把 `admission.admitSourceRecord` 纳入 `stage('save', …)`（唯一功能改动，1 处包裹）**。

测试（1 个既有文件，追增、不重写既有断言）：
- `tests/integration/crawl/failure-stage.test.js:16–21` — 新增 `DENY_WORK` TEMP TRIGGER 常量（二审同一手法）。
- `tests/integration/crawl/failure-stage.test.js:55–81` — 新增 `admissionScenario(t, {trigger, unexpected})`：真库（`:memory:` + migrate）跑完整执行链，返回全部 failure 事件的 `{reason, type, label}` 与 `running` 残留；两路注入。
- `tests/integration/crawl/failure-stage.test.js:116–130` — 正向用例。
- `tests/integration/crawl/failure-stage.test.js:132–142` — 负向用例。

证据（非产品代码，只增不改，`artifacts/B04/evidence/`）：`m6-r5-repro.mjs`、`m6-r5-before.txt`、`m6-r5-red.txt`、`m6-r5-green.txt`、`m6-r5-after.txt`、`m6-r5-node-test.txt`、`m6-r5-build.txt`、`m6-r5-e2e.txt`。

未写（角色锁）：`HANDOFF.md` / `PLAYBOOK.md` 未读；`fill.json` / `rule-table.md` / `ledger/**` 未改；未派单、未监控进程。

## 四、裸写点自查表（逐一：包 / 不包 + 理由）

判定口径：**包 `stage('save')` 仅当 ① 是确定的本地落库/写盘调用，且 ② 位于 `executeTask` 分类 `try`（`:127–150`）内（或经该 try 在 `:147` 调用的 `processRecord`），使 `failureStage` 能被唯一写者 `:157` 消费**。不在该 try 内的写点标注的阶段无消费者（等于给不存在的东西加标签，违第 4 项）；把它们移进 try 属结构搬迁、牵动 entry 级隔离（违第 5 项），一律不包。

`processRecord`（`:51–118`，经 `:147` 在分类 try 内调用，写点均可被 `:157` 收口）：

| 写点 | 位置 | 决策 | 理由 |
|---|---|---|---|
| `admission.admitSourceRecord`（事务写 work / work_source / work_version） | `:54–56`（原 `:51` 裸） | **包 save** | R4-B01 缺陷：确定落库写点、真实保存失败须按 save 表示。 |
| `repository.hasSuccessfulPairReceipt({...})` | `:62` | 不涉及（非写） | SELECT 只读，无写盘失败可分类。 |
| `gates.submitCandidate` → `repository.recordWork` | `:65–70` | 已包 save，保持 | r3 起即在 `stage('save')` 内，唯一权威未动。 |
| `repository.recordPageFact` → `appendTaskEvent` | `:78–84` | 已包 save，保持 | 同上。 |
| `pairs.cover(ref)` | `:96` | 非 save，保持 | 已 `stage('cover')`（封面获取），不借类型、不重复包裹。 |
| `pairs.similarity(ref)` | `:101` | 非 save，保持 | 已 `stage('crawl')`（相似度取数），r4 定位，保持。 |
| `repository.appendTaskEvent(kind='pair')` | `:106–117` | 已包 save，保持 | 逐对回执落库，r3 起即在 `stage('save')` 内。 |

`executeTask`（`:122–162`）：

| 写点 | 位置 | 决策 | 理由 |
|---|---|---|---|
| `repository.setRoundStatus(round.id, 'running')` | `:124` | **不包** | 在分类 try（`:127`）之前；其异常不产生 261-10 关心的 failure 事件，由 entry 级隔离结清队列态；包 save 的 `failureStage` 无消费者（违第 4 项），移入 try 属结构改动且触及隔离（违第 5 项）。 |
| `repository.recordParticipation` | `:133–138` | 已包 save，保持 | 在分类 try 内，r3 起已包。 |
| `fetchRecordsFor` | `:141` | 非 save，保持 | 已 `stage('crawl')`（取数），非本地落库。 |
| `repository.updateTask(progressJson)` ×2 | `:145`、`:148` | 已包 save，保持 | 进度游标持久化，r3 起已包。 |
| `scheduler.atBoundary(repository.getTask(...))` | `:146` | **不包** | 让位判定＝读为主 + 条件 `updateTask(yielding)` 的调度决策，**不是确定的落库写点**；作为负向用例的「无阶段意外」注入点，必须保持 `null` / 「未知」。若被无差别包成 save，负向断言即失败——本用例正是防此。 |
| `scheduler.failRetryable(...)` | `:157` | 唯一写者（非待包写点） | 分类 `catch` 里消费 `failureStage` 的唯一落账处，是机制终点，不该再包自己。 |
| `scheduler.complete(task.id)` | `:160` | **不包** | 成功路径（catch 已在 `:158` return），在分类 try 外；写恢复事件 / 置 done，无失败分类消费者。 |
| `afterTask` → `gates.markScanComplete` / `gates.applySimilarity` / `rounds.closeIfIdle` | `:161`、`:168–174` | **不包** | 成功路径发布结算编排，try 外、无 `failRetryable` 消费者；不属失败分类链。 |

`enqueueRescan` / `executeRescanEntry`（`:194–223`）：

| 写点 | 位置 | 决策 | 理由 |
|---|---|---|---|
| `countActiveIncrementalTasks` / `claimNextRescan` / `promoteFailedRescan` | `:196–201` | **不包** | 队列态管理，非 `executeTask` 失败分类链；entry 级隔离（632）。 |
| `rounds.openRescanRound` / `scheduler.ensureTask`(createTask) / `repository.updateRescan` | `:211–221` | **不包** | entry 编排 / 结算；任务失败已由 `executeTask` 经唯一写者按真实阶段落账，此处 catch 只结清队列态、不重复落账（守第 3 / 5 项单一表示）。包裹会造第二套分类并回退 r4 刚恢复的隔离。 |

结论：**确定 save 写点漏包的只有准入事务 1 处**；其余「裸」写点要么在分类 try 外无消费者、要么本就是非 save 阶段、要么是读 / 调度决策——均按口径不包，**未无差别把所有调用包成 save**。

## 五、新用例名:行

- 正向 `tests/integration/crawl/failure-stage.test.js:116` — `261-10 / R4-B01 准入事务真实保存失败：TEMP TRIGGER 拒绝 work 插入仍落 save / 写盘保存失败，不丢类型`
  - 手法：`crawl.db.exec(DENY_WORK)`（`:60`），二审同一 TEMP TRIGGER 拒绝 `work` 插入，制造准入事务真实保存失败（非测试手工赋 type、非 reason 字符串伪造）。
  - 断言：`result==='fulfilled'`（异常不逃逸）、存在 failure 事件、`reason==='work_write_rejected'`、**每个事件 `type==='save'`**、**每个 `label==='写盘/保存失败'`**、`running===0`（隔离无残留）。
- 负向 `tests/integration/crawl/failure-stage.test.js:132` — `261-10 / R4-B01 负向：无阶段意外错误仍诚实落 null / 未知，不硬塞 save`
  - 注入：`crawl.scheduler.atBoundary = () => { throw new Error('unexpected_at_boundary'); }`（`:61`），无 stage 包裹。
  - 断言：每个 `type===null`、`label===TASK_UNKNOWN`、`running===0`。防把未知硬塞成 save，并反证未无差别包裹。

既有保护（未改、随全量 `node --test` 复跑通过）：`:83` 三类真实阶段各落 `crawl` / `cover` / `save` + 三标签互斥；`:99–103` `failureLabel('original') === TASK_UNKNOWN`（删除 `original` 的决定不回退）；`:106` crawl 域源码不得按 reason 字符串猜类型。

## 六、改前输出（红）

正式用例（先加用例、未改产品码即跑）：`node --test tests/integration/crawl/failure-stage.test.js`，完整输出 `artifacts/B04/evidence/m6-r5-red.txt`：
```
✔ 261-09/261-10 真实失败阶段分类：取数/封面/落库三类注入各落 crawl/cover/save，时间线三标签互不相同
✔ 261-09/261-10 分类只由代码位置/阶段决定：crawl 域源码无按 reason 字符串猜类型
✖ 261-10 / R4-B01 准入事务真实保存失败：TEMP TRIGGER 拒绝 work 插入仍落 save / 写盘保存失败，不丢类型 (22.1997ms)
✔ 261-10 / R4-B01 负向：无阶段意外错误仍诚实落 null / 未知，不硬塞 save (20.2898ms)
ℹ tests 4   ℹ pass 3   ℹ fail 1
AssertionError [ERR_ASSERTION]: 261-10：准入事务内本地数据写盘/保存失败按真实类型 save 落库，不得落成 type:null
    at ... tests/integration/crawl/failure-stage.test.js:121:10
NODE_EXIT=1
```
复现脚本（二审同手法，改前 `artifacts/B04/evidence/m6-r5-before.txt`）：
```
ADMISSION_SAVE {"result":"fulfilled","events":[{"reason":"work_write_rejected","type":null,"label":"未知"},{"reason":"work_write_rejected","type":null,"label":"未知"}],"running":0}
UNEXPECTED_NULL {"result":"fulfilled","events":[{"reason":"unexpected_at_boundary","type":null,"label":"未知"},{"reason":"unexpected_at_boundary","type":null,"label":"未知"}],"running":0}
```
（两条事件＝失败后自动重试一次 `retryPass`，均 `type:null`；这是 r4 实测同一现象。）

## 七、改后输出（绿）

正式用例：`node --test tests/integration/crawl/failure-stage.test.js`，完整输出 `artifacts/B04/evidence/m6-r5-green.txt`：
```
✔ 261-09/261-10 真实失败阶段分类：取数/封面/落库三类注入各落 crawl/cover/save，时间线三标签互不相同
✔ 261-09/261-10 分类只由代码位置/阶段决定：crawl 域源码无按 reason 字符串猜类型
✔ 261-10 / R4-B01 准入事务真实保存失败：TEMP TRIGGER 拒绝 work 插入仍落 save / 写盘保存失败，不丢类型 (35.5925ms)
✔ 261-10 / R4-B01 负向：无阶段意外错误仍诚实落 null / 未知，不硬塞 save (28.8378ms)
ℹ tests 4   ℹ pass 4   ℹ fail 0
NODE_EXIT=0
```
复现脚本（改后 `artifacts/B04/evidence/m6-r5-after.txt`）：
```
ADMISSION_SAVE {"result":"fulfilled","events":[{"reason":"work_write_rejected","type":"save","label":"写盘/保存失败"},{"reason":"work_write_rejected","type":"save","label":"写盘/保存失败"}],"running":0}
UNEXPECTED_NULL {"result":"fulfilled","events":[{"reason":"unexpected_at_boundary","type":null,"label":"未知"},{"reason":"unexpected_at_boundary","type":null,"label":"未知"}],"running":0}
```
红→绿：正向 `type:null → 'save'`、标签「未知 → 写盘/保存失败」、断言 `fail 1 → pass`；负向 `null` / 「未知」两态不变（证明未被无差别包裹）；`running:0` 两态不变（隔离未回退）。

## 八、gate（全绿）

| 命令 | 结果 | EXIT |
|---|---|---|
| `node --test` | `tests 885 / pass 884 / fail 0 / skipped 1`（r4 为 883 / 882，新增本批 2 例、fail 0）；证据 `m6-r5-node-test.txt` | 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`（315 行；已实现 227 / 未实现 84 / 待依赖 4） | 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=823`（`ZERO_READER 0`） | 0 |
| `npm.cmd run build` | `✓ 580 modules transformed` / `✓ built in 23.54s`；证据 `m6-r5-build.txt` | 0 |
| `npx.cmd playwright test --reporter=line` | `232 passed (1.5m)`；证据 `m6-r5-e2e.txt` | 0 |
| 体积（代码扩展名 `>20000 B`） | `GT20000_CODE=0` | — |

体积说明：全仓 `src,tests` 仅 `src/server/pinyin-table.json`（266981 B）一个 `>20KB` 文件，为静态数据查找表、非代码扩展名；pre-commit 钩子（`LIMIT=20000`，只覆盖 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）与最高要求 2「代码扩展名」口径均不覆盖 `.json`。按代码扩展名口径 `count=0`，与 r4 报告 `GT20000_CODE=0` 同口径。

不回退复核：① **entry 级失败隔离**——`executeRescanEntry` 未改，两个新用例均断言 `result==='fulfilled'` 且 `running===0`；② **`crawl` / `cover` / `save` 现有分类**——既有用例 `:83` 仍全绿、三类标签互斥；③ **删除 `original`**——`:99–103` `failureLabel('original') === TASK_UNKNOWN` 仍全绿。

## 九、逐条表态（不违反第 2—5 项）

- **第 2 项 模块化（依赖单向 / 职责分层 / 领域可脱离 UI 测试 / 单文件 ≤ 20 KB）**：不违反。改动只落在 crawl 域编排 `engine.js` 与其集成测试，未新增层、未反转依赖；分类逻辑全在领域层（`stage` / `failRetryable` / `failureLabel`），测试用真库脱离 UI 直接驱动引擎。代码扩展名 `>20000 B` 计数 `0`（见上），`engine.js` 与测试文件均远低于 20 KB。
- **第 3 项 禁止补丁套补丁**：不违反。未在 `admitSourceRecord` 内部或 UI 投影层另造第二套 type 判定；沿用既有 `stage()` 单一机制 + `failRetryable` 唯一写者 + `failureLabel` 唯一映射，只在缺漏的调用点补一次 `stage('save')`。无覆写、无旁路、无兼容层、无后置迁移。entry 级结算仍「只结清队列态、不重复落账」。
- **第 4 项 禁止给不存在的东西加判定、校验**：不违反。只包裹确定存在的真实写点（准入事务 INSERT）；对分类 try 外无 `failureStage` 消费者的写点（`:124` / `:160` / `:161` / `:211–221`）一律不包，避免加「无调用方的空标签」；对读 / 调度决策（`:62` / `:146`）不臆造阶段。负向用例专门断言无阶段错误仍 `null` / 「未知」，阻断「把未知硬塞成 save」的不可达判定。
- **第 5 项 必须留下良好的修改空间**：不违反。功能改动＝1 处包裹（3 行），未搬迁任何调用、未改 `executeRescanEntry` 隔离结构；同一事实（「该写点属 save 阶段」）只在 `stage('save')` 一处表示，注释同步一处、不散落多份；`failureStage` 的生产 / 消费链保持单点，后续增删阶段只动对应 `stage` 包裹点。

功能完整（第 1 项）：`261-10` 的准入事务保存失败分支现有可运行证据（用例名 + `文件:行` + 命令 / 输出），红→绿与全量 gate 均已贴出，未丢 seq 覆盖。

FIX: 1/1 已关闭
