# B06 M1 账目回写报告（ledger2）

- 日期：2026-11-24
- 依据：一审 r6 `A4 FAIL`（`artifacts/B06/review/B06-m1-build-first-r6.md`）＋整改 H 的事实表 `artifacts/B06/m1/rows-fix-h.csv`
- 写面：`artifacts/B06/m1/rows-b06-all.csv`、`artifacts/B06/fill.json`、本报告；产品代码、用例、审核报告、其他批次账目只读
- 结果：738 回写为 `待依赖 @B06-M2`；36 行 loc 逐行重核，31 行校正（43 个锚点改写/新增）、5 行原样成立；fill 与 CSV 的 loc/status/depends 0 mismatch

## 1. 738 回写前后

| 项 | 回写前 | 回写后 |
|---|---|---|
| status | `已实现` | `待依赖` |
| depends | 空 | `@B06-M2` |
| test | `738-deleted-redownload.test.js` | `738-deleted-redownload.test.js; 588-redownload-triggers.test.js` |
| 证据缺口 | 仅写服务端事实，未说明点击段未交付 | 用户点击消费未交付：`PreviewDialog.vue:31,153` 已产出 `downloadRequest` 并 `$emit`，但 `WaterfallPage.vue:361 download() {}` 为空实现、无 api 调用 |

回写后的 note 原文：

> 服务端段已落地并有证据（588 三条 HTTP 用例：建任务/去重/404；738 用例：外部删除→已删除、主动重下→已下载、历史保留）；用户点击段未交付：PreviewDialog.vue:31,153 已产出 downloadRequest 并 $emit，但 WaterfallPage.vue:361 download() {} 为空实现、无 api 调用。UI 消费在 src/web（本单只读），按最高要求 1 判待依赖，不写已实现

## 2. 36 行锚点核对表

| seq | id | 状态 | 判定 | 校正处数 | 主锚点（现值代码片段） |
|---|---|---|---|---|---|
| 708 | GM-022 | 待依赖 | 校正 | 2 | `if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };` |
| 709 | GM-023 | 已实现 | 校正 | 2 | `workId: input.workId,` |
| 710 | GM-024 | 已实现 | 校正 | 2 | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 711 | GM-028 | 已实现 | 校正 | 2 | `const pageIndex = pageIndexOf(card.pageKey) ?? 0;` |
| 712 | GM-054 | 已实现 | 校正 | 1 | `if (Array.isArray(input.items)) return { created: false, reason: 'batch_not_supported' };` |
| 713 | GM-055 | 已实现 | 校正 | 1 | `concurrency = 4,` |
| 714 | GM-056 | 已实现 | 成立 | 0 | `if (repo.recordFailure(task.id, clock())) {` |
| 715 | GM-057 | 已实现 | 校正 | 1 | `repo.resumeUnfinished(clock(), runEpoch);` |
| 716 | GM-066 | 已实现 | 校正 | 1 | `if (input.convertTo != null && String(input.convertTo).toLowerCase() !== ext) {` |
| 717 | GM-077 | 待依赖 | 校正 | 1 | `export function buildPanel({ tasks, runEpoch }) {` |
| 718 | GM-078 | 待依赖 | 校正 | 2 | `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)` |
| 719 | GM-088 | 已实现 | 校正 | 1 | `UPDATE download_task SET status = 'aborted', updated_at = ?` |
| 720 | GM-089 | 已实现 | 校正 | 2 | `if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1700 || height < 770) {` |
| 721 | GM-141 | 已实现 | 校正 | 2 | `return stat.isFile() && stat.size > 0;` |
| 722 | GM-163 | 已实现 | 校正 | 1 | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 723 | GM-201 | 已实现 | 校正 | 2 | `findActive({ artistId, workId, pageIndex, contentKey = null }) {` |
| 724 | GM-202 | 待依赖 | 校正 | 1 | `export function buildPanel({ tasks, runEpoch }) {` |
| 725 | GM-206 | 已实现 | 成立 | 0 | `if (repo.recordFailure(task.id, clock())) {` |
| 726 | GM-207 | 已实现 | 校正 | 1 | `if (fileContentKey(root, file.rel_path) === unit.contentKey) return true;` |
| 727 | GM-235 | 已实现 | 成立 | 0 | `export function createDownloadRoutes({ service }) {` |
| 728 | GM-279 | 已实现 | 校正 | 1 | `findActive({ artistId, workId, pageIndex, contentKey = null }) {` |
| 729 | GM-280 | 已实现 | 校正 | 1 | `repo.resumeUnfinished(clock(), runEpoch);` |
| 730 | GM-281 | 已实现 | 校正 | 1 | `UPDATE download_task SET status = 'pending', run_epoch = ?, updated_at = ?` |
| 731 | GM-282 | 已实现 | 校正 | 1 | `UPDATE download_task SET status = 'failed', attempts = attempts + 1, updated_at = ? WHERE id = ? AND status IN ('running', 'pending')` |
| 732 | GM-284 | 待依赖 | 校正 | 1 | `runner.wake();` |
| 733 | GM-285 | 待依赖 | 校正 | 3 | `const running = tasks.filter((task) => RUNNING.has(task.status)).map(view);` |
| 734 | GM-286 | 已实现 | 校正 | 1 | `return one("SELECT * FROM download_task WHERE status = 'pending' ORDER BY id LIMIT 1") ?? null;` |
| 735 | GM-287 | 已实现 | 校正 | 2 | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 736 | GM-299 | 已实现 | 成立 | 0 | `const pageIndex = pageKey == null ? null : Number(/^p(\d+)$/.exec(pageKey)?.[1]);` |
| 737 | GM-316 | 已实现 | 校正 | 1 | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 738 | GM-317 | 待依赖 | 成立（loc 未动） | 0 | `const present = isFile(fsOps, path.join(root, f.rel_path));` |
| 739 | GM-318 | 待依赖 | 校正 | 2 | `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)` |
| 1030 | G02 | 已实现 | 校正 | 1 | `targetRelPath: withExtension(unit.targetRelPath, version.ext),` |
| 1031 | G03 | 已实现 | 校正 | 1 | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 1066 | DL-01 | 已实现 | 校正 | 1 | `const version = selectDownloadVersion({` |
| 1070 | RUN-04 | 已实现 | 校正 | 1 | `repo.resumeUnfinished(clock(), runEpoch);` |

## 3. 43 个锚点校正明细（原值 → 现值 → 当前行代码片段）

| seq | 原值 | 现值 | 当前行代码片段 |
|---|---|---|---|
| 708 | `src/server/download/admission.js:18` | `src/server/download/admission.js:19` | `if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };` |
| 708 | `src/server/download/service.js:188` | `src/server/download/service.js:116` | `async function resolveCardUnit(card) {` |
| 709 | `src/server/download/admission.js:42` | `src/server/download/admission.js:45` | `workId: input.workId,` |
| 709 | `src/server/download/service.js:154` | `src/server/download/service.js:169` | `const task = repo.createTask({` |
| 710 | `src/server/download/service.js:84` | `src/server/download/service.js:80` | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 710 | `src/server/download/admission.js:39` | `src/server/download/admission.js:40` | `if (localComplete) return { created: false, reason: 'local_complete' };` |
| 711 | `src/server/download/service.js:126` | `src/server/download/service.js:123` | `const pageIndex = pageIndexOf(card.pageKey) ?? 0;` |
| 711 | `src/server/download/repository.js:12` | `src/server/download/repository.js:29` | `(artist_id, work_id, page_index, url, ext, target_rel_path, content_key,` |
| 712 | `src/server/download/admission.js:17` | `src/server/download/service.js:150` | `if (Array.isArray(input.items)) return { created: false, reason: 'batch_not_supported' };` |
| 713 | `src/server/download/service.js:57` | `src/server/download/service.js:53` | `concurrency = 4,` |
| 715 | `src/server/download/repository.js:113` | `src/server/download/repository.js:117` | `UPDATE download_task SET status = 'pending', run_epoch = ?, updated_at = ?` |
| 716 | `src/server/download/admission.js:20` | `src/server/download/admission.js:21` | `if (input.convertTo != null && String(input.convertTo).toLowerCase() !== ext) {` |
| 717 | `src/server/download/panel.js:18` | `src/server/download/panel.js:20` | `export function buildPanel({ tasks, runEpoch }) {` |
| 718 | `src/server/download/panel.js:18` | `src/server/download/panel.js:23` | `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)` |
| 718 | `src/server/download/repository.js:121` | `src/server/download/repository.js:127` | `FROM download_task WHERE status = 'completed' ORDER BY completed_at, id` |
| 719 | `src/server/download/repository.js:105` | `src/server/download/repository.js:109` | `UPDATE download_task SET status = 'aborted', updated_at = ?` |
| 720 | `src/server/download/service.js:99` | `src/server/download/service.js:95` | `if (result.bytes) await verifyOriginal(result.bytes);` |
| 720 | `src/server/download/repository.js:80` | `src/server/download/runner.js:40` | `if (repo.recordFailure(task.id, clock())) {` |
| 721 | `src/server/download/service.js:64` | `src/server/download/service.js:60` | `return stat.isFile() && stat.size > 0;` |
| 721 | `src/server/download/service.js:84` | `src/server/download/service.js:80` | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 722 | `src/server/download/service.js:84` | `src/server/download/service.js:80` | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 723 | `src/server/download/repository.js:55` | `src/server/download/repository.js:57` | `findActive({ artistId, workId, pageIndex, contentKey = null }) {` |
| 723 | `src/server/download/service.js:168` | `src/server/download/service.js:166` | `if (existing) return { created: false, reason: 'task_exists', task: existing };` |
| 724 | `src/server/download/panel.js:18` | `src/server/download/panel.js:20` | `export function buildPanel({ tasks, runEpoch }) {` |
| 726 | `src/server/download/service.js:90` | `src/server/download/service.js:86` | `if (fileContentKey(root, file.rel_path) === unit.contentKey) return true;` |
| 728 | `src/server/download/repository.js:55` | `src/server/download/repository.js:57` | `findActive({ artistId, workId, pageIndex, contentKey = null }) {` |
| 729 | `src/server/download/repository.js:113` | `src/server/download/repository.js:117` | `UPDATE download_task SET status = 'pending', run_epoch = ?, updated_at = ?` |
| 730 | `src/server/download/repository.js:51` | `src/server/download/repository.js:117` | `UPDATE download_task SET status = 'pending', run_epoch = ?, updated_at = ?` |
| 731 | `src/server/download/repository.js:80` | `src/server/download/repository.js:84` | `UPDATE download_task SET status = 'failed', attempts = attempts + 1, updated_at = ? WHERE id = ? AND status IN ('running', 'pending')` |
| 732 | `src/server/download/service.js:179` | `src/server/download/service.js:176` | `runner.wake();` |
| 733 | `src/server/download/panel.js:18` | `src/server/download/panel.js:21` | `const running = tasks.filter((task) => RUNNING.has(task.status)).map(view);` |
| 733 | `src/server/download/panel.js:21` | `src/server/download/panel.js:23` | `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)` |
| 733 | `src/server/download/repository.js:121` | `src/server/download/repository.js:127` | `FROM download_task WHERE status = 'completed' ORDER BY completed_at, id` |
| 734 | `src/server/download/repository.js:51` | `src/server/download/repository.js:54` | `return one("SELECT * FROM download_task WHERE status = 'pending' ORDER BY id LIMIT 1") ?? null;` |
| 735 | （原无此锚点） | `src/server/download/service.js:80` | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 735 | `src/server/download/admission.js:39` | `src/server/download/admission.js:40` | `if (localComplete) return { created: false, reason: 'local_complete' };` |
| 737 | `src/server/download/service.js:84` | `src/server/download/service.js:80` | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 739 | `src/server/download/repository.js:113` | `src/server/download/repository.js:117` | `UPDATE download_task SET status = 'pending', run_epoch = ?, updated_at = ?` |
| 739 | `src/server/download/panel.js:18` | `src/server/download/panel.js:23` | `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)` |
| 1030 | `src/server/download/service.js:166` | `src/server/download/service.js:163` | `targetRelPath: withExtension(unit.targetRelPath, version.ext),` |
| 1031 | `src/server/download/service.js:84` | `src/server/download/service.js:80` | `if (fileComplete(root, unit.targetRelPath)) return true;` |
| 1066 | `src/server/download/service.js:166` | `src/server/download/service.js:152` | `const version = selectDownloadVersion({` |
| 1070 | `src/server/download/repository.js:113` | `src/server/download/repository.js:117` | `UPDATE download_task SET status = 'pending', run_epoch = ?, updated_at = ?` |

## 4. fill.json 同步结果

- 键集：`batch`、`rows`、`notes`；`rows` 36 键，与 CSV 36 行逐一对应。
- 逐行比对：`loc`、`status`、`depends` 与回写后 CSV **0 mismatch**；738 的 fill 与 CSV 同口径（`待依赖` / `["@B06-M2"]`）。
- 状态计数：**已实现 28 / 待依赖 8**（708、717、718、724、732、733、738、739 均 `@B06-M2`）。
- `notes` 已同步：36 行核对方式、28/8 计数、738 点击段缺口、锚点漂移样例、记录层边界。
- `plan` 字段保留上一轮记录层对账的历史表述；本轮事实以 `loc`、`status`、`depends` 与本报告为准。

## 5. 校验器末行

```text
PASS T1 行数 — 表 76 / 计划 76
PASS T2 seq 序列 — 76 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 36 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
PASS BATCH-TABLE B06
```

命令：`node tools/verify-batch-table.mjs B06`（只跑一次）。

## 6. 五项表态

1. **功能完整**：36 行逐行给出判定、校正项旧值→新值与该行代码片段；738 的状态、depends、test、缺口说明与 `rows-fix-h.csv` 同事实，未丢 seq（708—739、1030—1031、1066、1070 全覆盖）。本单不跑产品测试，不冒充运行绿；可运行证据仍为各行 test 列用例名。
2. **模块化**：纯记录层；未新增模块、依赖、公开面、状态持有者，未改 import/调用边与产品代码。
3. **禁止补丁套补丁**：只把账目校正到当前唯一实现；CSV 为逐行账目单一表示，fill 与其同口径，不为旧行号保留旁路或第二份判断。
4. **禁止给不存在的东西加判定**：738 缺用户点击消费即判待依赖，不因服务端 HTTP 入口已通就写已实现；未新增校验器、空面或不可达分支。
5. **必须留下良好的修改空间**：CSV 每行独立、锚点随源码单点更新；fill 由同一事实同步，报告只记录本轮对照，不改产品结构。

边界：只写允许的三个文件；未跑 `node --test`、构建、e2e、`npm test`，未做 git 写操作，未使用计划/待办工具。

末行口径：DONE＝已实现行数；PARTIAL＝仍待依赖行数（8 行均 `@B06-M2`）。

B06_M1_LEDGER2: DONE 28 / PARTIAL 8
