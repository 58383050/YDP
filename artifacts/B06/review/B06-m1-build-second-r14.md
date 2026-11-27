SECOND_REVIEW_FULL: FAIL/5

# B06 M1 施工全量二审 r14

## 0 派单边界与候选

派单越界检查：无

四项分别核对。① 派单只规定审核取证与落盘顺序。② 结论格式和禁以既往 PASS 免验的条款均不预判结果。③ r9 快照、T9 申报及 r13 根因表分别用于字节基准、待核声明及历史反例，清单和 2026-11-25 用户裁定提供本轮要求。④ 范围块为 B06、32 条连续编号加 4 条单列编号，报告目录与席位路径一致，实际写入限本席报告及指定临时目录。

`node tools/check-dispatch.mjs --strict D:/tmp/b06-m1/dispatch-second.md` 实得 `five-lines=11`、`scope BATCH=B06 SEQ=708-739,1030,1031,1066,1070 MUTATE=1 条`、`method-words=0`。

候选起点自算 842 件，SHA-256 `c50139cba5652e4c646cc2862d84bd0406d59cca69f95b396f0aea87620db30d`。摘要使用按路径排序的相对路径／字节数／内容哈希清单。体积扫描代码后缀实得 `oversize: []`。

## 1 功能完整与 36 条 seq（R14-1）

实跑 `node --test --test-reporter=tap <该行 test 列的全部路径>`。表中 ev 列前数为 PASS，后数为 FAIL，行级 TAP 与精确调用记录按 seq 存于 `D:/tmp/b06-m1/review-r14/seq-*.tap`、`seq-*.json`。规则文字按 `ledger/rules.jsonl` 的原件文件指针回读 `02_现行规则原件_已修正`，G 和后发口径仍受本单用户裁定及 M2 归属约束。

| seq / 原件规则 | 状态、依赖与独立判定 | loc 回读及补充定位 | ev 实跑摘录 |
|---|---|---|---|
| 708 GM-022 | 待依赖 @B06-M2 成立。服务端接卡身份并拒绝非显式准入，实际前端点击接线待 M2。 | `admission.js:19` `input.explicitClick !== true`；`service.js:191` `downloadSourceOf(resolved.url)`；`routes.js:10` `service.requestCard(body ?? {})`。本表短文件名在 `src/server/download/`。 | `708-explicit-click-only`、`708-card-payload`，exit 0，5 pass / 0 fail。 |
| 709 GM-023 | 已实现成立。解析和准入单位为所点单张，簇成员未展开。 | `admission.js:19` 显式点击检查；`service.js:248` `admitDownload(selected, ...)`。 | `709-cluster-single-member`，exit 0，1/0。 |
| 710 GM-024 | 已实现。基例中完整同图跳过，异键及首扫证据分别核验。 | `service.js:87` `localCompleteOf(unit)`；`admission.js:41` `reason: 'local_complete'`。 | `710-local-complete-skip`、`710-local-complete-library-scan`，exit 0，6/0。 |
| 711 GM-028 | 独立页基例绿。仓储账锚错误，实际持久化见补充定位。 | `service.js:191` 解析 URL 站点；`repository.js:71` 是 `ensurePath`，页键计算见 `service.js:195`，`page_index` 写入见 `repository.js:35–47`。 | `711-pixiv-page-unit`，exit 0，1/0。 |
| 712 GM-054 | 已实现成立。批量请求门禁只在单卡请求边界。 | `service.js:274` 拒绝数组 `card.items`；`routes.js:10` 仅调单卡。 | `712-no-batch-download`、`712-batch-route`，exit 0，2/0。 |
| 713 GM-055 | 已实现。成立。执行槽内两项并行，service 账锚仅为旁锚，实际注入见 :147–160。 | `download/runner.js:22` `const task = repo.nextPending();`<br>`download/service.js:139` `function targetPathFor(unit) {` | `713-parallel-independent`，exit 0，1/0。 |
| 714 GM-056 | 已实现。成立。失败增加次数并反复重排。 | `download/runner.js:43` `if (repo.recordFailure(task.id, clock())) {`<br>`download/repository.js:105` `recordFailure(id, now) {` | `714-continuous-retry`，exit 0，1/0。 |
| 715 GM-057 | 已实现。成立。启动时续跑未完任务。含替代回落的路径复核见 §4。 | `download/runner.js:64` `repo.resumeUnfinished(clock(), runEpoch);`<br>`download/repository.js:160` `resumeUnfinished(now, runEpoch) {` | `715-restart-resume`，exit 0，1/0。 |
| 716 GM-066 | 已实现。成立。原始格式落盘，转换拒绝；站供合格 JPEG 属 1066 单独前提。 | `download/writer.js:17` `export function writeOriginal({ root, relPath, bytes }) {`<br>`download/admission.js:22` `return { created: false, reason: 'format_conversion_not_allowed' };` | `716-original-format`, `728-content-key-algorithm`，exit 0，3/0。 |
| 717 GM-077 | 待依赖 @B06-M2。成立。运行/历史/数字面板载荷已供给，前端展开与小圆点待 M2。 | `download/panel.js:20` `const running = tasks.filter((task) => isActiveStatus(task.status)).map(view);`<br>`download/panel.js:29` `return { expandable: true, running, history, badge };`<br>`download/read-model.js:5` `export function createDownloadReadModel({ repo, runEpoch }) {` | `717-panel-progress`，exit 0，1/0。 |
| 718 GM-078 | 待依赖 @B06-M2。Panel 按 run_epoch 排已完成，本次 UI 与管理消费交 M2；仓储保留持久结果。 | `download/panel.js:21` `const history = tasks`<br>`download/repository.js:168` `listHistory() {` | `718-completed-history`，exit 0，1/0。 |
| 719 GM-088 | 已实现。成立。真移除终止队列，在办暂存不提交；另核现有抓取终止联动。 | `library/removal.js:20` `if (download) cleanups.push((artistId) => download.abortForArtist(artistId));`<br>`download/repository.js:157` `artistId,` | `719-remove-artist-terminates`, `719-removal-terminates`, `719-crawl-terminates`，exit 0，4/0。 |
| 720 GM-089 | 已实现。成立。小尺寸验图失败重试；service :139 为路径旁锚，实际验图 :150–155。 | `download/size-admission.js:32` `export async function assertOriginalAdmission(bytes, expected = null) {`<br>`download/service.js:139` `function targetPathFor(unit) {`<br>`download/runner.js:43` `if (repo.recordFailure(task.id, clock())) {` | `720-obtained-size-admission`，exit 0，3/0。 |
| 721 GM-141 | 已实现。Q3-1 PASS。命令 node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs，两根见 §3。红 exit 1、local_complete、taskCount=1、在盘 1。绿 exit 0、首 id=1、次 created=true/id=2、taskCount=2、在盘 2、第二份字节 q3-1-p-original-v2。竞态另见 §4。 | `download/service.js:87` `function localCompleteOf(unit) {`<br>`download/repository.js:82` `findActive(unit) {`<br>`library/scanner.js:54` `repo.upsertFile({`<br>`library/repository.js:105` `listAllFiles() {` | `721-real-original-skip`, `721-keyless-version-local-complete`, `710-local-complete-library-scan`, `721-latest-vs-attribution`，exit 0，9/0。 |
| 722 GM-163 | 已实现。正常路径无自动检测后重下或修复。人工触发与同版本跳过见 ev。 | `download/service.js:87` `function localCompleteOf(unit) {`<br>`download/admission.js:41` `if (localComplete) return { created: false, reason: 'local_complete' };` | `722-no-automatic-corruption-handling`，exit 0，2/0。 |
| 723 GM-201 | 已实现。基例一图一有效任务绿。需区分同页不同版本；仓储实际 findActive 见 :82–99。竞态见 §4。 | `download/repository.js:82` `findActive(unit) {`<br>`download/service.js:248` `const decision = admitDownload(selected, { localComplete: localCompleteOf(selected) });` | `723-single-valid-task`, `723-duplicate-request-route`，exit 0，3/0。 |
| 724 GM-202 | 待依赖 @B06-M2。成立。本批复用现有面板读载荷，界面保留旧进度区归 M2。 | `download/panel.js:29` `return { expandable: true, running, history, badge };`<br>`download/read-model.js:5` `export function createDownloadReadModel({ repo, runEpoch }) {`<br>`download/routes.js:17` `path: '/api/download/panel',` | `724-single-progress-panel`，exit 0，1/0。 |
| 725 GM-206 | 已实现。成立。既有路由无立即重试，执行失败仍自动重排。 | `download/runner.js:43` `if (repo.recordFailure(task.id, clock())) {`<br>`download/routes.js:10` `const result = await service.requestCard(body ?? {});` | `725-auto-retry-only`，exit 0，1/0。 |
| 726 GM-207 | 已实现。前段共享 PASS：Q3-2 红与绿，P 卡 downloaded、relPath=null，预览和定位借画师甲/302 画师甲.jpg 的 q3-2-shared。后段分别管理：Q3-2 红 downloaded、present=1、两个端取旧路径；绿 not_downloaded/present=null、预览/定位为空。命令 node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs，红 exit 1 1/1，绿 exit 0 2/0；跨异步来源和落库扩展反例见 §4。 | `download/service.js:139` `function targetPathFor(unit) {`<br>`download/writer.js:17` `export function writeOriginal({ root, relPath, bytes }) {`<br>`library/repository.js:70` `upsertFile({ artistId, relPath, present = 1, owned = 0, contentKey = null, versionId = null }) {`<br>`library/scanner.js:54` `repo.upsertFile({`<br>`db/migrations/025_version_attribution.sql:3` `ALTER TABLE download_task ADD COLUMN version_id INTEGER;` | `726-shared-content-status`, `726-shared-status-deleted-own`, `726-shared-owned-unowned`, `726-keyless-share-status`, `736-versioned-current-file`, `736-keyless-version-current-file`, `710-local-complete-library-scan`, `721-latest-vs-attribution`，exit 0，16/0。 |
| 727 GM-235 | 已实现。成立。DPY 与原有下载分类未增加单图忽略记录或动作。 | `download/routes.js:10` `const result = await service.requestCard(body ?? {});`<br>`waterfall/repository.js:111` `downloadState: downloadStateOf(statusFile),` | `727-no-single-image-ignore`，exit 0，1/0。 |
| 728 GM-279 | 已实现。Q3-3 PASS。命令 node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs，红 exit 1：首 id=1，次 created=false/reason=task_exists/id=1；绿 exit 0：次 created=true/id=2/无 reason，任务和文件各 2，分别实读 q3-3-p-original-v1 与 q3-3-p-original-v2。异步来源阶段的队列身份另见 §4。 | `download/repository.js:82` `findActive(unit) {`<br>`db/migrations/025_version_attribution.sql:3` `ALTER TABLE download_task ADD COLUMN version_id INTEGER;`<br>`db/migrations/023_download_task_content_key.sql:2` `ALTER TABLE download_task ADD COLUMN content_key TEXT;` | `728-queue-dedupe`, `728-content-key-algorithm`, `728-keyless-version-queue`，exit 0，5/0。 |
| 729 GM-280 | 已实现。成立。完成项保留，重启恢复未完成项。 | `download/repository.js:160` `resumeUnfinished(now, runEpoch) {`<br>`download/runner.js:64` `repo.resumeUnfinished(clock(), runEpoch);` | `729-restart-keeps-success`，exit 0，1/0。 |
| 730 GM-281 | 已实现。成立。请求完整流，正常临时文件写成后提交，未完整件从头走，不给已完成行重试。 | `download/writer.js:17` `export function writeOriginal({ root, relPath, bytes }) {`<br>`download/repository.js:71` `ensurePath(id, relPath, now) {` | `730-restart-from-scratch`，exit 0，1/0。 |
| 731 GM-282 | 已实现。成立。转入失败等待后按定时器重排，恢复后运行。 | `download/repository.js:112` `retry(id, now) {`<br>`download/runner.js:43` `if (repo.recordFailure(task.id, clock())) {` | `731-wait-network-recovery`，exit 0，1/0。 |
| 732 GM-284 | 待依赖 @B06-M2。成立。后台作业与读取面已落地，用户看进度的界面接线待 M2。 | `download/routes.js:10` `const result = await service.requestCard(body ?? {});`<br>`download/service.js:265` `runner.wake();` | `732-background-progress`，exit 0，1/0。 |
| 733 GM-285 | 待依赖 @B06-M2。成立。running 与失败仍见，成功项进入本次历史且留文件；展开与管理消费待 M2。 | `download/panel.js:21` `const history = tasks`<br>`download/panel.js:29` `return { expandable: true, running, history, badge };`<br>`download/repository.js:168` `listHistory() {`<br>`download/read-model.js:5` `export function createDownloadReadModel({ repo, runEpoch }) {` | `733-panel-history-visible`，exit 0，1/0。 |
| 734 GM-286 | 已实现。成立。pending 按 id 取最早并追加新项；失败不封顶。 | `download/repository.js:71` `ensurePath(id, relPath, now) {`<br>`download/runner.js:22` `const task = repo.nextPending();`<br>`download/runner.js:43` `if (repo.recordFailure(task.id, clock())) {` | `734-queue-order-infinite-retry`，exit 0，2/0。 |
| 735 GM-287 | 已实现。Q3-4 PASS。命令 node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-4-735-local-complete-counts.test.mjs。基线 exit 1，versioned 后第二请求 local_complete，taskCount=1、onDisk.length=1；候选 exit 0、created=true/id=2、taskCount=2、onDisk.length=2。跨选源等待的扩展反例见 §4。 | `download/service.js:87` `function localCompleteOf(unit) {`<br>`download/service.js:139` `function targetPathFor(unit) {`<br>`download/admission.js:41` `if (localComplete) return { created: false, reason: 'local_complete' };`<br>`library/scanner.js:54` `repo.upsertFile({` | `735-skip-without-copy`, `710-local-complete-library-scan`, `721-latest-vs-attribution`，exit 0，8/0。 |
| 736 GM-299 | 已实现。Q3-5 PASS。命令 node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-5-736-read-end-bytes.test.mjs。红 exit 1，卡 downloaded、预览/定位皆为 画师甲/910 p0 画师甲.jpg，实读均 q3-5-p-original-1800x800。绿 exit 0，卡 not_downloaded、预览路径与字节均 null、定位路径与字节均 null。跨层对账及版本竞态见 §4，扩展反例推翻完成态。 | `waterfall/repository.js:111` `downloadState: downloadStateOf(statusFile),`<br>`waterfall/repository.js:123` `function previewFacts(workId, pageKey = null) {`<br>`waterfall/repository.js:145` `function revealTarget(workId, pageKey = null) {`<br>`library/naming.js:82` `export function parseFileIdentity(fileName) {` | `736-per-card-status`, `736-download-state`, `736-danbooru-prefix-match`, `736-versioned-current-file`, `736-current-version-preview-only`, `736-deleted-preview-premise`, `736-keyless-current-file`, `736-selection-parity`, `736-keyless-version-current-file`, `710-local-complete-library-scan`, `736-tagged-y-name-rescan`，exit 0，21/0。 |
| 737 GM-316 | 已实现。正常入口无手动暂停/取消，失败重试和重启保留机制成立，完成项判定受 §4 版本竞态影响。 | `download/routes.js:10` `const result = await service.requestCard(body ?? {});`<br>`download/runner.js:64` `repo.resumeUnfinished(clock(), runEpoch);`<br>`download/runner.js:43` `if (repo.recordFailure(task.id, clock())) {`<br>`download/admission.js:41` `if (localComplete) return { created: false, reason: 'local_complete' };` | `737-no-pause-resume-retry`，exit 0，1/0。 |
| 738 GM-317 | 待依赖 @B06-M2。成立于已交付段。识别缺失保留历史、用户主动的服务端重下入口延用卡片，实际 UI 点击归 M2。 | `library/presence.js:22` `for (const f of repo.listAllFiles()) {`<br>`library/routes.js:67` `const target = repo.listAllFiles().find((f) => f.rel_path === relPath);`<br>`download/redownload.js:4` `export function createRedownload({ cardsOf, requestCard }) {`<br>`waterfall/repository.js:111` `downloadState: downloadStateOf(statusFile),` | `738-deleted-redownload`, `588-redownload-triggers`, `736-versioned-current-file`, `736-keyless-current-file`, `710-local-complete-library-scan`，exit 0，15/0。 |
| 739 GM-318 | 待依赖 @B06-M2。成立于已交付段。本次完成载荷、持久历史、重启未完成逻辑可分辨，展开与角标 UI 归 M2。 | `download/repository.js:160` `resumeUnfinished(now, runEpoch) {`<br>`download/panel.js:21` `const history = tasks`<br>`download/read-model.js:5` `export function createDownloadReadModel({ repo, runEpoch }) {` | `739-session-history`，exit 0，1/0。 |
| 1030 G02 | 已实现。P/D 文件格式与选中 Y 三标签命名基例通过。Y 改名再扫存在确定反例 R14-Y，已实现判定不成立。 | `download/naming.js:15` `export function downloadFileName({ source, sourcePid, pageIndex, artistName, tags = [], ext }) {`<br>`library/naming.js:30` `export function buildYandereFileName({ work, tags = [], ext }) {`<br>`library/naming.js:82` `export function parseFileIdentity(fileName) {`<br>`library/naming.js:149` `export function replaceArtistName(fileName, { oldNames = [], standardName }) {`<br>`download/service.js:191` `const source = downloadSourceOf(resolved.url);`<br>`download/card-resolver.js:63` `tags: officialTags,` | `1030-site-naming`, `1030-yandere-tags-naming`, `1030-tags-chain-e2e`, `708-platform-identity`, `1030-selected-y-tags-chain`，exit 0，16/0。 |
| 1031 G03 | 已实现。自动重试、不暴露手动暂停和已知完成跳过的日常基例通过。错误完成判定见 R14-V；UI 属 717/732/733 等分立归属。 | `download/runner.js:43` `if (repo.recordFailure(task.id, clock())) {`<br>`download/repository.js:112` `retry(id, now) {`<br>`download/service.js:139` `function targetPathFor(unit) {`<br>`download/service.js:248` `const decision = admitDownload(selected, { localComplete: localCompleteOf(selected) });` | `1031-infinite-retry-no-pause`，exit 0，1/0。 |
| 1066 DL-01 | 已实现。已实现于所列容量/像素/实际字节、站点会话、成功或流式回落等探针；旧夹具面迁移后复跑见 §3。 | `download/source-selection.js:35` `export function selectDownloadVersion({ candidates = [], url, ext = null, originalSize = null } = {}) {`<br>`download/source-selection.js:59` `lossy: true,`<br>`download/service.js:248` `const decision = admitDownload(selected, { localComplete: localCompleteOf(selected) });`<br>`download/service.js:139` `function targetPathFor(unit) {`<br>`download/transfer.js:9` `export function createHttpTransfer({`<br>`download/writer.js:17` `export function writeOriginal({ root, relPath, bytes }) {`<br>`download/size-admission.js:32` `export async function assertOriginalAdmission(bytes, expected = null) {`<br>`db/migrations/026_download_task_expected_size.sql:3` `ALTER TABLE download_task ADD COLUMN expected_width INTEGER;`<br>`download/repository.js:112` `retry(id, now) {` | `1066-static-version-selection`, `1066-unknown-version-size`, `1066-streaming-transfer`, `1066-pixiv-unknown-size`, `1066-alternate-size-binding`, `1066-fallback-path-collision`, `1066-fallback-occupied-library`，exit 0，19/0。 |
| 1070 RUN-04 | 已实现。成立于合法任务恢复和无用户暂停/取消入口的正常链。内部 runner 的测试专用表面见 §6。 | `download/repository.js:160` `resumeUnfinished(now, runEpoch) {`<br>`download/runner.js:64` `repo.resumeUnfinished(clock(), runEpoch);`<br>`download/routes.js:10` `const result = await service.requestCard(body ?? {});` | `1070-unfinished-resume`，exit 0，1/0。 |

36 条均核对 CSV 与 fill 的 id、loc、ev、status、depends。713—739 及单列 4 行用 `rows.py` 核原件逐值一致，708—712 的 GM_F08 原件逐条复验一致。实跑 36 组，计 158 pass、0 fail（多个 ev 重跑同一用例时按行计），28 行账报已实现、8 行待 @B06-M2。依赖点逐行保留，详细见既有 B06 M2 的面板、事件、显式卡片点击及重下接线分工（`artifacts/B06/plan.md:233`）。**R14-1 FAIL**，其中 1030 的 Y 标签往返和 710/721/726 后段/735/736 的版本正确性被 §4 的实测推翻。seq 711、723 等账锚精度在行内补录；不把锚漂另计为运行缺陷。

## 2 字节差异与申报（R14-2）

**R14-2。** `python -B D:/tmp/b06-m1/review-r14/audit.py diff` 独立枚举及 SHA-256 对比，实得 `actual=113 declared=113`。其中 20 个新增、93 个修改、无删除，集合和字节数一致。111 件能逐字节认证 r9 旧副本，`SequenceMatcher` 零上下文得到 269 个差异段，均在申报范围。本轮两份账面旧字节在指定隔离树中缺失，基准清单记旧字节数/哈希，T9 对两件分别申报现有文件完整行域 `L1-L293` 和 `L1-L38`；独立核对补充见本节下文。原始差异存 `D:/tmp/b06-m1/review-r14/diff.json`。

**结论 PASS。** 两账现行物理行分别为 292 与 37，申报覆盖完整。即使缺旧文本可定位具体删行的能力，也没有任何当前未覆盖行，按指定 SHA 基线验证两账确已变化。该证据限制单列于此。另有一件规则账外的回归用例位于 `artifacts/B06/m1/`，不计入本单 I1 对象。

## 3 双侧反例与历史阻断（Q3-1—6、R14-3）

### Q3-1—6 双侧基例

实跑 `python -B D:/tmp/b06-m1/review-r14/audit.py q3`，逐项执行 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/<下表文件>`。红侧未设 `B06_PROBE_ROOT`，绿侧设为当前工作树。全部红侧 exit 1 为业务断言失败，全部绿侧 exit 0。原始 TAP 为本席目录的 `1-q3-red.tap` 至 `6-q3-green.tap`。相关 seq 的逐行表也单独记相应输出。

| 判据及输入 | 红侧原始输出要点 | 绿侧原始输出要点 | 判 |
|---|---|---|---|
| Q3-1 `q3-1-721-same-path-keyless.test.mjs`，两 NULL 键、旧版完成再点新版 | `created:false, reason:"local_complete", taskCount:1, secondBytes:null`，盘一份，0/1。 | `first:1, second:{created:true,id:2}, taskCount:2, secondBytes:"q3-1-p-original-v2"`，盘 (2)，1/0。 | PASS |
| Q3-2 `q3-2-726-gm207-version-obligations.test.mjs`。后段旧档在盘新版未下；前段等键两站只存 Y 文件。 | 后段 `downloaded,present:1`，预览与定位均旧路径；前段 `downloaded,relPath:null`，预览和定位均 `画师甲/302 画师甲.jpg`。1/1。 | 后段 `not_downloaded,present:null,preview:null,reveal:null`；前段保留 `downloaded,relPath:null`，预览和定位均借 Y 字节，2/0。 | PASS，两段各判 |
| Q3-3 `q3-3-728-inflight-keyless.test.mjs`，首任务阻塞后换版 | 首 id 1；`second:{created:false,reason:"task_exists",id:1}`，0/1。 | 首 id 1，次 id 2、`created:true`、无 reason；`taskCount:2`、两文件实读 `q3-3-p-original-v1` 和 `q3-3-p-original-v2`，1/0。 | PASS |
| Q3-4 `q3-4-735-local-complete-counts.test.mjs`，真准入 `versioned` 后再下载 | `reason:"local_complete",taskCount:1`、目录文件数 1，0/1。 | `created:true,id:2,taskCount:2`、目录文件数 2，1/0。 | PASS |
| Q3-5 `q3-5-736-read-end-bytes.test.mjs`，真准入新版但没再下载 | `downloaded`，预览及定位均 `画师甲/910 p0 画师甲.jpg`，实际字节均 `q3-5-p-original-1800x800`，0/1。 | `not_downloaded`，预览、定位路径及所供字节四项均 null，1/0。 | PASS |
| Q3-6 `q3-6-public-surface-recovery-stop.test.mjs`，实装两域并逐对象核读者 | `waterfallDomain.recovery: present=true,prodReaders=0,testReaders=2,verdict=TEST_ONLY/ZERO_READER`；`downloadDomain.stop: true,0,1,TEST_ONLY/ZERO_READER`，0/1。 | `waterfallDomain.recovery: present=false,prodReaders=0,testReaders=1,verdict=ABSENT`，剩否定断言；`downloadDomain.stop: false,0,0,ABSENT`，1/0。 | PASS |

### R14-3 历史阻断回放

**PASS。** 本席在当前候选逐组显式执行 `python -B D:/tmp/b06-m1/review-r14/history.py history` 中的 `node --test --test-reporter=tap`。下列为通过/失败数，组名对应同名原始 TAP，完整输入路径由脚本 `test_names` 显式列出。

| 历史项 | 该项的独立实跑证据 |
|---|---|
| A1 | 读失败／拒绝后释放槽位并用原任务重试，2/0。 |
| A2 | 缺 P 会话、429、空响应不越站与指定请求头，5/0。 |
| A3 | 跨站等键与卡片、预览、定位、筛选消费者，9/0。 |
| A4 | 删除事实／后端显式重下及回归触发，5/0。 |
| A5 | 单卡与批量拒绝路由，2/0；两域表面另有 Q3-6 的 0/1 → 1/0。 |
| R4-1 | 同路径异键，1/0；Q3-1 又独立覆盖无键版本。 |
| R4-2 / K2 | 来源徽标、展示和外链解耦，15/0。 |
| R4-3 | `rg -n 'WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)' src tests`，12 命中全在 `platform/ui-pref-catalog.js:8–59`，常量未导出。 |
| N1 / N2 / N3 | 异键并行与队列、同路径与另处本地完成、版本分别落盘，分别 6/0、3/0、3/0。 |
| K1 / K3 / K4 / K5 | 内容身份与队列、展示行单点、定位与预览、登记表，分别 4/0、5/0、8/0、3/0。 |
| r8 两项 | 696 与共灭双侧见下。 |

`B06_PROBE_ROOT=<r8 隔离树或当前树>; node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs`。r8 exit 1，`previewPath:"X/910 X-1.png",target:"X/910 X.png",exists:false`；候选 exit 0，卡路径、预览、定位均为 `X/910 X-1.png` 且 `exists:true`。

`python -B D:/tmp/b06-m1/review-r14/history.py boundaries`，指定 `boundaries.mjs` 原逻辑，仅将脚本内写入根指向各自授权副本。候选未扰动 22/0，四个受控边界均 `RESTORED=true`。禁选档 identity 1/5 与 candidate 5/0（recovery 2/1 的用例也读取卡片），禁 recovery 时 identity 6/0、recovery 0/3；禁角度时角度 0/2、导航 6/0；禁导航时角度仍 2/0、导航 5/1。r8 禁导航时角度额外失败，候选关闭该耦合。

另对 r10 六件旧探针按当前夹具公开的 `controls.request/stop/activeCount` 适配，原断言保留，临时副本 9/0。r11 的 `panel/history` 与 r12 的 `stop` 也只换夹具调用，`node --test --test-reporter=tap <本席目录>/tagged-rescan-replay.test.mjs <本席目录>/dl01-replay.test.mjs` 得 5/0。旧夹具原样的 TypeError 在原始 TAP 保留。实测原件的本地完成任务数 0、合格 JPEG 三处 lossy 皆 1、实际超界 JPEG 失败且未登记、证伪后原件流式完成、Y 重扫改字节后识别为未下载并允许重下。

## 4 消费端与未改动路径联动（R14-4、R14-5）

**R14-4 FAIL，R14-5 FAIL。** 扫描真实导入得到 241 条边、40 条生产边、159 个定向测试文件。独立运行 `python -B D:/tmp/b06-m1/review-r14/history.py consumers` 的九组测试 PASS 为 103/43/30/58/56/95/22/28/56，共 491 PASS，0 FAIL。边及每条边能追到的测试写在 `edges.json`，组合根、动态注入和跨层新反例如下。静态边对应运行覆盖的具体缺格见本节末尾。

**R14-V · 下载 URL 和版本 id 来自不同的时间点。** `download/card-resolver.js:30–40,83–97` 等待 P 的已选页源，给出原件 URL 与空内容键。未改动的等待点与改动后的 `download/service.js:188–211` 联动，服务待响应到达才通过 `download/domain.js:64–65` 和 `platform/works/versions.js:66–76` 重读最新版本行。后续 `download/repository.js:34–47`、`service.js:166–175` 把所查 id 写入任务、图库。瀑布流读面同源消费这一错误归属，见 `waterfall/repository.js:47–80`；重下入口再次走 `download/redownload.js:6–8` 的同卡请求。

`$env:B06_PROBE_ROOT=(Get-Location).Path; node --test --test-reporter=tap D:/tmp/b06-m1/review-r14/source-version-race.test.mjs`，exit 1、0/1。真实 SQLite 准入 P 同页两个 NULL 键版本。真实卡片解析器调用进程内适配器，阻塞第一份已选旧响应，待 v2 准入后释放。输出 `v1:1,v2:2,firstTaskVersion:2,fileVersion:2,fileBytes:"v1-original-bytes",downloadState:"downloaded"`。预览和定位均给 `Audit/910 p0 Audit.jpg` 且均实读 v1 字节。第二次请求适配器已给新版 URL，仍 `created:false,reason:"local_complete"`，唯一实际传输是旧版 URL；没有新版字节。临时夹具以哨兵字节标识版本并替代网络，两个版本均经真实数据库准入。受影响 710、721、723/728 的身份前提、726 后段、735、736。Q3-3 在任务已进入 transfer 才准入 v2，无法覆盖早一步的选源等待窗口。

**R14-Y · Y 站改名误认真实标签。** `download/naming.js:20` 如实拼写三枚站方标签；`library/naming.js:101` 解析保持三枚。未改动调用方 `library/renamer.js:45–51` 做真正改名时，`naming.js:163–169` 先把任意形似 `-N` 的标签按画师匹配，导致先出现的错配赢过后面的精确匹配。去重后缀由 `naming.js:137–145` 追加到完整名尾，而反例的 `Old-2` 位于第一枚，确定是独立标签。

`node --test --test-reporter=tap D:/tmp/b06-m1/review-r14/y-tags-exact.test.mjs`，exit 1、0/1。实际 `yande.re 911 Old-2 Old scene.png` → `yande.re 911 New Old scene.png`，预期标签为 `["Old-2","New","scene"]`，实际 `["New","Old","scene"]`。重扫更新了改错的名字，`unattributed:[]`、图片字节不变。原 roundtrip 的末标签 `stage-2` 与去重无标签文件已修，现反例由同一处改名选择保留了分叉，涉及 1030 与既有改名消费端。

**旧 R13-B 基例已闭合。** 候选 `r13-closed.tap` 的真实回落输入含盘上旧 `-1.png` 与另一版本的新目标。原件落 `Audit/yande.re 910-2.png`、三件均在盘，另版摘要 `ce46318d5388588c9bbae68cb8ce435b` 和既有图库摘要 `f1e80e6d6db9b417e631769900452d4d` 回落前后相同，等键卡仍 downloaded，预览与定位仍为旧 `-1.png`。准入 `service.js:250–263` 和回落 `runner.js:45–49` 两入口均调用 `service.js:112–145` 的占用分配与 `download/naming.js:38` 后缀出口。R13-Y 的原基例同时通过，`stage-2` 保留，`910-1.png` 重扫识别。新反例覆盖原基例之外的选源间隙与标签位置。

**消费者复核边界。** 动态跟踪的补充组 `assembly.tap` 26/0，实跑 P 未知体积的下载域、library 的扫描/改名/路由、crawl 页事实、瀑布流单装配与页日期。14 条生产边没有静态直达测试，详见 `edges.json`。其中 download domain 接线以该组实装作证，runner 读目标扩展名以替代回落作证，renamer/scanner 的目录枚举与命名以真实目录和逐名重扫作证；`wiring/crawl-engine.js:3` 的准入注入另核现有 crawl 页事实。三个 `main.js` 入口分别回读图库装配 :182–191、版本查询 :205–223、瀑布流装配 :226–239。main 整体启动未执行，这三条只记接线回读。SQL 文件没有 ESM import 边，`downloadIntegrationFixture` 的 `migrate(db)` 实装字段并由对应行的写入和读出断言覆盖。事件层回读只证实际的生产装配与后端读取，不把 M2 的订阅接线计作 M1 已交付。由于两个真实消费者反例，R14-4/R14-5 均不能通过。

## 5 模块化四子条（R14-6）

**R14-6 FAIL。** 四子条分别核，报告先给出功能共灭，再列本轮接口问题。依赖的静态索引由 `node tools/export-contract.mjs --out D:/tmp/b06-m1/review-r14/contract.json --seqs 708-739,1030,1031,1066,1070` 实得 `modules=304 seq=74/36 missing=0 state=4`。依赖图及全部直接调用面见 §4 的 `edges.json`。本节模块名以 `src/server/` 为根。

| 模块 | 移走这个问题后的输出与直接消费者 |
|---|---|
| db/migrations/025…027（三件） | 分别移走本地版归属、替代宽高、回落原件持久化，分别失去该列组的真库证据。迁移入口由集成夹具统一执行，仓储按 schema 消费。 |
| download/admission.js | 移走单件准入，`admitDownload` 的用户显式点击、格式和本地完成判定一起无调用，消费方 service。 |
| download/card-resolver.js | 移走卡片到正式源的查询，`createCardResolver` 的停止转站、候选 URL 和站方标签一起失效，消费方 domain。 |
| download/domain.js | 移走下载域组装，队列、面板、历史、重下的组装入口整体消失，消费方 wiring/download-domain。 |
| download/naming.js | 移走下载文件的站点名及目标扩展名，四导出的命名、改扩展名、路径去重、URL 扩展名失去共同输入；admission、runner、service、source-selection 具名消费。 |
| download/panel.js | 移走运行态面板投影，`buildPanel` 的角标、在办和本次历史一起失效，消费方 read-model。 |
| download/repository.js | 移走任务行，创建、路径落库、状态变更、恢复、历史查询一起失效，消费方 domain 再注入 service/runner/read-model。R13 的目录占用分配已离开仓储；`ensurePath` 只写一列。 |
| download/runner.js | 移走执行循环，启动、唤醒、失败重排一起消失；service 是唯一生产调用方。该实际边界未消费 stop/activeCount，见 §6。 |
| download/service.js | 移走显式单卡下载编排，requestCard、任务创建、写成后登记、按画师终止一起退出产品调用链。移走测试观察则 onRunner/onRequest 可独立消失；移走无人提供的 runner 替换槽也不影响生产，违反接口职责。 |
| download/size-admission.js | 移走实得图像规格验证，内存/流式文件两个入口及同一解码断言一起失效，消费方 domain 注入 transfer/service。 |
| download/source-selection.js | 移走同站版本选择，阈值判断和候选文件回执一起消失；service 消费选择器。阈值业务实现只有一个，阈值常量的独立导出仅有存量测试引用。 |
| download/version-identity.js | 移走任务内容／版本的等同比较，`sameContent/sameVersion` 失去用途，service 和 repository 分别消费。读侧的身份时间错误见 §4。 |
| library/directory.js | 移走本地一级子目录枚举，`listSubdirs` 无输出，scanner/renamer 均失去分组；文件本身枚举仍属各自入口。 |
| library/naming.js | 移走文件/目录名文法，字符替换、站点身份、旋转同名、改名与去重消费者一起失效；`rel` 被通用路径拼接使用，非站点标签职责，属原有接口。Y 字段经 download/naming、renamer、scanner、waterfall/repository 使用。 |
| library/renamer.js | 移走对已有文件的改名与合并事务，计划、路径更新、失败复原一起失效，routes 装配。 |
| library/repository.js | 移走图库记录，文件夹与本地文件的持久读写无意义，routes 装配后按契约注入。 |
| library/routes.js | `createLibraryServices` 的服务装配由 main 使用，`createLibraryRoutes` 的 HTTP 路由由 server/routes 使用。移走 HTTP 后前者仍成立，原有双入口分工；本轮更改在装配侧注入归属，未增加新的 HTTP 职责。 |
| library/scanner.js | 移走启动/手动扫描，目录判定、文件身份、落库和缺席通知一起退出，routes 装配；删除是注入的 removal 调用。 |
| main.js | 删除组合入口则服务进程装配、依赖槽和启动编排整体退出；无业务导出。 |
| platform/works/admission.js | 移走来源记录准入，事务插入/追加/去重及其回执一起消失，backfill 与 crawl-engine 注入消费。 |
| platform/works/versions.js | 移走可版本化作品，行持久化、最新读投影与实测归属投影同失。main、library/routes、download/domain、admission、waterfall/page-identity、waterfall/repository 各只使用所需出口。 |
| waterfall/domain.js | 移走瀑布流组合入口，view/repository/pageDates 等生产组装失效，main 装配；下游不读内部闭包。 |
| waterfall/page-dates.js | 移走日期聚合，`pagesOf` 唯一输出消失，独立于选档 branch，domain 装配。 |
| waterfall/page-identity.js | 移走准入页身份，`versionRowsOf/pageKeysOf` 消失，domain 配给仓储与页面聚合。 |
| waterfall/repository.js | 移走分卡快照与当前本地档读面，卡片、预览和定位一起失去事实出口；历史的日期和 recovery 经独立模块，见两侧边界反证。 |

**依赖接口。** 上表具名导入和注入链以函数工厂及返回契约为主。r13 的外部路径分配没有迁回仓储。业务字段 `target_rel_path/version_id` 由任务行契约公开，各消费者未读写别域私有字段。新增的测试观察通道则让生产工厂曝出内部 runner 与私有请求方法，破坏该边界。详见 §6。

**组合。** `rg -n '\bextends\b' src/server src/web tests/unit tests/integration` 命中存量 `library/rename-undo.js:6`、`tests/unit/web/exit-flow.test.js:51`，均不在字节变更集合。新装配走注入。**状态。** 四项 `@state-holder` 的实扫为 main:52 的装配槽/客户端 Map（:67、:95–105、:117、:142、:155、:182、:263），artist-focus:4 的监听表、rotation-model:15 的 angles（:18–34）、tag-cn:8 的 map（:12、:21）。K5 状态用例 3/0。runner 的 `active/started` 和重命名 pending 都在工厂实例闭包；本轮无新增模块级可变状态。单文件代码体积超限 0。

## 6 唯一权威与公开面（R14-8）

**R14-8 FAIL。** 下列分别检查产品公开面及权威是否单点。

- Q3-6 的两个指定域键已删除。生产 service 自身的三个历史外露键也已拿掉。`node --test --test-reporter=tap D:/tmp/b06-m1/review-r13/service-consumed-surface.test.mjs` 实得 `keys:["abortForArtist","requestCard","start"],final:"aborted"`，1/0。独立 `rg -n 'freeNameOf|occupancy' src tests` 无命中（exit 1），T9 删除的零读模块不再留存。
- **R14-S。** `node --test --test-reporter=tap D:/tmp/b06-m1/review-r14/runner-contract.test.mjs` exit 1，0/1。实际生产构造得到 `keys:["start","stop","wake","activeCount"],prodReaders:[]`，真实的 `runner.stop`/ `runner.activeCount` 仅命中两测试夹具共 5 处，原始位置在 `runner-contract.tap`。`download/runner.js:67–71` 经新增的 `download/service.js:59,177` 把同一生产对象传给测试；`:60,277` 亦将内部 `request` 只传给测试的 onRequest。唯一生产组合根 `download/domain.js:41–66` 只传真实业务依赖，runner 的生产消费是 `service.js:265,281`。遍查 `runner: injectedRunner`／`runner:\s*` 在下载生产及两组下载测试仅命中 service:58、147，未见提供实际替代 runner 的调用方。
- `service.js:128` 的 `libraryRepo.listAllFiles?.() ?? []` 在真实组合根中只会得到方法。由 `download/domain.js:43` 注入 `library/routes.js:17` 构造的仓储，方法固定在 `library/repository.js:105`。空回退是测试桩差异下可走的分支，产品域输入已保证；与上一个测试形态扩张合并归根。
- R13-B 的目标路径分配在两个入口已合流，见 §4。R14-V 的待选原件 URL 与版本行分别取得，消费者沿同一错误归属汇聚；R14-Y 的改名确实与下载命名共用构造函数，但改名独立猜 `-N` 的身份。单一出口无法弥补进入该出口前的错误事实。

## 7 根因归并与一审对照（R14-7）

**R14-7 PASS。** 本轮阻断按缺少的权威事实归为三组。下列删除或隔离对照用 `python -B D:/tmp/b06-m1/review-r14/controls.py`，生产代码反事实只在授权临时副本执行，三件均 `RESTORED True`。

| 本轮根因及涉及 seq | 删除自检、r13 对照和整改判定 |
|---|---|
| R14-V · 缺与选源响应同时成立的版本身份，710/721/723/726 后段/728/735/736，连带完成跳过 737/1031 | 见 `download/service.js:188–211,166–175`。现整改把版本 id 引入去重、落库和读面，解决了任务建好后换版的问题。保留相同适配器、真库及读取，临时探针只移除「查源尚未完成时准入」的交错，实得原任务版本 1、当前卡未下载、预览和定位空、第二请求创建且实际获取 v2，1/0。只靠落库和读投影共用 id 不能修正源事实取自另一时点。 |
| R14-Y · 缺可往返且唯一的真实标签/命名身份，1030 | 见 `library/naming.js:137–145,163–169`，旧 R13-Y 的 `stage-2` 与无标签去重基例 1/0。候选副本仅移除对形似后缀标签的画师猜测分支，实得 `["Old-2","New","scene"]`、重扫正常，1/0；源标签投影、写盘和扫描路径均保留。已有整改修复旧用例触发点，数字后缀启发式仍可改错标签，根因未全闭合。 |
| R14-S · 生产工厂接口以测试形态扩张，708—739 的下载边界，直接涉及 713/715/719/720/737/1070 验证点 | 见 `download/runner.js:67–71`、`download/service.js:58–60,128,147,177,277`。原三键从 service 返回值移除，T9 的无读者 occupancy 也确已删除。临时副本撤掉 runner 测试键、观察钩子与未消费替换槽后，实际 service 仍启动、单卡请求、按画师终止，`final:"aborted"`，1/0。原服务内部观测经钩子转移到生产工厂边界，整改只关闭表面一层。 |
| r13 其余对照，记录项与已闭合项 | R13-B 的旧路径分叉 6/0 组内复现绿色及字节对账见 §§3–4。R12-A1 的选定 Y 标签来自站方，当缓存不同，实跑落名 `Audit/yande.re 910 banana_oekaki blue_archive halo.jpg`；R12-D 的 source-selection 输出没有 `originalUrl`，任务回落事实仍由业务栈真实读写，DL-01 旧夹具适配后 4/0。R12-C 仍见旁锚，如 711 `repository.js:71`，实际页字段行在 :35–47；36 ev 可运行，若去掉错锚不改变功能，只记记录精度。 |

一审 r24 §2 的 R14-7 无 FAIL 根因，且双方确认 T9 删除 occupancy、r13 的固定回落基例、Q3 六项通过。以本轮独立证据，分歧为 R14-V 的异步版本归属、R14-Y 的合法标签改名、R14-S 的测试专用生产接口三组。

ROOTCAUSE_ALIGN: 分歧 3

## 8 判定表与终判

| 共用判据 | 判定 | 对应实证 |
|---|---|---|
| Q3-1 | PASS | 基线旧路径误跳过，候选两任务、两文件、新字节。 |
| Q3-2 | PASS | 两义务分别取证，等键共享保留，已知旧档不供新版。 |
| Q3-3 | PASS | 基线并进旧任务，候选两回执与两份独立字节。 |
| Q3-4 | PASS | 基线 1 任务／1 文件，候选 2／2。 |
| Q3-5 | PASS | 基线预览和定位读到 v1，候选卡未下载且两端都为空。 |
| Q3-6 | PASS | 两个指定域键均为 ABSENT。 |
| R14-1 功能完整 | FAIL | 36 行逐项 ev 实跑成功，新增交错和改名反例推翻相关完成义务。 |
| R14-2 改动完备性 | PASS | 113 件全匹配，269 个可认证差异段全覆盖，两账全行域申报。 |
| R14-3 既有反例 | PASS | A1—A5、R4 三项、N1—N3、K1—K5 及 r8 两项均复核。 |
| R14-4 消费端 | FAIL | 实际版本落库、预览／定位和改名／重扫消费方读取到错误事实。 |
| R14-5 联动 | FAIL | 等待前后的选源和版本时点分离；Y 构造、改名对同一个合法标签不一致。 |
| R14-6 模块化 | FAIL | 生产 service/runner 的测试专用观察接口保留。组合、状态和体积核对通过。 |
| R14-7 根因归并 | PASS | 三个根因均有本席反证及删除对照。与一审分歧 3。 |
| R14-8 唯一权威与公开面 | FAIL | 标签身份仍有无依据推断，runner/service 仍有只为测试形态使用的公开或注入分支。 |

最高要求五项中，①由 R14-V、R14-Y 阻断；②由 R14-S 阻断；③同一版本事实分成异步选源与随后最新版本查询、同一标签事实在改名时额外猜测；④对象级空读及测试桩回退见 §6；⑤独立维护这些判断会让修改跨路径重做。三根因在五个清单判据中交叉出现，清单计 5 FAIL，根因计 3。

`python -B D:/tmp/b06-m1/review-r14/audit.py end` 实得 `files=842, sha256=c50139cba5652e4c646cc2862d84bd0406d59cca69f95b396f0aea87620db30d, drift:[]`。原件 GM_F08 的 708—712 独立核对均 `True`。审核只使用定向 Node 测试和本机临时夹具，包括文件名含 `e2e` 的 seq 1030 账载 Node 集成用例。未执行构建、产品全量测试、浏览器端到端或 Playwright。报告不作 G 勾选表终局判定。

B06_M1_BUILD_REVIEW_SECOND_R14: PASS 9 / FAIL 5
