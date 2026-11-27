SECOND_REVIEW_FULL: FAIL/4

# B06 M1 施工二审 r17

## 0 派单越界检查和候选范围

派单越界检查：无。§1—§5 给出裁定、核验面、证据、写入权限与上轮索引。范围块所列 708–739、1030、1031、1066、1070 共 36 条；`MUTATE` 由 §0、§3 的本席唯一报告授权进一步限定。共用清单的探针步骤属于取证。

## 1 逐 seq 判定（R14-1）
实跑 `python -B D:/tmp/b06-m1/second-r17/rows.py`。每行的实际命令为 `node --test --test-reporter=tap <CSV test 列全部路径>`，路径组见同目录 `rows.json`，原始输出见 `row-<seq>.tap`。下表保留每行实际 TAP 摘录和 loc 回读。36 行与原件 JSON 对齐，36 次定向命令 exit=0，69 个不同文件，101 处 loc 回读，CSV／fill 五字段差异 0。28 已实现、8 待依赖。待依赖各行指向 B06 M2 的前端点击或进度 UI，生产点击接缝见 `WaterfallPage.vue:362`，TopBar 进度占位见 `TopBar.vue:148`。终局矩阵由项目第二段统一判定。

| seq／规则 | 状态及义务判定 | loc 回读摘录 | 实跑 TAP |
|---|---|---|---|
| 708 GM-022 | 待依赖 @B06-M2。显式单卡请求及禁止浏览自动落盘。点击接线依赖 M2 | `src/server/download/admission.js:19` `if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' }; const ext = String(input.ext ?…`。另读 download/service.js:172、download/routes.js:10 | `ok 1 - 708 卡片载荷直建任务，Y 站命名取 sourcePid 而非内部 workId`，`# tests 5 # pass 5 # fail 0` |
| 709 GM-023 | 已实现。相似簇只落所点成员 | `src/server/download/admission.js:19` `if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' }; const ext = String(input.ext ?…`。另读 download/service.js:179 | `ok 1 - 709 相似簇请求只落选中成员，其余簇成员不建立任务`，`# tests 1 # pass 1 # fail 0` |
| 710 GM-024 | 已实现。基础同图在盘 PASS；§3 的 Y 小版联动会重复建任务，已实现判定 FAIL | `src/server/download/service.js:84` `function localCompleteOf(unit) { const root = rootOf(); if (unit.contentKey != null) {`。另读 download/admission.js:41 | `ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留`，`# tests 6 # pass 6 # fail 0` |
| 711 GM-028 | 已实现。页独立，page_index 入任务行 | `src/server/download/repository.js:36` `(artist_id, work_id, page_index, url, ext, target_rel_path, content_key, version_id, expected_width, expected_height, original…`。另读 download/service.js:158、download/repository.js:42、download/repository.js:47 | `ok 1 - 711 多页作品只落被点页，其他页不建任务`，`# tests 1 # pass 1 # fail 0` |
| 712 GM-054 | 已实现。批量负例 400 且零落任务，单张成功。原两条 loc 指向中止，补读 service.js:198 的 Array.isArray(card.items) 与 routes.js:10 入口 | `src/server/download/service.js:211` `return { aborted: repo.abortForArtist(artistId, clock()) }; }, };`。另读 download/service.js:210 | `ok 1 - 712 POST 批量请求返回 400 且不落任务，单张点击建立任务`，`# tests 2 # pass 2 # fail 0` |
| 713 GM-055 | 已实现。两件独立任务可同时运行 | `src/server/download/runner.js:22` `const task = repo.nextPending(); if (!task) break; if (task.run_epoch != null && Number(task.run_epoch) !== Number(runEpoch)) …`。另读 download/runner.js:21 | `ok 1 - 713 进行中仍可建第二个独立任务，两条同时运行`，`# tests 1 # pass 1 # fail 0` |
| 714 GM-056 | 已实现。失败持续自动重试且无手动暂停／取消 | `src/server/download/runner.js:47` `schedule(() => { const retrying = repo.getTask(task.id); if (retrying?.original_ext != null) {`。另读 download/runner.js:45 | `ok 1 - 714 失败自动重试且无暂停/取消公开面`，`# tests 1 # pass 1 # fail 0` |
| 715 GM-057 | 已实现。启动恢复未完成任务 | `src/server/download/runner.js:65` `started = true; repo.resumeUnfinished(clock(), runEpoch); pump();`。另读 download/runner.js:64 | `ok 1 - 715 重启后未完成（pending/running）任务自动恢复并完成`，`# tests 1 # pass 1 # fail 0` |
| 716 GM-066 | 已实现。源字节原样落盘，正常文件扩展名保持，禁止请求转码 | `src/server/download/admission.js:22` `return { created: false, reason: 'format_conversion_not_allowed' }; } if (ext === '' \|\| extOf(input.targetRelPath) !== ext) {`。另读 download/writer.js:20 | `ok 1 - 716 落盘字节与来源一致、扩展名保持原格式，显式转换被拒`，`# tests 3 # pass 3 # fail 0` |
| 717 GM-077 | 待依赖 @B06-M2。服务端角标、失败留队，展开面板依赖 M2 | `src/server/download/panel.js:20` `const running = tasks.filter((task) => isActiveStatus(task.status)).map(view); const history = tasks .filter((task) => task.st…`。另读 download/panel.js:24、download/read-model.js:8 | `ok 1 - 717 进度面板带角标、可展开，失败任务保留并自动重试`，`# tests 1 # pass 1 # fail 0` |
| 718 GM-078 | 待依赖 @B06-M2。运行、本次完成与持久历史分账，展开面板依赖 M2 | `src/server/download/panel.js:22` `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch) .map(view); const badge = { running: 0, failed: …`。另读 download/panel.js:23、download/repository.js:168 | `ok 1 - 718 完成后移出运行面板、本次运行历史可见，重启后面板不续列但管理历史仍在`，`# tests 1 # pass 1 # fail 0` |
| 719 GM-088 | 已实现。画师目录移除接两域终止，其余画师与已完成任务不受影响 | `src/server/library/removal.js:20` `if (download) cleanups.push((artistId) => download.abortForArtist(artistId)); if (crawl) cleanups.push((artistId) => crawl.abo…`。另读 download/repository.js:155 | `ok 1 - 719 抓取域终止该画师未完成任务，其他画师与已完成任务不受影响`，`# tests 4 # pass 4 # fail 0` |
| 720 GM-089 | 已实现。实得宽高闸，错误尺寸重试；原选口径宽≥1700且高≥770 | `src/server/download/size-admission.js:14` `if (!Number.isInteger(width) \|\| !Number.isInteger(height) \|\| width < 1700 \|\| height < 770) { throw new Error(download_size_re…`。另读 download/runner.js:47 | `ok 1 - 720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成`，`# tests 3 # pass 3 # fail 0` |
| 721 GM-141 | 已实现。同版基例 PASS。红（默认 r9）及绿（B06_PROBE_ROOT=工作树）均实跑 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs`。红 `local_complete,taskCount:1,onDisk:1,secondBytes:null`，绿 `created:true,id:2,taskCount:2,onDisk:2,secondBytes:q3-1-p-original-v2`。§3 原件完整已在盘但小版触发重复建任务，已实现判定 FAIL | `src/server/download/service.js:84` `function localCompleteOf(unit) { const root = rootOf(); if (unit.contentKey != null) {`。另读 download/service.js:102、download/service.js:202 | `ok 2 - 710/721 扫描入库无内容键 P 版本：字节无法验证归版，不冒充当前版`，`# tests 9 # pass 9 # fail 0` |
| 722 GM-163 | 已实现。已在盘损坏原图原样保留，不自动补修 | `src/server/download/admission.js:41` `if (localComplete) return { created: false, reason: 'local_complete' }; return { created: true,`。另读 download/service.js:65、download/occupancy.js:8 | `ok 1 - 722 损坏本地原图不被自动检测/重下/修复，文件原样保留`，`# tests 2 # pass 2 # fail 0` |
| 723 GM-201 | 已实现。相同有效图片任务复用，不同页独立 | `src/server/download/repository.js:82` `findActive(unit) { return ( all(SELECT * FROM download_task WHERE status IN ${ACTIVE} ORDER BY id).find((task) =>`。另读 download/service.js:200 | `ok 1 - 723 重复 POST 返回同一任务且只落一行，不同页各自建任务`，`# tests 3 # pass 3 # fail 0` |
| 724 GM-202 | 待依赖 @B06-M2。服务端单一进度端点，原式控件复用依赖 M2 | `src/server/download/routes.js:17` `path: '/api/download/panel', handler: () => service.panel(), },`。另读 download/panel.js:29 | `ok 1 - 724 下载进度只复用既有可展开面板，不复制第二套进度控件或端点`，`# tests 1 # pass 1 # fail 0` |
| 725 GM-206 | 已实现。自动重试，无立即重试入口 | `src/server/download/runner.js:48` `const retrying = repo.getTask(task.id); if (retrying?.original_ext != null) { const originalPath = withExtension(retrying.orig…`。另读 download/runner.js:54、download/routes.js:5 | `ok 1 - 725 失败后仅由既有自动重试机制再次执行，无立即重试人工入口`，`# tests 1 # pass 1 # fail 0` |
| 726 GM-207 | 已实现。前段等键共享 Q3-2B 子场景 PASS（downloaded/relPath:null，预览与定位同一 Y 文件），§3 小版组合准入与共享状态分叉，前段全量 FAIL。后段不同版本分别管理 PASS（Q3_2A not_downloaded/present:null，预览、定位均空，旧字节仍在盘） | `src/server/download/occupancy.js:8` `export function freeNameOf({ root, relPath, repo, libraryRepo, fsOps = fs, exceptTaskId = null }) { const requested = String(r…`。另读 download/repository.js:84、download/writer.js:20、db/migrations/025_version_attribution.sql:3 | `ok 3 - 710/726 扫描入库：有原生摘要的站点按实测字节归版，无键 P 版本不冒充当前版`，`# tests 16 # pass 16 # fail 0` |
| 727 GM-235 | 已实现。无单图忽略，DPY 与下载滤镜保留 | `src/server/download/routes.js:5` `return [ { method: 'POST',`。另读 library/download-state.js:3、waterfall/filter.js:21 | `ok 1 - 727 无单图忽略/不感兴趣独立功能，既有下载状态与 DPY 筛选不变`，`# tests 1 # pass 1 # fail 0` |
| 728 GM-279 | 已实现。同图复用，新选择追加。Q3-3 红 task_exists/id=1，绿 created:true/id=2、reason 缺席，taskCount=2，盘上 q3-3-p-original-v1 与 q3-3-p-original-v2 各一 | `src/server/download/repository.js:82` `findActive(unit) { return ( all(SELECT * FROM download_task WHERE status IN ${ACTIVE} ORDER BY id).find((task) =>`。另读 download/version-identity.js:12、db/migrations/023_download_task_content_key.sql:2 | `ok 1 - 728 无内容键换版：在跑旧版 + 新版请求各得自己的任务与文件`，`# tests 5 # pass 5 # fail 0` |
| 729 GM-280 | 已实现。旧完成文件保留，未完重启恢复 | `src/server/download/runner.js:67` `pump(); }, wake: pump,`。另读 download/repository.js:162、download/repository.js:141 | `ok 1 - 729 重启保留成功文件，仅恢复未完成任务`，`# tests 1 # pass 1 # fail 0` |
| 730 GM-281 | 已实现。从头整份传输，成功不重下 | `src/server/download/writer.js:20` `fs.writeFileSync(abs, bytes); return { fileRelPath: path.relative(rootAbs, abs).split(path.sep).join('/'),`。另读 download/repository.js:112 | `ok 1 - 730 失败后重试从头取整份并覆盖残留，成功后不再重下`，`# tests 1 # pass 1 # fail 0` |
| 731 GM-282 | 已实现。网络未恢复留队且有退避，恢复自动完成 | `src/server/download/runner.js:48` `const retrying = repo.getTask(task.id); if (retrying?.original_ext != null) { const originalPath = withExtension(retrying.orig…`。另读 download/runner.js:45 | `ok 1 - 731 断网期间不空转、任务留队，恢复后自动完成`，`# tests 1 # pass 1 # fail 0` |
| 732 GM-284 | 待依赖 @B06-M2。异步取件期间请求已返，服务端状态可查。进度 UI 依赖 M2；首锚是中止，实际请求与读面见另两锚 | `src/server/download/routes.js:10` `const result = await service.requestCard(body ?? {}); if (!result.created && !result.task) throw badRequest(result.reason); re…`。另读 download/service.js:210、download/read-model.js:8 | `ok 1 - 732 取件未结束时请求已返回，后台继续且可在任意时刻查进度`，`# tests 1 # pass 1 # fail 0` |
| 733 GM-285 | 待依赖 @B06-M2。在办／失败可查，本次完成历史与持久记录分账；依赖 M2 展开面板 | `src/server/download/panel.js:20` `const running = tasks.filter((task) => isActiveStatus(task.status)).map(view); const history = tasks .filter((task) => task.st…`。另读 download/panel.js:22、download/repository.js:168 | `ok 1 - 733 下载与失败保持可见，成功进可展开历史且不删文件，重启只清面板历史`，`# tests 1 # pass 1 # fail 0` |
| 734 GM-286 | 已实现。新入队不超越现有排队项，失败持续自动重试 | `src/server/download/repository.js:69` `return one("SELECT * FROM download_task WHERE status = 'pending' ORDER BY id LIMIT 1") ?? null; }, ensurePath(id, relPath, now…`。另读 download/runner.js:47、download/runner.js:45 | `ok 1 - 734 新图排在旧队列后，前一张完成才逐张按序推进`，`# tests 2 # pass 2 # fail 0` |
| 735 GM-287 | 已实现。Q3-4 红 taskCount=1、onDisk.length=1，绿两计数均为 2。§3 同图已存在却再建任务，已实现判定 FAIL | `src/server/download/admission.js:41` `if (localComplete) return { created: false, reason: 'local_complete' }; return { created: true,`。另读 download/service.js:84 | `ok 6 - 721/726/735 最新版与首扫归版是两个问题：最新只答当前行，归版只答字节属于哪行`，`# tests 8 # pass 8 # fail 0` |
| 736 GM-299 | 已实现。逐卡状态。Q3-5 在盘旧版但当前未取：not_downloaded，preview/path/bytes 与 reveal/path/bytes 皆 null；版本准入、任务行、归属与读面见 §2、§3 | `src/server/library/download-state.js:3` `export function downloadStateOf(file) { if (file == null) return 'not_downloaded'; if (file.present === 0) return 'deleted';`。另读 waterfall/repository.js:111、web/waterfall/download-badge.js:8 | `ok 6 - 736 盘上只有旧版：卡片保留旧路径展示，预览与下载态都不认旧版`，`# tests 21 # pass 21 # fail 0` |
| 737 GM-316 | 已实现。无暂停／取消，自动恢复、自动重试，完成不重下 | `src/server/download/routes.js:5` `return [ { method: 'POST',`。另读 download/runner.js:67、download/runner.js:47 | `ok 1 - 737 无暂停取消入口；重启恢复未完成任务；失败自动重试；已完成不重下`，`# tests 1 # pass 1 # fail 0` |
| 738 GM-317 | 待依赖 @B06-M2。当前版已删／主动补回，管理历史保留；真实用户重下点击归 M2 | `src/server/library/presence.js:27` `repo.setFilePresent(f.id, present); updates.push({ relPath: f.rel_path, present }); }`。另读 download/routes.js:23、library/download-state.js:5、download/redownload.js:6 | `ok 7 - 710/738 扫描入库可验证当前版被外部删除：归属保留，deleted 且预览定位不回退`，`# tests 15 # pass 15 # fail 0` |
| 739 GM-318 | 待依赖 @B06-M2。run_epoch 仅过滤面板已完成历史，恢复成功计入新轮；展开 UI 依赖 M2 | `src/server/download/panel.js:22` `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch) .map(view); const badge = { running: 0, failed: …`。另读 download/runner.js:67、download/repository.js:168 | `ok 1 - 739 面板历史仅本次运行；重启恢复任务成功后计入本次历史，持久记录与文件不动`，`# tests 1 # pass 1 # fail 0` |
| 1030 G02 | 已实现。用户裁定三站分别命名、Y 旧命名识别与普通改名可往返；见 §3、§5 | `src/server/download/naming.js:15` `export function downloadFileName({ source, sourcePid, pageIndex, artistName, tags = [], ext }) { const artist = toFolderName(S…`。另读 library/naming.js:31、library/naming.js:139 | `ok 1 - 1030 正式 Y 名取所选站方响应标签而非卡片旧展示元数据`，`# tests 17 # pass 17 # fail 0` |
| 1031 G03 | 已实现。自动重试无上限，成功后跳过，无手动暂停 | `src/server/download/runner.js:47` `schedule(() => { const retrying = repo.getTask(task.id); if (retrying?.original_ext != null) {`。另读 download/runner.js:45、download/repository.js:141 | `ok 1 - 1031 失败无限自动重试，成功后不重下，且无暂停取消入口`，`# tests 1 # pass 1 # fail 0` |
| 1066 DL-01 | 已实现。定向选源、32MiB 分流、像素／体积证伪回落及 lossy 读面 PASS。可选小版与已有完整原件的联动阻断见 §3 | `src/server/download/source-selection.js:35` `export function selectDownloadVersion({ candidates = [], url, ext = null, originalSize = null } = {}) { const options = (Array…`。另读 download/source-selection.js:63、download/transfer.js:21、download/writer.js:29、download/size-admission.js:32、download/repository.js:117、db/migrations/026_download_task_expected_size.sql:3 | `ok 1 - 1066 替代小版实得尺寸与承诺不符：不完成、不登记本地文件`，`# tests 19 # pass 19 # fail 0` |
| 1070 RUN-04 | 已实现。未完任务续办、失败重试，无暂停取消 | `src/server/download/runner.js:67` `pump(); }, wake: pump,`。另读 download/runner.js:47、download/repository.js:162 | `ok 1 - 1070 未完成与失败任务重启后恢复，已完成不重下，且无暂停取消入口`，`# tests 1 # pass 1 # fail 0` |

**R14-1 FAIL。** 行账与原证据定向集均可运行。全量反例使 710、721、726 前段和 735 的已实现状态不成立，见 §3。seq 712 原有两锚均指向中止命令，已在上表用批量真实入口与用例回读，列为记录层观察。seq 732 首锚亦偏移，另两条锚与其义务对应。

## 2 Q3-1 至 Q3-6 独立复现


命令 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/<文件>` 每条实跑两侧。红侧清除 `B06_PROBE_ROOT` 走默认 r9 隔离树，绿侧设为工作树。下表全部红侧 exit=1、绿侧 exit=0，TAP 在 `D:/tmp/b06-m1/second-r17/{r9,current}-<文件>.tap`。

| 条目及文件 | 判定对象和反例 | 红侧摘录 | 绿侧摘录／判定 |
|---|---|---|---|
| Q3-1 `q3-1-721-same-path-keyless.test.mjs` | 两行 contentKey=NULL，v1 原图在盘，新尺寸 v2 再请求。以跳过、并任务或文件字节错误为红。 | `first:1,second:{created:false,reason:"local_complete"},taskCount:1,secondBytes:null` | `first:1,second:{created:true,id:2},taskCount:2,secondBytes:"q3-1-p-original-v2"`，两件 `910 p0 画师甲.jpg`／`910 p0 画师甲-1.jpg`。PASS |
| Q3-2 `q3-2-726-gm207-version-obligations.test.mjs` | A 后段只落旧无键 P，B 前段等键 Y→P。各查卡片、预览、定位。 | A `downloaded,present:1`，预览／定位供旧 P 文件。B `downloaded,present:1,relPath:null`，两端都供 `画师甲/302 画师甲.jpg`。 | 前段 `downloaded,present:1,relPath:null`，两端均供 Y 路径，盘上 `q3-2-shared`。后段 `not_downloaded,present:null,owned:null,preview:null,reveal:null`，旧字节 `q3-2-old-original` 仍在盘。各 PASS |
| Q3-3 `q3-3-728-inflight-keyless.test.mjs` | 卡住 v1 transfer 后进入 v2，请求后判队列和两件字节。 | `first:1,second:{created:false,reason:"task_exists",id:1}` | `first:1,second:{created:true,id:2}`，无 reason 返回，`taskCount:2`，两件 `q3-3-p-original-v1`／`q3-3-p-original-v2`。PASS |
| Q3-4 `q3-4-735-local-complete-counts.test.mjs` | 用生产准入函数创建新版，核两种计数。 | `result:"versioned",versionIds:[2]`，`created:false,reason:"local_complete",taskCount:1`，在盘 1。 | `result:"versioned",versionIds:[2]`，`created:true,id:2,taskCount:2`，在盘 2。PASS |
| Q3-5 `q3-5-736-read-end-bytes.test.mjs` | v1 实际下载、v2 准入且未下载，三读面与真实字节。 | `downloaded`，预览及定位都是 `画师甲/910 p0 画师甲.jpg`，均读到 `q3-5-p-original-1800x800`。 | `not_downloaded,preview:null,previewBytes:null,reveal:null,revealBytes:null`。PASS |
| Q3-6 `q3-6-public-surface-recovery-stop.test.mjs` | 实例返回键加对象级读者追踪。 | waterfall.recovery `true/0/2/TEST_ONLY/ZERO_READER`，download.stop `true/0/1/TEST_ONLY/ZERO_READER`。 | waterfall.recovery `false/0/1/ABSENT`，download.stop `false/0/0/ABSENT`（present／prodReaders／testReaders／verdict）。余下 1 处断言键缺席。PASS |

## 3 候选差异与消费链（R14-2、R14-4、R14-5）


**R14-2 PASS。** 本席跑 `python -B D:/tmp/b06-m1/second-r17/i1.py`，重算受审面字节 SHA-256，对 r9 指纹一致的基线文件逐件 `git … diff --no-index -U0` 读行段。实际 `MANIFEST 848 d4ca21fcfdb6e62d67b3d97ce6e9027cb3a8d32c6e6fe145c7492b3a44439c13; ACTUAL 120 DECLARED 120 HUNKS 352; UNDECLARED [] EXTRA [] HUNK_FIELD_ERRORS []; added 26 modified 94 deleted 0`。另跑 `node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t14.md`，`undeclared=0 extra_declared=0 size_mismatch=0 uncovered_hunks=0 no_iso=2 RESULT:PASS`。r9 基线缺两份账目的明文副本，清单有字节与哈希，T14 两行申报覆盖两份现件全文。

- `python -B D:/tmp/b06-m1/second-r17/consumers.py` 反解实际变化文件的直接边，`changed 120 direct_edges 260 src_edges 156 prod_callers 44`（最后一项为生产调用边数）。定向 unit／integration 142 件、15 次命令、379 pass/0 fail。逐边调用文件/行/断言候选见同目录 `consumer-map.json`，选中精确命令与退出码见 `consumer-runs.json`，各组输出见 `consumer-*.tap`。候选中迁移是 `db.migrate` 的隐式消费，另跑迁移探针实际读出 `download_task:[version_id,expected_width,expected_height,original_url]`。主进程和真实抓取装配的无直达测试边，使用 `crawl-caller.test.mjs` 与定向 `ui-prefs-restart.test.js`、`drive-single-holder.test.js` 承接，加 K2 和迁移共 6/0（`wiring.taps`）。抓取实际写入 `p0/1800x800,p1/2000x900,status:done`。三个 Playwright 夹具边仅阅读调用签名与绑定，对应库、版本、瀑布流由同形定向集成承接。
- 常态链路：`versions.js:10,20,61` → `waterfall/repository.js:47,103,134,155` 输出当前版、逐卡状态、预览与定位，Q3-2/5 和 696 都实跑。正式重下由 `download/redownload.js:4–8` 回到 `service.requestCard`，738 账列 15/0。落盘归属见 `worker.js:42–50` 和 `library/repository.js:67–93`，同一路径摘要见 `library/content-key.js:9,13`。展示行选择用 K2 实跑的服务端 PID/前端标签对账。请求、工作执行器、面板分别由 `domain.js:43–92` 注入，`runner.js:38–41` 完成后传播 `onWritten`。落图库、重读卡片和面板的跨层断言在上述定向组。
- T14 删除控制在授权的隔离副本独立执行。把唯一 `localCompleteOf` 置恒假，再跑 710／721 两件／722／735 的单元组，实际 `# tests 8 # pass 3 # fail 5`。恢复 `8/8/0`，`PROD_EQUALS_COPY=True`。两份夹具无 `completeUnit|validateUnit|localComplete|admitDownload` 副本，见 `tests/unit/download/_fixture.js:101` 及 `tests/integration/download/_fixture.js:135` 的实际请求边。T14 对 r29 夹具重复准入闭环。

### 新反例 · 已共享原件遇到可选小版，读端与准入分叉

`node --test --test-reporter=tap D:/tmp/b06-m1/second-r17/shared-alternate.test.mjs`，exit=1，0 pass/1 fail。探针在独立真实 SQLite 经正式准入单页 P 与 Y，分别得到版本 1、2。同画师 P 原图以真实 PNG 落盘并登记，实读 MD5 与 Y 站原件键相等。Y 已发布卡片给 `downloaded`、本卡路径 null，预览和定位都供 `Audit/910 p0 Audit.png`。同一真实下载域默认装配和 `requestCard` 连续两次用相同 Y 原件信息，选源命中均为 `id:911`，惟第二次站点同时提供 JPEG（4200×3000，字节数 4,092,315，小于原件 37,863,469 且原件超 32MiB）。站点响应在进程内注入，下载执行器未启动。

```text
onlyOriginal={created:false,reason:"local_complete"}
withAlternate={created:true}
taskRows=[{id:1,url:"https://files.yande.re/jpeg/911.jpg",key:null,versionId:2,lossy:1,status:"pending"}]
AssertionError actual=undefined expected='local_complete'
```

`waterfall/repository.js:47–73` 用原件键认同画师共享文件。`download/card-resolver.js:58–76,111–123` 的正式请求解析也得到原件键。`download/service.js:156–172` 先选小版并清空请求键，随后把该变换后的单位传给去重和本地完成。此时 `:98–104` 只能按版本 2 查本地，已存在的原图归属版本 1。对照组只移去小版信息即回到同一原件的 `local_complete`。联动涉及 710、721、726 前段、735 与 1066 的选版接入。该探针仅有一个 Y yid，无并发换版、无扩展名大小写别名。

**R14-4 FAIL，R14-5 FAIL。** 直接消费者经正式域的实跑反例已见上。候选与未改读面分别将同一可验证在盘原件判作已下载及还需建立任务。Q3-2 的等键无小版断言仍通过，不能覆盖该交叉组合。

## 4 历史红绿与用户裁定（R14-3）


- 历史分组实跑 `node D:/tmp/b06-m1/evidence-r28/i2-run.cjs`，脚本只对子集执行 `node --test --test-reporter=tap`。`history-groups.txt` 实录 A1(2/0)、A2(5/0)、A3(9/0)、A4(5/0)、A5(2/0)、R4-1(1/0)、R4-2/K2(15/0)、N1(6/0)、N2(3/0)、N3(3/0)、K1(4/0)、K3(5/0)、K4(8/0)、K5(3/0)，均 exit=0，`I2_GROUPS_BAD=0`。单跑 A2 原反例 `replay-A2.mjs` 4 pass/0 fail。另跑 K2 当前双行反例，`displaySource:Y,displayRowIndex:1,serverPid:222,frontPid:222,frontLabel:"Y 222"`。R4-3 用 `rg -n 'WATERFALL_(THEME|COLUMNS|ANCHOR|HOTKEYS)' src tests` 复跑，12 个命中皆在 `ui-pref-catalog.js:8,10,12,13,16,18,20,21,37,42,55,59`。
- A1 原探针 `node --test --test-reporter=tap D:/tmp/b06-m1/review-r14/replay-A1.mjs` exit=1，`Cannot read properties of undefined (reading 'id')`，0 pass/1 fail，出在 `:73` 同步解构异步请求回执。只改临时副本那一处加 `await`，同命令参数换为 `D:/tmp/b06-m1/second-r17/replay-A1-await.mjs`，exit=0，1 pass/0 fail。实际 `A1_FAIL={id:1,status:"failed",attempts:1,active:0,queued:1,temps:0,final:false,transfers:1,events:["closed","ENOENT","discarded"]}`，`A1_RETRY={id:1,status:"completed",attempts:1,active:0,queued:0,temps:0,final:true,equal:true,transfers:2,events:["closed","ENOENT","discarded","closed","committed"]}`。历史业务断言通过，r31 保留的旧命令仍失败。
- r8 seq 696，指定探针 `node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs` 切换 `B06_PROBE_ROOT`。r8 隔离树 exit=1，`previewPath:"X/910 X-1.png",target:"X/910 X.png",exists:false`。当前 exit=0，卡片、预览与定位都给 `X/910 X-1.png`，`exists:true,spawn:["explorer","/select,",true]`，真实文件可达且执行器被受控替身记录。
- r8 仓储共灭，在临时副本用原脚本仅换根后实跑 `node D:/tmp/b06-m1/second-r17/boundaries-current.mjs`。select 变异：identity 1/5，recovery 2/1，candidate 5/0。recovery 变异：identity 6/0、recovery 0/3。angle 变异：angle 0/2、navigation 6/0。navigation 变异：angle 2/0、navigation 5/1。四项都输出 `RESTORED=true`。recovery 套件中 select 变异转红的一条经过卡片选档，独立 recovery 输出不随其失效。完整 TAP 见 `boundaries.tap`。
- 2026-11-26 裁定覆盖 r16 的 V/Y/C 三组历史阻断。本席使用常态对照另跑 `1066-response-bound-version-race.test.js`、`1030-y-rename-roundtrip.test.js`、`1030-y-dedupe-lexical.test.js`、`726-occupancy-single-authority.test.mjs`，6 pass/0 fail（`r16-in-scope.taps`）。包含不同尺寸响应绑定、旧响应仍对应旧档、普通 Y 标签往返、同名占用单入口。M/S 见 §5。

**R14-3 PASS。** 共用清单要求按历史业务断言独立跑出绿，A1 并无写死脚本路径的规定。记录原命令失效及只适配异步边界后的结果，保留相同 ENOENT、重试和字节断言。

## 5 模块边界与生产公开面（R14-6、R14-8）


**R14-6 PASS。** `node tools/export-contract.mjs --out D:/tmp/b06-m1/second-r17/contract.json --seqs 708-739,1030,1031,1066,1070` 实得 `SNAPSHOT modules=306 seq=74/36 missing=0 state=4`。`python -B D:/tmp/b06-m1/second-r17/modules.py` 对实际差异读取导出面与生产直接调用边，实得 `NEW_EXTENDS []`。逐边路径和行号见 `module-calls.txt`、`consumer-map.json`。跨域调用经导出函数、实例返回签名和回调进入，未发现读取对方私有成员的新增边。下载域从装配到解析／准入／仓储／读面向下，文件名和版本事实取库域／作品域导出，不经 UI。新增代码组合以工厂与注入为主；`library/rename-undo.js:6` 的存量继承无字节变化。

| 模块 | 移走该问题后一起失效的输出和实际消费者 |
|---|---|
| download/admission.js | 准入决策 `created/reason/unit`，生产仅 `service.js:172` 消费。接口上的死判定另见下段。 |
| download/card-resolver.js | 已发布卡片到正式源取件单位的解析，消费 `download/domain.js:47–56`。 |
| download/domain.js | 正式下载组合实例的生产方法，`wiring/download-domain.js:3,16–25`、主进程和 HTTP 接线使用。 |
| download/naming.js | 纯格式输出 `downloadFileName/withExtension/withFreeName/extensionOfUrl`，其消费者是 service、runner、admission、occupancy、source-selection。延用库命名 API 提供标签名和文件名去重文法。 |
| download/occupancy.js | `freeNameOf` 输出本次动态占用后的可用路径；影响 `service.js:54` 准入与 `worker.js:10` 回落。只采集目录、在办任务与当前在盘图库行，纯候选逻辑由 `naming.js:38` 提供。 |
| download/panel.js | 本轮下载面板的在办项、历史、计数投影，`read-model.js:3,8`。 |
| download/repository.js | 下载任务增删改查和持久历史；`domain.js:39` 组装，service、runner、occupancy、read model 使用签名。 |
| download/runner.js | 在办执行循环 `start/wake`，`worker.js:19–51` 注入实际传输、调度及落盘回调。 |
| download/service.js | 下载任务准入与该任务集的画师撤销命令 `requestCard/abortForArtist`。去掉命令职责，正式点击、重下及目录移除的任务侧命令失效。 |
| download/size-admission.js | 实得图片完整性／尺寸准入，字节与文件两入口均由 `domain.js:66–77` 接给执行管道。 |
| download/source-selection.js | 某已定源的正式下载候选选择结果，`service.js:156` 消费。 |
| download/version-identity.js | 内容及版本相同的布尔输出，`service.js:91–96` 和 `repository.js:82–96` 消费。 |
| download/worker.js | 默认下载执行器的 `start/wake`，`domain.js:72–86` 消费，向下接落盘与文件登记。 |
| library/directory.js | 目录枚举唯一函数，`scanner.js:10`、`renamer.js:7` 消费。 |
| library/naming.js | 图库名字的构造、识别与改写函数。移走图库命名，归属、下载、预览选档、扫描、改名都失去名字 API。 |
| library/renamer.js | 库路径改名、重试与回退控制，`library/routes.js:9,22` 装配，路由与删除协调调用其实例；同一改名问题的结果和控制一起失效。 |
| library/repository.js | 图库目录、文件和在盘／版本归属的持久接口，`library/routes.js:6,17` 装配给扫描、改名、存在性、下载、预览。 |
| library/routes.js | 图库组合接入，由 `main.js:11,182` 生成服务、`http/routes.js:8` 接 HTTP。 |
| library/scanner.js | 盘上文件扫描与入库事实，`library/routes.js:8,29`。 |
| platform/works/admission.js | 作品来源／版本准入事件，`works/backfill.js:7`、`wiring/crawl-engine.js:3`。 |
| platform/works/versions.js | 版本行读写、投影、最新行及可验证归属 API，消费方是准入、下载装配、库装配、主进程和瀑布流页身份/选档。接口中单独的测试上限开关见下。 |
| waterfall/domain.js | 瀑布流组合实例及读面，`main.js:39` 装配。 |
| waterfall/page-dates.js | 已准入页日期事实，`waterfall/domain.js:15` 消费。 |
| waterfall/page-identity.js | 作品版本行到已准入页的识别，`waterfall/domain.js:12` 接给仓储及日期。 |
| waterfall/repository.js | 卡片选择同一本地文件事实，卡片下载态、预览与定位一起失去此输出；`waterfall/domain.js:14` 消费，实跑旧 r8 共灭见 §4。 |
| main.js；025/026/027 SQL | 主进程装配与各次数据库结构增量，分别经启动集成、迁移探针取证，见 §3。 |

**状态纪律。** 快照与源码四条登记一致。主进程 `main.js:52` 的四个槽由组合根在 `:142,155,182,263` 赋值，`:95–105` 的平台缓存由 platformClient 唯一写读；consumer 闭包接已声明接口。网页三处 `artist-focus.js:4`、`rotation-model.js:15`、`tag-cn.js:8` 的读写与登记相符，前两者分别由画师面板注册/销毁与焦点请求使用、旋转与重置写角度并由 rotationOf 读取，标签表由 ensureTags 写入、translate 读取。其余新增易变值属于实例内或调用域。体积按钩子列出的代码扩展名以 20000 B 实跑 `OVERSIZE []`，原始未筛扩展名扫描另列两张既存 JSON 数据表（266981、388749 B），属钩子未覆盖附表。

**M 闭环。** `node --test --test-reporter=tap D:/tmp/b06-m1/second-r17/naming-co-death.test.mjs` 2/0。仅在隔离副本运行 `node D:/tmp/b06-m1/second-r17/naming-controls.mjs`：禁用动态占用后纯格式仍回 `named:"910 p0 Probe.png",extension:"jpg",selected:"jpg"`（1/0）；禁用站点文件名构造后，占用仍回 `Probe/arbitrary-1.jpg`（1/0）。二处 `M_RESTORED … true`。原 `naming.js` 套有两类 I/O 的问题已消除。动态空位检查在两个生产入口共用，纯模块不向外查盘。

**S 未闭环，R14-8 FAIL。** 生产域已摘掉 `waterfall.recovery`、`download.stop`，实见 Q3-6。下载服务仅 `requestCard`／`abortForArtist`，前者供 routes 和 redownload，后者供画师移除。runner 和 worker 只返回 `start`／`wake`，两个键由生产组合与主启动实际消费。两份夹具的重复准入已移除，见 §3。剩下两个生产导出入口还暴露了只被测试触发或从未被正式调用触发的开关：

| 公开输入 | 生产与测试实际调用面 | 独立实证 |
|---|---|---|
| `admitDownload` 的 `explicitClick`、`convertTo`（708、716） | `download/service.js:138–150,161–172` 是唯一生产调用。卡片入口生成 `explicitClick:true`，不会向解析后单位传 `convertTo`，源格式路径由上游生成。拒绝分支 `download/admission.js:19–23` 的反态由 `708-explicit-click-only.test.js:9,13`、`716-original-format.test.js:12–14` 直接调用。 | `node --test --test-reporter=tap D:/tmp/b06-m1/second-r17/public-options.test.mjs`，2 pass/0 fail。输出 `rejectedClick.reason:"explicit_click_required",rejectedConvert.reason:"format_conversion_not_allowed",request:{created:true,ext:"png"},count:1`。输入相同标志经正式 requestCard 仍建正常 PNG 任务。隔离副本移除这两条判断后，正式 708／712／1066 定向断言 7 pass，两个纯接口开关断言 2 fail；源码副本已恢复 `RESTORED=True`，见 `public-options-guards-disabled.tap`。 |
| `createVersions` 返回方法的 `maxId`（721、726、728、736、1066 版本接入） | `platform/works/versions.js:67–79,86–98,129` 提供开关，生产三处向下传参 `download/domain.js:54,56,63` 均无 cutoff。唯一测试实传见 `tests/integration/download/_fixture.js:55–60,77–80` 的 `maxId:requestVersionId`，响应入口的同名选项在生产与仓库测试均无外部调用。 | 同一命令输出 `S_VERSION {v1:1,v2:2,live:2,withTestCutoff:null,sameLive:2,unusedCutoff:null}`。`rg -n 'maxId:|versionIdOfResponse\(' src tests` 的实参命中只有该夹具一行，未在生产出现。 |

`node tools/verify-readers.mjs` 实得 `PASS ZERO-READER keys=1366`，可核引用存在。上表核的是仍导出的生产方法内部只供测试的输入形态，不能用名称级读者汇总代替。另 R14-8 的单一身份要求受 §3 新反例否定：读面保留原件摘要，正式准入遇小版丢原件摘要，在同一已下载事实产生两种结果。

## 6 根因归并（R14-7）


**R14-7 PASS。** 本轮问题按唯一事实／所有者归并。§3、§5 已给每项的实际文件、命令、对照、输出。

| 根因 | 直接影响 seq 与定位 | 删除自检及 T14 作用 |
|---|---|---|
| 已存在的原件与选中的可取版本在准入时共用一个内容键槽，选版后丢失原件身份 | 710、721、726 前段、735，及与 1066 的交互。`download/card-resolver.js:58–76,111–123` 提供原件键，`service.js:84–105,156–172` 选小版置空后再判断；`waterfall/repository.js:47–73` 继续按原件键供共享。 | §3 同一原件和真实库仅删除可选 JPEG 信息，结果从新任务回到 `local_complete`。T14 删除了夹具副本并恢复了测试对生产准入的依赖；该生产分叉仍可由正式入口复现。 |
| 生产调用契约仍保留正式消费者无法触发的选项 | 708、716 的 `download/service.js:138–150,161–172`／`download/admission.js:19–23`；版本入口 721、726、728、736、1066 经 `download/domain.js:54,56,63`／`platform/works/versions.js:67–98`；唯一 cutoff 实参 `tests/integration/download/_fixture.js:80`。 | §5 跑出正式调用始终同形、纯调用可以翻转结果，临时移去两判定只使直接触发开关的定向用例红。M 分层改动对应旧 M 根因且双向成活对照已证。旧 S 的指定返回键和 stop 开关确已清掉；生产面清理仍有同类遗漏。 |

**一审对照。** r31 首行 `FIRST_REVIEW_FULL: PASS/1` 与末行 `B06_M1_BUILD_REVIEW_FIRST_R31: PASS 13 / FAIL 1` 并存，正文明确将 A1 判为 FAIL。本席同意其 A1 根因事实与 T14 已移除夹具重复准入的事实，结论差异为三组。第一，原 A1 失效确实存在，本席以只适配 `await` 后完整跑通历史断言判 R14-3 PASS。第二，新增的已在盘原件与可选小版交互反例否定 r31 的逐行状态及联动合规结论。第三，生产接口中测试专用输入形态否定 r31 公开面结论。三组都有本轮实跑。r16 的 V/Y/C 在 11-26 裁定下不作为历史闭环阻断，当前的功能反例另由普通场景触发。

## 7 总判


| 共用判据 | 判定 | 依据 |
|---|---|---|
| Q3-1 | PASS | r9 旧档错误跳过，当前两任务、两文件、次件 v2。 |
| Q3-2 | PASS | 指定等键共享与无键分版反例分别通过。 |
| Q3-3 | PASS | 在办双版本 id 分开，v1/v2 文件各一。 |
| Q3-4 | PASS | 正式准入后任务与盘文件均 2。 |
| Q3-5 | PASS | 当前未下载，卡片、预览、定位均排除旧档。 |
| Q3-6 | PASS | recovery／stop 缺席，对象级读者独立核对。 |
| R14-1 | FAIL | 36 行均跑过原证据，新增普通联动反例使 710、721、726 前段、735 的已实现状态不成立。 |
| R14-2 | PASS | 120 件实际差异与申报相符，352 段覆盖；两账目按哈希和整件声明对账。 |
| R14-3 | PASS | 历史行为组和 r8 两项重现。A1 仅适配 await 后原业务断言全过。 |
| R14-4 | FAIL | 正式域的直接消费边在共享原件加小版时重复入队。 |
| R14-5 | FAIL | 已下载读面与正式请求用不同的判定身份。 |
| R14-6 | PASS | 四个模块化子条逐项核对，M 纯命名与动态占用分界实证通过，代码体积超限 0。 |
| R14-7 | PASS | 归并 2 个阻断根因，独立对照 r31。 |
| R14-8 | FAIL | S 留测试专用输入形态，原件共享事实在真实组合处分叉。 |

最高要求逐项判定。① 功能完整 FAIL，普通等键共享原件已在盘仍建立多余任务。② 模块化 PASS，四子条与代码体积成立。③ 禁止补丁套补丁 FAIL，已具原件的事实在读面与准入发生分叉。④ 禁止无主判定 FAIL，生产导出入口保留正式调用无法触发的选项和拒绝分支。⑤ 良好修改空间 FAIL，一处选版变换会让原件身份在准入与消费全链失去一致，§3 只改变站点提供的小版输入即复现。共用判据 10 PASS／4 FAIL，归并为 2 个阻断根因。

`python -B D:/tmp/b06-m1/second-r17/recheck.py` 实录 `SAME_MANIFEST True FILES 848 SHA256 d4ca21fcfdb6e62d67b3d97ce6e9027cb3a8d32c6e6fe145c7492b3a44439c13; DIFF []; ROWS 36`。共用清单哈希 `897c3d54d0a759680aa1e47773bdf01cca41c006f751c8f0166ee75e9c5f02fb`。本轮落盘为本席报告与授权目录中的临时探针、日志和受控副本。产品候选及两账目指纹无漂移。

ROOTCAUSE_ALIGN: 分歧 3

B06_M1_BUILD_REVIEW_SECOND_R17: PASS 10 / FAIL 4
