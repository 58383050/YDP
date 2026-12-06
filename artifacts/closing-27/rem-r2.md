# CLOSING-27 整改 r2（F-04 / F-05）

- `BATCH=B02`，`SEQ=1098`；对象 `artifacts/closing-27/review-r3.md` 的 F-04、F-05。
- 基线 `7c043645da8d3efe1bbb152410128dbd58d8b27e` ＋ 整改 r1 工作区；本单不提交 git。
- 改动文件：`src/server/crawl/repository.js`、`src/server/crawl/engine.js`、
  `src/server/crawl/publishing.js`（新增）、`tests/integration/crawl/1098-per-artist-publish.test.mjs`。

## 1. F-04：中断恢复为 queued 的未完成扫描不得提前发布

### 根因

`repository.js` 原 `ARTIST_PUBLISH_BLOCKING_SQL` 把全部 `queued` 排除在阻断态之外。
`startup.js:22–26` 的 `register()` 先 `scheduler.recover()`（`scheduler.js:128–133` 把
`running`/`yielding` 恢复为 `queued`，保留 `progress_json`），随后 `promoteSettledArtists()`
按画师补发；该画师只要另有一个 `done` 任务即被判定「扫描完成」，其候选（含中断任务已落
成功回执的作品）全部置 `gate_pending` 并立即入流。

### 改法

- `repository.js:23–29`：阻断谓词改为「非 queued 的未定态（running/yielding/failed_retryable）
  一律阻断；queued 若已收到执行进度（`progress_json IS NOT NULL`）或已落任务事件则阻断」。
  只有「从未开始扫描」的排队任务（启动登记为已 done 画师新建，无游标、无事件）不撤销既有
  完成事实，保留 F-02 的修复。
- `repository.js:88–99`：`artistScanComplete` 仍是画师发布资格的唯一谓词；`repository.js:95`
  直接引用上述片段（不再出现第二份 `EXISTS(done) AND NOT EXISTS(blocking)`）。
- 事件判定的依据：作品准入与候选登记只发生在进度游标持久化之后（`engine.js:174–176`），
  故「无游标且无事件」的 queued 任务不可能拥有候选；中断恢复与失败回队的任务必有游标或
  失败事件（`scheduler.js:111–125`、`engine.js:242–243`）。

### 红态（实现前，同一用例）

用例：`tests/integration/crawl/1098-per-artist-publish.test.mjs:134`
`1098 interrupted scan restored to queued keeps its candidates unpublished until the scan completes`。

```text
✖ 1098 interrupted scan restored to queued keeps its candidates unpublished until the scan completes
  AssertionError [ERR_ASSERTION]: 未完成扫描前该画师候选不得成卡
  + [ { work_id: 401, release_state: 'released' }, { work_id: 402, release_state: 'released' } ]
  - []
```

根因探针（同一状态：done 任务 ＋ queued 且 `progress_json='{"account":0,"record":1}'`）：

```text
old predicate (queued excluded entirely): 1
new artistScanComplete (queued with progress blocks): false
```

### 绿态

```text
node --test --test-concurrency=1 tests/integration/crawl/1098-per-artist-publish.test.mjs
tests 5 / pass 5 / fail 0
```

用例断言：未完成扫描前 `releaseSet` 为空、401/402 均为 `candidate`、轮次 `running`；上游恢复后
同一任务续跑完成，两条已持久化成功回执的候选一并 `released`，轮次 `closed`。

按 review 附录原样重放（真实身份仓储、绑定、启动登记、卡片仓储）：

```text
{"persisted":"done-only","atFetch":[[1],[1]],"visible":[1],"round":"running"}
{"persisted":"interrupted","atFetch":[[],[]],"visible":[],"round":"running"}
```

F-02 场景仍发布既有完成作品 `[1]`；中断场景在扫描完成前不再出现 `[1,2]`。

## 2. F-05：发布资格与发布/结算合并为单一权威

- 资格判定唯一实现：`repository.js:88–99` `artistScanComplete`。原 `listSettledArtistIds`
  （第二份完整谓词）删除，改为 `repository.js:102–107` `listRoundArtistIds`——只枚举本轮
  登记过的画师，不含任何资格判定。
- 发布/结算唯一入口：`publishing.js:16–24` `publishArtist`（资格 → 逐画师 `markScanComplete`
  → 整轮空闲时全体入待发布）；`publishing.js:37–40` `afterTask` 与 `:43–50`
  `promoteSettledArtists` 都只调用它，不再各自实现资格判断；`:27–34` `settle` 是入流与关轮
  的唯一写点。
- `engine.js:37` 组装 `createPublishing({ repository, gates, rounds, isImportPending })`；
  调用点只剩 `engine.js:133`（封面回执）、`:195`（任务收尾）、`:219`（启动补发）。
  `engine.js` 由 19,911 B 降至 17,688 B。

## 3. 门禁

| 门禁 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/crawl/1098-per-artist-publish.test.mjs` | exit 0，5 tests / 5 pass / 0 fail |
| `node --test --test-concurrency=1 'tests/unit/crawl/*.test.js' 'tests/integration/crawl/*.test.js' 'tests/integration/crawl/*.test.mjs' tests/unit/import/784-pending-admission.test.js tests/integration/restore/799-cross-work-reuse.test.js` | exit 0，215 tests / 215 pass / 0 fail |
| `node --test --test-concurrency=1`（全量） | exit 0，2765 tests / 2764 pass / 0 fail / 1 skipped，704.4 秒 |
| 钩子代码扩展名检查 `src/`、`tests/` 内 `Length -gt 20000` | `CODE_COUNT=0`；`engine.js=17,688 B`、`repository.js=18,782 B`、`publishing.js=2,316 B` |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | exit 0，`PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1972` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，files 102 / G 536 / nonG 572 |

全量日志：`artifacts/closing-27/rem-r2-full-test.log`。

## 4. 最高要求第 2—5 项自证

- **第 2 项 模块化**：发布/结算编排从 `engine.js` 按功能边界拆到 `publishing.js`，只经注入的
  `repository`/`gates`/`rounds` 接口调用；`engine.js` 不深引用其内部。新模块无 `extends`、
  无模块级可变状态（全部为函数内闭包/参数），领域逻辑可脱离 UI 单测（现有 crawl 用例即证）。
  单文件体积 count=0。
- **第 3 项 禁止补丁套补丁**：画师发布资格只有 `repository.artistScanComplete` 一处；
  发布/结算只有 `publishing.publishArtist`/`settle` 一处。旧 `listSettledArtistIds` 与 engine
  内重复的 `promoteArtist`/`afterTask`/`settlePublishing` 已删除，无并存实现、无旁路或兼容层。
- **第 4 项 禁止给不存在的东西加判定**：新增 `listRoundArtistIds` 由 `promoteSettledArtists`
  实际消费；`ARTIST_PUBLISH_BLOCKING_SQL` 的 queued 分支由真实恢复/回队路径触发（新用例与
  review 重放均覆盖）；无不可达分支、无「以后可能」回退。
- **第 5 项 修改空间**：未定状态集合仍只在 `repository.js:16` 声明，阻断口径由同一数组派生；
  资格、发布、结算各只有一处，修改发布规则不再需要同步两份 SQL 或两个 engine 函数；
  导入暂停判定随 `publishing.js` 单点保留。

未提交 git；工作区改动即为本单交付。
