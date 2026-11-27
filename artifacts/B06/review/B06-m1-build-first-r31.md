FIRST_REVIEW_FULL: PASS/1

# B06 M1 施工全量一审 r31

判据唯一载体：`D:/tmp/b06-m1-checklist.md`（Q3-1—Q3-6 ＋ R14-1—R14-8，共 14 条）。
被审候选：当前仓库 `src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`。
差异基线：`D:/tmp/b06-second-r9/candidate-end.json`。改动申报：`artifacts/B06/m1/report-b06-m1-fix-t14.md`。
探针红根：`D:/tmp/b06-second-r9/isolated`；绿根：`B06_PROBE_ROOT=D:/program files/tools/codeg-YDP`。
本席证据输出目录：`D:/tmp/b06-m1/evidence-first-r31/`。14 条判据全部本席实跑，未抽样、未引用历史 PASS、未引用施工方申报。

## 0 派单越界检查

逐项核对派单正文：

- 是否给出施工步骤：否。派单只给被审对象、共用判据载体、边界与免验前置，未给任何实现/整改步骤。
- 是否预下合规结论：否。派单未以任何方式预告通过或否决结论，第 5 节明写「本席不读取先前审核结论」。
- 是否把引用当作要求：否。§1 的「差异基线」「改动申报」「全文执行 `D:/tmp/b06-m1-checklist.md`」均为取证入口引用，不是施工要求；2026-11-25/2026-11-26 用户裁定是判据边界，非施工步骤。
- 范围块是否错误：否。`BATCH=B06`、`SEQ=708-739,1030,1031,1066,1070` 与 `artifacts/B06/m1/rows-b06-all.csv` 36 行一致；`MUTATE=artifacts/B06/review/**` 与 §0 本席唯一报告路径一致。

**派单越界检查：无。**

**边界自报**：本席未跑构建、未跑全量产品测试、未跑 e2e／Playwright、未做 git 写操作；只写本席报告与 `D:/tmp/b06-m1/evidence-first-r31/` 临时探针输出。

## 1 判定汇总

| # | 判据 | 判定 |
|---|---|---|
| 1 | Q3-1（721） | PASS |
| 2 | Q3-2（726） | PASS |
| 3 | Q3-3（728） | PASS |
| 4 | Q3-4（735） | PASS |
| 5 | Q3-5（736） | PASS |
| 6 | Q3-6（公开面） | PASS |
| 7 | R14-1（36 行） | PASS |
| 8 | R14-2（I1） | PASS |
| 9 | R14-3（I2） | **FAIL** |
| 10 | R14-4（I3） | PASS |
| 11 | R14-5（I4） | PASS |
| 12 | R14-6（模块化） | PASS |
| 13 | R14-7（根因归并） | PASS |
| 14 | R14-8（补丁套补丁／无主） | PASS |

**合计：PASS 13 / FAIL 1。** 唯一 FAIL＝I2-A1（审核侧 A1 探针未 `await` 夹具异步契约；适配后绿，生产行为未回归）。

## 2 Q3-1 · seq 721（GM-141）

- **判什么**：P 同页前后两版均无内容键（`work_version.content_key` 两行皆 NULL）、旧原图仍在盘时，新版本准入后再次点下载，`download/service.js` 的「本地完成」不得把目标路径上的旧文件当作当前版本；第二次请求必须建独立任务，并把新版字节落到独立文件。
- **反例怎么造**：`downloadIntegrationFixture` 播种 P 单页作品；v1 `1800x800` 下载完成；追加 v2 版本行 `2000x900`、`content_key=NULL`；transfer 字节切到 v2；第二次 `service.requestCard({workId,pageKey:'p0'})`；读任务数、在盘文件数、第二任务目标路径实际字节。
- **红（探针根 `D:/tmp/b06-second-r9/isolated`）**：
  `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs` → 退出码 1
  `# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,"second":{"created":false,"reason":"local_complete"},"firstVersionId":1,"secondVersionId":2,"taskCount":1,"files":["画师甲/910 p0 画师甲.jpg|present=1"],"onDisk":["910 p0 画师甲.jpg"],"secondBytes":null}`
  `not ok 1 - Q3-1 / 721 / P 双无键换版：第二次请求不得 local_complete`（`expected: true / actual: false`）
  末行：`# tests 1 # pass 0 # fail 1`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/red-q3-1.tap.txt`）
- **绿（`B06_PROBE_ROOT=D:/program files/tools/codeg-YDP`）**：同命令加环境变量 → 退出码 0
  `# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,"second":{"created":true,"id":2},...,"taskCount":2,"files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"],"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"secondBytes":"q3-1-p-original-v2"}`
  `ok 1 - Q3-1 / 721 / P 双无键换版：第二次请求不得 local_complete`
  末行：`# tests 1 # pass 1 # fail 0`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/green-q3-1.tap.txt`）
- **判定：PASS**。红侧命中 `reason=local_complete`、`taskCount=1`、`secondBytes=null`；绿侧 `created=true`、独立任务 id=2、两文件在盘、第二文件字节＝v2。两侧均有本席实跑输出。

## 3 Q3-2 · seq 726（GM-207）

- **判什么**：GM-207 两个独立义务分别有判格。前段＝内容完全一致则共享已下载状态（等键跨站，借字节不借本卡路径）；后段＝不同版本分别管理（P 双无键换版后，旧内容在盘也不得把当前版报为已下载，预览／定位不得供旧档）。
- **反例怎么造**：后段＝`createWaterfallEnv` 播种 P 单页 v1＋v2 双无键，`libraryRepo.upsertFile` 只登记 v1 文件，读卡片、`previewFacts`、`revealTarget`；前段＝Y 与 P 写同一非空 `content_key`，只登记 Y 文件，读 P 卡片与预览／定位。
- **红（红根）**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs` → 退出码 1
  `# Q3_2A {"versions":[1,2],"oldBytesOnDisk":"q3-2-old-original","card":{"downloadState":"downloaded","present":1,"owned":1,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":"画师甲/910 p0 画师甲.jpg","reveal":"画师甲/910 p0 画师甲.jpg"}`
  `# Q3_2B {"sharedBytesOnDisk":"q3-2-shared","card":{"downloadState":"downloaded","present":1,"relPath":null},...}`
  `not ok 1 - Q3-2a / 726 GM-207 后段：P 双无键换版后旧档不得冒充当前版`；`ok 2 - Q3-2b`
  末行：`# tests 2 # pass 1 # fail 1`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/red-q3-2.tap.txt`）
- **绿（绿根）**：同命令加 `B06_PROBE_ROOT` → 退出码 0
  `# Q3_2A {"versions":[1,2],"oldBytesOnDisk":"q3-2-old-original","card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"reveal":null}`
  `# Q3_2B {"sharedBytesOnDisk":"q3-2-shared","card":{"downloadState":"downloaded","present":1,"relPath":null},"preview":"画师甲/302 画师甲.jpg","reveal":"画师甲/302 画师甲.jpg"}`
  `ok 1 - Q3-2a`、`ok 2 - Q3-2b`；末行：`# tests 2 # pass 2 # fail 0`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/green-q3-2.tap.txt`）
- **判定：PASS**。按清单要求分列两段：**后段**绿侧 `downloadState=not_downloaded`、`preview/reveal=null`（回到远端，不供旧档），红侧曾 `downloaded` 且预览/定位指向旧档；**前段**红绿两侧均 `downloaded` 共享、预览/定位借 Y 文件路径（`relPath=null` 不借本卡路径）。两义务各自成立，未合并成一条「共享」。

## 4 Q3-3 · seq 728（GM-279）

- **判什么**：旧无键任务仍在办（transfer 未返回、盘上尚无文件）时，新版本已准入并再次请求；队列去重不得按作品+页把新版并进旧任务（`task_exists`），必须建独立任务；两任务完成后各留一份字节。
- **反例怎么造**：`downloadIntegrationFixture`；transfer 用 `started`／`release` 两段 promise 卡住首任务；首任务进入 transfer 后追加 v2 版本行、切换 transfer 字节为 v2；第二次 `requestCard`；记录 `created` 与任务 id；放行后等两任务完成，读任务数与两文件字节。
- **红（红根）**：同命令 → 退出码 1
  `# Q3_3 {"first":1,"second":{"created":false,"reason":"task_exists","id":1},"firstVersionId":1,"secondVersionId":2}`
  `not ok 1 - Q3-3 / 728 / P 双无键在办：新版必须获得独立任务`；末行：`# tests 1 # pass 0 # fail 1`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/red-q3-3.tap.txt`）
- **绿（绿根）**：同命令加 `B06_PROBE_ROOT` → 退出码 0
  `# Q3_3 {"first":1,"second":{"created":true,"id":2},"firstVersionId":1,"secondVersionId":2}`
  `# Q3_3_AFTER {"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"bytesByPath":{"画师甲/910 p0 画师甲-1.jpg":"q3-3-p-original-v2","画师甲/910 p0 画师甲.jpg":"q3-3-p-original-v1"}}`
  `ok 1 - Q3-3`；末行：`# tests 1 # pass 1 # fail 0`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/green-q3-3.tap.txt`）
- **判定：PASS**。队列回执绿侧 `created=true`、`id=2`（独立任务，非 `task_exists` 并入）；两文件字节对账：`-1` 文件＝v2、原文件＝v1，各一份。

## 5 Q3-4 · seq 735（GM-287）

- **判什么**：已准入双无键新版后第二次请求，必须给出可数的交付结果：实际任务数 2、在盘文件数 2。只在功能报告写「不复制」不算证据。
- **反例怎么造**：`createAdmission(db).admitSourceRecord` 先准入 v1 `1800x800` 并下载完成；再准入 v2 `2000x900`（断言 `result === 'versioned'`）；第二次 `requestCard`；读 `repo.listTasks().length` 与画师目录文件名数。
- **红（红根）**：同命令 → 退出码 1
  `# Q3_4_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}`
  `# Q3_4 {"second":{"created":false,"reason":"local_complete"},"taskCount":1,"onDisk":["910 p0 画师甲.jpg"],"files":["画师甲/910 p0 画师甲.jpg|present=1"]}`
  `not ok 1`；末行：`# tests 1 # pass 0 # fail 1`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/red-q3-4.tap.txt`）
- **绿（绿根）**：同命令加 `B06_PROBE_ROOT` → 退出码 0
  `# Q3_4_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}`
  `# Q3_4 {"second":{"created":true,"id":2},"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"]}`
  `ok 1`；末行：`# tests 1 # pass 1 # fail 0`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/green-q3-4.tap.txt`）
- **判定：PASS**。实际数字：绿侧 `taskCount=2`、`onDisk.length=2`，红侧曾为 1/1 且 `reason=local_complete`。计数证据本席实跑，非报告自述。

## 6 Q3-5 · seq 736（GM-299）

- **判什么**：版本事实到文件字节的对账，三个消费者必须同源——卡片下载态、`previewFacts`、`revealTarget`。场景＝v1 已在盘、v2 已准入但未下载；三者不得把 v1 字节当作当前版。
- **反例怎么造**：`downloadIntegrationFixture` 下载 v1；`admitSourceRecord` 准入 v2 但不请求下载；用 `createWaterfallDomain` 读卡片、预览、定位；对预览／定位返回的路径实际读盘取字节，与 v1／v2 字节比对。
- **红（红根）**：同命令 → 退出码 1
  `# Q3_5_ADMIT {"result":"versioned",...,"versionIds":[2]}`
  `# Q3_5 {"card":{"downloadState":"downloaded","present":1,"owned":1,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":"画师甲/910 p0 画师甲.jpg","previewBytes":"q3-5-p-original-1800x800","reveal":"画师甲/910 p0 画师甲.jpg","revealBytes":"q3-5-p-original-1800x800","v1":"q3-5-p-original-1800x800","v2":"q3-5-p-original-2000x900"}`
  `not ok 1`；末行：`# tests 1 # pass 0 # fail 1`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/red-q3-5.tap.txt`）
- **绿（绿根）**：同命令加 `B06_PROBE_ROOT` → 退出码 0
  `# Q3_5 {"card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"previewBytes":null,"reveal":null,"revealBytes":null,"v1":"q3-5-p-original-1800x800","v2":"q3-5-p-original-2000x900"}`
  `ok 1`；末行：`# tests 1 # pass 1 # fail 0`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/green-q3-5.tap.txt`）
- **判定：PASS**。三消费者对账：卡片 `not_downloaded`；预览与定位均 `null`（回到远端），其路径无字节可取，不存在取 v1 字节的路径；红侧曾 `downloaded` 且预览/定位字节＝v1。未改动处（算点 `admitSourceRecord`＝`versioned`、落库、读面）与改动处同源，无两套判定。

## 7 Q3-6 · 公开面 recovery/stop

- **判什么**：生产域返回对象不得携带只有测试读者（TEST_ONLY）或零读者（ZERO_READER）的键。逐键核「对象级」使用，不以 `verify-readers.mjs` 的同名属性汇总为准。
- **反例怎么造**：`createWaterfallEnv` 装配 `createWaterfallDomain`、同库装配 `createDownloadDomain`；读两者返回对象键；在 `src/server/**` 按接收者名搜对象级生产读者（`waterfall.domain.recovery`＝`waterfallDomain|waterfall|domain` 接 `.recovery`；`download.domain.stop`＝`downloadDomain|download|domain` 接 `.stop`），在 `tests/**` 搜同一形态作为测试读者；逐键输出 `present／prodReaders／testReaders／verdict`。
- **红（红根）**：同命令 → 退出码 1
  `# Q3_6 {"verdict":[{"object":"waterfallDomain","key":"recovery","present":true,"prodReaders":0,"testReaders":2,"verdict":"TEST_ONLY/ZERO_READER"},{"object":"downloadDomain","key":"stop","present":true,"prodReaders":0,"testReaders":1,"verdict":"TEST_ONLY/ZERO_READER"}],"prodHits":[],"testHits":[...3 条...]}`
  `not ok 1 - Q3-6 / 公开面 / recovery 与 stop 不得只由测试消费`；末行：`# tests 1 # pass 0 # fail 1`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/red-q3-6.tap.txt`）
- **绿（绿根）**：同命令加 `B06_PROBE_ROOT` → 退出码 0
  `# Q3_6 {"verdict":[{"object":"waterfallDomain","key":"recovery","present":false,"prodReaders":0,"testReaders":1,"verdict":"ABSENT"},{"object":"downloadDomain","key":"stop","present":false,"prodReaders":0,"testReaders":0,"verdict":"ABSENT"}],"prodHits":[],"testHits":[{"file":"...tests\\unit\\waterfall\\756-recovery-fact-boundary.test.js","line":20,"object":"waterfallDomain","key":"recovery"}]}`
  `ok 1`；末行：`# tests 1 # pass 1 # fail 0`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/green-q3-6.tap.txt`）
- **判定：PASS**。逐键转录：`waterfallDomain.recovery`＝`present:false / prodReaders:0 / testReaders:1 / ABSENT`；`downloadDomain.stop`＝`present:false / prodReaders:0 / testReaders:0 / ABSENT`。两键均已不在返回对象上，红侧曾为 TEST_ONLY/ZERO_READER。附带复核：`src/server/waterfall/domain.js` 与 `src/server/download/domain.js` 返回面构造处无 `recovery`／`stop` 键名。

## 8 R14-1 · 功能完整（36 行逐行）

- **账目自洽**：`node D:/tmp/b06-m1/evidence-first-r31/ledger-cmp.cjs`（本席自写，r29 同口径：id/loc/ev/status/depends 五字段）实跑输出：
  `csv rows=36 fill rows=36` / `extra_fill=` / `FIELD_DIFF=0`
  即 `rows-b06-all.csv` 与 `artifacts/B06/fill.json` 逐行逐核心字段等（`note` 与 `plan` 为不同载体语义，不属本条自洽范围）。
- **loc 回读**：`node D:/tmp/b06-m1/evidence-first-r31/loc-check.cjs` 实跑输出 `loc segments checked=101 missing=0`——36 行全部 `loc` 路径段均存在于当前树。
- **逐行证据**：36 行涉及 **69 个唯一用例文件**（40 unit＋29 integration），本席全部实跑：
  - `node --test --test-reporter=tap <40 个 unit 文件>` → 退出码 0，`# tests 73 # pass 73 # fail 0`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/rows-unit.tap.txt`）
  - `node --test --test-reporter=tap <29 个 integration 文件>` → 退出码 0，`# tests 48 # pass 48 # fail 0`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/rows-integration.tap.txt`）
- **待依赖归属**：8 行 `待依赖`（708/717/718/724/732/733/738/739）均指向 `@B06-M2`，`depends` 与 `fill.json` 一致，依赖点写明（卡片载荷前端段、面板 UI、重下点击段），符合 `ledger/BATCH_PLAN.md` §6.1。

| seq | 状态 | depends | loc（回读） | ev（本席实跑） |
|---|---|---|---|---|
| 708 | 待依赖 | @B06-M2 | admission.js:19; service.js:172; routes.js:10 | 708-explicit-click-only（unit）＋708-card-payload（int）→ fail=0 |
| 709 | 已实现 | — | admission.js:19; service.js:179 | 709-cluster-single-member → fail=0 |
| 710 | 已实现 | — | service.js:84; admission.js:41 | 710-local-complete-skip（unit）＋710-local-complete-library-scan（int）→ fail=0 |
| 711 | 已实现 | — | service.js:158; repository.js:36;42;47 | 711-pixiv-page-unit → fail=0 |
| 712 | 已实现 | — | service.js:211;210 | 712-no-batch-download（unit）＋712-batch-route（int）→ fail=0 |
| 713 | 已实现 | — | runner.js:22;21 | 713-parallel-independent → fail=0 |
| 714 | 已实现 | — | runner.js:47;45 | 714-continuous-retry → fail=0 |
| 715 | 已实现 | — | runner.js:65;64 | 715-restart-resume → fail=0 |
| 716 | 已实现 | — | admission.js:22; writer.js:20 | 716-original-format＋728-content-key-algorithm（unit）→ fail=0 |
| 717 | 待依赖 | @B06-M2 | panel.js:20;24; read-model.js:8 | 717-panel-progress → fail=0 |
| 718 | 待依赖 | @B06-M2 | panel.js:22;23; repository.js:168 | 718-completed-history → fail=0 |
| 719 | 已实现 | — | library/removal.js:20; repository.js:155 | 719-remove-artist-terminates（unit）＋719-removal-terminates、719-crawl-terminates（int）→ fail=0 |
| 720 | 已实现 | — | size-admission.js:14; runner.js:47 | 720-obtained-size-admission → fail=0 |
| 721 | 已实现 | — | service.js:84;102;202 | 721-real-original-skip、721-latest-vs-attribution（unit）＋721-keyless-version-local-complete、710-local-complete-library-scan（int）→ fail=0 |
| 722 | 已实现 | — | admission.js:41; service.js:65; occupancy.js:8 | 722-no-automatic-corruption-handling → fail=0 |
| 723 | 已实现 | — | repository.js:82; service.js:200 | 723-single-valid-task（unit）＋723-duplicate-request-route（int）→ fail=0 |
| 724 | 待依赖 | @B06-M2 | routes.js:17; panel.js:29 | 724-single-progress-panel → fail=0 |
| 725 | 已实现 | — | runner.js:48;54; routes.js:5 | 725-auto-retry-only → fail=0 |
| 726 | 已实现 | — | occupancy.js:8; repository.js:84; writer.js:20; migrations/025:3 | 726-shared-content-status（unit）＋726-shared-status-deleted-own、726-shared-owned-unowned、726-keyless-share-status、736-versioned-current-file、736-keyless-version-current-file、710-local-complete-library-scan（int）→ fail=0 |
| 727 | 已实现 | — | routes.js:5; library/download-state.js:3; waterfall/filter.js:21 | 727-no-single-image-ignore → fail=0 |
| 728 | 已实现 | — | repository.js:82; version-identity.js:12; migrations/023:2 | 728-queue-dedupe、728-content-key-algorithm（unit）＋728-keyless-version-queue（int）→ fail=0 |
| 729 | 已实现 | — | runner.js:67; repository.js:162;141 | 729-restart-keeps-success → fail=0 |
| 730 | 已实现 | — | writer.js:20; repository.js:112 | 730-restart-from-scratch → fail=0 |
| 731 | 已实现 | — | runner.js:48;45 | 731-wait-network-recovery → fail=0 |
| 732 | 待依赖 | @B06-M2 | service.js:210; routes.js:10; read-model.js:8 | 732-background-progress → fail=0 |
| 733 | 待依赖 | @B06-M2 | panel.js:20;22; repository.js:168 | 733-panel-history-visible → fail=0 |
| 734 | 已实现 | — | repository.js:69; runner.js:47;45 | 734-queue-order-infinite-retry → fail=0 |
| 735 | 已实现 | — | admission.js:41; service.js:84 | 735-skip-without-copy（unit）＋710-local-complete-library-scan（int）→ fail=0 |
| 736 | 已实现 | — | library/download-state.js:3; waterfall/repository.js:111; web/waterfall/download-badge.js:8 | 736-per-card-status、736-download-state、736-danbooru-prefix-match、736-versioned-current-file、736-current-version-preview-only、736-deleted-preview-premise、736-keyless-current-file、736-selection-parity、736-keyless-version-current-file、736-tagged-y-name-rescan（int 10 文件）→ 全部 fail=0 |
| 737 | 已实现 | — | routes.js:5; runner.js:67;47 | 737-no-pause-resume-retry → fail=0 |
| 738 | 待依赖 | @B06-M2 | library/presence.js:27; routes.js:23; download-state.js:5; redownload.js:6 | 738-deleted-redownload、588-redownload-triggers（int）→ fail=0 |
| 739 | 待依赖 | @B06-M2 | panel.js:22; runner.js:67; repository.js:168 | 739-session-history → fail=0 |
| 1030 | 已实现 | — | download/naming.js:15; library/naming.js:31;139 | 1030-site-naming、1030-yandere-tags-naming（unit）＋1030-tags-chain-e2e、1030-selected-y-tags-chain（int）→ fail=0 |
| 1031 | 已实现 | — | runner.js:47;45; repository.js:141 | 1031-infinite-retry-no-pause → fail=0 |
| 1066 | 已实现 | — | source-selection.js:35;63; transfer.js:21; writer.js:29; size-admission.js:32; repository.js:117; migrations/026:3 | 1066-static-version-selection、1066-unknown-version-size、1066-streaming-transfer（unit）＋1066-pixiv-unknown-size、1066-alternate-size-binding、1066-fallback-path-collision、1066-fallback-occupied-library（int）→ fail=0 |
| 1070 | 已实现 | — | runner.js:67;47; repository.js:162 | 1070-unfinished-resume → fail=0 |

- **判定：PASS**。36 行状态、`depends`、证据命令三者自洽；69 个用例文件本席实跑 121 用例 0 fail；loc 101 段回读全部存在。散文、施工声明、`fill.json` 自报均未作为证据。

## 9 R14-2 · I1 改动完备性

- **命令**：`node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t14.md`（本席实跑，与 r29 同脚本同口径，申报面为 t14）
- **实际输出**：
  ```
  actual=120 declared=120 undeclared=0 extra_declared=0 size_mismatch=0 uncovered_hunks=0 no_iso=2
  NO_ISO artifacts/B06/fill.json
  NO_ISO artifacts/B06/m1/rows-b06-all.csv
  RESULT: PASS
  ```
- **核对**：申报改动清单 120 项 == 自 `candidate-end.json` 以来候选面（`src/**`、`tests/**`、两个账目文件）实际字节差异集 120 项；未申报文件 0、申报而未改 0、申报字节数不符 0、申报行段未覆盖 0。`no_iso=2` 仅指两个账目数据文件无「隔离字节快照」，属记账载体，非产品代码，不构成缺报。
- **判定：PASS**。

## 10 R14-3 · I2 原 FAIL 项红→绿复现

本席自跑。探针型 Q3-1／Q3-3 已在 §2／§4 给红绿两侧；用例型各项以当前树实跑为绿（下表命令均为本席实跑，输出摘录）。

| 项 | 命令（本席实跑） | 输出 |
|---|---|---|
| A1 | `B06_AUDIT_TMP=<tmp> node --test --test-reporter=tap D:/tmp/b06-m1/review-r14/replay-A1.mjs` | **FAIL**：`not ok 1 - A1 file open fault settles and retries on original task`；`Cannot read properties of undefined (reading 'id')` @ `replay-A1.mjs:75:41`；`# tests 1 # pass 0 # fail 1` |
| A2 | 同目录 `replay-A2.mjs` | `# tests 4 # pass 4 # fail 0` |
| A3 | `tests/integration/download/726-cross-site-shared-status.test.js` | 含于 §10 批量 17 文件：`# tests 44 # pass 44 # fail 0` |
| A4 | `588-redownload-triggers.test.js`＋`738-deleted-redownload.test.js` | 同上批量，fail=0 |
| A5 | `712-batch-route.test.js` | 同上批量，fail=0 |
| K1 | `728-queue-content-identity.test.js` | 同上批量，fail=0 |
| K2 | `tests/unit/waterfall/726-badge-source-split.test.js` | 同上批量，fail=0 |
| K3 | `668-display-source-authority.test.js`＋`726-display-row-single-point.test.js` | 同上批量，fail=0 |
| K4 | `696-own-original-reveal.test.js`＋`736-versioned-current-file.test.js` | 同上批量，fail=0 |
| K5 | `tests/unit/waterfall/state-holder-registry.test.js` | 同上批量，fail=0 |
| N1 | `726-version-in-flight-coexist.test.js` | 同上批量，fail=0 |
| N2 | `710-local-complete-skip.test.js`＋`735-skip-without-copy.test.js` | 同上批量，fail=0 |
| N3 | `736-versioned-current-file.test.js` | 同上批量，fail=0 |
| R4-1 | `726-same-path-version-boundary.test.js` | 同上批量，fail=0 |
| R4-2 | `tests/unit/waterfall/external-links.test.js`＋`tests/integration/waterfall/external-links.test.js` | 同上批量，fail=0 |
| R4-3 | `rg -n "WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)" src tests` | 12 行全在 `src/server/platform/ui-pref-catalog.js:8,10,12,13,16,18,20,21,37,42,55,59`；无第二处 |
| r8 696 | `B06_PROBE_ROOT=<工作树> node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs` | `# tests 1 # pass 1 # fail 0` exit=0 |
| r8 共灭 | `node --test --test-reporter=tap D:/tmp/b06-m1/review-r29/boundaries-worktree.mjs` | `# tests 1 # pass 1 # fail 0` exit=0 |

- **批量实跑**：17 个用例文件 → 退出码 0，`# tests 44 # pass 44 # fail 0`（TAP 存 `D:/tmp/b06-m1/evidence-first-r31/i2-rest.tap.txt`）。
- **A1 归因（本席实测）**：A1 探针 `const { task } = svc.controls.request(request({originalSize:40000000}));` 未 `await`。T14 整改把 `tests/unit/download/_fixture.js:101` 的 `controls.request` 改为 `(input) => service.requestCard(cardOf(normalizeUnit(input)))`，而 `service.requestCard` 是 `async`（`src/server/download/service.js:196`），故返回 Promise；同步解构 `{task}` 得 `undefined`，`:75` 读 `task.id` 抛错。
  本席实测返回形态：`RETURN=["created","task"] created=true taskKeys=id,...`（`D:/tmp/b06-m1/evidence-first-r31/probe-return-shape.mjs`）。
  本席把 A1 探针唯一改为 `await svc.controls.request(...)` 后实跑：`ok 1 - A1 file open fault settles and retries on original task`，`# tests 1 # pass 1 # fail 0`（TAP 存 `i2-A1-await.tap.txt`）。即生产行为（ENOENT→failed→重试→completed、2 次 transfer）未回归，失效点是探针未适配夹具由同步改 async 的契约。
- **判定：FAIL（1 项）**。按清单 §3.3「任一项自己跑不出绿 → FAIL」，A1 原探针本席跑不出绿。归因：T14 整改把夹具 `controls.request` 契约由同步改为 async（转调生产 `requestCard`），审核侧 A1 探针未同步 `await`；适配后绿证明生产功能未回归。其余 A2—A5、K1—K5、N1—N3、R4-1—R4-3、r8 两项均本席自跑绿。

## 11 R14-4 · I3 消费端反证

- **直接 import／调用面核对**（本席 `rg` 实跑）：
  - `rg -n "completeUnit|validateUnit|localComplete|admitDownload" tests/unit/download/_fixture.js tests/integration/download/_fixture.js` → **零命中**（exit 1）。申报 §2 所述两份夹具副本已删除。
  - `rg -n "createDownloadService|createDownloadRunner" src tests` → 零命中。旧工厂名无消费方。
  - `rg -n "service\.request\b|\.request\(" src/server/download src/server/wiring src/server/main.js` → 零命中。生产侧无对已摘除公开键 `request` 的调用。
  - `rg -n "freeNameOf" src tests` → 唯一实现 `src/server/download/occupancy.js:8`；两个生产读者 `worker.js:6/10`、`service.js:11/54`；测试侧仅 `726-occupancy-single-authority.test.mjs` 源码文本断言。
  - `rg -n "isStopped|\benabled\b|let start" src/server/download` → 仅 `runner.js:17 let started = false`（闭包内启动标志，非模块级可变状态、非测试开关）。
  - 新增模块 importer 全部经导出面（`from './occupancy.js'`、`from './worker.js'`、`from './directory.js'`、`from './page-dates.js'`、`from './version-identity.js'` 等），无深引用内部路径、无读写对方内部字段。
- **仓库内消费方实跑**：69 个唯一用例文件 121 用例 0 fail（§8），即 `_fixture.js` 与全部改动模块的仓库内直接消费方断言无破。
- **跨层对账（算点／落库／事件／读面）**：
  - 算点：`admitDownload` 唯一定义 `src/server/download/admission.js:16`；生产调用 `service.js:172`；测试侧仅纯规则负例直接调（708/716/1030），不再由夹具模拟准入。
  - 内容身份：`sameContent`／`sameVersion` 单点 `version-identity.js:8/12`，由 `service.js:91/96` 与 `repository.js:85` 消费。
  - 内容键规范化：`service.js:19`（`trim().toLowerCase()`）单点；哈希算法单点 `library/content-key.js:9/13`，`scanner.js:48`、`service.js:73`、`writer.js:24` 消费。
  - 读面：`read-model.js:5` 单点，`domain.js:41/88/89` 装配，`routes.js:18/23` 消费 `service.panel()`／`service.history()`。
- **判定：PASS**。改动文件的仓库内直接 import／调用方无残留旧名、无旁路键、无第二套算点；跨层对账单点成立。外部 A1 探针的适配缺口已在 §10 记为 I2 FAIL，不重复计。

## 12 R14-5 · I4 联动反证

**判什么**：本轮改动生效后，未改动路径在同一业务事实上的判定必须与改动处一致；两套判定即 FAIL。重点：内容键、等键跨站共享状态、展示行选择、下载态、本地文件定位（预览／定位／重下三处同源）。

**本席实跑的删除自检（T14 整改核心）**：

1. 复制当前工作树 `src`（338 文件）与 `tests`（508 文件）到 `D:/tmp/b06-m1/evidence-first-r31/mutation-r31`，共 846 文件，与工作树一致。
2. 唯一差异：在 `src/server/download/service.js` 的 `function localCompleteOf(unit) {` 后插入 `return false;`。
   - 工作树 SHA256=`29EB43D24ED236B2AEB6950E017852C4DA1BA357323C8F7E6634B7F58EDC5ACC`
   - 变异副本 SHA256=`D7CBF0B615642CE01AE27ACC0B941894FFA1D2911963F93CC3C242963BFA909E`
   - 注入点回读：`service.js:85 return false;`（`localCompleteOf` 首行）。
3. 在变异副本跑 710／721（两文件）／722／735 单元套件（本席实跑）：
   ```
   # tests 8
   # pass 3
   # fail 5
   ```
   失败项：`710 本地同作品同页完整文件存在则跳过建任务`、`721 目标路径已有真实原始文件（未登记索引）时跳过建任务`、`722 损坏本地原图不被自动检测/重下/修复`、`735 目标路径已有完整文件时跳过，不重下、不复制、不替换`、`735 内容完全一致的本地文件在别处时跳过，不在目标路径复制一份`（TAP 存 `i4-mutation.tap.txt`）。
4. 工作树 `service.js` SHA 未变（`29EB…5ACC`），同批用例实跑 `# tests 8 # pass 8 # fail 0`（TAP 存 `i4-restored.tap.txt`）。

**判读**：T14 整改后，本地完成相关单元用例真实消费生产 `localCompleteOf`——打断生产判定，单元转红（5 fail）；恢复后转绿。r29 §12 的 FAIL（打断生产后单元 88/88 不破、第二套判定在夹具）已闭环。未改动路径（单元用例）与改动处（生产 `localCompleteOf`）在同一业务事实「本地完成」上判定一致，无两套判定。

**联动覆盖面**：Q3-2 前后段（等键跨站共享／不同版本分别管理）、Q3-5（卡片下载态／预览／定位三消费者字节对账）、§10 批量中的 726 系列与 736 系列均本席实跑绿，未改动路径与改动处判定一致。

**判定：PASS**。

## 13 R14-6 · 模块化四子条逐模块

**依赖接口不依赖实现**：`service.js`／`worker.js` → `occupancy.js` → `naming.js`、`service.js` → `source-selection.js`／`version-identity.js`／`admission.js`，单向；消费方只认导出函数签名（§11 importer 核对），无深引用内部路径、无读写对方内部字段。

**单一职责（逐模块回答「移走该问题，哪些输出一起失效」）**：

| 模块 | 承载的问题 | 移走后共灭的输出 | 判定 |
|---|---|---|---|
| `src/server/download/naming.js` | 纯命名文法（`downloadFileName`／`withExtension`／`withFreeName`／`extensionOfUrl`） | 全部导出一起失效；文件内零 `node:fs`、零仓储读取 | PASS |
| `src/server/download/occupancy.js` | 动态目录占用查询（`freeNameOf`） | `service.js` 准入路径与 `worker.js` 替代版回落两处输出一起失效 | PASS |
| `src/server/download/source-selection.js` | 选版（`selectDownloadVersion`） | 选版结果一起失效；`service.js` 的 `selected` 一起失效 | PASS |
| `src/server/download/version-identity.js` | 版本／内容身份（`sameContent`／`sameVersion`） | 两个导出一起失效；`service.js` 本地完成与 `repository.js` 去重两处输出一起失效 | PASS |
| `src/server/download/card-resolver.js` | 卡片身份解析（`createCardResolver`） | 卡片→版本单位解析输出一起失效；`domain.js` 装配随之失效 | PASS |
| `src/server/download/admission.js` | 唯一准入算点（`admitDownload`） | `decision`（created/skip 语义）一起失效；`service.js` 建任务随之失效 | PASS |
| `src/server/download/service.js` | 下载请求编排（校验→选版→去重→本地完成→建任务）＋`abortForArtist` | 返回面 `requestCard`／`abortForArtist` 一起失效 | PASS |
| `src/server/download/worker.js` | 单任务取件执行（transfer→sink→verify→commit） | `start`/`wake` 与落盘输出一起失效 | PASS |
| `src/server/download/runner.js` | 重试调度与启动恢复 | `start`/`wake` 与重试输出一起失效 | PASS |
| `src/server/download/repository.js` | 下载任务行落库（`createDownloadRepository`） | 全部仓储方法一起失效；`service.js`／`worker.js`／`runner.js` 的消费随之失效 | PASS |
| `src/server/download/domain.js` | 下载域组合装配（`createDownloadDomain`） | 装配输出（service/worker/repo/panel/history）一起失效 | PASS |
| `src/server/library/directory.js` | 子目录列举（`listSubdirs`） | 唯一导出一起失效；`scanner.js`／`renamer.js` 的目录发现随之失效 | PASS |
| `src/server/library/scanner.js` | 图库扫描（`createScanner`） | 扫描入库输出一起失效 | PASS |
| `src/server/library/renamer.js` | 图库改名（`createRenamer`） | 改名输出一起失效 | PASS |
| `src/server/library/naming.js` | 图库文件命名（扩展名回写等） | 命名导出一起失效；`renamer.js`／`scanner.js` 消费随之失效 | PASS |
| `src/server/waterfall/page-dates.js` | 页日期事实（`createPageDates`） | 日期输出一起失效；`waterfall/domain.js` 装配随之失效 | PASS |
| `src/server/waterfall/page-identity.js` | 页身份（`createPageIdentity`） | 身份输出一起失效 | PASS |
| `src/server/platform/works/versions.js` | 版本行事实（`latestVersionRows`／`versionFacts`／`createVersions`） | 三导出同属「版本行→最新/事实」一个问题，一起失效 | PASS |

**组合优先**：`rg -n "\bextends\b" src/server/download src/server/library src/server/waterfall src/server/platform/works` → 唯一命中 `src/server/library/rename-undo.js:6 class UndoFailure extends Error`。经 I1 基线核对：该文件在 `candidate-end.json` 中且字节 2022 未变，属**存量未改**（存量整改已在 `ledger/legacy-remediation-build-closeout.md` 收口），**非本轮新增**。本轮候选零新增 `extends`；复用一律函数注入（`createDownloadDomain({…})`、`createDownloadUnitService({…})`）。

**状态纪律**：`rg -n "@state-holder" src` 命中 4 处——`main.js:52`、`rotation-model.js:15`、`artist-focus.js:4`、`tag-cn.js:8`。`node tools/export-contract.mjs --out <tmp>`（本席实跑，输出存临时目录未写工作区）输出 `SNAPSHOT modules=306 seq=74/30 missing=2 state=4`，快照 `stateHolders` 4 条与代码登记逐条一致；`download/`、`library/`、`waterfall/` 新增模块无未登记模块级可变状态（`runner.js:17 let started` 为闭包内启动标志，非模块级）。`missing seq: 124,125` 为工具既有登记缺口，非本轮新增。

**单文件上限**：`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and 后缀在钩子清单内 }` → `CODE_COUNT=0`（本席实跑）。

**判定：PASS**。产品侧四子条成立；存量 `extends` 非本轮新增，不阻断。

## 14 R14-7 · 根因归并

**本轮全部 FAIL**：仅 §10 一项——I2 的 A1 探针跑不出绿。

**归并（按「缺哪一个唯一权威」核对）**：A1 的 FAIL **不属「缺唯一权威」**。其唯一根因是：T14 整改把 `tests/unit/download/_fixture.js` 的 `controls.request` 由同步直返任务，改为转调 async 生产入口 `service.requestCard`（`_fixture.js:101`），夹具请求面由此同步→异步；审核侧 A1 探针（`replay-A1.mjs:73`）按旧同步契约解构 `{task}` 未 `await`，断言破。同一事实的另一面：生产 `service.requestCard`（`service.js:196`）仍是唯一权威，A1 所断言的生产行为（ENOENT→failed→重试→completed、2 次 transfer）经适配版探针实测仍成立（§10）。

**本次整改修的是根因还是症状（删除自检）**：
- T14 整改针对的是 r29 的根因「测试夹具复制生产准入／本地完成判定，形成第二权威」。本席 §12 删除自检实测：删除夹具副本、改走生产 `requestCard` 后，打断生产 `localCompleteOf`，单元用例转红（5 fail）、恢复转绿——第二权威已消除，r29 根因**已修（根因）**。
- A1 探针失效是该整改引入的**契约副作用**（夹具请求面异步化），非未修根因；删去该副作用不需要改动生产或夹具的权威实现，只需消费方（审核探针）适配 `await`。

**受影响 seq 与实测 `文件:行`**：无产品 seq 受影响；影响面为审核侧探针 `D:/tmp/b06-m1/review-r14/replay-A1.mjs:73`（未 `await`）与夹具 `tests/unit/download/_fixture.js:101`（`controls.request` 转调 async `requestCard`）。

**本级结论**：仅交事实层，不含改法。**判定：PASS**（归并完成：本轮唯一 FAIL 归为「夹具请求面异步化→审核探针未适配」，非缺唯一权威；r29 根因已闭环）。

## 15 R14-8 · 禁止补丁套补丁／禁止无主判定

**同一业务事实是否仍有两份权威实现：否。**

| 事实 | 权威实现 | 是否仍有第二权威 |
|---|---|---|
| 请求准入编排（校验→选版→去重→本地完成→建任务） | `src/server/download/service.js:153-191`（`request`，经 `requestCard` 调用） | 否。两份夹具的 `completeUnit`／`validateUnit` 副本已删除（§11 rg 零命中），`controls.request` 统一转调 `service.requestCard` |
| 本地完成判定 | `src/server/download/service.js:84-105`（`localCompleteOf`） | 否。§12 删除自检：打断生产判定，单元转红，无第二套 |
| 内容键规范化 | `src/server/download/service.js:19`（`trim().toLowerCase()`） | 否。夹具不再内联复制（§11 零命中） |
| 目标路径占用 | `src/server/download/occupancy.js:8`（`freeNameOf` 唯一权威） | 否。双生产读者 `service.js`／`worker.js` 共用唯一实现 |

**申报文本与代码一致性**：本次申报（`report-b06-m1-fix-t14.md`）§2 称两份夹具「删除 `completeUnit`／`validateUnit` 及内联本地完成／选版／占用逻辑，`controls.request` 统一为 `service.requestCard(...)`」。本席 §11 实测 `rg` 零命中、§12 删除自检转红，与申报一致（与 r29 对 t13 申报「文本与代码不符」的判定不同，t14 申报与代码相符）。

**零调用公开面／不可达分支／为「以后可能」的回退**：
- `node tools/verify-readers.mjs`（本席实跑）末行 `PASS ZERO-READER keys=1366`（与申报 §5.3 一致）。4 条 `TEST_ONLY createStreamHandlers.*` 为 `src/web/shell/stream-wiring.js` 存量观察，非本轮新增，不阻断本条主结论。
- 新增模块导出面全部有消费方（§11 importer 核对）；未发现新增零调用公开面、不可达分支或为未来情形的回退。

**判定：PASS**。

## 16 汇总与结论

| # | 判据 | 判定 | 一句话依据 |
|---|---|---|---|
| 1 | Q3-1（721） | PASS | 红 1/0/1、绿 1/1/0；独立任务、两文件、第二文件字节＝v2 |
| 2 | Q3-2（726） | PASS | 红 2/1/1、绿 2/2/0；前段共享、后段分别管理分列 |
| 3 | Q3-3（728） | PASS | 红 1/0/1、绿 1/1/0；`created=true`、两任务、两文件各 v1／v2 |
| 4 | Q3-4（735） | PASS | 红 1/0/1、绿 1/1/0；`taskCount=2`、`onDisk.length=2` |
| 5 | Q3-5（736） | PASS | 红 1/0/1、绿 1/1/0；卡片 `not_downloaded`、预览/定位空、不取 v1 字节 |
| 6 | Q3-6（公开面） | PASS | 红 1/0/1、绿 1/1/0；`recovery`/`stop` 均 ABSENT |
| 7 | R14-1（36 行） | PASS | FIELD_DIFF=0、101 loc 段全在、69 文件 121 用例 0 fail |
| 8 | R14-2（I1） | PASS | 申报 120 == 实际差异 120，undeclared/extra/uncovered=0 |
| 9 | R14-3（I2） | **FAIL** | A1 原探针未 await 夹具 async 契约跑不出绿；适配后绿，其余 18 项全绿 |
| 10 | R14-4（I3） | PASS | 夹具副本零命中、生产消费面无旁路、跨层算点/读面单点 |
| 11 | R14-5（I4） | PASS | 受控变异打断 `localCompleteOf`：单元转红 5、恢复转绿 8 |
| 12 | R14-6（模块化） | PASS | 逐模块共灭成立；零新增 extends；@state-holder 4 处与快照一致；CODE_COUNT=0 |
| 13 | R14-7（根因归并） | PASS | 唯一 FAIL 归为夹具请求面异步化→探针未适配；r29 根因已闭环 |
| 14 | R14-8（补丁套补丁／无主） | PASS | 单一权威、申报与代码相符、ZERO-READER PASS |

**合计：PASS 13 / FAIL 1。** 唯一 FAIL（I2-A1）不属产品功能回归，亦不属缺唯一权威：T14 整改把测试夹具 `controls.request` 由同步改为转调 async 生产入口，审核侧 A1 探针未 `await` 旧同步契约而失效；适配 `await` 后同一断言绿，生产行为未回归。该 FAIL 指向审核侧探针适配缺口，按清单 §3.3「任一项自己跑不出绿 → FAIL」如实记。

B06_M1_BUILD_REVIEW_FIRST_R31: PASS 13 / FAIL 1
