# B04 M6 整改 r6 —— 关闭 R5-B01（其他确定保存写点未记录保存失败）

判据 = 项目最高要求（五项）。本轮只处理二审 r5 `m6-second-review-r5.md` §E03 的 **R5-B01**：任务执行链中其他确定保存写点失败后落 `type:null`（「未知」）或完全没有 failure 事件。原 R4-B01（准入事务）已关闭，未重开。

- 补丁来源：二审 §E03.4「可套用 unified diff」，用 `Edit` 落改，未用 `git apply`、未新建补丁文件。
- 唯一缺陷 9 点：`round_running / task_done / round_settling / round_closed / release / settlement / snapshot / yield / tier`。

## 一、改动清单（文件:行 + 一句）

`src/server/crawl/scheduler.js`
- `:4-16` 新增模块级 `export function stage(failureStage, fn)`：唯一实现；同步写同步返回/同步抛 tagged，异步取数经 `result.catch(failed)` 打 `failureStage`。
- `:32` `reTier(task, write = (fn) => fn())`：加 writer 参数，tier 写改为 `write(() => repository.updateTask(...))` 转发。
- `:88` `atBoundary` 的 `.some((t) => reTier(t, (write) => stage('save', write)) < task.tier)`：让位边界的档位写标 save；决策 `.some`/`if (!higher)` 未被包裹。
- `:90` `stage('save', () => repository.updateTask(task.id, { status: 'yielding' }))`：yielding 真实写标 save。

`src/server/crawl/engine.js`
- `:1` `import { stage } from './scheduler.js'`：原私有实现改为导入唯一实现。
- `:29-30` 删除原私有 `async function stage`（原 `:29-37`），全仓只留 `:scheduler.js:4` 一个实现。
- `:120` `setRoundStatus(round.id, 'running')` 从 try 外移入唯一 try 并 `stage('save', …)`。
- `:147` `scheduler.complete(task.id)` 移入 try 并 `stage('save', …)`（任务置 done 写）。
- `:148` `afterTask(task)` 移入 try（**不整体包裹**，内部逐点标注）。
- `:168-176` `afterTask` 函数体：3 个真实写各自 `stage('save')`（`:170` markScanComplete、`:173` applySimilarity、`:174` closeIfIdle）；2 处查询 `:169` roundHasUnsettledTasks、`:172` listRoundsByStatus 不包。
- `:155` `failRetryable` 仍是唯一失败事件写者，未包 stage、未改。
- `:207-225` `executeRescanEntry` 的 try/catch（entry 级隔离）逐字未动。

`tests/integration/crawl/failure-stage.test.js`（既有 4 条用例逐字未改）
- `:144-156` `SAVE_WRITE_TRIGGERS`：7 个真实 SQLite TEMP TRIGGER 拒写场景表。
- `:158-164` `persistedFailures`：读 `crawl_task_event kind='failure'` 的 detail。
- `:166-176` `assertPersistedSave`：`>=1` 条 + 每条 `type==='save'` + `failureLabel==='写盘/保存失败'`。
- `:178-198` 7 条永久用例（node:test 定位 `:179`，断言 `:194/:195`），走 `enqueueRescan()`。
- `:200-228` 2 条永久用例（node:test 定位 `:201`，断言 `:224/:225`），手工插队场景 + `executeTask()`。

## 二、9 点逐条

改前数据来源＝本轮**改前红**的 `node --test` 失败输出（7 个 `events:[]`、yield/tier `type:null`）＋二审 §E03.3 实测；改后数据来源＝本轮**改后绿**正式用例＋实测探针（`node --input-type=module`，9 场景 count/types/labels）。

| 场景 | 改前（事件数/type） | 改后（事件数/type） | 用例名:行 |
|---|---|---|---|
| round_running | 0 条 / 无 failure 事件 | 2 条 / 全 `save` | `R5-B01 save 阶段记录：round_running 拒写` `:179`（断言 `:194/:195`） |
| task_done | 0 条 / 无 failure 事件 | 2 条 / 全 `save` | `R5-B01 save 阶段记录：task_done 拒写` `:179` |
| round_settling | 0 条 / 无 failure 事件 | 2 条 / 全 `save` | `R5-B01 save 阶段记录：round_settling 拒写` `:179` |
| round_closed | 0 条 / 无 failure 事件 | 2 条 / 全 `save` | `R5-B01 save 阶段记录：round_closed 拒写` `:179` |
| release | 0 条 / 无 failure 事件 | 2 条 / 全 `save` | `R5-B01 save 阶段记录：release 拒写` `:179` |
| settlement | 0 条 / 无 failure 事件 | 1 条 / `save`（后续重扫可成功，未写死条数） | `R5-B01 save 阶段记录：settlement 拒写` `:179` |
| snapshot | 0 条 / 无 failure 事件 | 2 条 / 全 `save` | `R5-B01 save 阶段记录：snapshot 拒写` `:179` |
| yield | 1 条 / `type:null`（「未知」） | 1 条 / `save` | `R5-B01 save 阶段记录：yield 拒写` `:201`（断言 `:224/:225`） |
| tier | 1 条 / `type:null`（「未知」） | 1 条 / `save` | `R5-B01 save 阶段记录：tier 拒写` `:201` |

改后探针原文（9 场景，全部 `fulfilled`）：

```text
round_running   count=2 types=["save","save"] labels=["写盘/保存失败","写盘/保存失败"] fulfilled
task_done       count=2 types=["save","save"] labels=["写盘/保存失败","写盘/保存失败"] fulfilled
round_settling  count=2 types=["save","save"] labels=["写盘/保存失败","写盘/保存失败"] fulfilled
round_closed    count=2 types=["save","save"] labels=["写盘/保存失败","写盘/保存失败"] fulfilled
release         count=2 types=["save","save"] labels=["写盘/保存失败","写盘/保存失败"] fulfilled
settlement      count=1 types=["save"] labels=["写盘/保存失败"] fulfilled
snapshot        count=2 types=["save","save"] labels=["写盘/保存失败","写盘/保存失败"] fulfilled
yield           count=1 types=["save"] labels=["写盘/保存失败"] fulfilled
tier            count=1 types=["save"] labels=["写盘/保存失败"] fulfilled
```

## 三、afterTask 结论：**不整体包裹**

逐处核 `engine.js:168-176` 函数体，共 5 个语句：

| 语句 | 性质 | 处理 |
|---|---|---|
| `:169` `repository.roundHasUnsettledTasks(task.round_id)` | 查询（取数） | 不包 |
| `:170` `gates.markScanComplete(task.round_id)` | 写（发布集合 / 轮次 settling） | `stage('save')` |
| `:172` `repository.listRoundsByStatus('settling')` | 查询（取数） | 不包 |
| `:173` `gates.applySimilarity(round.id)` | 写（入流 / release） | `stage('save')` |
| `:174` `rounds.closeIfIdle(round.id)` | 写（结算 / 快照 / 关轮） | `stage('save')` |

**函数体并非通体写操作**——含 2 处非写操作（取数查询），故按执行要求 2 不得整体包裹，下沉到 3 个真实写调用各自 `stage('save', …)`；`afterTask(task)` 本身置于 `executeTask` 唯一 try 内（`:148`），写点失败经同一 catch 交唯一写者 `failRetryable` 落 save。证据：`engine.js:164-176` 源码；`gates.js:18-23/:30-48`、`rounds.js:41-50` 显示上述三个方法是编排层的发布/结算/关轮确定写入口（未钻入其内部再拆，未扩大改动面）。

**保留负向行为**：既有 `:132`「无阶段意外错误仍诚实落 null / 未知」用例逐字未改且通过；`m6-r5-repro.mjs` 复跑 `UNEXPECTED_NULL` 仍为 2 条 `type:null` / 「未知」——证明未无差别全包。

**与二审补丁的差异（不属执行要求 5 的「先停手」情形）**：二审 §E03.4 写 `await stage('save', () => afterTask(task))` 整体包裹；本轮按执行要求 2 逐处核后改为「调用置 try 内 + 函数体 3 写各自标注」。补丁结构未违反第 3 项（`stage` 只一个实现、失败写者唯一）或第 4 项（无不可达分支），故未触发停手；改法未把两个模块职责搅在一起、未改 gates.js/rounds.js，未扩大改动面。

## 四、结构自证

- **`stage` 实现只有 1 处**：`scheduler.js:4`。全 crawl 域 Grep `function stage\(|import \{ stage \}` 仅 2 命中：`scheduler.js:4:export function stage(...)` 与 `engine.js:1:import { stage } from './scheduler.js';`；engine.js 私有 `async function stage` 已删，无第二份、无复制。
- **`stage` 有真实消费者**（唯一新增的模块级导出，不构成 F04「无调用方的公开面」）：
  - `engine.js:1` import，被既有 `:46/:57/:70/:88/:93/:98/:126/:134/:138/:141` 与新增 `:120/:147/:170/:173/:174` 真实调用；
  - `scheduler.js:88/:90` 模块内直接消费（atBoundary）。
  - 机检：`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=823`、`ZERO_READER 0`。
- **`reTier` writer 参数服务两个既存场景**（Grep `reTier\(`）：`:75` `claimNext`（领取决策，默认 `write=(fn)=>fn()`，无失败上下文不制造任务失败标签）、`:88` `atBoundary`（writer 标 save）。默认参数不是「以后可能」的兼容回退。
- **未给 `failRetryable` 自身再包一层**：`engine.js:155` 仍直接调用唯一写者；`scheduler.js:111` `failRetryable` 未动。
- **无新增产品文件**：改动仅 3 个既有/存量文件（2 产品 + 1 测试）。

## 五、红→绿（两段命令与输出原文）

### 5.1 改前红（产品代码未改，仅增补 9 用例）

命令：`node --test tests/integration/crawl/failure-stage.test.js`

```text
✔ 261-09/261-10 真实失败阶段分类：取数/封面/落库三类注入各落 crawl/cover/save，时间线三标签互不相同 (80.2564ms)
✔ 261-09/261-10 分类只由代码位置/阶段决定：crawl 域源码无按 reason 字符串猜类型 (6.1366ms)
✔ 261-10 / R4-B01 准入事务真实保存失败：TEMP TRIGGER 拒绝 work 插入仍落 save / 写盘保存失败，不丢类型 (25.2662ms)
✔ 261-10 / R4-B01 负向：无阶段意外错误仍诚实落 null / 未知，不硬塞 save (25.7697ms)
✖ R5-B01 save 阶段记录：round_running 拒写 (20.3158ms)
✖ R5-B01 save 阶段记录：task_done 拒写 (22.6079ms)
✖ R5-B01 save 阶段记录：round_settling 拒写 (25.0792ms)
✖ R5-B01 save 阶段记录：round_closed 拒写 (25.4939ms)
✖ R5-B01 save 阶段记录：release 拒写 (25.5927ms)
✖ R5-B01 save 阶段记录：settlement 拒写 (21.9303ms)
✖ R5-B01 save 阶段记录：snapshot 拒写 (25.2591ms)
✖ R5-B01 save 阶段记录：yield 拒写 (21.9373ms)
✖ R5-B01 save 阶段记录：tier 拒写 (20.3235ms)
ℹ tests 13
ℹ pass 4
ℹ fail 9
```

9 条失败输出原文（failing tests 段，逐条 AssertionError 首行）：

```text
✖ R5-B01 save 阶段记录：round_running 拒写
  AssertionError [ERR_ASSERTION]: round_running：确定保存写点失败须落 failure 事件（不得 events:[]）   at ...:167:10 / :195:5
✖ R5-B01 save 阶段记录：task_done 拒写
  AssertionError [ERR_ASSERTION]: task_done：确定保存写点失败须落 failure 事件（不得 events:[]）   at ...:167:10 / :195:5
✖ R5-B01 save 阶段记录：round_settling 拒写
  AssertionError [ERR_ASSERTION]: round_settling：确定保存写点失败须落 failure 事件（不得 events:[]）   at ...:167:10 / :195:5
✖ R5-B01 save 阶段记录：round_closed 拒写
  AssertionError [ERR_ASSERTION]: round_closed：确定保存写点失败须落 failure 事件（不得 events:[]）   at ...:167:10 / :195:5
✖ R5-B01 save 阶段记录：release 拒写
  AssertionError [ERR_ASSERTION]: release：确定保存写点失败须落 failure 事件（不得 events:[]）   at ...:167:10 / :195:5
✖ R5-B01 save 阶段记录：settlement 拒写
  AssertionError [ERR_ASSERTION]: settlement：确定保存写点失败须落 failure 事件（不得 events:[]）   at ...:167:10 / :195:5
✖ R5-B01 save 阶段记录：snapshot 拒写
  AssertionError [ERR_ASSERTION]: snapshot：确定保存写点失败须落 failure 事件（不得 events:[]）   at ...:167:10 / :195:5
✖ R5-B01 save 阶段记录：yield 拒写
  AssertionError [ERR_ASSERTION]: yield：每条失败事件 type==='save'，不得落成 type:null／「未知」   at ...:168:10 / :225:5
✖ R5-B01 save 阶段记录：tier 拒写
  AssertionError [ERR_ASSERTION]: tier：每条失败事件 type==='save'，不得落成 type:null／「未知」   at ...:168:10 / :225:5
Exit Code: 1
```

### 5.2 改后绿（改完跑同一命令）

命令：`node --test tests/integration/crawl/failure-stage.test.js`

```text
✔ 261-09/261-10 真实失败阶段分类：取数/封面/落库三类注入各落 crawl/cover/save，时间线三标签互不相同 (61.5501ms)
✔ 261-09/261-10 分类只由代码位置/阶段决定：crawl 域源码无按 reason 字符串猜类型 (4.2014ms)
✔ 261-10 / R4-B01 准入事务真实保存失败：TEMP TRIGGER 拒绝 work 插入仍落 save / 写盘保存失败，不丢类型 (21.5455ms)
✔ 261-10 / R4-B01 负向：无阶段意外错误仍诚实落 null / 未知，不硬塞 save (18.5225ms)
✔ R5-B01 save 阶段记录：round_running 拒写 (17.5616ms)
✔ R5-B01 save 阶段记录：task_done 拒写 (19.4833ms)
✔ R5-B01 save 阶段记录：round_settling 拒写 (19.7863ms)
✔ R5-B01 save 阶段记录：round_closed 拒写 (22.2842ms)
✔ R5-B01 save 阶段记录：release 拒写 (19.5432ms)
✔ R5-B01 save 阶段记录：settlement 拒写 (20.8892ms)
✔ R5-B01 save 阶段记录：snapshot 拒写 (20.1541ms)
✔ R5-B01 save 阶段记录：yield 拒写 (17.5943ms)
✔ R5-B01 save 阶段记录：tier 拒写 (16.6121ms)
ℹ tests 13
ℹ pass 13
ℹ fail 0
```

## 六、gate

| 项 | 命令 | 末行 / 结果 |
|---|---|---|
| 三条定向 | `node --test tests/integration/crawl/failure-stage.test.js tests/unit/crawl/engine.test.js tests/unit/crawl/scheduler.test.js` | `tests 28 / pass 28 / fail 0 / skipped 0`，EXIT=0 |
| 全量 | `node --test` | `tests 894 / pass 893 / fail 0 / skipped 1`，`PIPE_EXIT=0`（较整改前 885/884 正好 +9 条新用例；1 skipped 为既有 `port-qualification.test.js:208`） |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File \| ? { $_.Length -gt 20000 -and $_.Extension -in '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html' }` | `count=0` |
| 零读者（补证） | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=823` / `ZERO_READER 0` |
| 负向 + entry 隔离（补证） | `node artifacts/B04/evidence/m6-r5-repro.mjs`、`m6-r4-repro.mjs` | `ADMISSION_SAVE` 2 条 save／写盘保存失败；`UNEXPECTED_NULL` 2 条 null／未知；`visited=["u1","u2","u1"]`、`events=[{"type":"crawl"},{"type":"crawl"}]`、无 running 残留 |

## 七、未改清单（本轮明确没动的）

- **entry 级失败隔离**：`engine.js:207-225` `executeRescanEntry` 的 try/catch 逐字未动；`m6-r4-repro.mjs` 复跑通过。
- **crawl / cover / save 三分类**：`labels.js` 映射未动；既有 `:83` 三标签互异用例仍通过；新增标注全部复用既有 `save` 类，未建第二套分类。
- **删除 `original` 的决定**：`failureLabel('original') === TASK_UNKNOWN`（`:99-103`）仍通过，未恢复原图下载标签。
- **账目**：`fill.json` / `rule-table.md` / `ledger/**` 只读，未动。
- **e2e**：未动。
- **断言强度**：既有 4 条用例（`:83/:106/:116/:132`）逐字未改，无放宽、无删断言、无 `skip`；新增用例只用 `>=1 + every`，未写死条数（settlement 允许 1 条）。
- **`artifacts/B04/m6-sweep.md`**、UI、其余 artifacts：未动；未用 `--no-verify`。

## 八、五项表态（附机检痕迹）

- **不违反第 2 项（模块化）**：依赖单向 `engine.js → scheduler.js`（`engine.js:1` 单向 import，`scheduler.js` 不反向依赖），`stage` 单一实现未复制；领域脱 UI 三条定向 `28/28` 通过；单文件体积 `count=0`（PowerShell 机检）。
- **不违反第 3 项（禁止补丁套补丁）**：`stage` 从 engine 私有移到 scheduler 后**删除**原实现（Grep 仅 `scheduler.js:4` 一处定义），只保留一个权威实现；失败事件仍只经 `engine.js:155 → scheduler.js:111 failRetryable` 唯一写者；未新建补丁文件、未加覆写/旁路/兼容层、未后置迁移（改动清单 3 文件）。
- **不违反第 4 项（禁止给不存在的东西加判定/校验）**：新增 `stage` 导出有 3 类真实消费者（`verify-readers` `ZERO_READER 0`、`PASS ... keys=823`）；`reTier` 默认 writer 对应 `claimNext:75` 既存场景，非未来回退；未对查询操作加保存判定（afterTask 不整体包裹），负向 `null`／「未知」由 `:132` 用例与 `UNEXPECTED_NULL` 探针保留。
- **不违反第 5 项（良好修改空间）**：阶段标注机制、失败事件写者、三分类映射各仍一处；9 场景共用一张 `SAVE_WRITE_TRIGGERS` 表 + 一个 `assertPersistedSave`，同一事实无重复表示；改动仅 3 文件、无跨层扩散，新增点全部落在既有 `executeTask` try / `atBoundary` / `afterTask` 职责内。

FIX: 9/9 已关闭
