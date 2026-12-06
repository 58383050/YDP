# CLOSING-27 整改 r1（F-01 / F-02 / F-03）

- `BATCH=B02`，`SEQ=1098`；对象 `artifacts/closing-27/review-r2.md` 的 F-01、F-02、F-03。
- 基线 `7c043645da8d3efe1bbb152410128dbd58d8b27e`；本单不提交 git。
- 改动文件：`src/server/crawl/engine.js`、`src/server/crawl/repository.js`、
  `tests/unit/import/784-pending-admission.test.js`、
  `tests/integration/crawl/1098-per-artist-publish.test.mjs`、
  `tests/unit/crawl/_crawl-fixture.js`。

## 1. F-01：管理导入排队期间不得执行发布与结算写入

### 改法

- `engine.js:217–220` 新增唯一判定点 `whenPublishingAllowed(write)`：`isImportPending()` 为真时
  直接返回，不进入任何发布写库。
- `engine.js:222–229` `promoteArtist`（发布集合写入 `markScanComplete`）与
  `engine.js:248–255` `settlePublishing`（入流 `applySimilarity`、结算/关轮 `closeIfIdle`）
  是发布/结算/关轮的全部写入口，二者均经该判定。`drainTasks`/`enqueueRescan` 的循环顶检查保留。
- 因此 `promoteSettledArtists()`（启动补发）、`afterTask()`（执行中任务完成后的收尾）、
  `onCoverReady()`（封面回执）三条触发路径在导入排队期间都不写发布/结算/关轮。

### 红态（实现前，同一用例）

用例：`tests/unit/import/784-pending-admission.test.js:61`
`784 import pending pauses publication, settlement and round close writes`。

```text
✖ 784 import pending pauses publication, settlement and round close writes (74.6362ms)
  AssertionError [ERR_ASSERTION]: 导入排队期间不发布
  1 !== 0
```

### 绿态

```text
node --test --test-concurrency=1 tests/integration/crawl/1098-per-artist-publish.test.mjs tests/unit/import/784-pending-admission.test.js
tests 8 / pass 8 / fail 0
```

用例断言：导入排队期间 `releaseSet` 为空、候选仍为 `candidate`、`settlement` 仍为
`pending_settle`、轮次仍为 `running`；导入完成后再次 `runTasks()`，既有已完成作品补发为
`released`。

复跑 review 附录 A（`7c04364` 引擎与候选同输入、导入全程 pending）：

```text
HEAD pending=true round=running work=candidate/pending_settle
candidate pending=true round=running work=candidate/pending_settle
```

候选不再在导入期写 `released`/关轮（修复前 review 记录为 `closed/released`）。

## 2. F-02：启动登记不得使已完成作品重新依赖上游取数成功

### 改法

- `repository.js:81–92` `artistScanComplete(roundId, artistId)`：本轮存在 `done` 任务，且不存在
  `running`/`yielding`/`failed_retryable` 任务时，才认定该画师已持久化扫描完成、可发布。
  尚未开始的 `queued` 任务不撤销既有完成事实；进行中/让位/待重试仍阻断（GM-144/GM-325）。
- `repository.js:94–107` `listSettledArtistIds` 与 `artistScanComplete` 同口径，供启动补发枚举。
- `engine.js:231–236` `afterTask` 改用 `artistScanComplete`；`promoteSettledArtists`
  （`engine.js:239–246`）在 `runTasks()` 开始时先兑现这些画师的既有候选。
- 真实库中 `hong_bai` 的账号 `first_full_done=0`，`register()` 新建的是 `full_history` 任务；
  故判定按任务状态（queued 未开始）而非 scope，避免把该场景漏掉。

### 红态（实现前，同一用例）

用例：`tests/integration/crawl/1098-per-artist-publish.test.mjs:86`
`1098 startup registration does not re-block a done artist when its new scan fails upstream`。

```text
✖ 1098 startup registration does not re-block a done artist when its new scan fails upstream (63.3799ms)
  AssertionError [ERR_ASSERTION]: 上游失败仍发布已持久化完成的合法候选
  + actual - expected
  + []
  - [7, 7]
```

### 绿态

同一用例通过：`register()` 新建 queued 任务后，`runTasks()` 仍先发布该画师既有合法候选；
本次上游失败如实落 `failure` 事件（`reason=upstream unavailable`），轮次保持 `running`。

以 review 附录 B 的真实库快照复跑（`.data/r275.db` 只读、`hong_bai=293`、`round 1`）：

```text
{ upstream: 'ok',    beforeRegistration: 22, afterRegistration: 22, hongVisible: 20, hongCandidate: 0 }
{ upstream: 'fails', beforeRegistration: 22, afterRegistration: 22, hongVisible: 20, hongCandidate: 0 }
```

修复前 review 记录为 `afterRegistration 0`、`fails` 时 `hongVisible 0`；现两种上游结果下
已持久化完成的 20 件候选都进入瀑布流已发布集合。

## 3. F-03：未定任务状态集合单一权威定义

- `repository.js:16–18` 唯一声明 `UNSETTLED_TASK_STATES`（四态）与生成 SQL 的
  `UNSETTLED_TASK_STATES_SQL`。
- `repository.js:21–23` 由同一数组派生 `ARTIST_PUBLISH_BLOCKING_SQL`（排除尚未开始的 queued），
  不再另写状态字面量。
- 三处判定统一引用：`roundHasUnsettledTasks`（`repository.js:72–78`）用四态；
  `artistScanComplete`（`:81–92`）与 `listSettledArtistIds`（`:94–107`）用派生片段。
- `rg` 结果：`queued', 'running', 'yielding', 'failed_retryable` 只出现在 `repository.js:16`。

## 4. 门禁

| 门禁 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/crawl/1098-per-artist-publish.test.mjs tests/unit/import/784-pending-admission.test.js` | `tests 8 / pass 8 / fail 0` |
| `node --test --test-concurrency=1`（全量） | `tests 2764 / pass 2763 / fail 0 / skipped 1`，`duration_ms 646438.9338` |
| 单文件体积（`src/`、`tests/` 代码扩展名，`Length -gt 20000`） | `CODE_COUNT=0`；`engine.js=19911 B`、`repository.js=18692 B` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1969` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files 102 / G 536 / nonG 572 |

## 5. 最高要求第 2—5 项自证

- **第 2 项 模块化**：engine 仍只消费 `repository`/`gates`/`rounds` 既有导出；新增判定落在
  `repository.js` 的既有查询面，未新增深引用、`extends` 或模块级可变状态（新增均为 `const`）。
  `whenPublishingAllowed` 只编排既有写入口，不承载领域规则。
- **第 3 项 禁止补丁套补丁**：直接改 `artistScanComplete`/`listSettledArtistIds` 的唯一发布判定与
  engine 的两个写入口；旧 `artistHasUnsettledTasks` 已删除，没有并存判定、旁路或兼容层。
- **第 4 项 禁止给不存在的东西加判定**：新增 `artistScanComplete`、`listSettledArtistIds`
  均有生产调用方（`engine.afterTask`、`engine.promoteSettledArtists`）；`whenPublishingAllowed`
  只服务现有两个写入口；无不可达分支、无「以后可能」回退。
- **第 5 项 修改空间**：未定状态集合只在 `repository.js:16` 声明一次，画师发布判定由同一数组
  派生；导入暂停只有一个判定点；`engine.js` 19,911 B，未触 20 KB 上限。

未提交 git；工作区改动即为本单交付。
