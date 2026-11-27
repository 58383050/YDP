SECOND_REVIEW_FULL: FAIL/5

# B06 M1 施工全量二审 r13

## 0 派单边界与候选

派单越界检查：无

| 项 | 独立核对 |
|---|---|
| 1 施工步骤 | 正文要求审查候选、复跑证据和分节落盘。清单步骤用于构造反例。 |
| 2 预下结论 | 正文要求独立判定，免验前置明确排除沿用一审。预期红绿是断言口径。 |
| 3 引用 | 上轮 §6 与整改申报是被核证据。共用清单由本单明确指定，1030 格式由本单直接确认。 |
| 4 范围 | B06 的 36 条 seq 与本单对象一致，范围块登记报告目录，实际写入限本席报告与授权临时目录。 |

`node tools/check-dispatch.mjs --strict D:/tmp/b06-m1/dispatch-second.md` 实得 `five-lines=11`、`scope BATCH=B06 SEQ=708-739,1030,1031,1066,1070 MUTATE=1 条`、`method-words=0`。取证根为当前工作树。红态使用指定候选快照。

## 1 Q3-1—Q3-6 独立红绿证据

六条各用同一探针复跑红侧和候选。命令格式为 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/<文件>`。红侧清除 `B06_PROBE_ROOT`，使用默认 r9 根。绿侧执行前设 `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"`。两侧各六个 TAP 保存在 `D:/tmp/b06-m1/review-r13/{red,green}-q3-*.tap`。

| 判什么／反例 | 什么算红 | 探针与实得输出 | 判 |
|---|---|---|---|
| Q3-1 · 721。旧档在盘，两条 P 版本键均 NULL。 | 第二次未建任务、共用文件或字节仍旧。 | `q3-1-721-same-path-keyless.test.mjs` 红 exit 1，`created:false,reason:"local_complete",taskCount:1,secondBytes:null`。绿 exit 0，首任务 1、`second:{created:true,id:2},taskCount:2`，在盘两份，第二份 `q3-1-p-original-v2`。 | PASS |
| Q3-2 · 726。前段等键跨站，后段双无键换版只留旧档。 | 前段状态未共享或本卡冒认共享路径。后段旧档仍供当前版。 | `q3-2-726-gm207-version-obligations.test.mjs` 红 exit 1，1 pass/1 fail。前段 A/B 两侧 `downloaded,relPath:null`，预览／定位皆 `画师甲/302 画师甲.jpg`。后段红 `downloaded,present:1`，预览／定位均旧路径；绿 exit 0，2 pass/0 fail，后段 `not_downloaded,present:null,preview:null,reveal:null`。 | 前段共享 PASS。后段分别管理在本探针 PASS。 |
| Q3-3 · 728。旧任务 transfer 在办时准入新版。 | 新版并入旧任务或不能各落一份字节。 | `q3-3-728-inflight-keyless.test.mjs` 红 exit 1，首任务 1、`second:{created:false,reason:"task_exists",id:1}`。绿 exit 0，首任务 1、`second:{created:true,id:2}`（无 reason），`taskCount:2`，原路径字节 `q3-3-p-original-v1`，`-1.jpg` 字节 `q3-3-p-original-v2`。 | PASS |
| Q3-4 · 735。准入新版并再次下载。 | 重用旧档，或在盘数量与任务数量任一不等于 2。 | `q3-4-735-local-complete-counts.test.mjs` 两侧 `result:"versioned"`。红 exit 1，`local_complete,taskCount:1,onDisk.length=1`。绿 exit 0，`created:true,id:2,taskCount:2,onDisk.length=2`。 | PASS |
| Q3-5 · 736。新版已准入，三消费者不得供旧档。 | 报已下载或预览／定位返回 v1 字节。 | `q3-5-736-read-end-bytes.test.mjs` 红 exit 1，`downloaded`，预览／定位均 `画师甲/910 p0 画师甲.jpg`，实读均 `q3-5-p-original-1800x800`。绿 exit 0，`not_downloaded,preview:null,previewBytes:null,reveal:null,revealBytes:null`。v2 夹具为 `q3-5-p-original-2000x900`。 | PASS |
| Q3-6 · 两个域返回键的对象级读者。 | 键存在但没有对象级生产读者。 | `q3-6-public-surface-recovery-stop.test.mjs` 红 exit 1，绿 exit 0。字段顺序 present／prodReaders／testReaders／verdict。 `waterfallDomain.recovery` 红 true/0/2/TEST_ONLY/ZERO_READER，绿 false/0/1/ABSENT。 `downloadDomain.stop` 红 true/0/1/TEST_ONLY/ZERO_READER，绿 false/0/0/ABSENT。两侧 `prodHits:[]`。 | PASS |

## 2 R14-1 功能完整与 36 行判定

每行独立运行 CSV 的 `test` 列，命令为 `node --test --test-concurrency=1 --test-reporter=tap <该行文件>`。完整命令、原件索引、逐锚点回读和退出码在 `D:/tmp/b06-m1/review-r13/rows.jsonl`，原始输出在同目录 `seq-<seq>.tap`。36 行与 `02_现行规则原件_已修正` 的原始记录逐条全等，两账的 id、loc、ev、status、depends 逐项一致。下表列实得 TAP 和状态判决，涉及消极义务的入口与联动反证另见 §§4–6。

| seq／规则 | 账面状态与实判 | loc 回读 | 独立运行输出 |
|---|---|---|---|
| 708 GM-022 | 待依赖 @B06-M2。成立。只接受卡片身份的 POST，进程内显式点击门禁已执行。点击 UI 在 M2。 | `src/server/download/admission.js:19` `if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };`<br>`src/server/download/service.js:180` `const source = downloadSourceOf(resolved.url);`<br>`src/server/download/routes.js:10` `const result = await service.requestCard(body ?? {});` | `exit 0; # pass 5; # fail 0`。ok 1 - 708 卡片载荷直建任务，Y 站命名取 sourcePid 而非内部 workId |
| 709 GM-023 | 已实现 。成立。卡片级单项准入，不按簇扩大任务。实际单卡路由见 708。 | `src/server/download/admission.js:19` `if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };`<br>`src/server/download/service.js:237` `const decision = admitDownload(selected, { localComplete: localCompleteOf(selected) });` | `exit 0; # pass 1; # fail 0`。ok 1 - 709 相似簇请求只落选中成员，其余簇成员不建立任务 |
| 710 GM-024 | 已实现 。已验证同字节时跳过成立。常规已验证本地原图与选替代小版同时成立时也得到 local_complete（§5）。 | `src/server/download/service.js:96` `fileComplete(root, relPath) && sameContent(fileContentKey(root, relPath), unit.contentKey),`<br>`src/server/download/admission.js:41` `if (localComplete) return { created: false, reason: 'local_complete' };` | `exit 0; # pass 6; # fail 0`。ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留 |
| 711 GM-028 | 已实现 。成立。入参解析携带页号，持久任务一个页。账锚 repo:87 实为取下一项，页持久化应回读 :43–63。 | `src/server/download/service.js:177` `async function resolveCardUnit(card) {`<br>`src/server/download/repository.js:87` `nextPending() {` | `exit 0; # pass 1; # fail 0`。ok 1 - 711 多页作品只落被点页，其他页不建任务 |
| 712 GM-054 | 已实现 。成立。路由只有单卡请求与读面，实际拒绝分支为 service.js:263。账锚 :262 是对象校验。 | `src/server/download/service.js:262` `if (!card &#124;&#124; typeof card !== 'object') throw badRequest('invalid_request');`<br>`src/server/download/routes.js:7` `method: 'POST',` | `exit 0; # pass 2; # fail 0`。ok 1 - 712 POST 批量请求返回 400 且不落任务，单张点击建立任务 |
| 713 GM-055 | 已实现 。成立。runner 在并发负载上限内继续取后续任务，实跑不同图片同时在办。service.js:54 的 clock 属旁锚。 | `src/server/download/runner.js:18` `while (active < concurrency) {`<br>`src/server/download/service.js:54` `clock,` | `exit 0; # pass 1; # fail 0`。ok 1 - 713 进行中仍可建第二个独立任务，两条同时运行 |
| 714 GM-056 | 已实现 。成立。失败记账、自动调度并从队列重取，无暂停/取消路由；启动恢复由 runner.js:56 接。 | `src/server/download/runner.js:40` `if (repo.recordFailure(task.id, clock())) {`<br>`src/server/download/repository.js:87` `nextPending() {` | `exit 0; # pass 1; # fail 0`。ok 1 - 714 失败自动重试且无暂停/取消公开面 |
| 715 GM-057 | 已实现 。成立。真实数据库重启恢复未完成任务，已完成无重放。 | `src/server/download/runner.js:56` `repo.resumeUnfinished(clock(), runEpoch);`<br>`src/server/download/repository.js:191` `resumeUnfinished(now, runEpoch) {` | `exit 0; # pass 1; # fail 0`。ok 1 - 715 重启后未完成（pending/running）任务自动恢复并完成 |
| 716 GM-066 | 已实现 。成立。转码请求拒绝。普通写保字节，流式原图同一目标与内容摘要由 writer.js:29–88 承载。 | `src/server/download/writer.js:17` `export function writeOriginal({ root, relPath, bytes }) {`<br>`src/server/download/admission.js:21` `if (input.convertTo != null && String(input.convertTo).toLowerCase() !== ext) {`<br>`src/server/library/content-key.js:5` `export function createContentHash() {` | `exit 0; # pass 3; # fail 0`。ok 1 - 716 落盘字节与来源一致、扩展名保持原格式，显式转换被拒 |
| 717 GM-077 | 待依赖 @B06-M2。成立。角标和面板数据已产出，失败登记并无限重试。展开与用户面待 M2。 | `src/server/download/panel.js:22` `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)`<br>`src/server/download/panel.js:27` `else badge.running += 1;`<br>`src/server/download/read-model.js:7` `panel() {` | `exit 0; # pass 1; # fail 0`。ok 1 - 717 进度面板带角标、可展开，失败任务保留并自动重试 |
| 718 GM-078 | 待依赖 @B06-M2。成立。活动、当次折叠历史与持久记录分流，用户面待 M2。 | `src/server/download/panel.js:20` `const running = tasks.filter((task) => isActiveStatus(task.status)).map(view);`<br>`src/server/download/repository.js:199` `listHistory() {` | `exit 0; # pass 1; # fail 0`。ok 1 - 718 完成后移出运行面板、本次运行历史可见，重启后面板不续列但管理历史仍在 |
| 719 GM-088 | 已实现 。成立。图库移除经已有清理面向抓取及下载终止。下载终止限定该画师在办任务。 | `src/server/library/removal.js:20` `if (download) cleanups.push((artistId) => download.abortForArtist(artistId));`<br>`src/server/library/removal.js:21` `if (crawl) cleanups.push((artistId) => crawl.abortForArtist(artistId));`<br>`src/server/crawl/engine.js:249` `function abortForArtist(artistId) {`<br>`src/server/download/repository.js:183` `abortForArtist(artistId, now) {` | `exit 0; # pass 4; # fail 0`。ok 1 - 719 抓取域终止该画师未完成任务，其他画师与已完成任务不受影响 |
| 720 GM-089 | 已实现 。成立。实际解码尺寸和读错均进入失败后重试，解码和下限由 size-admission 承载。 | `src/server/download/size-admission.js:13` `function assertDimensions({ width, height }, expected) {`<br>`src/server/download/service.js:142` `if (result.bytes) {`<br>`src/server/download/runner.js:40` `if (repo.recordFailure(task.id, clock())) {` | `exit 0; # pass 3; # fail 0`。ok 1 - 720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成 |
| 721 GM-141 | 已实现 。成立。内容键计算到字节、无键依版本归属。本席命令 node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs：默认 r9 exit 1，local_complete、任务 1、在盘 1、secondBytes=null。当前树 env 同 §1，exit 0，独立任务 1/2、在盘 2、新字节 q3-1-p-original-v2。 | `src/server/download/service.js:61` `function fileComplete(root, relPath) {`<br>`src/server/download/service.js:84` `function localCompleteOf(unit) {`<br>`src/server/library/scanner.js:47` `const identity = identityOf(parsed);`<br>`src/server/platform/works/versions.js:83` `function versionIdOfContent({ source, sourcePid, pageKey, contentKey }) {`<br>`src/server/library/naming.js:92` `export function parseImageName(fileName) {` | `exit 0; # pass 9; # fail 0`。ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留 |
| 722 GM-163 | 已实现 。未发现自动损坏检测、自动重下或修复入口。替代回落的实测覆写见 §5，该支影响禁止强制替换的局部义务。 | `src/server/download/service.js:64` `return stat.isFile() && stat.size > 0;`<br>`src/server/download/service.js:61` `function fileComplete(root, relPath) {` | `exit 0; # pass 2; # fail 0`。ok 1 - 722 损坏本地原图不被自动检测/重下/修复，文件原样保留 |
| 723 GM-201 | 已实现 。成立。同版本识别已验证不同作品等键仅一项，同内容键不可凭视觉。repo:87 取待办，查重实际为 :92–106。 | `src/server/download/repository.js:87` `nextPending() {`<br>`src/server/download/service.js:235` `const existing = repo.findActive(selected);` | `exit 0; # pass 3; # fail 0`。ok 1 - 723 重复 POST 返回同一任务且只落一行，不同页各自建任务 |
| 724 GM-202 | 待依赖 @B06-M2。成立。现有面板模型和查询接入；原控件区域复用归 M2。 | `src/server/download/panel.js:19` `export function buildPanel({ tasks, runEpoch }) {`<br>`src/server/download/read-model.js:7` `panel() {`<br>`src/server/download/routes.js:17` `path: '/api/download/panel',` | `exit 0; # pass 1; # fail 0`。ok 1 - 724 下载进度只复用既有可展开面板，不复制第二套进度控件或端点 |
| 725 GM-206 | 已实现 。成立。失败由 runner 调度，路由不公开立即重试。 | `src/server/download/runner.js:40` `if (repo.recordFailure(task.id, clock())) {`<br>`src/server/download/routes.js:4` `export function createDownloadRoutes({ service }) {` | `exit 0; # pass 1; # fail 0`。ok 1 - 725 失败后仅由既有自动重试机制再次执行，无立即重试人工入口 |
| 726 GM-207 | 已实现 。前段共享成立。Q3-2 红/绿均为 downloaded、卡路径 null、预览与定位均为 Y 文件；后段 Q3-2 红为 downloaded 且供旧路径，绿为 not_downloaded 且预览/定位 null。后段总体 FAIL，替代回落仍覆盖第三份已在盘图（§5），故版本分别管理不成立。 | `src/server/download/service.js:91` `if (file.contentKey != null && !sameContent(file.contentKey, unit.contentKey)) continue;`<br>`src/server/download/writer.js:17` `export function writeOriginal({ root, relPath, bytes }) {`<br>`src/server/library/repository.js:70` `upsertFile({ artistId, relPath, present = 1, owned = 0, contentKey = null, versionId = null }) {`<br>`src/server/library/scanner.js:47` `const identity = identityOf(parsed);`<br>`src/server/library/content-key.js:5` `export function createContentHash() {`<br>`src/server/db/migrations/022_local_file_content_key.sql:2` `ALTER TABLE local_file ADD COLUMN content_key TEXT;`<br>`src/server/waterfall/repository.js:48` `const current = latestVersionRows(pageVersions);`<br>`src/server/waterfall/repository.js:67` `? files.filter((file) => !ownSet.has(file) && byIdentity(file))`<br>`src/server/waterfall/repository.js:79` `statusFile: verifiable ? usable ?? ownCurrent[0] ?? sharedCurrent[0] ?? null : null,`<br>`src/server/library/naming.js:92` `export function parseImageName(fileName) {` | `exit 0; # pass 16; # fail 0`。ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留 |
| 727 GM-235 | 已实现 。成立。下载路由无单图忽略动作，筛选和边界入口仍由既有 filter 承担。 | `src/server/download/routes.js:4` `export function createDownloadRoutes({ service }) {`<br>`src/server/waterfall/filter.js:21` `export function excludeDownloaded(card) {`<br>`src/server/waterfall/filter.js:35` `export function downloadFilterOf(strict) {`<br>`src/server/waterfall/filter.js:55` `export function applyBoundary(cards, { markerOf, postedAtOfSource, recoveryOf }) {` | `exit 0; # pass 1; # fail 0`。ok 1 - 727 无单图忽略/不感兴趣独立功能，既有下载状态与 DPY 筛选不变 |
| 728 GM-279 | 已实现 。成立。node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs 红 exit 1：首 id 1，second created=false、reason=task_exists、id=1；绿 exit 0：second created=true、无 reason、id=2，taskCount=2／在盘 2，原路径 q3-3-p-original-v1 与 -1.jpg q3-3-p-original-v2 分别保存。repo:87 是排队取项，去重实处 :92–106。 | `src/server/download/repository.js:87` `nextPending() {`<br>`src/server/library/content-key.js:5` `export function createContentHash() {`<br>`src/server/db/migrations/023_download_task_content_key.sql:2` `ALTER TABLE download_task ADD COLUMN content_key TEXT;`<br>`src/server/db/migrations/025_version_attribution.sql:3` `ALTER TABLE download_task ADD COLUMN version_id INTEGER;` | `exit 0; # pass 5; # fail 0`。ok 1 - 728 无内容键换版：在跑旧版 + 新版请求各得自己的任务与文件 |
| 729 GM-280 | 已实现 。成立。真实库重启后已完成文件留存，未完继续，main.js:357 是正常启动接点。 | `src/server/download/runner.js:56` `repo.resumeUnfinished(clock(), runEpoch);`<br>`src/server/download/repository.js:191` `resumeUnfinished(now, runEpoch) {`<br>`src/server/main.js:357` `download.start();` | `exit 0; # pass 1; # fail 0`。ok 1 - 729 重启保留成功文件，仅恢复未完成任务 |
| 730 GM-281 | 已实现 。成立。未完恢复从完整写入开始，writer.js:31–35 重建流式临时文件，完成项目不取。 | `src/server/download/writer.js:17` `export function writeOriginal({ root, relPath, bytes }) {`<br>`src/server/download/repository.js:87` `nextPending() {` | `exit 0; # pass 1; # fail 0`。ok 1 - 730 失败后重试从头取整份并覆盖残留，成功后不再重下 |
| 731 GM-282 | 已实现 。成立。失败持久化后等待调度自动续跑，429／会话暂不可用的同源等待另见 §4。 | `src/server/download/runner.js:40` `if (repo.recordFailure(task.id, clock())) {`<br>`src/server/download/repository.js:87` `nextPending() {` | `exit 0; # pass 1; # fail 0`。ok 1 - 731 断网期间不空转、任务留队，恢复后自动完成 |
| 732 GM-284 | 待依赖 @B06-M2。成立。队列独立后台运行，进度读模型可查询；可见面板归 M2。service.js:241 为路径分配旁锚。 | `src/server/download/service.js:241` `targetRelPath: targetPathFor(decision.unit),`<br>`src/server/download/read-model.js:7` `panel() {`<br>`src/server/download/runner.js:18` `while (active < concurrency) {` | `exit 0; # pass 1; # fail 0`。ok 1 - 732 取件未结束时请求已返回，后台继续且可在任意时刻查进度 |
| 733 GM-285 | 待依赖 @B06-M2。成立。活动与失败保留，当次完成折叠，管理历史有独立持久查询；UI 待 M2。 | `src/server/download/panel.js:20` `const running = tasks.filter((task) => isActiveStatus(task.status)).map(view);`<br>`src/server/download/panel.js:22` `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)`<br>`src/server/download/repository.js:199` `listHistory() {`<br>`src/server/download/read-model.js:10` `history() {` | `exit 0; # pass 1; # fail 0`。ok 1 - 733 下载与失败保持可见，成功进可展开历史且不删文件，重启只清面板历史 |
| 734 GM-286 | 已实现 。成立。nextPending 按 id，失败继续调度。并发启动已允许，排队仍按序。 | `src/server/download/repository.js:87` `nextPending() {`<br>`src/server/download/runner.js:18` `while (active < concurrency) {`<br>`src/server/download/runner.js:40` `if (repo.recordFailure(task.id, clock())) {` | `exit 0; # pass 2; # fail 0`。ok 1 - 734 新图排在旧队列后，前一张完成才逐张按序推进 |
| 735 GM-287 | 已实现 。等内容跳过成立，禁止替换 FAIL（§5）。Q3-4 默认红 exit 1，taskCount=1，onDisk.length=1。当前绿 exit 0，taskCount=2，onDisk.length=2，第二任务已建；另场替代回落只剩 2 份，本应 3 份且既有图不变。 | `src/server/download/service.js:84` `function localCompleteOf(unit) {`<br>`src/server/download/service.js:91` `if (file.contentKey != null && !sameContent(file.contentKey, unit.contentKey)) continue;`<br>`src/server/download/admission.js:41` `if (localComplete) return { created: false, reason: 'local_complete' };`<br>`src/server/library/scanner.js:47` `const identity = identityOf(parsed);`<br>`src/server/platform/works/versions.js:83` `function versionIdOfContent({ source, sourcePid, pageKey, contentKey }) {` | `exit 0; # pass 8; # fail 0`。ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留 |
| 736 GM-299 | 已实现 。Q3-5 红：downloaded，预览与定位的实际旧路径为画师甲/910 p0 画师甲.jpg，二者实读 q3-5-p-original-1800x800；当前绿：not_downloaded，预览路径/字节与定位路径/字节均 null。准入 v2 后读面不供旧档。正式替代回落覆盖已登记文件的落库变更使链路不闭合（§5）。 | `src/server/waterfall/repository.js:48` `const current = latestVersionRows(pageVersions);`<br>`src/server/waterfall/repository.js:100` `const statusFile = selection.statusFile;`<br>`src/server/waterfall/repository.js:133` `const projectedVersions = pageVersions.map((v) => ({`<br>`src/server/waterfall/repository.js:154` `return selection.localPath != null ? { workId, relPath: selection.localPath } : null;`<br>`src/server/library/download-state.js:3` `export function downloadStateOf(file) {`<br>`src/server/library/naming.js:92` `export function parseImageName(fileName) {` | `exit 0; # pass 21; # fail 0`。ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留 |
| 737 GM-316 | 已实现 。无暂停/取消端点、重启恢复、无限重试成立。回落覆写已完成的图库文件，涉及 735 的保留缺陷（§5）。 | `src/server/download/routes.js:4` `export function createDownloadRoutes({ service }) {`<br>`src/server/download/runner.js:56` `repo.resumeUnfinished(clock(), runEpoch);`<br>`src/server/download/runner.js:40` `if (repo.recordFailure(task.id, clock())) {`<br>`src/server/download/admission.js:41` `if (localComplete) return { created: false, reason: 'local_complete' };` | `exit 0; # pass 1; # fail 0`。ok 1 - 737 无暂停取消入口；重启恢复未完成任务；失败自动重试；已完成不重下 |
| 738 GM-317 | 待依赖 @B06-M2。成立。实跑外部删除、重扫缺失、按本卡定位重下、成功后下载态和历史；UI 点击依赖 M2。loc :102 是 workId 字段，定位和状态证据另见 :99–111 与 redownload。 | `src/server/library/presence.js:23` `const present = isFile(fsOps, path.join(root, f.rel_path));`<br>`src/server/library/routes.js:65` `const relPath = body?.relPath;`<br>`src/server/download/redownload.js:6` `const card = cardsOf(artistId).find((entry) => entry.relPath === relPath);`<br>`src/server/waterfall/repository.js:102` `workId,`<br>`src/server/waterfall/repository.js:111` `downloadState: downloadStateOf(statusFile),` | `exit 0; # pass 15; # fail 0`。ok 1 - 588 缺失文件重下真实落任务行，回执 taskId 取自该行 |
| 739 GM-318 | 待依赖 @B06-M2。成立。本次完成筛选实际在 panel.js:22，持久记录 repo.listHistory 不按 runEpoch 截断。M2 承接可见历史；main.js:357 是启动旁锚。 | `src/server/download/repository.js:191` `resumeUnfinished(now, runEpoch) {`<br>`src/server/download/panel.js:20` `const running = tasks.filter((task) => isActiveStatus(task.status)).map(view);`<br>`src/server/download/read-model.js:10` `history() {`<br>`src/server/main.js:357` `download.start();` | `exit 0; # pass 1; # fail 0`。ok 1 - 739 面板历史仅本次运行；重启恢复任务成功后计入本次历史，持久记录与文件不动 |
| 1030 G02 | 已实现 。基本三站格式、旧 Y 名读取和当前 Y 响应取标签成立。联动 FAIL。合法 Y 名经过实际改名会丢词或变成重扫无法识别的名字，见 §5。 | `src/server/download/naming.js:15` `export function downloadFileName({ source, sourcePid, pageIndex, artistName, tags = [], ext }) {`<br>`src/server/download/naming.js:20` `if (source === 'y') return buildYandereFileName({ work: pid, tags, ext: extension });`<br>`src/server/library/naming.js:30` `export function buildYandereFileName({ work, tags = [], ext }) {`<br>`src/server/library/naming.js:170` `return buildYandereFileName({ work: parsed.work, tags: next, ext: parsed.ext });`<br>`src/server/download/service.js:186` `const fileName = downloadFileName({`<br>`src/server/download/card-resolver.js:63` `tags: officialTags,` | `exit 0; # pass 16; # fail 0`。ok 1 - 1030 正式 Y 名取所选站方响应标签而非卡片旧展示元数据 |
| 1031 G03 | 已实现 。当前重试、无暂停及完成内容去重的用例通过。禁止覆写既有已完成字节的实测反例见 §5。 | `src/server/download/runner.js:40` `if (repo.recordFailure(task.id, clock())) {`<br>`src/server/download/repository.js:87` `nextPending() {`<br>`src/server/download/service.js:99` `if (unit.versionId != null) {`<br>`src/server/download/service.js:104` `return fileComplete(root, unit.targetRelPath);` | `exit 0; # pass 1; # fail 0`。ok 1 - 1031 失败无限自动重试，成功后不重下，且无暂停取消入口 |
| 1066 DL-01 | 已实现 。站点选择、阈值、实得替代尺寸与流式回落基础用例通过。安全回落 FAIL。新反例在盘第三份图被覆写，见 §5。 | `src/server/download/source-selection.js:52` `if (smaller) {`<br>`src/server/download/source-selection.js:59` `lossy: true,`<br>`src/server/download/service.js:235` `const existing = repo.findActive(selected);`<br>`src/server/download/service.js:142` `if (result.bytes) {`<br>`src/server/download/transfer.js:22` `const sink = openSink(task);`<br>`src/server/download/writer.js:29` `export function createOriginalSink({ root, relPath }) {`<br>`src/server/platform/http-get.js:103` `export async function httpStream(`<br>`src/server/download/size-admission.js:13` `function assertDimensions({ width, height }, expected) {`<br>`src/server/download/size-admission.js:17` `if (expected != null && (width !== expected.width &#124;&#124; height !== expected.height)) {`<br>`src/server/db/migrations/026_download_task_expected_size.sql:3` `ALTER TABLE download_task ADD COLUMN expected_width INTEGER;`<br>`src/server/download/repository.js:134` `const reserved = activePathNamesOf();` | `exit 0; # pass 18; # fail 0`。ok 1 - 1066 替代小版实得尺寸与承诺不符：不完成、不登记本地文件 |
| 1070 RUN-04 | 已实现 。成立。无单张/整队暂停取消入口，未完成恢复与无限重试按队列机制保留。 | `src/server/download/repository.js:191` `resumeUnfinished(now, runEpoch) {`<br>`src/server/download/runner.js:56` `repo.resumeUnfinished(clock(), runEpoch);`<br>`src/server/download/routes.js:4` `export function createDownloadRoutes({ service }) {` | `exit 0; # pass 1; # fail 0`。ok 1 - 1070 未完成与失败任务重启后恢复，已完成不重下，且无暂停取消入口 |

## 3 R14-2 候选改动完备性

**R14-2 PASS。** `python -B D:/tmp/b06-m1/review-r13/candidate.py diff` 从磁盘算 SHA-256，逐字节比较 r9 manifest 的 822 件与候选的 840 件，逐行差异对照 §4 申报。实得 `modified=51, added=18, deleted=0, declared=69, missing=[], extra=[], hunks=169, uncovered=[], mismatch=[]`。两账基线在 manifest 中有旧长度及哈希，隔离树缺旧正本。两账按申报的现文件全范围核对，未把它们记作已重建旧行段。

## 4 R14-3 历轮反例复核

**R14-3 PASS 于历轮已定义反例。** `python -B D:/tmp/b06-m1/review-r13/history.py history` 对每组显式调用 `node --test --test-reporter=tap`，命令及输出在本席 `history.jsonl` 与同名 TAP，下表为候选的实得 pass/fail。新扩展反例另见 §5。

| 判项 | 回放与输出 |
|---|---|
| A1 | 720 读失败／拒绝后释放重试，2/0。 |
| A2 | 缺 P 会话、429、空响应停源与请求头，5/0。 |
| A3 | 726 跨站同内容、有键／无键状态及筛选，9/0。 |
| A4 | 738 服务端删除后重下与 588 触发，5/0。点击段 @B06-M2。 |
| A5 | 712 路由用例 2/0，Q3-6 两个历史域返键已删。独立 `rg -n 'Array.isArray\((card\|input)\.items\)\|function pageIndexOf\|ACTIVE_STATUSES\|DOWNLOAD_STATES\|result\.written' src/server` 实读批量拒绝 service.js:263、页键 platform/page-key.js:5、在办来源 task-status.js:3，无两个旧分支。服务对象自身另有测试专用返回键，见 §6。 |
| R4-1 | 目标同路径但反例字节异键，1/0。 |
| R4-2／K2 | 展示选择、外链与徽标解耦，15/0。 |
| R4-3 | `rg -n 'WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)' src tests` 命中 12 行，均在 ui-pref-catalog.js:8–59，四个常量为私有。 |
| N1 | 异键并行、队列及键算法，6/0。 |
| N2 | 同路径异键及另处等键，3/0。 |
| N3 | 一般双版本分别落盘、当前档读面，3/0。 |
| K1 | 队列、本地完成、已存在不复制，4/0。 |
| K3 | 读取展示源及有效展示行选择，5/0。 |
| K4 | 696、736 下游及删除前提，8/0。 |
| K5 | 状态持有者用例，3/0。六支历史探针另外合跑 9/0。 |

- r8 的 696。实跑 `node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs`，`B06_PROBE_ROOT` 分别指向 r8 隔离树及当前工作树。红 exit 1，`relPath=target="X/910 X.png",exists=false`，预览却读 `X/910 X-1.png`。绿 exit 0，三端皆 `X/910 X-1.png` 且 `exists=true`。
- r8 的仓储共灭。实跑 `python -B D:/tmp/b06-m1/review-r13/history.py boundaries`，把指定的 `boundaries.mjs` 原逻辑分别跑在 r8 和当前候选的授权副本，替换脚本中的写入根。候选原样 22/0。隔离停用选档时 identity 1/5、recovery 2/1（该失败用例同时读取卡片）、candidate 5/0。停用纯恢复时 identity 6/0、recovery 0/3。停用角度时 angle 0/2、navigation 6/0。停用导航时 navigation 5/1、angle 2/0。四个 `RESTORED=true`。r8 对照及候选原始 TAP 一并保留。

## 5 R14-4／R14-5 消费端与联动反证

**R14-4 FAIL，R14-5 FAIL。** 在正向用例之外，从未改动的重扫、改名、实际落盘和瀑布流消费端逆查。直接导入关系由 `python -B D:/tmp/b06-m1/review-r13/consumers.py run` 抽取并复跑。实得 `DIRECT_EDGES 194 PROD_EDGES 38 TARGETED_FILES 157`，8 组 pass 数为 107/47/32/80/91/44/28/60，均 0 fail。导入明细及范围保存为 `import-edges.json`、`consumer-tests.json`。静态导入测试无法覆盖每个调用点，SQL 由夹具真实 migrate，目录枚举由 scanner/renamer 集成路径取证，组合根调用为源码回读。以下失败发生在实际消费链，直接推翻 R14-4 和 R14-5 的全称条件。

### R13-B · 路径是否在盘只能由其中一条路径分配得知

- 正常准入从 `src/server/download/service.js:109–135` 读取当前画师目录的真实文件和在办任务目标，经 `download/naming.js:38–42` 调用 `library/naming.js:140–150` 选名。回落走 `download/repository.js:122–166`，只看任务表两列，以文件 basename 跨目录收集，占用集没有在盘文件，另有一套后缀循环。未改动的 `download/writer.js:77–78` 对既定路径直接 rename，`service.js:157–165` 将新字节键和版本登记到同一个图库行。
- 独立命令 `node --test --test-reporter=tap D:/tmp/b06-m1/review-r13/fallback-occupied-library.test.mjs`，exit 1，0 pass / 1 fail。输入在 `Audit/yande.re 910-1.png` 先放已有的有效 PNG 并登记图库，但无下载任务。v1 正在取替代 JPG，v2 正常完成于 `Audit/yande.re 910.png` 后才放行原替代验证。证伪回落实际写到 `-1.png`，该 PNG 的 MD5 从 `f1e80e6d6db9b417e631769900452d4d` 变成 `1249ecca033290409e2df7be189c9f4b`，图库行变为 v1。v2 的 `ce46318d5388588c9bbae68cb8ce435b` 保持。盘上仅 2 份，应保留 3 份。
- 同画师另一个 D 卡等键共享被覆写的文件。回落前 `status:"downloaded",preview:"Audit/yande.re 910-1.png",reveal:"Audit/yande.re 910-1.png"`，回落后 `status:"not_downloaded",preview:null,reveal:null`。这把 seq 726 前段的健康基例与后段的版本保留失败区分开，同时追到 736 三个读方。直接受影响为 726 后段、735、736、1066，连带 722／737／1031 的既有文件保留义务。
- 原 r12 双任务反例当前实跑 1/0，加入真实图库占用后的同流程 0/1。双任务基例只能证明 v2 那个目标免覆写，不能证明回落尊重同目录其它已存在图片。

### R13-Y · Y 命名、改名和扫描语义分叉

- `node --test --test-reporter=tap D:/tmp/b06-m1/review-r12/y-tag-source.test.mjs` 1/0。展示标签 `cached_old_tag`，所选响应标签三枚，落名为 `Audit/yande.re 910 banana_oekaki blue_archive halo.jpg`。原带标签重扫 `tagged-rescan.test.mjs` 亦 1/0。真实字节被换成旧内容后，文件行摘要改成旧摘要、卡 `not_downloaded`、预览和定位空、重下建立任务。
- 新用例 `node --test --test-reporter=tap D:/tmp/b06-m1/review-r13/y-rename-roundtrip.test.mjs`，exit 1，0/1。初次扫描接受三个名字。实际画师改名后，`yande.re 910-1.png` 成为 `yande.re 910-1 New.png`，`parseFileIdentity=null`，重扫 `unattributed`。真实标签 `stage-2` 的下载名为 `yande.re 911 Old stage-2.png`，改名得到 `yande.re 911 New stage.png`。二者经同一次真实改名出现，输出落在 `y-rename-roundtrip.tap`。
- 运转链为 `library/renamer.js:39–56` → `library/naming.js:92–133,152–170` → `library/scanner.js:26–50`。无标签分支按旧 stem 直接拼接画师，合法的去重编号形态只在无标签正则成立。末标签的数字后缀不具备去重来源信息，解析仍无条件剥离。1030 在联动上失效，相关下游义务为改名保留身份/合法标签与重扫可识别。

### 其它对账

- `D:/tmp/b06-m1/review-r11/dl01-cross-layer.test.mjs` 在候选 4/0。已登记并且摘要与内容全等的大原图 `local_complete,taskCount:0`。尺寸同而实际超过上限的替代标失败、不登记。成功的站供 JPEG 在任务行与面板均 `lossy:1`。不合格替代切到同站原件流式并完成。这个对照只涉及已覆盖的实际流和 UI 以前的读面。
- 历史卡片跨站和普通版本分别管理见 §§1、4。展示行由既有 `waterfall/display-source.js:12,32` 输出并被解析/排序读方消费，卡片/预览/定位经同一 `waterfall/repository.js:47–80`，重下经 `download/redownload.js:6–8` 投同卡身份。B 的下游读面如实反映覆写造成的字节丢失，阻断先于读面。

## 6 R14-6／R14-8 模块边界、唯一权威及无主判定

**R14-6 FAIL，R14-8 FAIL。** 直接导入、调用方和共灭抽检用的副本证据见 §§4–5。本轮关键边界问题是下载任务仓储自行执行目标文件名分配，普通准入另有一个独立文件占用权威。去掉仓储持久化，目标文件选择仍由正常准入独立使用。去掉该分配职责，仓储其它任务 CRUD 和恢复仍成立。实际消费者会读到不同结果，见 R13-B。

| 改动模块 | 移走这个问题后同时失效的输出／主要调用方 | 判 |
|---|---|---|
| download/admission.js | 单项准入、格式拒绝、本地完成回执一起失效，service 消费。 | 通过 |
| download/card-resolver.js | 卡片到站方请求事实的解析共同消失，domain 消费。 | 通过 |
| download/domain.js | 下载组合根的默认接线、公开请求/历史/运行入口失去挂接，wiring/download-domain 消费。 | 通过 |
| download/naming.js | 目标文件名、扩展名及路径拼装共同失效，admission、source-selection、service 消费。仍经图库命名函数。 | 通过 |
| download/panel.js | 按当次运行的队列、历史和计数投影一同失效，read-model 消费。 | 通过 |
| download/repository.js | 任务行的写读、状态转换和历史失效。当前的冲突分配仍有独立业务用途，普通准入也在执行，runner 消费 retry 就跨入该职责。 | FAIL，R13-B |
| download/service.js | 请求解析归属、单项准入、执行与登记的应用入口消失，domain 消费。服务返回键另见下文。 | 返回面 FAIL |
| download/size-admission.js | 尺寸合约验证失效，内存与流式读得到同一尺寸规则；domain 注入两能力。 | 通过 |
| download/source-selection.js | 原件、小版或流式的选择策略及阈值一起失效，service 消费。 | 通过 |
| download/version-identity.js | 正式任务和本地完成使用的内容/版本相等关系消失，repository、service 消费。 | 通过 |
| library/directory.js | 文件夹一级枚举失效，renamer、scanner 的目录遍历同时缺输入。 | 通过 |
| library/naming.js | 图库路径／图片名的构造、解析、身份和改名规则一起失效，ownership、下载命名、service、scanner、renamer、瀑布流仓储消费。共灭面成立，Y 文法不一致见 R13-Y。 | 职责通过，规则一致性 FAIL |
| library/renamer.js | 图库迁移/改名选择、实际移动、失败重试与回退共同失效，库域、路由、归属修复接线消费。 | 通过 |
| library/repository.js | 图库目录、文件和本地配置的持久面共同失效，routes 装配到 scanner、presence、renamer、removal 和跨域读写。 | 通过 |
| library/routes.js | 图库请求／服务装配入口消失，http/routes.js 与 main.js 消费。 | 通过 |
| library/scanner.js | 首次、启动及手动扫描的对账输出消失，routes、main 装配后调用。 | 职责通过，死分支信号见下文 |
| main.js | 默认运行期装配及启动路径失效，入口进程消费。 | 通过 |
| platform/works/admission.js | 来源记录的准入、合并、版本写入共同失效，backfill、wiring/crawl-engine 消费。 | 通过 |
| platform/works/versions.js | 页版本查询、最新版本、按内容键确认已有版本失效，download、library、waterfall 与装配消费。 | 通过 |
| waterfall/domain.js | 瀑布流运行期整体组合消失，main.js 装配。 | 通过 |
| waterfall/page-dates.js | 页日期投影整体失效，由 domain 接到真实公开读取。 | 通过 |
| waterfall/page-identity.js | 版本页事实与页枚举共同失效，由 domain 向卡片、预览、页日期供货。 | 通过 |
| waterfall/repository.js | 选档消失时卡片的本地投影、预览、定位共同失去文件事实。仅停恢复时该三端仍过，准入页、日期、导航在其独立边界。见 §4 对照。 | 通过 |
| migrations 025／026／027 | 分别承载版本归属、替代校验尺寸、原件回落事实。真实 migrate 后由图库／下载仓储与重启用例读写。 | 通过 |

- 接口依赖。上表及 `import-edges.json` 回读跨域所用是具名出口或注入函数，如 `versions.versionIdOfContent`、`libraryRepo.upsertFile`、`pageIdentity.versionRowsOf`。内部字段由持有方经导出的对象面明确提供。R13-B 与 R13-Y 的分叉为业务权威问题。
- 组合。对 23 个变更生产 JS 从 r9 逐行差异查新增 `extends`，0 匹配。库域先前已有的 `rename-undo.js:6` 字节未变。
- 状态。 `node tools/export-contract.mjs --out D:/tmp/b06-m1/review-r13/contract.json --seqs 708-739,1030,1031,1066,1070` 得 `modules=304 seq=74/36 missing=0 state=4`。四处回读包括 main.js:52 的装配闭包（56/67/109/117 声明，142/155/182/263 赋值及延迟读）和 platformClients（95–105 写读同处），rotation-model.js:15 的旋转写读，tag-cn.js:8 的词典填充及读取，artist-focus.js:4 的注册/注销和派发。变更模块内任务与仓库用闭包或持久表，未见新增未登记的模块级可变状态。
- 体积。按代码后缀扫描 `src,tests`，`CODE_COUNT=0`。独立四校验器末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1369`。
- 无主接口。命令 `node --test --test-reporter=tap D:/tmp/b06-m1/review-r13/service-surface.test.mjs` 实得 exit 1，`unexpected:["activeCount","stop","request"]`，三者为函数。对象级直接消费经 `rg -n 'createDownloadService|service\.(requestCard\|request\|start\|stop\|activeCount\|abortForArtist)' src/server/download tests/unit/download/_fixture.js tests/integration/download/_fixture.js` 回读，生产装配读 `requestCard/start/abortForArtist`。三缺生产读者的键仍挂在 `service.js:267–272`。内部 `request()` 自身有调用，问题在返回键。Q3-6 两个域级键缺席成立，服务级接口另算。
- 另外 `rg -n 'formalYandereName|folderOf' src/server/download src/server/library` 实得 scanner.js:40 的 `formalYandereName` 未被使用，download/repository.js:13 的私有 `folderOf` 无读者。admission.js 同名函数有 :28 真实读者，与仓储对象区分。 `source-selection.js` 已无 `originalUrl` 返回，留下的是任务原件事实，`repository.js:44,69,125,157` 有真实使用。

## 7 R14-7 根因与一审对照

**R14-7 PASS。** 本轮失败按缺少的权威归并。删除对照以 `python -B D:/tmp/b06-m1/review-r13/controls.py` 运行，仅对 §4 的临时授权副本作受控变更，均实测 `RESTORED True`。

| 根因或上轮条目 | 当前事实与独立删除对照 |
|---|---|
| R12-A1 · 所选站方是 Y 正式标签权威，1030 | 已闭合。候选 `card-resolver.js:45–63,91` 的站方标签优先，旧投影反例 1/0。副本只撤掉该输入选择后重新落成 `Audit/yande.re 910 cached_old_tag.jpg`，0/1。改动触及原因。 |
| R13-Y · 缺同一套可往返的 Y 文件名身份及标签规则，1030，联动改名与扫描 | R12-A2 的基例已进扫描；构造、解析、改名共用文件中的部分函数，但现实往返仍分叉。副本只撤去 `library/naming.js:162–164` 无标签直接拼接，`-1.png` 重扫恢复、unattributed 为空，而 `stage-2` 仍变 `stage`，用例仍 0/1。正式标签投影不是原因。两种分叉共享同一文法缺口，见 §5。 |
| R13-B · 缺正常准入与替代回落共用的真实占用事实，726 后段、735、736、1066，涉及 722／737／1031 的保留段 | R12-B 的双任务反例已被避开。副本只撤去扫历史任务的新增循环，基例仍 1/0，因为有效集已经吃进自己的回落名。撤掉两份任务占用查询即再现 v2 被旧件覆盖，0/1，盘上仅 1 份。原候选加入第三份无任务图库图即覆盖，事实仍分两套，见 §5。 |
| R12-C · 账锚缺准确承载点，711、712、723、728、732 等 | 路径与行号存在、两账全等，36 个 ev 执行成功。回读发现 711/723/728 指到 repository.js:87 取下一项，负责页持久化的是 :43–63，负责去重的是 :92–106。712 实际批量判断是 service.js:263，账指 :262 对象门禁。732 指向 :241 路径分配，而运行/读端由同一行另两个锚点承载。证据可追到，记录仍有旁锚或错锚，程序缺陷另按 Y／B 计。删除账字段不改变执行链。 |
| R12-D · 选档无消费者的 `originalUrl`，1066 | 已闭合。对照 `source-selection.js:35–67` 无该键。已运行 DL-01 四条跨层用例，正常原件任务行仍是实际消费者。 |
| R13-S · 服务返回面高于实际生产依赖，涉及 708–739 的下载服务边界 | Q3-6 指定两域键已移除。另有 `service.js:267–272` 上三键留在生产工厂的返回面，域装配不消费。副本去掉这三个返回键，仍能启动、请求、按画师终止，实得 `keys:["abortForArtist","requestCard","start"],final:"aborted"`，1/0。缺陷为导出边界，无需改内部执行。 |

一审 r21 §3.7、§6 与本席在 R12-A1、R12-D 和指定 Q3 反例上同判。分歧计四处，分别为 R12-A2 的改名重扫全链（R13-Y）、R12-B 的真实占用（R13-B）、R12-C 的功能锚精度，以及服务自身的测试专用键（R13-S）。其中两处运行缺陷、一处接口边界、一处记录精度。未将同一根因在多个判据中的失败重复归因为多个根因。

ROOTCAUSE_ALIGN: 分歧 4

## 8 结论

| 共用判据 | 判定 |
|---|---|
| Q3-1—Q3-6 | PASS 6。红绿共 12 次显式执行。 |
| R14-1 功能完整 | FAIL。36 行逐项 ev 均执行成功，合计 157 条通过（逐行重复运行有重复计数），两账一致，8 条指向 M2。跨层反例推翻相关行的完成声明，数个 loc 仍是旁锚。 |
| R14-2 改动完备 | PASS。69 件／169 行段均有申报，证据边界见 §3。 |
| R14-3 原 FAIL 复核 | PASS。指定历史基例逐组跑完，r8 两件独立复核。 |
| R14-4 消费端 | FAIL。真实改名、重扫、回落写入和读方在新反例中失败。 |
| R14-5 改动与未改动路径联动 | FAIL。真实文件占用、Y 文件身份和标签没有跨入口保持。 |
| R14-6 模块化 | FAIL。仓储将独立的目标名分配混入状态存储，且返回面存在测试专用键。组合、状态登记、体积通过。 |
| R14-7 根因及两审对照 | PASS。按独立实测分为 B、Y、S 与记账精度，历史已闭合项有对照。 |
| R14-8 单点与无主判定 | FAIL。两份路径占用与后缀策略，Y 命名/解析分叉，生产工厂暴露三键仅测试读取。 |

按最高要求逐项，①功能完整 FAIL，见 §2、§5。②模块化 FAIL，见 §6。③禁止补丁套补丁 FAIL，路径占用仍重复。④禁止无主判定 FAIL，见 R13-S。⑤修改空间 FAIL，同一目标文件占用和 Y 名组成分别被多个入口解释。没有判勾选表终局状态。

`python -B D:/tmp/b06-m1/review-r13/candidate.py end` 实得 `FILES 840 DRIFT []`。取证限指定、逐行和受影响用例。全量产品测试、构建、e2e、Playwright 依派单边界未执行。

B06_M1_BUILD_REVIEW_SECOND_R13: PASS 9 / FAIL 5
