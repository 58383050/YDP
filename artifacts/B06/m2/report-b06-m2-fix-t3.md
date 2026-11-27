# B06 M2 整改 T3 交付报告（R1/R2/R3/R4/R6/R7/R8）

依据 Codex 全量审核 r3 结论（`artifacts/B06/review/B06-m2-build-second-r3.md`，`PASS 2 / FAIL 7`），已完成剩余全部 7 项（R1/R2/R3/R4/R6/R7/R8）闭环整改与 §6 顺检清理、仓内正式用例沉淀、全量门禁复跑与 17 行账目校准。未修改 `D:/tmp/b06-m2/ui-r3.test.mjs`、`D:/tmp/b06-m2/domain-r3.test.mjs`、`D:/tmp/b06-m2/cleanup-r3.mjs` 及任何 M1 探针，未执行 git 写操作。

## 1. r3 探针红态与改后实测对照

整改前原样运行 r3 探针（18/18 PASS 命中 r3 所指缺陷 + `cleanup-r3.mjs` exit 0）：
- `SAME_VERSION_STALE version 1 1 downloaded=>not_downloaded`
- `ERROR_BODY_PROGRESS http=503 [{"id":12,"bytes":23,"total":23}]`
- `ROT_PARTIAL_WRITE final false photo_parts 0 sidecar_parts 1`
- `DISCARD_RETRY rejection=EPERM status=running retry_timers=0`
- `INTENT_REWIND accepted_tier=4 accepted_angle=180 stale_tier=2 stale_angle=90 final=画师甲/2/yande.re 33.jpg final_angle=90`

整改后复跑同一 r3 探针，旧缺陷全部反转消失：
- **R1**：`a later completion reply is overwritten by an older same-version pending reply` 不再发生覆回 `not_downloaded`（等待旧缺陷状态超时，`downloaded` 保持不变）。
- **R2**：`ERROR_BODY_PROGRESS http=503 []`（非 2xx 缓冲响应不再触发进度回调）。
- **R3**：`ROT_PARTIAL_WRITE final false photo_parts 0 sidecar_parts 0`；`cleanup-r3.mjs` 不再触发 `EPERM` 未处理拒绝，任务正常转入 `failed` 并安排重试。
- **R7**：`INTENT_REWIND accepted_tier=4 accepted_angle=180 stale_tier=4 stale_angle=180 final=画师甲/4/yande.re 33.jpg final_angle=180`。

## 2. R1/R2/R3/R4/R6/R7/R8 整改落点

| 编号 | 根因与整改内容 | 落点与仓内用例 |
|---|---|---|
| **R1** | 将 `createDownloadStateSync` 抽出至 `download-states-api.js`，维护单调递增请求序号 `latestSeq`，`WaterfallPage.vue` `syncDownloadStates` 同时校验 `getVersion() === version` 与 `seq === latestSeq`，丢弃同版本迟到旧响应；并把 `WaterfallPage.vue` 体积由 19,969 B 降至 19,631 B | `src/web/waterfall/download-states-api.js`、`src/web/waterfall/WaterfallPage.vue`；用例 `tests/unit/download/r1-r7-fixes.test.js`（`R1 同版本在途下载状态请求防乱序：迟到旧响应不覆回未下载`） |
| **R2** | `httpGet`（`binary: true`）确认 `res.ok && res.status >= 200 && res.status < 300` 后才回调 `onChunk`，与 `httpStream` 口径统一，503 等非 2xx 错误正文不计入字节进度 | `src/server/platform/http-get.js`；用例 `tests/unit/download/r1-r7-fixes.test.js`（`R2 缓冲下载非 2xx 错误正文不计入进度`） |
| **R3** | `stageSidecar` 先登记临时边车路径并在写失败时清理 `.rot.part-*`（`commitPair` 回滚清理同样隔离异常不掩盖原错）；`runner.js` 通过 `safeDiscard(staged)` 隔离 `discard()` 异常（如 `EPERM`），绝不阻断 `recordFailure` 与重试调度，零未处理 Promise 拒绝 | `src/server/download/writer.js`、`src/server/download/runner.js`；用例 `tests/unit/download/r1-r7-fixes.test.js`（`R3 部分写入边车失败清临时文件；discard 抛错不阻断失败转态与重试`） |
| **R4** | 下载域 `service.js` 与 `deferred-request.js` 统一输出 `accepted: true/false` 作为单一业务接受判据；`download/routes.js` 与 `library/routes.js` 均改为直接消费 `result.accepted`；删除 `service.js` 缺 `deferred` 的伪成功回退分支（在对应集成/单测夹具接入真实 `createDeferredRequests`），并顺清 §6 指出的 `service.js` 私有 `request` 冗余非对象判空与 `read-model.js` `listDeferred?.()`、`panel.js` 等待行非适用固定假字段 | `src/server/download/service.js`、`src/server/download/deferred-request.js`、`src/server/download/routes.js`、`src/server/library/routes.js`、`src/server/download/read-model.js`、`src/server/download/panel.js`、`tests/unit/download/_fixture.js`、`tests/integration/download/_fixture.js`、`tests/integration/download/588-redownload-triggers.test.js`、`tests/integration/download/708-card-payload.test.js`、`tests/integration/download/726-card-content-key.test.js`、`tests/integration/library/routes.test.js`；用例 `tests/unit/download/r1-r7-fixes.test.js`（`R4 下载/库两处 HTTP 入口统一消费 service.accepted 权威判定`） |
| **R6** | `download-events.js:2` 修正 `@state-holder` 为 `downloadListeners write=onDownloadChanged read=publishDownloadEvent`，与实际读写方一致（`publishDownloadEvent` 只读遍历，写者为订阅与退订闭包） | `src/web/shell/download-events.js`、`artifacts/B06/m2/contract-snapshot.json` |
| **R7** | `029_download_deferred.sql` 增 `revision` 列，`repository.js` 在 `holdDeferred` 时自增 `revision`、新增 `getDeferredRevision` 并在 `dropDeferred` 支持 `expectedRevision` 条件删除（`getDeferred` 仍返回纯净 4 键 `{ workId, pageKey, tier, angle }`）；`deferred-request.js` 调度重试时携带 `retryRevision`，若重试期间已有新点击或已清除则不覆写/不重挂；`service.js` 遇到 `retryRevision` 过期时重取最新意图或停止旧路径写回 | `src/server/db/migrations/029_download_deferred.sql`、`src/server/download/repository.js`、`src/server/download/deferred-request.js`、`src/server/download/service.js`；用例 `tests/unit/download/r1-r7-fixes.test.js`（`R7 旧重试回填不得覆盖更新的用户点击档位与角度`） |
| **R8** | 用脚本逐件按路径与 SHA-256 核对 `D:/tmp/b06-m2/baseline.json`（848 项），如实分类新增/修改/删除：明确 `artifacts/B06/fill.json` 为**修改**（存在且变更）、`artifacts/B06/m1/rows-b06-all.csv` 为**未变**（存在且同 SHA），唯一删除文件为 `src/server/download/admission.js` | 见下 §4 |

## 3. 全量门禁实跑结果

- **全量单测与集成测试**：`node --test --test-concurrency=4 --test-reporter=dot` 退出码 `0`（`1739` pass，0 fail）。
- **前端构建**：`npm run build` 退出码 `0`（`✓ 678 modules transformed`，`✓ built in 26.69s`）。
- **单文件体积上限（≤ 20000 B）**：`CODE_COUNT=0`（其中 `src/web/waterfall/WaterfallPage.vue` = 19,631 B）。
- **归属快照**：`node tools/export-contract.mjs --out artifacts/B06/m2/contract-snapshot.json --seqs 23,30,54,61,71,73,83,87,89,708,717,718,724,732,733,738,739`
  → `SNAPSHOT modules=316 seq=83/17 missing=0 state=5 out=artifacts/B06/m2/contract-snapshot.json`（其中 `download-events.js:2` 登记为 `downloadListeners write=onDownloadChanged read=publishDownloadEvent`）。
- **四条校验器**：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1365`
- **账目核对**：`artifacts/B06/fill.json` 与 `artifacts/B06/m2/rows-b06-m2.csv` → `ROWS=17 FIELD_DIFF=0 LOC_BAD=0`。
- **候选指纹**：`node D:/tmp/b05-fp.cjs` → `FILE=874 BYTES=61266 SHA=ae22a4e43b241b07f85688d77e5fe4b6cbac9c9255a340c100dca3bee0d48afd`。

## 4. 相对 `D:/tmp/b06-m2/baseline.json` 精确改动清单（R8）

逐件对比 `D:/tmp/b06-m2/baseline.json`（848 项）与当前仓内文件及 M2 交付物（`src/` + `tests/` 新增 29、修改 53、删除 1；连同 `artifacts/B06/fill.json` 与 M2 CSV/快照共 **新增 31、修改 54、删除 1**）：
- **基线存量账件核实**：
  - `artifacts/B06/fill.json`：`exists=true, sameAsBaseline=false`（属**修改**，非删除）
  - `artifacts/B06/m1/rows-b06-all.csv`：`exists=true, sameAsBaseline=true`（**未变**，非删除）
  - `src/server/download/admission.js`：`exists=false`（**唯一删除**）
- **新增（31 = 源码/测试 29 + M2 产物 2）**：`artifacts/B06/m2/contract-snapshot.json`、`artifacts/B06/m2/rows-b06-m2.csv`、`src/server/db/migrations/028_download_task_angle.sql`、`src/server/db/migrations/029_download_deferred.sql`、`src/server/download/deferred-request.js`、`src/server/download/progress.js`、`src/server/library/rotations.js`、`src/shared/download-tiers.js`、`src/web/shell/download-events.js`、`src/web/waterfall/DownloadPanel.vue`、`src/web/waterfall/DownloadTierMenu.vue`、`src/web/waterfall/RotateIcon.vue`、`src/web/waterfall/download-actions.js`、`src/web/waterfall/download-panel-api.js`、`src/web/waterfall/download-states-api.js`、`tests/integration/download/738-redownload-tier-angle-rot.test.js`、`tests/unit/download/23-no-disk-space-guard.test.js`、`tests/unit/download/30-no-bandwidth-limit.test.js`、`tests/unit/download/54-no-sidecar-metadata.test.js`、`tests/unit/download/61-no-disk-warning.test.js`、`tests/unit/download/708-frontend-download-wiring.test.js`、`tests/unit/download/71-source-priority-no-preview-fallback-state.test.js`、`tests/unit/download/717-download-panel-ui.test.js`、`tests/unit/download/718-733-739-panel-history-ui.test.js`、`tests/unit/download/724-single-progress-panel-ui.test.js`、`tests/unit/download/73-no-estimated-size-display.test.js`、`tests/unit/download/732-background-progress-stream.test.js`、`tests/unit/download/83-no-eta-countdown.test.js`、`tests/unit/download/87-no-wallpaper-copy.test.js`、`tests/unit/download/89-large-static-32mib-lossy-notice.test.js`、`tests/unit/download/r1-r7-fixes.test.js`（另 M2 报告类交付文档 `artifacts/B06/m2/report-*.md` 按交付文书计入）。
- **修改（54 = 源码/测试 53 + `artifacts/B06/fill.json`）**：`artifacts/B06/fill.json`、`src/server/artist-panel/stream.js`、`src/server/download/card-resolver.js`、`src/server/download/domain.js`、`src/server/download/panel.js`、`src/server/download/read-model.js`、`src/server/download/repository.js`、`src/server/download/routes.js`、`src/server/download/runner.js`、`src/server/download/service.js`、`src/server/download/transfer.js`、`src/server/download/worker.js`、`src/server/download/writer.js`、`src/server/library/routes.js`、`src/server/main.js`、`src/server/platform/http-get.js`、`src/server/waterfall/domain.js`、`src/server/waterfall/repository.js`、`src/server/waterfall/routes.js`、`src/server/wiring/download-domain.js`、`src/web/App.vue`、`src/web/main.js`、`src/web/shell/TopBar.vue`、`src/web/shell/store.js`、`src/web/shell/stream-wiring.js`、`src/web/waterfall/CardActions.vue`、`src/web/waterfall/PreviewDialog.vue`、`src/web/waterfall/PreviewToolbar.vue`、`src/web/waterfall/WaterfallCard.vue`、`src/web/waterfall/WaterfallMasonry.vue`、`src/web/waterfall/WaterfallPage.vue`、`src/web/waterfall/rotation-model.js`、`tests/e2e/shell/topbar.spec.js`、`tests/integration/download/1066-empty-response-not-delisted.test.js`、`tests/integration/download/1066-temporary-source-wait.test.js`、`tests/integration/download/588-redownload-triggers.test.js`、`tests/integration/download/708-card-payload.test.js`、`tests/integration/download/_fixture.js`、`tests/integration/library/routes.test.js`、`tests/integration/server/db.test.js`、`tests/integration/waterfall/684-baseline-entry-points.test.js`、`tests/integration/waterfall/684-cold-start-baseline.test.js`、`tests/integration/waterfall/684-shared-cursor-broadcast.test.js`、`tests/unit/download/1030-site-naming.test.js`、`tests/unit/download/1066-absent-session-stop-at-source.test.js`、`tests/unit/download/708-download-boundaries.test.js`、`tests/unit/download/708-platform-identity.test.js`、`tests/unit/download/717-panel-progress.test.js`、`tests/unit/download/724-single-progress-panel.test.js`、`tests/unit/download/733-panel-history-visible.test.js`、`tests/unit/download/_fixture.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/unit/waterfall/684-recovery-entry.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。
- **删除（1）**：`src/server/download/admission.js`。

## 5. 最高要求第 2–5 项逐条自证

- **第 2 项（模块化）**：状态防乱序逻辑封装进 `download-states-api.js`（`createDownloadStateSync`），使 `WaterfallPage.vue` 降至 19,631 B（`CODE_COUNT=0`）；`download-events.js` `@state-holder` 精确登记 `write=onDownloadChanged read=publishDownloadEvent` 与快照一致；无新增 `extends`，依赖单向。
- **第 3 项（禁止补丁套补丁）**：两处 HTTP 路由直接消费 `service` 权威返回 `result.accepted`；`httpGet` 与 `httpStream` 同在确认 HTTP 2xx 成功状态后才报告字节进度；`stageSidecar` 与 `commitPair` 原生自带完整临时文件清理与回滚，`runner.js` 经单一 `safeDiscard` 保障清理异常不阻断失败转态。
- **第 4 项（禁止给不存在的东西加判定、校验）**：删除 `service.js` 无 `deferred` 伪成功回退分支、`service.js` 私有 `request` 多余参数类型校验、`read-model.js` 多余 `listDeferred?.()` 可选链、`deferred-request.js` 重复 400 删行与 `panel.js` 等待行非适用假字段；零测试专用公开面。
- **第 5 项（良好修改空间）**：请求序号、状态接受判据、`download_deferred.revision` 版本乐观锁各自收归唯一职责文件，后续改动局限于单点。

B06_M2_FIX_T3: DONE 7 / PARTIAL 0
