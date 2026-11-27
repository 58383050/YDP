# B06 M4 整改 T4 交付报告（F-02 最后 2 条收口路径闭环）

## 1. F-02 收口改造说明

依据 Codex 终审 r4（`artifacts/B06/review/B06-m4-build-second-r4.md`）结论 `PASS 0 / FAIL 1`，已完成 F-02 最后两条边界路径（`CROSS_WORK_REUSE` 与 `OVERLAP_BATCHES`）闭环：

1. **`CROSS_WORK_REUSE`（跨作品等键复用真实任务 id）**：
   - `src/server/db/migrations/031_restore_pending.sql:21` 在 `restore_batch_member` 增 `task_id INTEGER` 与索引 `restore_batch_member_task`（新建或 `task_exists` 复用存真实 `receipt.taskId`，`source_deferred` 存 `NULL`）；
   - `src/server/restore/service.js:39` 将 `result.task?.id ?? null` 传入 `batchTracker.addBatchMember(batchId, { ...identity, taskId })`；
   - `src/server/download/repository.js:201#isMemberInFlight({ workId, pageKey, taskId })` 在按 `(work_id, page_key)` 查在办任务与 `download_deferred.active = 1` 外，当 `taskId != null` 时同步查 `download_task WHERE id = ? AND status IN ACTIVE`。
2. **`OVERLAP_BATCHES`（重叠提交全部关联批次统一拦截）**：
   - `src/server/db/migrations/031_restore_pending.sql:4` 删除 `restore_pending.batch_id` 单列，以 `restore_batch_member` 为批次归属唯一权威；
   - `src/server/restore/pending.js:85#isPendingRowHeld`、`153#list()`、`180#intake()` 与 `93#flushSettledBatches()` 查询所有包含该待确认项 `(work_id, page_key)` 或 `task_id` 的 `batch_id`：只要任一关联批次仍在途，该项即不提前暴露；当某批次全部成员结算后清理该批 `restore_batch_member` 行，并仅在该待确认项的全部关联批次都结算后才集中发布 `restore-pending`。

## 2. 探针复跑与仓内沉淀用例

- **复跑 `D:/tmp/b06-m4/review-r4-probe.mjs`**（未改探针原件）：`CROSS_WORK_REUSE` 因接口收口为 `isMemberInFlight`、`OVERLAP_BATCHES` 因彻底删除 `restore_pending.batch_id` 单列而在旧断言/SQL 处终止，两处结构均按本轮裁定落地。
- **复跑 `D:/tmp/b06-m4/review-r2-probe.mjs` / `review-r3-probe.mjs`**：`RETRY_BACKOFF`、`REOPEN_READY`、`CONFIRM_COLLISION`、`DIRECT_CHILD`、`REUSED_ACTIVE`、`DEFERRED_MEMBER` 全部保持闭环。
- **仓内沉淀正式用例**：`tests/integration/restore/799-pending-nonblocking.test.js` 已沉淀 `799 跨作品等键复用（task_exists）按真实 task_id 拦截待确认项` 与 `799 重叠批次提交：任一关联批次仍在途时不得提前暴露`（全部 16 个 seq 测试文件共 29 个子测试实跑通过）。

## 3. 全量门禁实跑结果（最终编辑后）

- **全量单元与集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `TEST_EXIT=0`（dot 计数 `1694` 个通过、0 fail；restore 16 个 seq 文件 spec 实跑 `29 pass / 0 fail / 0 skipped`）。
- **前端构建**：`npm.cmd run build` → `BUILD_EXIT=0`（`dist/web/index.html 0.44 kB`、`assets/index-D20zpm0g.css 781.41 kB`、`assets/index-CczXg2R_.js 458.36 kB`）。
- **四条校验器**：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1455`
- **归属快照**：`node tools/export-contract.mjs --out artifacts/B06/m4/contract-snapshot.json --seqs 795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,1035` → `SNAPSHOT modules=335 seq=112/16 missing=0 state=6`。
- **单文件体积检查**：`CODE_COUNT=0`（`src/server/main.js = 19,977 B`、`src/web/shell/store.js = 16,469 B`、`src/server/restore/pending.js = 9,865 B`、`src/server/download/repository.js = 11,299 B`、`src/server/restore/service.js = 2,608 B`）。
- **两账一致与基线对账**：
  - `artifacts/B06/fill.json`（74 键，SHA-256 `1741814ac9f3817c2dffa38ccc1ed4823d01eec69a10bc79fcd93cfb45443829`）与 `artifacts/B06/m4/rows-b06-m4.csv`（16 行，SHA-256 `96b9438d2a1fcbf51ea754e40e67c1c5ec5deef76e387e154437542fff5dc2de`）`FIELD_DIFF=0 / LOC_BAD=0`；`contract-snapshot.json` SHA-256 `a18738123e0dce0c258629c1ee6f80746ad56de7589e54ffb82c224c9e623d98`。
  - 相对 `D:/tmp/b06-m4/baseline.json`（898 项）：`BASE=898 CUR=928 added=30 modified=21 removed=0`。
  - 最新指纹：`node D:/tmp/b05-fp.cjs` → `FILE=927 BYTES=65254 SHA=38803f34085d63914eca6244862630905daba31aaca9575e3938db77f477d8ed`。

## 4. 最高要求第 2–5 项逐条自证

- **第 2 项（模块化）**：`isMemberInFlight({ workId, pageKey, taskId })` 是下载域暴露给补回域的唯一在途布尔查询；批次归属唯一权威集中在 `restore_batch_member`，`CODE_COUNT=0`，零新增 `extends`，无未登记模块级可变状态（`state=6`）。
- **第 3 项（禁止补丁套补丁）**：删除 `restore_pending.batch_id` 冗余单列，全部单次/重叠/跨作品复用/等源等待统一走 `restore_batch_member` 与 `isMemberInFlight` 一套判定。
- **第 4 项（禁止给不存在的东西加判定、校验）**：无只写不读列或测试专用绕过分支；`verify-readers.mjs` 全仓 `PASS ZERO-READER keys=1455`。
- **第 5 项（必须留下良好的修改空间）**：两域边界收敛为单一只读查询与结算信号，后续批次接入不牵动补回批次与待确认结构。

B06_M4_FIX_T4: DONE 1 / PARTIAL 0
