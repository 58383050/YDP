# B06 M1 账目对账与回填报告（记录层）

- 日期：2026-11-24
- 依据：`artifacts/B06/review/B06-m1-build-first-r5.md`（一审增量 r5 `PASS 10 / FAIL 0`）；本单只做记录层对账，不碰产品代码与用例。
- 方法：逐行打开 `rows-b06-all.csv` 36 行的每个 `文件:行`，以当前源码该行代码片段核对是否确为该 seq 的实现位置；不成立的锚点按实测改写，成立的锚点原样保留。
- 结果：36 行全部核对；**31 行锚点校正（46 处）**，5 行原样成立（718、724、727、728、730）；状态 **已实现 29 / 待依赖 7**。

## 1. 36 行锚点核对表

| seq | id | 状态 | 原值 | 现值 | 判据（主锚点代码片段） | 判定 |
|---|---|---|---|---|---|---|
| 708 | GM-022 | 待依赖 | src/server/download/admission.js:17; src/server/download/service.js:186; src/server/download/routes.js:10 | src/server/download/admission.js:18; src/server/download/service.js:188; src/server/download/routes.js:10 | `if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };` | 校正 2 处 |
| 709 | GM-023 | 已实现 | src/server/download/admission.js:40; src/server/download/service.js:154 | src/server/download/admission.js:42; src/server/download/service.js:154 | `unit: {` | 校正 1 处 |
| 710 | GM-024 | 已实现 | src/server/download/service.js:85; src/server/download/admission.js:38 | src/server/download/service.js:84; src/server/download/admission.js:39 | `if (fileComplete(root, unit.targetRelPath)) return true;` | 校正 2 处 |
| 711 | GM-028 | 已实现 | src/server/download/service.js:154; src/server/download/repository.js:12 | src/server/download/service.js:126; src/server/download/repository.js:12 | `const pageIndex = pageIndexOf(card.pageKey);` | 校正 1 处 |
| 712 | GM-054 | 已实现 | src/server/download/admission.js:16; src/server/download/routes.js:8 | src/server/download/admission.js:17; src/server/download/routes.js:8 | `if (Array.isArray(input.items)) return { created: false, reason: 'batch_not_supported' };` | 校正 1 处 |
| 713 | GM-055 | 已实现 | src/server/download/runner.js:18; src/server/download/service.js:154 | src/server/download/runner.js:18; src/server/download/service.js:57 | `concurrency = 4,` | 校正 1 处 |
| 714 | GM-056 | 已实现 | src/server/download/runner.js:38; src/server/download/repository.js:87 | src/server/download/runner.js:40; src/server/download/repository.js:87 | `if (repo.recordFailure(task.id, clock())) {` | 校正 1 处 |
| 715 | GM-057 | 已实现 | src/server/download/runner.js:50; src/server/download/repository.js:113 | src/server/download/runner.js:56; src/server/download/repository.js:113 | `repo.resumeUnfinished(clock(), runEpoch);` | 校正 1 处 |
| 716 | GM-066 | 已实现 | src/server/download/writer.js:18; src/server/download/admission.js:19 | src/server/download/writer.js:18; src/server/download/admission.js:20 | `if (input.convertTo != null && String(input.convertTo).toLowerCase() !== ext) {` | 校正 1 处 |
| 717 | GM-077 | 待依赖 | src/server/download/panel.js:18; src/server/download/read-model.js:7; src/server/download/runner.js:38 | src/server/download/panel.js:18; src/server/download/read-model.js:7; src/server/download/runner.js:40 | `if (repo.recordFailure(task.id, clock())) {` | 校正 1 处 |
| 718 | GM-078 | 待依赖 | src/server/download/panel.js:18; src/server/download/repository.js:121 | src/server/download/panel.js:18; src/server/download/repository.js:121 | `export function buildPanel({ tasks, runEpoch }) {` | 成立，未动 |
| 719 | GM-088 | 已实现 | src/server/library/removal.js:20; src/server/library/removal.js:21; src/server/crawl/engine.js:233; src/server/download/repository.js:105 | src/server/library/removal.js:20; src/server/library/removal.js:21; src/server/crawl/engine.js:249; src/server/download/repository.js:105 | `function abortForArtist(artistId) {` | 校正 1 处 |
| 720 | GM-089 | 已实现 | src/server/download/size-admission.js:13; src/server/download/service.js:102; src/server/download/repository.js:80 | src/server/download/size-admission.js:13; src/server/download/service.js:99; src/server/download/repository.js:80 | `if (result.bytes) await verifyOriginal(result.bytes);` | 校正 1 处 |
| 721 | GM-141 | 已实现 | src/server/download/service.js:64; src/server/download/service.js:85 | src/server/download/service.js:64; src/server/download/service.js:84 | `if (fileComplete(root, unit.targetRelPath)) return true;` | 校正 1 处 |
| 722 | GM-163 | 已实现 | src/server/download/service.js:85 | src/server/download/service.js:84 | `if (fileComplete(root, unit.targetRelPath)) return true;` | 校正 1 处 |
| 723 | GM-201 | 已实现 | src/server/download/repository.js:55; src/server/download/service.js:170 | src/server/download/repository.js:55; src/server/download/service.js:168 | `const existing = repo.findActive(selected);` | 校正 1 处 |
| 724 | GM-202 | 待依赖 | src/server/download/panel.js:18; src/server/download/read-model.js:7; src/server/download/routes.js:17 | src/server/download/panel.js:18; src/server/download/read-model.js:7; src/server/download/routes.js:17 | `export function buildPanel({ tasks, runEpoch }) {` | 成立，未动 |
| 725 | GM-206 | 已实现 | src/server/download/runner.js:38; src/server/download/routes.js:8 | src/server/download/runner.js:40; src/server/download/routes.js:4 | `if (repo.recordFailure(task.id, clock())) {` | 校正 2 处 |
| 726 | GM-207 | 已实现 | src/server/download/service.js:85; src/server/download/writer.js:18; src/server/library/repository.js:70; src/server/library/scanner.js:52; src/server/db/migrations/022_local_file_content_key.sql:2 | src/server/download/service.js:90; src/server/download/writer.js:18; src/server/library/repository.js:70; src/server/library/scanner.js:52; src/server/db/migrations/022_local_file_content_key.sql:2 | `if (fileContentKey(root, file.rel_path) === unit.contentKey) return true;` | 校正 1 处 |
| 727 | GM-235 | 已实现 | src/server/download/routes.js:4; src/server/waterfall/filter.js:21; src/server/waterfall/filter.js:35; src/server/waterfall/filter.js:55 | src/server/download/routes.js:4; src/server/waterfall/filter.js:21; src/server/waterfall/filter.js:35; src/server/waterfall/filter.js:55 | `export function createDownloadRoutes({ service }) {` | 成立，未动 |
| 728 | GM-279 | 已实现 | src/server/download/repository.js:55; src/server/db/migrations/023_download_task_content_key.sql:2 | src/server/download/repository.js:55; src/server/db/migrations/023_download_task_content_key.sql:2 | `findActive({ artistId, workId, pageIndex, contentKey = null }) {` | 成立，未动 |
| 729 | GM-280 | 已实现 | src/server/download/runner.js:50; src/server/download/repository.js:113; src/server/main.js:377 | src/server/download/runner.js:56; src/server/download/repository.js:113; src/server/main.js:357 | `repo.resumeUnfinished(clock(), runEpoch);` | 校正 2 处 |
| 730 | GM-281 | 已实现 | src/server/download/writer.js:18; src/server/download/repository.js:51 | src/server/download/writer.js:18; src/server/download/repository.js:51 | `export function writeOriginal({ root, relPath, bytes }) {` | 成立，未动 |
| 731 | GM-282 | 已实现 | src/server/download/runner.js:38; src/server/download/repository.js:80 | src/server/download/runner.js:40; src/server/download/repository.js:80 | `if (repo.recordFailure(task.id, clock())) {` | 校正 1 处 |
| 732 | GM-284 | 待依赖 | src/server/download/service.js:154; src/server/download/service.js:206; src/server/download/runner.js:18 | src/server/download/service.js:179; src/server/download/read-model.js:7; src/server/download/runner.js:18 | `runner.wake();` | 校正 2 处 |
| 733 | GM-285 | 待依赖 | src/server/download/panel.js:18; src/server/download/panel.js:22; src/server/download/repository.js:121; src/server/download/read-model.js:10 | src/server/download/panel.js:18; src/server/download/panel.js:21; src/server/download/repository.js:121; src/server/download/read-model.js:10 | `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)` | 校正 1 处 |
| 734 | GM-286 | 已实现 | src/server/download/repository.js:51; src/server/download/runner.js:18; src/server/download/runner.js:38 | src/server/download/repository.js:51; src/server/download/runner.js:18; src/server/download/runner.js:40 | `if (repo.recordFailure(task.id, clock())) {` | 校正 1 处 |
| 735 | GM-287 | 已实现 | src/server/download/service.js:85; src/server/download/admission.js:38 | src/server/download/service.js:84; src/server/download/admission.js:39 | `if (fileComplete(root, unit.targetRelPath)) return true;` | 校正 2 处 |
| 736 | GM-299 | 已实现 | src/server/waterfall/repository.js:116; src/server/library/download-state.js:5; src/server/waterfall/repository.js:58 | src/server/waterfall/repository.js:124; src/server/library/download-state.js:5; src/server/waterfall/repository.js:58 | `downloadState: downloadStateOf(file ?? null),` | 校正 1 处 |
| 737 | GM-316 | 已实现 | src/server/download/routes.js:4; src/server/download/runner.js:50; src/server/download/runner.js:38; src/server/download/service.js:85 | src/server/download/routes.js:4; src/server/download/runner.js:56; src/server/download/runner.js:40; src/server/download/service.js:84 | `repo.resumeUnfinished(clock(), runEpoch);` | 校正 3 处 |
| 738 | GM-317 | 已实现 | src/server/library/presence.js:23; src/server/download/service.js:186; src/server/download/service.js:154; src/server/waterfall/repository.js:58 | src/server/library/presence.js:23; src/server/library/routes.js:54; src/server/download/redownload.js:8; src/server/waterfall/repository.js:58 | `path: '/api/library/redownload',` | 校正 2 处 |
| 739 | GM-318 | 待依赖 | src/server/download/repository.js:113; src/server/download/panel.js:18; src/server/download/read-model.js:10; src/server/main.js:377 | src/server/download/repository.js:113; src/server/download/panel.js:18; src/server/download/read-model.js:10; src/server/main.js:357 | `download.start();` | 校正 1 处 |
| 1030 | G02 | 已实现 | src/server/download/naming.js:25; src/server/download/naming.js:36; src/server/download/naming.js:48; src/server/download/admission.js:28; src/server/download/service.js:123 | src/server/download/naming.js:14; src/server/download/naming.js:16; src/server/download/naming.js:17; src/server/download/naming.js:18; src/server/download/service.js:166 | `const pid = String(sourcePid);` | 校正 5 处 |
| 1031 | G03 | 已实现 | src/server/download/runner.js:38; src/server/download/repository.js:87; src/server/download/service.js:154 | src/server/download/runner.js:40; src/server/download/repository.js:87; src/server/download/service.js:84 | `if (repo.recordFailure(task.id, clock())) {` | 校正 2 处 |
| 1066 | DL-01 | 已实现 | src/server/download/source-selection.js:33; src/server/download/service.js:166; src/server/download/transfer.js:22; src/server/download/writer.js:30; src/server/platform/http-get.js:103; src/server/download/size-admission.js:17 | src/server/download/source-selection.js:51; src/server/download/service.js:166; src/server/download/transfer.js:22; src/server/download/writer.js:30; src/server/platform/http-get.js:103; src/server/download/size-admission.js:33 | `const smaller = sameSizeSmaller(original, options);` | 校正 2 处 |
| 1070 | RUN-04 | 已实现 | src/server/download/repository.js:113; src/server/download/runner.js:50; src/server/download/routes.js:4 | src/server/download/repository.js:113; src/server/download/runner.js:56; src/server/download/routes.js:4 | `repo.resumeUnfinished(clock(), runEpoch);` | 校正 1 处 |

## 2. 锚点校正明细（31 行 / 46 处）

| seq | 原锚点 | 校正后 | 代码片段 |
|---|---|---|---|
| 708 | src/server/download/admission.js:17 | src/server/download/admission.js:18 | `if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };` |
| 708 | src/server/download/service.js:186 | src/server/download/service.js:188 | `return request(await resolveCardUnit(card));` |
| 709 | src/server/download/admission.js:40 | src/server/download/admission.js:42 | `unit: {` |
| 710 | src/server/download/service.js:85 | src/server/download/service.js:84 | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 710 | src/server/download/admission.js:38 | src/server/download/admission.js:39 | `if (localComplete) return { created: false, reason: 'local_complete' };` |
| 711 | src/server/download/service.js:154 | src/server/download/service.js:126 | `const pageIndex = pageIndexOf(card.pageKey);` |
| 712 | src/server/download/admission.js:16 | src/server/download/admission.js:17 | `if (Array.isArray(input.items)) return { created: false, reason: 'batch_not_supported' };` |
| 713 | src/server/download/service.js:154 | src/server/download/service.js:57 | `concurrency = 4,` |
| 714 | src/server/download/runner.js:38 | src/server/download/runner.js:40 | `if (repo.recordFailure(task.id, clock())) {` |
| 715 | src/server/download/runner.js:50 | src/server/download/runner.js:56 | `repo.resumeUnfinished(clock(), runEpoch);` |
| 716 | src/server/download/admission.js:19 | src/server/download/admission.js:20 | `if (input.convertTo != null && String(input.convertTo).toLowerCase() !== ext) {` |
| 717 | src/server/download/runner.js:38 | src/server/download/runner.js:40 | `if (repo.recordFailure(task.id, clock())) {` |
| 719 | src/server/crawl/engine.js:233 | src/server/crawl/engine.js:249 | `function abortForArtist(artistId) {` |
| 720 | src/server/download/service.js:102 | src/server/download/service.js:99 | `if (result.bytes) await verifyOriginal(result.bytes);` |
| 721 | src/server/download/service.js:85 | src/server/download/service.js:84 | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 722 | src/server/download/service.js:85 | src/server/download/service.js:84 | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 723 | src/server/download/service.js:170 | src/server/download/service.js:168 | `const existing = repo.findActive(selected);` |
| 725 | src/server/download/runner.js:38 | src/server/download/runner.js:40 | `if (repo.recordFailure(task.id, clock())) {` |
| 725 | src/server/download/routes.js:8 | src/server/download/routes.js:4 | `export function createDownloadRoutes({ service }) {` |
| 726 | src/server/download/service.js:85 | src/server/download/service.js:90 | `if (fileContentKey(root, file.rel_path) === unit.contentKey) return true;` |
| 729 | src/server/download/runner.js:50 | src/server/download/runner.js:56 | `repo.resumeUnfinished(clock(), runEpoch);` |
| 729 | src/server/main.js:377 | src/server/main.js:357 | `download.start();` |
| 731 | src/server/download/runner.js:38 | src/server/download/runner.js:40 | `if (repo.recordFailure(task.id, clock())) {` |
| 732 | src/server/download/service.js:154 | src/server/download/service.js:179 | `runner.wake();` |
| 732 | src/server/download/service.js:206 | src/server/download/read-model.js:7 | `panel() {` |
| 733 | src/server/download/panel.js:22 | src/server/download/panel.js:21 | `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)` |
| 734 | src/server/download/runner.js:38 | src/server/download/runner.js:40 | `if (repo.recordFailure(task.id, clock())) {` |
| 735 | src/server/download/service.js:85 | src/server/download/service.js:84 | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 735 | src/server/download/admission.js:38 | src/server/download/admission.js:39 | `if (localComplete) return { created: false, reason: 'local_complete' };` |
| 736 | src/server/waterfall/repository.js:116 | src/server/waterfall/repository.js:124 | `downloadState: downloadStateOf(file ?? null),` |
| 737 | src/server/download/runner.js:50 | src/server/download/runner.js:56 | `repo.resumeUnfinished(clock(), runEpoch);` |
| 737 | src/server/download/runner.js:38 | src/server/download/runner.js:40 | `if (repo.recordFailure(task.id, clock())) {` |
| 737 | src/server/download/service.js:85 | src/server/download/service.js:84 | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 738 | src/server/download/service.js:186 | src/server/library/routes.js:54 | `path: '/api/library/redownload',` |
| 738 | src/server/download/service.js:154 | src/server/download/redownload.js:8 | `return requestCard({ workId: card.workId, pageKey: card.pageKey });` |
| 739 | src/server/main.js:377 | src/server/main.js:357 | `download.start();` |
| 1030 | src/server/download/naming.js:25 | src/server/download/naming.js:14 | `const pid = String(sourcePid);` |
| 1030 | src/server/download/naming.js:36 | src/server/download/naming.js:16 | ``if (source === 'p') return `${pid} p${pageIndex} ${artist}.${extension}`;`` |
| 1030 | src/server/download/naming.js:48 | src/server/download/naming.js:17 | ``if (source === 'y') return `${pid} ${artist}.${extension}`;`` |
| 1030 | src/server/download/admission.js:28 | src/server/download/naming.js:18 | ``if (source === 'd') return `D_${pid} ${artist}.${extension}`;`` |
| 1030 | src/server/download/service.js:123 | src/server/download/service.js:166 | `targetRelPath: withExtension(unit.targetRelPath, version.ext),` |
| 1031 | src/server/download/runner.js:38 | src/server/download/runner.js:40 | `if (repo.recordFailure(task.id, clock())) {` |
| 1031 | src/server/download/service.js:154 | src/server/download/service.js:84 | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 1066 | src/server/download/source-selection.js:33 | src/server/download/source-selection.js:51 | `const smaller = sameSizeSmaller(original, options);` |
| 1066 | src/server/download/size-admission.js:17 | src/server/download/size-admission.js:33 | `export async function assertOriginalFileAdmission(filePath) {` |
| 1070 | src/server/download/runner.js:50 | src/server/download/runner.js:56 | `repo.resumeUnfinished(clock(), runEpoch);` |

> 校正口径：行号一律以 2026-11-24 当前工作区源码实测为准；只改 `loc` 的行号与指向，未改列结构、seq、id、test 列。原锚点落在 `}`、注释、空行或越界行（如 `service.js:206`、`naming.js:48`）的，均按该 seq 的直接实现语句改指；原锚点本就指向直接实现语句的（如 719 的 `removal.js:20/21`、736 的 `download-state.js:5`）未动。

## 3. 9 行待依赖复核（@B06-M2）

| seq | 原状态 | 复核结论 | 依据 |
|---|---|---|---|
| 708 | 待依赖 | **仍待依赖 @B06-M2** | 服务端卡片准入、解析与准入链已由 `708-explicit-click-only.test.js`、`708-card-payload.test.js` 覆盖；但前端执行接缝仍为空：`src/web/waterfall/WaterfallPage.vue:361` `download() {}`，且 `src/web` 无 `/api/download/request` 调用方。缺「明确点击→正式保存」的端到端落点。 |
| 717 | 待依赖 | **仍待依赖 @B06-M2** | 服务端 `buildPanel`／`panel()` 与失败自动重试由 `717-panel-progress.test.js` 覆盖；下载面板 UI 未建（`src/web/shell/TopBar.vue:148`「下载任务与进度页尚未建立（@B06）」）。 |
| 718 | 待依赖 | **仍待依赖 @B06-M2** | 运行/历史分账与持久历史由 `718-completed-history.test.js` 覆盖；面板 UI 未建，同 `TopBar.vue:148`。 |
| 724 | 待依赖 | **仍待依赖 @B06-M2** | 单一 `panel()` 读面与唯一 `/api/download/panel` 端点由 `724-single-progress-panel.test.js` 覆盖；进度控件 UI 未建。 |
| 732 | 待依赖 | **仍待依赖 @B06-M2** | 请求同步返回、后台取件、随时读 panel 由 `732-background-progress.test.js` 覆盖；可「查看」进度的 UI 未建。 |
| 733 | 待依赖 | **仍待依赖 @B06-M2** | 进行中/失败可见、成功进本次历史的**读面**由 `733-panel-history-visible.test.js` 覆盖；可展开面板 UI 未建。 |
| 736 | 待依赖 | **改已实现** | 服务端每卡 `downloadState`（`waterfall/repository.js:124`、`library/download-state.js:5`）＋前端 `statusBadge`（`web/waterfall/waterfall-model.js:78-80`、`WaterfallCard.vue:35`）均由 `736-per-card-status.test.js`、`736-download-state.test.js`、`736-danbooru-prefix-match.test.js` 实测覆盖，含逐页互不继承与 D_ 前缀归一。 |
| 738 | 待依赖 | **改已实现** | `presence.js:23` 只改 present、`library/routes.js:54` 的 `/api/library/redownload`、`redownload.js:8` 复用同一 `requestCard` 准入，均由 `588-redownload-triggers.test.js`（真实 HTTP 落任务行）与 `738-deleted-redownload.test.js`（删除态→重下→恢复、历史保留、不重排、不自动补回）覆盖。 |
| 739 | 待依赖 | **仍待依赖 @B06-M2** | `run_epoch` 只列本次完成项、重启恢复、持久历史不动由 `739-session-history.test.js` 覆盖；面板 UI 未建。 |

- 结论：**9 行中 2 行（736、738）本轮已由代码与用例真实覆盖，改已实现并补证据；7 行无 UI/前端接线证据，仍留 @B06-M2，不猜、不提前勾。**
- 另：`736` 改状态后 `depends` 清空；`738` 同理。其余 7 行 `depends=@B06-M2` 不变。

## 4. fill.json

- 路径：`artifacts/B06/fill.json`
- 键集：`batch`、`rows`、`notes`；`rows` 为对象，键＝36 个 seq（`708`—`1070`），行数 **36**。
- 每行字段与 `artifacts/B05/fill.json` 同构：`id`、`loc`、`plan`、`ev`、`status`，待依赖行另含 `depends`（7 行，均 `["@B06-M2"]`）。
- `id` 取 `ledger/rules.jsonl` 的规则编号（如 `GM-022`、`G02`），与 `verify-batch-table` T7 及既有 B05 账同构；G-CAND 行号按 seq 对应验收矩阵。
- 状态计数：**已实现 29 / 待依赖 7**；`ev` 为 rows 的 `test` 列原文（45 个测试文件引用逐一实测存在，缺 0），738 另补 `588-redownload-triggers.test.js`。

## 5. 校验器末行（各跑一次）

```
PASS T1 行数 — 表 76 / 计划 76
PASS T2 seq 序列 — 76 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 36 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
PASS BATCH-TABLE B06
```

```
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
```

- 观察：`rule-table.md` 仍为 76 行「（待填）」——本单允许写入面不含该文件，且 M1 只对账 36 行；`fill.json` 的 36 键已由 T6/T7 命中，后续由 `export-batch-table.mjs B06` 统一生成时再落表。

## 6. 边界与五项表态

- 只写：`artifacts/B06/m1/rows-b06-all.csv`、`artifacts/B06/fill.json`、`artifacts/B06/m1/report-b06-m1-ledger.md`；产品代码、用例、审核报告、其他批次账目未动。
- 未跑 `node --test`、构建、e2e、`npm test`；未做 git 写操作；未使用计划/待办工具。

1. **功能完整**：36 行逐行有「原值→现值→当前行代码片段」，7 行待依赖逐行有 `@B06-M2` 归属，2 行改状态均有代码位置＋用例名；未丢 seq（708—739、1030—1031、1066、1070 全覆盖）。本单不跑产品测试，运行证据以两个校验器末行＋45 个测试文件存在性为准，不冒充测试绿。
2. **模块化**：纯记录层改写；未新增模块、依赖、公开面或状态持有者；不改 import/调用边。
3. **禁止补丁套补丁**：只把账目校正到当前唯一实现，不为旧行号保留旁路或兼容层；同一事实只改一处（rows CSV），fill 由 rows 生成。
4. **禁止给不存在的东西加判定**：736/738 仅在有代码＋用例处改已实现；其余 7 行缺 UI 证据即留待依赖，未新增校验器或空面。
5. **必须留下良好的修改空间**：rows CSV 是逐行账目单一表示，fill.json 机读派生；行号可随源码单点更新，不需在报告与账目各维护一套。

- 末行口径：DONE＝本轮已实现行数；PARTIAL＝仍待依赖行数（7 行均 `@B06-M2`）。

B06_M1_LEDGER: DONE 29 / PARTIAL 7
