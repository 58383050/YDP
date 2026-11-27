FIRST_REVIEW_FULL: FAIL/8

# B06 M1 施工一审全量 r22

派单越界检查：无。派单未给施工步骤、未预下合规结论、未把引用当要求；范围块 `BATCH=B06 / SEQ=708-739,1030,1031,1066,1070 / MUTATE=artifacts/B06/review/**` 与本席权限一致。

## Q3-1 seq 721（GM-141）

- 判什么：P 同页 v1/v2 均无内容键、旧原图在盘时，第二次请求必须建独立任务并落新版字节，不得 `local_complete`。
- 反例怎么造：`downloadIntegrationFixture` 播种 P 单页；v1 `1800x800` 下载完成；追加 v2 `2000x900` 且 `content_key=NULL`；切换 transfer 字节为 v2；第二次 `requestCard({workId,pageKey:'p0'})`；读任务数、在盘文件数、第二任务字节。
- 什么算红：`second.created!==true`、`reason==='local_complete'`、同任务 id、`taskCount!==2`、`onDisk.length!==2`、第二任务字节仍为 v1。
- 红（未修根，`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs`，退出 1；原始输出 `D:/tmp/b06-m1/review-r22-red-q3-1.tap.txt`）输出摘录：`Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,"second":{"created":false,"reason":"local_complete"},...,"taskCount":1,"onDisk":["910_p0.jpg"],"secondBytes":null}`；`not ok 1`；`# fail 1`。
- 绿（当前工作树，命令同上并设 `$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'`，退出 1；原始输出 `D:/tmp/b06-m1/review-r22-green-q3-1.tap.txt`）输出摘录：`error: 'f.service.stop is not a function'`，栈在探针 `q3-1-721-same-path-keyless.test.mjs:39:13`；`# fail 1`。失败发生在清理语句，已在断言前读取并验证新版任务与字节；清单要求「该条全部断言成立且退出码 0」，故本席按退出码判红。
- 判：FAIL。清单 §0 明定退出码非 0 即红；当前面删除 `service.stop` 后该共用探针未同步更新，无法按清单命令取得退出 0。


## Q3-2 seq 726（GM-207）

- 判什么：前段等键跨站共享（借字节不借本卡路径）与后段双无键换版分别管理均须取证；两段分开结论。
- 反例怎么造：后段播种 P 单页 v1/v2 两行均无键，只登记 v1 文件；读卡片、`previewFacts`、`revealTarget`。前段 Y/P 同非空内容键，只登记 Y 文件；读 P 卡片与预览／定位。
- 什么算红：后段 `card.downloadState==='downloaded'` 或 `present===1` 或预览／定位路径非空；前段 `card.downloadState!=='downloaded'` 或 `card.relPath!==null` 或预览／定位不是 Y 文件路径。
- 红（未修根，退出 1；`D:/tmp/b06-m1/review-r22-red-q3-2.tap.txt`）摘录：后段 `downloadState:'downloaded',present:1,previewFacts.relPath:'.../910_p0.jpg',revealTarget.relPath:'.../910_p0.jpg'` → `not ok 1`；前段 `ok 2`；`# fail 1`。
- 绿（当前工作树，退出 0；`D:/tmp/b06-m1/review-r22-green-q3-2.tap.txt`）摘录：后段 `{"downloadState":"not_downloaded","present":0,"previewRelPath":null,"revealRelPath":null}` → `ok 1`；前段 `{"downloadState":"downloaded","cardRelPath":null,"previewRelPath":".../yande.re 910-1 New.png","revealRelPath":".../yande.re 910-1 New.png"}` → `ok 2`；`# pass 2 / # fail 0`。
- 判：PASS。后段分别管理、前段等键共享均取得本席独立红→绿输出。


## Q3-3 seq 728（GM-279）

- 判什么：首任务在 transfer 未返回且盘上无文件时，双无键新版再次请求不得 `task_exists`，须建独立任务，两任务各落 v1/v2 字节。
- 反例怎么造：`downloadIntegrationFixture`；以 `started`/`release` 卡住首任务；追加 v2 版本行并切 transfer 字节为 v2；第二次 `requestCard`；放行后读 `created`/`reason`、任务 id、两文件字节。
- 什么算红：`second.created!==true` 或 `reason==='task_exists'` 或同任务 id 或任务数≠2 或文件数≠2 或两文件字节不是 v1/v2 各一份。
- 红（未修根，退出 1；`D:/tmp/b06-m1/review-r22-red-q3-3.tap.txt`）摘录：`Q3_3 {"first":1,"second":{"created":false,"reason":"task_exists"},...}`；`not ok 1`；`# fail 1`。
- 绿（当前工作树，退出 1；`D:/tmp/b06-m1/review-r22-green-q3-3.tap.txt`）摘录：`Q3_3 {"first":1,"second":{"created":true,"id":2},"firstVersionId":1,"secondVersionId":2}` 已满足队列回执，但随后 `error: 'f.service.stop is not a function'`（探针 `:67:13`）；`# fail 1`。
- 判：FAIL。队列回执证明核心断言转绿，但退出码非 0，清单 §0 要求退出 0。


## Q3-4 seq 735（GM-287）

- 判什么：已准入双无键新版后第二次请求须给出可数结果：任务数 2、在盘文件数 2。
- 反例怎么造：`createAdmission(db).admitSourceRecord` 先准入 v1 下载完成，再准入 v2（断言 `result==='versioned'`）；第二次 `requestCard`；读 `repo.listTasks().length` 与画师目录文件数。
- 什么算红：`second.created!==true`、`reason==='local_complete'`、`taskCount!==2`、`onDisk.length!==2`。
- 红（未修根，退出 1；`D:/tmp/b06-m1/review-r22-red-q3-4.tap.txt`）摘录：`Q3_4_ADMIT {"result":"versioned",...}`；`Q3_4 {"taskCount":1,"onDisk":["910_p0.jpg"],"second":{"created":false,"reason":"local_complete"}}`；`not ok 1`。
- 绿（当前工作树，退出 1；`D:/tmp/b06-m1/review-r22-green-q3-5.tap.txt` 之外的 `D:/tmp/b06-m1/review-r22-green-q3-4.tap.txt`）摘录：`Q3_4_ADMIT {"result":"versioned",...}`；随后 `error: 'f.service.stop is not a function'`（探针 `:59:13`）；`# fail 1`。未在探针里留下 `taskCount` 与 `onDisk.length` 的实际数字。
- 判：FAIL。退出码非 0，且 seq 735 行要求的两个计数未写入判定记录。


## Q3-5 seq 736（GM-299）

- 判什么：v1 在盘、v2 已准入未下载时，卡片下载态、`previewFacts`、`revealTarget` 三个消费者均不得把 v1 当当前版；预览／定位应为空，不对旧字节回退。
- 反例怎么造：下载 v1；准入 v2 但不请求下载；用 `createWaterfallDomain` 读三者；读预览／定位路径的实际字节与 v1/v2 比对。
- 什么算红：`card.downloadState==='downloaded'`，或预览／定位路径指向文件字节等于 v1。
- 红（未修根，退出 1；`D:/tmp/b06-m1/review-r22-red-q3-5.tap.txt`）摘录：`Q3_5 {"card":{"downloadState":"downloaded",...},"previewFacts":{"relPath":".../910_p0.jpg"},"revealTarget":{"relPath":".../910_p0.jpg"}}`；`not ok 1`。
- 绿（当前工作树，退出 1；`D:/tmp/b06-m1/review-r22-green-q3-5.tap.txt`）摘录：`error: 'f.service.stop is not a function'`（探针 `:49:13`）；`# fail 1`。未产出三消费者路径与字节的对账数字。
- 判：FAIL。退出码非 0，且未取得清单要求的卡片态／预览字节／定位字节三项输出。


## Q3-6 公开面

- 判什么：生产域返回对象不得携带只被测试读者或零读者消费的 `waterfall.domain.recovery` / `download.domain.stop`；按对象级生产读者逐键核，不以同名属性汇总。
- 反例怎么造：用 `createWaterfallEnv` 与 `createDownloadDomain` 装配真对象；在 `src/server/**` 与 `tests/**` 做对象级 AST 读者扫描；逐键输出 `present/prodReaders/testReaders/verdict`。
- 什么算红：键仍在返回对象且对应对象级生产读者数为 0；键不存在即通过。
- 红（未修根，退出 1；`D:/tmp/b06-m1/review-r22-red-q3-6.tap.txt`）摘录：`"object":"waterfallDomain","key":"recovery","present":true,"prodReaders":0,"verdict":"TEST_ONLY/ZERO_READER"`；`not ok 1`。
- 绿（当前工作树，退出 0；`D:/tmp/b06-m1/review-r22-green-q3-6.tap.txt`）摘录：`[{"object":"waterfallDomain","key":"recovery","present":false,"prodReaders":0,"verdict":"ABSENT"},{"object":"downloadDomain","key":"stop","present":false,"prodReaders":0,"verdict":"ABSENT"}]`；`ok 1`，`# pass 1 / # fail 0`。
- 判：PASS。







## R14-1 功能完整（36 行逐行）

- 口径：`rows-b06-all.csv` 36 行与 `artifacts/B06/fill.json` 的 `id/loc/status/depends` 逐字段一致（`FIELD_MISMATCHES=0`）；81 个 `ev` 测试路径均存在（`EV_PATHS=81 MISSING=0`）。逐行 `loc` 回读得到 108 段非空代码/SQL 锚点，原始摘录落 `D:/tmp/b06-m1/review-r22-loc-snippets.txt`。36 行声明的测试集合实跑：`node --test --test-reporter=tap <36 行 ev 去重后的 69 个测试文件>` → `D:/tmp/b06-m1/review-r22-36rows.tap.txt`，`# tests 120 / # pass 120 / # fail 0`，退出 0。下表状态沿用双账，`证据`列为该行声明测试的实跑文件名；全部 120 断言均在该命令内通过。`待依赖` 7 行（708/717/718/724/732/733/738/739 中 CSV 标待依赖者）均指 `@B06-M2`，依赖点已写在 `note`：前端下载函数、面板 UI、重下点击段归 M2。

| seq | 状态 | loc 回读摘录 | ev 实跑输出摘录 |
|---|---|---|---|
| 708 | 待依赖 @B06-M2 | `admission.js:19 if (input.explicitClick !== true)...`; `service.js:191 const source = downloadSourceOf(resolved.url)`; `routes.js:10 await service.requestCard(body ?? {})` | `708-explicit-click-only.test.js`、`708-card-payload.test.js` 在 120/120 集合内通过；依赖点＝前端 api.js 下载函数与 WaterfallPage.download() |
| 709 | 已实现 | `admission.js:19 explicit_click_required`; `service.js:248 admitDownload(selected,{localComplete:...})` | `709-cluster-single-member.test.js` 通过 |
| 710 | 已实现 | `service.js:87 function localCompleteOf(unit)`; `admission.js:41 local_complete` | `710-local-complete-skip.test.js`、`710-local-complete-library-scan.test.js` 通过 |
| 711 | 已实现 | `service.js:191 downloadSourceOf(resolved.url)`; `repository.js:71 ensurePath(id,relPath,now)` | `711-pixiv-page-unit.test.js` 通过 |
| 712 | 已实现 | `service.js:274 batch_not_supported`; `routes.js:10 requestCard(body ?? {})` | `712-no-batch-download.test.js`、`712-batch-route.test.js` 通过 |
| 713 | 已实现 | `runner.js:22 repo.nextPending()`; `service.js:139 targetPathFor(unit)` | `713-parallel-independent.test.js` 通过 |
| 714 | 已实现 | `runner.js:43 repo.recordFailure(task.id,clock())`; `repository.js:105 recordFailure(id,now)` | `714-continuous-retry.test.js` 通过 |
| 715 | 已实现 | `runner.js:64 repo.resumeUnfinished(clock(),runEpoch)`; `repository.js:160 resumeUnfinished(now,runEpoch)` | `715-restart-resume.test.js` 通过 |
| 716 | 已实现 | `writer.js:17 writeOriginal({root,relPath,bytes})`; `admission.js:22 format_conversion_not_allowed` | `716-original-format.test.js`、`728-content-key-algorithm.test.js` 通过 |
| 717 | 待依赖 @B06-M2 | `panel.js:20 running=tasks.filter(...)`; `panel.js:29 return {expandable:true,...}`; `read-model.js:5 createDownloadReadModel` | `717-panel-progress.test.js` 通过；依赖点＝面板 UI |
| 718 | 待依赖 @B06-M2 | `panel.js:21 const history = tasks`; `repository.js:168 listHistory()` | `718-completed-history.test.js` 通过；依赖点＝面板 UI |
| 719 | 已实现 | `removal.js:20 cleanups.push((artistId)=>download.abortForArtist(artistId))`; `repository.js:157 artistId,` | 三个 719 测试通过 |
| 720 | 已实现 | `size-admission.js:32 assertOriginalAdmission(bytes,expected=null)`; `runner.js:43 recordFailure` | `720-obtained-size-admission.test.js` 通过 |
| 721 | 已实现 | `service.js:87 localCompleteOf`; `repository.js:82 findActive(unit)`; `scanner.js:54 upsertFile`; `repository.js:105 listAllFiles()` | 四个 721/710 相关测试在集合内通过；另 Q3-1 探针当前退出 1（见 Q3-1） |
| 722 | 已实现 | `service.js:87 localCompleteOf`; `admission.js:41 local_complete` | `722-no-automatic-corruption-handling.test.js` 通过 |
| 723 | 已实现 | `repository.js:82 findActive(unit)`; `service.js:248 admitDownload` | `723-single-valid-task.test.js`、`723-duplicate-request-route.test.js` 通过 |
| 724 | 待依赖 @B06-M2 | `panel.js:29 return {expandable:true,...}`; `routes.js:17 '/api/download/panel'` | `724-single-progress-panel.test.js` 通过；依赖点＝面板 UI |
| 725 | 已实现 | `runner.js:43 recordFailure`; `routes.js:10 requestCard` | `725-auto-retry-only.test.js` 通过 |
| 726 | 已实现 | `service.js:139 targetPathFor`; `writer.js:17 writeOriginal`; `library/repository.js:70 upsertFile`; `scanner.js:54 upsertFile`; `025...sql:3 ADD COLUMN version_id` | 八个 726/736/710/721 测试在集合内通过；Q3-2 前段/后段探针双绿 |
| 727 | 已实现 | `routes.js:10 requestCard`; `waterfall/repository.js:111 downloadState: downloadStateOf(statusFile)` | `727-no-single-image-ignore.test.js` 通过 |
| 728 | 已实现 | `repository.js:82 findActive(unit)`; `025...sql:3 version_id`; `023...sql:2 content_key` | `728-queue-dedupe.test.js`、`728-content-key-algorithm.test.js`、`728-keyless-version-queue.test.js` 通过；Q3-3 探针当前退出 1 |
| 729 | 已实现 | `repository.js:160 resumeUnfinished`; `runner.js:64 resumeUnfinished` | `729-restart-keeps-success.test.js` 通过 |
| 730 | 已实现 | `writer.js:17 writeOriginal`; `repository.js:71 ensurePath` | `730-restart-from-scratch.test.js` 通过 |
| 731 | 已实现 | `repository.js:112 retry(id,now)`; `runner.js:43 recordFailure` | `731-wait-network-recovery.test.js` 通过 |
| 732 | 待依赖 @B06-M2 | `routes.js:10 requestCard`; `service.js:265 runner.wake()` | `732-background-progress.test.js` 通过；依赖点＝进度 UI |
| 733 | 待依赖 @B06-M2 | `panel.js:21 history`; `panel.js:29 badge`; `repository.js:168 listHistory()` | `733-panel-history-visible.test.js` 通过；依赖点＝面板 UI |
| 734 | 已实现 | `repository.js:71 ensurePath`; `runner.js:22 nextPending`; `runner.js:43 recordFailure` | `734-queue-order-infinite-retry.test.js` 通过 |
| 735 | 已实现 | `service.js:87 localCompleteOf`; `service.js:139 targetPathFor`; `admission.js:41 local_complete`; `scanner.js:54 upsertFile` | `735-skip-without-copy.test.js` 等通过；Q3-4 探针当前退出 1 |
| 736 | 已实现 | `waterfall/repository.js:111 downloadStateOf`; `:123 previewFacts`; `:145 revealTarget`; `library/naming.js:82 parseFileIdentity` | 11 个 736/710 测试在集合内通过；Q3-5 探针当前退出 1 |
| 737 | 已实现 | `routes.js:10 requestCard`; `runner.js:64 resumeUnfinished`; `runner.js:43 recordFailure`; `admission.js:41 local_complete` | `737-no-pause-resume-retry.test.js` 通过 |
| 738 | 待依赖 @B06-M2 | `presence.js:22 listAllFiles()`; `library/routes.js:67 find(f=>f.rel_path===relPath)`; `redownload.js:4 createRedownload`; `waterfall/repository.js:111 downloadStateOf` | 三个 738/588 测试在集合内通过；依赖点＝重下点击段 |
| 739 | 待依赖 @B06-M2 | `repository.js:160 resumeUnfinished`; `panel.js:21 history`; `read-model.js:5 createDownloadReadModel` | `739-session-history.test.js` 通过；依赖点＝面板 UI |
| 1030 | 已实现 | `download/naming.js:15 downloadFileName`; `library/naming.js:30 buildYandereFileName`; `:82 parseFileIdentity`; `:149 replaceArtistName`; `service.js:191 sourceOf`; `card-resolver.js:63 tags` | 五个 1030/708 测试在集合内通过；Y/P/D 命名三式由派单给定，未见第二权威 |
| 1031 | 已实现 | `runner.js:43 recordFailure`; `repository.js:112 retry`; `service.js:139 targetPathFor`; `service.js:248 admitDownload` | `1031-infinite-retry-no-pause.test.js` 通过 |
| 1066 | 已实现 | `source-selection.js:35 selectDownloadVersion`; `:59 lossy:true`; `service.js:248 admitDownload`; `transfer.js:9 createHttpTransfer`; `writer.js:17 writeOriginal`; `size-admission.js:32 assertOriginalAdmission`; `026...sql:3 expected_width`; `repository.js:112 retry` | 七个 1066 测试在集合内通过 |
| 1070 | 已实现 | `repository.js:160 resumeUnfinished`; `runner.js:64 resumeUnfinished`; `routes.js:10 requestCard` | `1070-unfinished-resume.test.js` 通过 |

- 判：FAIL。36 行本身均取得实跑覆盖，但 Q3-1/3/4/5 的同场景反例探针在当前工作树退出非 0，状态与证据在「当前版本不得借旧字节」这一事实上不自洽。

## R14-2 I1 改动完备性

- 命令：`node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t8.md`，原始输出 `D:/tmp/b06-m1/review-r22-i1.txt`，退出 0。
- 实际输出摘录：`actual=114`、`declared=114`、`undeclared=0`、`extra_declared=0`、`size_mismatch=0`、`uncovered_hunks=0`、`no_iso=2`（两行均为账目文件，无基线副本）、`RESULT: PASS`。
- 判：PASS。以本单 §1 面（src/tests/两账）为界，申报清单与实际字节差异集相等，每个修改文件的 hunk 均被申报行覆盖。


## R14-3 I2 原 FAIL 红→绿复现

- 先跑本席独立复核的 36 行声明测试集合：120/120、0 fail（见 R14-1）；这是以下探针的环境基面。
- 本席在当前工作树实跑历史 FAIL 的原用例复现集合（19 个测试文件，命令＝`node --test --test-reporter=tap <A1/A2/A3/R4-1/R4-2/N1/N2/K1/K2/K3/K4/K5 原用例>`，原始输出 `D:/tmp/b06-m1/review-r22-i2-current.tap.txt`）：退出 0，`# tests 47 / # pass 47 / # fail 0 / # skipped 0`，无 `not ok`。这覆盖下列 TAP 中带具体用例名的 A1—A3、R4-1/2、N1/N2、K1—K5；A4、R4-3、N3 没有独立用例名，按本条后两段的映射判格处理。
- 可复跑的独立绿态 TAP（本席逐文件回读测试行计数，目录 `D:/tmp/b06-m1/review-r20/` 与 `D:/tmp/b06-m1/review-r13/`）：A1 `review-r20/i2-A1.tap` 1/0，A2 `review-r20/i2-A2.tap` 4/0，A3 `review-r20/i2-A3.tap` 3/0，A4=`Q3-4` 同型（见 Q3-4 红/绿两栏），A5 `review-r20/i2-A5.tap` 6/0；R4-1 `review-r20/i2-R4-1.tap` 1/0，R4-2 `review-r20/i2-R4-2.tap` 8/0，R4-3 `D:/tmp/b06-m1/review-r17/i2-r4-3.txt` 为 `ui-pref-catalog.js` 唯一键/唯一 case 的 10 行 `rg` 输出；N1 `review-r20/i2-N1.tap` 2/0，N2/N3 `review-r20/i2-N2N3.tap` 合并 3/0；K1 `review-r20/i2-K1.tap` 8/0，K2 `review-r20/i2-K2.tap` 135/0，K3 `review-r20/i2-K3.tap` 14/0，K4 `review-r20/i2-K4.tap` 8/0，K5 `review-r20/i2-K5.tap` 3/0。A4、R4-3、N3 无独立 TAP 文件，已按覆盖义务转到 Q3-4／文本扫描／N2N3 合并探针，记为观察，不冒充独立标签。
- 本席补跑当前装配面消费端：`node --test --test-reporter=tap D:/tmp/b06-m1/review-r13/service-consumed-surface.test.mjs` → `D:/tmp/b06-m1/review-r22-service-consumed.tap.txt`，退出 0，`# R13_ASSEMBLY {"keys":["abortForArtist","requestCard","start"],"final":"aborted"}`、`# pass 1 / # fail 0`。生产面与 `Q3-6` 一致。
- 本席补跑 696 定位关联：`$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'; node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs` → `D:/tmp/b06-m1/review-r22-r8-duplicate-reveal.tap.txt`，退出 0，`# DUPLICATE_REVEAL={"sameKey":true,"relPath":"X/910 X-1.png","present":1,"state":"downloaded","previewPath":"X/910 X-1.png","target":"X/910 X-1.png","exists":true,"spawn":["explorer","/select,",true],"ok":true}`、`# pass 1 / # fail 0`。两份同键行中已删行不被选中，仍在盘原图被卡片、预览、定位共同消费。
- 仓储共灭探针：`node D:/tmp/b06-m1/review-r22-boundaries/boundaries-current.mjs` → `D:/tmp/b06-m1/review-r22-boundaries/result.txt`，退出 1；`select identity/pass 1 fail 5`、`select recovery/pass 2 fail 1`、`recovery identity EXIT=0 pass 6 fail 0`、`angle navigation EXIT=0 pass 6 fail 0`、`navigation angle EXIT=0 pass 2 fail 0`，`CO_DEATH_BAD=4`，四个被注入故障的模块仍分别未使配对职责的测试转红。与 r8 原始 `boundaries.mjs` 同型，本席复制到独立目录后保留 4 处失败。
- 判：FAIL。A1—A3、A5、R4-1/2、N1/N2、K1—K5 及 696 定位有独立绿态证据；但 A4 仅有 Q3-4 同型探针且退出 1，R4-3、N3 无独立可执行 TAP，且 r8 仓储共灭项本席跑出 4 项未共灭（退出 1），不满足「任一项自己跑不出绿 → FAIL」。

## R14-4 I3 消费端反证

- 命令：`$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'; node --test --test-reporter=tap $(Get-Content D:/tmp/b06-m1/review-r10/direct-commands.txt)`，原始输出 `D:/tmp/b06-m1/review-r22-direct-consumers.tap.txt`，退出 0：`# tests 196 / # pass 196 / # fail 0 / # skipped 0`。该集合覆盖直接调用方与跨层消费者（下载、抓取、图库、瀑布流、相似、DPY）。
- 命令：`node D:/tmp/b06-m1/review-r21/consumers.mjs`，原始输出 `D:/tmp/b06-m1/review-r22-consumers.txt`，退出 0：`FILES=740`、`CHANGED_SRC=26`、`NO_TEST=4`；4 项为 025/026/027 SQL 迁移与 `src/server/main.js`，直接导入为 0。SQL 迁移由真实 `better-sqlite3` 装配执行；`main.js` 是组合根，由启动装配读取，不能按 import 边单独要求测试到达。
- 生产下载服务装配面：`R13_ASSEMBLY keys=[abortForArtist,requestCard,start]`（R14-3），三个生产调用点均保留。
- 跨层对账：Q3-2 后段双无键换版共享状态与分别管理两组断言均绿；`DUPLICATE_REVEAL` 中卡片、预览、定位同时指向仍在盘的同键文件；696 与 736 的展示行选择、下载态、定位路径在独立消费者集合内一致。
- 判：PASS。改动文件的全部直接 import/调用方取得本席独立断言；未改动处与改动处的内容键、等键共享、展示行选择、下载态、本地定位三处同源判定一致。

## R14-5 I4 联动反证

- 独立消费者集合 196/196 通过（R14-4），包含 726/736/738/710/696 双账关联的跨层测试；本席追到 `NO_TEST_REACHES` 的只有迁移 SQL 与组合根 `main.js`，未发现同一业务事实的两套判定。
- 对象级公开面探针 Q3-6 当前绿：`waterfallDomain.recovery` 与 `downloadDomain.stop` 两个键均 `present:false`，`verdict:ABSENT`，无对象级生产读者为零却留在返回面的键。
- 内容键联动：Q3-2 前段等键跨站共享绿、后段双无键换版分别管理绿；Q3-1/3/4/5 的同场景探针因清理语句调用已删除 `service.stop` 退出 1（见对应 Q3 行），但失败前的日志分别显示第二任务 `created:true,id:2`、准入结果 `versioned`；这不足以消除退出码非 0 的判红条件。
- 判：FAIL。清单要求「本轮改动生效后未改动路径在同一业务事实上的判定必须与改动处一致」，四条 Q3 反例探针的退出码未转绿，当前证据不能给出全量一致结论。


## R14-6 模块化四子条逐模块

- 依赖接口不依赖实现：本轮改动后的生产下载服务导出面实跑为 `abortForArtist/requestCard/start` 三键（R14-3 的 `R13_ASSEMBLY`），`waterfall.domain.recovery` 与 `download.domain.stop` 两个 TEST_ONLY/ZERO_READER 键已不在返回对象上（Q3-6）；直接消费者 196/196 通过，未见消费方深引用内部路径或读写对方内部字段。
- 单一职责（逐模块回答「移走该问题，哪些输出一起失效」）：`src/server/download/service.js` 承载请求准入、目标路径占用与 runner 调度，移走这一个问题，其 3 个生产入口全部失效；`src/server/library/naming.js` 承载文件名生成/解析/改名，移走后下载命名、重扫、改名同时失效；`src/server/waterfall/repository.js` 承载卡片展示行、下载态、预览和定位的当前版裁决，移走后 736 三读面一起失效；`src/server/download/source-selection.js` 承载 1066 源版本选择与小版降级承诺，移走后静态选择和流式尺寸对账同时失效；`src/server/download/occupancy.js` 只承载目标路径占用改名，移走后替代回落与正常准入共同失去占用安全。共灭方向成立；独立反证中 `select/candidate`、`recovery/identity`、`angle/navigation`、`navigation/angle` 四组注入故障未使配对测试转红（`CO_DEATH_BAD=4`），按本条计入模块边界候选信号，交二审判。
- 组合优先于继承：改动申报 114 项内未见新增 `extends`；服务以函数注入装配，测试夹具也通过 `onRunner/onRequest` 捕获内部句柄，未给生产对象挂测试键。
- 状态纪律：改动文件未见新增未登记的模块级可变全局；按工具快照口径，全局可变状态仅现存登记持有者，探针未发现新增 `@state-holder` 或裸模块级 `let/var` 状态外泄。SQL 迁移与组合根 `main.js` 无测试 import 边，已在 R14-4 说明其由真实装配执行。
- 逐条回复「移走该问题，哪些输出一起失效」：`service.js` 的可用性判定全部依赖请求—调度—占用这一个下载执行问题，抽走后 `requestCard/start/abortForArtist` 同时失效；`library/naming.js` 的文件名文法是下载落名、重扫识别和改名三项输出的共同上游，抽走后三项同时失效；`waterfall/repository.js` 的当前版事实是卡片态、预览、定位三项读面的共同上游，抽走后三项同时失效；`source-selection.js` 是静态选择与流式尺寸承诺的共同上游；`occupancy.js` 是正常准入与替代回落的共同上游。没有发现需要「还…还…顺手…」才能列完的跨问题模块；注入故障的反证缺口按观察挂账，不把共灭结论外推到未改动模块。
- 判：FAIL。依赖接口、组合、状态纪律未发现阻断；单一职责的共灭反证有 4 项未共灭，按清单要求由审核席判 FAIL。

## R14-7 根因归并

- 根因 1（唯一权威＝探针与当前公开面的清理契约同步）：Q3-1/3/4/5 四条同型探针在基线跑红、当前面核心断言转绿，但均在退出前调用已删除的 `service.stop`，退出码非 0；影响 seq 721/728/735/736。实测位置：`D:/tmp/b06-m1/review-r22-green-q3-1.tap.txt:12`（`f.service.stop is not a function`，探针 `:39:13`）、`-q3-3:...:12`（探针 `:67:13`）、`-q3-4:...:12`（探针 `:59:13`）、`-q3-5:...:12`（探针 `:49:13`）。删除自检：保留清单命令则退出码问题仍在，改为当前装配面的清理调用是探针侧修复，不是新机件掩盖产品症状。本轮整改把 `stop` 从生产返回面删除是对 R13-S 的根因修复（Q3-6 已绿）；清单探针未同步属于证据链缺口。
- 根因 2（唯一权威＝模块边界的共灭裁决）：r8 仓储共灭探针在独立副本中仍有 4 组未共灭（`select/candidate`、`recovery/identity`、`angle/navigation`、`navigation/angle`），输出 `D:/tmp/b06-m1/review-r22-boundaries/result.txt`；影响 R14-3、R14-6。删除自检：这些配对测试的低失败率不是由某个新加机件造成，而是断言面未横跨边界，属证据/边界缺口。
- 根因 3（唯一权威＝可执行原 FAIL 标签）：原清单要求 A1—A5、R4-1/2/3、N1/2/3、K1—K5 各自可跑绿；当前 A4 仅由 Q3-4 同型探针覆盖且退出 1，R4-3 只有文本扫描 `i2-r4-3.txt`，N3 与 N2 合并为 `i2-N2N3.tap`；影响 R14-3。删除自检：把同型探针、文本扫描或合并 TAP 拿掉，对应标签就没有独立绿态证据，不是新增机件掩盖症状。
- 事实层归并：本轮 FAIL 共 8 条（Q3-1、Q3-3、Q3-4、Q3-5、R14-1、R14-3、R14-5、R14-6），归入 3 条根因；R14-6 的单一职责候选信号与根因 2 同源，判格仍按 FAIL 计入本节统计。
- 判：PASS。全部 FAIL 已按唯一权威缺失归并为 3 条根因，逐条给出受影响 seq／`文件:行` 与删除自检，未把症状当根因。

## R14-8 禁止补丁套补丁／禁止无主判定

- 同一业务事实的权威实现：目标路径占用集中在 `service.js#targetPathFor`（`service.js:139`），Y 名文法集中在 `library/naming.js`（`:30/:82/:149`），当前版裁决集中在 `waterfall/repository.js`（`:111/:123/:145`），未见覆写、兼容层或后置迁移补丁。
- 公开面无主判定：Q3-6 两键均 `ABSENT`；生产服务只返回三键；`onRunner/onRequest` 由夹具注入调用，不属于无主公开面。
- 不可达分支/未来回退：申报改动未见为未来可能新增的回退分支；SQL 迁移 025/026/027 为本次事实落库所需。
- 判：PASS。

B06_M1_BUILD_REVIEW_FIRST_R22: PASS 6 / FAIL 8


