# CLOSING-27 一审 r3（F-04 / F-05 复核）

- `BATCH=B02`，`SEQ=1098`；对象＝`artifacts/closing-27/review-r3.md` 的 F-04、F-05 与 `artifacts/closing-27/rem-r2.md` 的整改候选。
- 基线 `7c043645da8d3efe1bbb152410128dbd58d8b27e` ＋ 整改 r1 工作区；r2 只改 4 个文件（mtime 2026-12-07 02:51）：
  `src/server/crawl/repository.js`、`src/server/crawl/engine.js`、`src/server/crawl/publishing.js`（新增）、
  `tests/integration/crawl/1098-per-artist-publish.test.mjs`。其余改动文件 mtime 均早于 r1 收尾（0:00—1:49），与 rem-r2 声明一致。
- 本报告未改动任何源码与账目；未提交 git。

## 1. 范围

1. F-04：中断后恢复为 `queued` 的未完成扫描任务，在完成扫描前不提前发布其候选。
2. F-05：启动补发与任务收尾共享同一发布资格权威函数。
3. 门禁：定向/全量 `node --test --test-concurrency=1`、单文件 ≤ 20000 B、四支校验器、需求包核查、最高要求五项。

## 2. F-04 复核：闭合

### 2.1 实现

- 阻断谓词唯一声明：`src/server/crawl/repository.js:23–29` `ARTIST_PUBLISH_BLOCKING_SQL`。
  非 `queued` 的未定态（`running/yielding/failed_retryable`）一律阻断；`queued` 若已持久化
  `progress_json` 或已落 `crawl_task_event` 则阻断。未定态集合由 `repository.js:16` 的
  `UNSETTLED_TASK_STATES` 派生，不另写一份状态表。
- 资格判定唯一入口：`repository.js:88–99` `artistScanComplete`（同轮同画师存在 `done`，且不存在上述阻断任务）。
  `src/server/crawl/publishing.js:18` 只调用它。
- 启动补发与任务收尾：`publishing.js:43–50` `promoteSettledArtists` 与 `:37–40` `afterTask` 都经
  `publishing.js:16–25` `publishArtist`；`engine.js:219`（启动补发）、`:195`（任务收尾）为仅有两个调用点。

### 2.2 可运行证据（常驻用例）

用例：`tests/integration/crawl/1098-per-artist-publish.test.mjs:134`
`1098 interrupted scan restored to queued keeps its candidates unpublished until the scan completes`。

```text
node --test --test-concurrency=1 tests/integration/crawl/1098-per-artist-publish.test.mjs
ℹ tests 5 / ℹ pass 5 / ℹ fail 0 / duration_ms 459.0007
```

断言覆盖：中断任务恢复为 `queued` 且保留 `{"account":0,"record":1}`；上游失败时 `releaseSet` 为空、
401/402 均为 `candidate`、轮次 `running`；上游恢复后同一任务续跑完成，401/402 一并 `released`、轮次 `closed`。

### 2.3 独立重放（review-r3 附录原样场景）

按 review-r3 附录脚本（真实身份仓储、绑定、启动登记、卡片仓储）在仓库根独立重放，输出：

```text
{"persisted":"done-only","beforeFetch":[1],"atFetch":[[1],[1]],"visible":[1],"round":"running"}
{"persisted":"interrupted","beforeFetch":[],"atFetch":[[],[]],"visible":[],"round":"running"}
```

修复前同场景为 `atFetch:[[1,2],[1,2]]`、`visible:[1,2]`（review-r3 §2 F-04）；现中断场景在扫描完成前不再出现 402。
F-02 场景（仅 `done` 任务）仍发布既有完成作品 `[1]`。

### 2.4 独立根因探针

同一状态（`done` 任务 ＋ `queued` 且 `progress_json='{"account":0,"record":1}'`）分别执行旧谓词与新函数：

```text
{"oldPredicate":{"complete":1},"newArtistScanComplete":false}
```

旧谓词把该画师判为「扫描完成」（即修复前的提前成卡路径）；新函数判未完成。

### 2.5 同类排查（重试回队 / 无游标失败）

- 失败回队：`drainTasks` 把 `failed_retryable` 改回 `queued` 时保留 `progress_json`；失败事件已由
  `scheduler.failRetryable` 落库（`scheduler.js` 失败事件写入点）。实测两个 Y 账号、首账号成功次账号持续失败：
  第一次 `runTasks()` 后任务 `queued / fail_count=2 / progress_json={"account":0,"record":1}`，
  已落候选保持 `candidate`；第二次唤醒的每次取数回调看到的已发布集合均为 `[1001]`（仅此前 done 任务的合法作品），
  未完成任务的候选仍不可见；上游恢复后第三次 `runTasks()` 才发布该候选并关轮。
- 无游标但已有失败事件：构造 `queued` ＋ `failure` 事件、无 `progress_json` 的同画师任务，
  `artistScanComplete` 返回 `false`，候选不发布。
- 未开始扫描的新排队任务（启动登记新建，无游标、无事件）不阻断既有完成事实：
  `artistScanComplete` 返回 `true`，F-02 用例（`1098-per-artist-publish.test.mjs:86`）与上述重放均保持通过。

## 3. F-05 复核：闭合

- 全仓检索 `artistScanComplete|publishArtist`：生产代码中资格判定只出现在
  `src/server/crawl/repository.js:88`，调用点只有 `src/server/crawl/publishing.js:18`；
  发布/结算入口只有 `publishing.js:16` `publishArtist`、`:27` `settle`。
- 第二份完整谓词已删除：`listSettledArtistIds` 不存在；旧 `listRoundsByStatus` 在 `src/`、`tests/` 中无残留引用。
  现 `repository.js:102–107` `listRoundArtistIds` 只枚举本轮登记画师，不含资格判断。
- 共享权威的可执行核对：在真实仓储对象上包裹 `artistScanComplete` 计数后运行，
  启动补发路径（`promoteSettledArtists`）调用记录 `["1/21"]`，任务收尾路径（`executeTask` → `afterTask`）
  调用记录 `["1/22"]`——两条路径命中的是同一个仓储函数，不是两份实现。
- 发布/结算编排整体在 `publishing.js`：`engine.js` 仅保留组装（`:37`）与三个调用点（`:133` 封面回执、
  `:195` 任务收尾、`:219` 启动补发）；旧 `afterTask`/`settlePublishing`/`promoteArtist` 均已删除。

## 4. 本轮 Diff 与直接消费方联动回归

- r2 Diff 限 4 文件（见页首 mtime 证据），未触碰 UI、身份发现与既有测试夹具。
- `gates.markScanComplete(roundId, { artistId } = {})` 新签名向后兼容：单参调用仍走整轮分支
  （`tests/unit/crawl/gates.test.js`、`tests/integration/crawl/counters-settlement.test.js` 全绿）。
- `gates.applySimilarity` 去掉 `settling` 前置后，候选期回执仍不入流（`tests/unit/crawl/gates.test.js:86` 断言通过）；
  逐画师发布与跨轮回执兑现（GM-325/638）用例通过。
- 导入暂停消费方：`tests/unit/import/784-pending-admission.test.js` 的 mock 仓储补 `listActiveRounds/listPublishableRounds`，
  新增 `784 import pending pauses publication, settlement and round close writes` 通过（215 例定向集内）。
- UI 非 r2 改动文件；独立执行 CLOSING-27 行右对齐 e2e：
  `node node_modules/@playwright/test/cli.js test --config artifacts/closing-27/playwright.config.mjs --output <临时目录> tests/e2e/artist-panel/row-state.spec.js --grep "CLOSING-27"`
  → `ok 1 ... 1 passed (5.0s)`（PowerShell 把 stderr 的 `NO_COLOR` 警告报成 NativeCommandError，非用例失败）。

## 5. 门禁（本轮独立实测）

| 门禁 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/crawl/1098-per-artist-publish.test.mjs` | exit 0，5 tests / 5 pass / 0 fail |
| `node --test --test-concurrency=1 'tests/unit/crawl/*.test.js' 'tests/integration/crawl/*.test.js' 'tests/integration/crawl/*.test.mjs' tests/unit/import/784-pending-admission.test.js tests/integration/restore/799-cross-work-reuse.test.js` | exit 0，215 tests / 215 pass / 0 fail（55.2 秒） |
| `node --test --test-concurrency=1 tests/integration/identity/1098-startup-source-discovery.test.mjs` | exit 0，17 tests / 17 pass / 0 fail |
| `node --test --test-concurrency=1`（全量） | exit 0，2765 tests / 2764 pass / **0 fail** / 1 skipped（667.7 秒） |
| 钩子扩展名体积检查 `src/`、`tests/` 内 `Length -gt 20000` | `CODE_COUNT=0`；`engine.js=17,688 B`、`repository.js=18,782 B`、`publishing.js=2,316 B` |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | exit 0，`PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1972` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，files 102 / G 536 / nonG 572 |
| `node tools/check-dispatch.mjs artifacts/closing-27/dispatch-first-review-r3.md` | exit 0，`OK ... (11 lines)` |

## 6. 最高要求五项

| 要求 | 结论 | 依据 |
| --- | --- | --- |
| 1 功能完整 | PASS | F-04 由常驻用例 `1098-per-artist-publish.test.mjs:134` 与附录重放闭环（`atFetch:[[],[]]`、`visible:[]`）；F-05 由唯一资格函数与两条路径同函数调用计数闭环；F-01/F-02/F-03 用例仍全绿；全量 0 fail。 |
| 2 模块化 | PASS | 发布/结算编排按功能边界拆入 `publishing.js`，只经注入的 `repository/gates/rounds` 导出面调用，单向依赖 `engine → publishing`；无 `extends`；`publishing.js` 无模块级可变状态；`CODE_COUNT=0`。 |
| 3 禁止补丁套补丁 | PASS | 资格唯一 `repository.artistScanComplete`；发布/结算唯一 `publishing.publishArtist/settle`；旧 `listSettledArtistIds`、`listRoundsByStatus`、engine 内 `afterTask/settlePublishing` 已删除且无残留引用，无兼容层/旁路。 |
| 4 禁止给不存在的东西加判定 | PASS | `listRoundArtistIds/listPublishableRounds/listActiveRounds` 均有生产消费方；`queued` 的 progress/事件分支由真实中断恢复、失败回队路径触发（用例与独立探针均覆盖）；无不可达分支、无「以后可能」回退。 |
| 5 修改空间 | PASS | 未定状态集合单点声明（`repository.js:16`），阻断口径由同一数组派生；资格、发布、结算各一处，修改发布规则不再同步两份 SQL 或两个 engine 函数。 |

## 7. 观察项（不阻断，按 REVIEW.md §2 归 WARNING）

- W-01：`promoteSettledArtists()` 现在每次 `runTasks()` 唤醒都对全部活动轮×画师执行一次 `artistScanComplete` 查询，
  属正确性所需的恢复扫描；轮次/画师规模增大后是重复查询成本，未构成本轮可复现的功能缺陷。
- W-02：`src/server/crawl/artist-panel-read.js:21–41` 的「最近一次成功抓取」展示仍用自身的任务完成谓词
  （`other.status != 'done'`），对「启动新建、尚未开始」的 `queued` 任务比发布资格更严格；
  该文件不在本轮 Diff 内，且只影响行内日期展示，不参与发布判定，记观察不判 FAIL。
- W-03：F-04 谓词的完备性依赖「候选登记只发生在进度游标持久化之后」这一引擎顺序不变量；
  该不变量在 `engine.js` 注释与 `1098-per-artist-publish.test.mjs:134` 中可验证，但无单独的排序不变量用例。记观察。

## 8. 结论

F-04 已闭合：中断/失败回队为 `queued` 的未完成扫描任务按已持久化游标或任务事件阻断发布，扫描完成前候选不成卡；
F-02 的「启动登记新任务不撤销既有完成事实」未被回退。F-05 已闭合：启动补发与任务收尾共用
`repository.artistScanComplete` 与 `publishing.publishArtist` 单一权威，第二份谓词已删除。
定向、联动、全量与各校验门禁全部通过，最高要求五项同时成立。

CLOSING27_FIRST_R3: PASS
