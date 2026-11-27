FIRST_REVIEW_FULL: PASS/14

# B06 M1 施工一审 r18 全量审核报告

## §0 范围、指纹与派单越界检查

- 被审对象：`src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`；差异基线 `D:/tmp/b06-second-r9/candidate-end.json`；改动申报 `artifacts/B06/m1/report-b06-m1-fix-t3.md`。
- 本席候选指纹（本席自算，src＋tests 829 件）：`FILES=829 BYTES=4725169 COMBINED_SHA=2d10fce2693d7669f1b3bc0162c17cfcb852110a2f870af6afc60bc826079958`。
- T3「零代码变动」见证复跑：`node D:/tmp/b05-fp.cjs` → `FILE=829 BYTES=57784 SHA=7e7f620e877999f0e7ae9299ad085f308eb61acd5221c888d0df30cad8a1e0eb`，与 `report-b06-m1-fix-t3.md` §3.3 逐字符相同（该 `BYTES` 为清单文本字节，非源字节）。
- 两账本席自算：`fill.json size=24233 sha=0F7315D187859D888824D4B96D240E2E1F15F10748DF0948DDB0C1D11F31B673`；`rows-b06-all.csv size=13002 sha=236994CE440185F029AACA73670A6D431CA2CBC0A4800C6FDB4B8538952AB568`。
- 派单越界检查：无（无施工步骤、无预下合规结论、未把引用当要求、范围块 `BATCH=B06 / SEQ=708-739,1030,1031,1066,1070 / MUTATE=artifacts/B06/review/**` 与 36 行账目一致）。
- 免验前置：未以任何主控自核或上轮 PASS 免验；全部判据由本席本条命令实跑。

## §1 Q3 六条（红＝未修候选，绿＝当前工作树）

### Q3-1 · seq 721（GM-141）
- 判什么：P 同页前后两版均无内容键、旧原图在盘时，第二次下载不得 `local_complete`，须建独立任务、落独立文件。
- 红：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs`（根=`D:/tmp/b06-second-r9/isolated`）→ `not ok 1`，`second={"created":false,"reason":"local_complete"}`、`taskCount=1`、`fail 1`。
- 绿：`$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"; node --test --test-reporter=tap …` → `pass 1 / fail 0`，`second={"created":true,"id":2}`、`taskCount=2`、`onDisk 2 件`、`secondBytes="q3-1-p-original-v2"`。
- 结论：PASS。

### Q3-2 · seq 726（GM-207）
- 判什么：前段＝等键跨站共享已下载状态；后段＝不同版本分别管理（旧档在盘不得冒充当前版）。
- 红：同一探针（根=`isolated`）→ `not ok 1`，后段 `card.downloadState="downloaded"`（应非 downloaded），前段 `ok 2`，`fail 1 / pass 1`。
- 绿：同一探针（当前树）→ `pass 2 / fail 0`：后段 `card.downloadState="not_downloaded"`、`present=null`、`preview=null`、`reveal=null`；前段 `card.downloadState="downloaded"`、`relPath=null`、`preview/reveal="画师甲/302 画师甲.jpg"`。
- 结论：PASS（前段共享、后段分别管理分列成立）。

### Q3-3 · seq 728（GM-279）
- 判什么：旧无键任务在办、新版已准入再请求，不得并入旧任务，须两任务各落一份字节。
- 红：`…/q3-3-728-inflight-keyless.test.mjs`（根=`isolated`）→ `not ok 1`，`fail 1`。
- 绿：同一探针（当前树）→ `pass 1 / fail 0`，`second={"created":true,"id":2}`，`taskCount=2`，`bytesByPath`＝v1／v2 各一份。
- 结论：PASS。

### Q3-4 · seq 735（GM-287）
- 判什么：已准入双无键新版后第二次请求，须给出可数交付结果（任务数 2、在盘文件数 2）。
- 红：`…/q3-4-735-local-complete-counts.test.mjs`（根=`isolated`）→ `not ok 1`，`fail 1`。
- 绿：同一探针（当前树）→ `pass 1 / fail 0`，`second={"created":true,"id":2}`、`taskCount=2`、`onDisk=2 件`（`910 p0 画师甲.jpg`／`-1.jpg`，均 `present=1`）。
- 结论：PASS。

### Q3-5 · seq 736（GM-299）
- 判什么：版本事实到文件字节对账，卡片下载态、`previewFacts`、`revealTarget` 三消费者同源，不得把 v1 字节当当前版。
- 红：`…/q3-5-736-read-end-bytes.test.mjs`（根=`isolated`）→ `not ok 1`，`fail 1`。
- 绿：同一探针（当前树）→ `pass 1 / fail 0`，`admit result="versioned"`、`card.downloadState="not_downloaded"`、`preview=null`、`reveal=null`；`v1="q3-5-p-original-1800x800"`、`v2="q3-5-p-original-2000x900"` 在盘，预览／定位不回退 v1。
- 结论：PASS。

### Q3-6 · 公开面（`waterfall.domain.recovery` / `download.domain.stop`）
- 判什么：生产域返回对象不得携带 TEST_ONLY／ZERO_READER 键；逐键核对象级使用，不按键名跨对象汇总。
- 红：`…/q3-6-public-surface-recovery-stop.test.mjs`（根=`isolated`）→ `not ok 1`，`waterfallDomain.recovery present=true prodReaders=0 testReaders=2 TEST_ONLY/ZERO_READER`、`downloadDomain.stop present=true prodReaders=0 testReaders=1`。
- 绿：同一探针（当前树）→ `pass 1 / fail 0`，`recovery present=false verdict=ABSENT`、`stop present=false verdict=ABSENT`，生产读者命中列表为空。
- 结论：PASS。

## §2 R14-1 功能完整（36 行逐行）

- 行数自核：`ROWS=36 BAD=0`（逐行 loc 路径/行号存在、test 文件存在）；状态分布 `已实现=28 / 待依赖=8`；待依赖 8 行均带 `@B06-M2` 与依赖点。
- 证据命令实跑：`node --test --test-reporter=tap @63 个证据用例` → `# tests 105 / # pass 105 / # fail 0 / # skipped 0`（`D:/tmp/b06-m1/r18-i2-ledger-tests.tap.txt`）。
- `fill.json` 与 CSV 同构核对：`ROWS=36 FILLROWS=36 FIELD_DIFF=0`。

| seq | id | 状态 | loc 回读（节选） | ev 实跑 |
|---|---|---|---|---|
| 708 | GM-022 | 待依赖@B06-M2 | `admission.js:19` explicit_click_required；`service.js:206` explicitClick:true | 708-explicit-click-only／708-card-payload |
| 709 | GM-023 | 已实现 | `admission.js:45` workId；`service.js:193` return | 709-cluster-single-member |
| 710 | GM-024 | 已实现 | `service.js:94` candidates.some；`admission.js:40` local_complete | 710-local-complete-skip／710-local-complete-library-scan |
| 711 | GM-028 | 已实现 | `service.js:178` pageIndexOf；`repository.js:31` task INSERT | 711-pixiv-page-unit |
| 712 | GM-054 | 已实现 | `service.js:249` batch_not_supported；`routes.js:8` /api/download/request | 712-no-batch-download／712-batch-route |
| 713 | GM-055 | 已实现 | `runner.js:18` while active<concurrency；`service.js:57` concurrency=4 | 713-parallel-independent |
| 714 | GM-056 | 已实现 | `runner.js:40` recordFailure；`repository.js:87` recordFailure | 714-continuous-retry |
| 715 | GM-057 | 已实现 | `runner.js:56` resumeUnfinished；`repository.js:120` resumeUnfinished | 715-restart-resume |
| 716 | GM-066 | 已实现 | `writer.js:17` writeOriginal；`admission.js:21` convertTo；`content-key.js:5` createContentHash | 716-original-format／728-content-key-algorithm |
| 717 | GM-077 | 待依赖@B06-M2 | `panel.js:23/28` badge/expandable；`read-model.js:7` panel | 717-panel-progress |
| 718 | GM-078 | 待依赖@B06-M2 | `panel.js:21` completed+run_epoch；`repository.js:128` listHistory | 718-completed-history |
| 719 | GM-088 | 已实现 | `removal.js:20/21` download/crawl abortForArtist；`engine.js:249` abortForArtist | 719-remove-artist-terminates／719-removal-terminates／719-crawl-terminates |
| 720 | GM-089 | 已实现 | `size-admission.js:13` width<1700\|\|height<770；`service.js:142` verifyOriginal；`runner.js:40` | 720-obtained-size-admission |
| 721 | GM-141 | 已实现 | `service.js:61/84` fileComplete/localCompleteOf；`scanner.js:48` attributeVersion；`versions.js:83` versionIdOfContent；`naming.js:52` identityOf | 721-real-original-skip／721-keyless-version-local-complete／710／721-latest-vs-attribution |
| 722 | GM-163 | 已实现 | `service.js:59/64` ignoredFsErrors；`stat.isFile()&&size>0` | 722-no-automatic-corruption-handling |
| 723 | GM-201 | 已实现 | `repository.js:64` findActive；`service.js:226` existing | 723-single-valid-task／723-duplicate-request-route |
| 724 | GM-202 | 待依赖@B06-M2 | `panel.js:19` running；`read-model.js:7` panel；`routes.js:17` /api/download/panel | 724-single-progress-panel |
| 725 | GM-206 | 已实现 | `runner.js:40` recordFailure；`routes.js:4` createDownloadRoutes | 725-auto-retry-only |
| 726 | GM-207 | 已实现 | `service.js:89` !file.present；`library/repository.js:70` upsertFile；`waterfall/repository.js:48/67/80` selectCardFile/sharedCurrent/statusFile | 726-shared-content-status／726-shared-status-deleted-own／726-shared-owned-unowned／726-keyless-share-status／736-versioned-current-file／736-keyless-version-current-file／710／721-latest-vs-attribution |
| 727 | GM-235 | 已实现 | `routes.js:4`；`waterfall/filter.js:21/35/55` excludeDownloaded/downloadFilterOf/applyBoundary | 727-no-single-image-ignore |
| 728 | GM-279 | 已实现 | `repository.js:67` sameVersion；`content-key.js:5`；`migrations/023`、`025` | 728-queue-dedupe／728-content-key-algorithm／728-keyless-version-queue |
| 729 | GM-280 | 已实现 | `runner.js:56` resumeUnfinished；`repository.js:120`；`main.js:357` download.start | 729-restart-keeps-success |
| 730 | GM-281 | 已实现 | `writer.js:17` writeOriginal；`repository.js:104` completed | 730-restart-from-scratch |
| 731 | GM-282 | 已实现 | `runner.js:40` recordFailure；`repository.js:87` | 731-wait-network-recovery |
| 732 | GM-284 | 待依赖@B06-M2 | `service.js:241` return {created:true,task}；`read-model.js:7` panel；`runner.js:18` | 732-background-progress |
| 733 | GM-285 | 待依赖@B06-M2 | `panel.js:21/23` completed+run_epoch/badge；`repository.js:128` listHistory；`read-model.js:10` history | 733-panel-history-visible |
| 734 | GM-286 | 已实现 | `repository.js:59` nextPending；`runner.js:18/40` | 734-queue-order-infinite-retry |
| 735 | GM-287 | 已实现 | `service.js:84/89` localCompleteOf/\!file.present；`admission.js:40` local_complete；`scanner.js:48`；`versions.js:83` | 735-skip-without-copy／710／721-latest-vs-attribution |
| 736 | GM-299 | 已实现 | `waterfall/repository.js:48/100/133/154` selectCardFile 三处同源；`download-state.js:3` downloadStateOf；`naming.js:52` | 736-per-card-status／736-download-state／736-danbooru-prefix-match／736-versioned-current-file／736-current-version-preview-only／736-deleted-preview-premise／736-keyless-current-file／736-selection-parity／736-keyless-version-current-file／710 |
| 737 | GM-316 | 已实现 | `routes.js:4`；`runner.js:56/40`；`admission.js:40` | 737-no-pause-resume-retry |
| 738 | GM-317 | 待依赖@B06-M2 | `presence.js:23` present；`routes.js:65` relPath；`redownload.js:6` cardsOf；`waterfall/repository.js:102/112` | 738-deleted-redownload／588-redownload-triggers／736-versioned-current-file／736-keyless-current-file／710 |
| 739 | GM-318 | 待依赖@B06-M2 | `repository.js:120` resumeUnfinished；`panel.js:21`；`read-model.js:10`；`main.js:357` | 739-session-history |
| 1030 | G02 | 已实现 | `download/naming.js:14/16/17/18` p/y/d 命名；`service.js:196` sourcePid | 1030-site-naming／708-platform-identity |
| 1031 | G03 | 已实现 | `runner.js:40` recordFailure；`repository.js:94` retry；`service.js:99/104` versionId／fileComplete | 1031-infinite-retry-no-pause |
| 1066 | DL-01 | 已实现 | `source-selection.js:51/59` sameSizeSmaller/expectedWidth；`service.js:235/142`；`size-admission.js:13/17`；`migrations/026` | 1066-static-version-selection／1066-unknown-version-size／1066-streaming-transfer／1066-pixiv-unknown-size／1066-alternate-size-binding |
| 1070 | RUN-04 | 已实现 | `repository.js:120` resumeUnfinished；`runner.js:56`；`routes.js:4` | 1070-unfinished-resume |

### §2.1 逐 seq 实跑输出（本席逐行命令＋原始输出摘录）

| seq | id | 状态 | ev 实跑 |
|---|---|---|---|
| 708 | GM-022 | 待依赖 | exit=0 tests=5 pass=5 fail=0 |
| 709 | GM-023 | 已实现 | exit=0 tests=1 pass=1 fail=0 |
| 710 | GM-024 | 已实现 | exit=0 tests=6 pass=6 fail=0 |
| 711 | GM-028 | 已实现 | exit=0 tests=1 pass=1 fail=0 |
| 712 | GM-054 | 已实现 | exit=0 tests=2 pass=2 fail=0 |
| 713 | GM-055 | 已实现 | exit=0 tests=1 pass=1 fail=0 |
| 714 | GM-056 | 已实现 | exit=0 tests=1 pass=1 fail=0 |
| 715 | GM-057 | 已实现 | exit=0 tests=1 pass=1 fail=0 |
| 716 | GM-066 | 已实现 | exit=0 tests=3 pass=3 fail=0 |
| 717 | GM-077 | 待依赖 | exit=0 tests=1 pass=1 fail=0 |
| 718 | GM-078 | 待依赖 | exit=0 tests=1 pass=1 fail=0 |
| 719 | GM-088 | 已实现 | exit=0 tests=4 pass=4 fail=0 |
| 720 | GM-089 | 已实现 | exit=0 tests=3 pass=3 fail=0 |
| 721 | GM-141 | 已实现 | exit=0 tests=9 pass=9 fail=0 |
| 722 | GM-163 | 已实现 | exit=0 tests=2 pass=2 fail=0 |
| 723 | GM-201 | 已实现 | exit=0 tests=3 pass=3 fail=0 |
| 724 | GM-202 | 待依赖 | exit=0 tests=1 pass=1 fail=0 |
| 725 | GM-206 | 已实现 | exit=0 tests=1 pass=1 fail=0 |
| 726 | GM-207 | 已实现 | exit=0 tests=16 pass=16 fail=0 |
| 727 | GM-235 | 已实现 | exit=0 tests=1 pass=1 fail=0 |
| 728 | GM-279 | 已实现 | exit=0 tests=5 pass=5 fail=0 |
| 729 | GM-280 | 已实现 | exit=0 tests=1 pass=1 fail=0 |
| 730 | GM-281 | 已实现 | exit=0 tests=1 pass=1 fail=0 |
| 731 | GM-282 | 已实现 | exit=0 tests=1 pass=1 fail=0 |
| 732 | GM-284 | 待依赖 | exit=0 tests=1 pass=1 fail=0 |
| 733 | GM-285 | 待依赖 | exit=0 tests=1 pass=1 fail=0 |
| 734 | GM-286 | 已实现 | exit=0 tests=2 pass=2 fail=0 |
| 735 | GM-287 | 已实现 | exit=0 tests=8 pass=8 fail=0 |
| 736 | GM-299 | 已实现 | exit=0 tests=20 pass=20 fail=0 |
| 737 | GM-316 | 已实现 | exit=0 tests=1 pass=1 fail=0 |
| 738 | GM-317 | 待依赖 | exit=0 tests=15 pass=15 fail=0 |
| 739 | GM-318 | 待依赖 | exit=0 tests=1 pass=1 fail=0 |
| 1030 | G02 | 已实现 | exit=0 tests=4 pass=4 fail=0 |
| 1031 | G03 | 已实现 | exit=0 tests=1 pass=1 fail=0 |
| 1066 | DL-01 | 已实现 | exit=0 tests=17 pass=17 fail=0 |
| 1070 | RUN-04 | 已实现 | exit=0 tests=1 pass=1 fail=0 |

`D:/tmp/b06-m1/r18-per-seq.txt`（逐行输出）：`ROWS=36 NON0=0`；每行命令＝`node --test --test-reporter=tap <该行 ev 用例>`。

## §3 R14-2 I1 改动完备性（申报清单 == 字节差异集）

- 本席自算基线差异：`node D:/tmp/b06-m1/compare-baseline.cjs "D:/program files/tools/codeg-YDP"` → `BASE_COUNT=822 / SAME=786 / DIFFS=36 / MISSING=0`；候选面新增 9 件（`025`、`026` 迁移、`library/directory.js` 及 6 个新用例）。36＋9＝**45**，与申报口径一致。
- I1 校验：`node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t3.md` → `actual=45 / declared=45 / undeclared=0 / extra_declared=0 / size_mismatch=0 / uncovered_hunks=0 / no_iso=2 / RESULT: PASS`。
- 未申报文件＝0、未申报行段＝0（`uncovered_hunks=0`，36 个 modified 文件的每个 hunk 均被申报行段覆盖）。`no_iso=2` 仅指两账在基线树中无 `artifacts/` 字节可比、按整档申报，属既有事实显式披露，非绕过。
- 结论：PASS。

## §4 R14-3 I2 原 FAIL 红→绿复现（本席自跑）

- A1 错误读取重试：`720-file-read-error-retry + 720-reject-release-retry` → `# tests 11 / pass 11 / fail 0`（合并批 1）。
- A2 取源：`1066-absent-session-stop-at-source + 1066-headers`（同批）→ 同批 `11/0`，含无会话停 P、429 停 P、P 原图 Pixiv 站点头、其他来源不附加。
- A3 等键状态：`726-cross-site-shared-status + 726-keyless-share-status`（同批）→ `11/0`（等键跨站共享、路径归本卡、无键证据不共享、异键分别管理）。
- A4 重下依赖：`738-deleted-redownload + 588-redownload-triggers`（合并批 2）→ 同批 `# tests 18 / pass 18 / fail 0`。
- A5 入口与原死面：`rg` 实查——批量判定只在 `download/service.js:249`（`batch_not_supported`，`admission.js` 仅注释、不重复判定）；`pageIndexOf` 仅在 `platform/page-key.js:5` 定义，其余文件只 import；`result.written` 生产面 0 命中；`DOWNLOAD_STATES` 0 命中；`activeCount` 只在 `runner.js:63`/`service.js:258`，不在 `download/domain.js` 返回面（键＝requestCard/start/abortForArtist/panel/history/redownload）。
- R4-1 同路径异键：`726-same-path-version-boundary`（合并批 2）→ `18/0`。
- R4-2 来源／徽标／外链：`726-badge-source-split + 668-display-source-authority + 726-display-row-single-point`（合并批 2）→ `18/0`。
- R4-3 偏好常量：`rg 'WATERFALL_(THEME|COLUMNS|ANCHOR|HOTKEYS)' src tests` → 全部命中 `platform/ui-pref-catalog.js`（:8/:10/:12/:13 声明、:16-21 导出、:37-59 读取），无第二处。
- N1 异键在办：`728-queue-dedupe + 728-content-key-algorithm`（合并批 2）→ `18/0`。
- N2 同路径异键／他处真同键：`710-local-complete-skip + 735-skip-without-copy`（合并批 3）→ `# tests 14 / pass 14 / fail 0`。
- N3 异键分文件：`736-versioned-current-file + 736-current-version-preview-only + 736-deleted-preview-premise`（同批）→ `14/0`。
- K1 内容身份：`728-content-key-algorithm + 710-local-complete-skip + 735-skip-without-copy`（合并批 3）→ `14/0`。
- K2 前端输出归属：`726-badge-source-split`（合并批 2）→ `18/0`。
- K3 展示行单点：`668-display-source-authority + 726-display-row-single-point`（合并批 2）→ `18/0`。
- K4 卡片／预览／定位：`696-own-original-reveal + 736 三文件`（合并批 3）→ `14/0`。
- K5 状态登记：`tests/unit/waterfall/state-holder-registry.test.js` → `pass 3 / fail 0`（合入批 3 的 14/0）。
- 二审 r8 · 696 定位关联：`$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"; node D:/tmp/b06-second-r8/duplicate-reveal.mjs` → `DUPLICATE_REVEAL sameKey=true relPath="X/910 X-1.png" state="downloaded" preview/target="X/910 X-1.png" exists=true ok=true`、`pass 1 / fail 0`。
- 二审 r8 · 仓储共灭：`node D:/tmp/b06-second-r8/boundaries.mjs` → 四锚点各自击穿其所属组、无关组不受影响：`select:identity 1/5`、`select:recovery 2/1`、`recovery:recovery 0/3`、`angle:angle 0/2`、`navigation:navigation 5/1`；`select:candidate 5/0`、`recovery:identity 6/0`、`angle:navigation 6/0`、`navigation:angle 2/0`；四次 `RESTORED=true`。
- 结论：PASS（全部必核项本席跑绿，探针型另留红侧 fail 1）。

## §5 R14-4 I3 消费端反证

- 直接消费方用例批：`scanner / renamer-subdir / renamer-core / naming / works / works-admission / works-versions / waterfall routes+view / 683 两例 / 756-recovery-filter / 756-recovery-fact-boundary / 756-pages-date-single-problem` → `# tests 78 / pass 78 / fail 0`（`D:/tmp/b06-m1/r18-i3-consumers.tap.txt`）。
- 跨层对账未改动处：`library/download-state.js`（纯 present/owned→状态映射，消费改动处选出的 `statusFile`）；`library/presence.js`（按盘上事实刷 present）；`download/redownload.js`（经 `cardsOf` 取 `relPath` 后走同一 `requestCard`）；`waterfall/filter.js`（消费卡片 `downloadState`）。均只消费导出面，未各判一套。
- 结论：PASS。

## §6 R14-5 I4 联动反证

- 内容键：`version-identity.js:8/12`（`sameContent`/`sameVersion`）单一判定口；`726-shared-content-status`、`728-content-key-algorithm` 绿。
- 等键跨站共享：`726-cross-site-shared-status`、`726-keyless-share-status`、`726-shared-owned-unowned` 绿——共享只借内容证据，路径仍归本卡。
- 展示行选择：`waterfall/repository.js` 的 `cardsOf:100`／`previewFacts:133`／`revealTarget:154` 三处同调 `selectCardFile`；`736-selection-parity`、`736-per-card-status` 绿。
- 下载态：`library/download-state.js:3` 单一判定；`736-download-state`、`736-keyless-current-file` 绿。
- 本地文件定位（预览／定位／重下三处同源）：`736-current-version-preview-only`、`736-deleted-preview-premise`、`738-deleted-redownload`、`588-redownload-triggers` 绿。
- 改动处与未改动处共用同一版本事实：下载完成写 `local_file.version_id = task.version_id`（`service.js:150-156`），扫描归版经 `versionIdOfContent` 写同一 `version_id`（`scanner.js:44-49`、`library/repository.js:70`），读面 `selectCardFile` 只认 `versionId`（`waterfall/repository.js:49`）。同一业务事实（文件归属哪一版）只有一处表示，无两套判定。
- 观察项 O-01（非阻断）：外部 r15 联动探针 `D:/tmp/b06-m1/probes/r15-scan-*.test.mjs` 在当前树转红——它们断言「扫描入库无 versionId 也计已下载／可跳过」，是 T2 之前（更宽松）的旧预期；T2 收紧为「无键版本行的扫描字节不冒充当前版」，被仓内正式用例 `710-local-complete-library-scan`（断言 `versionId=null`、`not_downloaded`、`request.created=true`）与 `710/726/738/721` 覆盖。该红是**记录层旧探针**，不构成产品代码两套判定，不阻断本条。
- 结论：PASS。

## §7 R14-6 模块化四子条（逐模块）

### 7.1 依赖接口不依赖实现
- 20 个改动 src 模块的导出面＝工厂函数／纯函数（见下表），消费方只 import 具名导出：`waterfall/repository.js:14` 只取 `latestVersionRows`、`download/domain.js:14` 只取 `createVersions`、`library/routes.js:13` 只取 `createVersions`、`waterfall/page-identity.js:6` 只取 `createVersions`、`download/service.js:7` 只取 `rel/toFolderName`、`library/scanner.js:8` 只取 naming 具名导出。无深引用内部路径、无读写对方内部字段。

### 7.2 单一职责（移走该问题，哪些输出一起失效）
| 模块 | 承载的问题 | 共灭输出 |
|---|---|---|
| `download/admission.js` | 下载准入纯函数 | `admitDownload` 唯一输出 |
| `download/domain.js` | 下载域装配 | requestCard/start/abortForArtist/panel/history/redownload |
| `download/repository.js` | 任务行读写 | createTask/findActive/completeTask/recordFailure/retry/resumeUnfinished/abortForArtist/listTasks |
| `download/service.js` | 下载请求→任务生命周期 | request/requestCard/start/stop/activeCount/abortForArtist |
| `download/size-admission.js` | 实得尺寸准入 | assertOriginalAdmission/assertOriginalFileAdmission |
| `download/source-selection.js` | 替代小版选择（承诺宽高） | STATIC_THRESHOLD_BYTES/selectDownloadVersion |
| `download/version-identity.js` | 版本身份判定 | sameContent/sameVersion |
| `library/naming.js` | 本地命名纯函数 | isImageFileName/toFolderName/identityOf/parseFileIdentity/parseImageName/dedupeName/... |
| `library/directory.js` | 目录枚举 | `listSubdirs` 唯一输出 |
| `library/renamer.js` | 改名分组编排 | `createRenamer` |
| `library/repository.js` | 本地文件行读写 | upsertFile/getFile/listFiles/listAllFiles/setFilePresent |
| `library/routes.js` | 库域装配与路由 | createLibraryServices/createLibraryRoutes |
| `library/scanner.js` | 盘上扫描入库 | `createScanner` |
| `platform/works/admission.js` | 作品准入 | `createAdmission` |
| `platform/works/versions.js` | 版本行事实 | latestVersionRows/versionFacts/createVersions |
| `waterfall/domain.js` | 瀑布域装配 | repository/postedAt/orderProjection/view/similarity |
| `waterfall/page-identity.js` | 页身份解析 | createPageIdentity（versionRowsOf/pageKeysOf） |
| `waterfall/repository.js` | 本卡当前文件选择 | cardsOf/pagesOf/previewFacts/revealTarget |
| `db/migrations/025`、`026` | 版归属／承诺尺寸列 | `migrate()` 装载 |

### 7.3 组合优先
- `rg 'extends\s+[A-Za-z_]' src` → 仅 `library/rename-undo.js:6`（`UndoFailure extends Error`），该文件**不在本批差异集内**，非新增；业务模块无新增 `extends`。

### 7.4 状态纪律
- `rg '@state-holder' src` → 仅 4 处：`main.js:52`、`web/misc-search/artist-focus.js:4`、`web/waterfall/rotation-model.js:15`、`web/waterfall/tag-cn.js:8`，均在未改动文件；本批改动模块**无**模块级可变状态。`tools/export-contract.mjs --seqs 708-739,1030,1031,1066,1070` → `seq=74/36 missing=0 state=4`，状态持有者清单与代码登记一致。
- 结论：PASS。

## §8 R14-7 根因归并
- 本轮 FAIL 数＝0，无需归并项。唯一承继上轮的阻断（r17 申报完备性 FAIL）已由 T3 整改为**唯一全量累计申报表**（零代码变动）；删除自检：把 T3 的「全量申报表＋I1 校验」整层拿掉，申报缺口仍在（21≠45），问题确由该层解决，非症状修补。
- 结论：PASS（本轮 0 FAIL，归并表为空；T3 的删除自检成立）。

## §9 R14-8 禁止补丁套补丁／禁止无主判定
- 同一业务事实单一权威：内容键比较只在 `version-identity.js`（`platform/failure.js:14` 的 `samePage` 是「同页」另一问题，非文件版本身份）；当前版判定只经 `latestVersionRows`（`admission.js:108`、`repository.js:49`、`versions.js:66` 共用）；命名解析只经 `naming.js`。
- 零调用公开面：`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1349`。新增模块 `library/directory.js` 的 `listSubdirs` 有 `scanner.js`/`renamer.js` 生产消费；`download.domain.stop`、`waterfall.domain.recovery` 已从返回面删除（见 Q3-6）。
- 不可达分支／为以后可能的回退：`service.js` 的低层 `request()` 回退分支（`localCompleteOf` 末段）由公开 `request()` 与仓内 72x/73x 用例实际调用，非不可达、非为将来预留。
- 结论：PASS。

## §10 观察项（非阻断）
- O-01 外部 r15 联动探针 `r15-scan-attribution*`／`r15-scan-share`／`r15-scan-deleted` 在当前树转红，属 T2 前的旧预期，已被仓内 `710-local-complete-library-scan`（`versionId=null`／`not_downloaded`／`request.created=true`）取代；不影响产品代码判定。
- O-02 `verify-readers` 列出的 `createVersions.getVersion`（src=0 tests=1）为既有按行读面（601(2) 删除／更新一版用例消费），非本批新增，未阻断。
- O-03 `platform/failure.js:14 samePage` 亦用 content_key 等值，但承载「同页回退许可」另一业务事实，不与下载版本判定混用，无需整改。

## §11 结论（五项同时成立）
- 功能完整：R14-1 36 行逐行有可运行证据（105 用例 0 fail），待依赖 8 行归属 `@B06-M2` 明确。
- 模块化：四子条逐模块成立；无新增 `extends`、无未登记状态、单文件无超限迹象、依赖只走导出面。
- 禁止补丁套补丁：同一事实单一权威实现（版本归属、当前版、内容身份各一处）。
- 禁止无主判定：零读者校验 PASS，无新增零调用公开面、不可达分支或预留回退。
- 修改空间：T3 以单一全量累计申报表取代分散增量申报，后续改动只需同表改一行并复跑同一命令。
- 六条 Q3 探针红／绿两侧均由本席实跑；八条 R14 逐条成立。**本轮 0 FAIL。**

B06_M1_BUILD_REVIEW_FIRST_R18: PASS 14 / FAIL 0