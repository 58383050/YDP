FIRST_REVIEW_FULL: PASS/0

# B06 M1 施工 一审（全量 r14）

- 日期：2026-11-24
- 批次／里程碑：B06 / M1（下载执行链）
- 判据：派单 §2 全部 8 条 × §1 全部候选文件；不抽样、不沿用上轮结论。逐项给结论与实测证据。
- 结论：**PASS**。八条判据 8 PASS / 0 FAIL，另记观察 8 项（§4，不阻断）。

## 0 本轮口径与方法

### 0.1 被审字节（本报告全部结论对应这一组字节）

| 对象 | 实测值 |
|---|---|
| `src/`＋`tests/` 最大 mtime | `2026-11-24 22:19:05`（22:42 复核仍为此值） |
| 审核窗口内施工写入 | 22:12:05—22:19:05 共 16 文件（§1.3）；账目 `fill.json`／`rows-b06-all.csv` 22:17；`report-b06-m1-fix-o.md` 22:22 |
| 本席实测时刻 | 22:26—23:02（报告落盘；全量 1669 用例、55 个 ev 文件逐个、7 条联动探针、4 组隔离删除自检） |
| `src/server/waterfall/repository.js` | `72afb34d9a7ad03e…`，11070 B |
| `src/server/waterfall/admitted-pages.js` | `7255130a3ec453e4…`，2916 B |
| `src/server/waterfall/domain.js` | `6c6805ea60529536…`，3936 B |
| `src/server/library/content-key.js` | `e2d1b1eb4cf93b41…`，454 B |
| `src/server/download/writer.js` | `53f0ac09f0783ee8…`，3354 B |
| `artifacts/B06/fill.json` | `79cc8d9312fdb059…`，22528 B |
| `artifacts/B06/m1/rows-b06-all.csv` | `1c1b7fb454c91af0…`，11525 B |

审核开始时（21:58）施工方仍在写 R1—R4（22:12—22:19）；本席等该批写盘完成后才完成全部实测，报告落盘前 `src/`／`tests/` 未再变（§0.3）。`repository.js` 哈希与 `report-b06-m1-fix-o.md` §3「恢复后哈希 72AFB34D…F3」一致。

### 0.2 方法（全量；每条结论都是本席自跑）

1. **36 行逐行**：`fill.json` 与 `rows-b06-all.csv` 逐字段对账（id/loc/ev/status/depends）；113 个 `文件:行` 锚点全部回读当前字节并核非空原文；55 个 `ev` 用例文件逐个单跑（不抽样、不合并）。
2. **I2 红→绿**：本席重跑 A1—A5、R4-1/2/3、N1/2/3、K1—K5 与二审 r8 两项阻断（696 定位、准入页共灭）；r8 探针在从当前字节复制的隔离目录（`D:/tmp/b06-r14/isolated2`）上跑。
3. **I3 消费端**：由归属快照（`export-contract`）取 5 个改动文件的全部直接 import 方，逐个消费方跑断言；再以全量 `node --test` 覆盖未点名的消费方。
4. **I4 联动**：自建 7 条探针（`D:/tmp/b06-r14/probe-r14.mjs`、`probe-p7.mjs`），覆盖有键／无键、在盘行次序、共享状态、外部删除与重下、预览／定位／重下三处同源、历史有键＋当前无键。
5. **删除自检**：在 `isolated3` 副本上删/改 4 处机件，验证修复是根因而非症状（§2.7）。
6. **gate**：四支校验器、体积机检、全量测试、归属快照由本席实跑（§3）。

### 0.3 候选漂移与 I1 处置

fix-o 报告（22:22）声明写面＝`src/` 5 文件、`tests/` 11 文件、账目 2 文件、本报告 1 文件，并称「新增与改写用例均在 §0／§1 列名」。实测 22:12—22:19 写入恰为 5＋11 文件（§1.3），无面外文件；但其中 5 个测试文件未被逐个列名（只按「11 文件」计数申报，§1.3 列出角色）。本席按实际字节复核这 5 个文件：均为 `env.repository.admittedPagesOf` 别名改取的机械同步，断言强度未削弱（如 `683-admitted-pages-no-local-files.test.js:18-21`、`726-display-row-single-point.test.js:78-84` 仍钉原事实）。**未发现未申报文件或未申报行段**→ I1 判 PASS，列 O-1。落盘后无再改；本轮无「度量对象在度量中变化」问题。

## 1 候选面与申报改动（I1 前置）

### 1.1 面内文件计数（实测）

| 项 | 值 |
|---|---|
| `src`＋`tests` 12 类代码文件 | 792 件；`>20000 B` 0 件；最大 19992 B |
| 归属快照模块 | 302；面内（§1 六目录）模块 86 |
| `export-contract`（本单 seq 子集） | `modules=302 seq=74/14 missing=0 state=4` |

### 1.2 申报改动集（`report-b06-m1-fix-o.md` §0／§1）

`src/` 5：`waterfall/repository.js`、`waterfall/domain.js`、`waterfall/admitted-pages.js`、`library/content-key.js`、`download/writer.js`。
`tests/` 11；账目 2（`fill.json`、`rows-b06-all.csv`）；报告 1。根因 R1（本卡文件单点）、R2（页身份编码）、R3（准入页单出口）、R4（摘要单算法）、R5（审核期冻结）。

### 1.3 实际字节写入集（22:12—22:19，按 mtime）

| 时刻 | 文件 | 归属根因 |
|---|---|---|
| 22:12:05 | `tests/integration/download/726-keyless-share-status.test.js` | R1 |
| 22:12:07 | `tests/unit/waterfall/683-page-identity-encoding.test.js` | R2 |
| 22:12:14 | `tests/integration/download/736-selection-parity.test.js` | R1 |
| 22:12:21 | `tests/unit/waterfall/683-admitted-pages-co-death.test.js` | R3 |
| 22:12:22 | `tests/unit/waterfall/683-admitted-pages-no-local-files.test.js` | R3 |
| 22:12:22 | `tests/unit/waterfall/726-display-row-single-point.test.js` | R3 |
| 22:12:23 | `tests/integration/waterfall/_waterfall-fixture.js` | R3 |
| 22:12:34 | `tests/integration/waterfall/683-admitted-pages-identity.test.js` | R3 |
| 22:12:34 | `tests/integration/waterfall/683-artist-of-crawl-work.test.js` | R3 |
| 22:13:12 | `src/server/waterfall/repository.js` | R1 |
| 22:13:14 | `src/server/waterfall/domain.js` | R3 |
| 22:13:14 | `src/server/library/content-key.js` | R4 |
| 22:13:15 | `src/server/download/writer.js` | R4 |
| 22:13:45 | `tests/unit/download/728-content-key-algorithm.test.js` | R4 |
| 22:14:11 | `tests/integration/download/736-keyless-current-file.test.js` | R1 |
| 22:19:05 | `src/server/waterfall/admitted-pages.js` | R2 |

合计 `src/` 5＋`tests/` 11＝16，与申报集相等；`src` 5 均逐个列名，`tests` 11 中 6 个被列名、5 个（683-admitted-pages-no-local-files、726-display-row-single-point、683-admitted-pages-identity、683-artist-of-crawl-work、736-keyless-current-file）未逐个列名——记 O-1，不影响「无未申报文件」。

## 2 逐项判定

### 2.0 八条判据结论总表

| # | 判据 | 结论 | 关键证据（本席实跑） |
|---|---|---|---|
| 1 | 功能完整（36 行逐行） | **PASS** | `CSV_ROWS 36 / FILL_ROWS 36 / MISMATCH 0`；`LOC_ANCHORS 113 / BAD 0`；`EV_FILES 55 / MISSING []`，55 文件全绿（§2.1） |
| 2 | I1 改动完备性 | **PASS** | 实际写入 5 src＋11 tests＝申报集；无面外文件（§1.3、§2.2） |
| 3 | I2 原 FAIL 项红→绿 | **PASS** | A1—A5／R4-1—3／N1—3／K1—K5 与 r8 两阻断全绿（§2.3） |
| 4 | I3 消费端反证 | **PASS** | 5 个改动文件的全部直接 import 方断言不破；全量 1668 pass（§2.4） |
| 5 | I4 联动反证 | **PASS** | 7 条探针中 6 绿；P7 为已登记语义并有仓库用例钉住（§2.5） |
| 6 | 模块化四子条逐模块 | **PASS** | 86 个面内模块逐模块判（§2.6）；无新增 `extends`；`state=4` 与登记一致 |
| 7 | 根因归并（固定项） | **PASS** | 本轮新增 FAIL 0；R1—R5 均以「删旧路径→用例转红」证明修的是根因（§2.7） |
| 8 | 禁止补丁套补丁／无主判定 | **PASS** | 每事实单权威（§2.8）；零读者校验 PASS；无新增不可达分支/空回退 |

八条：**PASS 8 / FAIL 0**。

### 2.1 功能完整（36 行逐行）

对账与回读：`CSV_ROWS 36 / FILL_ROWS 36 / ONLY_CSV [] / ONLY_FILL [] / MISMATCH 0`；`LOC_ANCHORS 113 / BAD 0`（每个锚点命中且非空行）；`EV_FILES 55 / MISSING []`，55 个用例文件逐个单跑全绿（`D:/tmp/b06-r14/ev-runs.txt`，如 `736-keyless-current-file → tests=2 pass=2 fail=0`）。状态分布：**已实现 28 / 待依赖 8**，8 行 `depends` 均为 `@B06-M2`，无其他依赖值。

| seq | 规则 | 状态｜义务段成立？ | loc 首锚点＋回读片段 | ev（首文件实跑） |
|---|---|---|---|---|
| 708 | GM-022 | 待依赖（@B06-M2）｜成立为「服务端门」：explicitClick!==true 即拒；UI 未接（M2） | `src/server/download/admission.js:19` if (input.explicitClick !== true) return { created: false, r | tests=1 pass=1 fail=0 · 708-explicit-click-only.test.js |
| 709 | GM-023 | 已实现｜成立：单卡解析、无组队入口 | `src/server/download/admission.js:45` workId: input.workId, | tests=1 pass=1 fail=0 · 709-cluster-single-member.test.js |
| 710 | GM-024 | 已实现｜成立：同内容完整即短路，不建任务 | `src/server/download/service.js:91` return candidates.some( | tests=1 pass=1 fail=0 · 710-local-complete-skip.test.js |
| 711 | GM-028 | 已实现｜成立：单页 index 为单位 | `src/server/download/service.js:160` const pageIndex = pageIndexOf(card.pageKey) ?? 0; | tests=1 pass=1 fail=0 · 711-pixiv-page-unit.test.js |
| 712 | GM-054 | 已实现｜成立：items 批量在请求面即拒 | `src/server/download/service.js:222` if (Array.isArray(card.items)) return { created: false, reas | tests=1 pass=1 fail=0 · 712-no-batch-download.test.js |
| 713 | GM-055 | 已实现｜成立：并发执行独立任务 | `src/server/download/runner.js:18` while (active < concurrency) { | tests=1 pass=1 fail=0 · 713-parallel-independent.test.js |
| 714 | GM-056 | 已实现｜成立：失败记录后继续自动重试 | `src/server/download/runner.js:40` if (repo.recordFailure(task.id, clock())) { | tests=1 pass=1 fail=0 · 714-continuous-retry.test.js |
| 715 | GM-057 | 已实现｜成立：启动即恢复未完成 | `src/server/download/runner.js:56` repo.resumeUnfinished(clock(), runEpoch); | tests=1 pass=1 fail=0 · 715-restart-resume.test.js |
| 716 | GM-066 | 已实现｜成立：原始字节原样写，拒格式转换 | `src/server/download/writer.js:17` export function writeOriginal({ root, relPath, bytes }) { | tests=1 pass=1 fail=0 · 716-original-format.test.js |
| 717 | GM-077 | 待依赖（@B06-M2）｜服务端面板三输出在；UI 入口未接（M2） | `src/server/download/panel.js:28` return { expandable: true, running, history, badge }; | tests=1 pass=1 fail=0 · 717-panel-progress.test.js |
| 718 | GM-078 | 待依赖（@B06-M2）｜服务端历史按 runEpoch；UI 未接（M2） | `src/server/download/panel.js:21` .filter((task) => task.status === 'completed' && task.run_ep | tests=1 pass=1 fail=0 · 718-completed-history.test.js |
| 719 | GM-088 | 已实现｜成立：移除画师终止下载与抓取 | `src/server/library/removal.js:20` if (download) cleanups.push((artistId) => download.abortForA | tests=1 pass=1 fail=0 · 719-remove-artist-terminates.test.js |
| 720 | GM-089 | 已实现｜成立：1700×770 准入 + 取得后复验 | `src/server/download/size-admission.js:13` if (!Number.isInteger(width) \|\| !Number.isInteger(height)  | tests=3 pass=3 fail=0 · 720-obtained-size-admission.test.js |
| 721 | GM-141 | 已实现｜成立：完整原文件短路 | `src/server/download/service.js:62` return stat.isFile() && stat.size > 0; | tests=2 pass=2 fail=0 · 721-real-original-skip.test.js |
| 722 | GM-163 | 已实现｜成立：无损坏检测/自动重下入口 | `src/server/download/service.js:59` function fileComplete(root, relPath) { | tests=2 pass=2 fail=0 · 722-no-automatic-corruption-handling.test.js |
| 723 | GM-201 | 已实现｜成立：同图只建一个活动任务 | `src/server/download/repository.js:58` findActive(unit) { | tests=2 pass=2 fail=0 · 723-single-valid-task.test.js |
| 724 | GM-202 | 待依赖（@B06-M2）｜服务端单一进度读面在；UI 未接（M2） | `src/server/download/panel.js:19` const running = tasks.filter((task) => isActiveStatus(task.s | tests=1 pass=1 fail=0 · 724-single-progress-panel.test.js |
| 725 | GM-206 | 已实现｜成立：仅自动重试，无立即重试端点 | `src/server/download/runner.js:40` if (repo.recordFailure(task.id, clock())) { | tests=1 pass=1 fail=0 · 725-auto-retry-only.test.js |
| 726 | GM-207 | 已实现｜成立：同内容跨站共享已下载态 | `src/server/download/service.js:86` if (!file.present) continue; | tests=3 pass=3 fail=0 · 726-shared-content-status.test.js |
| 727 | GM-235 | 已实现｜成立：无忽略端点；两谓词互斥 | `src/server/download/routes.js:4` export function createDownloadRoutes({ service }) { | tests=1 pass=1 fail=0 · 727-no-single-image-ignore.test.js |
| 728 | GM-279 | 已实现｜成立：content_key 去重入队 | `src/server/download/repository.js:63` contentKey: task.content_key, | tests=2 pass=2 fail=0 · 728-queue-dedupe.test.js |
| 729 | GM-280 | 已实现｜成立：保留成功文件并恢复未完成 | `src/server/download/runner.js:56` repo.resumeUnfinished(clock(), runEpoch); | tests=1 pass=1 fail=0 · 729-restart-keeps-success.test.js |
| 730 | GM-281 | 已实现｜成立：从头重下，不续传 | `src/server/download/writer.js:17` export function writeOriginal({ root, relPath, bytes }) { | tests=1 pass=1 fail=0 · 730-restart-from-scratch.test.js |
| 731 | GM-282 | 已实现｜成立：失败留队重试 | `src/server/download/runner.js:40` if (repo.recordFailure(task.id, clock())) { | tests=1 pass=1 fail=0 · 731-wait-network-recovery.test.js |
| 732 | GM-284 | 待依赖（@B06-M2）｜后台循环/进度读面在；UI 未接（M2） | `src/server/download/service.js:214` return { created: true, task }; | tests=1 pass=1 fail=0 · 732-background-progress.test.js |
| 733 | GM-285 | 待依赖（@B06-M2）｜运行/历史/角标出料在；UI 未接（M2） | `src/server/download/panel.js:21` .filter((task) => task.status === 'completed' && task.run_ep | tests=1 pass=1 fail=0 · 733-panel-history-visible.test.js |
| 734 | GM-286 | 已实现｜成立：nextPending 队列序 | `src/server/download/repository.js:53` nextPending() { | tests=2 pass=2 fail=0 · 734-queue-order-infinite-retry.test.js |
| 735 | GM-287 | 已实现｜成立：已完整则跳过、不复制 | `src/server/download/service.js:91` return candidates.some( | tests=2 pass=2 fail=0 · 735-skip-without-copy.test.js |
| 736 | GM-299 | 已实现｜成立：本卡文件单点 selectCardFile | `src/server/waterfall/repository.js:65` function selectCardFile(files, sources, pageIndex, pageVersi | tests=1 pass=1 fail=0 · 736-per-card-status.test.js |
| 737 | GM-316 | 已实现｜成立：无暂停/取消端点；恢复与重试在 | `src/server/download/routes.js:4` export function createDownloadRoutes({ service }) { | tests=1 pass=1 fail=0 · 737-no-pause-resume-retry.test.js |
| 738 | GM-317 | 待依赖（@B06-M2）｜presence/redownload 服务端在；状态展示与按钮 M2 | `src/server/library/presence.js:23` const present = isFile(fsOps, path.join(root, f.rel_path)); | tests=2 pass=2 fail=0 · 738-deleted-redownload.test.js |
| 739 | GM-318 | 待依赖（@B06-M2）｜runEpoch 历史清理与恢复在；UI 未接（M2） | `src/server/download/repository.js:113` resumeUnfinished(now, runEpoch) { | tests=1 pass=1 fail=0 · 739-session-history.test.js |
| 1030 | G02 | 已实现｜成立：逐站命名（P/Y/D）＋[选择] 理由 | `src/server/download/naming.js:14` const pid = String(sourcePid); | tests=1 pass=1 fail=0 · 1030-site-naming.test.js |
| 1031 | G03 | 已实现｜成立：无限自动重试、无暂停 UI | `src/server/download/runner.js:40` if (repo.recordFailure(task.id, clock())) { | tests=1 pass=1 fail=0 · 1031-infinite-retry-no-pause.test.js |
| 1066 | DL-01 | 已实现｜成立：≤32MiB 原图、大文件同尺寸小版、流式 | `src/server/download/source-selection.js:51` const smaller = sameSizeSmaller(original, options); | tests=4 pass=4 fail=0 · 1066-static-version-selection.test.js |
| 1070 | RUN-04 | 已实现｜成立：无暂停；未完成恢复 | `src/server/download/repository.js:117` runEpoch, | tests=1 pass=1 fail=0 · 1070-unfinished-resume.test.js |

**待依赖 8 行的依赖点实核**（`@B06-M2`）：
- 服务端事实均已在 M1 落地并有绿用例（上表 ev）；缺的是 UI 消费面：`rg -n "/api/download" src/web` → **0 命中**；`src/web/waterfall/WaterfallPage.vue:362 download() {}` 为空接缝（模板 :69 `@download="download"` 有调用方、无行为）；`src/web` 无下载面板组件。M2 范围在 `artifacts/B06/plan.md:233` 明列 `DownloadPanel.vue`、removal 接线、redownload 接线、stream 事件与角标接线。
- 各行依赖点：708/738 → 卡片点击与重下按钮接线；717/724 → `DownloadPanel.vue`＋角标入口；718/733/739 → 面板运行/历史/角标渲染（服务端 `panel.js` 已按 `run_epoch` 出料）；732 → 后台进度展示。均为 M2 的 UI 交付，不是 M1 欠账。
- 738 的「已删除」服务端判定与重下转接口已绿（`738-deleted-redownload 2/2/0`、`588-redownload-triggers 3/3/0`）；「显示当前已删除状态」的 UI 入口属 M2。

结论：36 行状态、`depends`、证据三者自洽；28 行「已实现」均有可运行证据，8 行「待依赖」均有明确依赖批次与依赖点。**PASS / 0 FAIL**。

### 2.2 I1 改动完备性

- 申报：`src/` 5（逐个列名）＋`tests/` 11（按「11 文件」计数，6 个列名）＋账目 2＋报告 1。
- 实际：22:12—22:19 写入 5＋11（§1.3 逐文件 mtime），无第 17 个文件；`fill.json`／CSV 22:17 同源重写；报告 22:22。
- 逐文件复核未列名的 5 个测试：全部是 `env.admittedPagesOf` → `env.repository.admittedPagesOf` 的消费面同步；断言未被删除或弱化（`683-admitted-pages-no-local-files.test.js:18-21` 仍断言「本地读失效但准入页不变」；`726-display-row-single-point.test.js:78-84` 仍断言准入页日期取可用行；`683-admitted-pages-identity` 5 用例、`683-artist-of-crawl-work` 7 用例全绿）。
- 结论：**PASS**（申报集＝实际写集；无未申报文件／行段）。未列名属记录层表述过强 → O-1。

### 2.3 I2 原 FAIL 项红→绿复现（本席自跑）

| 项 | 复跑对象（命令即 `node --test <文件>`） | 实测结果 |
|---|---|---|
| A1 读故障逃出生命周期 | `tests/unit/download/720-file-read-error-retry.test.js` | tests 1 / pass 1 / fail 0 |
| A2 缺会话跨站取图 | `tests/unit/download/1066-absent-session-stop-at-source.test.js` | 3 / 3 / 0 |
| A3 同内容跨站共享状态 | `tests/integration/download/726-cross-site-shared-status.test.js` | 3 / 3 / 0 |
| A4 738 空函数 | `738-deleted-redownload.test.js`＋`588-redownload-triggers.test.js` | 2/2/0＋3/3/0 |
| A5 零调用公开面 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1333` |
| R4-1 同路径旧内容短路新版本 | `726-same-path-version-boundary.test.js` | 1 / 1 / 0 |
| R4-2 来源回链与徽标共灭 | `726-badge-source-split.test.js`＋`external-links.test.js` | 3/3/0＋unit 7/7/0、integration 5/5/0 |
| R4-3 四偏好常量零读者 | `rg` 12 处使用全在 `src/server/platform/ui-pref-catalog.js:8—60`（`WATERFALL_PREF_KEYS` 与 `validatePrefValue`）；无未消费导出 | 无零读者 |
| N1 版本回执 | `726-version-in-flight-coexist.test.js` | 2 / 2 / 0 |
| N2 图库重复入队 | `726-shared-status-consumers.test.js` | 5 / 5 / 0 |
| N3 落盘覆盖旧版 | N1 同文件＋`730-restart-from-scratch.test.js` | 2/2/0＋1/1/0 |
| K1 内容身份单点 | `728-queue-content-identity` 1/1；`710-local-complete-skip` 1/1；`735-skip-without-copy` 2/2；`726-version-in-flight-coexist` 2/2 | 全绿 |
| K2 前端输出归属 | `726-badge-source-split` 3/3；`rg statusBadge src` 仅 `web/waterfall/download-badge.js:8`＋唯一消费 `WaterfallCard.vue:22` | 绿 |
| K3 展示行单点 | `726-display-row-single-point.test.js` | 4 / 4 / 0 |
| K4 卡片本地文件身份单点 | `696-own-original-reveal.test.js` 2/2；`duplicate-reveal.mjs` | 探针 `DUPLICATE_REVEAL={"sameKey":true,"relPath":"X/910 X-1.png","present":1,"state":"downloaded","previewPath":"X/910 X-1.png","target":"X/910 X-1.png","exists":true,"spawn":["explorer","/select,",true],"ok":true}`；1/1/0 |
| K5 两处 `Vue.observable` 登记 | `state-holder-registry.test.js` | 3 / 3 / 0 |
| r8-1 696 定位关联 | `node --test D:/tmp/b06-second-r8/duplicate-reveal.mjs` | 见上，`ok:true`；1/1/0 |
| r8-2 仓储共灭 | `node --test D:/tmp/b06-r14/boundaries-r14.mjs`（原 r8 探针，改隔离目录） | 四组 `EXIT=0`、四轮 `RESTORED=true`（select identity/recovery/candidate/angle/navigation 全过）；1/1/0 |

I2 结论：**PASS / 0 FAIL**。任一 A/R/N/K 项均可自己复现为绿；两条 r8 阻断在当前字节上均不再出现。

### 2.4 I3 消费端反证

改动 5 文件的直接 import 方（归属快照）与消费断言：

| 改动文件 | 直接 import 方（生产） | 消费端断言（本席实跑） |
|---|---|---|
| `waterfall/repository.js` | `waterfall/domain.js` | `684-single-waterfall-assembly` 1/1/0；`lifecycle` 3/3/0；`683-entry-drive` 1/1/0；`689-http-sse-contract` 2/2/0；736/726 全组绿 |
| `waterfall/domain.js` | `main.js` | 同上 `684-single-waterfall-assembly`、`lifecycle`、`683-entry-drive`；全量启动/路由用例绿 |
| `waterfall/admitted-pages.js` | `waterfall/domain.js` | `683-admitted-pages-identity` 5/5/0；`683-artist-of-crawl-work` 7/7/0；`726-display-row-single-point` 4/4/0 |
| `library/content-key.js` | `download/service.js`、`download/writer.js`、`library/scanner.js` | `728-content-key-algorithm` 2/2/0；`726-card-content-key`／`726-shared-*`；`scanner.test.js` 6/6/0 |
| `download/writer.js` | `download/domain.js`、`download/service.js` | `716-original-format` 1/1/0；`1066-streaming-transfer` 6/6/0；`736-keyless-current-file` 2/2/0；`738-deleted-redownload` 2/2/0 |

跨层对账（未改动处的算点／落库／事件／读面）：
- 算点：`content-key.js` 的 md5 工厂被 `writer.js:35`（流式）与 `contentKeyOfBytes`（整包）共用；`rg -n "createHash\('md5'\)" src/server/download src/server/library src/server/waterfall` 只命中 `content-key.js:6`。
- 落库：`service.js:141-148 onWritten → upsertFile(contentKey=written.contentKey)` 与 `scanner.js:47-53` 两处写入均带真实摘要；`library/repository.js:76` 的 `COALESCE` 只在调用方不传键时保留旧值，当前两个生产调用方都传非空键。
- 事件：下载完成只发既有 SSE 事件，未新增第二套；`stream-wiring.js` 四处理器是唯一装配处。
- 读面：`cardsOf → selectCardFile` 与 `previewFacts/revealTarget` 同一函数；`download-badge` 只读 `card.downloadState`，不重算。

全量 `node --test`：`tests 1669 / pass 1668 / fail 0 / skipped 1`（exit 0）——覆盖所有未点名的消费方。I3 结论：**PASS / 0 FAIL**。

### 2.5 I4 联动反证（自建探针，`D:/tmp/b06-r14/probe-r14.mjs`、`probe-p7.mjs`）

| 探针 | 场景 | 实测输出 | 判 |
|---|---|---|---|
| P1 | 有键／无键 × 在盘行先/后插入（4 组合） | 四组全部 `downloaded / present=1 / relPath=preview=reveal="画师甲/910 p0 画师甲-1.jpg"` | 绿 |
| P2 | 有键：旧版在盘、当前版已删 | `deleted`；`relPath`＝当前版行；`preview=reveal=null` | 绿（r13 R1 的双路径已闭合） |
| P3 | 真实 service＋真实落盘＋真实 presence：无键 P 卡外部删除后同扩展名重下 | `created=true`；`secondPath=firstPath`；文件行 `present=1/owned=1`；卡片 `downloaded`；preview/reveal 同指新文件 | 绿（r13「738 服务端段」反例闭合） |
| P4 | 696 同键两行，在盘行 id 更小 | 卡片/预览/定位全指在盘行（`...-1.jpg`） | 绿（次序无关） |
| P5 | 本卡无自有文件、等键他卡文件在盘 | `downloaded`；本卡 `relPath=null`；preview 借他卡字节 | 绿（GM-207 只借状态/字节，不借路径） |
| P6 | 本卡已删＋唯一等键行也已删 | `deleted`；`relPath`＝本卡行；preview/reveal=null | 绿 |
| P7 | 同页两版本行：历史有键＋当前无键，本卡文件在盘 present=1 | `not_downloaded`；`present/owned=null`；`relPath`＝本卡文件；preview/reveal=null | 语义已登记（O-2），不是新 FAIL |

P7 说明：`repository.js:56-57` 注释明写「当前版缺键而历史行有键 → 当前内容不可验证，本地文件不作内容证据」；仓库用例 `tests/integration/download/726-shared-status-consumers.test.js:169-194`「当前版本无内容键时不得回认旧键文件」逐项断言 `state=not_downloaded / present=null / owned=null / relPath=本卡行`。本席删除自检 B（把 `verifiable` 强制为 `true`）后，该用例即红——说明这是被钉住的唯一语义，不是漏判。与 GM-207「不同版本分别管理，不因视觉相似就认同一文件」一致。
残留张力（O-2，不阻断）：此形态下用户点下载，keyless 请求路径按 GM-141/721 以「目标路径存在非空文件」回答 `local_complete`，卡片不会因此转为已下载。该形态仅在 Y/D 再准入时 API 不再返回 md5（而历史行有键）时可达，且两处回答分属两个被规则指定的问题（展示身份 vs 无键请求完成度），不构成同一事实的两套判定。

联动结论：内容键、等键跨站共享、展示行选择、下载态、本地文件定位（预览／定位／重下）均只由 `selectCardFile` 一处派发；未改动路径（filter／badge／redownload／presence）消费同一 `downloadState`／`relPath`，未见第二套判定。**PASS / 0 FAIL**。

### 2.6 模块化四子条逐模块（面内 86 模块）

**依赖接口不依赖实现**：86 模块的 import 面逐个核（`contract-review.json` 的 `imports.to`）；全部目标符号在对方 `export` 面，深路径/内部字段读取 0（与 `ledger/legacy-audit.md` §1「① 为 0」同结论）。5 个改动文件的消费方只经导出签名（§2.4 表），无消费方读其内部字段。

**组合优先于继承**：`rg -n "extends" src tests` → 仅 2 处存量（`library/rename-undo.js:6 class UndoFailure extends Error` 为内建 Error 子类、`tests/unit/web/exit-flow.test.js:51` 为测试桩）；M1 新增 `extends` = 0。组合根经 `createWaterfallDomain`／`createDownloadDomain` 注入。

**状态纪律**：`@state-holder` 4 处（`server/main.js:52`、`web/misc-search/artist-focus.js:4`、`web/waterfall/rotation-model.js:15`、`web/waterfall/tag-cn.js:8`）＝快照 `state=4`；面内模块级可变状态只有 `rotation-model`（读写 rotate90/resetAngle/rotationOf）与 `tag-cn`（写 ensureTags／读 translate），两者均登记；`download/source-selection.js:8` 的 `const Set` 是冻结白名单、不可变，不计状态。面内无未登记状态（`rg "^let |^var "` 六目录 → 0 命中）。面外候选见 O-6。

**单一职责逐模块**（每个模块后为「移走该问题，哪些输出一起失效」）：

| 模块（导出数；生产入边） | 移走该问题→同灭的输出 |
|---|---|
| `download/admission.js`（1；service） | 准入判定→708/709/711/712/716 的唯一裁决无输出 |
| `download/card-resolver.js`（1；download/domain） | 卡片→原始来源解析→708/717/738/1066 的 URL/候选/键全灭 |
| `download/domain.js`（1；wiring） | 下载域装配→service/route/runner/恢复全不可构造 |
| `download/headers.js`（1；wiring） | P 取件头→P 下载与高清预览头无输出 |
| `download/naming.js`（4；admission/service/source-selection） | 下载命名语法→文件名/扩展名/避重名三输出同灭 |
| `download/panel.js`（1；read-model） | 面板投影→running/history/badge 同灭（717/718/724/733） |
| `download/read-model.js`（1；download/domain） | 面板只读面→panel()/history() 同灭 |
| `download/redownload.js`（1；download/domain） | 库缺失→下载转接→588/738 重下入口无输出 |
| `download/repository.js`（1；download/domain） | 任务持久化→入队/活动查/失败计数/恢复/历史全灭 |
| `download/routes.js`（1；http/routes） | 下载 HTTP 面→708/712/717/724/725/737 端点不存在 |
| `download/runner.js`（1；service） | 执行循环→713/714/715/725/729/731/734/737/739/1031 执行语义全灭 |
| `download/service.js`（1；download/domain） | 请求编排→request/requestCard/start/stop/abort 同灭 |
| `download/size-admission.js`（2；download/domain） | 原始规格准入→720/1066 两项准入同灭 |
| `download/source-of.js`（1；admission/headers/service） | 站点识别→头/命名/选源三处同灭 |
| `download/source-selection.js`（2；service） | 版本选择→1066 选源与小版阈值同灭 |
| `download/task-status.js`（2；panel/repository/service） | 活动态集合→三消费方同灭 |
| `download/transfer.js`（1；download/domain） | 传输→1066 字节/流式/超时语义无输出 |
| `download/version-identity.js`（2；repository/service） | 版本/内容同一性→710/723/726/728 去重与共享同灭 |
| `download/writer.js`（2；domain/service） | 落盘→716/726/728/730/738 写与摘要同灭 |
| `library/content-key.js`（3；service/writer/scanner） | 内容摘要算法→726/728/736 内容身份与校验同灭 |
| `library/download-state.js`（1；waterfall/repository） | 三态下载判定→736 卡片下载态无输出 |
| `library/naming.js`（9；6 消费方） | 图库命名/解析语法→592/593/696/736/1030 命名全链同灭 |
| `library/path-config.js`（1；library/routes） | 根/目录解析→库域读写与扫描全灭 |
| `library/presence.js`（1；library/routes） | present 唯一写入口→738 缺失核实无输出 |
| `library/removal.js`（1；library/routes） | 画师移除清理→719 终止语义无输出 |
| `library/rename-undo.js`（3；renamer） | 批量改名/回滚→591/593 迁移回滚无输出（存量，`extends Error` 见上） |
| `library/renamer.js`（1；library/routes） | 改名编排→591/593 全部改名输出同灭（17393 B） |
| `library/repair.js`（2；routes/main） | 修复计划/执行→库域修复面同灭 |
| `library/repository.js`（1；library/routes） | local_file 读写→569/736/738 本地事实无落点 |
| `library/routes.js`（2；http/routes/main） | 库域服务与端点→569/585/586/588 全灭 |
| `library/scanner.js`（2；renamer/routes） | 目录扫描/摘要回写→569/726 本地文件事实无来源 |
| `preview/cache.js`（1；http/routes） | 预览缓存→预览缓存输出无 |
| `preview/hd.js`（3；http/routes） | HD 取图/类型/可动画→696/预览高清面同灭 |
| `preview/routes.js`（1；http/routes） | 预览端点→预览 HTTP 面不存在 |
| `waterfall/admitted-pages.js`（1；waterfall/domain） | 准入页并集→683 唯一输出（SIM/ADMIT 消费）无 |
| `waterfall/display-source.js`（4；7 消费方） | 展示行/日期/pid→726 展示行与日期判定同灭 |
| `waterfall/domain.js`（1；main） | 瀑布流装配→卡片/排序/视图/相似读面全不可构造 |
| `waterfall/filter.js`（7；order） | 「哪些卡可见」谓词→黑名单/两下载谓词/DPY 边界同灭（同一可见性输出面） |
| `waterfall/order.js`（1；domain） | 可见全序→排序输出无 |
| `waterfall/page-identity.js`（1；domain） | 页身份推导→646/683 页集与准入页同灭 |
| `waterfall/paging.js`（5；snapshot） | 分页数学→翻页/目标页同灭 |
| `waterfall/posted-at.js`（1；domain） | 日期投影→排序日期/展示日期同灭 |
| `waterfall/recovery.js`（1；domain） | 补回判定→边界突破/恢复同灭 |
| `waterfall/released-facts.js`（1；domain） | 已发布投影→卡片来源/日期/准入页底座同灭 |
| `waterfall/repository.js`（4；domain） | 本卡本地文件裁决→cardsOf/pagesOf/previewFacts/revealTarget 四输出同灭（共灭用例 `683-admitted-pages-co-death`） |
| `waterfall/reveal.js`（1；http/routes） | 定位端点→696 定位无 |
| `waterfall/routes.js`（1；http/routes） | 瀑布流端点→浏览/翻页/定位 HTTP 面不存在 |
| `waterfall/snapshot.js`（1；view） | 快照存取→翻页快照同灭 |
| `waterfall/sort-key.js`（3；order） | 排序键→P>Y>D/页序全灭 |
| `waterfall/view.js`（1；domain） | 视图装配→items/分页输出同灭 |
| `wiring/crawl-engine.js`（1；main） | 抓取组合→抓取域装配无 |
| `wiring/download-domain.js`（1；main） | 下载组合→下载域装配无 |
| `wiring/dpy.js`（1；main） | DPY 组合→DPY 域装配无 |
| `wiring/misc-search.js`（1；main） | 检索组合→检索域装配无 |
| `wiring/similarity.js`（1；main） | 相似组合→相似域装配无 |
| `web/waterfall/BlacklistModal.vue`（default；WaterfallPage） | 黑名单弹窗视图与其模板输出 |
| `web/waterfall/CardActions.vue`（default；WaterfallCard） | 卡片操作条视图/触发输出 |
| `web/waterfall/CardContextMenu.vue`（default；WaterfallPage） | 右键菜单视图与动作输出 |
| `web/waterfall/DpyAction.vue`（default；WaterfallPage） | DPY 动作视图输出 |
| `web/waterfall/DpyConfirmDialog.vue`（default；DpyAction） | DPY 确认对话框视图输出 |
| `web/waterfall/PreviewDialog.vue`（default；WaterfallPage） | 预览对话框视图/键盘/下载事件输出 |
| `web/waterfall/PreviewImage.vue`（default；PreviewDialog） | 预览图渲染/缩放输出 |
| `web/waterfall/PreviewToolbar.vue`（default；PreviewDialog） | 预览工具栏/下载菜单输出 |
| `web/waterfall/ViewFilterControl.vue`（default；WaterfallPage） | 筛选控件视图输出 |
| `web/waterfall/WaterfallCard.vue`（default；Masonry） | 卡片视图/角标输出 |
| `web/waterfall/WaterfallMasonry.vue`（default；WaterfallPage） | 瀑布布局渲染输出 |
| `web/waterfall/WaterfallPage.vue`（default；App） | 页面视图/预览/翻页/刷新全部输出（18731 B） |
| `web/waterfall/card-identity.js`（1；3 消费方） | 卡片实例键→预览/旋转/网格键同灭 |
| `web/waterfall/completion-refresh.js`（1；WaterfallPage） | 完成刷新→完成态重取无 |
| `web/waterfall/download-badge.js`（1；WaterfallCard） | 状态角标→唯一前端角标输出（K2） |
| `web/waterfall/dpy-api.js`（1；DpyAction） | DPY 请求→标记动作无 |
| `web/waterfall/dpy-model.js`（1；CardContextMenu） | DPY 锚点→右键入口无 |
| `web/waterfall/external-links.js`（6；4 消费方） | 外链构造/打开→标签/帖子/来源三类链接同灭 |
| `web/waterfall/foreground-color.js`（1；CardActions） | 前景色→操作条对比色无 |
| `web/waterfall/layout-model.js`（5；Masonry） | 布局数学→列数/宽度/跨格/可见标志同灭 |
| `web/waterfall/page-navigation.js`（1；WaterfallPage） | 翻页导航→翻页入口无 |
| `web/waterfall/preview-model.js`（8；3 消费方） | 预览序列/键/缩放/下载载荷→预览交互全灭 |
| `web/waterfall/refresh-channel.js`（1；WaterfallPage） | 刷新通道→刷新触发无 |
| `web/waterfall/request-query.js`（2；导航/页面） | 请求查询构造→列表请求无 |
| `web/waterfall/rotation-model.js`（3；3 消费方） | 旋转态→旋转/复位/角度读取同灭（状态已登记） |
| `web/waterfall/similarity-api.js`（2；session） | 相似拉取→轮次/增量请求无 |
| `web/waterfall/similarity-model.js`（5；main/session） | 相似游标/范围→会话选择无 |
| `web/waterfall/similarity-session.js`（1；main） | 相似会话→轮次消费/事件处理全灭（19297 B） |
| `web/waterfall/source-display.js`（2；3 消费方） | 展示行读取→ID/外链/工具栏同灭 |
| `web/waterfall/tag-cn.js`（2；main/工具栏） | 标签中文映射→翻译输出无（状态已登记） |
| `web/waterfall/view-anchor.js`（2；WaterfallPage） | 位置锚点→锚点取/可见锚点同灭 |

结论：86/86 模块的输出均归属单一问题（移走即共灭）；无新增 `extends`；状态登记与快照/读写方一致。**PASS / 0 FAIL**。

### 2.7 根因归并（每轮固定项）

本轮新增 **FAIL 0**，无新增根因需归并。上一轮（r13）的 5 条根因在本轮字节上逐条闭合，且用「删掉新机件→用例转红」核对修的是根因还是症状（隔离副本 `D:/tmp/b06-r14/isolated3`，不动工作区）：

| r13 根因 | 当前唯一权威 | 删除自检（实际输出） | 修根因／症状 |
|---|---|---|---|
| R1 本卡当前本地文件存在有键/无键两条并列判定 | `waterfall/repository.js:65` 一次裁决（`:72-74` 身份、`:84-87` 本卡在盘行、`:89-92` 三输出） | 删「在盘行优先」→ `736-keyless-current-file` 2 例红、`736-selection-parity` 红（9 tests / 6 pass / 3 fail）；删无键字节摘要身份→`726-keyless-share-status` 红（4/3/1） | **根因**：旧分支被删，不是新增覆写 |
| R2 页身份编码自拼第二套 | `admitted-pages.js:7,24` 只调 `clusterKey` | 把 `:24` 改成自拼 `` `${page.workId}|${page.pageKey}` `` → `683-page-identity-encoding` 1 tests / 0 pass / 1 fail（静态钉住） | **根因** |
| R3 domain 双出口（顶层 `admittedPagesOf`） | `domain.js:48` 只在 `repository` 合成一次；顶层仅 5 键 | 把顶层键加回→`683-admitted-pages-co-death`「准入页身份不在卡片模块导出面」红（3/2/1） | **根因** |
| R4 内容摘要双算法 | `content-key.js:5-13`；`writer.js:5,35` 复用工厂 | 行为层无法用删除自检区分（同算法双实现等价）；以 import 面＋`rg` 判：下载链 md5 只一处（`content-key.js:6`），`writer.js` 无 `createHash` | **根因（结构性判定）** |
| R5 审核期候选不可界定 | 报告末行＝最后写盘；`src/tests` 最大 mtime 22:19:05 | 本席 22:26—23:02 全部实测期间字节未变（22:42、23:02 两次复核 mtime 仍 22:19:05） | **根因（流程）** |

对二审 r8 两项阻断的归并：696 定位关联与仓储共灭不是两个独立补丁，均落在 R1「本卡文件单点」与 R3「单一出口」之下；删除自检分别触发对应用例，说明没有为阻断单独加旁路。

症状 or 根因的逐条回答：R1—R5 全部为根因（旧的双路径/双编码/双出口/双算法被删除或收敛到单一函数，而不是在新路径上再加判定）；本轮整改没有出现「新增一层兼容/守卫」的痕迹。

### 2.8 禁止补丁套补丁／禁止无主判定

**同一事实单权威**（逐个核对导出面与调用方）：

| 事实 | 唯一权威 | 反证 |
|---|---|---|
| 内容摘要算法 | `library/content-key.js:5` `createContentHash` | `rg -n "createHash\('md5'\)"` 三目录仅 `content-key.js:6`；`writer.js:35` 复用 |
| 本卡当前本地文件 | `waterfall/repository.js:65 selectCardFile` | 预览/定位/下载态/重下都经它；无第二选择点 |
| 页身份编码 | `similarity/cluster.js#clusterKey` | `admitted-pages.js` 不再自拼；静态用例钉住 |
| 准入页读面出口 | `domain.js:48 repository.admittedPagesOf` | 顶层键已删；共灭用例钉住 |
| 展示行 | `waterfall/display-source.js`＋卡片 `displayRowIndex` | 前端 `source-display.js` 只按下标取行，不重选 |
| 下载三态 | `library/download-state.js:3-8` | `repository.js:124` 唯一调用；角标/筛选只读结果 |
| 任务去重/同版本 | `download/repository.js:58 findActive`＋`version-identity.js` | 请求面 `service.js:201` 唯一调用 |
| 前端角标 | `web/waterfall/download-badge.js:8` | `rg statusBadge src` 仅 1 定义 + `WaterfallCard.vue:36` 唯一消费 |

**零调用公开面**：`verify-readers` 末行 PASS（keys=1333）。两条 `TEST_ONLY createStreamHandlers.crawl-changed/waterfall-changed` 是工具口径误报：生产读者在 `src/web/main.js:87-94`（`stream(createStreamHandlers({...}))`）→ `panel-stream.js:12-18` 按 handlers 注册并 `addEventListener`；工具只统计模块级读者，未追踪返回对象的键。记 O-3，不构成零读者。

**不可达分支／为「以后」回退**：`selectCardFile` 的 `verifiable=false` 分支可达且被 `726-shared-status-consumers.test.js:169` 钉住（强制 true 即红，见 §2.7）；三条身份路径分别由「全无键」「全有键」「混合」用例覆盖；`??` 兜底均对应真实空态（无本卡文件/无在盘行）。`DpyConfirmDialog.vue` 导出数 0 是 Vue 子组件（由 `DpyAction.vue` 模板消费），不是公开面。唯一「为 M2 留的接缝」是 `WaterfallPage.vue:362 download() {}`（有模板调用方、无行为），M2 必须实现，记 O-4；它不冒充已实现，相关 8 行已如实标 `待依赖`。

**补丁套补丁**：整改是「删旧路径」而非「加新旁路」——旧的二分支选档、`writer.js` 私有 md5、`domain.js` 顶层重复键、自拼页身份均已不存在；§2.7 删除自检证明删掉新机件即回红，说明没有保留两套。

## 3 gate 实测（本席跑；原命令）

### 3.1 全量测试

```
$ node --test
ℹ tests 1669
ℹ suites 0
ℹ pass 1668
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
（exit 0；duration_ms 37517.97）
```

### 3.2 四支校验器（末行原文）

```
$ node tools/verify-batch-plan.mjs
PASS V1–V7
$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B06
PASS BATCH-TABLE B06
$ node tools/verify-readers.mjs
  TEST_ONLY  createStreamHandlers.crawl-changed  (src/web/shell/stream-wiring.js:12)  src=0 tests=1
  TEST_ONLY  createStreamHandlers.waterfall-changed  (src/web/shell/stream-wiring.js:14)  src=0 tests=1
PASS ZERO-READER keys=1333
```

`TEST_ONLY` 两行见 O-3（生产读者 `main.js:88` 存在，工具口径未追踪返回键）。

### 3.3 归属快照

```
$ node tools/export-contract.mjs --out D:/tmp/b06-r14/contract-review2.json --seqs "708,712,720,723,724,725,727,737,738,739,1030,1031,1066,1070"
SNAPSHOT modules=302 seq=74/14 missing=0 state=4
```

面内模块 86；`state=4` 与 `@state-holder` 4 处一致（§2.6）。

### 3.4 单文件体积（12 类后缀，`src`＋`tests`）

```
CODE_FILES=792 COUNT=0 MAX=19992
```

最大件 19992 B（`web/waterfall/similarity-session.js` 19297、`download/service.js` 9151、`waterfall/repository.js` 11070、`library/renamer.js` 17393、`WaterfallPage.vue` 18731）；无超限件。

### 3.5 依赖方向扫描

```
FILES=180 DOMAINS=18 EDGES=36 CYCLES=0 PATHS=[]
FILE_CYCLES=0 PATHS=[]
```

### 3.6 gate 结论

五支 gate 全绿：`node --test` 0 fail、size `COUNT=0`、四校验器末行 PASS、归属快照 missing=0、域环 0。**PASS**。

## 4 观察项（不阻断；不影响本轮 8 条判据）

| # | 事实 | 处置 |
|---|---|---|
| O-1 | `report-b06-m1-fix-o.md` §1 称「新增与改写用例均在 §0／§1 列名」，实际 11 个测试文件中 5 个未逐个列名（§1.3 已逐个核过，无面外写入） | 记录层表述过强；不阻断，M 收口时以本报告 §1.3 为改动清单 |
| O-2 | 同页「历史有键＋当前无键」形态：卡片如实 `not_downloaded`（不得回认旧键文件，`726-shared-status-consumers:169` 钉住）；同形态点下载时 keyless 请求按 GM-141/721 以目标路径非空文件答 `local_complete`，卡片不会转已下载。该形态仅在 Y/D 再准入时 API 不再返回 md5（历史行有键）可达 | 已登记语义，非两套判定；建议 M2/后续在面板回执里说明「文件在盘但当前版本不可验证」，避免用户困惑 |
| O-3 | `verify-readers` 报 `createStreamHandlers.crawl-changed/waterfall-changed src=0`；实际生产读者 `src/web/main.js:87-94` → `panel-stream.js:12-18` 注册并监听 | 工具口径观察（只统计模块级读者，不追踪返回对象键）；非零读者，不阻断 |
| O-4 | `WaterfallPage.vue:362 download() {}` 为空接缝（模板 `:69 @download="download"` 有调用方、无行为）；`rg "/api/download" src/web` = 0 命中 | 8 行 `待依赖 @B06-M2` 的直接原因；M2 必须实现或删除该接缝，不得留在最终产品 |
| O-5 | `fill.json` 29 行 `plan` 仍写「一审增量 r5 PASS…记录层只校正锚点」，`notes` 仍指 `WaterfallPage.vue:361`（现 362） | 2026-11-24 起增量轮已不再作证据，且 fix-o 后已改产品代码；属记录层陈旧表述，判定字段（status/loc/ev）已在本轮逐行核过 |
| O-6 | 面外模块级可变状态（均不在 §1 六目录）：`src/server/platform/sessions.js:8-10`（`sessions` Map／`lapsed` Set／`recoveryConsumer`）、`src/web/shell/theme-state.js:6-7`（`mode`／`target`）、`src/web/shell/hotkeys.js:53`（`current`）。三者在 `ledger/legacy-audit.md` 清单 4 与 `ledger/legacy-remediation-plan.md:158` 以方案级登记（hotkeys 按用户口径不在整改范围），但代码内无 `@state-holder` | 属存量登记账与 AGENTS.md「代码内登记」的字面差；不在 M1 面内，本报告不计 M1 FAIL，移交下一轮存量登记账统一核（不改 M1 结论） |
| O-7 | `src/server/waterfall/filter.js:6` 注释仍指已删除的 `web/waterfall/waterfall-model.js#statusBadge`（r12 O-3 延续） | 注释层陈旧指针，行为无影响；建议随下次触碰该文件时改指 `download-badge.js` |
| O-8 | 仓库用例钉住「在盘行优先」用的是「已删行先插、在盘行后插」的种子；「在盘行 id 更小」的逆序仅由本轮探针 P4 覆盖 | 回归风险低（删该行即红）；建议后续把这组逆序并入 `736-selection-parity` 种子矩阵 |

## 5 结论

- 功能完整：36 行逐行成立（28 已实现有可运行证据 / 8 待依赖有 `@B06-M2` 与具体依赖点），113 锚点与 55 个证据文件全部实跑通过。
- 结构：本卡文件/内容摘要/页身份/准入页出口各只有一个权威实现；86 个面内模块单一职责成立；无新增 `extends`；状态登记与快照一致；无零读者公开面（`verify-readers` PASS）。
- 未发现补丁套补丁、无主判定、不可达分支或为「以后可能」写的回退；观察 8 项均为记录层/工具口径或 M2 移交项，不阻断。
- 八条判据：**PASS 8 / FAIL 0**。

B06_M1_REVIEW_FULL_R14: PASS 8 / FAIL 0
