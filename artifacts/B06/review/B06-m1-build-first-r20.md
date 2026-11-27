FIRST_REVIEW_FULL: PASS/0

# B06 M1 施工全量审核 r20（一审）

## 0 范围、派单与证据根

- 席别／轮次：一审 r20；唯一报告路径 `artifacts/B06/review/B06-m1-build-first-r20.md`。
- 被审对象：当前工作树 `src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`；差异基线 `D:/tmp/b06-second-r9/candidate-end.json`＋`D:/tmp/b06-second-r9/isolated`；改动申报 `artifacts/B06/m1/report-b06-m1-fix-t6.md`。
- 共用判据：`D:/tmp/b06-m1-checklist.md`（Q3-1…Q3-6＋R14-1…R14-8，共 14 条）。本轮每一条均自行跑命令、留原始输出；证据落在 `D:/tmp/b06-m1/review-r20/`。
- 用户裁定复核：Y 站正式下载名 `yande.re <yid> <tags...>.<ext>`、P 为 `<pid> p<n> <画师名>.<ext>`、D 为 `D_<did> <画师名>.<ext>`；以 `tests/unit/download/1030-yandere-tags-naming.test.js:11`、`src/server/download/naming.js:13` 及本报告 Q3/I2/I4 实跑为准。
- 未采用主控自核、作者自证或历史审核 PASS 作为免验依据；报告只引用本席本轮实跑输出。

### 派单越界检查

逐项核对派单：① 未给施工步骤；② 未预下合规结论（未写「应 PASS」等）；③ 引用共用清单、基线、报告均作为取证入口而非判定结论；④ `BATCH=B06`、`SEQ=708-739,1030,1031,1066,1070`、`MUTATE=artifacts/B06/review/**` 与报告路径一致。结论：`派单越界检查：无`。

## 1 判定总表（14/14）

| 判据 | 判什么 | 结论 | 本席原始证据（摘录） |
|---|---|---|---|
| Q3-1 / 721 | P 双无键换版：第二次请求不得 local_complete、两任务两文件 | PASS | 红 `D:/tmp/b06-m1/review-r20/red-q3-1-721-same-path-keyless.tap`：`second.reason="local_complete"`、`taskCount=1`、`onDisk` 1 项、`# fail 1`；绿 `green-q3-1-...tap`：`second.created=true,id=2`、`taskCount=2`、`onDisk` 2 项、`secondBytes="q3-1-p-original-v2"`、`# pass 1/# fail 0` |
| Q3-2 / 726 | GM-207 前段共享、后段版本分别管理，分列判定 | PASS | 红 `red-q3-2-...tap`：后段 `card.downloadState="downloaded"`、preview/reveal 指 v1，`not ok 1`；绿 `green-q3-2-...tap`：后段 `not_downloaded/preview=null/reveal=null`，前段 `downloaded`、`relPath=null`、preview/reveal 均指 Y 文件，`# pass 2/# fail 0`。见 §2 J1/J2 两行 |
| Q3-3 / 728 | 在办无键旧任务不得吞掉新版；队列回执与两文件字节 | PASS | 红 `red-q3-3-...tap`：`second.reason="task_exists"`、同 id 1；绿 `green-q3-3-...tap`：`created=true,id=2`、`taskCount=2`、`bytesByPath` 分别为 `...-v1`/`...-v2`、`# pass 1/# fail 0` |
| Q3-4 / 735 | 已准入双无键新版的可数交付结果 | PASS | 红 `red-q3-4-...tap`：`local_complete`、`taskCount=1`、`onDisk` 1；绿 `green-q3-4-...tap`：`admit.result="versioned"`、`taskCount=2`、`onDisk.length=2`、`# pass 1/# fail 0` |
| Q3-5 / 736 | 卡片下载态、预览、定位三消费者与文件字节同源 | PASS | 红 `red-q3-5-...tap`：`downloaded`、preview/reveal 字节均为 v1；绿 `green-q3-5-...tap`：`not_downloaded`、`preview=null/previewBytes=null`、`reveal=null/revealBytes=null`（回远端），`# pass 1/# fail 0`。算点/落库/读面未改动联动见 §6 |
| Q3-6 / 公开面 | `waterfall.domain.recovery`、`download.domain.stop` 对象级读者 | PASS | 红 `red-q3-6-...tap`：`recovery present=true,prodReaders=0,testReaders=2,TEST_ONLY/ZERO_READER`；`stop present=true,prodReaders=0,testReaders=1,TEST_ONLY/ZERO_READER`；绿 `green-q3-6-...tap`：两者 `present=false,prodReaders=0,testReaders=0,ABSENT`，`# pass 1/# fail 0` |
| R14-1 / 36 行逐行 | seq/状态/loc/ev/依赖自洽 | PASS | `D:/tmp/b06-m1/review-r20/loc-out.txt`：`MISSING=0 ROWS=36`，逐锚点回读见 §2；`fillcmp.cjs`：`ROWS=36 FILL=36 ISSUES=0 EXTRA=0`；65 个证据文件存在；36 组测试实跑全绿，见 §2 |
| R14-2 / I1 | 申报字节差异集 == 实际差异集，逐 hunk 覆盖 | PASS | `i1b.cjs`：`declared=66 actual=66 removed=0`，`UNDECLARED`/`EXTRA_DECLARED` 为空；`i1hunks.cjs`：`declared_rows=66 bad=0`（`git diff --no-index -U0` 每 hunk 均落在申报行段） |
| R14-3 / I2 | 历史 A1—A5、R4-1/2/3、N1/2/3、K1—K5、r8 两项红→绿 | PASS | `i2-*.tap` 13 组：A1 1/0、A2 5/0、A3 3/0、A5 6/0、R4-1 1/0、R4-2 11/0、N1 2/0、N2N3 3/0、K1 8/0、K2 135/0、K3 14/0、K4 8/0、K5 3/0，exit 均 0；r8 696 `DUPLICATE_REVEAL …"ok":true`、pass 1/fail 0；r8 boundaries 四组注入均红、恢复全真，见 §4 |
| R14-4 / I3 | 改动文件全部直接 import/调用方各至少一条断言；跨层对账 | PASS | `importers2.cjs` 逐文件列出 21 个生产 import 面；`consumer-copy` 将 `version-identity.js`、`library/naming.js`、`download/naming.js`、`download/admission.js` 换回 r9 版本后三组消费端断言全部转红，见 §5；`ev-*.tap` 与 §6 对账未改动处 |
| R14-5 / I4 | 未改动路径与改动处对同一业务事实一致 | PASS | 同一 Q3/Q3-2/Q3-4/Q3-5 两侧断言覆盖算点/落库/读面；`r19-i4-y-rename` 与 `r19-1030-tags-e2e` 当前树全绿；Y 文法只在 `library/naming.js` 解析/改名、`download/naming.js` 构造，见 §6 |
| R14-6 / 模块化四子条 | 依赖接口、单一职责、无新增 extends、状态纪律、≤20 KB | PASS | 21 个改动生产文件的真实 import 面见 §5；`contract.json`：`SNAPSHOT modules=304 seq=74/36 missing=0 state=4`，登记持有者 4 件与 `src/server/main.js:52`、`src/web/misc-search/artist-focus.js:4`、`src/web/waterfall/rotation-model.js:15`、`src/web/waterfall/tag-cn.js:8` 一致；无新增 `extends`；`size.cjs`：`CODE_FILES=804 COUNT=0 MAX=19992`；逐模块共灭判定见 §7 |
| R14-7 / 根因归并 | 本轮 FAIL 归因、删除自检 | PASS | 本轮 14/14 PASS，FAIL=0；根因反证见 §8（仅事实层，无跨级对照行） |
| R14-8 / 补丁与无主判定 | 单一权威、零读者/不可达分支 | PASS | Y 文件名文法权威与消费端反证见 §6；`verify-readers`：`PASS ZERO-READER keys=1370`；`q3-6` 对象级公开面两键 ABSENT；无覆写/旁路/兼容层，见 §8 |

## 2 R14-1 · 36 行逐行判定

命令模板：`node --test --test-reporter=tap <该行 ev 所列文件>`；本席逐行实跑，完整输出在 `D:/tmp/b06-m1/review-r20/ev-<seq>.tap`，下表给出退出码、`# tests/# pass/# fail` 与至少一个 `loc` 回读片段。36 行状态与 `depends` 同时与 `fill.json`、`rows-b06-all.csv` 对账（`ISSUES=0`）。

| seq | id | 状态/依赖 | loc 回读（文件:行 → 代码） | ev 命令实跑输出摘录 |
|---|---|---|---|---|
| 708 | GM-022 | 待依赖 @B06-M2 | `admission.js:19` → `if (input.explicitClick !== true)…`；`service.js:206` → `url: resolved.url`；`routes.js:10` → `service.requestCard(body ?? {})` | exit 0，5/5/0；前端点击段仍为待依赖，注记与 `depends` 自洽 |
| 709 | GM-023 | 已实现 | `admission.js:19` → 显式点击校验；`service.js:237` → `admitDownload(selected,…)` | exit 0，1/1/0 |
| 710 | GM-024 | 已实现 | `service.js:94` → `candidates.some(`；`admission.js:41` → `if (localComplete)…` | exit 0，6/6/0 |
| 711 | GM-028 | 已实现 | `service.js:178` → `resolveCard(card)`；`repository.js:31` → `runEpoch,` | exit 0，1/1/0 |
| 712 | GM-054 | 已实现 | `service.js:249` → `originalRelPath`；`routes.js:8` → `/api/download/request` | exit 0，2/2/0 |
| 713 | GM-055 | 已实现 | `runner.js:18` → `while (active < concurrency)`；`service.js:57` → `concurrency = 4` | exit 0，1/1/0 |
| 714 | GM-056 | 已实现 | `runner.js:40` → `repo.recordFailure(...)`；`repository.js:87` → 任务状态集合 | exit 0，1/1/0 |
| 715 | GM-057 | 已实现 | `runner.js:56` → `repo.resumeUnfinished(...)`；`repository.js:120` → `now,` | exit 0，1/1/0 |
| 716 | GM-066 | 已实现 | `writer.js:17` → `writeOriginal`；`admission.js:21` → `convertTo` 拒绝；`content-key.js:5` → 摘要工厂 | exit 0，3/3/0 |
| 717 | GM-077 | 待依赖 @B06-M2 | `panel.js:23/28`、`read-model.js:7` → panel 读面 | exit 0，1/1/0；UI 段 @B06-M2 |
| 718 | GM-078 | 待依赖 @B06-M2 | `panel.js:21` → `const history`；`repository.js:128` → 运行任务 WHERE | exit 0，1/1/0；面板 UI @B06-M2 |
| 719 | GM-088 | 已实现 | `removal.js:20/21` → `abortForArtist` 双接线；`engine.js:249`、`repository.js:112` | exit 0，4/4/0 |
| 720 | GM-089 | 已实现 | `size-admission.js:13` → `assertDimensions`；`service.js:142`、`runner.js:40` | exit 0，3/3/0 |
| 721 | GM-141 | 已实现 | `service.js:61/84`、`scanner.js:48`、`versions.js:83`、`naming.js:52` | exit 0，9/9/0；Q3-1 独立反例另见 §1 |
| 722 | GM-163 | 已实现 | `service.js:59` → 忽略 FS 错误集合；`:64` → 非空即完成 | exit 0，2/2/0；无损坏检测分支 |
| 723 | GM-201 | 已实现 | `repository.js:73` → `findActive(unit)`；`service.js:235` → 复用 | exit 0，3/3/0 |
| 724 | GM-202 | 待依赖 @B06-M2 | `panel.js:19`、`read-model.js:7`、`routes.js:17` | exit 0，1/1/0 |
| 725 | GM-206 | 已实现 | `runner.js:40` → 自动重试；`routes.js:4` → 路由面 | exit 0，1/1/0 |
| 726 | GM-207 | 已实现 | `service.js:89`、`writer.js:17`、`library/repository.js:70`、`scanner.js:38`、`content-key.js:5`、迁移 022:2、`waterfall/repository.js:48/67/80`、`naming.js:84` | exit 0，16/16/0；本行前段/后段分列见 §1 Q3-2 |
| 727 | GM-235 | 已实现 | `routes.js:4`、`filter.js:21/35/55` | exit 0，1/1/0 |
| 728 | GM-279 | 已实现 | `repository.js:73`、`content-key.js:5`、迁移 023:2、025:3 | exit 0，5/5/0 |
| 729 | GM-280 | 已实现 | `runner.js:56`、`repository.js:120`、`main.js:357` → `download.start()` | exit 0，1/1/0 |
| 730 | GM-281 | 已实现 | `writer.js:17`、`repository.js:104` → 整份覆盖，不续传 | exit 0，1/1/0 |
| 731 | GM-282 | 已实现 | `runner.js:40`、`repository.js:87` → 留队重试 | exit 0，1/1/0 |
| 732 | GM-284 | 待依赖 @B06-M2 | `service.js:241`、`read-model.js:7`、`runner.js:18` | exit 0，1/1/0 |
| 733 | GM-285 | 待依赖 @B06-M2 | `panel.js:21/23`、`repository.js:128`、`read-model.js:10` | exit 0，1/1/0 |
| 734 | GM-286 | 已实现 | `repository.js:68` → `nextPending` 按 id；`runner.js:18/40` | exit 0，2/2/0 |
| 735 | GM-287 | 已实现 | `service.js:84/89`、`admission.js:40`、`scanner.js:48`、`versions.js:83` | exit 0，8/8/0 |
| 736 | GM-299 | 已实现 | `waterfall/repository.js:48/100/133/154`、`download-state.js:3`、`naming.js:84` | exit 0，20/20/0；Q3-5 三读面字节对账见 §1 |
| 737 | GM-316 | 已实现 | `routes.js:4`、`runner.js:56/40`、`admission.js:41` | exit 0，1/1/0 |
| 738 | GM-317 | 待依赖 @B06-M2 | `presence.js:23`、`library/routes.js:65`、`redownload.js:6`、`repository.js:102/112` | exit 0，15/15/0；用户点击段 @B06-M2 |
| 739 | GM-318 | 待依赖 @B06-M2 | `repository.js:120`、`panel.js:21`、`read-model.js:10`、`main.js:357` | exit 0，1/1/0 |
| 1030 | G02 | 已实现 | `download/naming.js:13/18/19/22`、`service.js:186`、`card-resolver.js:87` | exit 0，15/15/0；Y 多标签链与改名见 §5/§6 |
| 1031 | G03 | 已实现 | `runner.js:40`、`repository.js:94`、`service.js:99/104` | exit 0，1/1/0 |
| 1066 | DL-01 | 已实现 | `source-selection.js:51/59`、`service.js:235/142`、`transfer.js:22`、`writer.js:29`、`http-get.js:103`、`size-admission.js:13/17`、迁移 026:3 | exit 0，17/17/0 |
| 1070 | RUN-04 | 已实现 | `repository.js:120`、`runner.js:56`、`routes.js:4` | exit 0，1/1/0 |

### J1 / 726 GM-207 后段「不同版本分别管理」

- 反例（`D:/tmp/b06-m1/review-r20/red-q3-2-726-gm207-version-obligations.tap`）：v1 `1800x800` 在盘、v2 `2000x900` 两行 `content_key=NULL`、只登记 v1 文件；`card={"downloadState":"downloaded","present":1,"owned":1,"relPath":"画师甲/910 p0 画师甲.jpg"}`；preview/reveal 均指 v1 → `not ok 1`。
- 当前树同命令（`green-q3-2-...tap`）：`card={"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"}`，`preview:null`、`reveal:null` → `ok 1`，`# pass 2/# fail 0`。`relPath` 仍指本卡路径，符合「路径归属仍归本卡／旧档不得供预览定位」。

### J2 / 726 GM-207 前段「内容完全一致则共享状态」

- 反例共用探针第二用例 r9 与当前树均绿：Y/P 同非空 `content_key`，只登记 Y 文件；当前树 `card={"downloadState":"downloaded","present":1,"relPath":null}`、`preview` 与 `reveal` 同为 `"画师甲/302 画师甲.jpg"` → `ok 2`。借字节不借本卡路径，符合义务拆分。

## 3 R14-2 · I1 改动完备性（独立实算）

- 独立脚本 `i1.cjs`/`i1b.cjs` 从 `candidate-end.json` 的 `[size,mtime,sha256]` 重算当前 `src/**`、`tests/**` 及两账目文件：`DIFF=51 ADDED=15 REMOVED=0 BASEKEYS=822`，合计 66 件；与申报表行集逐名比较 `declared=66 actual=66 removed=0`，`UNDECLARED: (空)`、`EXTRA_DECLARED: (空)`。
- `i1hunks.cjs` 对 64 个 modified 文件逐个 `git diff --no-index -U0` 取实际 hunk 行段，与申报表的「实测算行段」核对：`declared_rows=66 bad=0`；added 文件全行为新增，未发现未申报行段。
- 结论：申报改动集合 == 实际字节差异集合，且行段覆盖完整，无未申报文件或未申报 hunk。

## 4 R14-3 · I2 历史 FAIL 红→绿复现

### 4.1 本席复跑结果

| 组 | 命令（文件列表见证据文件） | 退出码 / tests-pass-fail | 原始输出 |
|---|---|---|---|
| A1 | `node --test tests/unit/download/720-file-read-error-retry.test.js` | 0 / 1-1-0 | `i2-A1.tap` |
| A2 | `node --test tests/unit/download/1066-absent-session-stop-at-source.test.js tests/unit/download/1066-headers.test.js` | 0 / 5-5-0 | `i2-A2.tap` |
| A3 | `node --test tests/integration/download/726-cross-site-shared-status.test.js` | 0 / 3-3-0 | `i2-A3.tap` |
| A5 | `node --test 711-page-key-authority 712-single-batch-gate 683-admitted-pages-co-death` | 0 / 6-6-0 | `i2-A5.tap` |
| R4-1 | `node --test tests/integration/download/726-same-path-version-boundary.test.js` | 0 / 1-1-0 | `i2-R4-1.tap` |
| R4-2 | `node --test sort-key 668-display-source-authority 726-badge-source-split` | 0 / 11-11-0 | `i2-R4-2.tap` |
| N1 / 696 定位 | `node --test tests/integration/download/696-own-original-reveal.test.js` | 0 / 2-2-0 | `i2-N1.tap` |
| N2/N3 / 准入共灭 | `node --test tests/unit/waterfall/683-admitted-pages-co-death.test.js` | 0 / 3-3-0 | `i2-N2N3.tap` |
| K1 | `node --test 726-shared-content-status 728-queue-dedupe 710-local-complete-skip 735-skip-without-copy` | 0 / 8-8-0 | `i2-K1.tap` |
| K2 | `node --test tests/unit/waterfall/*.test.js` | 0 / 135-135-0 | `i2-K2.tap` |
| K3 | `node --test 726-display-row-single-point 726-badge-source-split sort-key` | 0 / 14-14-0 | `i2-K3.tap` |
| K4 | `node --test 736-versioned-current-file 736-current-version-preview-only 736-deleted-preview-premise 696-own-original-reveal` | 0 / 8-8-0 | `i2-K4.tap` |
| K5 | `node --test tests/unit/waterfall/state-holder-registry.test.js` | 0 / 3-3-0 | `i2-K5.tap` |

A4 是 738 行归属改记（`@B06-M2`，非功能缺陷），本轮由 R14-1 第 738 行状态/依赖对账与 `ev-738.tap`（15/15/0）独立确认。

### 4.2 r8 两项阻断

- 696 定位关联：`B06_PROBE_ROOT` 未设时默认当前目录；本席在仓库根实跑 `node D:/tmp/b06-second-r8/duplicate-reveal.mjs`。原始输出 `DUPLICATE_REVEAL={"sameKey":true,"relPath":"X/910 X-1.png","present":1,"state":"downloaded","previewPath":"X/910 X-1.png","target":"X/910 X-1.png","exists":true,"spawn":["explorer","/select,",true],"ok":true}`；`✔ 696 locates its surviving same-digest original`、`# pass 1 / # fail 0`，exit 0（`i2-r8-duplicate-reveal.txt`）。
- 仓储共灭：`boundaries.mjs` 内含隔离根 `D:/tmp/b06-second-r8/isolated`（旧候选）；本席把 `src/tests/package.json` 复制到 `D:/tmp/b06-m1/review-r20/boundary-copy2` 并只改脚本根到该副本，4 组注入实跑结果：`select identity EXIT=1 …# fail 5`、`select recovery EXIT=1 …# fail 1`、`select candidate EXIT=0 …# pass 5`、`select RESTORED=true`；`recovery recovery EXIT=1 …# fail 3`、`RESTORED=true`；`angle angle EXIT=1 …# fail 2`、`RESTORED=true`；`navigation navigation EXIT=1 …# fail 1`、`RESTORED=true`（`i2-r8-boundaries.txt`）。证明共灭边界仍有测试覆盖；副本注入与恢复不触碰仓库源码。

## 5 R14-4 · I3 消费端反证（本席独立造红）

方法：把 `src/**`、`tests/**` 基线快照复制到 `D:/tmp/b06-m1/review-r20/consumer-copy`，再用 `patchcopy.cjs` 逐个把当前文件替换为 r9 版本，执行消费端用例，对照当前树同命令应全绿。所有替换只落在临时副本，不触碰仓库。

| 改动文件（被替换回 r9） | 消费端命令 | r9 副本结果 | 当前树结果 |
|---|---|---|---|
| `src/server/download/version-identity.js` | `node --test tests/unit/download/728-queue-dedupe.test.js tests/unit/download/710-local-complete-skip.test.js tests/unit/download/735-skip-without-copy.test.js tests/integration/download/726-same-path-version-boundary.test.js` | `consumer-r9b-version-identity.tap`：exit 1，`# tests 6 / # pass 0 / # fail 6` | `consumer-worktree-version-identity.tap`：exit 0，`# tests 6 / # pass 6 / # fail 0` |
| `src/server/library/naming.js` | `node --test tests/unit/library/naming.test.js tests/unit/download/1030-yandere-tags-naming.test.js tests/integration/download/736-conflict-name-rescan.test.js` | `consumer-r9b-library-naming.tap`：exit 1，`# tests 7 / # pass 5 / # fail 2`（1030 两例红） | `consumer-worktree-library-naming.tap`：exit 0，`# tests 18 / # pass 18 / # fail 0` |
| `src/server/download/naming.js` | `node --test tests/unit/download/1030-site-naming.test.js tests/unit/download/1030-yandere-tags-naming.test.js tests/integration/download/1030-tags-chain-e2e.test.js` | `consumer-r9b-download-naming.tap`：exit 1，`# tests 1 / # pass 0 / # fail 1` | `consumer-worktree-download-naming.tap`：exit 0，`# tests 12 / # pass 12 / # fail 0` |
| `src/server/download/admission.js` | `node --test tests/unit/download/708-explicit-click-only.test.js tests/unit/download/716-original-format.test.js tests/integration/download/1030-tags-chain-e2e.test.js` | `consumer-r9b-admission.tap`：exit 1，`# tests 2 / # pass 0 / # fail 2` | `consumer-worktree-admission.tap`：exit 0，`# tests 3 / # pass 3 / # fail 0` |

直接 import 面（`importers2.cjs` 按解析后绝对路径）：`download/admission.js←service.js`；`card-resolver.js←download/domain.js`；`download/domain.js←wiring/download-domain.js`；`download/naming.js←admission/service/source-selection`；`panel.js←read-model.js`；`download/repository.js←download/domain.js`；`download/service.js←download/domain.js`；`size-admission.js←download/domain.js`；`source-selection.js←service.js`；`version-identity.js←repository/service`；`library/naming.js←attribution/ownership, download/naming, download/service, library/renamer, library/scanner, waterfall/repository`；`renamer.js←library/routes.js`；`library/repository.js←library/routes.js`；`library/routes.js←http/routes.js, main.js`；`scanner.js←library/routes.js`；`platform/works/admission.js←backfill, wiring/crawl-engine`；`platform/works/versions.js←download/domain, library/routes, main, works/admission, waterfall/page-identity, waterfall/repository`；`waterfall/domain.js←main.js`；`page-identity.js←waterfall/domain.js`；`waterfall/repository.js←waterfall/domain.js`；`library/directory.js←renamer/scanner`；`waterfall/page-dates.js←waterfall/domain.js`。以上生产读者均经导出面调用；未见深引用对方内部路径或读写内部字段。

## 6 R14-5 · I4 联动反证（未改动路径）

- 算点：`download/version-identity.js:9` `sameContent` 两侧都无键才退回 versionId/位置身份；`:16` `sameVersion` 优先内容键。Q3-1/Q3-3/Q3-4 与 `i2-K1.tap` 证明换版后 2 任务/2 文件，旧版不冒充新版；旧路径 `targetPathFor`（`service.js:113`）按占用加 `-N`，`736-conflict-name-rescan.tap` 与 `library/naming.js:29` `DEDUPE_SUFFIX` 一致。
- 落库：`download/repository.js:73` `findActive` 用同一 `sameVersion`；迁移 025 `version_id`、026 承诺尺寸、027 原件回落事实与 `download/admission.js:30` 命名校验、`service.js:239` 选版回写同源；`ev-1030.tap`/`ev-1066.tap` 全绿。
- 读面：`waterfall/repository.js:48` `latestVersionRows` 定当前版，`:56` 无键本卡摘要进 `currentKeys`，`:69` `byIdentity` 同源；`selectCardFile` 同时供 `cardsOf`、`:153` `previewFacts`、`:174` `revealTarget`。Q3-5 三读面同时转空、Q3-2 前段仍共享，说明「同内容共享」「当前版本」「在盘可用」三件事没有两套判定。
- Y 命名联动：`library/naming.js:88` 解析 `<rest>` 为标签表、`artist=null`，`:124` `replaceArtistName` 按标签命中替换，`:34` `scanner.js` 有标签时核对 `tags.includes(folderName)`；`download/naming.js:18` 构造 `yande.re <yid> <tags...>`。本席实跑 `r19-i4-y-rename.test.mjs` 与 `r19-1030-tags-e2e.test.mjs`（当前树）：`R19_I4 …"out":"yande.re 1063243 标准名 blue_archive halo.png"`、`R19_1030 …"target_rel_path":"画师甲/yande.re 1063243 … wet.png"`、退出 0（`r19-i4-green.tap`）。未出现另一处 Y 文法或 `artist` 双义。

## 7 R14-6 · 模块化四子条逐模块判定

- **依赖接口不依赖实现**：`download/admission.js` 只 `import { downloadFileName }` 与 `downloadSourceOf`，不读 `naming.js` 内部正则；`waterfall/repository.js` 只经 `parseFileIdentity`／`latestVersionRows` 取身份与版本；`scanner.js` 经 `attributeVersion` 注入归版。§5 的 21 个真实 import 边全部为导出函数/构造注入。单一职责与共灭逐模块（审核席判定）：
  - `library/naming.js`（`parseImageName`／`replaceArtistName`／`dedupeName`／`identityOf`）：移走「本地文件名解析与画师名替换」则四者一起失效；构造方 `download/naming.js` 仅借用 `toFolderName`／`dedupeName`，不承担解析语义。
  - `download/naming.js`（`downloadFileName`／`withExtension`／`withFreeName`／`extensionOfUrl`）：移走「正式下载名的构造」则四者一起失效；`admission.js` 与 `service.js` 共用构造，无第二份模板。
  - `download/version-identity.js`：移走「同图身份判定」则 `sameContent`／`sameVersion` 与 repository/service 两处调用一起失效；Q3/I2 消费端反证已验证。
  - `library/scanner.js`：移走「扫描归位」则解析、归属核验、`attributeVersion` 注入与 `repo.upsertFile` 一起失效；版本事实由 `attributeVersion` 外部提供。
  - `waterfall/repository.js` 的 `selectCardFile`：移走「当前卡本地文件选择」则 `cardsOf`／`previewFacts`／`revealTarget` 一起失效；R4-2/N1/N2N3/K4 的共灭用例和 `i2-r8-boundaries.txt` 已实跑。
  - `waterfall/page-identity.js`／`page-dates.js`：移走页身份则 `admitted-pages` 与卡片四输出一起失效，补回/日期输出不受影响（`683-admitted-pages-co-death.test.js`）。
- **组合优先于继承**：改动文件新增 `extends` 命中 0；本报告未发现新继承。
- **状态纪律**：`tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070'` 本席实跑 `SNAPSHOT modules=304 seq=74/36 missing=0 state=4`；4 个 `@state-holder` 登记与快照逐条一致（列表见 §1 R14-6 行）。改动文件 `download/**`、`library/naming.js`、`library/scanner.js`、`waterfall/repository.js` 均为纯函数或组合注入，未新增模块级可变状态。
- **单文件 ≤20 KB**：本席扫 `src,tests` 的 12 类后缀：`CODE_FILES=804 COUNT=0 MAX=19992`。

## 8 R14-7 根因归并、R14-8 补丁与无主判定

- 本轮 14 条判据全部 PASS，FAIL=0，故「本轮 FAIL 按唯一权威归并」为空集；删除自检以反例而非空话给出：把 r9 的 `version-identity.js`、`library/naming.js`、`download/naming.js`、`admission.js` 分别放回临时副本，§5 四组断言分别出现 6/6、2/7、1/1、2/2 失败（计数见上表）；恢复当前树同命令全绿。被移除的正是「同图身份」「Y 名文法与改名」「正式名构造与准入」本身，不是无关机件。
- 同一业务事实的权威清单：内容身份＝`version-identity.js`；实测摘要＝`library/content-key.js`；版本行归属＝`platform/works/versions.js`＋`attributeVersion` 注入；本地文件名解析/改名＝`library/naming.js`；正式下载名构造＝`download/naming.js`；当前卡本地文件选择＝`waterfall/repository.js#selectCardFile`；页身份＝`page-identity.js`；进度面板读面＝`download/panel.js`＋`read-model.js`。未发现同一事实的第二份实现、覆写层或后置迁移修补。
- 零调用/不可达：`verify-readers.mjs` 实跑 `PASS ZERO-READER keys=1370`；Q3-6 对象级读者核对后 `recovery`／`stop` 均不在生产返回面上。未见为「以后可能」保留的分支；`request()` 与 `requestCard()` 的分工是进程内已解析单位与 HTTP 卡片身份两个现用入口，均有直接调用方。

## 9 Gate 与收口

- `node --test --test-reporter=tap` 全量：exit 0，`# tests 1698 / # pass 1697 / # fail 0 / # skipped 1 / # todo 0`（`full.tap`）。
- 单文件体积：见 §7（`COUNT=0`）。四校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1370`。
- 用户裁定 Y 文件名：见 §1 Q3-5/§6 与用户原文所要求的三站格式；1030 行 `ev` 包含 `1030-yandere-tags-naming.test.js` 与 `1030-tags-chain-e2e.test.js`，两条均实跑绿。
- 所有 14 条判据均给本席命令与原始输出，不存在抽样或沿用历史 PASS。结论：一审全量 PASS/0。

B06_M1_BUILD_REVIEW_FIRST_R20: PASS 0 / FAIL 0
