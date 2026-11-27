# B06 M2 整改 T2 交付报告（R1–R7）

依据二审全量 r2 结论（`artifacts/B06/review/B06-m2-build-second-r2.md`，`PASS 2 / FAIL 7`），已完成 R1–R7 全部 7 项根因整改、用例补全与全量门禁复跑。未修改 `D:/tmp/b06-m2/ui-r2.test.mjs`、`D:/tmp/b06-m2/domain-r2.test.mjs` 及任何 M1 探针，未执行 git 写操作。

## 1. 红态探针实录（整改前）

整改前运行 `D:/tmp/b06-m2/ui-r2.test.mjs` 与 `D:/tmp/b06-m2/domain-r2.test.mjs`（14/14 命中旧缺陷）：
- `PAGINATION_RACE {"version":1,"page":2,"count":42} => {"version":1,"page":2,"count":40}`
- `ROTATE_GLYPH cover_frozen_svg=true preview_svg=false`
- `DEFERRED_AFTER_RECOVERY row null calls 2 tasks 0 timers 0`
- `ROT_STREAM_FAILURE task=failed final false part true retries 1`
- `ROT_RENAME_FAILURE old_bytes_unchanged true sidecar_before=90 sidecar_after=180`
- `REAL_PROGRESS stream 4065/8130 buffered 0/null progress_events 1`
- `LIBRARY_REDOWNLOAD_DEFERRED status=400`

整改后复跑 `D:/tmp/b06-m2/ui-r2.test.mjs` 与 `D:/tmp/b06-m2/domain-r2.test.mjs` 观察到的变化（探针本身断言旧缺陷故按预期反转）：
- `DEFERRED_HELD {"workId":31,"pageKey":null,"tier":3,"angle":90} panel_running 1`、`1 !== 0`（503 后持久意图仍保留）
- `ROT_RENAME_FAILURE old_bytes_unchanged true sidecar_before=90 sidecar_after=90`、`90 !== 180`（最终重命名失败未改写已有 `.rot` 边车）
- `REAL_PROGRESS stream 4065/8130 buffered 4065/8130 progress_events 2`、`4065 !== 0`（缓冲与流式均产出实时进度）
- 库域重下遇到 `source_deferred` 时返回 200（不再抛 400）

## 2. R1–R7 整改落点

| 编号 | 根因与整改内容 | 主要落点 |
|---|---|---|
| **R1** | `fetchDownloadStates` 拆入 `download-states-api.js`；`WaterfallPage.vue` `syncDownloadStates` 校验 `this.wf.version`，按 `cardInstanceKey` 原地合并 `states` 到当前 `this.items`（保留已加载分页与新增卡片） | `src/web/waterfall/download-states-api.js`、`src/web/waterfall/WaterfallPage.vue` |
| **R2** | `httpGet`（`binary: true`）支持 `onChunk`；`transfer.js` 流式与缓冲分支均向 `progress.js`（`createProgressBoard`）上报 `receivedBytes/totalBytes`，`runner.js`/`worker.js` 完成或失败时清理进度 | `src/server/platform/http-get.js`、`src/server/download/progress.js`、`src/server/download/transfer.js`、`src/server/download/runner.js`、`src/server/download/worker.js` |
| **R3** | `writer.js` 新增 `stageSidecar` + `commitPair` 原子提交与回滚；`runner.js` 在 `staged.commit()` 抛错时先执行 `await staged?.discard()` 再记录失败与重排 | `src/server/download/writer.js`、`src/server/download/runner.js` |
| **R4** | `library/routes.js` 对 `source_deferred`/`local_complete` 返回 200；删除退役的 `src/server/download/admission.js`；从 `download-actions.js` 拆出 `download-states-api.js` | `src/server/library/routes.js`、`src/web/waterfall/download-actions.js`、`src/web/waterfall/download-states-api.js` |
| **R5** | 抽出共享冻结 SVG 组件 `RotateIcon.vue`，`CardActions.vue` 与 `PreviewToolbar.vue` 统一复用 `<RotateIcon />` | `src/web/waterfall/RotateIcon.vue`、`src/web/waterfall/CardActions.vue`、`src/web/waterfall/PreviewToolbar.vue` |
| **R6** | 下载事件总线 `src/web/shell/download-events.js` 从 `store.js` 拆出；`abortForArtist` 从 `service.js` 迁回 `domain.js`；移除 `stream-wiring.js` 中 `onDownload` 默认值与 `repository.js` `publish` 冗余载荷字段；移除 `progress.js` 工厂内错置 `@state-holder` | `src/web/shell/download-events.js`、`src/web/shell/store.js`、`src/web/shell/stream-wiring.js`、`src/web/main.js`、`src/web/waterfall/DownloadPanel.vue`、`src/server/download/service.js`、`src/server/download/domain.js`、`src/server/download/repository.js`、`src/server/download/progress.js` |
| **R7** | `service.js` 不再在 `resolveCardUnit` 前提前删除 `download_deferred`；`deferred-request.js` 在非 400 错误（如 503/网络错误）下保留行并重挂重试；`panel.js`/`read-model.js` 将 `deferred` 条目以 `status: 'waiting'` 计入 `panel.running` 与 `panel.badge.running` | `src/server/download/service.js`、`src/server/download/deferred-request.js`、`src/server/download/panel.js`、`src/server/download/read-model.js`、`src/web/waterfall/DownloadPanel.vue` |

## 3. 全量门禁实跑结果

- **全量单测与集成测试**：`node --test --test-concurrency=4 --test-reporter=dot` 退出码 `0`（`dots: 1734, xs: 0`，0 fail）。
- **前端构建**：`npm run build` 退出码 `0`（`✓ 678 modules transformed`，`✓ built in 25.41s`）。
- **单文件体积上限（≤ 20000 B）**：`CODE_COUNT=0`。
- **归属快照**：`node tools/export-contract.mjs --out artifacts/B06/m2/contract-snapshot.json --seqs 23,30,54,61,71,73,83,87,89,708,717,718,724,732,733,738,739`
  → `SNAPSHOT modules=316 seq=83/17 missing=0 state=5 out=artifacts/B06/m2/contract-snapshot.json`。
- **四条校验器**：
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1364`
- **账目核对**：`artifacts/B06/fill.json` 与 `artifacts/B06/m2/rows-b06-m2.csv` → `ROWS=17 FIELD_DIFF=0 LOC_BAD=0`。
- **候选指纹**：`node D:/tmp/b05-fp.cjs` → `FILE=874 BYTES=61266 SHA=009e884d6ed21ce7be754b8ebe80c29c1881f14fb6e11740e46ffdf5fc96fe09`。

## 4. 相对 `D:/tmp/b06-m2/baseline.json` 改动清单

- **新增（29）**：`src/server/db/migrations/028_download_task_angle.sql`、`src/server/db/migrations/029_download_deferred.sql`、`src/server/download/deferred-request.js`、`src/server/download/progress.js`、`src/server/library/rotations.js`、`src/shared/download-tiers.js`、`src/web/shell/download-events.js`、`src/web/waterfall/DownloadPanel.vue`、`src/web/waterfall/DownloadTierMenu.vue`、`src/web/waterfall/RotateIcon.vue`、`src/web/waterfall/download-actions.js`、`src/web/waterfall/download-panel-api.js`、`src/web/waterfall/download-states-api.js`、`tests/integration/download/738-redownload-tier-angle-rot.test.js`、`tests/unit/download/23-no-disk-space-guard.test.js`、`tests/unit/download/30-no-bandwidth-limit.test.js`、`tests/unit/download/54-no-sidecar-metadata.test.js`、`tests/unit/download/61-no-disk-warning.test.js`、`tests/unit/download/708-frontend-download-wiring.test.js`、`tests/unit/download/71-source-priority-no-preview-fallback-state.test.js`、`tests/unit/download/717-download-panel-ui.test.js`、`tests/unit/download/718-733-739-panel-history-ui.test.js`、`tests/unit/download/724-single-progress-panel-ui.test.js`、`tests/unit/download/73-no-estimated-size-display.test.js`、`tests/unit/download/732-background-progress-stream.test.js`、`tests/unit/download/83-no-eta-countdown.test.js`、`tests/unit/download/87-no-wallpaper-copy.test.js`、`tests/unit/download/89-large-static-32mib-lossy-notice.test.js`、`tests/unit/download/r1-r7-fixes.test.js`。
- **修改（50）**：`src/server/artist-panel/stream.js`、`src/server/download/card-resolver.js`、`src/server/download/domain.js`、`src/server/download/panel.js`、`src/server/download/read-model.js`、`src/server/download/repository.js`、`src/server/download/routes.js`、`src/server/download/runner.js`、`src/server/download/service.js`、`src/server/download/transfer.js`、`src/server/download/worker.js`、`src/server/download/writer.js`、`src/server/library/routes.js`、`src/server/main.js`、`src/server/platform/http-get.js`、`src/server/waterfall/domain.js`、`src/server/waterfall/repository.js`、`src/server/waterfall/routes.js`、`src/server/wiring/download-domain.js`、`src/web/App.vue`、`src/web/main.js`、`src/web/shell/TopBar.vue`、`src/web/shell/store.js`、`src/web/shell/stream-wiring.js`、`src/web/waterfall/CardActions.vue`、`src/web/waterfall/PreviewDialog.vue`、`src/web/waterfall/PreviewToolbar.vue`、`src/web/waterfall/WaterfallCard.vue`、`src/web/waterfall/WaterfallMasonry.vue`、`src/web/waterfall/WaterfallPage.vue`、`src/web/waterfall/rotation-model.js`、`tests/e2e/shell/topbar.spec.js`、`tests/integration/download/1066-empty-response-not-delisted.test.js`、`tests/integration/download/1066-temporary-source-wait.test.js`、`tests/integration/download/_fixture.js`、`tests/integration/server/db.test.js`、`tests/integration/waterfall/684-baseline-entry-points.test.js`、`tests/integration/waterfall/684-cold-start-baseline.test.js`、`tests/integration/waterfall/684-shared-cursor-broadcast.test.js`、`tests/unit/download/1030-site-naming.test.js`、`tests/unit/download/1066-absent-session-stop-at-source.test.js`、`tests/unit/download/708-download-boundaries.test.js`、`tests/unit/download/708-platform-identity.test.js`、`tests/unit/download/717-panel-progress.test.js`、`tests/unit/download/724-single-progress-panel.test.js`、`tests/unit/download/733-panel-history-visible.test.js`、`tests/unit/download/_fixture.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/unit/waterfall/684-recovery-entry.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。
- **删除（3）**：`src/server/download/admission.js`（及基线快照中的旧账目 `artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`，其中 `fill.json` 已更新回原路径）。

## 5. 最高要求第 2–5 项自证

- **第 2 项（模块化）**：已拆出 `download-states-api.js`、`download-events.js`、`RotateIcon.vue`，删除 `admission.js`，将 `abortForArtist` 归位 `domain.js`，去除 `progress.js` 错置 `@state-holder`；全仓 `CODE_COUNT=0`，无新增 `extends`，依赖单向。
- **第 3 项（禁止补丁套补丁）**：统一 `RotateIcon.vue` 复用、统一 `progress.js` 接收流式与缓冲进度、统一 `writer.js` `stageSidecar` + `commitPair` 原子提交，不保留旁路或兼容层。
- **第 4 项（禁止无调用方公开面与冗余校验）**：移除 `stream-wiring.js` `onDownload` 默认值与 `repository.js` `publish` 冗余载荷字段，不保留测试专用公开面。
- **第 5 项（良好修改空间）**：状态拉取、事件总线、图标构件与持久化延后意图各自独立成小文件，后续改动局限于单模块。

B06_M2_FIX_T2: DONE 7 / PARTIAL 0
