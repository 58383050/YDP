# B06 M2 施工交付报告

## 1. 范围与红态实录

本批（B06 M2）交付 17 条 seq（含 M1 转入待依赖 `@B06-M2` 的 8 条：`708, 717, 718, 724, 732, 733, 738, 739`；以及 9 条新增下载域规则：`23, 30, 54, 61, 71, 73, 83, 87, 89`）与 `REQ-D019-1` / `REQ-D019-4` 下载侧接线。

- **红态实录**（实现前运行 15 个新增 seq 用例）：
  - `708-frontend-download-wiring.test.js`：`ERR_MODULE_NOT_FOUND`（`src/web/waterfall/download-actions.js` 尚未建立）；
  - `717-download-panel-ui.test.js`：`SyntaxError`（`store.js` 未导出 `setDownloadPanelOpen`）；
  - `732-background-progress-stream.test.js`：`SyntaxError`（`stream.js` 未导出 `DOWNLOAD_CHANGED`）；
  - `718-733-739-panel-history-ui.test.js`、`724-single-progress-panel-ui.test.js`、`61-no-disk-warning.test.js`、`73-no-estimated-size-display.test.js`、`83-no-eta-countdown.test.js`、`87-no-wallpaper-copy.test.js`、`89-large-static-32mib-lossy-notice.test.js`：`ENOENT` / `AssertionError`（`DownloadPanel.vue` 尚未建立）。

## 2. 17 seq 逐条对照表（与 `artifacts/B06/fill.json`、`artifacts/B06/m2/rows-b06-m2.csv` 同源）

| seq | id | 实现位置 (`loc`) | 可运行证据 (`ev`) | 状态 |
|---:|---|---|---|---|
| 23 | G-CAND-28 | `src/server/download/runner.js:49; src/server/download/repository.js:119` | `tests/unit/download/23-no-disk-space-guard.test.js` | 已实现 |
| 30 | G-CAND-35 | `src/server/platform/limits.js:11; src/server/download/transfer.js:19` | `tests/unit/download/30-no-bandwidth-limit.test.js` | 已实现 |
| 54 | G-CAND-59 | `src/server/download/writer.js:25` | `tests/unit/download/54-no-sidecar-metadata.test.js` | 已实现 |
| 61 | G-CAND-66 | `src/server/download/service.js:203; src/web/waterfall/download-actions.js:37` | `tests/unit/download/61-no-disk-warning.test.js` | 已实现 |
| 71 | G-CAND-77 | `src/server/download/card-resolver.js:82; src/web/waterfall/PreviewDialog.vue:141` | `tests/unit/download/71-source-priority-no-preview-fallback-state.test.js` | 已实现 |
| 73 | G-CAND-79 | `src/web/waterfall/CardActions.vue:16; src/web/waterfall/DownloadPanel.vue:5` | `tests/unit/download/73-no-estimated-size-display.test.js` | 已实现 |
| 83 | G-CAND-89 | `src/server/download/panel.js:19; src/web/waterfall/DownloadPanel.vue:19` | `tests/unit/download/83-no-eta-countdown.test.js` | 已实现 |
| 87 | G-CAND-93 | `src/web/waterfall/CardActions.vue:16; src/server/library/routes.js:63` | `tests/unit/download/87-no-wallpaper-copy.test.js` | 已实现 |
| 89 | G-CAND-95 | `src/server/download/source-selection.js:35; src/server/download/panel.js:14; src/web/waterfall/DownloadPanel.vue:21` | `tests/unit/download/89-large-static-32mib-lossy-notice.test.js; tests/unit/download/1066-static-version-selection.test.js` | 已实现 |
| 708 | GM-022 | `src/server/download/service.js:203; src/server/download/routes.js:10; src/web/waterfall/download-actions.js:14; src/web/waterfall/CardActions.vue:16; src/web/waterfall/WaterfallPage.vue:366; src/web/waterfall/PreviewDialog.vue:141` | `tests/unit/download/708-explicit-click-only.test.js; tests/integration/download/708-card-payload.test.js; tests/unit/download/708-frontend-download-wiring.test.js` | 已实现 |
| 717 | GM-077 | `src/server/download/panel.js:19; src/web/shell/TopBar.vue:147; src/web/App.vue:39; src/web/shell/store.js:103; src/web/waterfall/DownloadPanel.vue:5` | `tests/unit/download/717-panel-progress.test.js; tests/unit/download/717-download-panel-ui.test.js` | 已实现 |
| 718 | GM-078 | `src/server/download/panel.js:21; src/web/waterfall/DownloadPanel.vue:31` | `tests/unit/download/718-completed-history.test.js; tests/unit/download/718-733-739-panel-history-ui.test.js` | 已实现 |
| 724 | GM-202 | `src/server/download/routes.js:17; src/web/App.vue:39; src/web/waterfall/DownloadPanel.vue:5` | `tests/unit/download/724-single-progress-panel.test.js; tests/unit/download/724-single-progress-panel-ui.test.js` | 已实现 |
| 732 | GM-284 | `src/server/artist-panel/stream.js:24; src/web/shell/stream-wiring.js:14; src/web/shell/store.js:116; src/web/waterfall/WaterfallPage.vue:189` | `tests/unit/download/732-background-progress.test.js; tests/unit/download/732-background-progress-stream.test.js` | 已实现 |
| 733 | GM-285 | `src/server/download/panel.js:20; src/web/waterfall/DownloadPanel.vue:18; src/web/waterfall/DownloadPanel.vue:31` | `tests/unit/download/733-panel-history-visible.test.js; tests/unit/download/718-733-739-panel-history-ui.test.js` | 已实现 |
| 738 | GM-317 | `src/server/library/presence.js:27; src/server/library/routes.js:63; src/server/download/redownload.js:4; src/server/download/writer.js:9; src/web/waterfall/WaterfallPage.vue:366` | `tests/integration/download/738-deleted-redownload.test.js; tests/integration/download/588-redownload-triggers.test.js; tests/integration/download/738-redownload-tier-angle-rot.test.js` | 已实现 |
| 739 | GM-318 | `src/server/download/panel.js:21; src/web/waterfall/DownloadPanel.vue:31` | `tests/unit/download/739-session-history.test.js; tests/unit/download/718-733-739-panel-history-ui.test.js` | 已实现 |

## 3. 相对 `D:/tmp/b06-m2/baseline.json` 的新增/修改清单

### 新增代码与测试文件
- `src/server/db/migrations/028_download_task_angle.sql`（199 B）
- `src/web/waterfall/DownloadPanel.vue`（6,177 B）
- `src/web/waterfall/download-actions.js`（1,528 B）
- `tests/unit/download/23-no-disk-space-guard.test.js`
- `tests/unit/download/30-no-bandwidth-limit.test.js`
- `tests/unit/download/54-no-sidecar-metadata.test.js`
- `tests/unit/download/61-no-disk-warning.test.js`
- `tests/unit/download/71-source-priority-no-preview-fallback-state.test.js`
- `tests/unit/download/73-no-estimated-size-display.test.js`
- `tests/unit/download/83-no-eta-countdown.test.js`
- `tests/unit/download/87-no-wallpaper-copy.test.js`
- `tests/unit/download/89-large-static-32mib-lossy-notice.test.js`
- `tests/unit/download/708-frontend-download-wiring.test.js`
- `tests/unit/download/717-download-panel-ui.test.js`
- `tests/unit/download/718-733-739-panel-history-ui.test.js`
- `tests/unit/download/724-single-progress-panel-ui.test.js`
- `tests/unit/download/732-background-progress-stream.test.js`
- `tests/integration/download/738-redownload-tier-angle-rot.test.js`

### 修改文件
- 服务端：`src/server/artist-panel/stream.js`（新增 `DOWNLOAD_CHANGED`）、`src/server/main.js`（装配 `publish` 到 `createDownloadWiring`，19,892 B）、`src/server/wiring/download-domain.js`、`src/server/download/domain.js`、`src/server/download/service.js`（支持 `tier 2/3/4` 子目录与 `angle` 传递及 `publish`）、`src/server/download/admission.js`（支持 `画师/<tier>/文件名` 目录解析与透传 `angle`）、`src/server/download/repository.js`（`createTask` 落库 `angle`）、`src/server/download/writer.js`（`writeRotationSidecar` 按实时角度写 `.rot` 边车，原图字节不变）、`src/server/download/worker.js`、`src/server/download/runner.js`（运行/完成/失败/重试发布 `DOWNLOAD_CHANGED`）。
- 前端：`src/web/shell/store.js`（`downloadPanelOpen`、`downloadRevision`、`onDownloadChanged`）、`src/web/shell/stream-wiring.js`（`download-changed`）、`src/web/main.js`、`src/web/shell/TopBar.vue`（`downloads` 打开 `DownloadPanel`）、`src/web/App.vue`（模态宿主挂载 `DownloadPanel`）、`src/web/waterfall/CardActions.vue`（2/3/4 下载悬停菜单）、`src/web/waterfall/WaterfallCard.vue`、`src/web/waterfall/WaterfallMasonry.vue`、`src/web/waterfall/PreviewToolbar.vue`（菜单项标签改为 2/3/4）、`src/web/waterfall/PreviewDialog.vue`（真实 `submitDownload` 执行与回执）、`src/web/waterfall/WaterfallPage.vue`（`downloadCard` 接线与 `onDownloadChanged` 自动刷新，19,011 B）。
- 账目与守卫测试：`artifacts/B06/fill.json`、`artifacts/B06/m2/rows-b06-m2.csv`、`artifacts/B06/m2/contract-snapshot.json`、`tests/unit/platform/m7-negatives.test.js`（登记 `/api/download` 出口）、`tests/unit/web/1041-stream-wiring.test.js`（覆盖 `download-changed`）、`tests/e2e/shell/topbar.spec.js`（点击 `topbar-downloads` 打开 `download-panel`）。

## 4. 全量门禁实跑输出

- **对账门禁**：`ROWS=17 FIELD_DIFF=0 LOC_BAD=0`
- **归属快照**：`SNAPSHOT modules=308 seq=83/17 missing=0 state=4 out=artifacts/B06/m2/contract-snapshot.json`
- **四校验器**：
  - `PASS V1–V7`
  - `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `PASS BATCH-TABLE B06`
  - `PASS ZERO-READER keys=1368`
- **单文件体积机检（>20000 B）**：`CODE_COUNT=0`（`WaterfallPage.vue` 19,011 B、`main.js` 19,892 B）
- **全量测试**：`node --test --test-concurrency=4 --test-reporter=dot` → exit code 0（0 fail）
- **生产构建**：`npm run build` → `✓ built in 28.10s`（exit code 0）
- **候选指纹（`node D:/tmp/b05-fp.cjs`）**：`FILE=864 BYTES=60619 SHA=990476a553853ee3ebbbdfc51cb8d16dcfc499c33a8479d69d53778002c3aef7`

## 5. 最高要求第 2–5 项逐条自证与删除自检

- **第 2 项（模块化）**：
  - 依赖接口不依赖实现：下载前端请求封装集中在 `src/web/waterfall/download-actions.js`，面板与卡片/预览仅消费导出函数与 `store.js` 的 `onDownloadChanged` / `toggleDownloadPanel` 接口；服务端 `DOWNLOAD_CHANGED` 经组合根 `src/server/main.js` 注入 `publish` 回调，`download/` 不反向 `import` `artist-panel/stream.js`。
  - 单一职责：`download-actions.js` 仅负责下载请求与回执文案；`DownloadPanel.vue` 仅负责进度面板展示与刷新；`writer.js` 仅负责原图字节与 `.rot` 边车落盘。**删除自检**：移走 `DownloadPanel.vue` 仅失去进度面板 UI，卡片点击下载与 SSE 角标刷新照常工作；移走 `download-actions.js` 仅失去前端下载提交封装，服务端下载队列与 API 不受影响。
  - 组合优先于继承：未新增任何 `extends`，全部采用函数注入与 Vue 组件事件组合。
  - 状态纪律：未新增未登记模块级可变状态；前端开合与修订计数统一收口在豁免持有者 `src/web/shell/store.js`；`src/web/waterfall/` 无模块级 `let/var` 与字面色值（`state-holder-registry.test.js` 与 `single-representation.test.js` 全绿）。
  - 单文件上限 20 KB：下载提交与格式化从 `WaterfallPage.vue` 预先抽离至 `download-actions.js`，全仓代码文件 `>20000 B` 计数为 0。
- **第 3 项（禁止补丁套补丁）**：所有入口（卡片悬停菜单、预览工具条、缺失重下）共用唯一 `POST /api/download/request` -> `service.requestCard`，无旁路或兼容层；`PreviewDialog.vue` 与 `TopBar.vue` 原占位逻辑直接替换为正式实现。
- **第 4 项（禁止给不存在的东西加判定、校验）**：不放测试专用公开面与不可达分支；负向规则（23/30/54/61/73/83/87）均通过真实代码/路由扫描与行为测试验证，不添加多余防卫参数。
- **第 5 项（必须留下良好的修改空间）**：下载面板数据源唯一为 `GET /api/download/panel`，状态变更唯一事件为 `DOWNLOAD_CHANGED`，菜单档位 `[2, 3, 4]` 与提示文案集中单点维护。

B06_M2_BUILD: DONE 17 / PARTIAL 0
