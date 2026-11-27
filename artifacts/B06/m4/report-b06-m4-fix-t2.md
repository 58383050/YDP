# B06 M4 整改 T2 交付报告

## 1. 最后 3 项根因（F-02 / F-04 / F-06）闭环说明

依据 Codex 复审 r2（`artifacts/B06/review/B06-m4-build-second-r2.md`）结论 `PASS 3 / FAIL 3`，已完成全部 3 项收口根因闭环：

1. **F-02（seq 799 · 批次完成门槛纳入 `failed` 自动重试态并持久化 `batch_id` 跨重启）**：
   - `030_download_task_request_identity.sql:5`（`download_task.batch_id`）与 `031_restore_pending.sql:8`（`restore_pending.batch_id`）持久化批次标识；
   - `restore/service.js:18` 为每次手动补回批次生成唯一 `batchId` 并透传至 `download/service.js:152` → `download/repository.js:58` 随任务行落库；
   - `download/repository.js:202#isBatchActive(batchId)` 统一复用 `ACTIVE_STATUSES`（`pending`/`running`/`failed`）查询持久库，经 `download/domain.js:108` → `wiring/download-domain.js:32` → `wiring/restore-domain.js:19` 注入 `pending.js`；
   - `restore/pending.js:93#list()` 与 `onTaskSettled()` 均以 `registeringBatches.has(batchId) || isBatchActive(batchId)` 拦截未结算批次（含 `503` 退避期间与重启重新装配后的在途同批任务），待同批全部任务结算为终态（`completed`/`aborted`）后集中呈现并发布通知。
2. **F-04（seq 798 · 人工确认发生同名改名时同步回写实际 `target_rel_path`）**：
   - `restore/pending.js:162#confirm(id)` 将 `placed.fileRelPath` 作为 `targetRelPath` 传给 `completeTask(row.task_id, { fileSize: placed.fileSize, targetRelPath: placed.fileRelPath, now: clock() })`；
   - `download/repository.js:183#completeConfirmed` 同步更新 `target_rel_path = ?`，确保同名碰撞（如 `-1.png`）后下载历史与下载面板均显示实际保存路径与字节数。
3. **F-06（清理全部剩余只写不读字段与测试专用可选分支）**：
   - 移除 `031_restore_pending.sql`、`restore/pending.js`、`download/runner.js:44#unreadableDto` 中只写不读的 `content_key` 与 `created_at` 列及传参；
   - `download/runner.js:112` 调用 `onTaskSettled?.()` 不再传递无消费者实参 `task.id`；
   - `restore/pending.js:179` 移除缺 `completeTask` 仍可确认的测试专用绕过分支，`800-pending-persist-restart.test.js` 同步传入真实完成回调；
   - `restore/service.js:25` 移除 `batchTracker` 测试专用可选分支，与唯一生产装配一致。

## 2. 探针复跑与仓内沉淀用例

- **复跑 `D:/tmp/b06-m4/review-r2-probe.mjs`**（未改探针原件）：
  - `RETRY_BACKOFF`：`rows: [[9301,"aborted",null],[9302,"failed","download_http_503"]]`、`exposed: []`、`published: 0`（F-02 退避提前暴露已闭环）；
  - `REOPEN_READY`：`tasks: [[9401,"aborted"],[9402,"running"]]`、`oldVisible: []`、`newVisible: []`（F-02 重启失闸已闭环）；
  - `CONFIRM_COLLISION`：`original: "画师甲/9501 p0 画师甲.png"`、`saved: "画师甲/9501 p0 画师甲-1.png"`、`historyPath: "画师甲/9501 p0 画师甲-1.png"`、`panelPath: "画师甲/9501 p0 画师甲-1.png"`（F-04 碰撞回写已闭环）；
  - `DIRECT_CHILD`：`PASS`（保持通过）。
- **仓内沉淀正式用例**：以上三个场景已分别沉淀为 `tests/integration/restore/799-pending-nonblocking.test.js`（退避期间拦截 + 重启重建拦截）与 `tests/integration/restore/798-pending-confirm.test.js`（`-1` 碰撞确认后历史与面板路径字节一致），全部 16 个 seq 测试文件共 25 个子测试均实跑通过。

## 3. 全量门禁实跑结果（最终编辑后）

- **全量单元与集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `TEST_EXIT=0`（dot 计数 `1690` 个通过、0 fail；restore 16 个 seq 文件 spec 实跑 `25 pass / 0 fail / 0 skipped`）。
- **前端构建**：`npm.cmd run build` → `BUILD_EXIT=0`（`dist/web/index.html 0.44 kB`、`assets/index-D20zpm0g.css 781.41 kB`、`assets/index-CczXg2R_.js 458.36 kB`）。
- **四条校验器**：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1454`
- **归属快照**：`node tools/export-contract.mjs --out artifacts/B06/m4/contract-snapshot.json --seqs 795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,1035` → `SNAPSHOT modules=335 seq=112/16 missing=0 state=6`。
- **单文件体积检查**：`CODE_COUNT=0`（`src/server/main.js = 19,977 B`、`src/web/shell/store.js = 16,469 B`、`src/server/restore/pending.js = 7,828 B`、`src/server/download/repository.js = 10,531 B`、`src/server/download/runner.js = 3,887 B`、`src/server/download/service.js = 11,518 B`）。
- **两账一致与基线对账**：
  - `artifacts/B06/fill.json`（74 键，SHA-256 `c299047c22d23bc3225771733003787c0f6d40346e8902bff8af0542058c2c4e`）与 `artifacts/B06/m4/rows-b06-m4.csv`（16 行，SHA-256 `4f884f265251d67f326b90de442ee21c0ebf8c44bbc7cbdcde94a3f28add9fad`）`FIELD_DIFF=0 / LOC_BAD=0`；`contract-snapshot.json` SHA-256 `2a060bb7403a33de99981367b3a74aa67e80cd78e7a0ac958828e7f9326518dc`。
  - 相对 `D:/tmp/b06-m4/baseline.json`（898 项）：`BASE=898 CUR=928 added=30 modified=21 removed=0`。
  - 最新指纹：`node D:/tmp/b05-fp.cjs` → `FILE=927 BYTES=65254 SHA=90892917bad386c590e6cffb23fca9ee47b0f7d1d2333e9ea0a8e38590bc64ba`。

## 4. 最高要求第 2–5 项逐条自证

- **第 2 项（模块化）**：`isBatchActive` 复用 `download/task-status.js#ACTIVE_STATUSES` 经注入边界供补回域调用，补回域仍零直读下载表；`CODE_COUNT=0`，零新增 `extends`，无未登记模块级可变状态（`state=6`）。
- **第 3 项（禁止补丁套补丁）**：批次状态门槛统一落持久库 `batch_id` + `ACTIVE_STATUSES` 单一查询，不再各存一份重启即失的内存完成表；碰撞改名路径直接回写同一 `download_task.target_rel_path`。
- **第 4 项（禁止给不存在的东西加判定、校验）**：彻底清理 `restore_pending` 的 `content_key`/`created_at` 只写列、`runner.js` 的 `onTaskSettled` 废弃实参及 `pending.js`/`service.js` 测试专用可选分支；`verify-readers.mjs` 全仓 `PASS ZERO-READER keys=1454`。
- **第 5 项（必须留下良好的修改空间）**：`batch_id` 与 `completeTask` 接口契约清晰独立，后续 B07 接入管理记录导入触发段无需触动待确认持久化或下载调度内部实现。

B06_M4_FIX_T2: DONE 3 / PARTIAL 0
