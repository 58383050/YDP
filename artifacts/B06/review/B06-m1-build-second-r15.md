SECOND_REVIEW_FULL: FAIL/5

## 0 派单边界与候选

派单越界检查：无

① 未给出施工步骤。② 未预下合规结论，文件名格式是 seq 1030 的用户裁决。③ 共用清单作为明示判据，r14 仅作为历史问题入口。④ B06 与 36 个 seq 对应候选账；范围块的 review 路径归属 B06，实际写入由席位表进一步限定为本报告，另有 §3 的临时证据授权。当前轮审计范围为 src、tests 和两份账。历史差异基线取指定 r9 快照。

## 1 Q3 六项独立取证

本席逐条执行 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/<文件>`。红侧不设 `B06_PROBE_ROOT`（默认 r9 isolated），绿侧设置为 `D:/program files/tools/codeg-YDP`。原始 TAP 在 `D:/tmp/b06-m1/second-r15/*-red.tap` 与 `*-green.tap`。下表是对应反例的判定，覆盖范围以场景列为准。

| 格 | 判什么／反例怎么造 | 红侧实际输出（exit 1） | 候选实际输出（exit 0） | 探针文件／判 |
|---|---|---|---|---|
| Q3-1／721 | 双无键 P，v1 已下载后准入 v2，旧路径内容不能令新版本跳过。 | `Q3_1`：版本 1/2 均无键，`second.created=false,reason=local_complete,taskCount=1,onDisk.length=1,secondBytes=null`，0/1。 | `Q3_1`：`first=1,second={created:true,id:2},taskCount=2,onDisk.length=2,secondBytes=q3-1-p-original-v2`，1/0。 | `q3-1-721-same-path-keyless.test.mjs`／PASS |
| Q3-2／726 后段分别管理 | P 双无键在库，只有旧版在盘。 | `Q3_2A`：`downloaded,present=1`，preview/reveal 同指旧档，旧字节 `q3-2-old-original`。 | `Q3_2A`：`not_downloaded,present=null,preview=null,reveal=null`。 | `q3-2-726-gm207-version-obligations.test.mjs`／PASS |
| Q3-2／726 前段共享 | Y 与 P 等键，只登记 Y 文件。 | `Q3_2B`：`downloaded,present=1,relPath=null`，preview/reveal 均 `画师甲/302 画师甲.jpg`，字节 `q3-2-shared`。同文件总计 1/1，红在后段。 | `Q3_2B` 同值，文件总计 2/0。 | 同上／PASS |
| Q3-3／728 | 卡住 v1 transfer 后准入 v2，再请求并放行。 | `Q3_3`：`first=1,second={created:false,reason:task_exists,id:1}`，0/1。 | `first=1,second={created:true,id:2}`（无 reason）；`Q3_3_AFTER taskCount=2,onDisk.length=2`，原名是 `q3-3-p-original-v1`，独立路径是 `q3-3-p-original-v2`，1/0。 | `q3-3-728-inflight-keyless.test.mjs`／PASS |
| Q3-4／735 | 围绕正式准入接口，对新版下单计任务和盘上文件。 | `Q3_4_ADMIT result=versioned`；`Q3_4 second.created=false,reason=local_complete,taskCount=1,onDisk.length=1`，0/1。 | `versioned`；`second={created:true,id:2},taskCount=2,onDisk.length=2`，1/0。 | `q3-4-735-local-complete-counts.test.mjs`／PASS |
| Q3-5／736 | 只下载 v1，准入 v2 后对账卡片、预览、定位至实际字节。 | `Q3_5 card.downloadState=downloaded`，预览、定位均 `画师甲/910 p0 画师甲.jpg`，两者字节均 `q3-5-p-original-1800x800`，0/1。 | `card.downloadState=not_downloaded,present=null,preview=null,previewBytes=null,reveal=null,revealBytes=null`，1/0。 | `q3-5-736-read-end-bytes.test.mjs`／PASS |
| Q3-6／公开面 | 装配实际域，分别按对象读者计数。 | `Q3_6`：waterfallDomain.recovery `present=true,prodReaders=0,testReaders=2,TEST_ONLY/ZERO_READER`；downloadDomain.stop `true,0,1,TEST_ONLY/ZERO_READER`，0/1。 | waterfallDomain.recovery `false,0,1,ABSENT`；downloadDomain.stop `false,0,0,ABSENT`，1/0。 | `q3-6-public-surface-recovery-stop.test.mjs`／PASS |

## 2 R14-1 功能完整与逐 seq 对照

逐项从需求原件核对，seq 708—739 对应 `GM_F08.json` #1—32（按 GM 编号匹配），1030/1031 为 `GENERAL_LOCKED.json` 的 G02/G03，1066/1070 为 `DOMAIN_LOCKED.json` 的 DL-01/RUN-04。1030 同时按 2026-11-25 文件名裁决判。两账 36 行五字段差异 0，逐行命令 exit 0；另有 §4 的生产入口反证与 §5 的结构阻断。下表 loc 省去 `src/server/`，原始完整摘录及命令输出见 `ledger.json`、`seq-<seq>.tap`。部分现有锚点只命中旁行，保留实际读值并附可查落点。

| seq／规则 | 账目状态和本席判定 | CSV loc 实际片段 | ev 命令与独立 TAP 摘录（通过／失败） |
|---|---|---|---|
| 708 GM-022 | 待依赖，M1 已验证／@B06-M2 卡片交互（下载 API／WaterfallPage 入口）归 M2 | `download/admission.js:19 if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };`; `download/service.js:191 const unit = validate(input);`; `download/routes.js:10 const result = await service.requestCard(body ?? {});` | `node --test --test-reporter=tap tests/unit/download/708-explicit-click-only.test.js tests/integration/download/708-card-payload.test.js` → exit 0，5/0，`708 卡片载荷直建任务，Y 站命名取 sourcePid 而非内部 workId`。 |
| 709 GM-023 | 已实现，基例与代码 PASS | `download/admission.js:19 if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };`; `download/service.js:248 abortForArtist(artistId) {` | `node --test --test-reporter=tap tests/unit/download/709-cluster-single-member.test.js` → exit 0，1/0，`709 相似簇请求只落选中成员，其余簇成员不建立任务`。 |
| 710 GM-024 | 已实现，FAIL，§4 新版响应误以旧版在盘为完成 | `download/service.js:87 } catch (err) {`; `download/admission.js:41 if (localComplete) return { created: false, reason: 'local_complete' };` | `node --test --test-reporter=tap tests/unit/download/710-local-complete-skip.test.js tests/integration/download/710-local-complete-library-scan.test.js` → exit 0，6/0，`710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留`。 |
| 711 GM-028 | 已实现，基例与代码 PASS | `download/service.js:191 const unit = validate(input);`; `download/repository.js:71 ensurePath(id, relPath, now) {`（实际落页 :35–47 的 page_key/page_index，:71 是 ensurePath） | `node --test --test-reporter=tap tests/unit/download/711-pixiv-page-unit.test.js` → exit 0，1/0，`711 多页作品只落被点页，其他页不建任务`。 |
| 712 GM-054 | 已实现，基例与代码 PASS | `download/service.js:274 repo,`; `download/routes.js:10 const result = await service.requestCard(body ?? {});` | `node --test --test-reporter=tap tests/unit/download/712-no-batch-download.test.js tests/integration/download/712-batch-route.test.js` → exit 0，2/0，`712 POST 批量请求返回 400 且不落任务，单张点击建立任务`。 |
| 713 GM-055 | 已实现，基例与代码 PASS | `download/runner.js:22 if (!started \|\| isStopped()) return;`; `download/service.js:139 // 726/GM-207：目标路径的归属在准入后一次定下，任务行只存这一个路径，落盘方只按它写。` | `node --test --test-reporter=tap tests/unit/download/713-parallel-independent.test.js` → exit 0，1/0，`713 进行中仍可建第二个独立任务，两条同时运行`。 |
| 714 GM-056 | 已实现，基例与代码 PASS | `download/runner.js:43 onWritten?.(task, written);`; `download/repository.js:105 recordFailure(id, now) {` | `node --test --test-reporter=tap tests/unit/download/714-continuous-retry.test.js` → exit 0，1/0，`714 失败自动重试且无暂停/取消公开面`。 |
| 715 GM-057 | 已实现，基例与代码 PASS | `download/runner.js:64 （空行）`; `download/repository.js:160 resumeUnfinished(now, runEpoch) {`（runner.js:59–65：started=true → resumeUnfinished → pump） | `node --test --test-reporter=tap tests/unit/download/715-restart-resume.test.js` → exit 0，1/0，`715 重启后未完成（pending/running）任务自动恢复并完成`。 |
| 716 GM-066 | 已实现，基例与代码 PASS | `download/writer.js:17 export function writeOriginal({ root, relPath, bytes }) {`; `download/admission.js:22 return { created: false, reason: 'format_conversion_not_allowed' };` | `node --test --test-reporter=tap tests/unit/download/716-original-format.test.js tests/unit/download/728-content-key-algorithm.test.js` → exit 0，3/0，`716 落盘字节与来源一致、扩展名保持原格式，显式转换被拒`。 |
| 717 GM-077 | 待依赖，M1 已验证／@B06-M2 状态角标和可展开下载面板的 UI 归 M2 | `download/panel.js:20 const running = tasks.filter((task) => isActiveStatus(task.status)).map(view);`; `download/panel.js:29 return { expandable: true, running, history, badge };`; `download/read-model.js:5 export function createDownloadReadModel({ repo, runEpoch }) {` | `node --test --test-reporter=tap tests/unit/download/717-panel-progress.test.js` → exit 0，1/0，`717 进度面板带角标、可展开，失败任务保留并自动重试`。 |
| 718 GM-078 | 待依赖，M1 已验证／@B06-M2 本次成功历史的 UI 归 M2 | `download/panel.js:21 const history = tasks`; `download/repository.js:168 listHistory() {` | `node --test --test-reporter=tap tests/unit/download/718-completed-history.test.js` → exit 0，1/0，`718 完成后移出运行面板、本次运行历史可见，重启后面板不续列但管理历史仍在`。 |
| 719 GM-088 | 已实现，基例与代码 PASS | `library/removal.js:20 if (download) cleanups.push((artistId) => download.abortForArtist(artistId));`; `download/repository.js:157 artistId,` | `node --test --test-reporter=tap tests/unit/download/719-remove-artist-terminates.test.js tests/integration/download/719-removal-terminates.test.js tests/integration/download/719-crawl-terminates.test.js` → exit 0，4/0，`719 抓取域终止该画师未完成任务，其他画师与已完成任务不受影响`。 |
| 720 GM-089 | 已实现，基例与代码 PASS | `download/size-admission.js:32 export async function assertOriginalAdmission(bytes, expected = null) {`; `download/service.js:139 // 726/GM-207：目标路径的归属在准入后一次定下，任务行只存这一个路径，落盘方只按它写。`; `download/runner.js:43 onWritten?.(task, written);` | `node --test --test-reporter=tap tests/unit/download/720-obtained-size-admission.test.js` → exit 0，3/0，`720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成`。 |
| 721 GM-141 | 已实现，FAIL，Q3-1 基例通过，§4 选源交错反例仍误跳过 | `download/service.js:87 } catch (err) {`; `download/repository.js:82 findActive(unit) {`; `library/scanner.js:54 repo.upsertFile({`; `library/repository.js:105 listAllFiles() {` | `node --test --test-reporter=tap tests/unit/download/721-real-original-skip.test.js tests/integration/download/721-keyless-version-local-complete.test.js tests/integration/download/710-local-complete-library-scan.test.js tests/unit/download/721-latest-vs-attribution.test.js` → exit 0，9/0，`721 无内容键换版：旧版在盘不得触发 local_complete，新版本落盘归新版本行`。 Q3-1 命令为 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs`（绿侧加 §1 环境变量）。红 created=false/local_complete、1 任务/1 文件；绿 first=1/second=2、2 任务/2 文件，第二文件 q3-1-p-original-v2。 |
| 722 GM-163 | 已实现，基例与代码 PASS | `download/service.js:87 } catch (err) {`; `download/admission.js:41 if (localComplete) return { created: false, reason: 'local_complete' };` | `node --test --test-reporter=tap tests/unit/download/722-no-automatic-corruption-handling.test.js` → exit 0，2/0，`722 损坏本地原图不被自动检测/重下/修复，文件原样保留`。 |
| 723 GM-201 | 已实现，基例与代码 PASS | `download/repository.js:82 findActive(unit) {`; `download/service.js:248 abortForArtist(artistId) {` | `node --test --test-reporter=tap tests/unit/download/723-single-valid-task.test.js tests/integration/download/723-duplicate-request-route.test.js` → exit 0，3/0，`723 重复 POST 返回同一任务且只落一行，不同页各自建任务`。 |
| 724 GM-202 | 待依赖，M1 已验证／@B06-M2 既有状态与进度区域的 UI 复用归 M2 | `download/panel.js:29 return { expandable: true, running, history, badge };`; `download/read-model.js:5 export function createDownloadReadModel({ repo, runEpoch }) {`; `download/routes.js:17 path: '/api/download/panel',` | `node --test --test-reporter=tap tests/unit/download/724-single-progress-panel.test.js` → exit 0，1/0，`724 下载进度只复用既有可展开面板，不复制第二套进度控件或端点`。 |
| 725 GM-206 | 已实现，基例与代码 PASS | `download/runner.js:43 onWritten?.(task, written);`; `download/routes.js:10 const result = await service.requestCard(body ?? {});` | `node --test --test-reporter=tap tests/unit/download/725-auto-retry-only.test.js` → exit 0，1/0，`725 失败后仅由既有自动重试机制再次执行，无立即重试人工入口`。 |
| 726 GM-207 | 已实现，前段共享 PASS（Q3_2B 借 Y 字节且卡路径为空）；后段分别管理 FAIL（Q3_2A 基例绿，§4 真实新版响应仍按旧版完成） | `download/service.js:139 // 726/GM-207：目标路径的归属在准入后一次定下，任务行只存这一个路径，落盘方只按它写。`; `download/writer.js:17 export function writeOriginal({ root, relPath, bytes }) {`; `library/repository.js:70 upsertFile({ artistId, relPath, present = 1, owned = 0, contentKey = null, versionId = null }) {`; `library/scanner.js:54 repo.upsertFile({`; `db/migrations/025_version_attribution.sql:3 ALTER TABLE download_task ADD COLUMN version_id INTEGER;` | `node --test --test-reporter=tap tests/unit/download/726-shared-content-status.test.js tests/integration/download/726-shared-status-deleted-own.test.js tests/integration/download/726-shared-owned-unowned.test.js tests/integration/download/726-keyless-share-status.test.js tests/integration/download/736-versioned-current-file.test.js tests/integration/download/736-keyless-version-current-file.test.js tests/integration/download/710-local-complete-library-scan.test.js tests/unit/download/721-latest-vs-attribution.test.js` → exit 0，16/0，`726 P 版本行无内容键：本卡字节摘要与他站等键文件全等即共享已下载状态`。 |
| 727 GM-235 | 已实现，基例与代码 PASS | `download/routes.js:10 const result = await service.requestCard(body ?? {});`; `waterfall/repository.js:111 downloadState: downloadStateOf(statusFile),` | `node --test --test-reporter=tap tests/unit/download/727-no-single-image-ignore.test.js` → exit 0，1/0，`727 无单图忽略/不感兴趣独立功能，既有下载状态与 DPY 筛选不变`。 |
| 728 GM-279 | 已实现，基例与代码 PASS | `download/repository.js:82 findActive(unit) {`; `db/migrations/025_version_attribution.sql:3 ALTER TABLE download_task ADD COLUMN version_id INTEGER;`; `db/migrations/023_download_task_content_key.sql:2 ALTER TABLE download_task ADD COLUMN content_key TEXT;` | `node --test --test-reporter=tap tests/unit/download/728-queue-dedupe.test.js tests/unit/download/728-content-key-algorithm.test.js tests/integration/download/728-keyless-version-queue.test.js` → exit 0，5/0，`728 无内容键换版：在跑旧版 + 新版请求各得自己的任务与文件`。 Q3-3 红 created=false/reason=task_exists/id=1；绿 created=true/reason 缺省/id=2，旧任务 id=1，盘上 2 件，字节分别 q3-3-p-original-v1、q3-3-p-original-v2。 |
| 729 GM-280 | 已实现，基例与代码 PASS | `download/repository.js:160 resumeUnfinished(now, runEpoch) {`; `download/runner.js:64 （空行）`（runner.js:59–65 的启动路径实读） | `node --test --test-reporter=tap tests/unit/download/729-restart-keeps-success.test.js` → exit 0，1/0，`729 重启保留成功文件，仅恢复未完成任务`。 |
| 730 GM-281 | 已实现，基例与代码 PASS | `download/writer.js:17 export function writeOriginal({ root, relPath, bytes }) {`; `download/repository.js:71 ensurePath(id, relPath, now) {` | `node --test --test-reporter=tap tests/unit/download/730-restart-from-scratch.test.js` → exit 0，1/0，`730 失败后重试从头取整份并覆盖残留，成功后不再重下`。 |
| 731 GM-282 | 已实现，基例与代码 PASS | `download/repository.js:112 retry(id, now) {`; `download/runner.js:43 onWritten?.(task, written);` | `node --test --test-reporter=tap tests/unit/download/731-wait-network-recovery.test.js` → exit 0，1/0，`731 断网期间不空转、任务留队，恢复后自动完成`。 |
| 732 GM-284 | 待依赖，M1 已验证／@B06-M2 从 UI 随时查看进度归 M2 | `download/routes.js:10 const result = await service.requestCard(body ?? {});`; `download/service.js:265 export function createDownloadRunner({ repo, service, rootOf, libraryRepo, transfer, verifyOriginal, schedule, clock, runEpoch, concurrency = 4 }) {` | `node --test --test-reporter=tap tests/unit/download/732-background-progress.test.js` → exit 0，1/0，`732 取件未结束时请求已返回，后台继续且可在任意时刻查进度`。 |
| 733 GM-285 | 待依赖，M1 已验证／@B06-M2 扩展任务历史的 UI 归 M2 | `download/panel.js:21 const history = tasks`; `download/panel.js:29 return { expandable: true, running, history, badge };`; `download/repository.js:168 listHistory() {`; `download/read-model.js:5 export function createDownloadReadModel({ repo, runEpoch }) {` | `node --test --test-reporter=tap tests/unit/download/733-panel-history-visible.test.js` → exit 0，1/0，`733 下载与失败保持可见，成功进可展开历史且不删文件，重启只清面板历史`。 |
| 734 GM-286 | 已实现，基例与代码 PASS | `download/repository.js:71 ensurePath(id, relPath, now) {`; `download/runner.js:22 if (!started \|\| isStopped()) return;`; `download/runner.js:43 onWritten?.(task, written);` | `node --test --test-reporter=tap tests/unit/download/734-queue-order-infinite-retry.test.js` → exit 0，2/0，`734 新图排在旧队列后，前一张完成才逐张按序推进`。 |
| 735 GM-287 | 已实现，FAIL，Q3-4 基例红 taskCount=1／在盘 1，绿 taskCount=2／在盘 2；§4 仍按旧版跳过 | `download/service.js:87 } catch (err) {`; `download/service.js:139 // 726/GM-207：目标路径的归属在准入后一次定下，任务行只存这一个路径，落盘方只按它写。`; `download/admission.js:41 if (localComplete) return { created: false, reason: 'local_complete' };`; `library/scanner.js:54 repo.upsertFile({` | `node --test --test-reporter=tap tests/unit/download/735-skip-without-copy.test.js tests/integration/download/710-local-complete-library-scan.test.js tests/unit/download/721-latest-vs-attribution.test.js` → exit 0，8/0，`735 目标路径已有完整文件时跳过，不重下、不复制、不替换`。 |
| 736 GM-299 | 已实现，基例与代码 PASS | `waterfall/repository.js:111 downloadState: downloadStateOf(statusFile),`; `waterfall/repository.js:123 function previewFacts(workId, pageKey = null) {`; `waterfall/repository.js:145 function revealTarget(workId, pageKey = null) {`; `library/naming.js:82 export function parseFileIdentity(fileName) {` | `node --test --test-reporter=tap tests/integration/download/736-per-card-status.test.js tests/integration/download/736-download-state.test.js tests/integration/download/736-danbooru-prefix-match.test.js tests/integration/download/736-versioned-current-file.test.js tests/integration/download/736-current-version-preview-only.test.js tests/integration/download/736-deleted-preview-premise.test.js tests/integration/download/736-keyless-current-file.test.js tests/integration/download/736-selection-parity.test.js tests/integration/download/736-keyless-version-current-file.test.js tests/integration/download/710-local-complete-library-scan.test.js tests/integration/download/736-tagged-y-name-rescan.test.js` → exit 0，21/0，`736 盘上只有旧版：卡片保留旧路径展示，预览与下载态都不认旧版`。 Q3-5 红 downloaded，预览与定位均是旧档、字节 q3-5-p-original-1800x800；绿 not_downloaded，预览及定位的路径/字节均为 null。反向交错的求值链另见 §4。 |
| 737 GM-316 | 已实现，基例与代码 PASS | `download/routes.js:10 const result = await service.requestCard(body ?? {});`; `download/runner.js:64 （空行）`; `download/runner.js:43 onWritten?.(task, written);`; `download/admission.js:41 if (localComplete) return { created: false, reason: 'local_complete' };`（runner.js:59–65 的启动路径实读） | `node --test --test-reporter=tap tests/unit/download/737-no-pause-resume-retry.test.js` → exit 0，1/0，`737 无暂停取消入口；重启恢复未完成任务；失败自动重试；已完成不重下`。 |
| 738 GM-317 | 待依赖，M1 已验证／@B06-M2 主动重下 UI 归 M2；后端删除/重下基例实测 | `library/presence.js:22 for (const f of repo.listAllFiles()) {`; `library/routes.js:67 const target = repo.listAllFiles().find((f) => f.rel_path === relPath);`; `download/redownload.js:4 export function createRedownload({ cardsOf, requestCard }) {`; `waterfall/repository.js:111 downloadState: downloadStateOf(statusFile),` | `node --test --test-reporter=tap tests/integration/download/738-deleted-redownload.test.js tests/integration/download/588-redownload-triggers.test.js tests/integration/download/736-versioned-current-file.test.js tests/integration/download/736-keyless-current-file.test.js tests/integration/download/710-local-complete-library-scan.test.js` → exit 0，15/0，`738 外部删除当前版：卡片出「已删除」，重下入口仍能定位当前版`。 |
| 739 GM-318 | 待依赖，M1 已验证／@B06-M2 展示本次运行历史的 UI 归 M2 | `download/repository.js:160 resumeUnfinished(now, runEpoch) {`; `download/panel.js:21 const history = tasks`; `download/read-model.js:5 export function createDownloadReadModel({ repo, runEpoch }) {` | `node --test --test-reporter=tap tests/unit/download/739-session-history.test.js` → exit 0，1/0，`739 面板历史仅本次运行；重启恢复任务成功后计入本次历史，持久记录与文件不动`。 |
| 1030 G02 | 已实现，三站基本格式 PASS／去重后改名联动 FAIL（§4，波及既有 566） | `download/naming.js:15 export function downloadFileName({ source, sourcePid, pageIndex, artistName, tags = [], ext }) {`; `library/naming.js:30 export function buildYandereFileName({ work, tags = [], ext }) {`; `library/naming.js:82 export function parseFileIdentity(fileName) {`; `library/naming.js:149 export function replaceArtistName(fileName, { oldNames = [], standardName }) {`; `download/service.js:191 const unit = validate(input);`; `download/card-resolver.js:63 tags: officialTags,` | `node --test --test-reporter=tap tests/unit/download/1030-site-naming.test.js tests/unit/download/1030-yandere-tags-naming.test.js tests/integration/download/1030-tags-chain-e2e.test.js tests/unit/download/708-platform-identity.test.js tests/integration/download/1030-selected-y-tags-chain.test.js` → exit 0，16/0，`1030 正式 Y 名取所选站方响应标签而非卡片旧展示元数据`。 |
| 1031 G03 | 已实现，基例与代码 PASS | `download/runner.js:43 onWritten?.(task, written);`; `download/repository.js:112 retry(id, now) {`; `download/service.js:139 // 726/GM-207：目标路径的归属在准入后一次定下，任务行只存这一个路径，落盘方只按它写。`; `download/service.js:248 abortForArtist(artistId) {` | `node --test --test-reporter=tap tests/unit/download/1031-infinite-retry-no-pause.test.js` → exit 0，1/0，`1031 失败无限自动重试，成功后不重下，且无暂停取消入口`。 |
| 1066 DL-01 | 已实现，基例与代码 PASS | `download/source-selection.js:35 export function selectDownloadVersion({ candidates = [], url, ext = null, originalSize = null } = {}) {`; `download/source-selection.js:59 lossy: true,`; `download/service.js:248 abortForArtist(artistId) {`; `download/service.js:139 // 726/GM-207：目标路径的归属在准入后一次定下，任务行只存这一个路径，落盘方只按它写。`; `download/transfer.js:9 export function createHttpTransfer({`; `download/writer.js:17 export function writeOriginal({ root, relPath, bytes }) {`; `download/size-admission.js:32 export async function assertOriginalAdmission(bytes, expected = null) {`; `db/migrations/026_download_task_expected_size.sql:3 ALTER TABLE download_task ADD COLUMN expected_width INTEGER;`; `download/repository.js:112 retry(id, now) {` | `node --test --test-reporter=tap tests/unit/download/1066-static-version-selection.test.js tests/unit/download/1066-unknown-version-size.test.js tests/unit/download/1066-streaming-transfer.test.js tests/integration/download/1066-pixiv-unknown-size.test.js tests/integration/download/1066-alternate-size-binding.test.js tests/integration/download/1066-fallback-path-collision.test.js tests/integration/download/1066-fallback-occupied-library.test.js` → exit 0，19/0，`1066 替代小版实得尺寸与承诺不符：不完成、不登记本地文件`。 |
| 1070 RUN-04 | 已实现，基例与代码 PASS | `download/repository.js:160 resumeUnfinished(now, runEpoch) {`; `download/runner.js:64 （空行）`; `download/routes.js:10 const result = await service.requestCard(body ?? {});`（runner.js:59–65 的启动路径实读） | `node --test --test-reporter=tap tests/unit/download/1070-unfinished-resume.test.js` → exit 0，1/0，`1070 未完成与失败任务重启后恢复，已完成不重下，且无暂停取消入口`。 |

## 3 R14-2 申报对账与 R14-3 历史阻断复现

**R14-2 PASS。** `python -B D:/tmp/b06-m1/second-r15/audit.py diff start` 与 `diff end` 独立扫文件大小、SHA-256 和当前侧差异行段。两次输出均为 `CURRENT=842 BASE=822 ISOLATED=820 BASE_DIVERGENCE=0 DIFF=113 DECLARED=113 HUNKS=199 MODIFIED_WITH_VERIFIED_BASE=91 MISMATCH=0`。当前候选两次 SHA-256 均为 `b610e8d829669cf16cd0f9d8ac6b42755e197792c0947825fc7cfbdad83a46cd`。r9 隔离树的 820 个代码与测试文件逐件同快照哈希，两账基准只有快照哈希及字节数，申报覆盖两账当前全文。对账依据是 T10 §4 申报表的行域，不以正文中的自证为据。清单与差异详见 `candidate-start.json`、`candidate-end.json`、`diff.json`。

**R14-3 PASS（指定历史场景）。** 本席执行 `python -B D:/tmp/b06-m1/second-r15/audit.py history`。每组独立执行显式路径 `node --test --test-reporter=tap`，原始用例名、路径、exit 和统计见 `history.json` 及同名前缀 TAP；R4-3 须静态查源。

| 项 | 本席实际输出（pass/fail）与断言 |
|---|---|
| A1 | 2/0，`720-file-read-error-retry`、`720-reject-release-retry`，读取或拒绝后释放并重试。 |
| A2 | 5/0，`1066-absent-session-stop-at-source`、`1066-headers`，缺会话/429/空响应停源，指定请求头走同一链。 |
| A3 | 9/0，`726-cross-site-shared-status`、`726-shared-status-consumers`、`726-keyless-share-status`，等键共享且不借本卡路径。 |
| A4 | 5/0，`738-deleted-redownload`、`588-redownload-triggers`，删除状态、重下任务行与回执。 |
| A5 | 2/0，`712-no-batch-download`、`712-batch-route`，批量 400 不入队，单卡可用。 |
| R4-1 | 1/0，`726-same-path-version-boundary`，同内容跳过，异内容建单。 |
| R4-2／K2 | 15/0，`726-badge-source-split`、`external-links` 两件，徽标按站点，内容外链按实际保存。 |
| R4-3 | `rg -n 'WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)' src tests`，12 行均在 `platform/ui-pref-catalog.js:8–59`，四项由同一私有目录承载。 |
| N1 | 6/0，`726-version-in-flight-coexist`、`728-queue-dedupe`、`728-content-key-algorithm`，异键新版本独立出料。 |
| N2 | 3/0，`710-local-complete-skip`、`735-skip-without-copy`，本地完成不复制。 |
| N3 | 3/0，`736-versioned-current-file`，两版保留且读面当前版一致。 |
| K1 | 4/0，`728-queue-content-identity`、`710-local-complete-skip`、`735-skip-without-copy`，队列共用内容/版本事实。 |
| K3 | 5/0，`668-display-source-authority`、`726-display-row-single-point`，视图消费唯一展示行。 |
| K4 | 8/0，`696-own-original-reveal`、`736-current-version-preview-only`、`736-deleted-preview-premise`、`736-versioned-current-file`，定位与预览同取当前可用数据。 |
| K5 | 3/0，`state-holder-registry`，登记与生产状态落点。 |

- **r8／696**。分别设置 `B06_PROBE_ROOT=D:/tmp/b06-second-r8/isolated` 和当前树，执行 `node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs`。红 0/1，`previewPath="X/910 X-1.png",target="X/910 X.png",exists=false`。绿 1/0，`relPath=previewPath=target="X/910 X-1.png",exists=true`，定位参数也指有文件路径。
- **r8／共灭**。将指定 `D:/tmp/b06-second-r8/boundaries.mjs` 只改执行根为授权临时副本，再分别执行 `node D:/tmp/b06-m1/second-r15/boundaries-r8.mjs` 和 `boundaries-current.mjs`。两侧禁 `selectCardFile` 均得 identity 1/5、recovery 2/1、candidate 5/0。禁 `recoveryOf` 均得 identity 6/0、recovery 0/3。禁 rotate90 均得 angle 0/2、navigation 6/0。禁 `buildSequence` 时两侧 navigation 均为 5/1，angle 从 r8 的 0/2 恢复为候选 2/0。按两次实际 `RESTORED=true` 确认各四处复原。禁选择后仍通过的下载路由场景由独立请求链承载，恢复组两条控制用例分别验证无本地文件也能恢复、来源日期能独立出料。
- **r14 原反例**。执行 `node --test --test-reporter=tap D:/tmp/b06-m1/review-r14/{source-version-race,source-version-serialized,y-tags-exact,runner-contract}.test.mjs`（四路径逐个作为参数），原 TAP `r14-three.tap` 为 4/0。旧图响应仍归版本 1，新请求分配版本 2。合法 `Old-2` 存留，真旧名替换为 `New`。基元 `createRunner` 返回 `["start","wake"]`。这三个历史探针的闭合与 §4–§5 对偶场景及实际装配失败并存。

## 4 R14-4 消费方与 R14-5 跨层联动

**R14-4 FAIL，R14-5 FAIL。** `python -B D:/tmp/b06-m1/second-r15/consumers.py` 枚举相对 import、动态 import 字面量和调用路径，`changed=113 has_importers=26 import_edges=241 test_paths=162`。对变更用例及直接消费面相邻的 162 个定向 unit/integration 文件，收录 17 组真实 TAP，`pass=503 fail=0 exit_nonzero=0`。`consumer-edges.json` 逐边给文件、行及关联用例，`consumers.json` 给每次执行的命令文件与断言名。测试模块自身与 SQL 无同形 import 的，由所属 seq 用例和实际迁移开库触发。候选 `main.js`、抓取接线和浏览器夹具的 0 静态测试读者路径另用 `node --test --test-reporter=tap D:/tmp/b06-m1/second-r15/composition-edges.test.mjs` 断言接线 2/0：`R15_MAIN_CONSUMERS 182 192 205 226 357 scanner=versionIdOfContent startup=runner.start`，`R15_WIRING_CONSUMERS admission=works.createAdmission preview=waterfall.repository.previewFacts`。这两条是源码接线断言。探针不启动应用或浏览器。

| 联动事实 | 改动点与未改动消费方 | 实际判定 |
|---|---|---|
| 等键跨站及显示行 | `download/version-identity.js:8`、`waterfall/repository.js:45–87` → 卡片下载态／筛选／预览／定位；`waterfall/display-source.js` → 卡片徽标、选源与外链。 | §1 Q3-2 前段及 §3 A3、R4-2/K2、K3 通过。卡片不借跨站 path，预览和定位共享同字节。 |
| 当前版本地查找 | `platform/works/versions.js:10–15`、`waterfall/page-identity.js:8` → `waterfall/repository.js:45–87,111,123,145`；`service.js:103–126,297–305` → `download/repository.js:82–95`、`library/scanner.js:47–60`。 | §1 Q3-1/3/4/5、§3 696 同键定位通过，§4 下方的反向交错失败。旧版在盘时读面拒绝旧版为当前，点击端收到明确的新版响应却以旧版字节跳过。 |
| Y 站命名与改名 | `download/naming.js:15–24,38–44` → `library/naming.js:92–108,137–169` → `library/renamer.js:42–58` → `library/scanner.js:43–60`。 | seq 1030 定向 16/0，普通三站命名、Y 原生标签、旧名与合法数字后缀回读通过；标签末位为旧画师名且文件已去重时改名失败，见下。 |
| 取得原件与替代落盘 | `download/source-selection.js:35–76` → `service.js:193–224,275–305` → runner/transfer/writer → 面板与图库。 | seq 1066 定向 19/0，保留来源、真实尺寸、替代版更小和原件回退占用路径断言见 `seq-1066.tap`；面板历史的 UI 归 M2。 |
| 运行恢复与生命周期 | `main.js:357` → `download/domain.js:87` → `runner.js:59–65`，生产启动直接消费 runner API。 | seq 715/729/1070 基例通过。生产装配与夹具停止面不同，实际对象键和读者见 §5。 |

### V 选源响应与版本归属互相矛盾

`B06_PROBE_ROOT=<当前树>` 下执行 `node --test --test-reporter=tap D:/tmp/b06-m1/second-r15/reverse-source-response.test.mjs`。本席构造真实 SQLite、已发布的 P 单页、先经 writer 落盘的 1800×800 v1 字节、生产 `createDownloadDomain` 和受控 pages 响应。先启动选源再准入 2000×900 v2，最后让同一个待返回的 pages 响应回站方 v2 地址与像素宽高。没有实际发站方请求。输出 `R15_REVERSE_RESPONSE`：

- 两个 `contentKey=null` 的版本行 id 为 1、2。旧盘字节 `r15-old-original`，`oldFileVersion=1`。响应 `new/910_p0.jpg,2000×900`。
- 交错请求 `created=false,reason=local_complete`，不给 v2 建任务。只取消交错的同响应控制请求 `created=true,version=2,url=.../new/910_p0.jpg`。本次候选实跑 0/1。
- 读侧在同一数据库返回 `card=not_downloaded,preview=null`，定位无可用路径。版本行从 `platform/works/admission.js` 按真实准入写入，旧在盘关联经 `service.js:297–305` 写入。请求侧 `card-resolver.js:82–97` 在等待响应前选版本，把已经带有新尺寸的 P 响应降成 URL；`service.js:151–156,116–121,204–208` 随后信旧版本 id，命中已登记旧档。入队回执、盘上字节与读面均来自同一作品同页的真实状态。

### Y 同一正式命名在去重后无法完整参与改名

`B06_PROBE_ROOT=<当前树>` 下执行 `node --test --test-reporter=tap D:/tmp/b06-m1/second-r15/surfaces-and-y.test.mjs`。Y 子用例从正式命名和同名占用函数构造两个不同内容的版本，在真实图库扫描、改名、再扫描后读取名字、标签和实际字节。普通名 `yande.re 911 scene Old.png` 变 `scene New.png`，占用去重版 `yande.re 911 scene Old-1.png` 搬到新目录后仍是 `scene Old-1.png`。实际 `unattributed=[]`，`first-version`、`second-version` 均保存，标签断言失败。去重标记和真实末位标签都经过普通标签解析，exact-tag 只辨认了普通名。本轮普通 1030 输出按用户格式通过，改名接续不成立，触及既有 GM-007（seq 566）文件名改名义务。另实跑 `node --test --test-reporter=tap tests/integration/library/1030-y-rename-roundtrip.test.js` 为 1/0，该用例测的是无标签的去重名及独立 `stage-2`，不覆盖去重标记附在真实旧画师标签末尾。

## 5 R14-6 模块化与 R14-8 权威实现

**R14-6 FAIL，R14-8 FAIL。** 本席读了变更生产文件的导出与直接消费方。依赖方向在下表列到第一接收方，逐边位置见 §4 的 `consumer-edges.json`。单一职责列以移除该问题时失效的输出判定。生产实际装配仍保留测试专用面，且 service 同时承载两项可独立存亡的职责。

| 生产模块 | 接口与直接消费面 | 共灭判定 |
|---|---|---|
| `db/migrations/025_version_attribution.sql` | 开库迁移 → 任务与图库仓储的版本 id。 | 去掉归属字段，任务版号和盘上版号均失效。 |
| `db/migrations/026_download_task_expected_size.sql` | 开库迁移 → 下载仓储，替代件实得尺寸校验。 | 去掉预计尺寸字段，持久尺寸约束两列均失效。 |
| `db/migrations/027_download_task_original_source.sql` | 开库迁移 → 下载仓储，官方小版校验失败的原件回落。 | 去掉回落事实，URL、扩展名、路径与原始大小存储共同失效。 |
| `download/admission.js` | `admitDownload` → service。 | 去掉正式写入准入，只失去创建决定及其拒绝原因。 |
| `download/card-resolver.js` | `createCardResolver` → domain；消费命名选源和分类器接口。 | 去掉卡片选源，解析后的站点、原件、标签和候选均失效。版本归属准确性见 §4。 |
| `download/domain.js` | `createDownloadDomain` → wiring，HTTP、启动与图库移除经公开成员接线。 | 去掉生产组合，正式装配出的请求、面板、历史、重下和启动能力均失效，各业务实现独立。 |
| `download/naming.js` | 命名及扩展名函数 → admission、runner、service、source-selection。 | 去掉下载名/扩展名规则，各目标路径构造和扩展名投影均失效。 |
| `download/panel.js` | `buildPanel` → read-model。 | 去掉本次面板投影，队列、角标与本次历史一起失效。 |
| `download/repository.js` | `createDownloadRepository` → domain 与已解析任务夹具。 | 去掉下载任务持久层，入队、转移、恢复、查询均失效。 |
| `download/runner.js` | `createRunner` → service 组装。 | 去掉执行循环，start/wake 共同失效。遗留 `onStop` 参数无读者。 |
| `download/service.js` | `createDownloadService`、`createDownloadRunner` → domain；`createDownloadUnitService` 经服务包装及测试夹具使用。 | **FAIL。** 去掉执行循环的组装，卡片解析、正式单位准入与任务创建仍可单独出料；去掉卡片请求/准入，执行器仍可恢复并运行既有任务。职责各自存亡。 |
| `download/size-admission.js` | 内存和已落临时文件两入口 → domain。 | 去掉实得规格校验，二入口共同失效。 |
| `download/source-selection.js` | `selectDownloadVersion` → service，候选阈值导出只在测试被 import。 | 去掉原件/替代件选择，各档选择与回落策略出料均失效。阈值导出面另见下。 |
| `download/version-identity.js` | `sameContent/sameVersion` → service 与仓储。 | 去掉任务本体身份，内容相等及无键版同一性同时失效。 |
| `library/directory.js` | `listSubdirs` → renamer、scanner。 | 去掉一层子目录枚举，两个调用处的同形枚举同时失效。 |
| `library/naming.js` | 路径命名、解析与改名函数 → download、scanner、renamer、归属及 waterfall。 | 去掉图库命名，名称映射、站点解析、改名与去重全部失效。去重标记往返的失败见 §4。 |
| `library/renamer.js` | `createRenamer` → 库域组合，按实例持有改名作业。 | 去掉图库搬移/改名事务，合并、重试与本作业状态共同失效。 |
| `library/repository.js` | `createLibraryRepository` → 库域组合。 | 去掉图库持久接口，路径、文件状态与归属写读均失效。 |
| `library/routes.js` | 图库组合 → main；HTTP 路由工厂 → http/routes。 | 去掉图库接入，图库服务装配与端点均失效。单独抽走 HTTP 接点仍可组合服务，是现有布局的耦合信号；本轮新增边只为实际 scanner 注入版本查询。 |
| `library/scanner.js` | `createScanner` → 库域组合。 | 去掉库盘扫描，归属推断及扫描报告共同失效；域外版本查询经注入。 |
| `main.js` | 根组合与启动入口，直接接线 library/waterfall/versions/download/dpy。 | 去掉进程装配，网络入口和启动任务均失效，领域工厂仍可独立运行。 |
| `platform/works/admission.js` | `createAdmission` → crawl-engine、backfill。 | 去掉来源记录正式准入，作品关联、版号准入和保持旧记录决定共同失效。 |
| `platform/works/versions.js` | `createVersions`、`versionFacts/latestVersionRows` → 下载、扫描、作品准入和 waterfall。 | 去掉版本事实持久层及投影，准入写入、内容键归属与取当前版读面共同失效。旧/新入口并存及无生产读者见下。 |
| `waterfall/domain.js` | `createWaterfallDomain` → main 及测试装配。 | 去掉瀑布流读域装配，卡片、日期、顺序和视图的组合接口失效；底层问题独立。 |
| `waterfall/page-dates.js` | `createPageDates` → waterfall domain，经 main 供 DPY。 | 去掉已发布准入页的日期投影，只失去对应页和日期输出，不影响本地字节选择。 |
| `waterfall/page-identity.js` | `createPageIdentity` → waterfall domain 的准入页、卡片和日期组装。 | 去掉作品页身份，版本页读面与页键投影共同失效。 |
| `waterfall/repository.js` | `createWaterfallRepository` → domain，输出 cardsOf/previewFacts/revealTarget。 | 去掉当前本地选档，下载态、可本开预览及定位这三个本地结果共同失效；准入页、日期和补回保持自己的出料（§3 变异）。 |

组合检查以 r9 与当前两侧源码为界，新增 `extends` 为 0。快照命令 `node tools/export-contract.mjs --out D:/tmp/b06-m1/second-r15/contract.json --seqs 708-739,1030,1031,1066,1070` 输出 `SNAPSHOT modules=304 seq=74/36 missing=0 state=4`。其中登记 `main.js:52` 的组合根槽由同文件装配处赋值及接线读取；其余三处为 artist-focus、rotation-model、tag-cn，由各自登记的写入和显示读面消费。下载计数、重试门和停机变量在工厂闭包内，无新增模块级可变状态。按项目规定后缀实扫 `Get-ChildItem src,tests -Recurse -File`，大于 20000 B 的代码 `CODE_COUNT=0`。这些三项通过不替代单一职责与公开面判断。

### S 实际生产装配仍有测试专用输出

§4 同一 `surfaces-and-y.test.mjs` 的接口子用例真实构造工厂并输出 `R15_SURFACES runner=["start","wake","stop"],runnerStopProd=[],runnerStopTest=[tests/integration/download/_fixture.js:82,tests/unit/download/_fixture.js:82],serviceStartProd=[],latestForPage="function",latestProd=[]`。该用例 0/1。生产 `download/domain.js:73–87` 只取 runner.start/wake，`service.js:265–314` 的 stop 只为两个测试夹具拨动 `stopped`，底层 `runner.js:15–16,22` 另留无人读取的 `onStop` 及只由该分支生效的 `isStopped`。底层 createRunner 的键已收敛，生产装配对象仍将 stop 供给测试。

`service.js:254–260` 的 service.start 未被生产使用，启动从 main 直接走 domain 的 runner.start；集成夹具 :98 又覆盖了 unit.start。生产 domain 传入 `service` 给 runner 装配（:75），装配只解构，无代码读它。生产域亦传 `now` 给只接受 `maxId` 的 `versionIdBefore`（domain :62 / versions :81），`latestForPage` 唯一外部调用为测试 `721-latest-vs-attribution.test.js:34`。`STATIC_THRESHOLD_BYTES` 在 `source-selection.js:6,48` 内部真实用于判阈值，导出形态只被 `1066-static-version-selection.test.js:7,15` 读。以上按对象/导出归属计，未将同名 start/stop 或同文件内的值引用误作外部生产消费者。

R14-8 还有两条经实测的权威分裂。V 的页响应和版本 id 分别从不同事实取得，且 service :151、:235 与 resolver :82 同时参与版本 id 决定。Y 的同一末位标签在去重构造和改名解析具有不同解释，§4 两个探针分别给出错误跳过与旧名残留。等键读面的 `selectCardFile` 保持单一入口，正式定义的 Q3-6 两键已经移除。

## 6 R14-7 根因归并与一二审对照

用 `python -B D:/tmp/b06-m1/second-r15/controls.py` 做两侧控制。变异只在授权的 `boundary-current` 临时副本执行，三个文件均输出 `RESTORED=true`。命令、原始事实行和退出码保存在 `control-*.tap`。

| 根因 | 直接受影响及关联 seq | 对照、删除自检与整改定位 |
|---|---|---|
| **V** 页响应与下载所用版本身份缺少共同证据 | 实测反例直接否定 710、721、726 后段、735。723/728 的去重、736 的卡片/预览/定位与 737、1031 的成功跳过消费同一上游事实。 | `download/card-resolver.js:30–40,82–97`、`download/service.js:116–121,151–156,204–208`。保留生产装配和同一交错，只将响应改成 1800×800 v1，候选 1/0，允许以旧版完成；改回新版 2000×900，候选 0/1。临时副本只移走等待前取 id，换到等待返回后，结果互换：v1 0/1，旧 URL 被创建为版 2；v2 1/0。T10 解决了旧响应方向，反向依然按取值时点决定版号；完成谓词仍接不到与响应绑定的版本。 |
| **Y** 正式去重名不能区分标签文本与占用标记 | 1030 新名的写后消费链，联动既有 566／GM-007；旧命名与三站普通格式基例通过。 | `download/naming.js:38–44`、`library/naming.js:92–108,137–169`、`library/renamer.js:45–58`。同一探针保留正常名作为控制，正常名改成 New，去重副本在磁盘和扫描后仍是 Old-1。临时副本恢复数字后缀猜测，合法标签反例转红 0/1，`afterTags=["New","Old","scene"]`。T10 解决了合法标签被误改，去重和标签的真实身份仍混在一个可被解析的字符串中。 |
| **S** 生产装配面仍承担测试控制，且执行装配与任务准入混放 | 下载生产边界 708—739，实际对象读者关联 713/714/715/719/721/737/1066/1070。 | `download/service.js:254–265,296–314`、`download/domain.js:73–87`、`download/runner.js:15–16`。暂停夹具专用 stop 的临时对照中 713/714/719 保持绿，1070 的同进程双 runner 测试转红（实际 `[2,2,3,3]`，期望 `[2,3]`），两个夹具是该键的真实消费者。生产入口静态调用全为 start/wake，r14 基元键原探针仍绿。T10 关闭了基元的公开 stop，测试生命周期仍通过生产装配层实现。其余新生空面列在 §5。 |

一审 r25 §8 的 FAIL 根因数为 0。双方对指定 Q3 六条、原旧响应竞态基例、精确标签普通基例和底层 runner 键一致。分歧是 V 的新版响应方向、Y 的实盘去重名改名，以及 S 的实际生产装配面。

## 7 最终判定

| 共用判据 | 判定 | 独立取证 |
|---|---|---|
| Q3-1 | PASS | 721 固定双无键基例：2 任务、2 文件、新字节。 |
| Q3-2 | PASS | 前段等键共享和后段旧档不冒用分别断言。 |
| Q3-3 | PASS | 728 固定在办场景，回执独立，v1/v2 字节各一份。 |
| Q3-4 | PASS | 735 固定准入基例，任务及盘上文件均为 2。 |
| Q3-5 | PASS | 736 固定当前未下载，卡未下载、预览和定位为空。 |
| Q3-6 | PASS | 指定的 waterfall.recovery、download.stop 均缺席。 |
| R14-1 | FAIL | 36 行定向 ev 全绿；V 推翻有关已实现义务，Y 推翻 1030 的既有消费链。 |
| R14-2 | PASS | 113 件路径和字节规模对应，199 个覆盖段，候选无漂移。 |
| R14-3 | PASS | A1—A5、R4-1/2/3、N1/2/3、K1—K5 及 r8 两项已重跑。 |
| R14-4 | FAIL | 生产请求与改名消费者独立反例。 |
| R14-5 | FAIL | 版本时点与响应、Y 去重与改名两条联动失配。 |
| R14-6 | FAIL | service 的准入与执行装配分别存亡，实际装配仍有测试专用控制。 |
| R14-7 | PASS | 三根因按临时反证和删除控制归并，独立对照一审。 |
| R14-8 | FAIL | V/Y 缺少共同权威表示，S 存在无人消费或仅测试消费的生产公开面。 |

最高要求逐项为① 版本完成及 Y 命名链在反例下未完整，② 执行装配与准入分属两项问题且测试控制进入生产组合，③ 业务版本归属与文件后缀标记各有平行表示，④ 工厂仍暴露无生产消费的面，⑤ 修改同一版本和命名事实仍需同步多处独立判断。判据计 **PASS 9／FAIL 5**，归并为 **3 个阻断根因**。本轮的 36 行判断属于 M1 审核。

ROOTCAUSE_ALIGN: 分歧 3

B06_M1_BUILD_REVIEW_SECOND_R15: PASS 9 / FAIL 5
