# B06 M2 整改 T1 交付报告（R1–R7 全量闭环）

## 1. 复现红态与整改方案摘要

本轮针对 Codex 二审全量 r1（`artifacts/B06/review/B06-m2-build-second-r1.md`，`PASS 2 / FAIL 7`）归并的 **7 项根因（R1–R7）** 逐一闭环。
整改前实跑 `D:/tmp/b06-m2/ui-r1.test.mjs` 与 `D:/tmp/b06-m2/domain-r1.test.mjs`（未修改探针文件），复现了 r1 全部核心缺陷：
- **R1**：`SSE_WATERFALL` 后 `size:42,page:2 => size:40,page:1`、`refresh_posts 1`，`SSE_STRICT_REDOWNLOAD` 后 `after_visible_count=0`。
- **R2**：`PANEL_NEWER` 被旧 GET 响应覆盖回 `failed`，`PANEL_RECONNECT_GETS 0`，`STREAM_PROGRESS` 面板无字节进度。
- **R3**：`ROT_EACCES` 边车写失败仍提交了正式原图；`ROT_AFTER_ZERO_REDOWLOAD 90` 零角度重下未清理旧 `.rot`；`ROT_FRESH_CARD` 冷会话只回 0。
- **R4**：`PREVIEW_RECLICK` 返回 `HTTP 400 {"error":"local_complete"}` 并显示失败提示；`download-actions.js` 混用面板 GET 与死分支。
- **R5**：`HOVER_CSS` 封面与详情各有 2px/4px 鼠标空隙、封面距离序为 `4,3,2`。
- **R6**：`DownloadPanel` 开合穿透 `getPanelUi().downloadPanelOpen`，`downloadRevision` 计数无生产读者，`stream-wiring.js` 丢失 payload。
- **R7**：`P_INITIAL` 返回 `HTTP 400 {"error":"card_source_unavailable"}` 且未建可重试保留行；`P_GONE_FALLBACK` 在 `P,D,Y` 库序下跳过有效 Y 站直选 D 站。

## 2. R1–R7 逐项闭环详情

1. **R1（原地下载角标更新）**：
   - `src/server/waterfall/routes.js` 新增 `POST /api/waterfall/download-states`，复用 `domain.repository.cardsOf`（`selectCardFile` + `downloadStateOf` 单一权威）出料当前卡片下载态与 `.rot` 角度，不改动 `createWaterfallRepository` 三输出导出面。
   - `src/web/waterfall/download-actions.js` 新增 `patchDownloadStates(items)`，`src/web/waterfall/WaterfallPage.vue` 在 `onDownloadChanged`（跳过 `kind === 'progress'`，含重连补取）时原地更新 `this.items`，不触发 `refresh-channel`，保留冻结序列、已加载多页与严格筛选视图。
2. **R2（面板防乱序、重连补取、流式实时进度与视觉对齐）**：
   - `src/web/waterfall/DownloadPanel.vue` 引入 `reqSeq` 序号防乱序，丢弃迟到响应；容器尺寸/层级/遮罩对齐 `LogsModal.vue`（`min(90vw, 40em)`、`z-index: 20`、`opacity: 0.35`）；显示 `receivedBytes / totalBytes` 实时进度。
   - `src/web/shell/stream-wiring.js` `open`（重连）同时触发 `session.flush()`（并返回其 Promise）与 `onDownload({ kind: 'reconnect' })`。
   - `src/server/platform/http-get.js` → `src/server/download/transfer.js` → `src/server/download/progress.js`（`createProgressBoard`）→ `src/server/download/read-model.js` → `src/server/download/panel.js` 接通流式 `receivedBytes`/`totalBytes`；移除仅测试读取的 `expandable` 与行级 `badge`。
3. **R3（`.rot` 原子序 + 冷启动读取 + 零角度清理）**：
   - `src/server/download/writer.js` 改为先写临时文件、同步 `.rot` 边车（非 0 写角度，0 则删除旧 `.rot`）后再原子改名提交原图；边车写失败时清理临时文件且不留下未配对原图。
   - 新增 `src/server/library/rotations.js`（`readRotationAngle`），经 `src/server/main.js` → `waterfall/domain.js` → `waterfall/repository.js`（`rotAngleOf`）为卡片出料 `rotAngle`；`src/web/waterfall/rotation-model.js` 在会话未覆盖时回退 `card?.rotAngle ?? 0`。
4. **R4（统一准入与回执契约 + 清理零读者面）**：
   - `src/server/download/routes.js` 将 `local_complete` 与 `source_deferred` 作为 `200` 业务结果返回；`src/server/download/service.js` 移除对已生成路径的重复 `admitDownload` 反解。
   - 拆分 `src/web/waterfall/download-panel-api.js`（仅 `fetchDownloadPanel`）与 `src/web/waterfall/download-actions.js`（仅 `submitDownload` 与 `patchDownloadStates`），删除死分支 `already_downloaded`、零读者导出 `formatDownloadNotice`/`requestDownload`、测试专用参数及 `PreviewDialog.vue` 无监听 `@download` emit。
5. **R5（共享 D019 下载菜单与无空隙几何顺序）**：
   - 新增 `src/shared/download-tiers.js`（`DOWNLOAD_TIERS = [2, 3, 4]` 单一出处）与共享组件 `src/web/waterfall/DownloadTierMenu.vue`，同时服务 `CardActions.vue`（向上展开 DOM `4,3,2` 使离按钮由近到远为 `2→3→4`）与 `PreviewToolbar.vue`（向下展开 `2→3→4`）；以 `padding-bottom/top: 4px` 桥接区消除鼠标空隙；两处旋转按钮均紧邻下载按钮左侧。
6. **R6（开合独立与事件事实传递）**：
   - `src/web/shell/store.js` 将下载面板开合态独立为 `downloadPanelState`（`isDownloadPanelOpen`/`toggleDownloadPanel`/`setDownloadPanelOpen`），`App.vue` 不再穿透 `getPanelUi()`；移除无消费值的 `downloadRevision` 与 `bumpDownloadRevision`，改为 `publishDownloadEvent(detail)` 传递完整事件载荷；`src/server/download/repository.js` 统一作为任务状态变更与撤销的唯一发布点，移除 `service.js`/`runner.js`/`worker.js` 多处重复发布与多余默认回调。
7. **R7（全序选源与临时限流自动保留重试）**：
   - `src/server/download/card-resolver.js` 使用 `priority.pick` 对全部可用来源排序（`P > Y > D`）；临时故障/空响应返回 `{ deferred: true }`。
   - 新增 `src/server/db/migrations/029_download_deferred.sql` 与 `src/server/download/deferred-request.js`，临时不可达时持久保留请求并返回 `200 { created: false, reason: 'source_deferred' }`，恢复后自动重新准入并在 `domain.start()` 续跑。

## 3. 相对 `D:/tmp/b06-m2/baseline.json` 改动清单

- **新增（28）**：`artifacts/B06/m2/{contract-snapshot.json,rows-b06-m2.csv}`、`src/server/db/migrations/{028_download_task_angle.sql,029_download_deferred.sql}`、`src/server/download/{deferred-request.js,progress.js}`、`src/server/library/rotations.js`、`src/shared/download-tiers.js`、`src/web/waterfall/{DownloadPanel.vue,DownloadTierMenu.vue,download-actions.js,download-panel-api.js}`、及 16 个 `tests/` 用例文件（含 `tests/unit/download/r1-r7-fixes.test.js`）。
- **修改（41）**：`artifacts/B06/fill.json`、`src/server/artist-panel/stream.js`、`src/server/download/{admission.js,card-resolver.js,domain.js,panel.js,read-model.js,repository.js,routes.js,service.js,transfer.js,worker.js,writer.js}`、`src/server/main.js`、`src/server/platform/http-get.js`、`src/server/waterfall/{domain.js,repository.js,routes.js}`、`src/server/wiring/download-domain.js`、`src/web/{App.vue,main.js}`、`src/web/shell/{TopBar.vue,store.js,stream-wiring.js}`、`src/web/waterfall/{CardActions.vue,PreviewDialog.vue,PreviewToolbar.vue,WaterfallCard.vue,WaterfallMasonry.vue,WaterfallPage.vue,rotation-model.js}`、及 10 个回归/守卫测试（含 `db.test.js`、`m7-negatives.test.js`、`1041-stream-wiring.test.js`、`topbar.spec.js`、`1066-*`、`717/724/733`）。

## 4. 全量门禁实跑输出

- **对账与快照**：`ROWS=17 FIELD_DIFF=0 LOC_BAD=0`；`SNAPSHOT modules=314 seq=83/17 missing=0 state=6 out=artifacts/B06/m2/contract-snapshot.json`
- **四校验器**：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1379`
- **单文件体积（>20000 B）**：`CODE_COUNT=0`（`WaterfallPage.vue` 19,515 B、`src/server/main.js` 19,907 B）
- **全量测试与构建**：`node --test --test-concurrency=4 --test-reporter=dot` 0 fail；`npm run build` 通过
- **候选指纹（`node D:/tmp/b05-fp.cjs`）**：`FILE=872 BYTES=61138 SHA=587e56e9efaa855f7a497129c23aac8e5879565ef8a04166588d357ab300ee1e`

## 5. 最高要求第 2–5 项自证与删除自检

- **第 2 项（模块化）**：`progress.js`、`deferred-request.js`、`rotations.js`、`download-tiers.js`、`DownloadTierMenu.vue`、`download-panel-api.js` 各担单一职责。删除 `progress.js` 仅面板失去实时字节进度，取件落盘不受影响；删除 `DownloadTierMenu.vue` 两处菜单同步失效；`store.js` 开合与事件独立，无未登记可变状态，无新增 `extends`，全仓代码文件 ≤20000 B。
- **第 3 项（禁止补丁套补丁）**：选源全序、原地角标刷新、统一 200 业务回执、`.rot` 同步提交、共享 `DownloadTierMenu` 均落回权威实现，无旁路。
- **第 4 项（禁止给不存在的东西加判定、校验）**：清理了 `formatDownloadNotice`/`requestDownload` 零读者导出、`already_downloaded` 死分支、`expandable`/行 `badge` 无读字段与 `PreviewDialog` 无监听 emit。
- **第 5 项（必须留下良好的修改空间）**：档位 `[2,3,4]` 单一出处在 `src/shared/download-tiers.js`，角标状态查询复用 `cardsOf` 单一读面。

B06_M2_FIX_T1: DONE 7 / PARTIAL 0
