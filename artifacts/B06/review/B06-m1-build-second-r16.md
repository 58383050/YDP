SECOND_REVIEW_FULL: FAIL/5

## 0 派单边界与候选

派单越界检查：无。§1、§5 给出候选、裁定与前轮取证索引，§1 指定同源审核清单，清单中的步骤用于复现和读面取证。席位正文对应二审 r16。`SEQ=708–739,1030,1031,1066,1070` 共 36 条。`MUTATE` 与 §0、§3 合读为本席唯一报告及明示授权的临时探针输出。

## 1 Q3 六项独立取证

每件在空 `B06_PROBE_ROOT`（默认 r9 isolated）与 `$env:B06_PROBE_ROOT=(Get-Location).Path`（候选）各跑一次。下表「探针与命令」列是每件命令 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/<文件名>` 的文件名及真实退出码。完整 TAP 在 `D:/tmp/b06-m1/second-r16/{red,green}-<文件基名>.tap`。

| 判什么 | 反例怎么造 | 什么算红 | 探针与命令、实际输出 |
|---|---|---|---|
| Q3-1 PASS · 721 双无键异版必须独立请求并写新版 | 下载 v1，盘上保留。追加两个内容键均为空的当前 v2，再点同页，逐件读盘。 | 第二次未建、回 local_complete、任务或文件数少于 2，或新版字节非 v2。 | `q3-1-721-same-path-keyless.test.mjs`。红 exit=1，`created:false,reason:"local_complete",taskCount:1,secondBytes:null`，盘 1 件。绿 exit=0，`first:1,second:{created:true,id:2},taskCount:2,secondBytes:"q3-1-p-original-v2"`，盘 2 件。 |
| Q3-2 PASS · 726 前段等键共享，后段异版分别管理 | 前段同画师两站等键，只登记 Y 文件；后段只登记双无键前版。读取 P 卡片、预览、定位。 | 前段未共享、借了卡片路径或预览定位没给 Y 档；后段报告 downloaded/present=1 或预览／定位给旧档。 | `q3-2-726-gm207-version-obligations.test.mjs`。红 exit=1，后段 `downloaded,present:1`，预览和定位都给旧档，前段通过。绿 exit=0，前段 `downloaded,relPath:null`，预览和定位同为 `画师甲/302 画师甲.jpg`，实盘 `q3-2-shared`。后段 `not_downloaded,present:null`，两路径 null。 |
| Q3-3 PASS · 728 双无键旧任务在办，新版独立入队 | transfer 被栅栏锁住时准入 v2，再请求同页，释放栅栏并读实际在盘字节。 | 回 task_exists、第二个 id 未分开、两个任务或两个文件未分别留下两份原字节。 | `q3-3-728-inflight-keyless.test.mjs`。红 exit=1，`first:1,second:{created:false,reason:"task_exists",id:1}`。绿 exit=0，`first:1,second:{created:true,id:2}`，reason 字段缺席，任务和盘各 2 件，`q3-3-p-original-v1` 与 `q3-3-p-original-v2` 各一份。 |
| Q3-4 PASS · 735 新版准入后盘上旧档不短路 | 先正式准入再下载 v1，用同一 createAdmission 准入 v2 并再点。 | 回 local_complete 或任务、文件任一计数不是 2。 | `q3-4-735-local-complete-counts.test.mjs`。两侧准入均 `versioned`（id 2）。红 exit=1，`created:false,reason:"local_complete",taskCount:1`、盘 1 件。绿 exit=0，`created:true,id:2,taskCount:2`、盘 2 件。 |
| Q3-5 PASS · 736 卡片、预览、定位三处按当前版 | 准入 v2 而盘上只留 v1，对预览与定位路径实读字节。 | 当前报已下载，或者任一路径实际读出 v1。 | `q3-5-736-read-end-bytes.test.mjs`。红 exit=1，`downloaded`，预览及定位都给 `画师甲/910 p0 画师甲.jpg`，均读得 `q3-5-p-original-1800x800`。绿 exit=0，`not_downloaded,preview:null,previewBytes:null,reveal:null,revealBytes:null`。 |
| Q3-6 PASS · 两键对象级消费 | 装配两个生产工厂，用接收者身份索引源代码和测试读者，统计实际返回键。 | 生产返回对象含对应键但 prodReaders=0。 | `q3-6-public-surface-recovery-stop.test.mjs`。红 exit=1，waterfall.recovery `true/0/2/TEST_ONLY/ZERO_READER`，download.stop `true/0/1/TEST_ONLY/ZERO_READER`。绿 exit=0，分别 `false/0/1/ABSENT`（唯一测试为缺席断言）、`false/0/0/ABSENT`。字段次序 present/prodReaders/testReaders/verdict。 |

## 2 R14-1 功能完整与逐 seq 对照

候选逐行对照 GM_F08.json、GENERAL_LOCKED.json、DOMAIN_LOCKED.json 及 2026-11-25 命名裁定。依赖核读 B06 批次 M2 索引（`artifacts/B06/plan.md:233`）及当前空接线。36 行共 100 个 loc，CSV 与 fill 的 id/loc/ev/status/depends 差异 0。每行实际执行表中 `node --test --test-reporter=tap` 后的全部文件，逐行 TAP 保存在 `D:/tmp/b06-m1/second-r16/seq-<seq>.tap`。以下为 M1 工程审核判断。

| seq／原件 id | 账目状态／本席判定 | loc 代码回读 | 独立命令参数和输出 |
|---|---|---|---|
| 708 / GM-022 | 待依赖。待依赖成立。@B06-M2 前端点击与 API，&#96;WaterfallPage.vue:362&#96; 仍为空。 | `src/server/download/admission.js:19 if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };`；`src/server/download/service.js:168 url: version.url,`；`src/server/download/routes.js:10 const result = await service.requestCard(body ?? {});` | `tests/unit/download/708-explicit-click-only.test.js tests/integration/download/708-card-payload.test.js` → exit=0，`# tests 5 # pass 5 # fail 0 # skipped 0`，`ok - 708 卡片载荷直建任务，Y 站命名取 sourcePid 而非内部 workId` |
| 709 / GM-023 | 已实现。已实现成立。独立选择成员。 | `src/server/download/admission.js:19 if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };`；`src/server/download/service.js:175 if (!decision.created) return decision;` | `tests/unit/download/709-cluster-single-member.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 709 相似簇请求只落选中成员，其余簇成员不建立任务` |
| 710 / GM-024 | 已实现。已实现不成立。V 尺寸往返和未登记新尺寸均误回 local_complete。 | `src/server/download/service.js:80 const candidates = [unit.targetRelPath];`；`src/server/download/admission.js:41 if (localComplete) return { created: false, reason: 'local_complete' };` | `tests/unit/download/710-local-complete-skip.test.js tests/integration/download/710-local-complete-library-scan.test.js` → exit=0，`# tests 6 # pass 6 # fail 0 # skipped 0`，`ok - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留` |
| 711 / GM-028 | 已实现。已实现成立。独立页键。 | `src/server/download/service.js:158 const version = selectDownloadVersion({`；`src/server/download/repository.js:36 (artist_id, work_id, page_index, url, ext, target_rel_path, content_key, version_id,`；`src/server/download/repository.js:42 pageIndex,`；`src/server/download/repository.js:47 versionId ?? null,` | `tests/unit/download/711-pixiv-page-unit.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 711 多页作品只落被点页，其他页不建任务` |
| 712 / GM-054 | 已实现。已实现成立。批量 POST 拒绝，单图有效。 | `src/server/download/service.js:211 request,`；`src/server/download/service.js:212 requestCard,` | `tests/unit/download/712-no-batch-download.test.js tests/integration/download/712-batch-route.test.js` → exit=0，`# tests 2 # pass 2 # fail 0 # skipped 0`，`ok - 712 POST 批量请求返回 400 且不落任务，单张点击建立任务` |
| 713 / GM-055 | 已实现。已实现成立。第二任务并行。 | `src/server/download/runner.js:22 while (active < concurrency) {`；`src/server/download/runner.js:28 run(task);` | `tests/unit/download/713-parallel-independent.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 713 进行中仍可建第二个独立任务，两条同时运行` |
| 714 / GM-056 | 已实现。已实现成立。失败保留并自动重试，操作面无手动暂停取消。 | `src/server/download/runner.js:47 if (repo.recordFailure(task.id, clock())) {`；`src/server/download/runner.js:56 }, retryDelayMs);` | `tests/unit/download/714-continuous-retry.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 714 失败自动重试且无暂停/取消公开面` |
| 715 / GM-057 | 已实现。已实现成立。启动恢复。 | `src/server/download/runner.js:65 start() {`；`src/server/download/runner.js:67 repo.resumeUnfinished(clock(), runEpoch);` | `tests/unit/download/715-restart-resume.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 715 重启后未完成（pending/running）任务自动恢复并完成` |
| 716 / GM-066 | 已实现。已实现成立。源格式及字节保留。 | `src/server/download/admission.js:22 return { created: false, reason: 'format_conversion_not_allowed' };`；`src/server/download/writer.js:20 fs.writeFileSync(abs, bytes);` | `tests/unit/download/716-original-format.test.js tests/unit/download/728-content-key-algorithm.test.js` → exit=0，`# tests 3 # pass 3 # fail 0 # skipped 0`，`ok - 716 落盘字节与来源一致、扩展名保持原格式，显式转换被拒` |
| 717 / GM-077 | 待依赖。待依赖成立。@B06-M2 可展开面板与下载进度角标。 | `src/server/download/panel.js:20 const running = tasks.filter((task) => isActiveStatus(task.status)).map(view);`；`src/server/download/panel.js:24 const badge = { running: 0, failed: 0, completed: history.length };`；`src/server/download/read-model.js:8 return buildPanel({ tasks: repo.listTasks(), runEpoch });` | `tests/unit/download/717-panel-progress.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 717 进度面板带角标、可展开，失败任务保留并自动重试` |
| 718 / GM-078 | 待依赖。待依赖成立。@B06-M2 完成历史在面板的呈现。 | `src/server/download/panel.js:22 .filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)`；`src/server/download/panel.js:23 .map(view);`；`src/server/download/repository.js:168 listHistory() {` | `tests/unit/download/718-completed-history.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 718 完成后移出运行面板、本次运行历史可见，重启后面板不续列但管理历史仍在` |
| 719 / GM-088 | 已实现。已实现成立。抓取及下载仅终止指定画师在办任务。 | `src/server/library/removal.js:20 if (download) cleanups.push((artistId) => download.abortForArtist(artistId));`；`src/server/download/repository.js:155 WHERE artist_id = ? AND status IN ${ACTIVE}&#96;,` | `tests/unit/download/719-remove-artist-terminates.test.js tests/integration/download/719-removal-terminates.test.js tests/integration/download/719-crawl-terminates.test.js` → exit=0，`# tests 4 # pass 4 # fail 0 # skipped 0`，`ok - 719 抓取域终止该画师未完成任务，其他画师与已完成任务不受影响` |
| 720 / GM-089 | 已实现。已实现成立。实得宽高过闸，错规格重试。 | `src/server/download/size-admission.js:14 if (!Number.isInteger(width) &#124;&#124; !Number.isInteger(height) &#124;&#124; width < 1700 &#124;&#124; height < 770) {`；`src/server/download/runner.js:47 if (repo.recordFailure(task.id, clock())) {` | `tests/unit/download/720-obtained-size-admission.test.js` → exit=0，`# tests 3 # pass 3 # fail 0 # skipped 0`，`ok - 720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成` |
| 721 / GM-141 | 已实现。已实现不成立。V 新响应被旧档误满足，C 异版写覆盖。Q3-1：node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs；默认 r9 exit 1，created=false、local_complete、taskCount=1、onDisk=1、secondBytes=null；同命令设 B06_PROBE_ROOT 为候选 exit 0，created=true、id=2、taskCount=2、onDisk=2、secondBytes=q3-1-p-original-v2。 | `src/server/download/service.js:80 const candidates = [unit.targetRelPath];`；`src/server/download/service.js:97 return fileComplete(root, unit.targetRelPath);`；`src/server/download/service.js:202 workId: card.workId,` | `tests/unit/download/721-real-original-skip.test.js tests/integration/download/721-keyless-version-local-complete.test.js tests/integration/download/710-local-complete-library-scan.test.js tests/unit/download/721-latest-vs-attribution.test.js` → exit=0，`# tests 9 # pass 9 # fail 0 # skipped 0`，`ok - 721 无内容键换版：旧版在盘不得触发 local_complete，新版本落盘归新版本行` |
| 722 / GM-163 | 已实现。已实现成立。无自动修复分支。 | `src/server/download/admission.js:41 if (localComplete) return { created: false, reason: 'local_complete' };`；`src/server/download/service.js:55 try {` | `tests/unit/download/722-no-automatic-corruption-handling.test.js` → exit=0，`# tests 2 # pass 2 # fail 0 # skipped 0`，`ok - 722 损坏本地原图不被自动检测/重下/修复，文件原样保留` |
| 723 / GM-201 | 已实现。已实现成立。同图重复回执复用 task id；V 对不同版本身份另判。 | `src/server/download/repository.js:82 findActive(unit) {`；`src/server/download/service.js:200 if (Array.isArray(card.items)) return { created: false, reason: 'batch_not_supported' };` | `tests/unit/download/723-single-valid-task.test.js tests/integration/download/723-duplicate-request-route.test.js` → exit=0，`# tests 3 # pass 3 # fail 0 # skipped 0`，`ok - 723 重复 POST 返回同一任务且只落一行，不同页各自建任务` |
| 724 / GM-202 | 待依赖。待依赖成立。@B06-M2 接既有状态区域的面板 UI。 | `src/server/download/routes.js:17 path: '/api/download/panel',`；`src/server/download/panel.js:29 return { expandable: true, running, history, badge };` | `tests/unit/download/724-single-progress-panel.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 724 下载进度只复用既有可展开面板，不复制第二套进度控件或端点` |
| 725 / GM-206 | 已实现。已实现成立。失败只走自动重试入口。 | `src/server/download/runner.js:48 schedule(() => {`；`src/server/download/runner.js:54 repo.retry(task.id, clock());`；`src/server/download/routes.js:5 return [` | `tests/unit/download/725-auto-retry-only.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 725 失败后仅由既有自动重试机制再次执行，无立即重试人工入口` |
| 726 / GM-207 | 已实现。前段等键共享成立（P 卡路径 null，预览和定位都开同一 Y 字节 q3-2-shared）。后段分别管理不成立（V/C）。Q3-2 所测双无键先准入确实由 r9 的 downloaded/present=1/旧路径转为 not_downloaded/present=null/预览定位均 null。 | `src/server/download/naming.js:50 export function freeNameOf({ root, relPath, repo, libraryRepo, fsOps = fs, exceptTaskId = null }) {`；`src/server/download/repository.js:84 all(&#96;SELECT * FROM download_task WHERE status IN ${ACTIVE} ORDER BY id&#96;).find((task) =>`；`src/server/download/writer.js:20 fs.writeFileSync(abs, bytes);`；`src/server/db/migrations/025_version_attribution.sql:3 ALTER TABLE download_task ADD COLUMN version_id INTEGER;` | `tests/unit/download/726-shared-content-status.test.js tests/integration/download/726-shared-status-deleted-own.test.js tests/integration/download/726-shared-owned-unowned.test.js tests/integration/download/726-keyless-share-status.test.js tests/integration/download/736-versioned-current-file.test.js tests/integration/download/736-keyless-version-current-file.test.js tests/integration/download/710-local-complete-library-scan.test.js tests/unit/download/721-latest-vs-attribution.test.js` → exit=0，`# tests 16 # pass 16 # fail 0 # skipped 0`，`ok - 726 P 版本行无内容键：本卡字节摘要与他站等键文件全等即共享已下载状态` |
| 727 / GM-235 | 已实现。已实现成立。单图无忽略操作，下载筛选及 DPY 保持。 | `src/server/download/routes.js:5 return [`；`src/server/library/download-state.js:3 export function downloadStateOf(file) {`；`src/server/waterfall/filter.js:21 export function excludeDownloaded(card) {` | `tests/unit/download/727-no-single-image-ignore.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 727 无单图忽略/不感兴趣独立功能，既有下载状态与 DPY 筛选不变` |
| 728 / GM-279 | 已实现。已实现不成立。实际名义最新版 id 3，进行中 id 1/version 1，第二次 created=false、reason=task_exists、返回同 id 1（§4）。Q3-3 r9 exit 1，first=1、created=false、reason=task_exists、id=1；候选 exit 0，first=1、created=true、id=2、reason 无字段，任务/在盘各 2，字节 q3-3-p-original-v1 / q3-3-p-original-v2。 | `src/server/download/repository.js:82 findActive(unit) {`；`src/server/download/version-identity.js:12 export function sameVersion(left, right) {`；`src/server/db/migrations/023_download_task_content_key.sql:2 ALTER TABLE download_task ADD COLUMN content_key TEXT;` | `tests/unit/download/728-queue-dedupe.test.js tests/unit/download/728-content-key-algorithm.test.js tests/integration/download/728-keyless-version-queue.test.js` → exit=0，`# tests 5 # pass 5 # fail 0 # skipped 0`，`ok - 728 无内容键换版：在跑旧版 + 新版请求各得自己的任务与文件` |
| 729 / GM-280 | 已实现。已实现成立。重启保留旧成功件并重新入未完。 | `src/server/download/runner.js:67 repo.resumeUnfinished(clock(), runEpoch);`；`src/server/download/repository.js:162 &#96;UPDATE download_task SET status = 'pending', run_epoch = ?, updated_at = ?`；`src/server/download/repository.js:141 complete(id, { fileSize, now }) {` | `tests/unit/download/729-restart-keeps-success.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 729 重启保留成功文件，仅恢复未完成任务` |
| 730 / GM-281 | 已实现。已实现成立。整件重取和覆写未完成稿。 | `src/server/download/writer.js:20 fs.writeFileSync(abs, bytes);`；`src/server/download/repository.js:112 retry(id, now) {` | `tests/unit/download/730-restart-from-scratch.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 730 失败后重试从头取整份并覆盖残留，成功后不再重下` |
| 731 / GM-282 | 已实现。已实现成立。失败任务等待并恢复。 | `src/server/download/runner.js:48 schedule(() => {`；`src/server/download/runner.js:56 }, retryDelayMs);` | `tests/unit/download/731-wait-network-recovery.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 731 断网期间不空转、任务留队，恢复后自动完成` |
| 732 / GM-284 | 待依赖。待依赖成立。@B06-M2 进度 UI，后端回执返回时取件可仍在进行。 | `src/server/download/service.js:212 requestCard,`；`src/server/download/routes.js:10 const result = await service.requestCard(body ?? {});`；`src/server/download/read-model.js:8 return buildPanel({ tasks: repo.listTasks(), runEpoch });` | `tests/unit/download/732-background-progress.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 732 取件未结束时请求已返回，后台继续且可在任意时刻查进度` |
| 733 / GM-285 | 待依赖。待依赖成立。@B06-M2 运行、失败与可展开本次历史呈现。 | `src/server/download/panel.js:20 const running = tasks.filter((task) => isActiveStatus(task.status)).map(view);`；`src/server/download/panel.js:22 .filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)`；`src/server/download/repository.js:168 listHistory() {` | `tests/unit/download/733-panel-history-visible.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 733 下载与失败保持可见，成功进可展开历史且不删文件，重启只清面板历史` |
| 734 / GM-286 | 已实现。已实现成立。按 id 取等待任务，失败行按既有规则无限复试。 | `src/server/download/repository.js:69 return one("SELECT * FROM download_task WHERE status = 'pending' ORDER BY id LIMIT 1") ?? null;`；`src/server/download/runner.js:47 if (repo.recordFailure(task.id, clock())) {`；`src/server/download/runner.js:56 }, retryDelayMs);` | `tests/unit/download/734-queue-order-infinite-retry.test.js` → exit=0，`# tests 2 # pass 2 # fail 0 # skipped 0`，`ok - 734 新图排在旧队列后，前一张完成才逐张按序推进` |
| 735 / GM-287 | 已实现。已实现不成立。V 将非同图误跳过；C 覆盖旧版本。Q3-4 两侧均 versioned；r9 exit 1，local_complete，taskCount=1、onDisk.length=1；候选 exit 0，created=true、id=2、taskCount=2、onDisk.length=2。 | `src/server/download/admission.js:41 if (localComplete) return { created: false, reason: 'local_complete' };`；`src/server/download/service.js:80 const candidates = [unit.targetRelPath];` | `tests/unit/download/735-skip-without-copy.test.js tests/integration/download/710-local-complete-library-scan.test.js tests/unit/download/721-latest-vs-attribution.test.js` → exit=0，`# tests 8 # pass 8 # fail 0 # skipped 0`，`ok - 735 目标路径已有完整文件时跳过，不重下、不复制、不替换` |
| 736 / GM-299 | 已实现。已实现不成立。V 卡片未下载而本地完成回执跳过，C 物理文件仅一份而两个版本记录。Q3-5 r9: downloaded，preview 和 reveal 均为画师甲/910 p0 画师甲.jpg，实读字节均 q3-5-p-original-1800x800；候选: not_downloaded，preview=null、previewBytes=null、reveal=null、revealBytes=null。正常场景准入版本投影、writer 归属、三消费者一致；扩展反例见 §4。 | `src/server/library/download-state.js:3 export function downloadStateOf(file) {`；`src/server/waterfall/repository.js:111 downloadState: downloadStateOf(statusFile),`；`src/web/waterfall/download-badge.js:8 export function statusBadge(card) {` | `tests/integration/download/736-per-card-status.test.js tests/integration/download/736-download-state.test.js tests/integration/download/736-danbooru-prefix-match.test.js tests/integration/download/736-versioned-current-file.test.js tests/integration/download/736-current-version-preview-only.test.js tests/integration/download/736-deleted-preview-premise.test.js tests/integration/download/736-keyless-current-file.test.js tests/integration/download/736-selection-parity.test.js tests/integration/download/736-keyless-version-current-file.test.js tests/integration/download/710-local-complete-library-scan.test.js tests/integration/download/736-tagged-y-name-rescan.test.js` → exit=0，`# tests 21 # pass 21 # fail 0 # skipped 0`，`ok - 736 盘上只有旧版：卡片保留旧路径展示，预览与下载态都不认旧版` |
| 737 / GM-316 | 已实现。已实现成立。手动暂停/取消缺席，启动恢复与失败重试绿。 | `src/server/download/routes.js:5 return [`；`src/server/download/runner.js:67 repo.resumeUnfinished(clock(), runEpoch);`；`src/server/download/runner.js:47 if (repo.recordFailure(task.id, clock())) {` | `tests/unit/download/737-no-pause-resume-retry.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 737 无暂停取消入口；重启恢复未完成任务；失败自动重试；已完成不重下` |
| 738 / GM-317 | 待依赖。待依赖成立。@B06-M2 用户从卡面点击段；后端删除态与重下回执实测。 | `src/server/library/presence.js:27 repo.setFilePresent(f.id, present);`；`src/server/download/routes.js:23 handler: () => ({ items: service.history() }),`；`src/server/library/download-state.js:5 if (file.present === 0) return 'deleted';`；`src/server/download/redownload.js:6 const card = cardsOf(artistId).find((entry) => entry.relPath === relPath);` | `tests/integration/download/738-deleted-redownload.test.js tests/integration/download/588-redownload-triggers.test.js tests/integration/download/736-versioned-current-file.test.js tests/integration/download/736-keyless-current-file.test.js tests/integration/download/710-local-complete-library-scan.test.js` → exit=0，`# tests 15 # pass 15 # fail 0 # skipped 0`，`ok - 738 外部删除当前版：卡片出「已删除」，重下入口仍能定位当前版` |
| 739 / GM-318 | 待依赖。待依赖成立。@B06-M2 展开成功历史 UI；持久历史与 run_epoch 分账已测。 | `src/server/download/panel.js:22 .filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)`；`src/server/download/runner.js:67 repo.resumeUnfinished(clock(), runEpoch);`；`src/server/download/repository.js:168 listHistory() {` | `tests/unit/download/739-session-history.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 739 面板历史仅本次运行；重启恢复任务成功后计入本次历史，持久记录与文件不动` |
| 1030 / G02 | 已实现。已实现不成立。三站普通命名、旧 Y 名及来源标签基例成立。Y 正式标签在生成→解析→改名失真。CSV 首锚 naming.js:15 只是导入，另见 download/naming.js:18–26。 | `src/server/download/naming.js:15 import { isActiveStatus } from './task-status.js';`；`src/server/library/naming.js:31 export function buildYandereFileName({ work, tags = [], ext }) {`；`src/server/library/naming.js:139 export function dedupeName(name, taken) {` | `tests/unit/download/1030-site-naming.test.js tests/unit/download/1030-yandere-tags-naming.test.js tests/integration/download/1030-tags-chain-e2e.test.js tests/unit/download/708-platform-identity.test.js tests/integration/download/1030-selected-y-tags-chain.test.js` → exit=0，`# tests 16 # pass 16 # fail 0 # skipped 0`，`ok - 1030 正式 Y 名取所选站方响应标签而非卡片旧展示元数据` |
| 1031 / G03 | 已实现。已实现成立。定向场景自动无限重试、同一成功件再次请求跳过。 | `src/server/download/runner.js:47 if (repo.recordFailure(task.id, clock())) {`；`src/server/download/runner.js:56 }, retryDelayMs);`；`src/server/download/repository.js:141 complete(id, { fileSize, now }) {` | `tests/unit/download/1031-infinite-retry-no-pause.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 1031 失败无限自动重试，成功后不重下，且无暂停取消入口` |
| 1066 / DL-01 | 已实现。已实现不成立。DL-01 替代版证伪后进入流式原件回落，旧名 .PNG 被实盘覆盖（C）；源响应与版本在 V 亦失配。 | `src/server/download/source-selection.js:35 export function selectDownloadVersion({ candidates = [], url, ext = null, originalSize = null } = {}) {`；`src/server/download/source-selection.js:63 originalSize: originalBytes,`；`src/server/download/transfer.js:21 if (task.stream) {`；`src/server/download/writer.js:29 export function createOriginalSink({ root, relPath }) {`；`src/server/download/size-admission.js:32 export async function assertOriginalAdmission(bytes, expected = null) {`；`src/server/download/repository.js:117 if (current?.status !== 'failed' &#124;&#124; current.lossy !== 1 &#124;&#124; current.original_url == null &#124;&#124; current.url === current.original_url) {`；`src/server/db/migrations/026_download_task_expected_size.sql:3 ALTER TABLE download_task ADD COLUMN expected_width INTEGER;` | `tests/unit/download/1066-static-version-selection.test.js tests/unit/download/1066-unknown-version-size.test.js tests/unit/download/1066-streaming-transfer.test.js tests/integration/download/1066-pixiv-unknown-size.test.js tests/integration/download/1066-alternate-size-binding.test.js tests/integration/download/1066-fallback-path-collision.test.js tests/integration/download/1066-fallback-occupied-library.test.js` → exit=0，`# tests 19 # pass 19 # fail 0 # skipped 0`，`ok - 1066 替代小版实得尺寸与承诺不符：不完成、不登记本地文件` |
| 1070 / RUN-04 | 已实现。已实现成立。底层域只暴露 start/wake，启动恢复和自动重试通过。 | `src/server/download/runner.js:67 repo.resumeUnfinished(clock(), runEpoch);`；`src/server/download/runner.js:47 if (repo.recordFailure(task.id, clock())) {`；`src/server/download/repository.js:162 &#96;UPDATE download_task SET status = 'pending', run_epoch = ?, updated_at = ?` | `tests/unit/download/1070-unfinished-resume.test.js` → exit=0，`# tests 1 # pass 1 # fail 0 # skipped 0`，`ok - 1070 未完成与失败任务重启后恢复，已完成不重下，且无暂停取消入口` |

## 3 R14-2 申报对账与 R14-3 历史阻断复现

**R14-2 PASS。** `python -B D:/tmp/b06-m1/second-r16/i1.py` 独立扫描候选集合，对 r9 manifest 逐件重算 SHA-256，并在哈希相符的基线副本上用 `git -c core.autocrlf=false diff --no-index --no-ext-diff --no-color -U0` 逐段核覆盖。实得 `MANIFEST 847 cffeb5b8e58036fe46710d1275358c693f470ce4decbc3ea652eaea55edb17c3; ACTUAL 118 DECLARED 118 HUNKS 320; UNDECLARED [] EXTRA []; HUNK_FIELD_ERRORS []; added=25 modified=93 deleted=0`。r9 没有两个账本的可用明文，按基线清单哈希及字节确认两件均改动，T12 分别申报 L1–L293、L1–L38，覆盖当前账本全件。逐路径记录 `change-list.tsv`。

**R14-3 PASS。** 在当前根执行 `node D:/tmp/b06-m1/evidence-r28/i2-run.cjs`，其子命令为按分组明确列文件的 `node --test --test-reporter=tap …`。本席实际输出如下（括号内 pass/fail，各组 exit 0），无全量测试。

| 历史组 | 本席结果 |
|---|---|
| A1–A5 | A1(2/0) A2(5/0) A3(9/0) A4(5/0) A5(2/0) |
| R4 | R4-1(1/0)，R4-2/K2(15/0)。R4-3 执行 `rg -n 'WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)' src tests`，12 个命中都在 ui-pref-catalog.js 的声明、聚合、读取处；四个私有常量不各自导出。 |
| N1–N3 | N1(6/0) N2(3/0) N3(3/0) |
| K1–K5 | K1(4/0) K2 当前形态(1/0)，K3(5/0) K4(8/0) K5(3/0)。K2 `node --test --test-reporter=tap D:/tmp/b06-m1/evidence-r28/k2-current-shape.test.mjs` → `displaySource:Y,displayRowIndex:1,serverPid:222,frontPid:222,frontLabel:"Y 222"`。旧探针在同树 0/1，其输入停在旧 displaySource 字段，保留该红态及当前等价形态的实际输出。 |
| r8 · 696 定位 | `node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs`，以 `B06_PROBE_ROOT` 切换。r8 基线 0/1：预览 `X/910 X-1.png`，定位 `X/910 X.png`，exists=false。当前 1/0：预览、定位和卡片路径一致为 `X/910 X-1.png`，exists=true，explorer 选中实际文件。 |
| r8 · 仓储共灭 | `node D:/tmp/b06-m1/evidence-r28/boundaries-current.mjs D:/tmp/b06-m1/second-r16/boundaries-tree`，将 r8 原脚本写死的根改为授权中的候选副本，保留同样四处变异。分别见下。 |

```text
select identity EXIT=1 # tests 6 # pass 1 # fail 5
select recovery EXIT=1 # tests 3 # pass 2 # fail 1
select candidate EXIT=0 # tests 5 # pass 5 # fail 0
recovery identity EXIT=0 # tests 6 # pass 6 # fail 0
recovery recovery EXIT=1 # tests 3 # pass 0 # fail 3
angle angle EXIT=1 # tests 2 # pass 0 # fail 2
angle navigation EXIT=0 # tests 6 # pass 6 # fail 0
navigation angle EXIT=0 # tests 2 # pass 2 # fail 0
navigation navigation EXIT=1 # tests 6 # pass 5 # fail 1
```

四处均输出 `RESTORED=true`。命令与实际输出见 `history-groups.txt`、`r4-3.txt`、`k2*.tap`、`r8-*.tap`。选档变异转红的 recovery 套件用例亦读 cardsOf，原回补纯模块边界断言在选档失效时保持通过。

## 4 R14-4 消费方与 R14-5 跨层联动

### V · P 响应与版本归属

`$env:B06_PROBE_ROOT=(Get-Location).Path; node --test --test-reporter=tap D:/tmp/b06-m1/second-r16/source-response-variants.test.mjs` → exit 1，`# pass 1 / # fail 2`。探针走真实作品准入、发布卡、真实库和生产 `createDownloadDomain.requestCard`。旧字节经下载写入夹具完成，平台响应来自注入适配器，未使用外部账号或网络。

| 交错 | 版本事实／实际回执 |
|---|---|
| r15 对照，新尺寸已有登记 | 1＝1800×800，2＝2000×900。响应 `…/new/910_p0.jpg`、2000×900，`created:true,version:2`，队列保留两版。 |
| 已知旧版在盘，新尺寸响应先于准入 | 版本库只有 id 1、1800×800，响应同一个新 URL、2000×900。两次均 `created:false,reason:"local_complete"`，队列只剩 v1 完成行。 |
| 正式准入 1800×800 → 2000×900 → 1800×800 | 三次正式准入得到 id 1/2/3，第三次回执 `versioned`。新 URL 响应 1800×800。两次下载请求均 `local_complete`，队列只存 id 1 的旧 URL 和旧字节；卡片回 `not_downloaded`、预览为空。 |

`versions.js:87–99` 用升序 `find` 将第三版的尺寸归给第一版，未匹配的明确新尺寸返回空。 `card-resolver.js:93–122` 对空结果退回请求前版本，`service.js:115–120,151–153,200–205` 还能从快照或最新查询回填，然后以归属判定在盘完成。`waterfall/repository.js:52–80,103–115,134–156` 读每来源页最新版本，尺寸往返组因此出现卡片未下载、正式请求却跳过的矛盾。原始输出 `source-response-variants.tap`。

### Y · Y 标签名与图库解析、改名

`node --test --test-reporter=tap D:/tmp/b06-m1/second-r16/y-rename.test.mjs`（同一候选根）→ exit 1，`# pass 1 / # fail 1`。探针经正式命名与占用判定、图库扫描、真实文件改名和重扫。同一输入形态只替换末位标签。普通末标签 `Old` 的原名和冲突名均被解析为 `["scene","Old"]`，改名重扫更新 2 条且两份字节都保留。末标签 `Old--dup-1` 时，正常下载文件名 `yande.re 911 scene Old--dup-1.png` 被解析为 `["scene","Old"]`，与普通 `Old` 的去重文件名逐字相同。同一组的重复文件解析为 `["scene","Old--dup-1"]`。改名报告 `ok:true`，重扫 2 件，输出分别 `yande.re 911 scene New.png`（second）和 `yande.re 911 scene Old--dup-1.png`（first）。`platform/adapters/yandere.js:65` 按空白接收平台标签，`download/card-resolver.js:61–76` 无该词尾保留约束。`library/naming.js:31–33,94–98,137–143,159–169` 生成与解析共享相同字符串却给出不同标签身份，`library/renamer.js:45–58` 实际消费这项误判。 `library/naming.js:162` 还将锚到字符串末端的标记正则应用于带扩展名的全名，两份普通标签的改名前置目标均成 `…New.png`，后续由实际目录去重重编号。原始输出 `y-rename.tap`。

### C · Windows 名字等价性与实际写盘

`node --test --test-reporter=tap D:/tmp/b06-m1/second-r16/case-occupancy.test.mjs`（同一候选根）→ exit 1，`# pass 1 / # fail 1`。真实 Windows 临时目录与隔离 SQLite，在盘 v1 归属已登记，正式准入得 v2，再经请求、任务仓储、执行循环与实际 writer 完成。小写对照取得两个名字 `910 p0 Probe.jpg` 和 `910 p0 Probe-1.jpg`，分别保留 `v1-old-bytes` 和 `v2-new-bytes`。旧名扩展仅变为 `.JPG` 时，写前用小写路径查询得到 `alias:true`，准入仍选 `Probe/910 p0 Probe.jpg`，写后实际目录只有 `910 p0 Probe.JPG`，字节已变成 `v2-new-bytes`。图库同时登记 `.JPG` → v1 旧摘要、`.jpg` → v2 新摘要，两条记录指向同一物理文件。`download/naming.js:41–44,50–76` 的精确字符串占用、`library/naming.js:139–150` 的精确 `Set.has` 与 `download/writer.js:20–26,59–65` 的 Windows 写盘存在事实冲突。受影响 721、726 后段、735、736 及 1030；替代版回落同样调用该占用权威（1066 联动）。原始输出 `case-occupancy.tap`。

`node --test --test-reporter=tap D:/tmp/b06-m1/second-r16/active-version-cycle.test.mjs` 将 v1 留在实际任务仓储的 running，v2/v3 经真实准入，再走生产请求。exit 1，`first:{id:1,version:1},latest:3,after:{created:false,reason:"task_exists",id:1,version:1},queue:[[1,1,"running"]]`，直证 728 的独立新增义务未成立。唯一输入变化是 P 新原图 URL 和已经准入的版本事实，旧任务保持进行中。

`node --test --test-reporter=tap D:/tmp/b06-m1/second-r16/fallback-case-occupancy.test.mjs D:/tmp/b06-m1/second-r16/crawl-caller.test.mjs` → exit 1，`# pass 2 / # fail 1`。DL-01 的 32 MiB 小版尺寸证伪后真实进入流回落。小写旧 `.png` 组为 `completedTarget:"Audit/yande.re 910--dup-1.png",attempts:1,stream:1,oldPreserved:true`，留 2 件。旧名 `.PNG` 组为 `completedTarget:"Audit/yande.re 910.png",attempts:1,stream:1,oldPreserved:false`，只留 1 件。回落经 `worker.js:9–18` 同样取精确字符串占用，并经 `writer.js:60` 实际覆盖。原始结果见 `fallback-and-crawl.tap`。

### 直接调用边与其余联动

- `python -B D:/tmp/b06-m1/second-r16/consumers.py` 独立反解 118 件实际改动的相对 import，实得 `direct_edges 254, src_edges 149, prod_callers 42`。以图和导出面为索引回读 §5 的生产消费方。142 件定向 unit/integration 分 15 组运行，`SUMMARY 15 378 0`（15 次 exit 0，378 pass，0 fail）。逐边调用者、行号、对应断言入口见 `consumer-map.json`，精确命令见 `consumer-runs.json`，原始输出见 `consumer-*.tap`。
- 直接调用边的补证：上述 `crawl-caller.test.mjs` 走生产 `wiring/crawl-engine.js`，回 `p0/1800x800,p1/2000x900,status:done`；`node --test --test-reporter=tap tests/integration/crawl/ui-prefs-restart.test.js tests/integration/server/drive-single-holder.test.js` 在独立临时库和本地端口启动候选，3 pass/0 fail，含真实主进程启动、瀑布流读取、关轮退出。三个 E2E 夹具直边仅核接口行，按派单边界用同型 unit/integration 装配取证。数据库迁移定向命令 `node --test --test-reporter=tap D:/tmp/b06-m1/evidence-r28/migrations.test.mjs` → 1/0，读到 `download_task:[version_id,expected_width,expected_height,original_url]`。
- 正向对账：同内容键的跨站共享与档案链接由 Q3-2 前段和 r8 696 顶回；K2 旧失效行与同站可用行实测下标、平台 id、前端标签一致。定向 seq 736 与 738 读面输出、预览/定位、图库重下入口均通过原定场景。当前型 V/C 反证把版本归属及实际字节的差异带到这些读面；Y 反证让正式命名的标签到改名消费时丢失。
- **R14-4 FAIL，R14-5 FAIL。** 现有消费测试通过，生产入口的 V、Y、C 反例分别使请求与队列、解析与改名、两种写盘路径上的断言失败。

## 5 R14-6 模块化与 R14-8 权威实现

**R14-6 FAIL，R14-8 FAIL。** 逐模块核读导出与直接接收方。表中依赖由真实 import/组合面取证，闭包状态跟着各实例；全表的逐边位置和调用用例索引在 §4。SQL 三件由 `db.js` 迁移入口读出，生产消费方另列。

| 模块 | 接口与生产消费方 | 移走该问题时的出料 |
|---|---|---|
| db/migrations/025 | 迁移入口 → 下载仓储、图库仓储 | 版本归属列同时从任务和图库台账消失。 |
| db/migrations/026 | 迁移入口 → 下载仓储／验图链 | 替代尺寸约束的宽和高一起失去持久性。 |
| db/migrations/027 | 迁移入口 → 下载仓储／回落 | 回落 URL、扩展名、路径及体积持久事实共同失效。 |
| download/admission | admitDownload → service | 移走正式下载准入决定，拒绝与允许的两种出料共同失效。 |
| download/card-resolver | createCardResolver → domain | 移走卡片解析，正式源 URL、站点标签和候选一起失效。V 暴露其版号输入语义不一致。 |
| download/domain | createDownloadDomain → wiring/download-domain，之后 main/路由/图库 | 移走生产装配，面板、请求、历史、启动、移除和重下的绑定同时失去。局部死写见下。 |
| download/naming | downloadFileName/withExtension/withFreeName/freeNameOf/extensionOfUrl → admission、runner、service、source-selection、worker | **共灭不成立。** 移走动态路径占用，命名和候选 URL 扩展名仍工作；移走站点文件名格式，`freeNameOf` 接收任意已构造路径仍能独立查盘、任务和库台账并判断占用。T12 将独立 I/O 采集并入原命名模块。 |
| download/panel | buildPanel → read-model | 移走本次会话面板投影，队列/角标/本次历史共同失效。 |
| download/repository | createDownloadRepository → domain | 移走任务持久化，任务落库、恢复、进度、状态迁移及历史同时失去。 |
| download/runner | createRunner → worker | 移走执行循环，start/wake 共同失去。可由测试单独激活的分支见下。 |
| download/service | createDownloadUnitService → domain | 移走请求准入，卡片建任务、同次任务回执、该域终止入口一起失去；执行器可以独立恢复，现由 worker 承担。保留的 TEST_ONLY 返回键见下。 |
| download/size-admission | assertOriginalAdmission / assertOriginalFileAdmission → domain | 移走实得图片校验，两种字节载体的验图入口一起失去。 |
| download/source-selection | selectDownloadVersion → service | 移走正式件的阈值与候选选择，原件/替代件选择及相关尺寸/体积出料共同失效。 |
| download/version-identity | sameContent/sameVersion → repository/service | 移走版本同一性，键比对与无键任务身份共同失效。V 的跨层版号上游语义仍分叉。 |
| download/worker | createDownloadWorker → domain | 移走下载执行器装配，验证、写盘、登记与执行循环的组合一起失效。 |
| library/directory | listSubdirs → renamer/scanner | 移走子目录枚举，二者要遍历的子目录出料一起消失。 |
| library/naming | 导出 12 件，调用方 ownership、download naming/service、renamer、scanner、waterfall repository | 移走图库文件/目录命名文法，解析和身份、改名、去重、边车、路径拼接共同失效。Y 和 C 是文法的双向语义缺陷。 |
| library/renamer | createRenamer → library/routes | 移走改名事务，计划、执行、失败恢复和该事务输出共同失效。 |
| library/repository | createLibraryRepository → library/routes | 移走图库台账，文件/路径/归属读写和事务操作共同失效。 |
| library/routes | createLibraryServices → main，createLibraryRoutes → http/routes | 当前文件存在既有的两项存亡边界。实例装配可脱离 HTTP 测试，路由亦可接受独立注入实例。本轮改动集中在既有装配入口的扫描注入。 |
| library/scanner | createScanner → library/routes | 移走扫描归属，目录发现、文件入账、发现与归属报告共同失效。 |
| main | 进程入口 | 移走进程装配，服务启动及所有绑定出口共同失效，各领域工厂仍可单测。 |
| platform/works/admission | createAdmission → backfill、wiring/crawl-engine | 移走作品准入，各作品归并、来源/版本增建与复访决定共同失去。 |
| platform/works/versions | createVersions/versionFacts/latestVersionRows → download domain、library routes、main、admission、page-identity、waterfall repository | 移走版本行事实，版本落库与归属投影共同失效。V 中按尺寸选旧行和按页选最新是同一个业务事实的不同判定。 |
| waterfall/domain | createWaterfallDomain → main | 移走瀑布域装配，日期、状态、准入页、视图和顺序的组合对外面共同失去。 |
| waterfall/page-dates | createPageDates → domain，main 注给 DPY | 移走已发布页的来源日期，DPY 页日期投影失效；卡片本地字节入口不读它。 |
| waterfall/page-identity | createPageIdentity → domain，卡片/准入页/页日期经接口消费 | 移走发布页身份，版本页事实和页键出口共同失效。 |
| waterfall/repository | createWaterfallRepository → domain | 移走卡片的当前选档，已下载态、预览本地字节及资源管理器定位同时失效。删置测试见 §3。 |

- **接口依赖。** 各生产调用边按导出函数或服务成员接线。真实 `download/service`→仓储，`worker`→runner/writer，`library/routes`→versions，`waterfall/domain`→页日期及页身份；无新增反向调用。在导出面上核了闭包和外部运行时注入。
- **组合与状态。** r9 对当前生产改动片段无新增 `extends`。运行 `node tools/export-contract.mjs --out D:/tmp/b06-m1/second-r16/contract.json --seqs 708-739,1030,1031,1066,1070` 实得 `SNAPSHOT modules=305 seq=74/36 missing=0 state=4`。登记项是 `main.js:52` 的组合根槽（顶层赋值和 platform client Map 读写在组合处）、`artist-focus.js:4`（面板注册/注销、请求读取）、`rotation-model.js:15`（旋转和重置写，旋转投影读）、`tag-cn.js:8`（ensureTags 写，translate 读）。下载 running/重试控制均为实例闭包。体积扫描 `OVERSIZE []`。
- **S · 生产工厂的可排除输出和控制。** `rg -n 'createDownloadRunner\|createDownloadService\|latestForPage\|onStop' src tests/unit/download tests/integration/download` 无命中，原别名及旧底层返回 stop 已回收。剩余 `download/service.js:211` 返回的 `request` 仅 `tests/unit/download/_fixture.js:97–98` 和 `tests/integration/download/_fixture.js:108` 读。`domain.js:44,86–98` 只用 requestCard 与 abortForArtist，准入内部调用局部函数不消费返回键。T12 仍使该键出现在传给生产组合的工厂对象上。`domain.js:43,85,88` 的局部 `start` 留声明与赋值，无读取（正式返回直接取 runner.start）。`worker.js:8,42` 和 `runner.js:15,21` 的 `isStopped` 仅两个下载夹具供非恒假值。§6 的删除控制使该测试消费单独转红。
- **变更层与唯一权威。** `node tools/verify-readers.mjs` exit 0，末行 `PASS ZERO-READER keys=1367`。该工具按同名全局聚合，不能为 `service.request` 提供对象级反证。另有基线公开 `withFreeName` 和 `ILLEGAL_CHAR_MAP` 的测试专用外部 import，保留存量观察。F3 的占用函数单入口已核（准入和回落都走 `freeNameOf`）。同一物理路径仍有精确字符串和实际系统两种判定（C），Y 标签与去重标记仍可映射为同一字符串（Y），选源响应的已知身份和写入/读面使用的版本仍可分叉（V）。

## 6 R14-7 根因归并与一二审对照

**R14-7 PASS。** 下列按失去的业务事实或职责归并。所有删除控制仅在授权的候选副本执行。命令 `python -B D:/tmp/b06-m1/second-r16/controls.py` 与 `python -B D:/tmp/b06-m1/second-r16/co-death-control.py` 的记录均为 `RESTORED True`。当前普通用例另跑 `node --test --test-reporter=tap tests/unit/download/726-occupancy-single-authority.test.mjs tests/integration/library/1030-y-rename-roundtrip.test.js tests/unit/library/1030-y-dedupe-lexical.test.js tests/integration/download/1066-response-bound-version-race.test.js` → 6 pass、0 fail，见 `r15-closure-regular.tap`。

| 根因 | 直接受影响 seq 与位置 | 步进反证及最近整改作用 |
|---|---|---|
| **V · 响应的版本身份缺统一依据** | 710、721、726 后段、728、735、736。1066 的正式取件也接此身份链。 `platform/works/versions.js:86–99`、`download/card-resolver.js:93–122`、`download/service.js:77–98,115–121,172–175,198–207`、`download/repository.js:82–96`、`waterfall/repository.js:47–80`。 | 普通已准入的新尺寸竞态已从 r15 红变绿。去掉响应匹配导线，正向基例变回 `local_complete`（1/2 → 0/3）；新尺寸未登记与同尺寸三版反例依然红。同尺寸已准入但旧任务在办时真实返回旧任务 id。新增机制覆盖了部分有唯一尺寸命中的例子，根因依然存在。 |
| **Y · 文件名无法无歧义表达标签与去重标记** | 1030，跨批既有改名消费 566/GM-007。 `library/naming.js:21–33,94–98,139–150,156–177`、`library/renamer.js:45–58`。 | 普通末标签的实际改名已通过。临时恢复数字后缀词法，普通碰撞也失败（1/1 → 0/2）；新同形标签 `Old--dup-1` 保留旧档失败。整改解决了较短的 `-N` 冲突，将同形碰撞移至新标记。 |
| **C · 库路径字符串与 Windows 物理文件身份分叉** | 721、726 后段、735、736、1030、1066。 `download/naming.js:41–76`、`library/naming.js:139–150`、`download/service.js:103–110,178`、`download/worker.js:9–18`、`download/writer.js:20–26,59–65`。 | 不走准入占用时，小写对照也从两份文件变成一份（1/1 → 0/2），证明共享入口处理了精确同名。真实单文件覆盖和独立的流式回落两条路径均复现大小写别名破坏，集中计算尚未闭合物理名字等价事实。 |
| **M · 两个独立问题的出料进入同一模块** | 1030 的纯格式，726/1066 的目录、在办任务、图库占用。 `download/naming.js:18–37,50–88`、`download/source-selection.js:4,58–64`、`download/worker.js:6–18`。 | `naming-co-death.test.mjs` 当前 2/0。仅打断占用输出时，格式和 URL 扩展名仍回 `named:"910 p0 Probe.png",extension:"jpg",selected:"jpg"`；仅打断站点名构造时，仍取 `Probe/arbitrary-1.jpg`。两次各 1/1。T12 消除重复实现，动态取事实与纯命名仍各自存亡。 |
| **S · 生产装配面仍含测试专用接口** | 下载端组合与运行 708—739、1066、1070。 `download/service.js:198–215`、`download/domain.js:43–45,85–98`、`download/worker.js:8,42`、`download/runner.js:15,21`。 | 一审 F2 的两条旧名别名确实消失，执行器和准入工厂已拆开。临时移除公开 request 成员后，真实生产 `requestCard` 两个竞态用例仍绿，唯一红态为定向 708 的直接夹具调用 `service.request is not a function`（2/1）。生产对象只给测试用的剩余键仍存在。 |

与一审 r28 对照：同一 T12 改动集、36 行定向 ev、原 Q3 六项、已列历史阻断以及占用计算改为一个调用入口的事实一致。一审 r28 §3、§5—§7 对根因判零，本席独立取证确认 V、Y、C、M、S 五项。对于 r27 的 F1，100 条 loc 全部回读，1030 首锚只到 import，其他锚和直接实跑足以复核功能。F2 旧别名清除已证。F3 双定义清除已证，物理路径等价和职责边界仍阻断。

## 7 最终判定

| 共用判据 | 判定 | 证据 |
|---|---|---|
| Q3-1 | PASS | 721 固定双无键版本基例，1→2 个任务、两盘文件，读出 v2 字节。 |
| Q3-2 | PASS | 726 等键共享及旧档不供当前版各有独立断言。 |
| Q3-3 | PASS | 728 固定在办基例 id 分离，落盘 v1 和 v2 字节各一份。 |
| Q3-4 | PASS | 735 固定准入基例，新版入队且任务/文件计数各 2。 |
| Q3-5 | PASS | 736 固定当前未下载三面一致，排除旧版字节。 |
| Q3-6 | PASS | 指定两个返回键均缺席。 |
| R14-1 | FAIL | 36 行定向 ev 通过，但 V、Y、C 的生产反例否定已实现状态，见逐行判断与 §4。 |
| R14-2 | PASS | 118 件申报路径和字节差异吻合，320 个可复核代码段均覆盖，两份账本申报全件。 |
| R14-3 | PASS | A1–A5、R4-1/2/3、N1/2/3、K1–K5、r8 696 与仓储边界复跑。 |
| R14-4 | FAIL | 行为反证穿过请求、任务、文件系统、改名与读面，见 §4。 |
| R14-5 | FAIL | 正式请求与卡片版号、标签写后读取、路径占用与实际写盘发生分叉。 |
| R14-6 | FAIL | T12 后纯命名与占用采集共灭不成立，S 保留生产工厂的测试专用表面。 |
| R14-7 | PASS | 5 项根因各有实际观测及删除控制，已与一审对照。 |
| R14-8 | FAIL | V/Y/C 存在业务事实的多个判定，S 仍有生产无读的返回成员及局部死写。 |

最高五项逐条判定。① 功能完整 FAIL，真实用户动作可跳过新版、改名漏改和覆盖旧文件。② 模块化 FAIL，格式与动态占用各自存亡，依赖方向、组合、状态登记及体积另已实核。③ 禁止补丁套补丁 FAIL，V/Y/C 仍以并行语义判同一业务事实。④ 禁止给不存在的东西加判定 FAIL，S 的工厂返回键只由测试夹具外部读取，正式域装配还留局部死写。⑤ 良好修改空间 FAIL，版号与命名语义需同步请求、归属选择、写盘与改名各自的判断，已实测其中任一路径可单独错。

`python -B D:/tmp/b06-m1/second-r16/recheck.py` 实得 `SAME_MANIFEST True FILES 847 SHA256 cffeb5b8e58036fe46710d1275358c693f470ce4decbc3ea652eaea55edb17c3`、`NEW_EXTENDS []`。共用清单当前 SHA-256 `897c3d54d0a759680aa1e47773bdf01cca41c006f751c8f0166ee75e9c5f02fb`。受审候选无字节漂移。此报告的判定为 M1 审核，终局 G 行状态留待项目收口第二段。

ROOTCAUSE_ALIGN: 分歧 5

B06_M1_BUILD_REVIEW_SECOND_R16: PASS 9 / FAIL 5
