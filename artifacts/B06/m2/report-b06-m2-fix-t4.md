# B06 M2 整改 T4 交付报告（R1/R3/R4/R7/R9）

依据 Codex 全量审核 r4 结论（`artifacts/B06/review/B06-m2-build-second-r4.md`，`PASS 4 / FAIL 5`）及 `REVIEW.md` §4 三轮熔断规范，已完成剩余全部 5 项（R1/R3/R4/R7/R9）及同类隐患（`DownloadPanel.vue` 请求/提交时序）的根治重构、仓内正式用例沉淀、全量门禁复跑与 17 行账目校准。未修改 `D:/tmp/b06-m2/ui-r4-redownload-state.test.mjs`、`D:/tmp/b06-m2/domain-r4.test.mjs`、`D:/tmp/b06-m2/buffered-retry-r4.test.mjs` 及任何 M1 探针，未执行 git 写操作。

## 1. r4 探针红态与改后实测对照

整改前原样运行 r4 探针（6/6 PASS 命中 r4 所指缺陷）：
- **R1**：`REDOWNLOAD_STATE_DROPPED captured_200=downloaded later_http=503 card=deleted requests=2`
- **R3**：`ORIGINAL_PARTIAL_WRITE final=false parts=1 bytes=2`、`BUFFERED_RETRY_PART first=failed retry=completed final=true residual_bytes=2 rot=90`
- **R7**：`WAITING_ROW_REUSE old_revision=1 new_revision=1 accepted_tier=4 accepted_angle=180 row_after=null tasks=0`、`OLDER_CLICK newer_click=4/180 final_file=画师甲/2/yande.re 224.jpg angle=90`

整改后复跑同一 r4 探针，5 项缺陷全部反转消除（`CLEANUP_POSITIVE` 正向用例保持 PASS）：
- **R1（`ui-r4-redownload-state.test.mjs`）**：失败的 503 请求不再作废在途 200 成功响应，卡片状态更新为 `'downloaded'`（探针断言旧缺陷 `'deleted'` 相应反转：`actual: 'downloaded', expected: 'deleted'`）；且复跑 r3 同版本防倒序用例 `a later completion reply is overwritten by an older same-version pending reply` 仍保持 `'downloaded'` 不覆回。
- **R3（`domain-r4.test.mjs` & `buffered-retry-r4.test.mjs`）**：缓冲原图部分写入遇 `ENOSPC` 立即清除 `.jpg.part-`，两支探针均无任何残留 `.part-`（探针期望旧残留文件时触发 `ENOENT` / `parts[0] === undefined`）。
- **R7（`domain-r4.test.mjs`）**：
  - `WAITING_ROW_REUSE old_revision=1 new_revision=2 accepted_tier=4 accepted_angle=180 row_after={"workId":223,"pageKey":"p0","tier":4,"angle":180} tasks=0`（删除重建后 `revision` 单调递增 `1 → 2` 不复位，旧 400 重试不再误删新等待行）；
  - `OLDER_CLICK newer_click=4/180 final_file=画师甲/4/yande.re 224.jpg angle=180`（延迟首次点击不再覆盖新点击，最终按 `4/180` 建单落盘）。
- **正向清理不退化**：`CLEANUP_POSITIVE status=failed retry_timers=1 unhandled=0` PASS。

## 2. R1/R3/R4/R7/R9 根治重构与落点

| 编号 | 根治方案与职责整理 | 落点与仓内用例 |
|---|---|---|
| **R1** | 重构 `createDownloadStateSync()` 时序模型：`nextSeq` 随发起递增，`appliedSeq` 仅在 200 成功状态实际合入时推进；失败请求（如 503 或异常）绝不推进 `appliedSeq`，既丢弃早于 `appliedSeq` 的同版本旧响应，也不作废已在途的成功响应，并守住浏览 `version`。同构模式一并扫清 `DownloadPanel.vue` `load()`（`nextSeq` + `appliedSeq`，失败不推进 `appliedSeq`）。 | `src/web/waterfall/download-states-api.js`、`src/web/waterfall/DownloadPanel.vue`；用例 `tests/unit/download/r1-r7-fixes.test.js`（`R1 同版本在途下载状态请求防乱序：迟到旧响应不覆回未下载`、`R1 较新状态查询 503 失败不作废在途 200 成功角标状态`） |
| **R3** | 在 `writer.js` 抽出单一暂存/清理原语 `safeUnlink` 与 `stageFile`，缓冲原图写 `.part-`（`writeOriginal`）、流式初始占位（`createOriginalSink`）及边车写入（`stageSidecar`）统一经 `stageFile` 落盘，任一部分写入遇 `ENOSPC` 等磁盘故障立即删除 `.part-` 临时文件后抛错退场。 | `src/server/download/writer.js`；用例 `tests/unit/download/r1-r7-fixes.test.js`（`R3 缓冲原图部分写入遇 ENOSPC 立即清理 .jpg.part- 且不残留`） |
| **R4** | 库重下路由只接收已解析单卡，生产路径不可能构造批量 `items[]`；移除 `src/server/library/routes.js` 不可达的 `!result.accepted` 分支，并清理 `tests/unit/download/r1-r7-fixes.test.js` 中对应的伪造夹具测试，改为覆盖真实 `source_deferred`（200）与 `redownload_source_unavailable`（404）路径，同时保留 `download/routes.js` 通用入口的批量拒绝。 | `src/server/library/routes.js`、`tests/unit/download/r1-r7-fixes.test.js`（`R4/R9 通用下载消费 accepted；库重下走真实暂缓/404 无死分支；download-states-api 仅导出同步工厂`） |
| **R7** | 1. 在 `service.js` `requestCard` 同步入口（`await` 之前）为每张卡分配单调递增 `intentSeq`；异步 `resolveCardUnit` 返回或抛出 400 后，若 `!isLatest()`（已有更新的显式点击或重试），绝不执行 `deferred.hold`、400 `deferred.release` 或 `request(unit)`。<br>2. `029_download_deferred.sql` 增 `active` 列，`repository.js` `dropDeferred` 置 `active = 0`、`holdDeferred` 保持 `revision = revision + 1, active = 1`，保证等待行删除再重建后 `revision` 单调递增不复位。<br>3. `deferred-request.js` 仅传纯净 `{ workId, pageKey, tier, angle }` 给 `request`，不再向公开 `requestCard` 注入内部控制字段，并以 `getDeferredRevision` 守卫非 400 重挂。 | `src/server/db/migrations/029_download_deferred.sql`、`src/server/download/repository.js`、`src/server/download/deferred-request.js`、`src/server/download/service.js`；用例 `tests/unit/download/r1-r7-fixes.test.js`（`R7 迟到首次点击与重建等待行后的旧 400 重试均不覆盖或删除新意图`） |
| **R9** | 去掉 `src/web/waterfall/download-states-api.js` 中 `fetchDownloadStates` 的 `export`，仅导出单一同步工厂 `createDownloadStateSync`（且 `http-get.js` 顺去 `res.ok` 之后的冗余状态范围操作数）。 | `src/web/waterfall/download-states-api.js`、`src/server/platform/http-get.js`；用例 `tests/unit/download/r1-r7-fixes.test.js`（`R4/R9 … download-states-api 仅导出同步工厂`） |

## 3. 全量门禁实跑结果

- **全量单测与集成测试**：`node --test --test-concurrency=4 --test-reporter=dot`（带 `rg.exe` 于 `PATH`）退出码 `0`（`1742` pass，0 fail）。
- **前端构建**：`npm.cmd run build` 退出码 `0`（`✓ 678 modules transformed`，`✓ built in 26.78s`）。
- **单文件体积上限（≤ 20000 B）**：`CODE_COUNT=0`（`src/web/waterfall/WaterfallPage.vue` = 19,631 B、`src/web/waterfall/DownloadPanel.vue` = 6,998 B）。
- **归属快照**：`node tools/export-contract.mjs --out artifacts/B06/m2/contract-snapshot.json --seqs 23,30,54,61,71,73,83,87,89,708,717,718,724,732,733,738,739`
  → `SNAPSHOT modules=316 seq=83/17 missing=0 state=5 out=artifacts/B06/m2/contract-snapshot.json`。
- **四条校验器**：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1362`
- **账目核对**：`artifacts/B06/fill.json` 与 `artifacts/B06/m2/rows-b06-m2.csv` → `ROWS=17 FIELD_DIFF=0 LOC_BAD=0`（已校准 `writer.js:74`/`writer.js:42`/`service.js:206` 锚点）。
- **候选指纹**：`node D:/tmp/b05-fp.cjs` → `FILE=874 BYTES=61266 SHA=156c96d6d291e7de130ba412f5bb25ffd86d3020ef154e51a901577bf493e7d2`。

## 4. 相对 `D:/tmp/b06-m2/baseline.json` 精确改动清单

逐件对比 `D:/tmp/b06-m2/baseline.json`（848 项）与当前仓内 `src/`、`tests/` 及 M2 产物（`src/` + `tests/` **新增 29、修改 54、删除 1**；连同 `artifacts/B06/fill.json` 与 M2 CSV/快照合计 **新增 31、修改 55、删除 1**）：
- **新增（源码/测试 29 + M2 产物 2）**：`artifacts/B06/m2/contract-snapshot.json`、`artifacts/B06/m2/rows-b06-m2.csv`、`src/server/db/migrations/028_download_task_angle.sql`、`src/server/db/migrations/029_download_deferred.sql`、`src/server/download/deferred-request.js`、`src/server/download/progress.js`、`src/server/library/rotations.js`、`src/shared/download-tiers.js`、`src/web/shell/download-events.js`、`src/web/waterfall/DownloadPanel.vue`、`src/web/waterfall/DownloadTierMenu.vue`、`src/web/waterfall/RotateIcon.vue`、`src/web/waterfall/download-actions.js`、`src/web/waterfall/download-panel-api.js`、`src/web/waterfall/download-states-api.js`、`tests/integration/download/738-redownload-tier-angle-rot.test.js`、`tests/unit/download/23-no-disk-space-guard.test.js`、`tests/unit/download/30-no-bandwidth-limit.test.js`、`tests/unit/download/54-no-sidecar-metadata.test.js`、`tests/unit/download/61-no-disk-warning.test.js`、`tests/unit/download/708-frontend-download-wiring.test.js`、`tests/unit/download/71-source-priority-no-preview-fallback-state.test.js`、`tests/unit/download/717-download-panel-ui.test.js`、`tests/unit/download/718-733-739-panel-history-ui.test.js`、`tests/unit/download/724-single-progress-panel-ui.test.js`、`tests/unit/download/73-no-estimated-size-display.test.js`、`tests/unit/download/732-background-progress-stream.test.js`、`tests/unit/download/83-no-eta-countdown.test.js`、`tests/unit/download/87-no-wallpaper-copy.test.js`、`tests/unit/download/89-large-static-32mib-lossy-notice.test.js`、`tests/unit/download/r1-r7-fixes.test.js`（另有 M2 报告交付文档 `artifacts/B06/m2/report-*.md`）。
- **修改（源码/测试 54 + 账目 1）**：`artifacts/B06/fill.json`、`src/server/artist-panel/stream.js`、`src/server/download/card-resolver.js`、`src/server/download/domain.js`、`src/server/download/panel.js`、`src/server/download/read-model.js`、`src/server/download/repository.js`、`src/server/download/routes.js`、`src/server/download/runner.js`、`src/server/download/service.js`、`src/server/download/transfer.js`、`src/server/download/worker.js`、`src/server/download/writer.js`、`src/server/library/routes.js`、`src/server/main.js`、`src/server/platform/http-get.js`、`src/server/waterfall/domain.js`、`src/server/waterfall/repository.js`、`src/server/waterfall/routes.js`、`src/server/wiring/download-domain.js`、`src/web/App.vue`、`src/web/main.js`、`src/web/shell/TopBar.vue`、`src/web/shell/store.js`、`src/web/shell/stream-wiring.js`、`src/web/waterfall/CardActions.vue`、`src/web/waterfall/PreviewDialog.vue`、`src/web/waterfall/PreviewToolbar.vue`、`src/web/waterfall/WaterfallCard.vue`、`src/web/waterfall/WaterfallMasonry.vue`、`src/web/waterfall/WaterfallPage.vue`、`src/web/waterfall/rotation-model.js`、`tests/e2e/shell/topbar.spec.js`、`tests/integration/download/1066-empty-response-not-delisted.test.js`、`tests/integration/download/1066-temporary-source-wait.test.js`、`tests/integration/download/588-redownload-triggers.test.js`、`tests/integration/download/708-card-payload.test.js`、`tests/integration/download/726-card-content-key.test.js`、`tests/integration/download/_fixture.js`、`tests/integration/library/routes.test.js`、`tests/integration/server/db.test.js`、`tests/integration/waterfall/684-baseline-entry-points.test.js`、`tests/integration/waterfall/684-cold-start-baseline.test.js`、`tests/integration/waterfall/684-shared-cursor-broadcast.test.js`、`tests/unit/download/1030-site-naming.test.js`、`tests/unit/download/1066-absent-session-stop-at-source.test.js`、`tests/unit/download/708-download-boundaries.test.js`、`tests/unit/download/708-platform-identity.test.js`、`tests/unit/download/717-panel-progress.test.js`、`tests/unit/download/724-single-progress-panel.test.js`、`tests/unit/download/733-panel-history-visible.test.js`、`tests/unit/download/_fixture.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/unit/waterfall/684-recovery-entry.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。
- **删除（1）**：`src/server/download/admission.js`（`artifacts/B06/m1/rows-b06-all.csv` 未变）。

## 5. 最高要求第 2–5 项逐条自证

- **第 2 项（模块化）**：`download-states-api.js` 与 `DownloadPanel.vue` 同构采用「发起 `nextSeq` + 成功提交 `appliedSeq`」单向时序模型；`writer.js` 共用 `stageFile` 与 `safeUnlink`；`CODE_COUNT=0`，无新增 `extends`，依赖单向，未新增未登记模块级可变状态。
- **第 3 项（禁止补丁套补丁）**：缓冲写与流式写共用同一 `stageFile`/`safeUnlink`/`commitPair` 落盘清理边界；`service.requestCard` 入口同步分配每卡单调 `intentSeq` 配合 `download_deferred` 永不复位 `revision`，一处收口所有并发竞争，且对外入参保持纯净无内部控制字段。
- **第 4 项（禁止给不存在的东西加判定、校验）**：移除 `library/routes.js` 不可达的 `!result.accepted` 拒绝分支及伪造测试；去掉 `download-states-api.js` 无外部调用方的 `fetchDownloadStates` 导出；去掉 `http-get.js` `res.ok` 后的冗余状态码范围操作数。
- **第 5 项（良好修改空间）**：状态并发定序、文件暂存清理、等待行版本持久化各自集中在单一职责模块，扩展或修改不波及外围调用方。

B06_M2_FIX_T4: DONE 5 / PARTIAL 0
