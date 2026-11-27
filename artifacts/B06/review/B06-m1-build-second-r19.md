SECOND_REVIEW_FULL: PASS/0

# B06 M1 施工二审 r19

## 0 派单越界检查与候选范围

派单越界检查：无。范围块列出 36 条 seq，写入范围由本席唯一报告路径及临时探针授权限定。派单所引共用清单规定取证，历轮报告定位已知问题，本轮一审暂停。

## 1 逐 seq 判定（R14-1）
实跑 `python -B D:/tmp/b06-m1/second-r19/rows.py`。每行的实际命令为 `node --test --test-reporter=tap <CSV test 列全部路径>`，路径组见同目录 `rows.json`，原始输出见 `row-<seq>.tap`。下表保留每行实际 TAP 摘录和 loc 回读。36 行与原件 JSON 对齐，36 次定向命令 exit=0，69 个不同文件，101 处 loc 回读，CSV／fill 五字段差异 0。28 已实现、8 待依赖。待依赖各行指向 B06 M2 的前端点击或进度 UI，生产点击接缝见 `WaterfallPage.vue:362`，TopBar 进度占位见 `TopBar.vue:148`。终局矩阵由项目第二段统一判定。

| seq／规则 | 状态及义务判定 | loc 回读摘录 | 实跑 TAP |
|---|---|---|---|
| 708 GM-022 | 待依赖 @B06-M2。显式单卡请求及禁止浏览自动落盘。点击接线依赖 M2 | `src/server/download/admission.js:12` `export function admitDownload(input, { localComplete = false } = {}) { // 批量请求的拒绝唯一在 service.requestCard 请求面（本函数收到的一律是单张已解析单位）…`。另读 download/service.js:195、download/routes.js:10 | `ok 1 - 708 卡片载荷直建任务，Y 站命名取 sourcePid 而非内部 workId`，`# tests 5 # pass 5 # fail 0` |
| 709 GM-023 | 已实现。相似簇只落所点成员 | `src/server/download/admission.js:12` `export function admitDownload(input, { localComplete = false } = {}) { // 批量请求的拒绝唯一在 service.requestCard 请求面（本函数收到的一律是单张已解析单位）…`。另读 download/service.js:173 | `ok 1 - 709 相似簇请求只落选中成员，其余簇成员不建立任务`，`# tests 1 # pass 1 # fail 0` |
| 710 GM-024 | 已实现。同图在盘跳过，保留下载态 | `src/server/download/service.js:84` `function localCompleteOf(unit) { const root = rootOf(); if (unit.contentKey != null) {`。另读 download/admission.js:30 | `ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留`，`# tests 6 # pass 6 # fail 0` |
| 711 GM-028 | 已实现。页独立，page_index 入任务行 | `src/server/download/repository.js:36` `(artist_id, work_id, page_index, url, ext, target_rel_path, content_key, version_id, expected_width, expected_height, original…`。另读 download/service.js:140、download/repository.js:42、download/repository.js:47 | `ok 1 - 711 多页作品只落被点页，其他页不建任务`，`# tests 1 # pass 1 # fail 0` |
| 712 GM-054 | 已实现。批量负例 400 且零落任务，单张成功 | `src/server/download/service.js:197` `if (Array.isArray(card.items)) return { created: false, reason: 'batch_not_supported' }; const snapshot = versionIdOf({ workId…`。另读 download/routes.js:10 | `ok 1 - 712 POST 批量请求返回 400 且不落任务，单张点击建立任务`，`# tests 2 # pass 2 # fail 0` |
| 713 GM-055 | 已实现。两件独立任务可同时运行 | `src/server/download/runner.js:22` `const task = repo.nextPending(); if (!task) break; if (task.run_epoch != null && Number(task.run_epoch) !== Number(runEpoch)) …`。另读 download/runner.js:21 | `ok 1 - 713 进行中仍可建第二个独立任务，两条同时运行`，`# tests 1 # pass 1 # fail 0` |
| 714 GM-056 | 已实现。失败持续自动重试且无手动暂停／取消 | `src/server/download/runner.js:47` `schedule(() => { const retrying = repo.getTask(task.id); if (retrying?.original_ext != null) {`。另读 download/runner.js:45 | `ok 1 - 714 失败自动重试且无暂停/取消公开面`，`# tests 1 # pass 1 # fail 0` |
| 715 GM-057 | 已实现。启动恢复未完成任务 | `src/server/download/runner.js:65` `started = true; repo.resumeUnfinished(clock(), runEpoch); pump();`。另读 download/runner.js:64 | `ok 1 - 715 重启后未完成（pending/running）任务自动恢复并完成`，`# tests 1 # pass 1 # fail 0` |
| 716 GM-066 | 已实现。源字节原样落盘，正常文件扩展名保持，原样保留任务行及管理历史格式 | `src/server/download/admission.js:15` `const ext = String(input.ext ?? '').toLowerCase(); const source = downloadSourceOf(input.url); const artistName = folderOf(inp…`。另读 download/writer.js:20 | `ok 1 - 716 正式请求落盘字节与来源一致、扩展名与历史读面保持原格式`，`# tests 3 # pass 3 # fail 0` |
| 717 GM-077 | 待依赖 @B06-M2。服务端角标、失败留队，展开面板依赖 M2 | `src/server/download/panel.js:20` `const running = tasks.filter((task) => isActiveStatus(task.status)).map(view); const history = tasks .filter((task) => task.st…`。另读 download/panel.js:24、download/read-model.js:8 | `ok 1 - 717 进度面板带角标、可展开，失败任务保留并自动重试`，`# tests 1 # pass 1 # fail 0` |
| 718 GM-078 | 待依赖 @B06-M2。运行、本次完成与持久历史分账，展开面板依赖 M2 | `src/server/download/panel.js:22` `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch) .map(view); const badge = { running: 0, failed: …`。另读 download/panel.js:23、download/repository.js:168 | `ok 1 - 718 完成后移出运行面板、本次运行历史可见，重启后面板不续列但管理历史仍在`，`# tests 1 # pass 1 # fail 0` |
| 719 GM-088 | 已实现。画师目录移除接两域终止，其余画师与已完成任务不受影响 | `src/server/library/removal.js:20` `if (download) cleanups.push((artistId) => download.abortForArtist(artistId)); if (crawl) cleanups.push((artistId) => crawl.abo…`。另读 download/repository.js:155 | `ok 1 - 719 抓取域终止该画师未完成任务，其他画师与已完成任务不受影响`，`# tests 4 # pass 4 # fail 0` |
| 720 GM-089 | 已实现。实得宽高闸，错误尺寸重试；原选口径宽≥1700且高≥770 | `src/server/download/size-admission.js:14` `if (!Number.isInteger(width) \|\| !Number.isInteger(height) \|\| width < 1700 \|\| height < 770) { throw new Error(download_size_re…`。另读 download/runner.js:47 | `ok 1 - 720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成`，`# tests 3 # pass 3 # fail 0` |
| 721 GM-141 | 已实现。同版原图跳过。Q3-1 红（默认 r9）及绿（B06_PROBE_ROOT=工作树）均实跑 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs`。红 `local_complete,taskCount:1,onDisk:1,secondBytes:null`，绿 `created:true,id:2,taskCount:2,onDisk:2,secondBytes:q3-1-p-original-v2` | `src/server/download/service.js:84` `function localCompleteOf(unit) { const root = rootOf(); if (unit.contentKey != null) {`。另读 download/service.js:102、download/service.js:198 | `ok 2 - 710/721 扫描入库无内容键 P 版本：字节无法验证归版，不冒充当前版`，`# tests 9 # pass 9 # fail 0` |
| 722 GM-163 | 已实现。已在盘损坏原图原样保留，不自动补修 | `src/server/download/admission.js:30` `if (localComplete) return { created: false, reason: 'local_complete' }; return { created: true,`。另读 download/service.js:65、download/occupancy.js:8 | `ok 1 - 722 损坏本地原图不被自动检测/重下/修复，文件原样保留`，`# tests 2 # pass 2 # fail 0` |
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
| 735 GM-287 | 已实现。完整同图不重复、不复制、不替换；Q3-4 红 taskCount=1、onDisk.length=1，绿两计数均为 2 | `src/server/download/admission.js:30` `if (localComplete) return { created: false, reason: 'local_complete' }; return { created: true,`。另读 download/service.js:84 | `ok 6 - 721/726/735 最新版与首扫归版是两个问题：最新只答当前行，归版只答字节属于哪行`，`# tests 8 # pass 8 # fail 0` |
| 736 GM-299 | 已实现。逐卡状态。Q3-5 在盘旧版但当前未取：not_downloaded，preview/path/bytes 与 reveal/path/bytes 皆 null；版本准入、任务行、归属与读面见 §2、§3 | `src/server/library/download-state.js:3` `export function downloadStateOf(file) { if (file == null) return 'not_downloaded'; if (file.present === 0) return 'deleted';`。另读 waterfall/repository.js:111、web/waterfall/download-badge.js:8 | `ok 6 - 736 盘上只有旧版：卡片保留旧路径展示，预览与下载态都不认旧版`，`# tests 21 # pass 21 # fail 0` |
| 737 GM-316 | 已实现。无暂停／取消，自动恢复、自动重试，完成不重下 | `src/server/download/routes.js:5` `return [ { method: 'POST',`。另读 download/runner.js:67、download/runner.js:47 | `ok 1 - 737 无暂停取消入口；重启恢复未完成任务；失败自动重试；已完成不重下`，`# tests 1 # pass 1 # fail 0` |
| 738 GM-317 | 待依赖 @B06-M2。当前版已删／主动补回，管理历史保留；真实用户重下点击归 M2 | `src/server/library/presence.js:27` `repo.setFilePresent(f.id, present); updates.push({ relPath: f.rel_path, present }); }`。另读 download/routes.js:23、library/download-state.js:5、download/redownload.js:6 | `ok 7 - 710/738 扫描入库可验证当前版被外部删除：归属保留，deleted 且预览定位不回退`，`# tests 15 # pass 15 # fail 0` |
| 739 GM-318 | 待依赖 @B06-M2。run_epoch 仅过滤面板已完成历史，恢复成功计入新轮；展开 UI 依赖 M2 | `src/server/download/panel.js:22` `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch) .map(view); const badge = { running: 0, failed: …`。另读 download/runner.js:67、download/repository.js:168 | `ok 1 - 739 面板历史仅本次运行；重启恢复任务成功后计入本次历史，持久记录与文件不动`，`# tests 1 # pass 1 # fail 0` |
| 1030 G02 | 已实现。用户裁定三站分别命名、Y 旧命名识别与普通改名可往返；见 §3、§5 | `src/server/download/naming.js:15` `export function downloadFileName({ source, sourcePid, pageIndex, artistName, tags = [], ext }) { const artist = toFolderName(S…`。另读 library/naming.js:31、library/naming.js:139 | `ok 1 - 1030 正式 Y 名取所选站方响应标签而非卡片旧展示元数据`，`# tests 17 # pass 17 # fail 0` |
| 1031 G03 | 已实现。自动重试无上限，成功后跳过，无手动暂停 | `src/server/download/runner.js:47` `schedule(() => { const retrying = repo.getTask(task.id); if (retrying?.original_ext != null) {`。另读 download/runner.js:45、download/repository.js:141 | `ok 1 - 1031 失败无限自动重试，成功后不重下，且无暂停取消入口`，`# tests 1 # pass 1 # fail 0` |
| 1066 DL-01 | 已实现。按正式源优先，32MiB 仅触发优先选择，实得像素／体积证伪回落，落盘及 lossy 读面见 §3 | `src/server/download/source-selection.js:35` `export function selectDownloadVersion({ candidates = [], url, ext = null, originalSize = null } = {}) { const options = (Array…`。另读 download/source-selection.js:63、download/transfer.js:21、download/writer.js:29、download/size-admission.js:32、download/repository.js:117、db/migrations/026_download_task_expected_size.sql:3 | `ok 1 - 1066 替代小版实得尺寸与承诺不符：不完成、不登记本地文件`，`# tests 19 # pass 19 # fail 0` |
| 1070 RUN-04 | 已实现。未完任务续办、失败重试，无暂停取消 | `src/server/download/runner.js:67` `pump(); }, wake: pump,`。另读 download/runner.js:47、download/repository.js:162 | `ok 1 - 1070 未完成与失败任务重启后恢复，已完成不重下，且无暂停取消入口`，`# tests 1 # pass 1 # fail 0` |

**R14-1 PASS。** 28 行已实现、8 行待依赖。待依赖均归 B06 M2，端点与后台行为按上表逐项成立。716 的命名及原始格式有 §5 的真实图像证据，账目备注「格式转换被拒」按原件准确理解为保持原格式、不作转换。

## 2 Q3 六项独立复现

命令 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/<文件>` 每条实跑两侧。红侧清除 `B06_PROBE_ROOT` 走默认 r9 隔离树，绿侧设为工作树。下表全部红侧 exit=1、绿侧 exit=0，TAP 在 `D:/tmp/b06-m1/second-r19/{r9,current}-<文件>.tap`。

| 条目及文件 | 判定对象和反例 | 红侧摘录 | 绿侧摘录／判定 |
|---|---|---|---|
| Q3-1 `q3-1-721-same-path-keyless.test.mjs` | 两行 contentKey=NULL，v1 原图在盘，新尺寸 v2 再请求。以跳过、并任务或文件字节错误为红。 | `first:1,second:{created:false,reason:"local_complete"},taskCount:1,secondBytes:null` | `first:1,second:{created:true,id:2},taskCount:2,secondBytes:"q3-1-p-original-v2"`，两件 `910 p0 画师甲.jpg`／`910 p0 画师甲-1.jpg`。PASS |
| Q3-2 `q3-2-726-gm207-version-obligations.test.mjs` | A 后段只落旧无键 P，B 前段等键 Y→P。各查卡片、预览、定位。 | A `downloaded,present:1`，预览／定位供旧 P 文件。B `downloaded,present:1,relPath:null`，两端都供 `画师甲/302 画师甲.jpg`。 | 前段 `downloaded,present:1,relPath:null`，两端均供 Y 路径，盘上 `q3-2-shared`。后段 `not_downloaded,present:null,owned:null,preview:null,reveal:null`，旧字节 `q3-2-old-original` 仍在盘。各 PASS |
| Q3-3 `q3-3-728-inflight-keyless.test.mjs` | 卡住 v1 transfer 后进入 v2，请求后判队列和两件字节。 | `first:1,second:{created:false,reason:"task_exists",id:1}` | `first:1,second:{created:true,id:2}`，无 reason 返回，`taskCount:2`，两件 `q3-3-p-original-v1`／`q3-3-p-original-v2`。PASS |
| Q3-4 `q3-4-735-local-complete-counts.test.mjs` | 用生产准入函数创建新版，核两种计数。 | `result:"versioned",versionIds:[2]`，`created:false,reason:"local_complete",taskCount:1`，在盘 1。 | `result:"versioned",versionIds:[2]`，`created:true,id:2,taskCount:2`，在盘 2。PASS |
| Q3-5 `q3-5-736-read-end-bytes.test.mjs` | v1 实际下载、v2 准入且未下载，三读面与真实字节。 | `downloaded`，预览及定位都是 `画师甲/910 p0 画师甲.jpg`，均读到 `q3-5-p-original-1800x800`。 | `not_downloaded,preview:null,previewBytes:null,reveal:null,revealBytes:null`。PASS |
| Q3-6 `q3-6-public-surface-recovery-stop.test.mjs` | 实例返回键加对象级读者追踪。 | waterfall.recovery `true/0/2/TEST_ONLY/ZERO_READER`，download.stop `true/0/1/TEST_ONLY/ZERO_READER`。 | waterfall.recovery `false/0/1/ABSENT`，download.stop `false/0/0/ABSENT`（present／prodReaders／testReaders／verdict）。余下 1 处断言键缺席。PASS |

## 3 差异、消费端与联动（R14-2、R14-4、R14-5）


**R14-2 PASS。** `python -B D:/tmp/b06-m1/second-r19/i1.py` 重算 r9 基线与当前候选逐件哈希，以 `git -c core.autocrlf=false diff --no-index --no-ext-diff --no-color -U0` 对基线字节可回读的文件核行段。实得 `ACTUAL 121 DECLARED 121 HUNKS 364; UNDECLARED [] EXTRA [] HUNK_FIELD_ERRORS []; added 26 modified 95 deleted 0`。r9 的两份账目具有基线哈希与字节值，T16 对两份当前文件均整件申报。逐件证据 `change-list.tsv`。与 r18 的 848 件指纹对比，实际变化正好五件：admission.js、716 原格式测试、1066 流式测试、fill.json、rows-b06-all.csv。T16 §4 命令示例的参数仍写 t15，本席以 t16 表实核。

**R14-4 PASS。** `python -B D:/tmp/b06-m1/second-r19/consumers.py` 从变化文件解析直接边，`changed 121 direct_edges 260 src_edges 156 prod_callers 44`，最后一项为生产调用边数。逐边行号与定向覆盖索引在 `consumer-map.json`，精确命令在 `consumer-runs.json`。共 142 件 unit／integration 定向文件分 15 组实跑，379 pass/0 fail，全部 exit=0。在 e2e 夹具中遇到的三条直接边按派单读取接口，其库、版本、瀑布流的同形组合由定向用例执行。
- 另定向运行 `migrations.test.mjs`、`crawl-caller.test.mjs`、`k2-current-shape.test.mjs`、`ui-prefs-restart.test.js`、`drive-single-holder.test.js`，命令为 `node --test --test-reporter=tap <这五件>`，6 pass/0 fail。输出 `download_task:[version_id,expected_width,expected_height,original_url]`；抓取生产装配落库 `p0/1800x800,p1/2000x900,status:done`；K2 的 `displayRowIndex:1,serverPid:"222",frontPid:"222",frontLabel:"Y 222"`。日志 `wiring.tap`。
- `node --test --test-reporter=tap D:/tmp/b06-m1/second-r19/real-card.test.mjs D:/tmp/b06-m1/second-r19/original-formats-live.test.mjs D:/tmp/b06-m1/second-r19/public-options-absent.test.mjs`，4 pass/0 fail。临时 SQLite、回环端口与注入平台响应。708 用真实展示卡 ID 在两张卡中点击一张，`displayedIds:[1,2],before:0,missing:400,missedCount:0,http:200,created:true,calls:["id:911"],rows:[[1,"Audit/yande.re 911 scene.png"]]`。716 从合法字节到落盘与历史的输出见 §5。

**R14-5 PASS。** `versions.js:10,67,85` 是支持范围内当前 P 版本与响应尺寸绑定的权威，`download/domain.js:54,56,63` 经显式参数消费。内容键取件后沿 `download/worker.js:42–50` 与 `library/repository.js:67–93` 入库，`waterfall/repository.js:47,103,134,155` 统一选档供状态、预览及定位，重下由 `download/redownload.js:4–8` 回到正式 requestCard。Q3 核对实际任务、文件与读端字节；738 定向 15 pass/0 fail；K2 核对显示行。不同尺寸响应、普通 Y 命名往返及同名占用另定向跑四文件，6 pass/0 fail（`normal-boundaries.tap`）。1066 实跑 19/0，含选中版本真实扩展名回写、替代被证伪后的安全回落及占用防覆写。r17 的 Y 已有同图并提供合格小版的组合按用户裁定略过阻断。

## 4 历史阻断与红绿复现（R14-3）


**R14-3 PASS。** 本席实际运行 `node D:/tmp/b06-m1/evidence-r28/i2-run.cjs`，子进程定向执行 `node --test --test-reporter=tap`。输出 A1(2/0)、A2(5/0)、A3(9/0)、A4(5/0)、A5(2/0)、R4-1(1/0)、R4-2/K2(15/0)、N1(6/0)、N2(3/0)、N3(3/0)、K1(4/0)、K3(5/0)、K4(8/0)、K5(3/0)，均 exit=0，`I2_GROUPS_BAD=0`。A2 原探针另跑 4/0。R4-3 命令 `rg -n 'WATERFALL_(THEME|COLUMNS|ANCHOR|HOTKEYS)' src tests` 实得 12 个命中，均在 `ui-pref-catalog.js:8,10,12,13,16,18,20,21,37,42,55,59`。
- A1 原探针 `node --test --test-reporter=tap D:/tmp/b06-m1/review-r14/replay-A1.mjs` 的同步解构仍报 `Cannot read properties of undefined (reading 'id')`。仅加 `await` 的临时兼容探针以相同命令换 `D:/tmp/b06-m1/second-r19/replay-A1-await.mjs`，实跑 1/0。原业务断言对应任务 1 首轮 `failed,attempts:1,queued:1,temps:0,final:false`，事件 `closed,ENOENT,discarded`；重试同一任务 `completed,attempts:1,queued:0,temps:0,equal:true,transfers:2`。
- r8 的 696 关联按指定 `node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs` 切换两侧 `B06_PROBE_ROOT`。旧树 0/1，`previewPath:"X/910 X-1.png",target:"X/910 X.png",exists:false`。当前 1/0，卡片、预览与定位均为 `X/910 X-1.png`，`exists:true,spawn:["explorer","/select,",true]`。
- r8 共灭按原脚本换为本席隔离副本，运行 `node D:/tmp/b06-m1/second-r19/boundaries-current.mjs`，四处均 `RESTORED=true`。select 变异：identity 1/5、recovery 2/1、candidate 5/0；recovery 变异：identity 6/0、recovery 0/3；angle 变异：angle 0/2、navigation 6/0；navigation 变异：angle 2/0、navigation 5/1。选档停用只使调用选档的恢复用例失败，两个独立恢复用例通过。
- r18 的唯一阻断采用有效输入的红绿对照并复验真实下载，见 §5。2026-11-26 的其他四项边界裁定仍适用，常态换版与命名未免验。

## 5 模块化与公开面（R14-6、R14-8）


**R14-6 PASS。** `node tools/export-contract.mjs --out D:/tmp/b06-m1/second-r19/contract.json --seqs 708-739,1030,1031,1066,1070` 实得 `SNAPSHOT modules=306 seq=74/36 missing=0 state=4`。归属快照为索引，`python -B D:/tmp/b06-m1/second-r19/modules.py` 与实际代码／消费者回读给出以下判断。下载域从装配到服务、纯规则、仓储单向进入，调用以导出签名、实例公开方法和注入回调消费，未发现新跨域私有成员依赖。实际调用路径存 `module-calls.txt` 和 `consumer-map.json`。

| 模块 | 移走其职责后一起失效的输出，及实际消费 |
|---|---|
| download/admission | 单张准入的 created/reason/unit，service 唯一生产调用 `:171`。 |
| download/card-resolver | 正式卡片到下载 URL、站点事实和版本候选的解析，download/domain 注入给 service。 |
| download/domain | 下载装配实例中的请求、启动、清理、面板、历史及重下，wiring/download-domain 供 main 与路由。 |
| download/naming | 纯名字、扩展名、候选后缀与可用名，admission、occupancy、runner、service、source-selection 消费。 |
| download/occupancy | 动态占用后的可用路径，准入 service 和回落 worker 共用。 |
| download/panel | 当前轮在办、完成历史和计数输出，由 read-model 消费。 |
| download/repository | 下载任务持久化、生命周期及历史读面，domain 装配给 service、runner、occupancy 和 read-model。 |
| download/runner | 任务循环 start/wake，由 worker 与启动组合消费。 |
| download/service | 下载任务请求及画师清理命令，domain 装配给正式请求、重下和目录清理。 |
| download/size-admission | 取件后图像完整性和尺寸，两种入口由 domain 给流式取件、worker 验证。 |
| download/source-selection | 正式源内实际选定的版本属性，service 消费。 |
| download/version-identity | 内容／版本身份比较，service 与 repository 用于已有原件和进行中任务。 |
| download/worker | 默认下载执行器装配，domain 消费启动、唤醒和文件归属回调。 |
| library/directory | 图库目录枚举被 scanner、renamer 消费。 |
| library/naming | 图库命名的生成、解析、改写，归属、下载、扫描、改名、瀑布流选档均消费。 |
| library/renamer | 改名执行、重试和撤销结果，library/routes 装配给改名处理与库移除协调。 |
| library/repository | 目录和文件归属持久接口，library/routes 装配供扫描、存在性、改名、下载与预览。 |
| library/routes | 库服务与 HTTP 路由装配，由 main 和 http/routes 接入。 |
| library/scanner | 库扫描和实测归属更新，库路由组装。 |
| platform/works/admission | 来源准入和版本写事件，works/backfill 和 wiring/crawl-engine 消费。 |
| platform/works/versions | 版本写读、投影、当前版本、响应绑定和文件归属事实，由作品准入、下载、图库、瀑布流与主组合根消费。 |
| waterfall/domain | 瀑布流实例的组合与读面，main 装配。 |
| waterfall/page-dates | 页日期事实，waterfall/domain 取给日期消费者。 |
| waterfall/page-identity | 页识别事实，waterfall/domain 供仓储和页日期。 |
| waterfall/repository | 选定同一卡片的本地文件，状态、预览、定位输出共灭，由 waterfall/domain 装配。 |
| main；025/026/027 SQL | 主进程装配与数据库各次结构增量，真实启动和迁移命令见 §3。 |

继承扫描实际 `NEW_EXTENDS []`。四处状态登记与读写相符：`main.js:52` 的 library／authorization／recordFetcher／portObserver 在 `:182,155,142,263` 一次装配写入，平台客户端由 `:95–105` 唯一写读；`artist-focus.js:4` 的监听由画师面板注册和安全卸载，requestArtistFocus 读取；`rotation-model.js:15` 的 angles 由 rotate90/resetAngle 写回，rotationOf 读取；`tag-cn.js:8` 的 map 由 ensureTags 更新、translate 读。新增状态局限于调用或实例范围。I1 同次扫描按钩子的代码后缀与 20000 B 得 `OVERSIZE []`。

**M PASS。** `node --test --test-reporter=tap D:/tmp/b06-m1/second-r19/naming-co-death.test.mjs`，2 pass/0 fail。再跑 `node D:/tmp/b06-m1/second-r19/naming-controls.mjs`，隔离中停用占用后纯结果仍为 `named:"910 p0 Probe.png",extension:"jpg",selected:"jpg"`（1/0）；停用站点文件名构造，占用仍给 `Probe/arbitrary-1.jpg`（1/0）。两处 `M_RESTORED … true`。真实 I/O 与纯格式分别在 `occupancy.js:8–34`、`naming.js:15–55`。

**R14-8 PASS。** 本席运行 `rg -n 'format_mismatch|explicitClick|convertTo|maxId|explicit_click_required|format_conversion_not_allowed|requestVersionId' src tests`，`exit=1 hits=0`。对象级 recovery/stop 见 Q3-6。直接调用已消费下载服务的 requestCard/abortForArtist、runner 的 start/wake，见 §3。 `node tools/verify-readers.mjs` 实际 `PASS ZERO-READER keys=1360`，T16 文档仍记 1362；本席以现树输出为准。工具另列的旧 `createVersions.getVersion` 为 r9 已有 seq 601 基线接口，实现在本轮字节不变，属于原范围外的观察。

- `node --test --test-reporter=tap D:/tmp/b06-m1/second-r19/public-options-absent.test.mjs` 在 r17 隔离根 0 pass/2 fail，读到 `explicitClick,convertTo,convertTo` 且转进旧拒绝分支，版本入口两次读 `maxId` 得 null。当前同探针在 §3 组合中 2/0，`reads:[],direct:[true,true],activeInputFlags:[],ext:"png"` 以及 `reads:[],head:2,response:2,expected:2`，指定接口未回归。
- 716 红绿：用合法 Y 站名称经 `withExtension` 从 PNG 对齐为 WebP，调用一次准入并监测 `path.extname`。命令 `node --test --test-reporter=tap D:/tmp/b06-m1/second-r19/format-boundary.test.mjs`，切换 `B06_PROBE_ROOT` 到 r18 隔离树和当前工作树。r18 实得 `created:true,admittedExt:"webp",lookedUp:["Audit/yande.re 911 scene.webp"]`，0 pass/1 fail；当前文件及扩展名相同，`lookedUp:[]`，1 pass/0 fail。对照 diff 只删除 extOf 与 format_mismatch 守卫。`service.js:122–123,155–171` 仍用同一选版扩展名生成路径及任务扩展名。
- 716 正式取件：`original-formats-live.test.mjs` 在 §3 组合从 POST 经真实 worker 和解码验图写盘。两任务均 completed，PNG 6421 B，WebP 2648 B，两份文件与来源字节 `equals:[true,true]`，历史 `["png","webp"]`。1066 的替代格式回写定向 19/0。保留的站点命名判定消费选中 URL。`node --test --test-reporter=tap D:/tmp/b06-m1/second-r19/selected-naming.test.mjs` 实得同站替代建任务 `ext:"jpg",path:"Audit/yande.re 911 scene.jpg",lossy:1`，跨站候选输入从同一服务回 `created:false,reason:"naming_mismatch"`，1/0。这一判定与已移走的路径后缀重验属于不同约束。

## 6 根因归并（R14-7）


**R14-7 PASS。** 本轮无阻断需要归并。r18 的唯一根因是服务已经用同一选版扩展名生成路径和任务字段，准入仍拆路径再读一次扩展名。影响 716，并与 1066 的选版扩展名回写相接，位置为当前 `service.js:155–171` 与 r18 旧 `admission.js:7–9,19–22`。T16 删除旧助手和拒绝分支，也删除人工拼接冲突字段的测试断言。§5 以同一合法 WebP 输入证明旧树读取路径一次、当前零次；正式取件、字节及历史均通过。该变化移除了根因，未增加同义拒绝路径。

r17 三个死入参和旧 recovery/stop 公开面复验证据见 §2、§5。纯命名与动态占用共灭反证见 §5。r17 的同图在盘加 Y 合格小版联动依裁定略过阻断。本轮暂停一审，旧一审材料只作路标。

## 7 总判


| 共用判据 | 判定 | 本轮依据 |
|---|---|---|
| Q3-1 | PASS | 双无键换版有两任务、两件文件，新件字节 v2。 |
| Q3-2 | PASS | 等键共享、不同版本分别管理两段均复验。 |
| Q3-3 | PASS | 在办任务与新版分开，实际文件字节各属其版。 |
| Q3-4 | PASS | 新版正式准入后，任务和文件都为 2。 |
| Q3-5 | PASS | 当前未下载，预览和定位均不取旧字节。 |
| Q3-6 | PASS | recovery、stop 两组对象级返回键都已去掉。 |
| R14-1 | PASS | 36 行原件、落点及实跑证据完整，8 行依赖可追溯。 |
| R14-2 | PASS | 121 件累计申报对应现树，364 段有申报覆盖。 |
| R14-3 | PASS | 各历史分组、r8 两项、r18 格式重复校验独立复跑。 |
| R14-4 | PASS | 142 件定向消费代码 379 pass/0 fail，另有真实装配和 HTTP 补证。 |
| R14-5 | PASS | 支持范围内版本、共享状态、定位、重下和字节读端一致。 |
| R14-6 | PASS | 四项结构判据及文件体积通过。 |
| R14-7 | PASS | r18 根因由结构红绿和正式业务断言闭合。 |
| R14-8 | PASS | 指定旧接口及 716 重复判定无残留，保留的命名判定有可执行的独立分支。 |

最高五项均 PASS。派单越界检查通过。候选的收口证据为本轮全量审核范围内的独立定向实跑与代码核对。整仓产品测试及构建未纳入本席派单。

`python -B D:/tmp/b06-m1/second-r19/recheck.py` 实得 `SAME_MANIFEST True FILES 848 SHA256 534605683f1dab068d2c23a2039a11935a3c5f175a825419c9b14adbf9c24f1c`。共用清单 SHA-256 `897c3d54d0a759680aa1e47773bdf01cca41c006f751c8f0166ee75e9c5f02fb`。本席产物为报告及授权临时目录中的证据。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M1_BUILD_REVIEW_SECOND_R19: PASS 14 / FAIL 0
