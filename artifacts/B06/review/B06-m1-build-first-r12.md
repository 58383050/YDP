FIRST_REVIEW_FULL: PASS/8

# B06 M1 施工 一审（全量 r12）

- 日期：2026-11-24
- 批次／里程碑：B06 / M1（下载执行链）
- 口径：全量＝派单 §2 全部 8 条判据 ＋ §1 全部候选文件；不抽样、不沿用 r11 结论、不以「上轮已 PASS」跳过条目。
- 结论：**PASS/8**（8 条判据全 PASS；二审 r6 的 §1／§2／§3 失败项已由整改 L 闭合，K4／K5 复核仍成立）。观察 7 项不阻断，见 §4。

## 0 本轮口径与方法

| 项 | 做法 |
|---|---|
| 候选面 | 实测：`src/server/download/**` 19、`src/server/waterfall/**` 14、`src/web/waterfall/**` 31、`tests/unit/download/**` 47、`tests/integration/download/**` 28、`tests/unit/waterfall/**` 42（合计 181 件）。派单 §1 记 11／30 为整改 L 前基数；L 新增 `released-facts.js`／`posted-at.js`／`recovery.js`／`rotation-model.js` 与 4 件用例（归属见 §1）。 |
| 逐行核账 | `fill.json` 36 行 × 108 个 `loc` 锚点按当前字节回读（自写解析器 `D:/tmp/r12/rows.mjs`，行号直取）；`ev` 49 个文件逐个单跑（`D:/tmp/r12/ev.txt`）。 |
| 复现 | gate 全套、I2 定向清单、K4 两探针＋commutation、K5 绿态、旧版预览自建探针，全部由本席自跑；红态核报告留存的原始输出。 |
| 不采信 | 散文、施工声明、`fill.json` 自报状态；状态只在有实跑证据时成立。 |
| 未跑 | e2e／Playwright（派单 §5 禁止）；Vue 模板层以全量用例与模型单测为证。 |

## 1 候选面与声明改动（I1 前置）

声明集＝`report-b06-m1-fix-k4.md`／`-k5.md`／`-l.md` ＋ `fix-l-commutation.txt`／`fix-l-green-new.txt` ＋ 派单 §1 目录面。
本轮（整改 L 后）字节改动窗口＝mtime ≥ 2026-11-24 19:40；窗口内共 31 件，其中 §1 面内 21 件、面外 10 件。

| 归属 | 文件 |
|---|---|
| 报告直接点名（9） | `waterfall/released-facts.js`、`posted-at.js`、`recovery.js`、`repository.js`、`domain.js`、`web/waterfall/rotation-model.js`、`preview-model.js`、`tests/integration/download/726-shared-status-deleted-own.test.js`、`736-current-version-preview-only.test.js` |
| 报告以用例标题／commutation 点名（4） | `tests/unit/waterfall/701-rotation-boundary.test.js`、`756-recovery-fact-boundary.test.js`、`rotation-model.test.js`、`preview-model.test.js` |
| 由申报结构推得（4） | `waterfall/order.js`（`domain.js:36–44 注入 order`）、`web/waterfall/CardActions.vue`／`WaterfallMasonry.vue`／`PreviewDialog.vue`（拆分后 import 重指 rotation-model） |
| 申报未点名（4） | `web/waterfall/WaterfallCard.vue`（仅角度注释改指 rotation-model）、`PreviewImage.vue`（仅同一注释改指）、`tests/unit/waterfall/726-display-row-single-point.test.js`、`668-display-source-authority.test.js`（随 posted-at 注入的测试适配） |
| 面外联动（10，不计 I1 面） | `src/server/main.js`、`src/server/preview/hd.js`、`tests/integration/waterfall/_waterfall-fixture.js`／`756-recovery-filter.test.js`／`dpy-filter.test.js`、`tests/unit/dpy/757-no-refresh.test.js`、`tests/unit/similarity/1068-cross-artist-reorder.test.js`／`1068-scope-cluster-projection.test.js`／`689-reordered-strict.test.js`、`tests/integration/similarity/688-order-projection.test.js` |


## 2 逐项判定

### 2.1 功能完整（36 行逐行）

方法：`fill.json` 36 行逐行取 `loc` 按当前字节回读；`ev` 49 个文件逐个单跑；`fill.json.depends` 与 `rows-b06-all.csv` 逐字段比对（脚本 `D:/tmp/r12/rows.mjs`，独立于 L 的生成器）。
回读汇总：状态分布 `已实现` 28 行（`depends` 空）、`待依赖` 8 行（全部 `@B06-M2`）；108 个锚点全部可解析、无空行；`CSV↔fill` `ROWS 36 / FIELD_MISMATCHES 0`（无 ONLY_CSV／ONLY_FILL 输出）；36 seq（708—739 共 32 ＋1030／1031／1066／1070）每个至少一件 seq 前缀用例（`BAD=0`）；49 个 ev 文件全部 `fail=0`。

| seq | id | 状态判定 | loc 回读（当前字节，摘录） | ev 实跑 pass/fail |
|---|---|---|---|---|
| 708 | GM-022 | 待依赖 `@B06-M2` 成立：服务端显式点击入口有据；前端 `api.js`／`WaterfallPage.download()` 未交付（`:362 download() {}`，`src/web` 无 `/api/download` 调用） | `admission.js:19 if (input.explicitClick !== true) return …`；`service.js:181 explicitClick: true,`；`routes.js:10 service.requestCard(body ?? {})` | 1/0 ＋ 4/0 |
| 709 | GM-023 | 已实现成立 | `admission.js:45 workId: input.workId,`；`service.js:169 return {`（单位构造） | 1/0 |
| 710 | GM-024 | 已实现成立 | `service.js:91 return candidates.some(`；`admission.js:40 if (localComplete) return …` | 1/0 |
| 711 | GM-028 | 已实现成立 | `service.js:160 const pageIndex = pageIndexOf(card.pageKey) ?? 0;`；`repository.js:28 INSERT INTO download_task`（含 page_index） | 1/0 |
| 712 | GM-054 | 已实现成立 | `service.js:222 if (Array.isArray(card.items)) … batch_not_supported`；`routes.js:8 path: '/api/download/request',`（唯一端点） | 1/0 ＋ 1/0 |
| 713 | GM-055 | 已实现成立 | `runner.js:18 while (active < concurrency) {`；`service.js:53 clock,`（注入面） | 1/0 |
| 714 | GM-056 | 已实现成立 | `runner.js:40 if (repo.recordFailure(task.id, clock())) {`（`:41–44` 定时重试）；`repository.js:90 now,` | 1/0 |
| 715 | GM-057 | 已实现成立 | `runner.js:56 repo.resumeUnfinished(clock(), runEpoch);`；`repository.js:117 runEpoch,` | 1/0 |
| 716 | GM-066 | 已实现成立 | `writer.js:18 export function writeOriginal({ root, relPath, bytes }) {`；`admission.js:21 if (input.convertTo != null …`（转换拒绝） | 1/0 |
| 717 | GM-077 | 待依赖 `@B06-M2` 成立：服务端面板读面有据；面板 UI 未建（`src/web` 无下载面板组件、无 `download/panel` 调用） | `panel.js:28 return { expandable: true, running, history, badge };`；`read-model.js:7 panel() {`；`panel.js:23 const badge = { running: 0, …` | 1/0 |
| 718 | GM-078 | 待依赖 `@B06-M2` 成立（同上，历史 UI 未接） | `panel.js:21 .filter((task) => task.status === 'completed' && …`；`repository.js:125 FROM download_task WHERE status = 'completed' …` | 1/0 |
| 719 | GM-088 | 已实现成立 | `library/removal.js:20/21` 双域 cleanup；`crawl/engine.js:249 function abortForArtist(artistId) {`；`download/repository.js:109 now,` | 1/0 ＋ 1/0 ＋ 2/0 |
| 720 | GM-089 | 已实现成立 | `size-admission.js:13 if (!Number.isInteger(width) … width < 1700`；`service.js:132 if (result.bytes) await verifyOriginal(result.bytes);`；`runner.js:40` 重试 | 3/0 |
| 721 | GM-141 | 已实现成立 | `service.js:62 return stat.isFile() && stat.size > 0;`；`service.js:83 if (unit.contentKey == null) return fileComplete(…` | 2/0 |
| 722 | GM-163 | 已实现成立（负向义务）：无自动损坏处理入口，无键路径按非空文件判完成 | `service.js:59 function fileComplete(root, relPath) {`；`service.js:62` 唯一承载锚点 | 2/0 |
| 723 | GM-201 | 已实现成立 | `repository.js:58 findActive(unit) {`；`service.js:201 const existing = repo.findActive(selected);` | 2/0 ＋ 1/0 |
| 724 | GM-202 | 待依赖 `@B06-M2` 成立（面板 UI 未建；端点已有） | `panel.js:19 const running = tasks.filter((task) => isActiveStatus(task.status))…`；`read-model.js:7`；`routes.js:17 path: '/api/download/panel',` | 1/0 |
| 725 | GM-206 | 已实现成立（无立即重试路由，只内部重试） | `runner.js:40` 重试；`routes.js:4 export function createDownloadRoutes({ service }) {` | 1/0 |
| 726 | GM-207 | 已实现成立 | `service.js:86 if (!file.present) continue;`；`writer.js:18`；`library/repository.js:70 upsertFile(… contentKey = null) {`；`library/scanner.js:52 contentKey: contentKeyOfFile(…)`；`022_local_file_content_key.sql:2`；`waterfall/repository.js:87 const statusFile = usable ?? ownCurrent[0] ?? sharedCurrent[0] ?? null;`；`:132 relPath: selection.relPath,` | 3/0 ＋ 1/0 ＋ 3/0 |
| 727 | GM-235 | 已实现成立（无单图忽略端点，两谓词互斥） | `routes.js:4`；`waterfall/filter.js:21 export function excludeDownloaded(card) {`；`:35 downloadFilterOf`；`:55 applyBoundary(cards, { markerOf, postedAtOfSource, recoveryOf })` | 1/0 |
| 728 | GM-279 | 已实现成立 | `download/repository.js:63 contentKey: task.content_key,`；`023_download_task_content_key.sql:2` | 2/0 |
| 729 | GM-280 | 已实现成立 | `runner.js:56`；`repository.js:117`；`main.js:357 download.start();` | 1/0 |
| 730 | GM-281 | 已实现成立 | `writer.js:18`；`repository.js:115 UPDATE download_task SET status = 'pending', run_epoch = ?, updated_at = ?` | 1/0 |
| 731 | GM-282 | 已实现成立 | `runner.js:40`；`repository.js:83 now,` | 1/0 |
| 732 | GM-284 | 待依赖 `@B06-M2` 成立（建任务回执已出；后台进度 UI 未接） | `service.js:214 return { created: true, task };`；`read-model.js:7`；`runner.js:18` | 1/0 |
| 733 | GM-285 | 待依赖 `@B06-M2` 成立（会话历史读面有据；历史 UI 未接） | `panel.js:21`；`panel.js:23`；`repository.js:125`；`read-model.js:10 history() {` | 1/0 |
| 734 | GM-286 | 已实现成立 | `repository.js:53 nextPending() {`（ORDER BY id）；`runner.js:18/40` | 2/0 |
| 735 | GM-287 | 已实现成立（本地完成不复制） | `service.js:91`；`service.js:84 const candidates = [unit.targetRelPath];`；`admission.js:40` | 2/0 |
| 736 | GM-299 | 已实现成立（含两版并存／旧版-only／删除三态；L 后同一选择点） | `waterfall/repository.js:63 function selectCardFile(files, sources, pageIndex, pageVersions) {`；`:135 downloadState: downloadStateOf(statusFile),`；`:25 platformWorkOf`；`library/download-state.js:5 if (file.present === 0) return 'deleted';` | 1/0＋2/0＋2/0＋3/0＋1/0 |
| 737 | GM-316 | 已实现成立（仅 request/panel/history，无暂停/恢复入口） | `routes.js:4`；`runner.js:56/40`；`admission.js:40` | 1/0 |
| 738 | GM-317 | 待依赖 `@B06-M2` 成立：服务端段（present=0→deleted→重下命中当前版）有据；用户点击段 `WaterfallPage.vue:362` 空实现 | `library/presence.js:23`；`library/routes.js:54 path: '/api/library/redownload',`；`download/redownload.js:6 cardsOf(…).find((entry) => entry.relPath === relPath)`；`waterfall/repository.js:86 const ownRow = ownCurrent[0] ?? ownFiles[0] ?? null;` | 2/0＋3/0＋3/0 |
| 739 | GM-318 | 待依赖 `@B06-M2` 成立（恢复逻辑有据；历史 UI 未接） | `repository.js:113 resumeUnfinished(now, runEpoch) {`；`panel.js:21`；`read-model.js:10`；`main.js:357` | 1/0 |
| 1030 | G02 | 已实现成立（P/Y/D 三站命名） | `naming.js:14/16/17/18` 三站名式；`service.js:162 const fileName = downloadFileName({` | 1/0＋3/0 |
| 1031 | G03 | 已实现成立（无限自动重试、无暂停） | `runner.js:40`；`repository.js:90`；`service.js:83`（本地完成出口） | 1/0 |
| 1066 | DL-01 | 已实现成立（32 MiB 只触发同尺寸小版，非上限；流式） | `source-selection.js:51 const smaller = sameSizeSmaller(original, options);`；`service.js:188 const version = selectDownloadVersion({`；`transfer.js:22 const sink = openSink(task);`；`writer.js:30 createOriginalSink`；`platform/http-get.js:103 httpStream`；`size-admission.js:33 assertOriginalFileAdmission` | 4/0＋6/0 |
| 1070 | RUN-04 | 已实现成立（未完成任务重启续跑） | `repository.js:117 runEpoch,`；`runner.js:56`；`routes.js:4` | 1/0 |

判定：**PASS**。36 行状态成立：28 行有 `loc` 承载＋`ev` 实跑；8 行 `待依赖` 均写 `@B06-M2` 且依赖点为前端消费面——实测 `WaterfallPage.vue:362 download() {}` 为空、`src/web`／`src/server/http` 无 `/api/download` 调用、无下载面板组件；`rows-b06-all.csv` 738 行 note 与之一致。

### 2.2 I1 改动完备性

方法：声明集（§1 表）逐文件对照窗口内实际字节改动；面内 21 件按「新模块／新用例／机械重指／注释」分类，逐件回读其 import 与行为面。

| 方向 | 结果 |
|---|---|
| 声明→实际 | 21 件面内文件全部落在整改 L 的申报语义内：9 件直接点名、4 件按用例标题／commutation 点名、4 件由「拆分后 import 重指／domain 注入 order」推得；无申报之外的新增模块或新端点。 |
| 实际→声明 | 4 件未在申报正文点名：`WaterfallCard.vue`、`PreviewImage.vue`（两者仅把头注释里的角度持有者改指 `rotation-model`，`rg` 证实二者不 import rotation-model、不读写角度，行为零变化）；`726-display-row-single-point.test.js`、`668-display-source-authority.test.js`（随 posted-at 注入改签名适配，实跑 4/0、1/0）。列 O-1。 |
| 未申报行为改动 | 0 件：3 件 Vue 的 import 由 `preview-model` 改指 `rotation-model` 是申报拆分的机械结果；`order.js` 接收 `postedAtOfSource`／`recoveryOf` 由 `domain.js:36–44` 的申报注入推出；其余为注释或测试适配。 |
| 面外 | 10 件（§1 表末行）均为整改 L 的消费端／测试适配，不在派单 §1 面内，不计 I1；其断言由 §3 全量 1652/0 覆盖，列 O-5。 |

判定：**PASS**（面内无未申报的行为改动；4 件记录层与测试适配未点名，按内容层判为零，列观察交二审复核）。

### 2.3 I2 原 FAIL 项红→绿复现（审核席自跑）

| 项 | 自跑命令 | 实跑末行／摘录 | 结论 |
|---|---|---|---|
| A1 读故障逃出生命周期 | `node --test tests/unit/download/720-file-read-error-retry.test.js` | pass 1 / fail 0 | 绿 |
| A2 缺会话跨站取图 | `…/1066-absent-session-stop-at-source.test.js` | 3 / 0 | 绿 |
| A3 同内容跨站共享状态 | `tests/integration/download/726-cross-site-shared-status.test.js` | 3 / 0 | 绿 |
| A4 738 空函数／真触发 | `738-deleted-redownload`、`588-redownload-triggers` | 2/0、3/0 | 绿 |
| A5 零调用公开面 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1331` | 绿 |
| R4-1 同路径旧内容短路 | `726-same-path-version-boundary.test.js` | 1 / 0 | 绿 |
| R4-2 来源回链与徽标共灭 | `726-badge-source-split`、unit＋integration `external-links` | 3/0、7/0、5/0 | 绿 |
| R4-3 四偏好常量零读者 | `rg -n "WATERFALL_(THEME/COLUMNS/ANCHOR/HOTKEYS)" src tests` | 12 行全在 `ui-pref-catalog.js`（4 常量已私有，含 case 消费） | 绿 |
| N1 版本回执 | `726-version-in-flight-coexist.test.js` | 2 / 0 | 绿 |
| N2 图库重复入队 | `726-shared-status-consumers.test.js` | 5 / 0 | 绿 |
| N3 落盘覆盖旧版 | `726-version-in-flight-coexist`、`unit/download/730-restart-from-scratch` | 2/0、1/0 | 绿 |
| K1 内容身份单点 | `726-version-in-flight`、`728-queue-content-identity`、`710-local-complete-library-scan`、`735-local-complete-no-copy` | 2/0、1/0、1/0、1/0 | 绿 |
| K2 前端输出归属 | `726-badge-source-split`；`rg -n "waterfall-model" src tests tools` | 3/3；仅 `waterfall/filter.js:6` 陈旧注释（O-3） | 绿 |
| K3 展示行单点 | `726-display-row-single-point.test.js` | 4 / 0 | 绿 |
| **K4**（F1） | `node --test D:/tmp/b06-r10/probe-versioned.mjs`；`…/b06-fix-k4/probe-real726y-versioned.mjs`；核 `commutation.txt` 并自跑 `D:/tmp/b06-fix-k4/commutation.mjs` | `CARD={"rel":"a1/910 a1-1.jpg",…,"state":"downloaded"}`、`REVEAL=…-1.jpg`、`REDL_NEW=…`、`DELETED_CARD=…deleted`；Y 站版 `CARD={"relPath":"画师甲/910 画师甲-1.jpg",…}`、`AFTER_DELETE=…deleted/present:0`；commutation 文件 `pass 0 / fail 3 / RESTORED=true`，自跑同 | 绿（F1 闭合） |
| **K5**（F2） | `node --test tests/unit/waterfall/state-holder-registry.test.js`；核 `k5-red-marker.txt`／`k5-red-writer.txt`／`k5-green1.txt` | 自跑 `tests 3 / pass 3 / fail 0`；红1 `pass 0 / fail 3`（无登记行）、红2 `pass 2 / fail 1`（写方不一致）、绿 `3/0` | 绿（F2 闭合） |
| r6 §1 726 等键冲突 | `node --test D:/tmp/b06-second-r6/deleted-own-present-shared.mjs` | `pass 1 / fail 0`；`D/Y` 两卡均 `state/ badge = downloaded`、`strictKeeps/lenientKeeps=false` | 绿 |
| r6 §1 726 决策点 | 回读 `repository.js:63–90`＋同探针 | `usable` 先看全量当前版在盘文件（`:81–83`），`statusFile=usable ?? ownCurrent[0] ?? sharedCurrent[0]`（`:87`），`relPath` 仍归本卡（`:86`/`:132`）：路径与状态一次裁决 | 绿 |
| r6 §1 K4 旧版预览 | 自建探针 `D:/tmp/r12/old-only-preview-fixed.mjs`（补 `priority`、`clients` 记上游）＋`736-current-version-preview-only.test.js` | 原探针补注入后 `REPLY={"ok":false,…,outcome":"connection"}`、`OLD_ONLY_FIXED={"relPath":null,"downloadState":"not_downloaded","present":null,"readLocal":0,"upstreamCalls":1,"returnedOld":false}`；用例 1/0 | 绿（原探针缺 `priority` 注入，现状如实走远端） |
| r6 §2 共灭·W/repository | `node D:/tmp/b06-fix-l/commutation-l.mjs` | `CASE card-selection red=[736-versioned 0/3, 738 1/1, 736-preview 0/1] green=[756 1/0]`；`CASE recovery red=[756 0/2, 0/1] green=[736 3/0]` | 绿（选择点与补回分属两模块） |
| r6 §2 共灭·V/preview-model | 同脚本 | `CASE rotation red=[rotation-model 0/2] green=[preview-model 6/0]`；`CASE preview-navigation red=[preview-model 5/1] green=[rotation-model 2/0]`；`COMMUTATION_L: PASS bad=0` | 绿（角度与导航互不共灭） |
| r6 §3 17 行索引 | `node D:/tmp/r12/rows.mjs`（独立解析器） | `ROWS 36 LOC_ANCHORS_BAD 0 FIELD_MISMATCHES 0` | 绿（两份索引逐字段相等） |

判定：**PASS**。全部 18 项可由本席自跑复绿；K4／K5 红态由报告留存原始输出核对，绿态本席实跑。

### 2.4 I3 消费端反证

对每个改动文件取全部直接 import／调用方（同目录 `./x.js` ＋跨域 `…/x.js` ＋注入面 `deps`），各核至少一条不破断言；跨域消费者以全量 `node --test`（1653 例）兜底。

| 改动文件 | 直接消费方 | 反证（断言／用例） |
|---|---|---|
| `waterfall/repository.js` | `waterfall/domain.js:12`；`download/domain.js`（`waterfallOf().cardsOf`）；`preview/hd.js`（注入 `factsOf`）；`routes`／`view` | 736 三态 9/0、726 7/0、738 8/0、696 预览/定位用例、全量绿 |
| `waterfall/order.js` | `waterfall/domain.js:15` → `view`／相似域 | `688-order-projection`、`689-reordered-strict`、`1068-*`、`dpy-filter` 4/0；全量绿 |
| `waterfall/domain.js` | `server/main.js:226`、`waterfall/routes.js`、e2e 夹具、集成用例 | `684-single-waterfall-assembly`、`756-recovery-filter` 2/0、`dpy-filter` 4/0；全量绿 |
| `waterfall/released-facts.js` | `domain.js:11` → repository／posted-at／recovery | 上述三族全部绿；`756-recovery-fact-boundary` 1/0 |
| `waterfall/posted-at.js` | `domain.js:13` → `order.postedAtOfSource`；`main.js:221` → DPY | `dpy/*` 29/0；`756-recovery-fact-boundary`、`dpy-filter`、`726-display-row-single-point` 4/0 |
| `waterfall/recovery.js` | `domain.js:14` → `order.recoveryOf`；`crawl/scheduler`／`task-view`（同域导出） | `756-recovery-filter` 2/0、`756-recovery-fact-boundary` 1/0、`751/752/753` dpy 族 29/0 |
| `web/waterfall/rotation-model.js` | `CardActions.vue:34`、`PreviewDialog.vue:49`、`WaterfallMasonry.vue:34` | `701-rotation-boundary` 2/0、`rotation-model` 2/0、`preview-model` 6/0 |
| `web/waterfall/preview-model.js` | `PreviewDialog.vue`、`PreviewImage.vue`、`WaterfallPage.vue` | `preview-model` 6/0、`701-rotation-boundary` 2/0 |
| `CardActions.vue`／`WaterfallMasonry.vue`／`PreviewDialog.vue`／`WaterfallCard.vue`／`PreviewImage.vue` | 父组件挂载（`WaterfallPage`／`Masonry`／`PreviewDialog`） | 逻辑面由 rotation/preview/download-badge／source-display 单测覆盖；模板改动仅 import 重指与注释；e2e 不在本单范围 |

判定：**PASS**。全部声明改动的直接消费端至少一条断言不破；全量 1653 例 0 fail。

### 2.5 I4 联动反证

| 业务事实 | 改动侧判定点 | 未改动侧判定点 | 实测 | 结论 |
|---|---|---|---|---|
| 内容键身份 | `version-identity.js:7/11`；`service.js:88/93`；`download/repository.js` 队列 `contentKey` 列 | 入队 `repository.js:63`；图库 `service.js:142–148`→`upsertFile`；落盘 `writer.js`；瀑布 `repository.js:69–84` 按 `currentVersionRowsOf` 投影 | K1 四用例、726 族 7/0、728 2/0；全量绿 | 一致 |
| 展示行选择 | `display-source.js:displayRowIndex` ← `order.js:27` 随卡出料 | 前端 `source-display.js:11`；`external-links.js`；`WaterfallCard.vue:21` | `726-display-row-single-point` 4/0；`external-links` 7/0＋5/0 | 一致 |
| 下载态 | `download-state.js:5` 三态唯一定义；`waterfall/repository.js:135` 出料 | 前端 `download-badge.js:10–12` 只做映射；筛选 `filter.js:21/27` 读 `owned/present` | 736 族 9/0；726 5/0；`726-shared-status-deleted-own` 1/0 | 一致 |
| 卡片目标文件（relPath／定位／重下） | `waterfall/repository.js:63–90 selectCardFile` 唯一选择点 → `:132` relPath、`:133–135` present／owned／downloadState、`:147–166` previewFacts=`localPath`、`:168–184` revealTarget=`relPath`；`download/redownload.js:6` 按同一出料命中 | 预览 `hd.js:135` 只认 `facts.relPath`（=localPath）；下载态读 `statusFile`；跨站分支 `:88–89` 只借状态不借路径 | K4 两探针输出全指当前版；自建旧版探针 `readLocal=0/upstreamCalls=1`；`726-shared-status-deleted-own` 1/0 | 一致（F1／旧版预览闭合） |
| 算点（DPY 边界） | `main.js:221 → domain.postedAt.postedAtOf` | 边界筛选 `filter.applyBoundary` 用同一 `display-source.postedAtOf`（注入 `postedAtOfSource`） | `dpy/*` 29/0；`dpy-filter` 4/0 | 一致 |
| 落库／事件／读面 | `onWritten` 写 `contentKey`（`service.js:142–148`） | 相似重排读 `orderKeys`；视图读 `cardsOf` | 全量绿；`688-order-projection` 4/0 | 一致 |

判定：**PASS**。本轮改动生效后，未改动路径在同一事实上的判定与改动处一致，无第二套判定。

### 2.6 模块化四子条逐模块

判定主体＝审核席。四子条列序＝接口／单一职责（共灭）／组合（无新 `extends`）／状态纪律；每行均回答「移走该问题，哪些输出一起失效」。

**服务端下载域（19）**

| 模块 | 问题（移走什么） | 一起失效的输出 | 四子条 |
|---|---|---|---|
| `admission.js` | 下载准入（建不建任务） | 全部建任务输入失效（708/709/711/712/716） | ✓✓✓✓ |
| `card-resolver.js` | 卡片身份→原始 URL／版本候选 | 请求定位来源失效（708/1066/738） | ✓✓✓✓ |
| `domain.js` | 下载域生产默认装配 | 仅默认装配失效；service 可脱离生产依赖测试 | ✓✓✓✓ |
| `headers.js` | 正式取件请求头 | 取件头失效（1066/P） | ✓✓✓✓ |
| `naming.js` | 落盘命名（三站） | 站点名／后缀／避重名失效（1030） | ✓✓✓✓ |
| `panel.js` | 运行面板投影 | 行／角标／折叠历史失效（717/718/724/733） | ✓✓✓✓ |
| `read-model.js` | 面板＋历史读面 | 两类输出失效（717/718/724/732/733/739） | ✓✓✓✓ |
| `redownload.js` | 库缺失→卡片请求转接 | 重下入口失效（588/738） | ✓✓✓✓ |
| `repository.js` | 任务表持久化（唯一写者） | 状态读写／查重／历史／恢复失效（711/714/715/718/723/728–731/734/739/1070） | ✓✓✓✓ |
| `routes.js` | `/api/download*` 端点 | 全部下载 HTTP 面失效（708/712/717/724/737） | ✓✓✓✓ |
| `runner.js` | 队列执行（并行／重试／恢复） | 执行失效（713–715/720/725/729/731/734/1031/1070） | ✓✓✓✓ |
| `service.js` | 下载写链（受理→去重→建任务→控制→中止） | 全部受理与执行控制失效 | ✓✓✓✓ |
| `size-admission.js` | 实得尺寸准入 | 门槛失效（720/1066） | ✓✓✓✓ |
| `source-of.js` | URL→站点识别 | 站点分类／命名／取件头失效（1030/1066） | ✓✓✓✓ |
| `source-selection.js` | 静图取件版本选择 | 选版失效（1066） | ✓✓✓✓ |
| `task-status.js` | 在办三态 | SQL 集合与面板谓词失效（717/718/733） | ✓✓✓✓ |
| `transfer.js` | 取件字节／暂存 | 取件失效（719/1066） | ✓✓✓✓ |
| `version-identity.js` | 版本身份（内容等同／同版本） | 去重、本地完成、路径占用失效（726/710/728/735/1031） | ✓✓✓✓ |
| `writer.js` | 原图落盘（整份／流） | 写盘失效（716/730/1066） | ✓✓✓✓ |

**服务端瀑布流域（14）**

| 模块 | 问题（移走什么） | 一起失效的输出 | 四子条 |
|---|---|---|---|
| `display-source.js` | 展示来源选择＋行下标＋该行日期／PID | 排序键、边界日期、前端取行、取件版本选择同时失效 | ✓✓✓✓ |
| `domain.js` | 瀑布流域装配（唯一实例） | 路由／预览／相似共用的实例失效 | ✓✓✓✓ |
| `filter.js` | 可见性谓词（黑名单／下载／边界） | 筛选输出失效（727/755/756） | ✓✓✓✓ |
| `order.js` | 可见全序（可见性与排序一次求值） | 渲染顺序与相似重排判定失效 | ✓✓✓✓ |
| `paging.js` | 定长分页 | 页数／边界／切片／目标页失效 | ✓✓✓✓ |
| `posted-at.js` | 作品／来源日期出料 | DPY 边界日期与边界筛选日期失效；卡片本地文件选择不受影响 | ✓✓✓✓ |
| `recovery.js` | 补回判据 | 755/756 补回突破失效；卡片／日期不受影响 | ✓✓✓✓ |
| `released-facts.js` | 已发布／来源存储行→camelCase 投影 | 卡片、日期、补回三处读面失效 | ✓✓✓✓ |
| `repository.js` | 一张卡的本地文件事实（选择＋派生） | `cardsOf`／`pagesOf`／`previewFacts`／`revealTarget`／`admittedPagesOf` 的卡侧同时失效；日期／补回独立存活 | ✓✓✓✓ |
| `reveal.js` | 资源管理器定位 | 696 定位失效 | ✓✓✓✓ |
| `routes.js` | 瀑布 HTTP 面 | 首屏／翻页／刷新／定位 HTTP 面失效 | ✓✓✓✓ |
| `snapshot.js` | 视图冻结 | 分页与锚点定位失效 | ✓✓✓✓ |
| `sort-key.js` | 卡片比较 | 排序键比较失效 | ✓✓✓✓ |
| `view.js` | 浏览读会话编排 | 首屏／后续页／定位代理失效 | ✓✓✓✓ |

**前端瀑布流（31）**

| 模块 | 问题（移走什么） | 一起失效的输出 | 四子条 |
|---|---|---|---|
| `BlacklistModal.vue` | 名单编辑交互 | 模态输入／导入／确认失效 | ✓✓✓✓ |
| `CardActions.vue` | 卡片动作条 | 旋转／外链／定位按钮输出失效 | ✓✓✓✓ |
| `CardContextMenu.vue` | 右键菜单 | 菜单项与派发失效 | ✓✓✓✓ |
| `DpyAction.vue` | DPY 入口 | 确认后写入与提示失效 | ✓✓✓✓ |
| `DpyConfirmDialog.vue` | DPY 确认交互 | 确认／取消失效 | ✓✓✓✓ |
| `PreviewDialog.vue` | 预览宿主（开合／导航／缩放／归零／下发） | 预览操作整体失效 | ✓✓✓✓ |
| `PreviewImage.vue` | 预览图呈现（四档／旋转／拖动） | 预览呈现失效 | ✓✓✓✓ |
| `PreviewToolbar.vue` | 详情工具条 | 按钮／来源／译名／档位输出失效 | ✓✓✓✓ |
| `ViewFilterControl.vue` | 严格／宽松控件 | 模式展示与切换失效 | ✓✓✓✓ |
| `WaterfallCard.vue` | 单卡展示 | 图片／来源／徽标／事件失效 | ✓✓✓✓ |
| `WaterfallMasonry.vue` | 多列布局 | 分列与可见性失效 | ✓✓✓✓ |
| `WaterfallPage.vue` | 页面壳（加载／分页／预览／筛选） | 页面装配失效 | ✓✓✓✓ |
| `card-identity.js` | 卡片实例身份 | 渲染 key 与角度键同时失效 | ✓✓✓✓ |
| `completion-refresh.js` | 完成刷新是否重取 | 完成刷新重取失效 | ✓✓✓✓ |
| `download-badge.js` | 下载徽标 | 徽标种类／文案失效 | ✓✓✓✓ |
| `dpy-api.js` | DPY 提交 | 人工 DPY HTTP 提交失效 | ✓✓✓✓ |
| `dpy-model.js` | DPY 锚点载荷 | 锚点提取失效 | ✓✓✓✓ |
| `external-links.js` | 三类外链构造 | 三类外链与打开动作失效 | ✓✓✓✓ |
| `foreground-color.js` | 前景色自适应 | 可读前景色失效 | ✓✓✓✓ |
| `layout-model.js` | 布局纯函数 | 列数／跨度／分列／可见性失效 | ✓✓✓✓ |
| `page-navigation.js` | 跳页与加载更多 | 翻页执行链失效 | ✓✓✓✓ |
| `preview-model.js` | 预览导航／缩放（不持角度） | 导航／缩放／下载载荷失效；角度照常 | ✓✓✓✓ |
| `refresh-channel.js` | 刷新通道（请求体／版本归属／提交结果） | 刷新提交与过期判定失效 | ✓✓✓✓ |
| `request-query.js` | 请求参数构造 | 首屏与翻页两处请求地址失效 | ✓✓✓✓ |
| `rotation-model.js` | 卡片实时角度（唯一写接口） | 角度读写失效；导航照常（commutation rotation/preview-navigation） | ✓✓✓✓ |
| `similarity-api.js` | 相似事实读 | 两轮 GET 失效 | ✓✓✓✓ |
| `similarity-model.js` | 游标与范围判定 | 游标读写与范围失效 | ✓✓✓✓ |
| `similarity-session.js` | 完成事实一次性消费与刷新编排 | 轮次消费与视图刷新失效 | ✓✓✓✓ |
| `source-display.js` | 卡片来源展示 | 来源 ID 与三外链取值面失效；徽标不受影响 | ✓✓✓✓ |
| `tag-cn.js` | 译名缓存（唯一查询／预热） | 译名输出失效 | ✓✓✓✓ |
| `view-anchor.js` | 位置锚点（视口／页首） | 两处锚点事实失效 | ✓✓✓✓ |

四子条小结：
- **接口**：跨域引用全部是导出函数（`displaySourceOf`／`postedAtOf`／`cardsOf`／`previewFacts` 等）或注入的读面对象；唯一深引用为 `waterfall/repository.js:8 → library/naming.js#parseImageName`，属 `ledger/legacy-audit.md:60` 已登记存量，非本轮新增（O-6）。
- **单一职责**：64 件逐一给出共灭面；`posted-at`／`recovery`／`rotation-model` 与 `repository`／`preview-model` 的分离由 commutation 5 例实测（互为正反绿）。
- **组合**：`rg "\bextends\b"` 扫三目录 exit=1，0 命中；全仓唯一 `extends` 在 `server/library/rename-undo.js:6`（面外存量）。
- **状态**：面内模块级 `Vue.observable` 仅 2 处（`rotation-model.js:15`、`tag-cn.js:8`），均有代码内登记；`src` 全仓 4 条 `@state-holder` 与快照 `state=4` 逐条相等；面内无模块级 `let/var`。

### 2.7 根因归并（本轮固定项）

本轮新增 FAIL＝**0**；归并对象为二审 r6 的四条根因（本轮整改 L 的闭合面）。只交事实层。

| r6 根因 | 当前唯一权威 | 受影响 seq | 删除自检（本席实跑） | 修根因／症状 |
|---|---|---|---|---|
| 当前版可用文件缺统一裁决（等键在盘与旧版兜底各自出料） | `waterfall/repository.js:63–90 selectCardFile` 一次出 `relPath／localPath／statusFile`；`preview/hd.js:135` 只读 `facts.relPath`（＝localPath） | 726、736、702、738 | 向 `selectCardFile` 入口注入抛错：736 `pass 0/fail 3`、738 `1/1`、旧版预览 `0/1` 全红；`RESTORED=true`（`D:/tmp/b06-fix-l/commutation-l.mjs`，本席自跑同） | 根因：移走选择点，路径／状态／预览／定位／重下一起失效 |
| 补回与本地文件事实边界混在卡仓储 | `waterfall/recovery.js:13 recoveryOf`（`repository` 不再出补回：`756-recovery-fact-boundary` 断言 `repository.recoveryOf===undefined`） | 755／756、726／736 | 向 `recoveryOf` 注入抛错：`756-recovery-filter 0/2`、`756-recovery-fact-boundary 0/1` 红，`736 3/0` 绿 | 根因：两问题各随自己的模块存亡 |
| 卡面角度与预览导航共用调用边界 | `web/waterfall/rotation-model.js:18–37` 独立；`preview-model.js` 不再持角度 | 701、692／698 | 注入 `rotate90` 抛错：`rotation-model 0/2` 红、`preview-model 6/0` 绿；注入导航抛错：`preview-model 5/1` 红、`rotation-model 2/0` 绿 | 根因：互不 import，各自共灭 |
| 同一 seq 的实现定位有两份索引（17 行 loc 不一致） | `fill.json` 与 `rows-b06-all.csv` 由同一脚本一次写出；审核以独立解析器核对 | 全部 36 行 | 本席独立解析（非 L 生成器）：`ROWS 36 / FIELD_MISMATCHES 0`（无 ONLY_CSV／ONLY_FILL 输出）；108 锚点全部可解析 | 根因：两份索引不再各自演化（仍为双载体，见 O-7） |

补充（r6 §1 K4 旧版预览）：原探针 `old-only-preview.mjs` 未给 `createHdFetcher` 注入 `priority`，旧字节曾命中本地路径、掩盖了远端分支；整改后同场景 `relPath=null`，补注入后 `readLocal=0/upstreamCalls=1`，并落入用例 `736-current-version-preview-only`（1/0）。属探针缺陷＋真实缺陷双修，非「把探针改绿」。

### 2.8 禁止补丁套补丁／禁止无主判定

| 项 | 实测 | 结论 |
|---|---|---|
| 同一事实两份权威 | 当前本地文件＝`selectCardFile`（`matchLocalFile｜sharedLocalFileOf` rg 0 命中）；日期＝`display-source.postedAtOf`（`posted-at` 只出料不另判）；补回＝`recovery.js`；角度＝`rotation-model`；下载态＝`download-state.js`；展示行＝`displaySource/displayRowIndex` 单点 | PASS |
| 零调用公开面 | `verify-readers` `PASS ZERO-READER keys=1331`；7 条 `TEST_ONLY` 全在 §1 面外（misc-search／shell 存量），本轮未新增 | PASS |
| 不可达分支／为「以后」回退 | `selectCardFile` 三分支均有实跑用例：整页无键＝`726-cross-site`「同号但无内容键证据」；当前版缺键（verifiable=false）＝`726-shared-status-consumers` 3 例；删除／等键共享＝`736-versioned`＋`726-shared-status-deleted-own`；`card-resolver.isTransientOutcome` 为既有失败分类器（`1066-temporary-source-wait`） | PASS |
| 兼容层／覆写／第二套路径 | `repository.js` 已删两条旧选择函数；`previewFacts` 不再回退旧版；`hd.js` 不再自行判版本；`fill.json` 738 note 明示服务端段成立、UI 段待 M2 | PASS |

## 3 gate 原命令末行（本席自跑）

| 命令 | 末行／摘录 |
|---|---|
| `node --test --test-reporter=tap --test-concurrency=2 --test-timeout=180000` | `# tests 1653 / # pass 1652 / # fail 0 / # cancelled 0 / # skipped 1 / # duration_ms 103063.2189`（exit=0） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS S6 后发需求对应 — 19 条`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1331` |
| `node tools/verify-batch-table.mjs B06` | `PASS T7 fill 行对齐 — 已填行 id 全部对齐`；`PASS BATCH-TABLE B06` |
| `node tools/export-contract.mjs --out D:/tmp/r12/contract.json --seqs "708,712,720,723,724,725,727,737,738,739,1030,1031,1066,1070"` | `SNAPSHOT modules=300 seq=73/14 missing=0 state=4` |
| 体积（`src,tests` 12 类后缀，`Length -gt 20000`） | `CODE_FILES=780 OVER=0 MAX=19992` |
| `python -B …/核查R275.py --zip …` | `PASS_PACKAGE_CHECKS_ONLY`（G 536／nonG 572／do_not_reask 123） |

## 4 观察（非阻断，交二审／主控）

| 编号 | 事实 | 影响判定 |
|---|---|---|
| O-1 | §1 面内 4 件未在整改 L 正文点名：`WaterfallCard.vue`、`PreviewImage.vue`（仅头注释把角度持有者改指 `rotation-model`；二者不 import rotation-model、不读写角度，行为零变化）、`726-display-row-single-point.test.js`、`668-display-source-authority.test.js`（随 posted-at 注入的签名适配，4/0、1/0） | 记录层／测试适配，非内容层；判 PASS，交二审复核「未申报行段」口径 |
| O-2 | `PreviewImage.vue` 是面内唯一未点名的产品文件；回读确认脚本只 import `preview-model` 的 `hdUrlOf／scaleStyleOf`，角度仅走只读 prop，无行为差异 | 同上 |
| O-3 | `waterfall/filter.js:6` 注释仍指已删除的 `web/waterfall/waterfall-model.js`（r11 O-08 延续）；`download-badge.js:2` 的 `repository.js:131–151` 现已覆盖实际出料 `:135`，原漂移消失 | 记录层微瑕，不阻断 |
| O-4 | `repository.js#previewFacts` 对同一页调用 `selectCardFile` 两次（`:154` 经 `cardOf` 判页存在，`:157` 直取预览事实）；同一权威、同源结果，仅重复计算 | 非两套判定；交主控决定是否合并计算 |
| O-5 | §1 面外 10 件消费端／测试适配（`main.js`、`preview/hd.js`、waterfall／dpy／similarity 测试）未在整改 L §0 点名；全部被 §3 全量 1652/0 覆盖 | 面外不计 I1；交二审确认归属 |
| O-6 | `waterfall/repository.js:8 → library/naming.js#parseImageName` 为存量深引用（`ledger/legacy-audit.md:60` 已登记，整改 CLOSED），本轮未新增 | 不重复计入 |
| O-7 | 账目仍为双载体（`fill.json`＋`rows-b06-all.csv`），当前由同一脚本一次写出、独立解析 0 差异；生成器仅存于 `D:/tmp/b06-fix-l/gen-ledger.cjs`，未入库 | 当前一致；未来漂移风险交主控 |

## 5 结论

- **功能完整**：36 行逐行成立（28 已实现／8 待依赖，`depends=@B06-M2` 均有实测前端缺口；49 ev 文件 0 fail；36 seq 均有 seq 前缀用例）。追加 gate 全绿。
- **模块化**：依赖单向（`domain` 装配、`repository→display-source`、`order→filter/sort-key`，无环）；64 模块逐一给出共灭面；面内 0 `extends`；2 处面内状态持有者均已代码内登记且与快照一致；单文件 `OVER=0`。
- **禁止补丁套补丁**：当前文件／日期／补回／角度／下载态／展示行各一处权威；旧选择函数已删；无兼容层。
- **禁止无主判定**：`verify-readers` 零读者 0；三分支均有实跑用例；无「为以后」回退。
- **修改空间**：一个事实一处表示；日期／补回／角度已按问题拆出，改一处只触一处（commutation 5 例互为正反绿）。
- 观察 7 项不阻断；无阻断性残留。

B06_M1_REVIEW_FULL_R12: PASS 8 / FAIL 0




