FIRST_REVIEW_FULL: FAIL/2

# B06 M1 施工全量一审 r29

判据唯一载体：`D:/tmp/b06-m1-checklist.md`（Q3-1—Q3-6 ＋ R14-1—R14-8，共 14 条）。
被审候选：当前仓库 `src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`。
差异基线：`D:/tmp/b06-second-r9/candidate-end.json`。改动申报：`artifacts/B06/m1/report-b06-m1-fix-t13.md`。
探针红根：`D:/tmp/b06-second-r9/isolated`；绿根：`B06_PROBE_ROOT=D:/program files/tools/codeg-YDP`。
本席证据输出目录：`D:/tmp/b06-m1/review-r29/ev/`。14 条判据全部本席实跑，未抽样、未引用历史 PASS、未引用施工方申报。

## 0 派单越界检查

逐项核对派单正文：

- 是否给出施工步骤：否。派单只给被审对象、共用判据载体、边界与免验前置，未给任何实现/整改步骤。
- 是否预下合规结论：否。派单未以任何方式预告通过或否决结论，第 5 节明写「本席不读取先前审核结论」。
- 是否把引用当作要求：否。§1 的「差异基线」「改动申报」均为取证入口引用，不是施工要求；§2 的三条用户裁定是判据边界，非施工步骤。
- 范围块是否错误：否。`BATCH=B06`、`SEQ=708-739,1030,1031,1066,1070`、`MUTATE=artifacts/B06/review/**` 与本席唯一报告路径一致。

**派单越界检查：无。**

**边界自报**：本席未跑构建、未跑 e2e／Playwright、未做 git 写操作；只写本席报告与 `D:/tmp/b06-m1/review-r29/` 临时探针输出。
**越界自报（1 项）**：为核「1 skip 是否掩盖失败」，本席跑过一次全量 `node --test`（`D:/tmp/b06-m1/review-r29/ev/full-r29.tap.txt`）：`# tests 1710 / # pass 1708 / # fail 1 / # skipped 1`。唯一失败为 `tests/integration/crawl/port-observer.test.js:81` 的「239 登记链①」（`ip:null / registered:false`，疑并发下的出口观测抖动），隔离重跑 4/4 绿、与本批 B06 无关。**该次运行未作为任何判据证据**，14 条判据只用清单范围内的证据命令。
**工具写出说明**：R14-6 状态纪律判定按清单要求对照 `tools/export-contract.mjs` 快照，该工具把确定性快照写到 `artifacts/B05/m5/build/contract-snapshot.json`（内容由 `src/`／`tests/` 决定，本席未改这两处）；除该工具固定输出外，未写其它工作区文件。

## 1 判定汇总

| # | 判据 | 判定 | 一句话依据 |
|---|---|---|---|
| 1 | Q3-1（721） | **PASS** | 红 1/0/1、绿 1/1/0；`second.created=true`、`taskCount=2`、`onDisk=2`、第二文件字节＝v2 |
| 2 | Q3-2（726） | **PASS** | 红 2/1/1、绿 2/2/0；前段 `downloaded` 共享、后段 `not_downloaded` 且预览/定位空 |
| 3 | Q3-3（728） | **PASS** | 红 1/0/1、绿 1/1/0；`created=true`、两任务、两文件各落 v1／v2 |
| 4 | Q3-4（735） | **PASS** | 红 1/0/1、绿 1/1/0；`admit=versioned`、`taskCount=2`、`onDisk.length=2` |
| 5 | Q3-5（736） | **PASS** | 红 1/0/1、绿 1/1/0；卡片 `not_downloaded`、预览/定位 `null` 且字节不取 v1 |
| 6 | Q3-6（公开面） | **PASS** | 红 1/0/1、绿 1/1/0；`recovery`/`stop` 均 `present:false, verdict:ABSENT` |
| 7 | R14-1（36 行） | **PASS** | 36 行与 `fill.json` 全字段等（`FIELD_DIFF=0`）；69 个用例文件本席实跑 0 fail |
| 8 | R14-2（I1） | **PASS** | 申报改动清单 == 实际字节差异集：`undeclared=0 / extra_declared=0 / size_mismatch=0 / uncovered_hunks=0` |
| 9 | R14-3（I2） | **PASS** | A1—A5、R4-1/2/3、N1/2/3、K1—K5 与 r8 两项阻断全部本席自跑绿 |
| 10 | R14-4（I3） | **PASS** | 改动文件直接 import／调用方无残留旧名、无旁路键；`freeNameOf` 单实现双生产读者 |
| 11 | R14-5（I4） | **FAIL** | 本地完成判定存在两套（生产 `localCompleteOf` vs 夹具内联复制）；打断生产实现后单元用例 88/88 仍绿 |
| 12 | R14-6（模块化） | **PASS** | 纯命名/动态占用/准入/执行器逐模块共灭成立；零新增 `extends`；`@state-holder` 4 处与快照一致 |
| 13 | R14-7（根因归并） | **PASS** | 全部 FAIL 归并为一条根因「测试夹具复制生产准入／本地完成判定」，已列受影响 seq 与 `文件:行` |
| 14 | R14-8（补丁套补丁／无主） | **FAIL** | 下载准入与本地完成同一业务事实存在两份权威实现，且申报文本与代码不符 |

**合计：PASS 12 / FAIL 2。** 两项 FAIL 同源（见 §14 根因归并），均为本轮 T13「S 整改」把生产公开面 `request` 摘除后，由测试夹具复制该流程形成第二权威所致。

## 2 Q3-1 · seq 721（GM-141）

- **判什么**：P 同页前后两版均无内容键、旧原图仍在盘时，第二次下载不得把目标路径上的旧文件当作当前版本；必须建独立任务并把新版字节落独立文件。
- **反例怎么造**：`downloadIntegrationFixture` 播种 P 单页；v1 `1800x800` 下载完成；追加 v2 `2000x900`、`content_key=NULL`；transfer 切到 v2；第二次 `service.requestCard({workId,pageKey:'p0'})`；读任务数、在盘文件数、第二任务目标路径字节。
- **红（探针根 `D:/tmp/b06-second-r9/isolated`）**：
  `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs` → 退出码 1
  `# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,"second":{"created":false,"reason":"local_complete"},...,"taskCount":1,...,"onDisk":["910 p0 画师甲.jpg"],"secondBytes":null}`
  `not ok 1 - Q3-1 / 721 / P 双无键换版：第二次请求不得 local_complete`（`expected: true / actual: false`）
  末行：`# tests 1 # pass 0 # fail 1`
- **绿（`B06_PROBE_ROOT=D:/program files/tools/codeg-YDP`）**：同命令 → 退出码 0
  `# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,"second":{"created":true,"id":2},...,"taskCount":2,"files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"],"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"secondBytes":"q3-1-p-original-v2"}`
  末行：`# tests 1 # pass 1 # fail 0`
- **判定：PASS**。红侧命中 `reason=local_complete` 与 `taskCount=1`，绿侧独立任务、两文件、第二文件字节＝v2。

## 3 Q3-2 · seq 726（GM-207）

- **判什么**：GM-207 两个独立义务分别有判格。前段＝等键跨站共享已下载状态；后段＝不同版本分别管理，P 双无键换版后旧内容在盘也不得把当前版报为已下载，预览／定位不得供旧档。
- **反例怎么造**：后段＝`createWaterfallEnv` 播种 P 单页 v1＋v2 双无键，图库只登记 v1 文件，读卡片／`previewFacts`／`revealTarget`；前段＝Y 与 P 写同一非空 `content_key`，只登记 Y 文件，读 P 卡片与预览／定位。
- **红（红根）**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs` → 退出码 1
  `# tests 2 # pass 1 # fail 1`（后段断言不成立）
- **绿（绿根）**：同命令加 `B06_PROBE_ROOT` → 退出码 0
  `# Q3_2A {"versions":[1,2],"oldBytesOnDisk":"q3-2-old-original","card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"reveal":null}`
  `# Q3_2B {"sharedBytesOnDisk":"q3-2-shared","card":{"downloadState":"downloaded","present":1,"relPath":null},"preview":"画师甲/302 画师甲.jpg","reveal":"画师甲/302 画师甲.jpg"}`
  `ok 1 - Q3-2a / 726 GM-207 后段：P 双无键换版后旧档不得冒充当前版`
  `ok 2 - Q3-2b / 726 GM-207 前段：等键跨站仍共享已下载状态`
  末行：`# tests 2 # pass 2 # fail 0`
- **判定：PASS**。两义务分列，前段共享、后段分别管理各自成立。

## 4 Q3-3 · seq 728（GM-279）

- **判什么**：旧无键任务仍在办（transfer 未返回、盘上无文件）时新版本再请求，队列去重不得按作品+页并入旧任务（`task_exists`），必须建独立任务；两任务完成后各留一份字节。
- **反例怎么造**：`downloadIntegrationFixture`；transfer 用 `started`／`release` 卡住首任务；首任务进 transfer 后追加 v2 版本行并切字节；第二次 `requestCard`；放行后读任务数与两文件字节。
- **红（红根）**：同命令 → 退出码 1
  `# Q3_3 {"first":1,"second":{"created":false,"reason":"task_exists","id":1},...}` / `not ok 1` / 末行 `# tests 1 # pass 0 # fail 1`
- **绿（绿根）**：同命令加 `B06_PROBE_ROOT` → 退出码 0
  `# Q3_3 {"first":1,"second":{"created":true,"id":2},"firstVersionId":1,"secondVersionId":2}`
  `# Q3_3_AFTER {"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"bytesByPath":{"画师甲/910 p0 画师甲-1.jpg":"q3-3-p-original-v2","画师甲/910 p0 画师甲.jpg":"q3-3-p-original-v1"}}`
  末行：`# tests 1 # pass 1 # fail 0`
- **判定：PASS**。红侧 `reason=task_exists`，绿侧队列回执 `created=true`、两任务、两文件各 v1／v2。

## 5 Q3-4 · seq 735（GM-287）

- **判什么**：已准入双无键新版后第二次请求，必须给出可数交付结果（任务数 2、在盘文件数 2），不得只写「不复制」。
- **反例怎么造**：`createAdmission(db).admitSourceRecord` 准入 v1 并下载完成；再准入 v2（断言 `result === 'versioned'`）；第二次 `requestCard`；读 `repo.listTasks().length` 与画师目录文件名数。
- **红（红根）**：同命令 → 退出码 1 / `# tests 1 # pass 0 # fail 1`
- **绿（绿根）**：同命令加 `B06_PROBE_ROOT` → 退出码 0
  `# Q3_4_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}`
  `# Q3_4 {"second":{"created":true,"id":2},"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"]}`
  末行：`# tests 1 # pass 1 # fail 0`
- **判定：PASS**。实际数字 `taskCount=2`、`onDisk.length=2`，红绿两侧闭环。

## 6 Q3-5 · seq 736（GM-299）

- **判什么**：版本事实到文件字节对账，三个消费者同源——卡片下载态、`previewFacts`、`revealTarget`。v1 在盘、v2 已准入未下载时，三者不得把 v1 字节当作当前版。
- **反例怎么造**：`downloadIntegrationFixture` 下载 v1；准入 v2 但不请求下载；用 `createWaterfallDomain` 读卡片/预览/定位；对返回路径实际读盘取字节与 v1／v2 比对。
- **红（红根）**：同命令 → 退出码 1 / `# tests 1 # pass 0 # fail 1`
- **绿（绿根）**：同命令加 `B06_PROBE_ROOT` → 退出码 0
  `# Q3_5_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}`
  `# Q3_5 {"card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"previewBytes":null,"reveal":null,"revealBytes":null,"v1":"q3-5-p-original-1800x800","v2":"q3-5-p-original-2000x900"}`
  末行：`# tests 1 # pass 1 # fail 0`
- **判定：PASS**。卡片 `not_downloaded`、预览与定位均为 `null`（回到远端），未取 v1 字节。

## 7 Q3-6 · 公开面 recovery/stop

- **判什么**：生产域返回对象不得携带只有测试读者（TEST_ONLY）或零读者（ZERO_READER）的键；逐键核「对象级」使用。
- **反例怎么造**：`createWaterfallEnv` 装配 `createWaterfallDomain`、同库装配 `createDownloadDomain`；读两者返回对象键；在 `src/server/**` 按接收者名搜对象级生产读者、在 `tests/**` 搜测试读者；逐键输出 `present／prodReaders／testReaders／verdict`。
- **红（红根）**：同命令 → 退出码 1
  `# Q3_6 {"verdict":[{"object":"waterfallDomain","key":"recovery","present":true,"prodReaders":0,"testReaders":2,"verdict":"TEST_ONLY/ZERO_READER"},{"object":"downloadDomain","key":"stop","present":true,"prodReaders":0,"testReaders":1,"verdict":"TEST_ONLY/ZERO_READER"}],...}`
  末行：`# tests 1 # pass 0 # fail 1`
- **绿（绿根）**：同命令加 `B06_PROBE_ROOT` → 退出码 0
  `# Q3_6 {"verdict":[{"object":"waterfallDomain","key":"recovery","present":false,"prodReaders":0,"testReaders":1,"verdict":"ABSENT"},{"object":"downloadDomain","key":"stop","present":false,"prodReaders":0,"testReaders":0,"verdict":"ABSENT"}],...}`
  末行：`# tests 1 # pass 1 # fail 0`
- **判定：PASS**。`recovery`、`stop` 在返回对象上均已不存在，红侧曾为 `TEST_ONLY/ZERO_READER`，绿侧 `ABSENT`。
- 附带复核：`src/server/waterfall/domain.js:71-81` 无 `recovery`；`src/server/download/domain.js:84-94` 无 `stop`（`rg -n "recovery|stop" ` 命中仅为其它对象的键名，不计本键）。

## 8 R14-1 · 功能完整（36 行逐行）

- **账目自洽**：`node D:/tmp/b06-m1/review-r29/ledger-cmp.cjs`（本席自写）实跑输出：
  `csv rows=36 fill rows=36` / `extra_fill=` / `FIELD_DIFF=0`
  即 `rows-b06-all.csv` 与 `artifacts/B06/fill.json` 逐行逐字段等。
- **36 行逐行证据**：69 个唯一用例文件逐个 `node --test --test-reporter=tap`，本席实跑，全部 `fail=0 exit=0`，输出存 `D:/tmp/b06-m1/review-r29/ev/rows-r29.txt`。
- **待依赖归属**：8 行 `待依赖`（708/717/718/724/732/733/738/739）均指向 `@B06-M2`，依赖点写明（卡片载荷解析、面板 UI、重下点击段），符合 `ledger/BATCH_PLAN.md` §6.1。

| seq | 状态 | depends | loc（回读） | ev（本席实跑） |
|---|---|---|---|---|
| 708 | 待依赖 | @B06-M2 | src/server/download/admission.js:19; src/server/download/service.js:172; src/server/download/routes.js:10 | tests/unit/download/708-explicit-click-only.test.js → fail=0；tests/integration/download/708-card-payload.test.js → fail=0 |
| 709 | 已实现 | — | src/server/download/admission.js:19; src/server/download/service.js:179 | tests/unit/download/709-cluster-single-member.test.js → fail=0 |
| 710 | 已实现 | — | src/server/download/service.js:84; src/server/download/admission.js:41 | tests/unit/download/710-local-complete-skip.test.js → fail=0；tests/integration/download/710-local-complete-library-scan.test.js → fail=0 |
| 711 | 已实现 | — | src/server/download/service.js:158; src/server/download/repository.js:36; 42; 47 | tests/unit/download/711-pixiv-page-unit.test.js → fail=0 |
| 712 | 已实现 | — | src/server/download/service.js:211; 210 | tests/unit/download/712-no-batch-download.test.js → fail=0；tests/integration/download/712-batch-route.test.js → fail=0 |
| 713 | 已实现 | — | src/server/download/runner.js:22; 21 | tests/unit/download/713-parallel-independent.test.js → fail=0 |
| 714 | 已实现 | — | src/server/download/runner.js:47; 45 | tests/unit/download/714-continuous-retry.test.js → fail=0 |
| 715 | 已实现 | — | src/server/download/runner.js:65; 64 | tests/unit/download/715-restart-resume.test.js → fail=0 |
| 716 | 已实现 | — | src/server/download/admission.js:22; src/server/download/writer.js:20 | tests/unit/download/716-original-format.test.js → fail=0；tests/unit/download/728-content-key-algorithm.test.js → fail=0 |
| 717 | 待依赖 | @B06-M2 | src/server/download/panel.js:20; 24; src/server/download/read-model.js:8 | tests/unit/download/717-panel-progress.test.js → fail=0 |
| 718 | 待依赖 | @B06-M2 | src/server/download/panel.js:22; 23; src/server/download/repository.js:168 | tests/unit/download/718-completed-history.test.js → fail=0 |
| 719 | 已实现 | — | src/server/library/removal.js:20; src/server/download/repository.js:155 | tests/unit/download/719-remove-artist-terminates.test.js → fail=0；tests/integration/download/719-removal-terminates.test.js、719-crawl-terminates.test.js → fail=0 |
| 720 | 已实现 | — | src/server/download/size-admission.js:14; src/server/download/runner.js:47 | tests/unit/download/720-obtained-size-admission.test.js → fail=0 |
| 721 | 已实现 | — | src/server/download/service.js:84; 102; 202 | tests/unit/download/721-real-original-skip.test.js、721-latest-vs-attribution.test.js；tests/integration/download/721-keyless-version-local-complete.test.js、710-local-complete-library-scan.test.js → fail=0 |
| 722 | 已实现 | — | src/server/download/admission.js:41; src/server/download/service.js:65; src/server/download/occupancy.js:8 | tests/unit/download/722-no-automatic-corruption-handling.test.js → fail=0 |
| 723 | 已实现 | — | src/server/download/repository.js:82; src/server/download/service.js:200 | tests/unit/download/723-single-valid-task.test.js；tests/integration/download/723-duplicate-request-route.test.js → fail=0 |
| 724 | 待依赖 | @B06-M2 | src/server/download/routes.js:17; src/server/download/panel.js:29 | tests/unit/download/724-single-progress-panel.test.js → fail=0 |
| 725 | 已实现 | — | src/server/download/runner.js:48; 54; src/server/download/routes.js:5 | tests/unit/download/725-auto-retry-only.test.js → fail=0 |
| 726 | 已实现 | — | src/server/download/occupancy.js:8; repository.js:84; writer.js:20; migrations/025:3 | tests/unit/download/726-shared-content-status.test.js；tests/integration/download/726-shared-status-deleted-own、726-shared-owned-unowned、726-keyless-share-status、736-versioned-current-file、736-keyless-version-current-file、710-local-complete-library-scan → fail=0 |
| 727 | 已实现 | — | src/server/download/routes.js:5; src/server/library/download-state.js:3; src/server/waterfall/filter.js:21 | tests/unit/download/727-no-single-image-ignore.test.js → fail=0 |
| 728 | 已实现 | — | src/server/download/repository.js:82; version-identity.js:12; migrations/023:2 | tests/unit/download/728-queue-dedupe.test.js、728-content-key-algorithm.test.js；tests/integration/download/728-keyless-version-queue.test.js → fail=0 |
| 729 | 已实现 | — | src/server/download/runner.js:67; repository.js:162; 141 | tests/unit/download/729-restart-keeps-success.test.js → fail=0 |
| 730 | 已实现 | — | src/server/download/writer.js:20; repository.js:112 | tests/unit/download/730-restart-from-scratch.test.js → fail=0 |
| 731 | 已实现 | — | src/server/download/runner.js:48; 45 | tests/unit/download/731-wait-network-recovery.test.js → fail=0 |
| 732 | 待依赖 | @B06-M2 | src/server/download/service.js:210; routes.js:10; read-model.js:8 | tests/unit/download/732-background-progress.test.js → fail=0 |
| 733 | 待依赖 | @B06-M2 | src/server/download/panel.js:20; 22; repository.js:168 | tests/unit/download/733-panel-history-visible.test.js → fail=0 |
| 734 | 已实现 | — | src/server/download/repository.js:69; runner.js:47; 45 | tests/unit/download/734-queue-order-infinite-retry.test.js → fail=0 |
| 735 | 已实现 | — | src/server/download/admission.js:41; src/server/download/service.js:84 | tests/unit/download/735-skip-without-copy.test.js；tests/integration/download/710-local-complete-library-scan.test.js → fail=0 |
| 736 | 已实现 | — | src/server/library/download-state.js:3; src/server/waterfall/repository.js:111; src/web/waterfall/download-badge.js:8 | tests/integration/download/736-*（11 个文件）→ 全部 fail=0 |
| 737 | 已实现 | — | src/server/download/routes.js:5; runner.js:67; 47 | tests/unit/download/737-no-pause-resume-retry.test.js → fail=0 |
| 738 | 待依赖 | @B06-M2 | src/server/library/presence.js:27; src/server/download/routes.js:23; download-state.js:5; redownload.js:6 | tests/integration/download/738-deleted-redownload.test.js、588-redownload-triggers.test.js → fail=0 |
| 739 | 待依赖 | @B06-M2 | src/server/download/panel.js:22; runner.js:67; repository.js:168 | tests/unit/download/739-session-history.test.js → fail=0 |
| 1030 | 已实现 | — | src/server/download/naming.js:15; src/server/library/naming.js:31; 139 | tests/unit/download/1030-site-naming、1030-yandere-tags-naming；tests/integration/download/1030-tags-chain-e2e、1030-selected-y-tags-chain → fail=0 |
| 1031 | 已实现 | — | src/server/download/runner.js:47; 45; repository.js:141 | tests/unit/download/1031-infinite-retry-no-pause.test.js → fail=0 |
| 1066 | 已实现 | — | source-selection.js:35; 63; transfer.js:21; writer.js:29; size-admission.js:32; repository.js:117; migrations/026:3 | tests/unit/download/1066-static-version-selection、1066-unknown-version-size、1066-streaming-transfer；tests/integration/download/1066-pixiv-unknown-size、1066-alternate-size-binding、1066-fallback-path-collision、1066-fallback-occupied-library → fail=0 |
| 1070 | 已实现 | — | src/server/download/runner.js:67; 47; repository.js:162 | tests/unit/download/1070-unfinished-resume.test.js → fail=0 |

- **判定：PASS**。状态、`depends`、证据命令三者自洽；`loc` 回读路径均存在于当前树。
- **挂账观察（非本条 FAIL，指向 §12／§15）**：710/721/726/728/735 等行的**单元证据**经 `controls.request` 驱动的是夹具内联副本而非生产 `requestCard`，该行的证据有效性受 §15 第二权威影响；本条按「命令实跑 0 fail、账目自洽」判定，结构性后果单列。

## 9 R14-2 · I1 改动完备性

- **命令**：`node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t13.md`（本席实跑）
- **实际输出**：
  ```
  actual=119 declared=119 undeclared=0 extra_declared=0 size_mismatch=0 uncovered_hunks=0 no_iso=2
  NO_ISO artifacts/B06/fill.json
  NO_ISO artifacts/B06/m1/rows-b06-all.csv
  RESULT: PASS
  ```
- **核对**：申报改动清单 119 项 == 自 `candidate-end.json` 以来候选面实际字节差异集 119 项；未申报文件 0、申报而未改 0、申报字节数不符 0、申报行段未覆盖 0。`no_iso=2` 仅指 `fill.json` 与 `rows-b06-all.csv` 两个账目数据文件无「隔离字节快照」，属记账载体，非产品代码，不构成缺报。
- **判定：PASS**。

## 10 R14-3 · I2 原 FAIL 项红→绿复现

本席自跑。探针型 Q3-1／Q3-3 已在 §2／§4 给红绿两侧；用例型各项以当前树实跑为绿（下表命令均为本席实跑，输出摘录）。

| 项 | 命令（本席实跑） | 输出 |
|---|---|---|
| A1 | `node --test --test-reporter=tap D:/tmp/b06-m1/review-r14/replay-A1.mjs`（需 `B06_AUDIT_TMP`） | `# tests 1 # pass 1 # fail 0`；`A1_FAIL=...status:"failed",attempts:1,queued:1,temps:0,final:false`、`A1_RETRY=...status:"completed",attempts:1,transfers:2` |
| A2 | 同目录 `replay-A2.mjs` | `# tests 4 # pass 4 # fail 0` |
| A3 | `node --test --test-reporter=tap tests/integration/download/726-cross-site-shared-status.test.js` | `# tests 3 # pass 3 # fail 0` |
| A4 | `tests/integration/download/588-redownload-triggers.test.js`＋`738-deleted-redownload.test.js` | `3/3/0`＋`2/2/0` |
| A5 | `tests/integration/download/712-batch-route.test.js` | `# tests 1 # pass 1 # fail 0` |
| K1 | `tests/integration/download/728-queue-content-identity.test.js` | `# tests 1 # pass 1 # fail 0` |
| K2 | `tests/unit/waterfall/726-badge-source-split.test.js` | `# tests 3 # pass 3 # fail 0` |
| K3 | `tests/unit/waterfall/668-display-source-authority.test.js`＋`726-display-row-single-point.test.js` | `1/1/0`＋`4/4/0` |
| K4 | `tests/integration/download/696-own-original-reveal.test.js`＋`736-versioned-current-file.test.js` | `2/2/0`＋`3/3/0` |
| K5 | `tests/unit/waterfall/state-holder-registry.test.js` | `# tests 3 # pass 3 # fail 0` |
| N1 | `tests/integration/download/726-version-in-flight-coexist.test.js` | `# tests 2 # pass 2 # fail 0` |
| N2 | `tests/unit/download/710-local-complete-skip.test.js`＋`735-skip-without-copy.test.js` | `1/1/0`＋`2/2/0` |
| N3 | `tests/integration/download/736-versioned-current-file.test.js` | `3/3/0` |
| R4-1 | `tests/integration/download/726-same-path-version-boundary.test.js` | `# tests 1 # pass 1 # fail 0` |
| R4-2 | `tests/unit/waterfall/external-links.test.js`＋`tests/integration/waterfall/external-links.test.js` | `7/7/0`＋`5/5/0` |
| R4-3 | `rg -n "WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)" src tests` | 12 行全在 `src/server/platform/ui-pref-catalog.js:8,10,12,13,16,18,20,21,37,42,55,59`；无第二处 |
| r8 696 | `B06_PROBE_ROOT=<工作树> node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs` | `# tests 1 # pass 1 # fail 0` exit=0 |
| r8 共灭 | `node --test --test-reporter=tap D:/tmp/b06-m1/review-r29/boundaries-worktree.mjs` | `select/recovery/angle/navigation RESTORED=true`、`# tests 1 # pass 1 # fail 0` |

- **判定：PASS**。必核项本席自跑全部绿，无一项跑不出绿。

## 11 R14-4 · I3 消费端反证

- **直接 import／调用面核对**（本席 `rg` 实跑）：
  - `rg -n "createDownloadService|createDownloadRunner" src tests` → 无命中。旧工厂名已无消费方，`service.js` 不再存在旧名别名。
  - `rg -n "service\.request\b|\.request\(" src/server/download src/server/wiring src/server/main.js` → 无命中。生产侧无对已摘除公开键 `request` 的调用。
  - `rg -n "isStopped|\benabled\b|let start" src/server/download` → 仅 `src/server/download/runner.js:17 let started = false`，为闭包内启动标志（非模块级可变状态、非测试开关），不违规。
  - `rg -n "freeNameOf" src tests` → `src/server/download/occupancy.js:8` 唯一实现；`service.js:54` 与 `worker.js:6/10` 两个生产读者；测试侧仅 `726-occupancy-single-authority.test.mjs`（源码文本断言）。
  - `download/naming.js` 的直接 importer（`admission.js`、`occupancy.js`、`runner.js`、`service.js`、`source-selection.js`、`library/naming.js`、`renamer.js`、`scanner.js`、`waterfall/repository.js`）与测试 6 处，均已改走纯命名导出，无残留对 `freeNameOf` 的旧引用。
- **跨层对账（算点／落库／事件／读面）**：`admission.js` 仍为唯一准入算点（`service.js:172` 与夹具均调它）；`repository.js` 落库与 `read-model.js`／`panel.js` 读面未改判点；`worker.js`／`runner.js` 与 `service.js` 共用同一 `freeNameOf`。
- **判定：PASS**。改动文件的直接消费方无一处断言被打破、无一处残留旁路引用。
- **注**：单元夹具是 `service.js` 的直接 importer，但它只展开 `...service` 取 `repo/panel/history`、并不经生产 `requestCard` 驱动（见 §12／§15）。该现象属「消费方未消费生产入口」，结构后果记在 §15，不在本条作通过或否决以外的重复结论。

## 12 R14-5 · I4 联动反证

**判什么**：本轮改动生效后，未改动路径在同一业务事实上的判定必须与改动处一致；两套判定即 FAIL。

**本席实跑的删除自检**：

1. 复制当前工作树到 `D:/tmp/b06-m1/review-r29/co-death`，逐文件 SHA256 比对，确认与工作树**唯一差异**是 `src/server/download/service.js` 注入的 `function localCompleteOf(unit) { return false; ... }`（`co-death/src/server/download/service.js:85`）。
   比对输出：`worktree files: 338  copy files: 338` / `diff count: 1` / `DIFF src\server\download\service.js`
2. 在注入副本上跑下载单元与集成套件（本席实跑）：
   - `node --test --test-reporter=tap tests/unit/download/**`（50 文件）→ `# tests 88 / # pass 88 / # fail 0`
   - `node --test --test-reporter=tap tests/integration/download/**`（45 文件）→ `# tests 87 / # pass 82 / # fail 5`
     失败项：`1066 响应仍指向旧原图时，旧版在盘按本地完成跳过`、`710 目标路径异键、图库他处同内容：不重复下载`、`726 站点内容键经卡片入口命中同内容本地文件`、`726 同路径同内容跳过；同路径异内容必须建任务`、`735 目标路径异键、他处同内容：跳过且不复制出新副本`

**判读**：生产「本地完成」判定被打断到恒假，单元侧 88/88 毫无反应，集成侧 5 条按生产判定失败。同一业务事实（本地完成＝请求版本在本地有完整原图）在**单元证据链上存在一套不随生产实现变化的判定**——即 `tests/unit/download/_fixture.js` 内联复制的 `completeUnit` 本地完成块（`_fixture.js:121-149`）。Q3-1—Q3-5 探针本身绿，证明生产实现正确；失败的是「未改动路径在同一业务事实上的判定是否与改动处一致」这一联动要求。

**影响面**：凡经 `controls.request` 驱动的单元用例，其本地完成／准入编排的判定均取夹具那一套，不随生产 `localCompleteOf`（`service.js:84-105`）变化。

**判定：FAIL**（1 项）。两套判定即 FAIL。

## 13 R14-6 · 模块化四子条逐模块

**依赖接口不依赖实现**：`service.js`／`worker.js` → `occupancy.js` → `naming.js`，单向；消费方只认导出函数签名，无深引用内部路径、无读写对方内部字段。

**单一职责（逐模块回答「移走该问题，哪些输出一起失效」）**：

| 模块 | 承载的问题 | 移走后共灭的输出 | 判定 |
|---|---|---|---|
| `src/server/download/naming.js` | 纯命名文法（`downloadFileName`／`withExtension`／`withFreeName`／`extensionOfUrl`） | 全部四个导出一起失效；文件内零 `node:fs`、零仓储读取 | PASS |
| `src/server/download/occupancy.js` | 动态目录占用查询（`freeNameOf`） | `service.js` 准入路径与 `worker.js` 替代版回落两处输出一起失效 | PASS |
| `src/server/download/service.js` | 下载请求准入（校验→选版→去重→本地完成→建任务）＋`abortForArtist` | 返回面 `requestCard`／`abortForArtist` 一起失效 | PASS |
| `src/server/download/worker.js` | 单任务取件执行（transfer→sink→verify→commit） | `start`/`wake` 与落盘输出一起失效 | PASS |
| `src/server/download/runner.js` | 重试调度与启动恢复 | `start`/`wake` 与重试输出一起失效 | PASS |
| `src/server/download/admission.js` | 唯一准入算点 | `decision`（created/skip 语义）一起失效 | PASS |

**组合优先**：`rg -n "\bextends\b" src/server/download src/server/library/naming.js src/server/waterfall src/server/platform/works/versions.js` → 无命中。复用一律函数注入（`createDownloadUnitService({repo, libraryRepo, rootOf, resolveCard, versionIdOf, clock, runEpoch, wake})`）。

**状态纪律**：`rg -n "@state-holder" src` 命中 4 处——`src/server/main.js:52`、`src/web/waterfall/rotation-model.js:15`、`src/web/misc-search/artist-focus.js:4`、`src/web/waterfall/tag-cn.js:8`。`node tools/export-contract.mjs` 输出 `SNAPSHOT modules=306 seq=74/30 missing=2 state=4`，快照 `stateHolders` 4 条与代码登记逐条一致；`download/`、`waterfall/` 新增模块无未登记模块级可变状态。`missing seq: 124,125` 为工具既有登记缺口，非本轮新增。

**单文件上限**：`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and 后缀在钩子清单内 }` → `CODE_COUNT=0`。

**判定：PASS**。产品侧四子条成立；测试夹具的重复权威不属产品模块，单列 §15。

## 14 R14-7 · 根因归并

本轮 FAIL 两项（§12、§15）归并为**一条根因**。

**根因**：缺「下载请求准入编排与本地完成判定」的**唯一权威实现位置**。T13「S 整改」摘除生产公开面 `request`（`service.js` 返回面仅剩 `requestCard`／`abortForArtist`）后，单元夹具没有改走生产存活入口 `requestCard`，而是把被摘除的流程**复制进夹具**，形成第二权威；集成夹具同样复制（且固定 `localComplete:false`）。

**受影响 seq 与实测 `文件:行`**：

| seq | 受影响事实 | 实测 `文件:行` |
|---|---|---|
| 710 | 本地完成跳过 | `tests/unit/download/_fixture.js:121-149`（复制判定）vs `src/server/download/service.js:84-105`（生产） |
| 721 | 真实完整／无键版本行完成 | 同上 |
| 726 | 同内容共享状态 | 同上；另 `tests/integration/download/_fixture.js:119-142` |
| 728 | 队列去重 `task_exists` | `tests/unit/download/_fixture.js:118-119` vs `service.js:171` |
| 735 | 目标路径完成跳过 | `tests/unit/download/_fixture.js:121-149` vs `service.js:84-105` |
| 736 | 三消费者同源（卡片/预览/定位） | 单元侧同上；集成侧经 `requestCard` 覆盖，不受影响 |
| 708/709/711/713—720/722—725/727/729—734/737/739/1031/1070 | 准入编排（校验→选版→建任务） | `tests/unit/download/_fixture.js:101-168` vs `service.js:153-191` |

**本次整改修的是根因还是症状（删除自检）**：
- 把夹具内 `completeUnit` 拿掉、改用 `service.requestCard` 驱动 → 该问题消失（单元用例改为消费唯一权威）。
- 只打断生产 `localCompleteOf`（本席 §12 实测）→ 问题**仍在**（单元侧 88/88 不破，集成侧才破）。

结论：**症状**。整改只换了「生产不再暴露 `request`」这一面，未把「准入编排的唯一权威」落回生产入口，转而把同一流程复制到测试侧。

**本级结论**：仅交事实层，不含改法。**判定：PASS**（归并已按「缺哪一个唯一权威」完成）。

## 15 R14-8 · 禁止补丁套补丁／禁止无主判定

**同一业务事实是否仍有两份权威实现：是。**

| 事实 | 权威一（生产） | 权威二（测试侧复制） |
|---|---|---|
| 请求准入编排（校验→选版→去重→本地完成→建任务） | `src/server/download/service.js:153-191`（`request`，仅经 `requestCard` 调用） | `tests/unit/download/_fixture.js:101-168`（`completeUnit`）、`tests/integration/download/_fixture.js:119-142`（`completeUnit`） |
| 本地完成判定 | `src/server/download/service.js:84-105`（`localCompleteOf`，含 `fileComplete`／`fileContentKey`／`sameContent`） | `tests/unit/download/_fixture.js:121-149`（内联 `localComplete`，`crypto.createHash('md5')` 直算） |
| 内容键规范化 | `src/server/download/service.js:17-20`（`trim().toLowerCase()`）＋`versionId` 整数化 `:24` | `tests/unit/download/_fixture.js:78-100`（`validateUnit` 既不规范化 `contentKey`、也不取整 `versionId`） |
| 目标路径占用 | `src/server/download/service.js:54`＋`:176`（`freeNameFor` 唯一权威） | 两份夹具的 `completeUnit` **均未调用** `freeNameOf`，占用规则被旁路 |
| 版本行完成度 | `src/server/download/service.js:99-104`（`fileComplete`：`isFile && size>0`） | `tests/unit/download/_fixture.js:138-141`（`fs.existsSync`，零字节文件亦判完成） |

**与申报文本不符**：`artifacts/B06/m1/report-b06-m1-fix-t13.md` §2 称「测试夹具仅从生产真实入口驱动，零仅测试读取的公开键」。实测：单元夹具 `controls.request`（`_fixture.js:189`）调用的是本地 `completeUnit`，**不是** `service.requestCard`；集成夹具 `controls.request`（`_fixture.js:186-189`）仅在输入**不带** `url`＋`targetRelPath` 时才转 `service.requestCard`。该声明与代码不符。

**旁路证据（本席实跑）**：见 §12 —— 生产 `localCompleteOf` 打断后单元 88/88 不破，证明单元证据链走的是夹具复制的那一套，属旁路而非对生产实现的反证。

**是否属兼容层／覆写**：属。生产已摘除 `request` 公开面（`service.js:208-213` 仅返回 `requestCard`/`abortForArtist`），夹具未改走存活入口，而是复刻被摘除的实现，属「旁路＋第二权威」，不是对同一权威的复用。

**零调用公开面／不可达分支／为「以后可能」的回退**：本轮未发现新增此类面；`verify-readers.mjs` 末行 `PASS ZERO-READER keys=1366`（其中 `TEST_ONLY createStreamHandlers.waterfall-changed` 为存量观察，非本轮新增，不阻断本条主结论）。

**判定：FAIL**（1 项）。同一业务事实存在两份权威实现，违反最高要求 3，且申报文本与代码不符。

B06_M1_BUILD_REVIEW_FIRST_R29: PASS 12 / FAIL 2
