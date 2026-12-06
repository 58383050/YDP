# CLOSING-27 一审 r2（F-01 / F-02 / F-03 复核）

- 批次 `B02`，派单记账锚点 `1098`；对象 `artifacts/closing-27/review-r2.md` 的 F-01、F-02、F-03 与 `artifacts/closing-27/rem-r1.md`。
- 基线 `7c043645da8d3efe1bbb152410128dbd58d8b27e`；候选为工作区 9 个已跟踪改动 + 1 个新增测试（`tests/integration/crawl/1098-per-artist-publish.test.mjs`），`dist/web` 未改。
- 候选 10 文件 SHA-256 清单（按路径排序，每行小写文件哈希、空格、仓库相对路径，LF 分隔）的 SHA-256 为 `438b64b7f50cfa57b882c09c8c024ef86eff21a1d7e2fef69f53fa460c04663c`。
- 方法：逐文件读实现与全部调用方；`git diff` 对照基线；只读采样 `.data/r275.db`；独立复跑 review 附录 A/B；用无认领调度器做状态矩阵探针；独立重跑定向/全量测试、E2E、体积、四支校验器与需求包核查。独立日志落系统临时目录，未写入仓库证据目录。

判据 = 项目最高要求五项（`AGENTS.md`「最高要求」原文）。

## 1. F-01 · 导入排队期间不发布、不结算、不关轮

**闭合。**

- 唯一判定点 `src/server/crawl/engine.js:217–220` `whenPublishingAllowed(write)`：`isImportPending()` 为真直接返回，不进入写库。
- 发布/结算/关轮的全部写入口只有两个，均经该判定：
  - `engine.js:222–229` `promoteArtist`（`gates.markScanComplete`，逐画师与整轮两种调用）；
  - `engine.js:248–255` `settlePublishing`（`gates.applySimilarity` 入流、`rounds.closeIfIdle` 结算/快照/关轮）。
- 三条触发路径 `promoteSettledArtists()`（`engine.js:239–246`，`runTasks` 启动时 `:267` 调用）、`afterTask()`（`:231–236`）、`onCoverReady()`（`:120–130` 经 `settlePublishing`）在导入排队期间都不写发布/结算/关轮。`rg` 复核 `markScanComplete`/`applySimilarity`/`closeIfIdle` 的生产调用方只有 `engine.js` 上述两处。
- 导入完成后恢复：`src/server/import/queue.js:64–66` 在 `finally` 中 `resume()`；`src/server/wiring/import-domain.js:39–42` 的 `resume` 注入 `crawlWiring.runTasks()`（`src/server/main.js:206`），再次进入 `promoteSettledArtists()` 兑现。

**可运行证据。**

- 用例 `tests/unit/import/784-pending-admission.test.js:61`「784 import pending pauses publication, settlement and round close writes」：导入排队期间 `releaseSet` 为空、候选仍 `candidate`、`settlement=pending_settle`、轮次 `running`；`queue.drain()` 后再次 `runTasks()` 补发 1 件 `released`。定向重跑通过（见 §4）。
- 复跑 review 附录 A（`7c04364` 引擎与候选同输入、导入全程 pending），独立输出：

```text
HEAD true running candidate
candidate true running candidate
```

候选不再在导入期写 `released`/关轮；与 review-r2 记录的修复前 `closed/released` 相反。

## 2. F-02 · 启动登记不使已完成画师重新依赖上游成功

**闭合。**

- `src/server/crawl/repository.js:81–91` `artistScanComplete(roundId, artistId)`：本轮存在 `done` 任务，且不存在 `running`/`yielding`/`failed_retryable` 任务时成立；`queued` 不撤销既有完成事实（`ARTIST_PUBLISH_BLOCKING_SQL`，`:21–23`，由 `UNSETTLED_TASK_STATES` 派生并排除 `queued`）。
- `repository.js:94–107` `listSettledArtistIds` 与 `artistScanComplete` 同口径，供 `engine.promoteSettledArtists`（`engine.js:239–246`）在 `runTasks()` 开始时兑现；`afterTask`（`:231–236`）逐画师兑现。真实生产顺序 `src/server/main.js:437–438` 的 `register()` → `runTasks()` 已被覆盖。
- 同画师仍有进行中/让位/待重试任务时不发布；整轮未空闲时不关轮（`roundHasUnsettledTasks`，`repository.js:72–77`，口径未改）。

**可运行证据。**

- 用例 `tests/integration/crawl/1098-per-artist-publish.test.mjs:86`「1098 startup registration does not re-block a done artist when its new scan fails upstream」：`register()` 新建 `queued` 任务后，上游失败仍发布 2 件既有候选，失败如实落 `failure` 事件，轮次保持 `running`。定向重跑通过。
- 复跑 review 附录 B（`.data/r275.db` 只读、`round 1`、`hong_bai=293`、真实 `register()` + 调度器 + `runTasks()`），独立输出：

```text
{ upstream: 'ok',    beforeRegistration: 22, afterRegistration: 22, hongVisible: 20, hongCandidate: 0 }
{ upstream: 'fails', beforeRegistration: 22, afterRegistration: 22, hongVisible: 20, hongCandidate: 0 }
```

修复前 review 记录为 `afterRegistration 0`、`fails` 时 `hongVisible 0`；现两种上游结果都发布已持久化完成的 20 件候选。
- 状态矩阵探针（无认领调度器，只走 `promoteSettledArtists`，不执行任务）：

```text
done+queued            { artistScanComplete: true,  released: 1, round: 'running' }
done+failed_retryable  { artistScanComplete: false, released: 0, pending: ['candidate'], round: 'running' }
done+running           { artistScanComplete: false, released: 0, pending: ['candidate'], round: 'running' }
done+yielding          { artistScanComplete: false, released: 0, pending: ['candidate'], round: 'running' }
queued-only            { artistScanComplete: false, released: 0, pending: ['candidate'], round: 'running' }
done-only              { artistScanComplete: true,  released: 1, round: 'closed' }
```

即：启动登记新建的 `queued` 任务不阻断既有完成事实；进行中/让位/待重试仍阻断（GM-144/GM-325）；无 `done` 的画师不发布。

## 3. F-03 · 未定任务状态集合单一权威定义

**按派单范围闭合。**

- `src/server/crawl/repository.js:16–18` 唯一声明 `UNSETTLED_TASK_STATES`（四态）与 `UNSETTLED_TASK_STATES_SQL`；`:21–23` 由同一数组派生 `ARTIST_PUBLISH_BLOCKING_SQL`。
- 三处判定统一引用：`roundHasUnsettledTasks`（`:72–77`，轮次关闭）用四态；`artistScanComplete`（`:81–91`）与 `listSettledArtistIds`（`:94–107`）用派生片段。`rounds.js:51–54`、`engine.js:231–246` 的调用链不再各自硬写状态字面量。
- 旧 `artistHasUnsettledTasks` 已删除（`rg` 无残留）；没有并存判定、旁路或兼容层。

**证据更正（W-01）**：`rem-r1.md` §3 的「`queued', 'running', 'yielding', 'failed_retryable` 只出现在 `repository.js:16`」不成立。全仓仍有四处独立四态字面量：

- `src/server/crawl/round-read-repository.js:21–26` `countUnsettledTasksForArtist`，注释自称「与 closeIfIdle 同口径」，并由 `repository.js:375` 展开进同一仓储对象；
- `src/server/crawl/engine.js:341` `UNFINISHED_TASK_STATES`（移除画师时终止未完成任务）；
- `src/server/crawl/task-view.js:7` `ATTENTION_STATUSES`；
- `src/server/wiring/notification-domain.js:32`、`src/server/crawl/port-observer.js:328` 的内联四态。

其中 `round-read-repository.js` 与 `engine.js` 属 F-03 点名的「未定/未完成」同一事实，仍各自维护一份。派单把 F-03 限定为「`repository.js` 未定任务状态集合单一权威定义」，本轮 Diff 已把 repository.js 内的三个判定点收敛为一个声明；上述四处均为既有代码、非本轮 Diff，且 r1 的 W-03 只点名 repository.js 三处，按 `REVIEW.md` §4.2 不在 r2 升为新 FAIL。登记为 W-01，建议后续由 repository 导出该状态集/查询供 read 面复用，并更正 rem-r1 的 rg 结论。

## 4. 门禁与联动回归

| 门禁 | 独立实测 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/identity/1098-startup-source-discovery.test.mjs tests/integration/crawl/1098-per-artist-publish.test.mjs tests/unit/import/784-pending-admission.test.js` | 退出 0，`tests 25 / pass 25 / fail 0 / skipped 0`，`duration_ms 4380.576` |
| `node --test --test-concurrency=1` | 退出 0，`tests 2764 / pass 2763 / fail 0 / skipped 1`，`duration_ms 720778.2051` |
| 单文件体积：`src`、`tests` 按 pre-commit 扩展名筛 `Length -gt 20000` | `CODE_COUNT=0`；`engine.js 19,911 B`、`repository.js 18,692 B`、`gates.js 4,831 B`、`startup-discovery.js 8,231 B`、`ArtistRow.vue 7,826 B` |
| `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | 末行 `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） |
| `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1969` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files 102 / G 536 / nonG 572 |
| `node node_modules/@playwright/test/cli.js test --config artifacts/closing-27/playwright.config.mjs --output <临时目录> artist-panel/row-state.spec.js` | `9 passed`（10.7s），含 `CLOSING-27` 右对齐与既有 508 两档布局 |

联动消费方：

- 瀑布流 `src/server/waterfall/released-facts.js:18–28` 经 `gates.releaseSet` 消费已发布集合；附录 B 的 `hongVisible=20` 即该读面结果。
- 相似轮 `rounds.closeIfIdle` 的 `onRoundClosed` 回调未改口径；`tests/integration/crawl/gates-flow.test.js:171` 的 GM-325/638 反例在全量中通过。
- `ArtistRow.vue` 本轮未改；E2E 9/9 通过。

## 5. 最高要求五项

| 最高要求 | 审核 |
| --- | --- |
| 1 功能完整 | PASS。F-01、F-02、F-03 各有可运行证据（用例名 + 实际输出）；定向 25/25、全量 0 fail；seq 1098/784 覆盖未丢。 |
| 2 模块化 | PASS。无新增 `extends`、深引用或未登记模块级可变状态；新增四个仓储查询均有生产调用方（`engine.afterTask`/`promoteSettledArtists`）；`engine.js 19,911 B` 未超限。 |
| 3 禁止补丁套补丁 | PASS。旧 `artistHasUnsettledTasks` 已删，发布判定唯一在 `gates`；导入暂停只有一个判定点；无并存实现/旁路/兼容层。 |
| 4 禁止给不存在的东西加判定 | PASS。`whenPublishingAllowed` 只服务现有两个写入口；新增查询与常量均有生产读点；无不可达分支、无「以后可能」回退。 |
| 5 修改空间 | 本轮 Diff PASS。F-03 三个判定点已由同一数组派生，导入暂停单点；残留跨模块四态字面量见 W-01（既有、非本轮 Diff），体积余量见 W-02。 |

## 6. WARNING / 观察（不阻断）

- **W-01（证据表述 + 既有重复）**：`rem-r1.md` §3 的 rg 结论不准确；`round-read-repository.js:21–26`、`engine.js:341`、`task-view.js:7`、`notification-domain.js:32`、`port-observer.js:328` 仍有四态字面量。F-03 的 repository.js 范围已闭合，建议更正报告并另立跨模块收敛项。
- **W-02（体积余量）**：`engine.js` 19,911 B，距 20,000 B 仅 89 B；后续任何新增必须先按功能边界拆分，禁止压缩/生成绕过。
- **W-03（性能观察）**：`promoteSettledArtists` 每个 `runTasks()` 对每个已结算画师扫描一次该轮 `candidate` 集合（`gates.markScanComplete` 内 `listWorksByState`），当前 434 件规模无问题；作品量显著增大时可改为一次取集合，不改变判定。
- **W-04（语义观察）**：`done+queued` 会在新 `queued` 扫描完成前先发布既有候选（探针 `released=1`）。这是 F-02 的既定语义：发布行均已准入且相似度回执成功，后续扫描按增量继续发布；无用户可见缺陷。
- **W-05（环境波动）**：review-r2 全量中的 `799-cross-work-reuse.test.js` 单条失败本轮未复现（全量 0 fail）；按环境级波动记录，不列为本轮回归。

## 7. 结论

F-01、F-02、F-03 按派单范围均已闭合，定向/全量测试、E2E、体积、四支校验器与需求包核查独立复跑通过；最高要求五项在本轮 Diff 上同时成立。存在 1 条证据表述/既有重复告警（W-01）与 1 条体积余量告警（W-02），均不阻断本轮。

CLOSING27_FIRST_R2: PASS
