SECOND_REVIEW_FULL: FAIL/4

# B06 M1 施工全量二审 r12

## 0 派单越界检查与候选

派单越界检查：无

逐项核对：派单给出审核动作；报告格式中的 PASS 为模板；清单承载审核判据，历史报告和快照仅供定位与对照；`BATCH=B06`、`SEQ=708-739,1030,1031,1066,1070`、`MUTATE=artifacts/B06/review/**` 与所审候选、报告路径相符。独立取证原始输出落在 `D:/tmp/b06-m1/review-r12/`。

`node D:/tmp/b05-fp.cjs` → `FILE=835 BYTES=58273 SHA=87eeb5df785a42546954cfbf63f8ef94e14b0608f3aa3a339f498613632bd049`，与 T6 申报源码/测试指纹一致。另对含两账的 837 件逐一重取哈希，`fill.json` SHA-256 为 `c28a2488e509c6dea3fca5e2e7617017e7c19f1dd148a16aef33d4ff58907d1a`，`rows-b06-all.csv` 为 `7512b4f2a1c43de933d014edb7a5c3f52989b782b2272c0bf134029aa38676f9`。

## 1 功能完整与逐 seq 取证（R14-1）

**R14-1 FAIL。** 36 行均独立执行 CSV 声明的 ev，fill/CSV 字段差异为空。需求原件逐条对账用 `python -B D:/tmp/b06-m1/review-r12/rule-rows.py`，以 seq 找到原件 JSON 的实际记录后作判断。以下 8 行待依赖均为 `@B06-M2`；服务端落点与待交付依赖点分别核对。

每行命令为 `node --test --test-reporter=tap <该行 CSV 的 test 列，分号分隔为多个显式文件参数>`。复现全部 36 个命令为 `python -B D:/tmp/b06-m1/review-r12/evidence.py rows`；实际逐行命令、完整清单及输出在 `rows.jsonl`、`seq-<seq>.tap`。

| seq 与规则 | 状态判定及现场代码 | 账面 loc 回读 | 本席 ev 实跑摘录 |
|---|---|---|---|
| 708 GM-022 | 待依赖 → 成立·待依赖。admission.js:19 显式点击门；routes.js:10 单张载荷；@B06-M2 接卡片点击。 | `src/server/download/admission.js:19 → if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };`；`src/server/download/service.js:206 → url: resolved.url,`；`src/server/download/routes.js:10 → const result = await service.requestCard(body ?? {});` | `exit 0; # pass 5; # fail 0`；`ok 1 - 708 卡片载荷直建任务，Y 站命名取 sourcePid 而非内部 workId`；`ok 5 - 708 无显式点击不建立任务，显式点击只建立被点的那一条` |
| 709 GM-023 | 已实现 → 成立。service.js:237 按单个已解析单位准入；相似簇其余成员不建任务。 | `src/server/download/admission.js:19 → if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };`；`src/server/download/service.js:237 → const decision = admitDownload(selected, { localComplete: localCompleteOf(selected) });` | `exit 0; # pass 1; # fail 0`；`ok 1 - 709 相似簇请求只落选中成员，其余簇成员不建立任务` |
| 710 GM-024 | 已实现 → 成立。service.js:84–97 对实得摘要；admission.js:41 回执 local_complete。 | `src/server/download/service.js:94 → return candidates.some(`；`src/server/download/admission.js:41 → if (localComplete) return { created: false, reason: 'local_complete' };` | `exit 0; # pass 6; # fail 0`；`ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留`；`ok 6 - 710 本地同作品同页完整文件存在则跳过建任务，已下载状态不变` |
| 711 GM-028 | 已实现 → 成立·定位有偏移。service.js:183 页号；repository.js:30 才是 pageIndex，申报 :31 为 runEpoch。 | `src/server/download/service.js:178 → const resolved = await resolveCard(card);`；`src/server/download/repository.js:31 → runEpoch,` | `exit 0; # pass 1; # fail 0`；`ok 1 - 711 多页作品只落被点页，其他页不建任务` |
| 712 GM-054 | 已实现 → 成立·定位有偏移。批量拒绝实际在 service.js:263，申报 :249 是替代版回落名；routes.js:8 为唯一请求路径。 | `src/server/download/service.js:249 → originalRelPath: version.lossy ? targetPathFor(unit) : null,`；`src/server/download/routes.js:8 → path: '/api/download/request',` | `exit 0; # pass 2; # fail 0`；`ok 1 - 712 POST 批量请求返回 400 且不落任务，单张点击建立任务`；`ok 2 - 712 批量请求被拒绝且不落任何任务，单张请求仍可用` |
| 713 GM-055 | 已实现 → 成立。runner.js:18 容量门；service.js:57 默认并发。 | `src/server/download/runner.js:18 → while (active < concurrency) {`；`src/server/download/service.js:57 → concurrency = 4,` | `exit 0; # pass 1; # fail 0`；`ok 1 - 713 进行中仍可建第二个独立任务，两条同时运行` |
| 714 GM-056 | 已实现 → 成立。runner.js:40–44 定时复排，:56 恢复；routes.js:4–22 无手动控制端点。 | `src/server/download/runner.js:40 → if (repo.recordFailure(task.id, clock())) {`；`src/server/download/repository.js:87 → );` | `exit 0; # pass 1; # fail 0`；`ok 1 - 714 失败自动重试且无暂停/取消公开面` |
| 715 GM-057 | 已实现 → 成立·定位有偏移。runner.js:56 调用 resumeUnfinished，repository.js:145–151 是恢复 SQL；申报 :120 为普通 retry 绑定。 | `src/server/download/runner.js:56 → repo.resumeUnfinished(clock(), runEpoch);`；`src/server/download/repository.js:120 → now,` | `exit 0; # pass 1; # fail 0`；`ok 1 - 715 重启后未完成（pending/running）任务自动恢复并完成` |
| 716 GM-066 | 已实现 → 成立。writer.js:17 写原始字节；admission.js:21 拒格式转换；content-key.js:5 摘要。 | `src/server/download/writer.js:17 → export function writeOriginal({ root, relPath, bytes }) {`；`src/server/download/admission.js:21 → if (input.convertTo != null && String(input.convertTo).toLowerCase() !== ext) {`；`src/server/library/content-key.js:5 → export function createContentHash() {` | `exit 0; # pass 3; # fail 0`；`ok 1 - 716 落盘字节与来源一致、扩展名保持原格式，显式转换被拒`；`ok 3 - 728 writer 不另写哈希：摘要工厂只从 content-key.js 取` |
| 717 GM-077 | 待依赖 → 成立·待依赖。panel.js:19–29 构造角标和可展开数据，read-model.js:7 读面；@B06-M2 面板交互。 | `src/server/download/panel.js:23 → .map(view);`；`src/server/download/panel.js:28 → }`；`src/server/download/read-model.js:7 → panel() {` | `exit 0; # pass 1; # fail 0`；`ok 1 - 717 进度面板带角标、可展开，失败任务保留并自动重试` |
| 718 GM-078 | 待依赖 → 成立·待依赖，定位有偏移。panel.js:19–27 运行期历史；repository.js:156–163 持久历史，申报 :128 为 UPDATE 完成条件；@B06-M2 面板展开。 | `src/server/download/panel.js:21 → const history = tasks`；`src/server/download/repository.js:128 → WHERE id = ? AND status = 'running',` | `exit 0; # pass 1; # fail 0`；`ok 1 - 718 完成后移出运行面板、本次运行历史可见，重启后面板不续列但管理历史仍在` |
| 719 GM-088 | 已实现 → 成立·定位有偏移。removal.js:20–21 分别终止下载与抓取；download/repository.js:133–140 为 abortForArtist，申报 :112 为替代任务清理。 | `src/server/library/removal.js:20 → if (download) cleanups.push((artistId) => download.abortForArtist(artistId));`；`src/server/library/removal.js:21 → if (crawl) cleanups.push((artistId) => crawl.abortForArtist(artistId));`；`src/server/crawl/engine.js:249 → function abortForArtist(artistId) {`；`src/server/download/repository.js:112 → original_size = NULL, updated_at = ?` | `exit 0; # pass 4; # fail 0`；`ok 1 - 719 抓取域终止该画师未完成任务，其他画师与已完成任务不受影响`；`ok 4 - 719 终止该画师未完成任务，其他画师不受影响，已成任务不落历史` |
| 720 GM-089 | 已实现 → 成立。size-admission.js:13–21 验证实得宽高；runner.js:40–44 按失败重试。 | `src/server/download/size-admission.js:13 → function assertDimensions({ width, height }, expected) {`；`src/server/download/service.js:142 → if (result.bytes) {`；`src/server/download/runner.js:40 → if (repo.recordFailure(task.id, clock())) {` | `exit 0; # pass 3; # fail 0`；`ok 1 - 720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成`；`ok 3 - 720 宽高同时达到 1700x770 才完成并原字节落盘` |
| 721 GM-141 | 已实现 → 成立·定位有偏移。service.js:61–104 本地实读及当前版；scanner.js:51–56 实测摘要，versions.js:83 按内容键归版；naming.js:52 是括号而非名称解析点。Q3-1 见本节。 | `src/server/download/service.js:61 → function fileComplete(root, relPath) {`；`src/server/download/service.js:84 → function localCompleteOf(unit) {`；`src/server/library/scanner.js:48 → const existing = repo.getFile(artistId, relPath);`；`src/server/platform/works/versions.js:83 → function versionIdOfContent({ source, sourcePid, pageKey, contentKey }) {`；`src/server/library/naming.js:52 → }` | `exit 0; # pass 9; # fail 0`；`ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留`；`ok 9 - 721 只有索引记录而磁盘文件缺失时不算真实完整，仍建任务重下` |
| 722 GM-163 | 已实现 → 成立。service.js:61–68 无键已归版文件以在盘非空识别；在盘损坏由用户处理。此结论覆盖需求所禁的自动损坏处理。 | `src/server/download/service.js:59 → const ignoredFsErrors = new Set(['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM']);`；`src/server/download/service.js:64 → return stat.isFile() && stat.size > 0;` | `exit 0; # pass 2; # fail 0`；`ok 1 - 722 损坏本地原图不被自动检测/重下/修复，文件原样保留`；`ok 2 - 722 下载域不提供自动损坏处理公开面` |
| 723 GM-201 | 已实现 → 成立。repository.js:73–86 有效任务身份；service.js:235–236 复用任务。 | `src/server/download/repository.js:73 → findActive(unit) {`；`src/server/download/service.js:235 → const existing = repo.findActive(selected);` | `exit 0; # pass 3; # fail 0`；`ok 1 - 723 重复 POST 返回同一任务且只落一行，不同页各自建任务`；`ok 3 - 723 等待自动重试的失败任务仍是有效任务，不会重复建` |
| 724 GM-202 | 待依赖 → 成立·待依赖。panel.js:19、read-model.js:7 与 routes.js:17 只出一份进度读面；@B06-M2 复用既有界面。 | `src/server/download/panel.js:19 → export function buildPanel({ tasks, runEpoch }) {`；`src/server/download/read-model.js:7 → panel() {`；`src/server/download/routes.js:17 → path: '/api/download/panel',` | `exit 0; # pass 1; # fail 0`；`ok 1 - 724 下载进度只复用既有可展开面板，不复制第二套进度控件或端点` |
| 725 GM-206 | 已实现 → 成立。runner.js:40–44 自动复排；routes.js:4–22 无立即重试入口。 | `src/server/download/runner.js:40 → if (repo.recordFailure(task.id, clock())) {`；`src/server/download/routes.js:4 → export function createDownloadRoutes({ service }) {` | `exit 0; # pass 1; # fail 0`；`ok 1 - 725 失败后仅由既有自动重试机制再次执行，无立即重试人工入口` |
| 726 GM-207 | 已实现 → 前段共享 PASS／后段分别管理 FAIL。前段 Q3-2B 等键跨站通过；后段 Q3-2A P 无键通过，Y 带标签重扫与旧版回落覆盖推翻后段。waterfall/repository.js:48–67 选档消费 scanner.js:39–59 的落库事实；service.js:122–126 与 249 的路径保留分叉。 | `src/server/download/service.js:89 → if (!file.present) continue;`；`src/server/download/writer.js:17 → export function writeOriginal({ root, relPath, bytes }) {`；`src/server/library/repository.js:70 → upsertFile({ artistId, relPath, present = 1, owned = 0, contentKey = null, versionId = null }) {`；`src/server/library/scanner.js:38 → // 无标签时文件名不含画师信息、目录名承载归属，不构成矛盾。P/D 文法：画师名是独立段，按 artist 段核对。`；`src/server/library/content-key.js:5 → export function createContentHash() {`；`src/server/db/migrations/022_local_file_content_key.sql:2 → ALTER TABLE local_file ADD COLUMN content_key TEXT;`；`src/server/waterfall/repository.js:48 → const current = latestVersionRows(pageVersions);`；`src/server/waterfall/repository.js:67 → ? files.filter((file) => !ownSet.has(file) && byIdentity(file))`；`src/server/waterfall/repository.js:80 → };`；`src/server/library/naming.js:84 → // 解析图片名；无法可靠解析返回 null（573 归属不确定分支）。` | `exit 0; # pass 16; # fail 0`；`ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留`；`ok 16 - 726 既有本地文件按实际字节摘要验证一致后可共享状态` |
| 727 GM-235 | 已实现 → 成立。waterfall/filter.js:21、35、55 消费下载态与 DPY 边界；download/routes.js:4–22 未增加独立忽略入口。 | `src/server/download/routes.js:4 → export function createDownloadRoutes({ service }) {`；`src/server/waterfall/filter.js:21 → export function excludeDownloaded(card) {`；`src/server/waterfall/filter.js:35 → export function downloadFilterOf(strict) {`；`src/server/waterfall/filter.js:55 → export function applyBoundary(cards, { markerOf, postedAtOfSource, recoveryOf }) {` | `exit 0; # pass 1; # fail 0`；`ok 1 - 727 无单图忽略/不感兴趣独立功能，既有下载状态与 DPY 筛选不变` |
| 728 GM-279 | 已实现 → 成立。repository.js:73 依内容身份去重；runner.js:18 顺队列推进。Q3-3 的回执和两文件字节见本节。 | `src/server/download/repository.js:73 → findActive(unit) {`；`src/server/library/content-key.js:5 → export function createContentHash() {`；`src/server/db/migrations/023_download_task_content_key.sql:2 → ALTER TABLE download_task ADD COLUMN content_key TEXT;`；`src/server/db/migrations/025_version_attribution.sql:3 → ALTER TABLE download_task ADD COLUMN version_id INTEGER;` | `exit 0; # pass 5; # fail 0`；`ok 1 - 728 无内容键换版：在跑旧版 + 新版请求各得自己的任务与文件`；`ok 5 - 728 新选择加入现有队列，按序排在已排队任务之后` |
| 729 GM-280 | 已实现 → 成立·定位有偏移。runner.js:56、main.js:357 启动恢复；repository.js:145–151 排未完成，申报 :120 为普通 retry 绑定。 | `src/server/download/runner.js:56 → repo.resumeUnfinished(clock(), runEpoch);`；`src/server/download/repository.js:120 → now,`；`src/server/main.js:357 → download.start();` | `exit 0; # pass 1; # fail 0`；`ok 1 - 729 重启保留成功文件，仅恢复未完成任务` |
| 730 GM-281 | 已实现 → 成立·定位有偏移。writer.js:17 写整份文件，transfer.js:22–44 按整份流式取件与清理；申报 repository.js:104 是替代回落注释。 | `src/server/download/writer.js:17 → export function writeOriginal({ root, relPath, bytes }) {`；`src/server/download/repository.js:104 → // 1066/DL-01：替代版被验图证伪（像素尺寸或实得体积不合格）后，重新排队转走原件流式路径。` | `exit 0; # pass 1; # fail 0`；`ok 1 - 730 失败后重试从头取整份并覆盖残留，成功后不再重下` |
| 731 GM-282 | 已实现 → 成立。runner.js:40–44 记录失败并安排下一次重试，取件恢复后同任务完成。 | `src/server/download/runner.js:40 → if (repo.recordFailure(task.id, clock())) {`；`src/server/download/repository.js:87 → );` | `exit 0; # pass 1; # fail 0`；`ok 1 - 731 断网期间不空转、任务留队，恢复后自动完成` |
| 732 GM-284 | 待依赖 → 成立·待依赖。service.js:240–255 建任务并回执；runner.js:18–28 后台并行，read-model.js:7 出进度；@B06-M2 前端进度读取。 | `src/server/download/service.js:241 → targetRelPath: targetPathFor(decision.unit),`；`src/server/download/read-model.js:7 → panel() {`；`src/server/download/runner.js:18 → while (active < concurrency) {` | `exit 0; # pass 1; # fail 0`；`ok 1 - 732 取件未结束时请求已返回，后台继续且可在任意时刻查进度` |
| 733 GM-285 | 待依赖 → 成立·待依赖，定位有偏移。panel.js:19–29 分账而不删文件，read-model.js:10 读持久历史；repository.js:128 属完成写入条件；@B06-M2 面板展开。 | `src/server/download/panel.js:21 → const history = tasks`；`src/server/download/panel.js:23 → .map(view);`；`src/server/download/repository.js:128 → WHERE id = ? AND status = 'running',`；`src/server/download/read-model.js:10 → history() {` | `exit 0; # pass 1; # fail 0`；`ok 1 - 733 下载与失败保持可见，成功进可展开历史且不删文件，重启只清面板历史` |
| 734 GM-286 | 已实现 → 成立。repository.js:68–71 按 id 领待办；runner.js:18–28、40–44 排序及自动重试。 | `src/server/download/repository.js:68 → nextPending() {`；`src/server/download/runner.js:18 → while (active < concurrency) {`；`src/server/download/runner.js:40 → if (repo.recordFailure(task.id, clock())) {` | `exit 0; # pass 2; # fail 0`；`ok 1 - 734 新图排在旧队列后，前一张完成才逐张按序推进`；`ok 2 - 734 已发任务失败后不限次数自动重试，任务行只有一条` |
| 735 GM-287 | 已实现 → 等键跳过成立，跨版本保留 FAIL。相同内容跳过证据及 Q3-4 双无键 2 任务、2 文件均绿；本轮另有旧版回落覆盖新版，见 §4。 | `src/server/download/service.js:84 → function localCompleteOf(unit) {`；`src/server/download/service.js:89 → if (!file.present) continue;`；`src/server/download/admission.js:40 → }`；`src/server/library/scanner.js:48 → const existing = repo.getFile(artistId, relPath);`；`src/server/platform/works/versions.js:83 → function versionIdOfContent({ source, sourcePid, pageKey, contentKey }) {` | `exit 0; # pass 8; # fail 0`；`ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留`；`ok 8 - 735 内容完全一致的本地文件在别处时跳过，不在目标路径复制一份` |
| 736 GM-299 | 已实现 → FAIL。waterfall/repository.js:48–80、99–110、132–154 统一消费在库身份；Q3-5 双无键场景通过，带标签扫描仍将旧字节对应的卡报 downloaded 且两读面返旧字节。 | `src/server/waterfall/repository.js:48 → const current = latestVersionRows(pageVersions);`；`src/server/waterfall/repository.js:100 → const statusFile = selection.statusFile;`；`src/server/waterfall/repository.js:133 → const projectedVersions = pageVersions.map((v) => ({`；`src/server/waterfall/repository.js:154 → return selection.localPath != null ? { workId, relPath: selection.localPath } : null;`；`src/server/library/download-state.js:3 → export function downloadStateOf(file) {`；`src/server/library/naming.js:84 → // 解析图片名；无法可靠解析返回 null（573 归属不确定分支）。` | `exit 0; # pass 20; # fail 0`；`ok 1 - 710 目标路径异键、图库他处同内容：不重复下载，已下载状态原样保留`；`ok 20 - 736 旧版仍在盘时不得冒充当前版：删除当前版后状态不是 downloaded` |
| 737 GM-316 | 已实现 → 成立。routes.js:4–22 无暂停取消；runner.js:40–44、56 重试/恢复；admission.js:41 完成跳过。 | `src/server/download/routes.js:4 → export function createDownloadRoutes({ service }) {`；`src/server/download/runner.js:56 → repo.resumeUnfinished(clock(), runEpoch);`；`src/server/download/runner.js:40 → if (repo.recordFailure(task.id, clock())) {`；`src/server/download/admission.js:41 → if (localComplete) return { created: false, reason: 'local_complete' };` | `exit 0; # pass 1; # fail 0`；`ok 1 - 737 无暂停取消入口；重启恢复未完成任务；失败自动重试；已完成不重下` |
| 738 GM-317 | 待依赖 → 成立·待依赖，定位有偏移。presence.js:23 核实磁盘，redownload.js:6 按卡定位；waterfall 仓储实际输出下载态在 :99–110，申报 :102、:112 是字段/括号；@B06-M2 画师卡片点击。 | `src/server/library/presence.js:23 → const present = isFile(fsOps, path.join(root, f.rel_path));`；`src/server/library/routes.js:65 → const relPath = body?.relPath;`；`src/server/download/redownload.js:6 → const card = cardsOf(artistId).find((entry) => entry.relPath === relPath);`；`src/server/waterfall/repository.js:102 → workId,`；`src/server/waterfall/repository.js:112 → };` | `exit 0; # pass 15; # fail 0`；`ok 1 - 588 缺失文件重下真实落任务行，回执 taskId 取自该行`；`ok 15 - 738 删除/恢复只改状态，不强制重排或重筛现有顺序` |
| 739 GM-318 | 待依赖 → 成立·待依赖，定位有偏移。panel.js:19–27 按 runEpoch 分履历，read-model.js:10 管理历史；main.js:357 启动恢复，repository.js:120 是普通 retry 绑定；@B06-M2 面板显示。 | `src/server/download/repository.js:120 → now,`；`src/server/download/panel.js:21 → const history = tasks`；`src/server/download/read-model.js:10 → history() {`；`src/server/main.js:357 → download.start();` | `exit 0; # pass 1; # fail 0`；`ok 1 - 739 面板历史仅本次运行；重启恢复任务成功后计入本次历史，持久记录与文件不动` |
| 1030 G02 | 已实现 → FAIL。三站基本格式及 Y 旧名通过；实际 Y 标签取瀑布流投影，选中 Y 响应的标签可被别站/陈旧标签替代。带标签正式路径还会被重扫拒为未归属，见 §4。 | `src/server/download/naming.js:13 → export function downloadFileName({ source, sourcePid, pageIndex, artistName, tags = [], ext }) {`；`src/server/download/naming.js:18 → if (source === 'y') {`；`src/server/download/naming.js:19 → const rest = [pid, ...tags.map((tag) => toFolderName(String(tag)).localName)].join(' ');`；`src/server/download/naming.js:22 → if (source === 'd') return D_${pid} ${artist}.${extension};`；`src/server/download/service.js:186 → const fileName = downloadFileName({`；`src/server/download/card-resolver.js:87 → tags: found.tags,` | `exit 0; # pass 15; # fail 0`；`ok 1 - 1030 tags 参数链端到端：card→service→admission→task 目标路径含完整标签表`；`ok 15 - 708/1030 pageKey 与 pageIndex 不一致即拒绝（同一事实不得两写）` |
| 1031 G03 | 已实现 → 成立。runner.js:40–44 失败复排；admission.js:41、service.js:84–104 已有合格文件跳过。 | `src/server/download/runner.js:40 → if (repo.recordFailure(task.id, clock())) {`；`src/server/download/repository.js:94 → ).changes > 0;`；`src/server/download/service.js:99 → if (unit.versionId != null) {`；`src/server/download/service.js:104 → return fileComplete(root, unit.targetRelPath);` | `exit 0; # pass 1; # fail 0`；`ok 1 - 1031 失败无限自动重试，成功后不重下，且无暂停取消入口` |
| 1066 DL-01 | 已实现 → FAIL。R11 实得尺寸/大小、单任务回落、lossy 出料已关；旧版回落夺占并覆盖已完成新版路径，关联 726/736。 | `src/server/download/source-selection.js:51 → const smaller = sameSizeSmaller(original, options);`；`src/server/download/source-selection.js:59 → lossy: true,`；`src/server/download/service.js:235 → const existing = repo.findActive(selected);`；`src/server/download/service.js:142 → if (result.bytes) {`；`src/server/download/transfer.js:22 → const sink = openSink(task);`；`src/server/download/writer.js:29 → export function createOriginalSink({ root, relPath }) {`；`src/server/platform/http-get.js:103 → export async function httpStream(`；`src/server/download/size-admission.js:13 → function assertDimensions({ width, height }, expected) {`；`src/server/download/size-admission.js:17 → if (expected != null && (width !== expected.width ／／ height !== expected.height)) {`；`src/server/db/migrations/026_download_task_expected_size.sql:3 → ALTER TABLE download_task ADD COLUMN expected_width INTEGER;` | `exit 0; # pass 17; # fail 0`；`ok 1 - 1066 替代小版实得尺寸与承诺不符：不完成、不登记本地文件`；`ok 17 - 1066 有体积证据的同尺寸小版仍优先（正例不退化）` |
| 1070 RUN-04 | 已实现 → 成立·定位有偏移。runner.js:56 与 repository.js:145–151 负责恢复；routes.js:4–22 无手动暂停取消；申报 :120 为普通 retry。 | `src/server/download/repository.js:120 → now,`；`src/server/download/runner.js:56 → repo.resumeUnfinished(clock(), runEpoch);`；`src/server/download/routes.js:4 → export function createDownloadRoutes({ service }) {` | `exit 0; # pass 1; # fail 0`；`ok 1 - 1070 未完成与失败任务重启后恢复，已完成不重下，且无暂停取消入口` |

### 重点 seq 红绿原始输出摘录

下列红态未设 `B06_PROBE_ROOT`，加载 r9 隔离候选。绿态为同一命令前设 `$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'`。本席运行入口为 `python -B D:/tmp/b06-m1/review-r12/evidence.py q3`。

- **721 / Q3-1 PASS**。反例用 P 两行 NULL 内容键、v1 已下载后换 v2。命令 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs`。红 `exit 1, pass 0, fail 1`，`# Q3_1 {"first":1,"second":{"created":false,"reason":"local_complete"},"taskCount":1,"secondBytes":null}`（摘录）。绿 `exit 0, pass 1, fail 0`，`# Q3_1 {"first":1,"second":{"created":true,"id":2},"taskCount":2,"secondBytes":"q3-1-p-original-v2"}`，在盘 `910 p0 画师甲.jpg`、`910 p0 画师甲-1.jpg`。
- **726 / Q3-2 PASS**。命令 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs`。红 `exit 1, pass 1, fail 1`，绿 `exit 0, pass 2, fail 0`。**前段共享 PASS**，只登记 Y 的 `q3-2-shared` 时，两树 P 卡均 `downloaded,present=1,relPath=null`，预览和定位均为 `画师甲/302 画师甲.jpg`。**后段分别管理在 Q3 场景通过，整行义务 FAIL**。旧字节 `q3-2-old-original` 仍在，红为 `downloaded,present=1` 且预览、定位指旧路径；绿为 `not_downloaded,present=null,preview=null,reveal=null`。Q3 以旧版仍被当作现版为红；另一场景见 R14-4／5。
- **728 / Q3-3 PASS**。命令 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs`。v1 卡在 transfer 时请求 v2。红 `exit 1, pass 0, fail 1, first=1, second={created:false,reason:"task_exists",id:1}`。绿 `exit 0, pass 1, fail 0, first=1, second={created:true,id:2}`，绿的 reason 未出料，实际 `taskCount=2,onDisk.length=2`，`910 p0 画师甲.jpg` 字节 `q3-3-p-original-v1`，`910 p0 画师甲-1.jpg` 字节 `q3-3-p-original-v2`。
- **735 / Q3-4 PASS**。命令 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-4-735-local-complete-counts.test.mjs`。两树准入 v2 都回 `result=versioned`。红 `exit 1, pass 0, fail 1, reason=local_complete, taskCount=1, onDisk.length=1`。绿 `exit 0, pass 1, fail 0, created=true, id=2, taskCount=2, onDisk.length=2`。不同扩展名与回落路径的交叉反例另见 §4。
- **736 / Q3-5 PASS**。命令 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-5-736-read-end-bytes.test.mjs`，对已在盘 v1 与未下载 v2 实际读字节。红 `exit 1, pass 0, fail 1, card=downloaded`，预览与定位都返 `画师甲/910 p0 画师甲.jpg`，两者读得 `q3-5-p-original-1800x800`。绿 `exit 0, pass 1, fail 0, card=not_downloaded, preview=null, previewBytes=null, reveal=null, revealBytes=null`；v2 预期字节 `q3-5-p-original-2000x900`。准入落 `work_version`，下载登记 `service.js:157–164`，三读出口由 `waterfall/repository.js:47–80,99–110,132–154` 同一选档点出料。真实 Y 重扫场景另有 FAIL（§4）。

## 2 改动完备性（R14-2）

**PASS。** `python -B D:/tmp/b06-m1/review-r12/evidence.py start` 对 r9 manifest 比较得到 `NEW=15 DELETED=0 MODIFIED=51`。`python -B D:/tmp/b06-m1/review-r12/diff-and-consumers.py diff` 以 SHA 确认隔离原件后逐段比对，实得 `PATHS 66 66 MISSING [] EXTRA [] MISMATCH [] HUNKS 162 UNCOVERED []`。r9 隔离树缺两账的逐行原件，仍有两账旧长度与 SHA，T6 两账均申报覆盖整个当前文件，分别 L1–293、L1–38，证据按全文件范围计。申报生成器另跑得到 `actual=66 declared=66 undeclared=0 extra_declared=0 size_mismatch=0 uncovered_hunks=0 no_iso=2 RESULT: PASS`。两账 loc 漂移属于 R14-1，变更文件及行段本身已有申报。

## 3 历轮 FAIL 与红绿复核（R14-3、Q3-1—Q3-6）

**R14-3 PASS。** `python -B D:/tmp/b06-m1/review-r12/check-more.py history` 逐组调用显式 `node --test --test-reporter=tap`，实跑结果如下，完整文件名和命令保存在 `history-run.txt`，同标签 TAP 原文在证据目录。数值为 pass/fail。

| 判项 | 反例输入及结果 |
|---|---|
| A1 | 720 读错和拒绝后的释放与重试：2/0。 |
| A2 | 1066 P 登录缺失、429、空响应不换源及 Referer：5/0。 |
| A3 | 726 跨站共享、无键和筛选消费者：9/0。 |
| A4 | 738 外删后重下、588 服务端点击触发：5/0，卡片点击依赖归 @B06-M2。 |
| A5 | 712 的 ev 独立重跑 2/0；`rg -n 'batch_not_supported\|function pageIndexOf\|DOWNLOAD_STATES\|result\.written' src --glob '*.js'` 两命中，service.js:263 是批量拒绝，platform/page-key.js:5 是页号入口。域生产返回键另查 Q3-6。 |
| R4-1 | 726 目标路径相同但摘要不同：1/0。 |
| R4-2 / K2 | 徽标和展示来源解耦、外链与来源日期：15/0。 |
| R4-3 | `rg -n '\bWATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)\b' src --glob '*.js'` 声明、消费都在 ui-pref-catalog.js:8–59。 |
| N1 | 异键在办共存、队列去重、内容键算法：6/0。 |
| N2 | 同路径异键、他处同键的实际本地完成：3/0。 |
| N3 | v1/v2 分文件且不覆盖的既有常规下载场景：3/0。 |
| K1 | 内容身份与队列/本地完成：4/0。 |
| K3 | 展示行单点：5/0。 |
| K4 | 696 定位和 736 当前版、删除前提及多版本读面：8/0。 |
| K5 | 状态持有者登记：3/0。历史反例回放另 9/0。 |

- **r8 696 定位**。运行 `node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs`，`B06_PROBE_ROOT` 分别设 r8 隔离树和当前树。红 0/1，目标为 `X/910 X.png` 且不存在。绿 1/0，`relPath/previewPath/target="X/910 X-1.png", exists=true, ok=true`。
- **r8 仓储共灭**。`python -B D:/tmp/b06-m1/review-r12/check-more.py boundaries` 在 r8 与当前候选的授权副本上运行指定的 `boundaries.mjs`，只替换根。当前原样对照 22/0。断开选档时 identity 1/5、recovery 2/1、candidate 5/0，其中 recovery 失败的集成用例还读取展示卡；断开纯恢复时 identity 6/0、recovery 0/3；断开角度时 angle 0/2、navigation 6/0；断开导航时 navigation 5/1、angle 2/0。四次恢复字节均 `RESTORED=true`，同组 r8 对照也保存。

**Q3-6 PASS。** `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs` 读取两个真实域的返回键，再按接收者检索对象级读者。红默认 r9，exit 1、0/1；绿设当前树，exit 0、1/0。缺键为绿，在返回对象上且无生产读者为红。原始 `# Q3_6` 字段如下，waterfall 当前测试命中是断言导出键缺席。

| 对象键 | 红 present／prodReaders／testReaders／verdict | 绿 present／prodReaders／testReaders／verdict |
|---|---|---|
| waterfallDomain.recovery | true／0／2／TEST_ONLY/ZERO_READER | false／0／1／ABSENT |
| downloadDomain.stop | true／0／1／TEST_ONLY/ZERO_READER | false／0／0／ABSENT |

## 4 跨层对账与消费端反证（R14-4、R14-5）

**R14-4 FAIL、R14-5 FAIL。** `python -B D:/tmp/b06-m1/review-r12/diff-and-consumers.py imports` 按解析后绝对路径找出 181 条直接 import 边，逐路径落在 `direct-imports.tsv`，§5 列出生产边和出口。运行 154 个相关 unit／integration 文件（名单 `direct-tests.txt`，六批 `consumers-*.tap`），实际分批 133、48、102、110、38、55 个通过，共 486/0。定向绿态之外，以下生产消费者对相同事实给出了可复现的冲突结果。所有探针用离线假站返回和临时 SQLite／目录，实际执行候选的请求、持久化和读面。

### R12-A1 · 下载名采用陈旧的卡片标签（1030）

`node --test --test-reporter=tap D:/tmp/b06-m1/review-r12/y-tag-source.test.mjs` → exit 1，0/1。探针让已发布 Y 卡的快照和本次 `fetchPosts` 都给非空标签。真实卡片仓储、`createCardResolver`、下载 service、下载名和落盘均参与。原始输出：

```text
# R12_TAG_SOURCE {"metadata":["cached_old_tag"],"selectedYTags":["banana_oekaki","blue_archive","halo"],"target":"Audit/yande.re 910 cached_old_tag.jpg"}
```

适配器投影 `platform/adapters/yandere.js:65` 有站方标签。请求同一次选择的文件时，`download/card-resolver.js:42–60` 取文件与选档事实，:87 另取 `found.tags`；`waterfall/repository.js:88` 的标签是库内当前展示元数据，由 `platform/works/metadata.js:17–19,46–59` 对展示标签优先级管理。用户 11‑25 的 Y 站文件名用所下帖子的 tags；本站已返回有效标签时仍使用旧的展示值，文件名实得值与选定来源事实分离。账证的 `tests/integration/download/1030-tags-chain-e2e.test.js:11–18,43` 用注入 resolver 直接给 tags，仅覆盖 resolver 之后的透传，实际 Y 取值口未被该用例进入。

### R12-A2 · 正式下载生成的带标签 Y 文件被同一候选的图库重扫拒绝（1030、726 后段、736）

`node --test --test-reporter=tap D:/tmp/b06-m1/review-r12/tagged-rescan.test.mjs` → exit 1，0/1。已确认画师名 `Audit`，站方标签为 `banana_oekaki blue_archive halo`。上传/画师归属均由真实库与发布行建立，两个正式请求均成功。把 v2 冲突路径上文件换成 v1 的有效 JPEG，执行图库扫描及存在性核实，然后读卡片、预览、定位和请求回执。以下摘录来自 `# R12_TAGGED_RESCAN`：

| 字段 | 默认站方标签 | 唯一条件变更 `B06_AUDIT_TAG=Audit` |
|---|---|---|
| 两个正式下载目标 | `Audit/yande.re 910 banana_oekaki blue_archive halo.jpg` 与 `… halo-1.jpg` | `Audit/yande.re 910 Audit blue_archive halo.jpg` 与 `… halo-1.jpg` |
| 重扫 | `updated=[]`，两件均进入 `unattributed` | `unattributed=[]`，两件均更新 |
| 冲突文件的真实字节摘要 | `125ea0cdd6c6b2e2c99cdb14e4078a67`（v1） | 同左 |
| 图库记录 | `4a5f07878df60992190c0362e697f90b`（仍 v2，versionId=2） | `125ea0cdd6c6b2e2c99cdb14e4078a67`（v1，versionId=1） |
| 当前卡／预览／定位／下载点击 | `downloaded`，预览、定位都给 v1 的 `… halo-1.jpg`；`created=true` | `not_downloaded`；预览与定位都为 null；`created=true` |
| TAP | exit 1，pass 0，fail 1 | exit 0，pass 1，fail 0 |

生成端 `download/naming.js:18–20` 允许完整站方标签直接构造。落库端 `download/service.js:157–164` 将真实摘要与版本 id 登记。再扫端 `library/scanner.js:36–46` 以标签必须含本地文件夹名为门，未到 :51–56 的字节和版本重新验证。未改动的 `library/presence.js:23` 只核存在，故 `waterfall/repository.js:47–80` 继续消费旧登记并出错，而重新请求经 `download/service.js:84–97` 实读字节，给出相反结果。标签与本地当前标准画师名是不同事实，组合后正常下载的产物也会落入这条歧路。r11 无标签的冲突名正例本轮已绿，不能覆盖带真实标签的该分支。

### R12-B · 大图替代落空时占用路径权威分裂，旧版覆盖新版（1066、726 后段、735、736）

`node --test --test-reporter=tap D:/tmp/b06-m1/review-r12/fallback-collision.test.mjs` → exit 1，0/1。真实准入建两条 Y 版本及两项任务。以 promise 停住旧版替代 JPEG，先让新版本 PNG 完成，再放行错误尺寸的替代品。重试经 `createHttpTransfer` 分块、真实流式 writer、真实 SQLite 及终态。以下摘录来自 `# R12_FALLBACK`：

```text
aReserved = aPath = bPath = Audit/yande.re 910.png
before=ce46318d5388588c9bbae68cb8ce435b (v2)
after=1249ecca033290409e2df7be189c9f4b (v1)
firstVersion=1 secondVersion=2 dataVersion=1 files=["yande.re 910.png"]
transfers: v1.jpg stream=0 → v2.png stream=0 → v1.png stream=1
expected: v2 摘要保持且文件数 2；actual: v1 摘要且文件数 1
```

`download/service.js:240–250` 为替代任务计算两个路径；`takenNamesOf` 在 :119–126 只消费在办任务的 `target_rel_path`，其 `original_rel_path` 未算占用。此后 `download/repository.js:107–118` 直接切到准入时保存的回落路径，旧任务经 `download/transfer.js:22–36` 和 `download/writer.js:77–84` 提交并将新版覆盖。两条完成任务都指同路径，图库唯一行随 v1 覆写。上轮「可回落」已实现，回落与新直接任务之间的占用不一致在全量联动下实测成立。

### 上轮 A／B／C 关闭范围

`r11-t6-clean-recheck.tap` 总计 11/0。命令为 `node --test --test-reporter=tap <证据目录>/no-tags-rescan-control.test.mjs D:/tmp/b06-m1/review-r11/dl01-cross-layer.test.mjs D:/tmp/b06-m1/probes/c-page-dates-co-death.test.mjs D:/tmp/b06-m1/probes/r19-i4-y-rename.test.mjs D:/tmp/b06-m1/probes/r19-1030-tags-e2e.test.mjs tests/integration/download/1066-alternate-full-chain.test.js`。环境 `B06_PROBE_ROOT` 为当前树。无标签 r11 探针在授权副本只加停止取件步骤，保留入队回执，消除原探针 teardown 后仍有在办的噪声。

| r11 根因 | 本轮独立结果 |
|---|---|
| A 无标签冲突名 | `# R11_RESCAN` 两件 updated、0 件 unattributed，登记摘要等于实际 v1、card=not_downloaded、preview/reveal=null、created=true。无标签与目录名标签正例已闭合。 |
| B 替代资格与读面 | `# R11_ACTUAL_BYTES` 42,610,006 B 替代对 41,943,040 B 原件，等尺寸仍 failed、registered=0；`# R11_DISPROVED_ALTERNATE` 不符后回落原件 stream=1 且 completed；`# R11_HISTORY` task、面板、管理历史都读 lossy=1。合法既有真原件回执 local_complete、taskCount=0。上轮测试的三个失败点已关闭，R12-B 为并发交叉。 |
| C 页日期另建出口 | `# C_READ` 移除本卡选档后日期仍为 `p0=100,p1=100`，仓储不再拥有页日期导出，`hasPageDatesModule=true`。 |
| r19 Y 直接名与替换 | `# R19_1030` 的目标路径完整保留五标签；`# R19_I4` 有匹配旧画师标签时改为标准名并保留其余标签。这两项断言均绿，其输入前提与 A1／A2 不同。 |

## 5 结构、体积与全量硬闸（R14-6、R14-8）

**R14-6 PASS。** `node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-m1/review-r12/contract.json` → `SNAPSHOT modules=304 seq=74/36 missing=0 state=4`。表中生产 import 来自 §4 的本席检索。判定核对了函数导出与组合注入的实际出口，以及动态方法调用。SQL、两账及测试是架构的证据；逐模块判定对象为候选所改生产模块。

| 模块 | 直接生产消费方 | 移走该问题一起失效的输出 |
|---|---|---|
| download/admission | download/service | 正式下载资格，显式、源站、格式、已完成的统一准入回执。 |
| download/card-resolver | download/domain | 卡片到下载来源、站点文件选项及卡片身份的解析。A1 属选档事实用错出口，见 §4。 |
| download/domain | wiring/download-domain | 下载域的生产仓储、取件、请求、读面及重下接线。 |
| download/naming | download/admission、service、source-selection | 这份正式下载用的基本名、格式后缀、冲突名与实际下载 URL 后缀解释。 |
| download/panel | download/read-model | 任务角标、运行中项与本次运行可展开项的面板投影。 |
| download/repository | download/domain；注入 service／runner／read-model | 任务行写入、查找、队列状态转换及任务历史。 |
| download/service | download/domain | 下载请求、去重、任务执行与图库保存的编排；遮断请求及登记后服务流程均失效。 |
| download/size-admission | download/domain | 缓冲和流式两种实得图像验证，同一尺寸和完整性语义。 |
| download/source-selection | download/service | 本次选定文件版本的 URL、扩展、模式、替代资格和回落事实。无读者字段另见 R14-8。 |
| download/version-identity | download/repository、service | 内容键等同及任务版本等同两个同源比较口。 |
| library/directory | library/renamer、scanner | 两消费方共用的子目录枚举。禁用枚举，两处均无一层子目录集合。 |
| library/naming | attribution/ownership、download/naming、service、library/renamer、scanner、waterfall/repository | 本地图库的规范目录名、文件名解码／改名、冲突名、边车与相对名称。其导出均对应本地命名。跨模块对同一 Y 文法的复写另见 R14-8。 |
| library/renamer | library/routes | 图库改名／合并的计划、预检、执行与可逆事务出口。 |
| library/repository | library/routes；注入 scanner、presence 等 | 图库文件／目录同一存储事实的查询、登记、路径状态。 |
| library/routes | http/routes、main | 图库服务装配和公开运输入口；scan/presence/rename 经各自模块供货。 |
| library/scanner | library/routes | 图库扫描的枚举、扫描判定及落库。版本判定经注入的 attributeVersion。 |
| platform/works/admission | platform/works/backfill、wiring/crawl-engine | 来站作品记录的准入、关联、版本判定和准入回执。 |
| platform/works/versions | download/domain、library/routes、main、works/admission、waterfall/page-identity、waterfall/repository | 版本记录的持久读取、插入、当前版本与内容归版。 |
| waterfall/domain | main | 瀑布流领域入口装配，卡片、恢复、排序、页日期由注入组件分供。 |
| waterfall/page-dates | waterfall/domain；注入 DPY 供货 | 发布页日期。断开本卡选档仍实读两页日期，§4 C。 |
| waterfall/page-identity | waterfall/domain | 已准入版本行和对应展示页键；撤页身份后页日期及卡片的页粒度供货均失去输入。 |
| waterfall/repository | waterfall/domain；注入卡片排序／HTTP 预览／定位／下载 | 本卡选档及卡片、预览、资源管理器定位三出口共同失去本地选择，见仓储共灭实跑。 |

- **依赖接口**。上表核了 22 个生产模块的导出入口，均以导出函数或注入对象方法消费。例如 scanner 只传 `{source,sourcePid,pageKey,contentKey}` 给归版入口，库读取方只通过 `parseFileIdentity` 和 `latestVersionRows`。各调用边地址见 `direct-imports.tsv`。
- **组合**。66 个变更路径与候选扫描对照，新增 `extends` 0。现有 `library/rename-undo.js:6` 不在差异集。
- **状态**。快照的四个代码内持有者均回读。main.js:52 的 library／authorization／recordFetcher／portObserver 槽在 :142、:155、:182、:263 各赋值，消费者经接缝读取，:97–105 在 platformClient 中维护 Map；artist-focus.js:4 由订阅/取消函数写、requestArtistFocus 广播读；rotation-model.js:15 由 rotate90/resetAngle 写、rotationOf 读；tag-cn.js:8 的映射由 ensureTags 写、translate 读。测试 `state-holder-registry` 3/0，差异集中新增模块级可变持有者 0。既有豁免 store.js 和 panel-stream.js 无字节改动。
- **体积**。`Get-ChildItem src,tests -Recurse -File` 按 12 类钩子代码后缀过滤，`CODE_FILES=804 CODE_COUNT=0 MAX=19992`。

**R14-8 FAIL。** 现候选至少有三处相关事实仍分裂，存在新增无主成员。

1. `download/card-resolver.js:87` 用展示标签给正式下载名，取件分支 :42–60 自身已读到所选 Y 记录而未输出其标签。`download/naming.js:18–20` 和 `library/naming.js:153–164` 各自构造 `yande.re <id> <tags>.<ext>`，`library/scanner.js:36–46` 又为其写独立的标签归属条件。1030 同一正式文件进入两条互不满足的消费链，证据为 §4 A1／A2。
2. `service.js:119–126,249` 对普通路径与持久回落路径认不同的占用，`repository.js:107–118` 在重试复用这份未纳入占用的路径。§4 B 得 2 条完成、1 个文件，证明正向流程的实际路径权威分裂。
3. `rg -n '\boriginalUrl\b' src/server/download tests/unit/download tests/integration/download` 仅匹配 `source-selection.js:63` 这一选档返回字段和 service／repository 之间另一路同名输入。唯一选档消费者 `service.js:247` 从 `unit.url` 重新给 `createTask`，不读取 `version.originalUrl`。`python -B D:/tmp/b06-m1/review-r12/controls.py` 在授权副本删除选档返回字段，碰撞反例摘要与文件数完全相同，三个完整替代链测试仍 3/0，最后 `RESTORED=True`。这是对象级零读者，按同名属性汇总的验证器不会区分这两个对象。

四校验器本席实跑分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1370`，输出在 `batch-plan.txt`、`schedule.txt`、`batch-table.txt`、`readers.txt`。需求包自带校验运行得到 `PASS_PACKAGE_CHECKS_ONLY`、文件 102、G 536、非 G 572，完整输出 `intake.txt`。派单证据边界为定向用例与探针，全量产品测试、构建、e2e 和 Playwright 不属于本席执行范围。

## 6 根因归并与一审对照（R14-7）

**R14-7 PASS。** 按缺失的权威归并，以下均有本席取证。删除自检的命令及对照片段见 §3／4／5，`controls.py` 的临时改动各次都恢复字节。

| 根因 | 受影响 seq、判格及位置 | 本次整改作用与删除自检 |
|---|---|---|
| R12-A1 · 正式 Y 名的标签来源没有随所选作品确定 | 1030，R14-1/4/5/8。card-resolver.js:42–60,87 → download/naming.js:18–20。 | T6 把标签透传到目标路径，解决链路丢标签。实跑把展示标签与站方值分开即分叉。T6 新增的命名产出拿掉会令前缀/标签格式退化，却无法令原来的输入成为本次响应，因此透传修掉一段，标签源仍缺。 |
| R12-A2 · 本地正式 Y 名的生成与重扫归属各判一套 | 1030、726 后段、736（旁证 696），R14-1/4/5/8。download/naming.js:18–20、library/naming.js:86–119,153–164、scanner.js:36–56、waterfall/repository.js:47–80。 | 无标签冲突名与有匹配画师标签的正例实跑通过。移走 T6 解析面，授权副本的旧标签替换用例由 1/0 变 0/1，证明解析面确实承担新增格式。保持其存在而仅换成合法但不等于目录名的站方标签，真实重扫仍拒收并供旧字节，由此确认不同标签/目录前提下仍缺同一归属契约。 |
| R12-B · 正常下载与替代回落的目标占用不是同一事实 | 1066、726 后段、735、736，R14-1/4/5/8。service.js:119–126,240–250、repository.js:107–118、writer.js:77–84。 | T4 的替代证伪校验及持久回落确实让单任务完成，r11 输出由替代反复 failed 变为原件 stream=1、completed。该回落路径在建立另一版本任务时不可见。真实流式落盘实得新版摘要被旧版替换。拿掉选档多出的 `originalUrl`，同一覆盖和单任务成功仍成立。 |
| R12-C · 两账沿用失效定位，代码与账面断言未同步 | 711、712、715、718、719、721、729、730、733、738、739、1070 等，R14-1。逐行证据在 §1。 | T6 纠正部分行，36 行 ev 均可执行，两账字段全等。剩余行从原 loc 读到普通 retry 参数、不同业务条件或括号，例如 712 :249 实为回落路径、批量拒绝在 :263。去掉两账文字证据，运行行为不变；这是可追溯性问题。 |
| R12-D · 选档回落 URL 多了一份无消费者表示 | 1066，R14-8。source-selection.js:63、service.js:247。 | 删除选档返回 `originalUrl` 后消费行为未变，三个正式替代链用例继续绿。任务行由另一份 `unit.url` 供给，故多出的返回字段与已经实现的回落功能无因果关系。 |

对照一审 r20 §§5–8。本席同意等键共享、无键双版本、DPY 读面拆出、r19 指定的多标签改名及直接落名均已成立。对一审的全绿有五处根因分歧，对应 A1（标签来源）、A2（重扫归属）、B（回落占用）、C（loc 回读）及 D（选档无读者字段）。A1／A2／B 各有独立运行反例，C／D 的源码与命令证据见 §1／5。

ROOTCAUSE_ALIGN: 分歧 5

## 7 结论

| 判据 | 结论 |
|---|---|
| Q3-1、Q3-2、Q3-3、Q3-4、Q3-5、Q3-6 | PASS 6，六条均有默认基线红及候选绿，726 两段单列。 |
| R14-1 | FAIL，逐行结果在 §1；带标签重扫、标签源与回落交叉场景推翻 1030、726 后段、735/736、1066 的完成判断，另有 loc 漂移。 |
| R14-2 | PASS，66 路径与申报一致，162 段有覆盖。 |
| R14-3 | PASS，指定历史和 r8 探针均独立复核。 |
| R14-4 | FAIL，标签选档、图库扫码与回落路径的直接消费实际失败。 |
| R14-5 | FAIL，卡片／定位／预览、重下和实际字节分歧；正常与回落路径的占用不一致。 |
| R14-6 | PASS，四项结构逐模块核对，CODE_COUNT=0。 |
| R14-7 | PASS，本轮根因逐一归并并与一审对照。 |
| R14-8 | FAIL，正式 Y 名与回落路径的规则不统一，选档返回留有无读者字段。 |

候选结束复核 `python -B D:/tmp/b06-m1/review-r12/evidence.py end` → 837 件，`DRIFT []`。两账和产品候选与取证开始时逐字节一致。

B06_M1_BUILD_REVIEW_SECOND_R12: PASS 10 / FAIL 4
