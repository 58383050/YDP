FIRST_REVIEW_FULL: FAIL/3

# B06 M1 施工全量审核 · 一审 r27

被审对象：当前仓库 `src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`；差异基线 `D:/tmp/b06-second-r9/candidate-end.json`；改动申报 `artifacts/B06/m1/report-b06-m1-fix-t11.md`。判据全文 `D:/tmp/b06-m1-checklist.md`。本席未读取先前审核结论。

## 0 派单越界检查

逐项核对派单四项：

- **施工步骤**：派单 §1 只给被审对象、基线、改动申报、清单路径与 2026-11-25 用户已确认的命名事实；未给编码步骤、未指定改法。无。
- **预下合规结论**：派单未写任何 PASS/FAIL 预判，§5 明写「无。本席不读取先前审核结论」。无。
- **把引用当作要求**：清单与 t11 报告只作被审对象与判据载体；§1 的 1030 命名格式是用户已确认的需求事实，与清单 §3 的 ev 判定同向，未新增要求。无。
- **范围块**：`BATCH=B06`、`SEQ=708-739,1030,1031,1066,1070`（32＋4＝36）、`MUTATE=artifacts/B06/review/**`；本席报告路径 `artifacts/B06/review/B06-m1-build-first-r27.md` 在范围内。无。

**派单越界检查：无**

## 1 结论摘要

功能面成立：36 行 ev 用例全部由本席实跑，81 件用例逐行合计 `fail=0`；Q3 六探针在 r9 未修根全红、在当前树全绿；I1 申报 117＝实际 117；I2 回归项全绿（K2 旧探针失效另记 O-1）。

结构面不成立，3 项 FAIL：

| 编号 | 判据 | 事实 | 证据 |
|---|---|---|---|
| F1 | R14-1／最高要求 1 | 36 行中 22 行的 `loc` 含旁锚，共 29 处；711 两处锚点全旁；709/723/1031/1066 把 `service.js:248`（零读者别名）当实现位置；t11 §3「LOC_BAD=0」不成立 | §3 逐行表、§4 明细 |
| F2 | R14-6／最高要求 4 | `service.js:248-249` 两个导出零读者：`createDownloadRunner`（本批新增）、`createDownloadService`（旧名兼容别名）；`service.js:15` 的 `createDownloadWorker` 导入只服务该别名 | §5 |
| F3 | R14-8／最高要求 5 | 「目标目录已占用文件名」同一事实在 `service.js:104-131` 与 `worker.js:10-32` 各实现一次，均在生产调用链上；仅差「排除自身任务」 | §6 |

根因归并见 §R14-7：三项同源于 T11「执行器拆分只改了调用点，旧面／旧规则／旧锚未随迁」。

四栏索引（共用清单 §0/§1 要求每条都有「判什么／反例怎么造／什么算红／探针与命令」，下表给出 14 条作答位置；Q3 六条在本报告 §2 逐字展开，R14 八条在 §2 给出判＋关键命令，逐项原始输出见随后各节与证据目录）：

| 判据 | 判什么 | 反例怎么造 | 什么算红 | 探针与命令／作答位置 |
|---|---|---|---|---|
| Q3-1—Q3-6 | 见本节各条首栏 | 见本节各条第二栏 | 见本节各条第三栏 | 见本节各条探针／红绿输出 |
| R14-1 | 36 行状态、depends、loc、ev 自洽 | 逐行回读 loc 锚点，实跑 ev，核 8 行待依赖去向 | 任一锚点旁锚、状态无依赖、ev fail>0 | §3/§4；`node D:/tmp/b06-m1/evidence-r27/row-summary.cjs`、`loc-table.cjs` |
| R14-2 | I1 申报改动 == 实际字节差异集 | 以 r9 候选清单为基线重算 src/tests/两账文件的 size+sha256 | 未申报文件、未申报 hunk、尺寸或类型不符 | §2 R14-2；`git diff --no-index -U0`＋重算脚本输出 |
| R14-3 | I2 A1—A5/R4-1/2/3/N1/2/3/K1—K5/r8 两项均绿 | 指定用例在候选树实跑；r8 共灭注入 throw 再恢复 | 任一用例红、注入未转红或未恢复 | §2 R14-3；见该表逐项命令与输出摘录 |
| R14-4 | 每个改动文件的直接 import/调用方不破 | 扫 26 个 src 改动文件的 importers，对无直接测试者跑消费者用例 | 任一消费者断言红或有改动文件无人覆盖 | §2 R14-4；`node --test` 62 件，218/218/0 |
| R14-5 | 未改动路径与改动处对同一业务事实同源 | 核内容键、等键共享、展示行、下载态、三处文件定位 | 同一事实两套判定 | §2 R14-5；`rg md5 src`、`726-*`／Q3-5 输出 |
| R14-6 | 四子条逐模块成立 | 读导出面与全部调用方；核 import 深度、共灭、`extends`、`@state-holder`、文件体积 | 深引用、移走问题后输出仍存活、新增 extends、未登记状态、代码>20KB | §2 R14-6；`rg '\bextends\b' src`、`export-contract` 快照、体积扫描 |
| R14-7 | 本轮 FAIL 按唯一权威归并并逐条标根因/症状 | 对 F1/F2/F3 做删除自检 | 只修症状、未指出缺失的唯一权威 | §2 R14-7；三项删除自检表 |
| R14-8 | 无双权威、无零读者公开面、无不可达分支 | 查别名读者与占用名生产链 | 两处权威实现或任一零读者导出 | §5/§6；`export-readers.cjs`、service/worker/runner 行段回读 |

## 2 判据逐条判定

### Q3-1 · 721（GM-141）· PASS

- **判什么**：P 同页前后两版均无内容键、旧原图仍在盘时，第二次请求不得 `local_complete`；必须建独立任务并把新版字节落到独立文件。
- **反例怎么造**：`downloadIntegrationFixture` 播种 P 单页；v1 `1800x800` 下载完成；追加 v2 `2000x900`、`content_key=NULL`；切换 transfer 字节为 v2；第二次 `requestCard`；读任务数、在盘文件数、第二任务目标字节。
- **红**（默认根＝`D:/tmp/b06-second-r9/isolated`）：
```
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs
# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,
  "second":{"created":false,"reason":"local_complete"},"taskCount":1,
  "onDisk":["910 p0 画师甲.jpg"],"secondBytes":null}
not ok 1 - Q3-1 / 721 / P 双无键换版：第二次请求不得 local_complete
# tests 1 / # pass 0 / # fail 1
```
- **绿**（`$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"`，同命令）：
```
# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,
  "second":{"created":true,"id":2},"taskCount":2,
  "files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"],
  "onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"secondBytes":"q3-1-p-original-v2"}
ok 1 - Q3-1 / 721 / P 双无键换版：第二次请求不得 local_complete
# tests 1 / # pass 1 / # fail 0
```
- **判**：PASS。红侧 `created=false/reason=local_complete/taskCount=1`，绿侧 `created=true/id=2/taskCount=2/onDisk=2/第二任务字节=v2`，与判据逐项对齐。

### Q3-2 · 726（GM-207）· PASS（前段／后段分列）

- **判什么**：前段＝等键跨站共享已下载状态（借字节不借本卡路径）；后段＝P 双无键换版后旧档不得冒充当前版，预览／定位不得供旧档。
- **反例怎么造**：后段只登记 v1 文件（`present=1,owned=1,contentKey=md5(v1),versionId=v1`），v2 为当前版；前段 Y/P 同非空 `content_key`，只登记 Y 文件。
- **红**：
```
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs
# Q3_2A {"versions":[1,2],"oldBytesOnDisk":"q3-2-old-original",
  "card":{"downloadState":"downloaded","present":1,"owned":1,"relPath":"画师甲/910 p0 画师甲.jpg"},
  "preview":"画师甲/910 p0 画师甲.jpg","reveal":"画师甲/910 p0 画师甲.jpg"}
not ok 1 - Q3-2a / 726 GM-207 后段
ok 2 - Q3-2b / 726 GM-207 前段
# tests 2 / # pass 1 / # fail 1
```
- **绿**：
```
# Q3_2A {"versions":[1,2],"oldBytesOnDisk":"q3-2-old-original",
  "card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"},
  "preview":null,"reveal":null}
# Q3_2B {"sharedBytesOnDisk":"q3-2-shared",
  "card":{"downloadState":"downloaded","present":1,"relPath":null},
  "preview":"画师甲/302 画师甲.jpg","reveal":"画师甲/302 画师甲.jpg"}
ok 1 - Q3-2a / 726 GM-207 后段
ok 2 - Q3-2b / 726 GM-207 前段
# tests 2 / # pass 2 / # fail 0
```
- **判**：PASS。后段 `downloadState=not_downloaded/present=null/preview=null/reveal=null`；前段 `downloaded/relPath=null/preview=reveal=Y 文件路径`。两段分别成立，未用「共享」一条盖过后段。

### Q3-3 · 728（GM-279）· PASS

- **判什么**：旧无键任务在办时，新版本再请求不得 `task_exists` 并入旧任务；两任务完成后各留一份字节。
- **反例怎么造**：transfer 用 `started/release` 卡住首任务；进入 transfer 后追加 v2 并切换字节；第二次 `requestCard`；记录队列回执与两文件字节。
- **红**：
```
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs
# Q3_3 {"first":1,"second":{"created":false,"reason":"task_exists","id":1},"firstVersionId":1,"secondVersionId":2}
not ok 1 - Q3-3 / 728 / P 双无键在办：新版必须获得独立任务
# tests 1 / # pass 0 / # fail 1
```
- **绿**：
```
# Q3_3 {"first":1,"second":{"created":true,"id":2},"firstVersionId":1,"secondVersionId":2}
# Q3_3_AFTER {"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],
  "bytesByPath":{"画师甲/910 p0 画师甲-1.jpg":"q3-3-p-original-v2",
                 "画师甲/910 p0 画师甲.jpg":"q3-3-p-original-v1"}}
ok 1 - Q3-3 / 728 / P 双无键在办：新版必须获得独立任务
# tests 1 / # pass 1 / # fail 0
```
- **判**：PASS。队列回执 `created=true/id=2`（非 `task_exists`），`taskCount=2`，两文件字节 v1／v2 各一份。

### Q3-4 · 735（GM-287）· PASS

- **判什么**：已准入双无键新版后第二次请求，必须给出可数结果：任务数 2、在盘文件数 2。
- **反例怎么造**：`admitSourceRecord` 先准入 v1 并下载完成，再准入 v2（`result=versioned`），第二次 `requestCard`，读任务数与画师目录文件数。
- **红**：
```
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-4-735-local-complete-counts.test.mjs
# Q3_4_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}
# Q3_4 {"second":{"created":false,"reason":"local_complete"},"taskCount":1,
  "onDisk":["910 p0 画师甲.jpg"],"files":["画师甲/910 p0 画师甲.jpg|present=1"]}
not ok 1 - Q3-4 / 735
# tests 1 / # pass 0 / # fail 1
```
- **绿**：
```
# Q3_4_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}
# Q3_4 {"second":{"created":true,"id":2},"taskCount":2,
  "onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],
  "files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"]}
ok 1 - Q3-4 / 735
# tests 1 / # pass 1 / # fail 0
```
- **判**：PASS。实际数字 `taskCount=2`、`onDisk.length=2`，非「不复制／跳过」自述。

### Q3-5 · 736（GM-299）· PASS

- **判什么**：v1 在盘、v2 已准入未下载时，卡片下载态／`previewFacts`／`revealTarget` 三者不得把 v1 字节当当前版；正确结果是预览／定位为空（回远端）。
- **反例怎么造**：下载 v1；`admitSourceRecord` 准入 v2 但不请求下载；用 `createWaterfallDomain` 读三面，并对预览／定位路径实际读盘比字节。
- **红**：
```
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-5-736-read-end-bytes.test.mjs
# Q3_5 {"card":{"downloadState":"downloaded","present":1,"owned":1,"relPath":"画师甲/910 p0 画师甲.jpg"},
  "preview":"画师甲/910 p0 画师甲.jpg","previewBytes":"q3-5-p-original-1800x800",
  "reveal":"画师甲/910 p0 画师甲.jpg","revealBytes":"q3-5-p-original-1800x800",
  "v1":"q3-5-p-original-1800x800","v2":"q3-5-p-original-2000x900"}
not ok 1 - Q3-5 / 736
# tests 1 / # pass 0 / # fail 1
```
- **绿**：
```
# Q3_5 {"card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"},
  "preview":null,"previewBytes":null,"reveal":null,"revealBytes":null,
  "v1":"q3-5-p-original-1800x800","v2":"q3-5-p-original-2000x900"}
ok 1 - Q3-5 / 736
# tests 1 / # pass 1 / # fail 0
```
- **判**：PASS。三面同源：`downloadState=not_downloaded`、预览／定位为 `null`（不回退旧版）；未改动处（算点／落库／读面）由 §I4 对账。

### Q3-6 · 公开面（`waterfall.domain.recovery` / `download.domain.stop`）· PASS

- **判什么**：生产域返回对象不得携带只有测试读者或零读者的键；须逐键按对象级核，不按键名跨对象汇总。
- **反例怎么造**：用 `createWaterfallEnv` 装配 `createWaterfallDomain`，用同一真库装配 `createDownloadDomain`；读返回键；在 `src/server/**` 与 `tests/**` 按接收者名做对象级 AST 读者扫描。
- **红**：
```
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs
# Q3_6 {"verdict":[
  {"object":"waterfallDomain","key":"recovery","present":true,"prodReaders":0,"testReaders":2,"verdict":"TEST_ONLY/ZERO_READER"},
  {"object":"downloadDomain","key":"stop","present":true,"prodReaders":0,"testReaders":1,"verdict":"TEST_ONLY/ZERO_READER"}],"prodHits":[]}
not ok 1 - Q3-6
# tests 1 / # pass 0 / # fail 1
```
- **绿**：
```
# Q3_6 {"verdict":[
  {"object":"waterfallDomain","key":"recovery","present":false,"prodReaders":0,"testReaders":1,"verdict":"ABSENT"},
  {"object":"downloadDomain","key":"stop","present":false,"prodReaders":0,"testReaders":0,"verdict":"ABSENT"}],"prodHits":[],
  "testHits":[{"file":"tests/unit/waterfall/756-recovery-fact-boundary.test.js","line":20,"object":"waterfallDomain","key":"recovery"}]}
ok 1 - Q3-6
# tests 1 / # pass 1 / # fail 0
```
- **判**：PASS。两键均 `present=false`；`756-recovery-fact-boundary.test.js:20` 是断言 `undefined` 的负向读者，不构成生产面。逐键字段已转录：`recovery={present:false,prodReaders:0,testReaders:1,ABSENT}`、`stop={present:false,prodReaders:0,testReaders:0,ABSENT}`。

### R14-1 · 功能完整（36 行逐行）· **FAIL**

- 36 行逐行见 §3：每行给 `seq｜状态是否成立｜loc 回读｜ev 实跑`。ev 侧 36 行全绿（81 件用例，逐行合计 `fail=0`，原始 TAP 在 `D:/tmp/b06-m1/evidence-r27/rowtest-*.tap.txt`）。
- 状态与 `depends`：8 行 `待依赖`（708/717/718/724/732/733/738/739）均写 `@B06-M2` 与依赖点；交付段用例全绿，未交付段（前端下载接线／面板 UI／重下点击）在 `src/web/**` 确无实现（`WaterfallPage.vue:362 download() {}`，`rg download/panel src/web` 无面板）。28 行 `已实现` 的 ev 全绿。
- **FAIL 点在 `loc`**：22/36 行存在旁锚（29 处），`loc` 回读不到该行义务的实现。最重的是 711：两处锚点 `service.js:191`（`});`）与 `repository.js:71`（`ensurePath`）均与「每页独立下载单位／page_index 落库」无关；page_index 实际在 `repository.js:36/42`、`service.js:155/170`。709/723/1031/1066 把 `service.js:248`（`export const createDownloadRunner = createDownloadWorker;`，零读者别名）当实现位置。t11 §3 的 `LOC_BAD=0` 与实测不符。
- 明细：§4。

### R14-2 · I1 改动完备性 · PASS

以 `D:/tmp/b06-second-r9/candidate-end.json`（path→size,sha256）为基线，对 `src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv` 全量重算：

```
ADDED=24  REMOVED=0  CHANGED(hash)=93  => actual=117
t11 §4 声明表 declared=117
UNDECLARED=0  EXTRA_DECLARED=0  SIZE_OR_KIND_MISMATCH=0
逐文件 hunk（git diff --no-index -U0，新侧行段）覆盖检查：checked_files=93  uncovered=0
declared_added_but_existed=0；declared_modified_but_no_diff=2（fill.json／rows.csv 不在 isolated 副本内，尺寸 22528→23933、11525→12742 与声明一致）
```

申报＝实际，未申报文件／行段为 0。PASS。

### R14-3 · I2 原 FAIL 项红→绿复现 · PASS

全部由本席实跑（文件与结果）：

| 项 | 用例／探针 | 实跑 |
|---|---|---|
| A1 | `tests/unit/download/720-file-read-error-retry.test.js`；`720-reject-release-retry.test.js` | 1/1、1/1，fail=0 |
| A2 | `tests/unit/download/1066-absent-session-stop-at-source.test.js`；`1066-headers.test.js` | 合计 3/3，fail=0 |
| A3 | `726-cross-site-shared-status.test.js`；`726-keyless-share-status.test.js`；`726-shared-status-consumers.test.js` | 合计 5/5，fail=0 |
| A4 | `588-redownload-triggers.test.js`；`738-deleted-redownload.test.js` | 合计 5/5，fail=0 |
| A5 | `712-batch-route.test.js`；`712-no-batch-download.test.js` | 合计 2/2，fail=0 |
| R4-1 | `tests/integration/download/726-same-path-version-boundary.test.js` | 1/1，fail=0 |
| R4-2 | `tests/unit/waterfall/726-badge-source-split.test.js`；`tests/integration/waterfall/external-links.test.js`；`tests/unit/waterfall/external-links.test.js`；`tests/unit/waterfall/sort-key.test.js` | 合计 9/9，fail=0（sort-key 与 filter 9/9） |
| R4-3 | `src/server/platform/ui-pref-catalog.js` 仅 `WATERFALL_STRICT/BLACKLIST/PREF_KEYS` 三个 `export const`；四常量 12 处命中全在本文件 | PASS |
| N1 | `726-version-in-flight-coexist.test.js`；`728-queue-dedupe.test.js`；`728-content-key-algorithm.test.js` | 合计 5/5，fail=0 |
| N2 | `710-local-complete-skip.test.js`；`735-skip-without-copy.test.js` | 合计 3/3，fail=0 |
| N3 | `736-versioned-current-file.test.js` | 3/3，fail=0 |
| K1 | `728-queue-content-identity.test.js`；`710`；`735` | 合计 5/5，fail=0 |
| K2 | 旧探针 `D:/tmp/b06-fix-k2/probe-duplicate-source.mjs` 红（见 O-1）；同义务由 `726-display-row-single-point.test.js`（4/4）覆盖 | 见 O-1 |
| K3 | `668-display-source-authority.test.js`；`726-display-row-single-point.test.js` | 合计 5/5，fail=0 |
| K4 | `696-own-original-reveal.test.js`；`736-current-version-preview-only.test.js`；`736-deleted-preview-premise.test.js`；`736-versioned-current-file.test.js` | 合计 8/8，fail=0 |
| K5 | `tests/unit/waterfall/state-holder-registry.test.js` | 1/1，fail=0 |
| r8-696 | `$env:B06_PROBE_ROOT=<工作树> node --test D:/tmp/b06-second-r8/duplicate-reveal.mjs` | `ok 1`；`relPath=X/910 X-1.png,present=1,state=downloaded,exists=true,spawn ok` |
| r8-共灭 | `boundaries.mjs` 对当前候选副本注入 throw：`select`→identity 5 红／recovery 1 红／candidate 0 红；`recovery`→recovery 3 红／identity 0 红；`angle`→angle 2 红／navigation 0 红；`navigation`→navigation 1 红／angle 0 红；四组 `RESTORED=true` | PASS |

### R14-4 · I3 消费端反证 · PASS

- 改动面＝26 个 src 文件（22 modified＋4 added JS＋3 migrations；migrations 计入 3）。逐文件直接 importers 与直接测试见扫描结果（`D:/tmp/b06-m1/evidence-r27/i3-scan.cjs`）。
- 对无直接测试的改动文件逐一找到消费者并用例实跑：`library/directory.js`（renamer/scanner → renamer-* 6 件、scanner.test、1030-y-rename-roundtrip）、`download/panel.js`（read-model → 717/718/724/733/739）、`download/version-identity.js`（repository/service → 726/728 全组）、`library/scanner.js`（routes → scanner.test、710-scan、736-*-rescan）、`library/renamer.js`（routes → renamer-*）、`main.js`（组合根 → 684-single-waterfall-assembly）、migrations（db.test、integration DB 建库）。
- 消费者批次：`node --test` 62 件 → `# tests 218 / # pass 218 / # fail 0`（`i3-consumers.tap.txt`）；补跑 `720-file-read-error-retry` 1/1。
- 跨层未改动处：算点（`library/content-key.js` 唯一 md5）、落库（`download/repository.js` 唯一写者）、读面（`waterfall/repository.js` 唯一 `selectCardFile`）均由下条 I4 对账。PASS。

### R14-5 · I4 联动反证 · PASS

- **内容键**：`rg md5 src` 仅 `library/content-key.js:6` 创建哈希；`contentKeyOfBytes/File` 是唯一摘要口；`sameContent/sameVersion` 只在 `version-identity.js`。
- **等键跨站共享**：Q3-2b 绿（`downloadState=downloaded`，`relPath=null`，preview/reveal 指 Y 文件）；`726-cross-site-shared-status`、`726-shared-owned-unowned`、`726-shared-status-deleted-own` 全绿。
- **展示行选择**：服务端 `waterfall/display-source.js:12/18/25/31` 唯一选行；`order.js:25-27` 只装配 `displaySource/displayRowIndex`；前端 `source-display.js:10` 只按下标取行。`726-display-row-single-point` 4/4 绿。
- **下载态**：`library/download-state.js:3 downloadStateOf` 唯一判定；`waterfall/repository.js:111` 是唯一出料点；`download-badge.js` 只读 `card.downloadState`。
- **本地文件定位（预览／定位／重下）**：`waterfall/repository.js:99/132/153` 三处均调同一 `selectCardFile`；`previewFacts`/`revealTarget` 取 `localPath`，`redownload.js:6` 按 `card.relPath` 命中后走同一 `requestCard`。Q3-5 与 696/736 组全绿。
- 未改动路径未出现第二套判定。PASS。

### R14-6 · 模块化四子条逐模块 · **FAIL**

| 子条 | 判定 | 依据 |
|---|---|---|
| 依赖接口不依赖实现 | PASS | 逐文件核 import 面：消费方只 import 模块导出（`createDownloadUnitService`、`createWaterfallRepository`、`createVersions` 等），无 `src/**/internal/**` 深引用，无读写对方内部字段；`download/domain.js` 只经 `waterfallOf().cardsOf` 与 `versions.*` 导出。 |
| 单一职责 | **FAIL** | ① `service.js` 的返回／导出面含两个与该模块问题（请求准入）无关的输出：`createDownloadRunner`（执行器别名）与 `createDownloadService`（旧名别名），移走「请求准入」问题后二者仍存活；② `worker.js` 同时拥有执行器装配与「目标目录占用名」判定，后者属于路径分配问题（详见 F3）；③ `service.js:1` 头部仍写「执行循环」归本文件，与 T11 后的职责不符（O-2）。 |
| 组合优先于继承 | PASS | `rg '\bextends\b' src` 仅 `library/rename-undo.js:6 class UndoFailure extends Error`，该文件不在本批改动集；本批新增文件无 `extends`。 |
| 状态纪律 | PASS | `@state-holder` 4 处（`main.js:52`、`artist-focus.js:4`、`rotation-model.js:15`、`tag-cn.js:8`），与 `export-contract` 快照 `stateHolders` 4 条逐字一致；改动模块均为工厂闭包，无模块级可变状态；`state-holder-registry` 绿。 |
| 单文件 ≤20 KB | PASS | `Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000` 仅 `pinyin-table.json`（266981）与 `tag-cn.json`（388749），均非钩子覆盖扩展名；代码文件 COUNT=0。 |

### R14-7 · 根因归并（固定项）· 分析

**根因：T11 把执行器从 `service.js` 拆到 `worker.js` 时只改了调用点，没有把「旧面、旧规则、旧锚」一起收口。** 一条根因下挂三项 FAIL：

| FAIL | 受影响 seq／文件 | 实测 `文件:行` | 修的是根因还是症状 |
|---|---|---|---|
| F1 loc 旁锚 | 708/709/711/712/713/714/715/720/721/723/725/729/730/731/734/735/737/739/1030/1031/1066/1070 | `rows-b06-all.csv` 22 行；典型 `service.js:191`、`service.js:248`、`runner.js:43`、`runner.js:64` | 症状。历轮只重抄行号；行号是代码位置的第二份表示，代码一动就再次失真。 |
| F2 零读者导出 | 709/723/1031/1066 的 loc 也指向它 | `service.js:15,248,249` | 症状。用别名保住旧名，未回答「谁还需要这个名字」；删除自检：移除两行导出与 `createDownloadWorker` 导入，全仓测试与运行不变（无读者）。 |
| F3 占用名双实现 | 726/565/593/1030 相关路径 | `service.js:104-131`、`worker.js:10-32` | 症状。拆文件时把规则复制过去，而不是把「占用名」抽成单一函数；删除自检：只删 worker 的副本会破坏失败转原件路径，说明副本仍在承载事实。 |

共同点：三项都不是「缺功能」，而是**同一事实的第二份表示未随权威迁移**（行号、旧名、占用名规则）。按最高要求 5，均应回收到唯一表示。

### R14-8 · 禁止补丁套补丁／禁止无主判定 · **FAIL**

- **零调用公开面**：`createDownloadRunner`、`createDownloadService` 全仓（src＋tests＋`D:/tmp/b06-m1/probes`）零读者（§5 原始输出）。前者本批新增，后者是旧名兼容别名；`service.js:15` 的 `createDownloadWorker` 导入只服务该别名。违反最高要求 4；别名本身属兼容层，违反最高要求 3。
- **同一事实两份权威**：目标目录占用名（fs 目录项＋active 任务路径＋library 在册文件，`present!=0`）在 `service.js:104-131` 与 `worker.js:10-32` 各写一遍，均在生产链上（`service.js:206/214`、`worker.js:36-42`→`runner.js:52`）。违反最高要求 5 与 3。
- 不可达分支／为「以后可能」的回退：本批未发现新增（`download() {}` 属已登记 @B06-M2 的接缝，见 O-6）。
- 复述：同一业务规则（版本归属、展示行、下载态、内容键）各只有一处权威，这部分成立；FAIL 集中在上述两项。

## 3 功能完整：36 行逐行证据（R14-1）

判定口径：状态与 `depends` 取自 `artifacts/B06/fill.json` 与 `artifacts/B06/m1/rows-b06-all.csv` 并逐行回读；loc 片段由本席按当前树的实际行回读（[命]＝锚点落在该行义务上，**[旁]**＝锚点不承载该行义务）；ev 命令与原始 TAP 见 `D:/tmp/b06-m1/evidence-r27/rowtest-*.tap.txt`，计数由 `node D:/tmp/b06-m1/evidence-r27/row-summary.cjs` 汇总。表中「旁锚 n」表示该行至少有一个 loc 旁锚，按最高要求 1 判 FAIL；ev 全绿只证明用例通过，不能替代 loc 可回读。

| seq | 状态／依赖 | loc 片段（[命]/[旁]） | ev 实跑 | 判定 |
|---|---|---|---|---|
| 708 | 待依赖 @B06-M2 | [命]`admission.js:19` if (input.explicitClick !== true) return { created: false, r<br>**[旁]**`service.js:191` });<br>[命]`routes.js:10` const result = await service.requestCard(body ?? {}); | 2 件/5 测/5 过/0 败 | FAIL（旁锚 1） |
| 709 | 已实现 | [命]`admission.js:19` if (input.explicitClick !== true) return { created: false, r<br>**[旁]**`service.js:248` export const createDownloadRunner = createDownloadWorker; | 1 件/1 测/1 过/0 败 | FAIL（旁锚 1，零读者） |
| 710 | 已实现 | [命]`service.js:87` candidates.push(file.rel_path);<br>[命]`admission.js:41` if (localComplete) return { created: false, reason: 'local_c | 2 件/6 测/6 过/0 败 | PASS |
| 711 | 已实现 | **[旁]**`service.js:191` });<br>**[旁]**`repository.js:71` ensurePath(id, relPath, now) { | 1 件/1 测/1 过/0 败 | FAIL（旁锚 2，零命） |
| 712 | 已实现 | **[旁]**`service.js:241` abortForArtist(artistId) {<br>[命]`routes.js:10` const result = await service.requestCard(body ?? {}); | 2 件/2 测/2 过/0 败 | FAIL（旁锚 1） |
| 713 | 已实现 | [命]`runner.js:22` while (active < concurrency) {<br>**[旁]**`service.js:136` function targetPathFor(unit) { | 1 件/1 测/1 过/0 败 | FAIL（旁锚 1） |
| 714 | 已实现 | **[旁]**`runner.js:43` }<br>[命]`repository.js:105` recordFailure(id, now) { | 1 件/1 测/1 过/0 败 | FAIL（旁锚 1） |
| 715 | 已实现 | **[旁]**`runner.js:64` return {<br>[命]`repository.js:160` resumeUnfinished(now, runEpoch) { | 1 件/1 测/1 过/0 败 | FAIL（旁锚 1） |
| 716 | 已实现 | [命]`writer.js:17` export function writeOriginal({ root, relPath, bytes }) {<br>[命]`admission.js:22` return { created: false, reason: 'format_conversion_not_allo | 2 件/3 测/3 过/0 败 | PASS |
| 717 | 待依赖 @B06-M2 | [命]`panel.js:20` const running = tasks.filter((task) => isActiveStatus(task.s<br>[命]`panel.js:29` return { expandable: true, running, history, badge };<br>[命]`read-model.js:5` export function createDownloadReadModel({ repo, runEpoch }) | 1 件/1 测/1 过/0 败 | PASS |
| 718 | 待依赖 @B06-M2 | [命]`panel.js:21` const history = tasks<br>[命]`repository.js:168` listHistory() { | 1 件/1 测/1 过/0 败 | PASS |
| 719 | 已实现 | [命]`removal.js:20` if (download) cleanups.push((artistId) => download.abortForA<br>[命]`repository.js:157` artistId, | 3 件/4 测/4 过/0 败 | PASS |
| 720 | 已实现 | [命]`size-admission.js:32` export async function assertOriginalAdmission(bytes, expecte<br>**[旁]**`service.js:136` function targetPathFor(unit) {<br>**[旁]**`runner.js:43` } | 1 件/3 测/3 过/0 败 | FAIL（旁锚 2） |
| 721 | 已实现 | [命]`service.js:87` candidates.push(file.rel_path);<br>**[旁]**`repository.js:82` findActive(unit) {<br>[命]`scanner.js:54` repo.upsertFile({<br>[命]`repository.js:105` listAllFiles() { | 4 件/9 测/9 过/0 败 | FAIL（旁锚 1） |
| 722 | 已实现 | [命]`service.js:87` candidates.push(file.rel_path);<br>[命]`admission.js:41` if (localComplete) return { created: false, reason: 'local_c | 1 件/2 测/2 过/0 败 | PASS |
| 723 | 已实现 | [命]`repository.js:82` findActive(unit) {<br>**[旁]**`service.js:248` export const createDownloadRunner = createDownloadWorker; | 2 件/3 测/3 过/0 败 | FAIL（旁锚 1，零读者） |
| 724 | 待依赖 @B06-M2 | [命]`panel.js:29` return { expandable: true, running, history, badge };<br>[命]`read-model.js:5` export function createDownloadReadModel({ repo, runEpoch }) <br>[命]`routes.js:17` path: '/api/download/panel', | 1 件/1 测/1 过/0 败 | PASS |
| 725 | 已实现 | **[旁]**`runner.js:43` }<br>[命]`routes.js:10` const result = await service.requestCard(body ?? {}); | 1 件/1 测/1 过/0 败 | FAIL（旁锚 1） |
| 726 | 已实现 | [命]`service.js:136` function targetPathFor(unit) {<br>[命]`writer.js:17` export function writeOriginal({ root, relPath, bytes }) {<br>[命]`repository.js:70` upsertFile({ artistId, relPath, present = 1, owned = 0, cont<br>[命]`scanner.js:54` repo.upsertFile({<br>[命]`025_version_attribution.sql:3` ALTER TABLE download_task ADD COLUMN version_id INTEGER; | 8 件/16 测/16 过/0 败 | PASS（前段共享／后段分别管理另见 Q3-2） |
| 727 | 已实现 | [命]`routes.js:10` const result = await service.requestCard(body ?? {});<br>[命]`repository.js:111` downloadState: downloadStateOf(statusFile), | 1 件/1 测/1 过/0 败 | PASS |
| 728 | 已实现 | [命]`repository.js:82` findActive(unit) {<br>[命]`025_version_attribution.sql:3` ALTER TABLE download_task ADD COLUMN version_id INTEGER;<br>[命]`023_download_task_content_key.sql:2` ALTER TABLE download_task ADD COLUMN content_key TEXT; | 3 件/5 测/5 过/0 败 | PASS（队列回执另见 Q3-3） |
| 729 | 已实现 | [命]`repository.js:160` resumeUnfinished(now, runEpoch) {<br>**[旁]**`runner.js:64` return { | 1 件/1 测/1 过/0 败 | FAIL（旁锚 1） |
| 730 | 已实现 | [命]`writer.js:17` export function writeOriginal({ root, relPath, bytes }) {<br>**[旁]**`repository.js:71` ensurePath(id, relPath, now) { | 1 件/1 测/1 过/0 败 | FAIL（旁锚 1） |
| 731 | 已实现 | [命]`repository.js:112` retry(id, now) {<br>**[旁]**`runner.js:43` } | 1 件/1 测/1 过/0 败 | FAIL（旁锚 1） |
| 732 | 待依赖 @B06-M2 | [命]`routes.js:10` const result = await service.requestCard(body ?? {});<br>[命]`service.js:226` async function requestCard(card) { | 1 件/1 测/1 过/0 败 | PASS |
| 733 | 待依赖 @B06-M2 | [命]`panel.js:21` const history = tasks<br>[命]`panel.js:29` return { expandable: true, running, history, badge };<br>[命]`repository.js:168` listHistory() {<br>[命]`read-model.js:5` export function createDownloadReadModel({ repo, runEpoch }) | 1 件/1 测/1 过/0 败 | PASS |
| 734 | 已实现 | **[旁]**`repository.js:71` ensurePath(id, relPath, now) {<br>[命]`runner.js:22` while (active < concurrency) {<br>**[旁]**`runner.js:43` } | 1 件/2 测/2 过/0 败 | FAIL（旁锚 2） |
| 735 | 已实现 | [命]`service.js:87` candidates.push(file.rel_path);<br>**[旁]**`service.js:136` function targetPathFor(unit) {<br>[命]`admission.js:41` if (localComplete) return { created: false, reason: 'local_c<br>[命]`scanner.js:54` repo.upsertFile({ | 3 件/8 测/8 过/0 败 | FAIL（旁锚 1） |
| 736 | 已实现 | [命]`repository.js:111` downloadState: downloadStateOf(statusFile),<br>[命]`repository.js:123` function previewFacts(workId, pageKey = null) {<br>[命]`repository.js:145` function revealTarget(workId, pageKey = null) {<br>[命]`naming.js:93` export function parseImageName(fileName) { | 11 件/21 测/21 过/0 败 | PASS（三读面字节另见 Q3-5） |
| 737 | 已实现 | [命]`routes.js:10` const result = await service.requestCard(body ?? {});<br>**[旁]**`runner.js:64` return {<br>**[旁]**`runner.js:43` }<br>[命]`admission.js:41` if (localComplete) return { created: false, reason: 'local_c | 1 件/1 测/1 过/0 败 | FAIL（旁锚 2） |
| 738 | 待依赖 @B06-M2 | [命]`presence.js:22` for (const f of repo.listAllFiles()) {<br>[命]`routes.js:67` const target = repo.listAllFiles().find((f) => f.rel_path ==<br>[命]`redownload.js:4` export function createRedownload({ cardsOf, requestCard }) {<br>[命]`repository.js:111` downloadState: downloadStateOf(statusFile), | 5 件/15 测/15 过/0 败 | PASS |
| 739 | 待依赖 @B06-M2 | **[旁]**`repository.js:160` resumeUnfinished(now, runEpoch) {<br>[命]`panel.js:21` const history = tasks<br>[命]`read-model.js:5` export function createDownloadReadModel({ repo, runEpoch }) | 1 件/1 测/1 过/0 败 | FAIL（旁锚 1） |
| 1030 | 已实现 | [命]`naming.js:15` export function downloadFileName({ source, sourcePid, pageIn<br>[命]`naming.js:21` const YANDERE_PREFIX = /^yande\.re (\d+)(?: (.*))?\.([A-Za-z<br>[命]`naming.js:93` export function parseImageName(fileName) {<br>[命]`naming.js:149` let n = 1;<br>**[旁]**`service.js:191` });<br>[命]`card-resolver.js:63` const original = { | 5 件/16 测/16 过/0 败 | FAIL（旁锚 1） |
| 1031 | 已实现 | **[旁]**`runner.js:43` }<br>[命]`repository.js:112` retry(id, now) {<br>**[旁]**`service.js:136` function targetPathFor(unit) {<br>**[旁]**`service.js:248` export const createDownloadRunner = createDownloadWorker; | 1 件/1 测/1 过/0 败 | FAIL（旁锚 3，含零读者） |
| 1066 | 已实现 | [命]`source-selection.js:35` export function selectDownloadVersion({ candidates = [], url<br>[命]`source-selection.js:59` lossy: true,<br>**[旁]**`service.js:248` export const createDownloadRunner = createDownloadWorker;<br>**[旁]**`service.js:136` function targetPathFor(unit) {<br>[命]`transfer.js:9` export function createHttpTransfer({<br>[命]`writer.js:17` export function writeOriginal({ root, relPath, bytes }) {<br>[命]`size-admission.js:32` export async function assertOriginalAdmission(bytes, expecte<br>[命]`026_download_task_expected_size.sql:3` ALTER TABLE download_task ADD COLUMN expected_width INTEGER;<br>[命]`repository.js:112` retry(id, now) { | 7 件/19 测/19 过/0 败 | FAIL（旁锚 2，含零读者） |
| 1070 | 已实现 | [命]`repository.js:160` resumeUnfinished(now, runEpoch) {<br>**[旁]**`runner.js:64` return {<br>[命]`routes.js:10` const result = await service.requestCard(body ?? {}); | 1 件/1 测/1 过/0 败 | FAIL（旁锚 1） |

汇总：`ROWS=36`。8 行 `待依赖`（708/717/718/724/732/733/738/739）均填 `@B06-M2`，依赖点可在当前树核到服务端面板读模型已存在、前端接线未落（`src/web/**` 无下载面板；`WaterfallPage.vue:362 download() {}`）。36 行 ev 共 81 件用例、158 个测试断言，`fail=0`；旁锚 22 行、29 处。按 R14-1「状态、depends、证据命令三者自洽」，ev 自洽但 loc 不自洽，故该条 FAIL。

## 4 loc 旁锚明细（F1 原始取证）

- **判什么**：每行的 `loc` 必须回读到该行义务的实现；旁锚（指向关闭括号、无关函数、零读者别名）不算可运行证据的位置。
- **反例怎么造**：以 `artifacts/B06/fill.json` 与 `rows-b06-all.csv` 的 36 行 loc 为输入，逐锚点回读当前树的目标行，并对照该行 ev 用例实际断言的模块／函数。
- **什么算红**：任一锚点回读不到该行义务即可判定 FAIL；711 两锚全旁是加重的零命中例。
- **探针与命令**：`node D:/tmp/b06-m1/evidence-r27/loc-table.cjs`（生成 `loc-table.md`）；`rg -n "service\.js:191|service\.js:248|runner\.js:43|runner\.js:64|repository\.js:71" artifacts/B06/m1/rows-b06-all.csv artifacts/B06/fill.json`；`rg -n "createDownloadRunner|createDownloadService" src tests D:/tmp/b06-m1/probes`。

```
SIDE_ANCHOR_ROWS=22  SIDE_ANCHORS=29
708(1) 709(1) 711(2) 712(1) 713(1) 714(1) 715(1) 720(2)
721(1) 723(1) 725(1) 729(1) 730(1) 731(1) 734(2) 735(1)
737(2) 739(1) 1030(1) 1031(3) 1066(2) 1070(1)
```

典型旁锚逐字回读：

```
src/server/download/service.js:191  });                       <- 708/711/1030，闭合括号
src/server/download/repository.js:71 ensurePath(id, relPath, now) {  <- 711/730/734，写回路径，不是 page_index 落库
src/server/download/runner.js:43    }                          <- 714/720/725/731/734/737/1031，闭合括号
src/server/download/runner.js:64    return {                    <- 715/729/737/1031/1070，返回对象起始行
src/server/download/service.js:248  export const createDownloadRunner = createDownloadWorker;  <- 709/723/1031/1066，零读者别名
```

711 的反证最直接：`page_index` 在 `repository.js:36/42`、`service.js:155/170` 落库；而 loc 指向 `service.js:191`（`});`）与 `repository.js:71`（`ensurePath`），两者移走都不影响「每页独立下载单位／page_index 随任务落库」。施工申报 `report-b06-m1-fix-t11.md:67` 写 `LOC_BAD=0`，与上述 29 处实测不符。判：FAIL。

## 5 零读者公开面（F2 原始取证）

- **判什么**：生产模块不得保留零调用／零读者的公开导出，兼容别名不能作为旧名的第二表示。
- **反例怎么造**：从 `service.js:248-249` 抽出两个导出名，在 `src/**`、`tests/**`、临时探针目录逐字扫描其引用；再从 `service.js` 的 import 面核该导入是否只服务别名。
- **什么算红**：导出名只出现在自身声明行，或虽被 import 但仅用于别名赋值，即判 FAIL。
- **探针与命令**：`node D:/tmp/b06-m1/evidence-r27/export-readers.cjs`；`rg -n "createDownloadRunner|createDownloadService" src tests D:/tmp/b06-m1/probes`。

```
$ node D:/tmp/b06-m1/evidence-r27/export-readers.cjs
src/server/download/service.js ZERO_READERS=createDownloadRunner,createDownloadService

$ rg -n "createDownloadRunner|createDownloadService" src tests D:/tmp/b06-m1/probes
src\server\download\service.js:248:export const createDownloadRunner = createDownloadWorker;
src\server\download\service.js:249:export const createDownloadService = createDownloadUnitService;
```

`service.js:15 import { createDownloadWorker } from './worker.js';` 在文件中只被 `service.js:248` 的别名赋值使用；生产装配走 `domain.js` 的 `createDownloadUnitService`，两个导出均无调用方。前者由本批拆执行器时新增，后者为旧名兼容别名。判：FAIL。

## 6 占用名双实现（F3 原始取证）

- **判什么**：「目标目录里哪些文件名已被占用」是同一业务事实，只能有一个权威实现；两处实现即使在调用链上位置不同，也算重复表示。
- **反例怎么造**：回读 `service.js` 的准入路径与 `worker.js` 的执行路径，逐项比对两者读取的数据源与判定条件，再沿调用方查两者是否都在生产链上。
- **什么算红**：两个函数各自读取 `repo.listTasks()`、`libraryRepo.listAllFiles()`、磁盘目录项，并用 `withFreeName` 得出占用名；只要两者都在生产调用链上即判 FAIL。
- **探针与命令**：`Get-Content src/server/download/service.js`（范围 104—131、206/214）；`Get-Content src/server/download/worker.js`（范围 10—32、36—42）；`Get-Content src/server/download/runner.js`（范围 52）。

```
src/server/download/service.js:104-131  targetPathForUnit(unit)
  fs.readdirSync(path.join(rootOf(), folder), { withFileTypes: true })
  repo.listTasks()        -> isActiveStatus(task.status) -> taken.add(...)
  libraryRepo.listAllFiles() -> folder 相同且 present !== 0 -> taken.add(...)
  return withFreeName(posix, taken)
  生产调用：service.js:206 targetRelPath: targetPathFor(decision.unit)
            service.js:214 originalRelPath: targetPathFor(unit)

src/server/download/worker.js:10-32  takenNamesOf(root, repo, libraryRepo, folder, exceptTaskId = null)
  fs.readdirSync(path.join(root.path, folder), { withFileTypes: true })
  repo.listTasks()        -> isActiveStatus(task.status) && task.id !== exceptTaskId -> taken.add(...)
  libraryRepo.listAllFiles() -> folder 相同且 present !== 0 -> taken.add(...)
  return taken  -> worker.js targetPathFor -> withFreeName(requested, takenNamesOf(...))
  生产调用：worker.js:43 createRunner({ targetPathFor, ... }) -> runner.js:52
            repo.ensurePath(retrying.id, targetPathFor({ ...retrying, target_rel_path: originalPath }), clock())
```

两者数据源、文件夹判定、`withFreeName` 出口一致，唯一差异是 `worker.js` 有 `exceptTaskId`。该差异是「重试时排除自身任务」的调用参数，不是两套独立事实；把它们拆成两份实现后，规则改动必须同时改两处，违反最高要求 5。判：FAIL。

## 7 观察项（非阻断）

- O-1：I2 的 K2 旧探针 `D:/tmp/b06-fix-k2/probe-duplicate-source.mjs` 实测红，`frontLabel:null`；其调用的旧 API 已变，同义务由 `tests/unit/waterfall/726-display-row-single-point.test.js` 4/4 绿覆盖，不计 FAIL。
- O-2：`src/server/download/service.js:1` 头注释仍写「执行循环」，但 T11 后执行器已迁到 `worker.js`；与 §R14-6 单一职责表同向，属 F2/F3 同一根因的外观。
- O-3：`src/server/download/domain.js:59` 向 `createDownloadUnitService` 传入 `schedule`，但该工厂签名不接收 `schedule`；属 T11 拆分残留死依赖，未改变行为，不计 FAIL。
- O-4：`src/web/views/WaterfallPage.vue:362 download() {}` 是已登记 `@B06-M2` 接缝，8 行 `待依赖` 未交付段归 M2；不计入本批 FAIL。

## 8 审核范围与免验声明

- 本席未读取先前审核结论；Q3 六条红／绿探针、36 行 ev、I1 字节差异、I2 回归项、I3 消费端、I4 联动反证、四子条、四校验器均由本席在当前树实跑或逐行回读，不以施工报告自述代替取证。
- 四校验器本轮输出：`verify-batch-plan` 末行 `PASS V1–V7`；`verify-schedule` 末行 `PASS SCHEDULE`；`verify-batch-table B06` 末行 `PASS BATCH-TABLE B06`；`verify-readers` 末行 `PASS ZERO-READER keys=1367`。这四项只证明账目／结构校验通过，不覆盖 §F1—F3。
- 未跑构建、全量产品测试、e2e／Playwright、git 写操作；仅写本席报告与 `D:/tmp/b06-m1/**` 临时探针输出。复核 `rg -n "^\s*(export )?(async )?function (targetPathForUnit|takenNamesOf)|createRunner\(\{|ensurePath\(retrying" src/server/download/service.js src/server/download/worker.js src/server/download/runner.js` 输出：`service.js:104 function targetPathForUnit`、`worker.js:10 function takenNamesOf`、`worker.js:43 return createRunner(`、`runner.js:52 repo.ensurePath(retrying.id, targetPathFor(...))`，与 §6 行号一致。

B06_M1_BUILD_REVIEW_FIRST_R27: PASS 11 / FAIL 3
