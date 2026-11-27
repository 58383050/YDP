# B06 M4 整改 T3 交付报告（F-02 三轮熔断重构）

## 1. F-02 单一持久权威重构说明

依据 Codex 终审 r3（`artifacts/B06/review/B06-m4-build-second-r3.md`）结论 `PASS 2 / FAIL 1` 与 `REVIEW.md` §4.1 三轮熔断机制，彻底重构批次完成门槛，不再向 `download_task` 打 `batch_id` 补丁：

1. **移除 `download_task.batch_id` 耦合**：
   - `030_download_task_request_identity.sql`（3 行 DDL：`page_key`、`tier`、`last_error`）移除 `batch_id`；
   - `download/service.js`、`download/repository.js#createTask`、`download/runner.js#unreadableDto` 移除所有 `batchId` 透传与存储列。
2. **建立持久表 `restore_batch_member`（统一覆盖新建 / 复用在办 / 来源等待三类成员）**：
   - `031_restore_pending.sql:22` 新增 `restore_batch_member(batch_id TEXT NOT NULL, work_id INTEGER NOT NULL, page_key TEXT NOT NULL DEFAULT '', PRIMARY KEY (batch_id, work_id, page_key))` 及索引 `restore_batch_member_card`；
   - `restore/service.js:38` 补回提交对所有已受理成员（无论新建任务、`task_exists` 复用在办任务还是 `source_deferred` 来源等待）一律调用 `batchTracker.addBatchMember(batchId, identity)` 落库，同批受理窗口由 `registeringBatches` 护栏防抢跑；
   - `restore/pending.js:150#intake` 按 `(workId, pageKey)` 关联当前未结算批次（优先查 `registeringBatches`，否则查 `restore_batch_member` 最新 `batch_id`）并存入 `restore_pending.batch_id`。
3. **下载域只读布尔查询 `isCardInFlight` 与全路径结算通知**：
   - `download/repository.js:201#isCardInFlight(workId, pageKey)` 统一判断该卡片在 `download_task` 存在 `ACTIVE_STATUSES` 行（`pending`/`running`/`failed`）或 `download_deferred` 存在 `active = 1` 行；
   - `download/domain.js:72` 在 `deferred.release` 实际释放等待行（含 400 永久释放）时调用 `pending.onTaskSettled()`，与 `runner.js:111` 结算及 `domain.js#abortForArtist` 共用同一放行检查；
   - `restore/pending.js:123#list()` 与 `flushSettledBatches()` 只要某 `batch_id` 在 `restore_batch_member` 中任一成员满足 `isCardInFlight`，即暂缓暴露；全批成员结算后清理该批 `restore_batch_member` 行并集中发布 `restore-pending`。

## 2. 探针复跑与仓内沉淀用例

- **复跑 `D:/tmp/b06-m4/review-r3-probe.mjs`**（未改探针原件）：
  - `REUSED_ACTIVE`：`rows: [[9702,"running",true],[9701,"aborted",true]]`、`exposed: []`、`published: 0`（复用在办任务期间不提前暴露）；
  - `DEFERRED_MEMBER`：`waiting: [9802]`、`receipt.reason: "source_deferred"`、`exposed: []`（来源等待期间不提前暴露）。
- **复跑 `D:/tmp/b06-m4/review-r2-probe.mjs`**（未改探针原件）：
  - `RETRY_BACKOFF`：`exposed: []`、`published: 0`（503 退避期间拦截保持闭合）；
  - `REOPEN_READY`：`oldVisible: []`、`newVisible: []`（重启重建拦截保持闭合）；
  - `CONFIRM_COLLISION`：`historyPath === saved && panelPath === saved`（保持闭合）；
  - `DIRECT_CHILD`：`PASS`。
- **仓内沉淀正式用例**：`tests/integration/restore/799-pending-nonblocking.test.js` 新增 `task_exists` 复用在办拦截用例与 `source_deferred` 等待期/恢复入队期/400 永久释放放行用例（全部 16 个 seq 测试文件共 27 个子测试实跑通过）。

## 3. 全量门禁实跑结果（最终编辑后）

- **全量单元与集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `TEST_EXIT=0`（dot 计数 `1692` 个通过、0 fail；restore 16 个 seq 文件 spec 实跑 `27 pass / 0 fail / 0 skipped`）。
- **前端构建**：`npm.cmd run build` → `BUILD_EXIT=0`（`dist/web/index.html 0.44 kB`、`assets/index-D20zpm0g.css 781.41 kB`、`assets/index-CczXg2R_.js 458.36 kB`）。
- **四条校验器**：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1455`
- **归属快照**：`node tools/export-contract.mjs --out artifacts/B06/m4/contract-snapshot.json --seqs 795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,1035` → `SNAPSHOT modules=335 seq=112/16 missing=0 state=6`。
- **单文件体积检查**：`CODE_COUNT=0`（`src/server/main.js = 19,977 B`、`src/web/shell/store.js = 16,469 B`、`src/server/restore/pending.js = 8,959 B`、`src/server/download/repository.js = 11,070 B`、`src/server/download/runner.js = 3,849 B`、`src/server/download/service.js = 11,481 B`）。
- **两账一致与基线对账**：
  - `artifacts/B06/fill.json`（74 键，SHA-256 `b8567400e650b08f79f655e1065bb8f1c5a0ebd7624c8c6f0db6a1640691ea46`）与 `artifacts/B06/m4/rows-b06-m4.csv`（16 行，SHA-256 `5a72a6997abf3d7ee7de14e595d5d997a0746bd115fb0ce436bf4dd7758ceba0`）`FIELD_DIFF=0 / LOC_BAD=0`；`contract-snapshot.json` SHA-256 `e6b25ec220c9c01ebf1148acb99d4331a9b205d8a442079f7f6ccaa0d93f109d`。
  - 相对 `D:/tmp/b06-m4/baseline.json`（898 项）：`BASE=898 CUR=928 added=30 modified=21 removed=0`。
  - 最新指纹：`node D:/tmp/b05-fp.cjs` → `FILE=927 BYTES=65254 SHA=d80c4e7f8942d3d41531293b3434da0ecc62d805c6acc1b7783c266f4704f004`。

## 4. 最高要求第 2–5 项逐条自证

- **第 2 项（模块化）**：补回批次成员事实完全留在补回域 `restore_batch_member` 表；下载域去掉了 `batch_id` 列耦合，只经组合根闭包暴露单一只读布尔查询 `isCardInFlight(workId, pageKey)`；`CODE_COUNT=0`，零新增 `extends`，无未登记模块级可变状态（`state=6`）。
- **第 3 项（禁止补丁套补丁）**：以单一持久成员表 `restore_batch_member` 统一表达新建任务、复用在办任务与来源等待三类成员，消除任何针对特殊状态打补丁的双套逻辑。
- **第 4 项（禁止给不存在的东西加判定、校验）**：删除 `download_task.batch_id` 及所有 `batchId` 透传参数；`verify-readers.mjs` 全仓 `PASS ZERO-READER keys=1455`。
- **第 5 项（必须留下良好的修改空间）**：下载域完全不知晓“补回批次”概念，两域仅靠 `isCardInFlight` 与 `onTaskSettled` 两个窄接口协作，后续改动互不牵连。

B06_M4_FIX_T3: DONE 1 / PARTIAL 0
