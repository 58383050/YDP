# B06 M4 整改 T1 交付报告

## 1. 6 项阻断根因与 W-01 闭环说明

依据 Codex 全量审核 r1（`artifacts/B06/review/B06-m4-build-second-r1.md`）结论 `FAIL/6`，已完成全部 6 项根因闭环及 W-01 行锚校准：

1. **F-01（seq 797 · 持久化普通执行失败原因并在下载面板呈现）**：
   - `src/server/db/migrations/030_download_task_request_identity.sql:5` 新增 `last_error TEXT` 列；
   - `src/server/download/runner.js:99` 捕获普通异常后传 `String(err?.code || err?.message || 'download_failed')` 给 `repository.js:124#recordFailure(id, now, error)` 落库（完成时 `complete` 与 `completeConfirmed` 同步清空 `last_error = NULL`）；
   - `src/server/download/panel.js:13` 投影 `error: task.last_error ?? null`，`src/web/waterfall/DownloadPanel.vue:23` 在失败任务行展示 `item.error`。
2. **F-02（seq 798/799 + 模块化 · 候选内容查看 + 批次完成集中审核门槛 + 拆分 `RestorePanel.vue`）**：
   - **候选内容查看（798）**：`src/server/restore/pending.js:129#content(id)` 复用 `preview/hd.js#sniffContentType` 嗅探字节——图像返回实际 `image/*` 字节，非图像仅出安全 `text/plain; charset=utf-8` 文本摘要（绝不按 `text/html` 输出），经 `src/server/restore/routes.js:22` `GET /api/restore/pending/:id/content`（附 `X-Content-Type-Options: nosniff`、`Cache-Control: no-store`）与 `src/web/restore/restore-api.js:31#fetchPendingContent` 供待确认审核 UI 预览；
   - **批次完成集中审核（799）**：`restore/service.js:18` 补回提交通过 `pending.beginBatch` / `attachBatchTask` / `endBatch` 追踪同批任务，`download/runner.js:110` 在任务结算后通知 `pending.onTaskSettled()`。同批仍有 `pending`/`running` 任务时，刚入表的待确认项暂存 `heldByBatch`，不提前暴露到 `GET /api/restore/pending` 且不提前发布 `restore-pending`；全批结算后（或重启无在途同批任务时）才集中呈现，同时不打断同批正常下载；
   - **拆分 `RestorePanel.vue` 单一职责**：拆为 `src/web/restore/RestoreMissingList.vue`（5,087 B：无本地文件清单、筛选、跨筛选勾选与直接下载）和 `src/web/restore/RestorePendingReview.vue`（5,089 B：集中审核列表、候选内容预览与确认/删除/重试），`src/web/restore/RestorePanel.vue`（4,199 B）只作轻量模态外壳与数据编排。
3. **F-03（seq 804 · 旧版已登记作品保留 `recorded: true` 历史事实）**：
   - `src/server/restore/missing.js:17` 改为 `recorded: card.owned !== null || card.relPath != null`，使库内存在旧版 `local_file` 记录而新版缺失的作品如实保留 `recorded: true`。
4. **F-04（seq 798 · 人工确认保存计入下载成功统计与历史）**：
   - `src/server/download/repository.js:181#completeConfirmed` 在人工确认落盘成功后将原 `aborted` 任务转为 `completed`（写入 `file_size`/`completed_at` 并按当前 `runEpoch` 更新）；
   - `src/server/wiring/download-domain.js` 经内部闭包装配 `completeTask` 注入 `pending.js:195#confirm(id)`（同步隐藏 `freeNameFor`/`isTaskInFlight`/`completeTask` 不外露到 `createDownloadWiring` 公共返回面）。
5. **F-05（模块化 · 切断补回域对下载表 SQL 列名依赖）**：
   - `src/server/download/runner.js:44#unreadableDto(task)` 将 `download_task` SQL 行映射为驼峰领域 DTO（`{ taskId, artistId, workId, pageKey, tier, angle, contentKey, versionId, targetRelPath }`），`src/server/restore/pending.js:149#intake` 只消费该 DTO。
6. **F-06（清理全部无生产消费者公开面与投影字段）**：
   - `src/web/restore/restore-model.js:5` 移除 `FILTERS` 的 `export`；
   - `src/server/restore/missing.js:12` HTTP 投影移除 `artistId` 与 `sources.status`；
   - `src/server/restore/pending.js:11` `list()` HTTP 投影移除 `tier`/`angle`/`contentKey`/`createdAt`（`retry()` 仍内部从持久化行读取）。
7. **W-01 行锚校准**：`802` 辅助锚点校准为 `src/server/restore/pending.js:241`（`discardForArtist` 定义行），`fill.json` 与 `rows-b06-m4.csv` 全部 16 行同步更新（`FIELD_DIFF=0 / LOC_BAD=0`）。

## 2. 探针复跑与仓内沉淀用例

- **复跑 `D:/tmp/b06-m4/review-r1-probe.mjs`**（未改探针原件）：
  - `GM-265`：`reasonColumns: ["last_error"]`、`panel.error: "download_http_503"`（r1 缺失已反转闭环）；
  - `GM-266/267`：`EARLY_PENDING` 时 `8301` 为 `aborted`、`8302` 为 `running`，待确认清单为空（r1 提前暴露已反转闭环）；
  - `GM-273`：`recorded: true`（r1 误报“从未登记”已反转闭环）；
  - `full undecodable bytes versus wrong size`：`PASS`（保持通过）；
  - 真实移除清理与分拆提交场景已沉淀入仓内 `tests/integration/restore/802-pending-discard.test.js`（真实 `createLibraryServices` + `createDownloadWiring`）与 `tests/unit/restore/804-restore-panel-display.test.js`（`RestoreMissingList.vue` + `RestorePendingReview.vue`）；F-01 至 F-04 场景已全部沉淀入 `795`、`797`、`798`、`799`、`800`、`801`、`802`、`804` 仓内正式用例（16 个 seq 测试文件，22 个子测试全过）。

## 3. 全量门禁实跑结果（最终编辑后）

- **全量单元与集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `TEST_EXIT=0`（dot 计数 `1687` 个通过、0 fail；另 restore 16 个 seq 文件 spec 实跑 `22 pass / 0 fail / 0 skipped`）。
- **前端构建**：`npm.cmd run build` → `BUILD_EXIT=0`（`dist/web/index.html 0.44 kB`、`assets/index-D20zpm0g.css 781.41 kB`、`assets/index-CczXg2R_.js 458.36 kB`）。
- **四条校验器**：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1455`
- **归属快照**：`node tools/export-contract.mjs --out artifacts/B06/m4/contract-snapshot.json --seqs 795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,1035` → `SNAPSHOT modules=335 seq=112/16 missing=0 state=6`。
- **单文件体积检查**：`CODE_COUNT=0`（`main.js = 19,977 B`、`store.js = 16,469 B`、`DownloadPanel.vue = 7,172 B`、`RestorePanel.vue = 4,199 B`、`RestoreMissingList.vue = 5,087 B`、`RestorePendingReview.vue = 5,089 B`、`pending.js = 8,777 B`、`runner.js = 3,900 B`、`repository.js = 10,198 B`）。
- **两账一致与基线对账**：
  - `artifacts/B06/fill.json`（74 键，SHA-256 `e53f2c574d637617be619910820b1a781757d2a7796748d3ba99add108559067`）与 `artifacts/B06/m4/rows-b06-m4.csv`（16 行，SHA-256 `01f4b8f7aeeb1b76a5aa50d056b2b6248e1602ff5e627238976c9505d9f380f0`）`FIELD_DIFF=0 / LOC_BAD=0`；`contract-snapshot.json` SHA-256 `c5a2ca0511ac5c3e883f85a1142b20ea4658026057e96b8431604b4f3fe98e7b`。
  - 相对 `D:/tmp/b06-m4/baseline.json`（898 项）：`BASE=898 CUR=928 added=30 modified=21 removed=0`（新增：11 原 M4 源码/迁移 + 2 拆分组件 `RestoreMissingList.vue` / `RestorePendingReview.vue` + 17 测试/夹具；修改：11 服务端下载/路由/组合根 + 4 前端 + 4 既有测试 + `DownloadPanel.vue` + `fill.json`）。
  - 最新指纹：`node D:/tmp/b05-fp.cjs` → `FILE=927 BYTES=65254 SHA=c3839ae36c540c8662ba76861a4cb606252ef4c6530cc52ee2e0505c0ed67171`。

## 4. 最高要求第 2–5 项逐条自证

- **第 2 项（模块化）**：`runner.js` 通过 `unreadableDto` 映射切断补回域对下载表 SQL 列名的依赖；`createDownloadWiring` 内部闭包接线 `freeNameFor` / `isTaskInFlight` / `completeTask`，不污染域外返回面；`RestorePanel.vue` 拆分为 `RestoreMissingList.vue`（清单与勾选）与 `RestorePendingReview.vue`（集中审核与候选预览）两个单一职责组件；无新增 `extends`，无未登记模块级可变状态（`state=6`），`CODE_COUNT=0`。
- **第 3 项（禁止补丁套补丁）**：`pending.intake` 不留 snake_case 兼容分支；失败原因统一由 `repository.recordFailure` 写入 `download_task.last_error` 并在 `panel.js` + `DownloadPanel.vue` 消费；确认完成复用 `repository.completeConfirmed` 写入同一任务表并由 `panel.js` 投影；候选内容类型嗅探复用 `preview/hd.js#sniffContentType`。
- **第 4 项（禁止给不存在的东西加判定、校验）**：移除 `FILTERS` 导出及 `missing.items()`/`pending.list()` 全部无消费者字段；`verify-readers.mjs` 全仓 `PASS ZERO-READER keys=1455`；无不可达校验分支或空回退。
- **第 5 项（必须留下良好的修改空间）**：补回与下载域仅通过 DTO 与注入回调通信，任一侧存储列演进互不影响；待确认审核与无本地清单分组件后可独立迭代。

B06_M4_FIX_T1: DONE 6 / PARTIAL 0
