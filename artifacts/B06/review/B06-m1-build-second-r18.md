SECOND_REVIEW_FULL: FAIL/1

# B06 M1 施工二审 r18

## 0 派单越界检查和候选范围

派单越界检查：无。§1 至 §5 定义裁定、取证和写权限，指定范围共 36 条，MUTATE 由唯一报告路径及临时探针授权进一步限定。r31 路径供同源模板索引，本轮一审已暂停。

## 1 逐 seq 判定（R14-1）
实跑 `python -B D:/tmp/b06-m1/second-r18/rows.py`。每行的实际命令为 `node --test --test-reporter=tap <CSV test 列全部路径>`，路径组见同目录 `rows.json`，原始输出见 `row-<seq>.tap`。下表保留每行实际 TAP 摘录和 loc 回读。36 行与原件 JSON 对齐，36 次定向命令 exit=0，69 个不同文件，101 处 loc 回读，CSV／fill 五字段差异 0。28 已实现、8 待依赖。待依赖各行指向 B06 M2 的前端点击或进度 UI，生产点击接缝见 `WaterfallPage.vue:362`，TopBar 进度占位见 `TopBar.vue:148`。终局矩阵由项目第二段统一判定。

| seq／规则 | 状态及义务判定 | loc 回读摘录 | 实跑 TAP |
|---|---|---|---|
| 708 GM-022 | 待依赖 @B06-M2。显式单卡请求及禁止浏览自动落盘。点击接线依赖 M2 | `src/server/download/admission.js:16` `export function admitDownload(input, { localComplete = false } = {}) { // 批量请求的拒绝唯一在 service.requestCard 请求面（本函数收到的一律是单张已解析单位）…`。另读 download/service.js:195、download/routes.js:10 | `ok 1 - 708 卡片载荷直建任务，Y 站命名取 sourcePid 而非内部 workId`，`# tests 5 # pass 5 # fail 0` |
| 709 GM-023 | 已实现。相似簇只落所点成员 | `src/server/download/admission.js:16` `export function admitDownload(input, { localComplete = false } = {}) { // 批量请求的拒绝唯一在 service.requestCard 请求面（本函数收到的一律是单张已解析单位）…`。另读 download/service.js:173 | `ok 1 - 709 相似簇请求只落选中成员，其余簇成员不建立任务`，`# tests 1 # pass 1 # fail 0` |
| 710 GM-024 | 已实现。同图在盘跳过，保留下载态 | `src/server/download/service.js:84` `function localCompleteOf(unit) { const root = rootOf(); if (unit.contentKey != null) {`。另读 download/admission.js:37 | `ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留`，`# tests 6 # pass 6 # fail 0` |
| 711 GM-028 | 已实现。页独立，page_index 入任务行 | `src/server/download/repository.js:36` `(artist_id, work_id, page_index, url, ext, target_rel_path, content_key, version_id, expected_width, expected_height, original…`。另读 download/service.js:140、download/repository.js:42、download/repository.js:47 | `ok 1 - 711 多页作品只落被点页，其他页不建任务`，`# tests 1 # pass 1 # fail 0` |
| 712 GM-054 | 已实现。批量负例 400 且零落任务，单张成功 | `src/server/download/service.js:197` `if (Array.isArray(card.items)) return { created: false, reason: 'batch_not_supported' }; const snapshot = versionIdOf({ workId…`。另读 download/routes.js:10 | `ok 1 - 712 POST 批量请求返回 400 且不落任务，单张点击建立任务`，`# tests 2 # pass 2 # fail 0` |
| 713 GM-055 | 已实现。两件独立任务可同时运行 | `src/server/download/runner.js:22` `const task = repo.nextPending(); if (!task) break; if (task.run_epoch != null && Number(task.run_epoch) !== Number(runEpoch)) …`。另读 download/runner.js:21 | `ok 1 - 713 进行中仍可建第二个独立任务，两条同时运行`，`# tests 1 # pass 1 # fail 0` |
| 714 GM-056 | 已实现。失败持续自动重试且无手动暂停／取消 | `src/server/download/runner.js:47` `schedule(() => { const retrying = repo.getTask(task.id); if (retrying?.original_ext != null) {`。另读 download/runner.js:45 | `ok 1 - 714 失败自动重试且无暂停/取消公开面`，`# tests 1 # pass 1 # fail 0` |
| 715 GM-057 | 已实现。启动恢复未完成任务 | `src/server/download/runner.js:65` `started = true; repo.resumeUnfinished(clock(), runEpoch); pump();`。另读 download/runner.js:64 | `ok 1 - 715 重启后未完成（pending/running）任务自动恢复并完成`，`# tests 1 # pass 1 # fail 0` |
| 716 GM-066 | 已实现。源字节原样落盘，正常文件扩展名保持，原样保留任务行及管理历史格式 | `src/server/download/admission.js:20` `if (ext === '' \|\| extOf(input.targetRelPath) !== ext) { return { created: false, reason: 'format_mismatch' }; }`。另读 download/writer.js:20 | `ok 1 - 716 落盘字节与来源一致、扩展名保持原格式，扩展名不符被准入拒绝`，`# tests 3 # pass 3 # fail 0` |
| 717 GM-077 | 待依赖 @B06-M2。服务端角标、失败留队，展开面板依赖 M2 | `src/server/download/panel.js:20` `const running = tasks.filter((task) => isActiveStatus(task.status)).map(view); const history = tasks .filter((task) => task.st…`。另读 download/panel.js:24、download/read-model.js:8 | `ok 1 - 717 进度面板带角标、可展开，失败任务保留并自动重试`，`# tests 1 # pass 1 # fail 0` |
| 718 GM-078 | 待依赖 @B06-M2。运行、本次完成与持久历史分账，展开面板依赖 M2 | `src/server/download/panel.js:22` `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch) .map(view); const badge = { running: 0, failed: …`。另读 download/panel.js:23、download/repository.js:168 | `ok 1 - 718 完成后移出运行面板、本次运行历史可见，重启后面板不续列但管理历史仍在`，`# tests 1 # pass 1 # fail 0` |
| 719 GM-088 | 已实现。画师目录移除接两域终止，其余画师与已完成任务不受影响 | `src/server/library/removal.js:20` `if (download) cleanups.push((artistId) => download.abortForArtist(artistId)); if (crawl) cleanups.push((artistId) => crawl.abo…`。另读 download/repository.js:155 | `ok 1 - 719 抓取域终止该画师未完成任务，其他画师与已完成任务不受影响`，`# tests 4 # pass 4 # fail 0` |
| 720 GM-089 | 已实现。实得宽高闸，错误尺寸重试；原选口径宽≥1700且高≥770 | `src/server/download/size-admission.js:14` `if (!Number.isInteger(width) \|\| !Number.isInteger(height) \|\| width < 1700 \|\| height < 770) { throw new Error(download_size_re…`。另读 download/runner.js:47 | `ok 1 - 720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成`，`# tests 3 # pass 3 # fail 0` |
| 721 GM-141 | 已实现。同版原图跳过。Q3-1 红（默认 r9）及绿（B06_PROBE_ROOT=工作树）均实跑 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs`。红 `local_complete,taskCount:1,onDisk:1,secondBytes:null`，绿 `created:true,id:2,taskCount:2,onDisk:2,secondBytes:q3-1-p-original-v2` | `src/server/download/service.js:84` `function localCompleteOf(unit) { const root = rootOf(); if (unit.contentKey != null) {`。另读 download/service.js:102、download/service.js:198 | `ok 2 - 710/721 扫描入库无内容键 P 版本：字节无法验证归版，不冒充当前版`，`# tests 9 # pass 9 # fail 0` |
| 722 GM-163 | 已实现。已在盘损坏原图原样保留，不自动补修 | `src/server/download/admission.js:37` `if (localComplete) return { created: false, reason: 'local_complete' }; return { created: true,`。另读 download/service.js:65、download/occupancy.js:8 | `ok 1 - 722 损坏本地原图不被自动检测/重下/修复，文件原样保留`，`# tests 2 # pass 2 # fail 0` |
| 723 GM-201 | 已实现。相同有效图片任务复用，不同页独立 | `src/server/download/repository.js:82` `findActive(unit) { return ( all(SELECT * FROM download_task WHERE status IN ${ACTIVE} ORDER BY id).find((task) =>`。另读 download/service.js:169 | `ok 1 - 723 重复 POST 返回同一任务且只落一行，不同页各自建任务`，`# tests 3 # pass 3 # fail 0` |
| 724 GM-202 | 待依赖 @B06-M2。服务端单一进度端点，原式控件复用依赖 M2 | `src/server/download/routes.js:17` `path: '/api/download/panel', handler: () => service.panel(), },`。另读 download/panel.js:29 | `ok 1 - 724 下载进度只复用既有可展开面板，不复制第二套进度控件或端点`，`# tests 1 # pass 1 # fail 0` |
| 725 GM-206 | 已实现。自动重试，无立即重试入口 | `src/server/download/runner.js:48` `const retrying = repo.getTask(task.id); if (retrying?.original_ext != null) { const originalPath = withExtension(retrying.orig…`。另读 download/runner.js:54、download/routes.js:5 | `ok 1 - 725 失败后仅由既有自动重试机制再次执行，无立即重试人工入口`，`# tests 1 # pass 1 # fail 0` |
| 726 GM-207 | 已实现。前段等键共享 PASS（Q3_2B downloaded/relPath:null，预览与定位同一 Y 文件）；后段不同版本分别管理 PASS（Q3_2A not_downloaded/present:null，预览、定位均空，旧字节仍在盘） | `src/server/download/occupancy.js:8` `export function freeNameOf({ root, relPath, repo, libraryRepo, fsOps = fs, exceptTaskId = null }) { const requested = String(r…`。另读 download/repository.js:84、download/writer.js:20、db/migrations/025_version_attribution.sql:3 | `ok 3 - 710/726 扫描入库：有原生摘要的站点按实测字节归版，无键 P 版本不冒充当前版`，`# tests 16 # pass 16 # fail 0` |
| 727 GM-235 | 已实现。无单图忽略，DPY 与下载滤镜保留 | `src/server/download/routes.js:5` `return [ { method: 'POST',`。另读 library/download-state.js:3、waterfall/filter.js:21 | `ok 1 - 727 无单图忽略/不感兴趣独立功能，既有下载状态与 DPY 筛选不变`，`# tests 1 # pass 1 # fail 0` |
| 728 GM-279 | 已实现。同图复用，新选择追加。Q3-3 红 task_exists/id=1，绿 created:true/id=2、reason 缺席，taskCount=2，盘上 q3-3-p-original-v1 与 q3-3-p-original-v2 各一 | `src/server/download/repository.js:82` `findActive(unit) { return ( all(SELECT * FROM download_task WHERE status IN ${ACTIVE} ORDER BY id).find((task) =>`。另读 download/version-identity.js:12、db/migrations/023_download_task_content_key.sql:2 | `ok 1 - 728 无内容键换版：在跑旧版 + 新版请求各得自己的任务与文件`，`# tests 5 # pass 5 # fail 0` |
| 729 GM-280 | 已实现。旧完成文件保留，未完重启恢复 | `src/server/download/runner.js:67` `pump(); }, wake: pump,`。另读 download/repository.js:162、download/repository.js:141 | `ok 1 - 729 重启保留成功文件，仅恢复未完成任务`，`# tests 1 # pass 1 # fail 0` |
| 730 GM-281 | 已实现。从头整份传输，成功不重下 | `src/server/download/writer.js:20` `fs.writeFileSync(abs, bytes); return { fileRelPath: path.relative(rootAbs, abs).split(path.sep).join('/'),`。另读 download/repository.js:112 | `ok 1 - 730 失败后重试从头取整份并覆盖残留，成功后不再重下`，`# tests 1 # pass 1 # fail 0` |
| 731 GM-282 | 已实现。网络未恢复留队且有退避，恢复自动完成 | `src/server/download/runner.js:48` `const retrying = repo.getTask(task.id); if (retrying?.original_ext != null) { const originalPath = withExtension(retrying.orig…`。另读 download/runner.js:45 | `ok 1 - 731 断网期间不空转、任务留队，恢复后自动完成`，`# tests 1 # pass 1 # fail 0` |
| 732 GM-284 | 待依赖 @B06-M2。异步取件期间请求已返，服务端状态可查。进度 UI 依赖 M2 | `src/server/download/routes.js:10` `const result = await service.requestCard(body ?? {}); if (!result.created && !result.task) throw badRequest(result.reason); re…`。另读 download/service.js:195、download/read-model.js:8 | `ok 1 - 732 取件未结束时请求已返回，后台继续且可在任意时刻查进度`，`# tests 1 # pass 1 # fail 0` |
| 733 GM-285 | 待依赖 @B06-M2。在办／失败可查，本次完成历史与持久记录分账；依赖 M2 展开面板 | `src/server/download/panel.js:20` `const running = tasks.filter((task) => isActiveStatus(task.status)).map(view); const history = tasks .filter((task) => task.st…`。另读 download/panel.js:22、download/repository.js:168 | `ok 1 - 733 下载与失败保持可见，成功进可展开历史且不删文件，重启只清面板历史`，`# tests 1 # pass 1 # fail 0` |
| 734 GM-286 | 已实现。新入队不超越现有排队项，失败持续自动重试 | `src/server/download/repository.js:69` `return one("SELECT * FROM download_task WHERE status = 'pending' ORDER BY id LIMIT 1") ?? null; }, ensurePath(id, relPath, now…`。另读 download/runner.js:47、download/runner.js:45 | `ok 1 - 734 新图排在旧队列后，前一张完成才逐张按序推进`，`# tests 2 # pass 2 # fail 0` |
| 735 GM-287 | 已实现。完整同图不重复、不复制、不替换；Q3-4 红 taskCount=1、onDisk.length=1，绿两计数均为 2 | `src/server/download/admission.js:37` `if (localComplete) return { created: false, reason: 'local_complete' }; return { created: true,`。另读 download/service.js:84 | `ok 6 - 721/726/735 最新版与首扫归版是两个问题：最新只答当前行，归版只答字节属于哪行`，`# tests 8 # pass 8 # fail 0` |
| 736 GM-299 | 已实现。逐卡状态。Q3-5 在盘旧版但当前未取：not_downloaded，preview/path/bytes 与 reveal/path/bytes 皆 null；版本准入、任务行、归属与读面见 §2、§3 | `src/server/library/download-state.js:3` `export function downloadStateOf(file) { if (file == null) return 'not_downloaded'; if (file.present === 0) return 'deleted';`。另读 waterfall/repository.js:111、web/waterfall/download-badge.js:8 | `ok 6 - 736 盘上只有旧版：卡片保留旧路径展示，预览与下载态都不认旧版`，`# tests 21 # pass 21 # fail 0` |
| 737 GM-316 | 已实现。无暂停／取消，自动恢复、自动重试，完成不重下 | `src/server/download/routes.js:5` `return [ { method: 'POST',`。另读 download/runner.js:67、download/runner.js:47 | `ok 1 - 737 无暂停取消入口；重启恢复未完成任务；失败自动重试；已完成不重下`，`# tests 1 # pass 1 # fail 0` |
| 738 GM-317 | 待依赖 @B06-M2。当前版已删／主动补回，管理历史保留；真实用户重下点击归 M2 | `src/server/library/presence.js:27` `repo.setFilePresent(f.id, present); updates.push({ relPath: f.rel_path, present }); }`。另读 download/routes.js:23、library/download-state.js:5、download/redownload.js:6 | `ok 7 - 710/738 扫描入库可验证当前版被外部删除：归属保留，deleted 且预览定位不回退`，`# tests 15 # pass 15 # fail 0` |
| 739 GM-318 | 待依赖 @B06-M2。run_epoch 仅过滤面板已完成历史，恢复成功计入新轮；展开 UI 依赖 M2 | `src/server/download/panel.js:22` `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch) .map(view); const badge = { running: 0, failed: …`。另读 download/runner.js:67、download/repository.js:168 | `ok 1 - 739 面板历史仅本次运行；重启恢复任务成功后计入本次历史，持久记录与文件不动`，`# tests 1 # pass 1 # fail 0` |
| 1030 G02 | 已实现。用户裁定三站分别命名、Y 旧命名识别与普通改名可往返；见 §3、§5 | `src/server/download/naming.js:15` `export function downloadFileName({ source, sourcePid, pageIndex, artistName, tags = [], ext }) { const artist = toFolderName(S…`。另读 library/naming.js:31、library/naming.js:139 | `ok 1 - 1030 正式 Y 名取所选站方响应标签而非卡片旧展示元数据`，`# tests 17 # pass 17 # fail 0` |
| 1031 G03 | 已实现。自动重试无上限，成功后跳过，无手动暂停 | `src/server/download/runner.js:47` `schedule(() => { const retrying = repo.getTask(task.id); if (retrying?.original_ext != null) {`。另读 download/runner.js:45、download/repository.js:141 | `ok 1 - 1031 失败无限自动重试，成功后不重下，且无暂停取消入口`，`# tests 1 # pass 1 # fail 0` |
| 1066 DL-01 | 已实现。按正式源优先，32MiB 仅触发优先选择，实得像素／体积证伪回落，落盘及 lossy 读面见 §3 | `src/server/download/source-selection.js:35` `export function selectDownloadVersion({ candidates = [], url, ext = null, originalSize = null } = {}) { const options = (Array…`。另读 download/source-selection.js:63、download/transfer.js:21、download/writer.js:29、download/size-admission.js:32、download/repository.js:117、db/migrations/026_download_task_expected_size.sql:3 | `ok 1 - 1066 替代小版实得尺寸与承诺不符：不完成、不登记本地文件`，`# tests 19 # pass 19 # fail 0` |
| 1070 RUN-04 | 已实现。未完任务续办、失败重试，无暂停取消 | `src/server/download/runner.js:67` `pump(); }, wake: pump,`。另读 download/runner.js:47、download/repository.js:162 | `ok 1 - 1070 未完成与失败任务重启后恢复，已完成不重下，且无暂停取消入口`，`# tests 1 # pass 1 # fail 0` |

**R14-1 PASS。** 36 行逐条按当轮裁定判定，已实现 28 行、待依赖 8 行的账目与 M1 交付相符。708 用真实展示卡 ID 经正式域补证（§3），716 另用完整可解码的两种原始图像实证（§5）。格式重复判定列入 R14-8，不影响 716 的字节与命名功能实证。

## 2 Q3-1 至 Q3-6 独立复现

命令 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/<文件>` 每条实跑两侧。红侧清除 `B06_PROBE_ROOT` 走默认 r9 隔离树，绿侧设为工作树。下表全部红侧 exit=1、绿侧 exit=0，TAP 在 `D:/tmp/b06-m1/second-r18/{r9,current}-<文件>.tap`。

| 条目及文件 | 判定对象和反例 | 红侧摘录 | 绿侧摘录／判定 |
|---|---|---|---|
| Q3-1 `q3-1-721-same-path-keyless.test.mjs` | 两行 contentKey=NULL，v1 原图在盘，新尺寸 v2 再请求。以跳过、并任务或文件字节错误为红。 | `first:1,second:{created:false,reason:"local_complete"},taskCount:1,secondBytes:null` | `first:1,second:{created:true,id:2},taskCount:2,secondBytes:"q3-1-p-original-v2"`，两件 `910 p0 画师甲.jpg`／`910 p0 画师甲-1.jpg`。PASS |
| Q3-2 `q3-2-726-gm207-version-obligations.test.mjs` | A 后段只落旧无键 P，B 前段等键 Y→P。各查卡片、预览、定位。 | A `downloaded,present:1`，预览／定位供旧 P 文件。B `downloaded,present:1,relPath:null`，两端都供 `画师甲/302 画师甲.jpg`。 | 前段 `downloaded,present:1,relPath:null`，两端均供 Y 路径，盘上 `q3-2-shared`。后段 `not_downloaded,present:null,owned:null,preview:null,reveal:null`，旧字节 `q3-2-old-original` 仍在盘。各 PASS |
| Q3-3 `q3-3-728-inflight-keyless.test.mjs` | 卡住 v1 transfer 后进入 v2，请求后判队列和两件字节。 | `first:1,second:{created:false,reason:"task_exists",id:1}` | `first:1,second:{created:true,id:2}`，无 reason 返回，`taskCount:2`，两件 `q3-3-p-original-v1`／`q3-3-p-original-v2`。PASS |
| Q3-4 `q3-4-735-local-complete-counts.test.mjs` | 用生产准入函数创建新版，核两种计数。 | `result:"versioned",versionIds:[2]`，`created:false,reason:"local_complete",taskCount:1`，在盘 1。 | `result:"versioned",versionIds:[2]`，`created:true,id:2,taskCount:2`，在盘 2。PASS |
| Q3-5 `q3-5-736-read-end-bytes.test.mjs` | v1 实际下载、v2 准入且未下载，三读面与真实字节。 | `downloaded`，预览及定位都是 `画师甲/910 p0 画师甲.jpg`，均读到 `q3-5-p-original-1800x800`。 | `not_downloaded,preview:null,previewBytes:null,reveal:null,revealBytes:null`。PASS |
| Q3-6 `q3-6-public-surface-recovery-stop.test.mjs` | 实例返回键加对象级读者追踪。 | waterfall.recovery `true/0/2/TEST_ONLY/ZERO_READER`，download.stop `true/0/1/TEST_ONLY/ZERO_READER`。 | waterfall.recovery `false/0/1/ABSENT`，download.stop `false/0/0/ABSENT`（present／prodReaders／testReaders／verdict）。余下 1 处断言键缺席。PASS |

## 3 候选差异与消费链（R14-2、R14-4、R14-5）


**R14-2 PASS。** `python -B D:/tmp/b06-m1/second-r18/i1.py` 独立重算基线与当前字节差，并对 r9 哈希一致的隔离文件用 `git -c core.autocrlf=false diff --no-index --no-ext-diff --no-color -U0` 校验改动段。实际 `MANIFEST 848 7e928bd8ec7cd895de3601f6c8ed5fa4fedf8e193375bafaa512a56439c61c3d; ACTUAL 121 DECLARED 121 HUNKS 363; UNDECLARED [] EXTRA [] HUNK_FIELD_ERRORS []; added 26 modified 95 deleted 0`。r9 两份账目缺隔离明文，基线哈希和字节值均在清单内，当前两份整件均已申报。明细 `change-list.tsv`。

**R14-4 PASS。** `python -B D:/tmp/b06-m1/second-r18/consumers.py` 从实际字节差集复算直接 import 边，`changed 121 direct_edges 261 src_edges 157 prod_callers 44`，其中 44 是生产调用边数。逐边给调用位置与定向断言候选，见 `consumer-map.json`。142 件 unit／integration 定向文件分 15 组实跑，共 379 pass/0 fail，15 次 exit=0。精确命令、分组与输出为 `consumer-runs.json`、`consumer-*.tap`。三个 Playwright 夹具的直接边回读签名，以库、版本、瀑布流的定向同形装配覆盖相应接口。
- 隐式迁移消费、本地进程启动、真实抓取装配和 K2 另外实跑 `node --test --test-reporter=tap D:/tmp/b06-m1/evidence-r28/migrations.test.mjs D:/tmp/b06-m1/second-r16/crawl-caller.test.mjs D:/tmp/b06-m1/evidence-r28/k2-current-shape.test.mjs tests/integration/crawl/ui-prefs-restart.test.js tests/integration/server/drive-single-holder.test.js`，6 pass/0 fail。`download_task` 读到 `version_id,expected_width,expected_height,original_url`，生产抓取装配写入 `p0/1800x800,p1/2000x900,status:done`，K2 服务端与前端均为 PID 222。
- 708 直接补证 `node --test --test-reporter=tap D:/tmp/b06-m1/second-r18/real-card.test.mjs`，真实瀑布流域、正式下载域和正式路由以临时 SQLite、回环端口、注入的 Y 客户端装配。实得 `displayedIds:[1,2],before:0,missing:400,missedCount:0,http:200,created:true,calls:["id:911"],rows:[[1,"Audit/yande.re 911 scene.png"]]`，exit=0。使用真实 GET 返回的 workId 补核了仓内 708 用例的硬编码请求。

**R14-5 PASS（按本轮裁定边界）。** P 无键版本经 `platform/works/versions.js:10,67,85` 投影，生产 `download/domain.js:54,56,63` 未传截断参数，测试夹具 `_fixture.js:75–76` 同签名。Q3-1 至 Q3-5 复查支持范围内的任务去重、文件归属与实际字节。落库链由 `download/service.js:171–190` 到 `download/worker.js:42–50` 及 `library/repository.js:67–93`；`waterfall/repository.js:47,103,134,155` 同一选档供卡片下载态、预览和定位；`download/redownload.js:4–8` 回到同一 requestCard，738 定向 15 pass/0 fail。另跑有正式 P 响应尺寸匹配、普通 Y 解析改名、同名占用单点的 4 个文件，6 pass/0 fail（`normal-boundaries.tap`）。状态、尺寸、扩展名、版本和路径均有对应读端断言。
- r17 的 Y 等键原图已在盘、同时提供合格小版场景按用户裁定排除阻断。上面各常态输出及标准 Q3 的红绿仍按共用清单独立判。

## 4 历史红绿与用户裁定（R14-3）


**R14-3 PASS。** 本席重跑 `node D:/tmp/b06-m1/evidence-r28/i2-run.cjs`，脚本逐组调用定向 `node --test --test-reporter=tap`。实际组内 pass/fail 为 A1(2/0)、A2(5/0)、A3(9/0)、A4(5/0)、A5(2/0)、R4-1(1/0)、R4-2/K2(15/0)、N1(6/0)、N2(3/0)、N3(3/0)、K1(4/0)、K3(5/0)、K4(8/0)、K5(3/0)。所有命令 exit=0，`I2_GROUPS_BAD=0`。A2 原探针另跑 4/0。K2 同源两行反证见 §3。R4-3 的 `rg -n 'WATERFALL_(THEME|COLUMNS|ANCHOR|HOTKEYS)' src tests` 实际 12 个命中均在 `ui-pref-catalog.js:8,10,12,13,16,18,20,21,37,42,55,59`。

- A1 原 `node --test --test-reporter=tap D:/tmp/b06-m1/review-r14/replay-A1.mjs` 实际 0/1，`Cannot read properties of undefined (reading 'id')`。原探针同步解构异步夹具调用。本席在临时副本加唯一一处 `await`，同命令换 `D:/tmp/b06-m1/second-r18/replay-A1-await.mjs`，实际 1/0。同一任务 1 第一次 `failed,attempts:1,active:0,queued:1,temps:0,final:false`，事件 `closed,ENOENT,discarded`。重试 `completed,attempts:1,queued:0,temps:0,equal:true,transfers:2`。共用清单要求验证 A1 历史行为，适配仅恢复异步等待，保留原断言。
- r8 seq 696，`node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs` 切换 `B06_PROBE_ROOT`。旧 r8 0/1，`previewPath:"X/910 X-1.png",target:"X/910 X.png",exists:false`。当前 1/0，卡片、预览与定位同为 `X/910 X-1.png`，`exists:true,spawn:["explorer","/select,",true]`。
- r8 共灭，原 `boundaries.mjs` 仅换目标根后，在隔离副本执行 `node D:/tmp/b06-m1/second-r18/boundaries-current.mjs`。select 变异 identity 1/5、recovery 2/1、candidate 5/0。recovery 变异 identity 6/0、recovery 0/3。angle 变异 angle 0/2、navigation 6/0。navigation 变异 angle 2/0、navigation 5/1。四处 `RESTORED=true`。select 关掉的是选档，recovery 套件的一条经卡片选档，剩余独立恢复断言通过。原始输出 `boundaries.tap`。
- Y 同号去重与标记标签并发改名、P 双无键同尺寸并发换版、扩展名大小写别名、r17 Y 合格小版组合按 2026-11-26 明示裁定执行；普通换版和普通命名取证见 §3。

## 5 模块边界与生产公开面（R14-6、R14-8）


**R14-6 PASS。** 本席执行 `node tools/export-contract.mjs --out D:/tmp/b06-m1/second-r18/contract.json --seqs 708-739,1030,1031,1066,1070`，实际 `SNAPSHOT modules=306 seq=74/36 missing=0 state=4`。快照只作索引。以 `python -B D:/tmp/b06-m1/second-r18/modules.py` 定位真实导出与调用方，逐模块回读，详见 `module-calls.txt`、`consumer-map.json`。依赖沿正式组合根、服务、领域纯函数或仓储接口向下，跨模块消费为导出签名与回调，未见新增私有成员引用。领域断言可脱离 UI。每个改动模块的共灭结果如下。

| 模块 | 移除职责后共灭的输出及生产消费 |
|---|---|
| download/admission | 下载决策 created/reason/unit，service 唯一生产点 `:171`。其中重复判定详见下。 |
| download/card-resolver | 正式来源卡片对应 URL、站方附带事实及版本候选，domain 注入给 service。 |
| download/domain | 下载生产组合实例的 request、start、画师清理、面板、历史及重下签名，wiring/download-domain → main 和路由消费。 |
| download/naming | 站点文件名、扩展名、后缀和可用名的纯格式输出，admission、occupancy、runner、service、source-selection 消费。 |
| download/occupancy | 动态占用后的可用路径，service 准入及 worker 回落共用。 |
| download/panel | 当轮面板在办、历史与计数投影，read-model 消费。 |
| download/repository | 任务读写、生命周期与持久历史，domain 装配到 service、runner、occupancy、read-model。 |
| download/runner | 任务调度的 start/wake，worker 装配，启动与请求注入消费。 |
| download/service | 任务请求与画师清理命令，domain 装配给正式请求、重下和目录移除调用。 |
| download/size-admission | 取件后文件或字节的图像完整性和尺寸结果，domain 注入 worker 与流传输。 |
| download/source-selection | 正式源内候选选择，service 消费所选 URL、扩展名、尺寸、体积及流式旗标。 |
| download/version-identity | 版本、内容身份比较，service 核已在盘和 repository 查已在办。 |
| download/worker | 默认下载执行器组合，domain 消费 start、wake 和落地归属回调。 |
| library/directory | 库目录枚举，scanner 与 renamer 共用。 |
| library/naming | 库名字构造、拆解与改写，供归属、下载、扫描、改名与瀑布流选档。 |
| library/renamer | 改名执行及其重试、撤销控制，library/routes 装配给改名调用及库移除协作。 |
| library/repository | 目录和文件归属持久接口，库服务装配，供扫描、存在性、改名、下载、读面。 |
| library/routes | 图库服务与 HTTP 入口装配，main 和 http/routes 消费。 |
| library/scanner | 库扫描与扫描归属更新，library/routes 组装。 |
| platform/works/admission | 作品来源准入和版本写事件，works/backfill、wiring/crawl-engine 消费。 |
| platform/works/versions | 版本行读写、行投影、当前行和归属查询，供作品准入、下载、图库、瀑布流与主组合根。 |
| waterfall/domain | 瀑布流实例及读面组合，main 消费其公开入口。 |
| waterfall/page-dates | 页日期事实，waterfall/domain 组装供排序等日期消费者。 |
| waterfall/page-identity | 已准入页身份输出，给 waterfall 仓储、页日期。 |
| waterfall/repository | 同一卡本地文件的读模型，下载态、预览、定位的选档输出一起失效；waterfall/domain 装配。 |
| main；025/026/027 SQL | 主应用组合接入及相应数据库结构增量；真实主进程及迁移命令见 §3。 |

组合方面，由字节基线比较得 `NEW_EXTENDS []`，存量 `rename-undo.js` 的 Error 子类未变化。状态方面，四登记与代码一致：`main.js:52` 的 library/authorization/recordFetcher/portObserver 由组合根 `:182,155,142,263` 单次赋值，平台客户端缓存由 `:95–105` 读写；`artist-focus.js:4` 的监听集合由画师面板注册／卸载，requestArtistFocus 读；`rotation-model.js:15` 的 angles 由 rotate90/resetAngle 更新，rotationOf 读取；`tag-cn.js:8` 的 map 由 ensureTags 更新、translate 读取。新值为调用局部或装配实例内状态。按钩子 `LIMIT=20000` 和代码后缀扫描，`OVERSIZE []`，未筛后缀的两张既存 JSON 数据表超 20 KB，属钩子未覆盖的资源。

**模块边界 M PASS。** 重跑 `node --test --test-reporter=tap D:/tmp/b06-m1/second-r18/naming-co-death.test.mjs`，2 pass/0 fail。独立隔离变异 `node D:/tmp/b06-m1/second-r18/naming-controls.mjs`：阻断占用查询，纯格式仍输出 `named:"910 p0 Probe.png",extension:"jpg",selected:"jpg"`，1/0；阻断站点纯文件名构造，占用仍输出 `Probe/arbitrary-1.jpg`，1/0。两处 `M_RESTORED … true`。`occupancy.js:8–34` 采集 I/O，`naming.js:15–55` 纯计算，service 与 worker 共用同一占用入口。

**指定生产接口清理 PASS。** 本席 `rg -n 'explicitClick|convertTo|maxId|explicit_click_required|format_conversion_not_allowed|requestVersionId' src tests`，exit=1、0 命中。用 `node --test --test-reporter=tap D:/tmp/b06-m1/second-r18/public-options-absent.test.mjs` 加只在测试输入上的读取观察器，r17 隔离树和当前树各跑一次：

| 对象 | r17 实际输出 | 当前实际输出 |
|---|---|---|
| explicitClick/convertTo | `reads:["explicitClick","convertTo","convertTo"],direct:["explicit_click_required","format_conversion_not_allowed"],activeInputFlags:["explicitClick"]` | `reads:[],direct:[true,true],activeInputFlags:[]`，正式 requestCard 建 PNG，`target:"Audit/yande.re 911.png"` |
| maxId | `reads:["maxId","maxId"],head:null,response:null,expected:2` | `reads:[],head:2,response:2,expected:2` |
| 汇总 | exit=1，0 pass/2 fail | exit=0，2 pass/0 fail |

Q3-6 的 recovery、stop 已从实例消失。service 的 requestCard/abortForArtist、worker 和 runner 的 start/wake 均有真实调用链，见 §3 与 `module-calls.txt`。`node tools/verify-readers.mjs` 实得 `PASS ZERO-READER keys=1362`。同一工具列出的 `createVersions.getVersion` 是 r9 已有的工作版本读接口（seq 601），实现、出口及测试用途在 r18 未改，列为存量观察。

### R14-8 FAIL · 716 的重复格式判定只由测试拼接输入触发

`download/service.js:122–123` 只接受能从 URL 解析出的非空扩展名。其唯一生产调用先在 `:155–167` 用 `selectDownloadVersion` 选择实际扩展名，并把**同一个** `version.ext` 一次赋给 `selected.ext`、一次交由 `withExtension` 生成新路径，再在 `:171` 交给纯准入。未知大小、原版、合格替代、原版流式的分支均沿用上游非空扩展名或选择该 URL 的末段。末段解析、路径回写都转小写，合法扩展名不会在回写后变为另一个扩展名。因此 `download/admission.js:19–22` 的 `extOf(input.targetRelPath) !== ext` 在这条已对齐路径上是重复判定。T15 新写的 `716-original-format.test.js:36–41` 直接拼出 `ext:'png'` 配 `.webp`，正是绕开对齐步骤才能取得的反态。

- 独立受控反证只在副本把 `format_mismatch` 的返回改为 `throw Error('R18 format guard reached')`。9 个定向文件包含 708 正式请求、712 批量负例、1030 命名、1066 原版／替代版选源、716。实得 `# tests 23 # pass 22 # fail 1`，唯一试件在上述直接构造 `admitDownload` 输入时抛出。副本与生产源码比对 `RESTORED=True`，见 `format-guard-control.tap`。
- 另行用真实可解码 PNG/WebP 经正式 POST、执行器、完整验图、写盘与持久历史运行 `node --test --test-reporter=tap D:/tmp/b06-m1/second-r18/original-formats-live.test.mjs`，1 pass/0 fail。实得 `statuses:["completed","completed"],pngBytes:6421,webpBytes:2648,equals:[true,true],history:["png","webp"]`，文件分别为 `144510338 p0 画师甲.png` 与 `yande.re 144510339.webp`。这是 716 原格式行为的通过证据。阻断依据是最高要求第 4 项的上游不变量重复校验，以及 R14-8 的不可达分支。

## 6 根因归并（R14-7）


**R14-7 PASS。** r17 根因 1 依用户裁定免于阻断。r17 根因 2 点名的三处选项已实质删除，r17 隔离树到当前工作树的读观察器从 0 pass/2 fail 转为 2 pass/0 fail，见 §5。T15 同时把 seq 716 的失败断言改挂到另一条正式调用不可达的判断，R14-8 仍有一个阻断。

| 唯一事实 | 影响 seq 与实测位置 | 删除自检及整改作用 |
|---|---|---|
| 正式下载单位的扩展名与路径尾段由同一个选版扩展名给定 | seq 716，联动 1066 的替代版扩展名回写。`service.js:122–123,155–171`、`download/naming.js:26–33` 已给定，`admission.js:19–22` 重验；仅 `716-original-format.test.js:36–41` 以两份不一致的值直接喂给下游。 | §5 隔离副本令该守卫一旦命中即抛出，正式路由及选版相关定向断言 22 绿，只有构造不一致输入的 716 试件红。T15 删除旧的真实死入参，但其替代断言仍依赖正式路径构造不出的反态。对真实格式的完整验图、原字节和历史保持另有通过证据。 |

用户暂停一审，本轮直接交二审，不以 r31 作同期结论，也不以历史通过免验。

## 7 总判


| 共用判据 | 判定 | 本轮依据 |
|---|---|---|
| Q3-1 | PASS | 双无键换版，本轮得到两件及 v2 字节。 |
| Q3-2 | PASS | 等键共享与不同版本分别管理独立通过。 |
| Q3-3 | PASS | 进行中的旧任务不吞掉新版任务，盘上两版字节各一。 |
| Q3-4 | PASS | 正式准入新版后任务、盘上文件均为 2。 |
| Q3-5 | PASS | 卡片当前未下载，预览、定位均未提供旧字节。 |
| Q3-6 | PASS | recovery 与 stop 两对象级生产返回键均缺席，各有基线红态。 |
| R14-1 | PASS | 36 行原件、账目及执行证据对账，待依赖 8 行归属可查。 |
| R14-2 | PASS | 121 件申报与实际差异一致，363 段覆盖。 |
| R14-3 | PASS | A、R4、N、K 与 r8 两组实跑；A1 原探针仍需异步调用适配，业务断言绿。 |
| R14-4 | PASS | 直接边针对性重跑，379 pass/0 fail，另跑生产装配补证。 |
| R14-5 | PASS | 支持范围内的版本、路径、读面及字节联动通过。 |
| R14-6 | PASS | 四子条逐项复核；命名与占用分离，两侧隔离反证通过，代码超体积 0。 |
| R14-7 | PASS | 一项当前阻断按唯一事实归并；暂停一审按明示裁定记账。 |
| R14-8 | FAIL | 指定三参数已清；716 仍含重复格式判定，仅纯测试输入触发其拒绝分支。 |

最高要求逐项为 ① 功能完整 PASS、② 模块化 PASS、③ 禁止补丁套补丁 PASS、④ 禁止给不存在的东西加判定 FAIL、⑤ 修改空间 PASS。共用清单 13 PASS／1 FAIL，单项结构阻断。R14-8 的证据为 §5 的正式调用链和隔离反证。

`python -B D:/tmp/b06-m1/second-r18/recheck.py` 实得 `SAME_MANIFEST True FILES 848 SHA256 7e928bd8ec7cd895de3601f6c8ed5fa4fedf8e193375bafaa512a56439c61c3d`。共用清单 SHA-256 `897c3d54d0a759680aa1e47773bdf01cca41c006f751c8f0166ee75e9c5f02fb`。只在授权报告及临时目录落盘。候选源码、用例、账目指纹一致。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M1_BUILD_REVIEW_SECOND_R18: PASS 13 / FAIL 1
