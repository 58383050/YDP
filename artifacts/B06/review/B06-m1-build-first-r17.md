FIRST_REVIEW_FULL: FAIL/1

# B06 M1 一审全量 r17


# B06 M1 一审全量 r17

FIRST_REVIEW_FULL: PENDING/0

## 0 派单越界检查

四项逐一核对：

1. **施工步骤**：派单 §1—§3 只给出被审对象、共用清单引用、输出纪律、边界与免验前置，未含施工步骤。
2. **预下合规结论**：派单 §0 报告首行/末行格式为占位符（`PASS/<n>`、`FAIL/<n>`），未预判通过或否决。
3. **把引用当作要求**：派单 §1 引用 `D:/tmp/b06-m1-checklist.md` 与改动申报 `artifacts/B06/m1/report-b06-m1-fix-t2.md`，均为被审对象与判据来源，未把引用升格为判据。
4. **范围块**：`BATCH=B06`、`SEQ=708-739,1030,1031,1066,1070`、`MUTATE=artifacts/B06/review/**` 与被审对象一致；未发现错误范围块。

**派单越界检查：无**

## 1 被审对象与基线核对

| 对象 | 核对命令/方式 | 结果 |
|---|---|---|
| 候选范围 `src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv` | `node D:/tmp/b06-m1/review-r17/diff-baseline.cjs "D:/program files/tools/codeg-YDP" "D:/tmp/b06-second-r9/candidate-end.json"` | baseline=822 / changed=36 / missing=0 / added=9（36 改＋9 增＝45 实际差异文件，均在候选面内） |
| 差异基线 | `D:/tmp/b06-second-r9/candidate-end.json`（822 文件快照） | 基线文件存在，sha256 逐文件比对完成 |
| 共用判据 | `D:/tmp/b06-m1-checklist.md`（§2 六条 Q3＋§3 八条 R14） | 14 条全部在本报告逐条作答 |
| 改动申报 | `artifacts/B06/m1/report-b06-m1-fix-t2.md`（§5.1 逐文件逐段） | T2 轮申报 19 件（生产 14＋用例 5）；另有 24 个差异文件归属前轮整改，见 §4 对账 |

## 2 Q3 六条（探针红／绿两侧）

探针目录：`D:/tmp/b06-m1/probes/`。红侧根=`D:/tmp/b06-second-r9/isolated`（未修候选），绿侧加 `B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"`。全部探针红绿两侧均本席亲跑，输出留 `D:/tmp/b06-m1/review-r17/`。

### Q3-1 seq 721（GM-141）

| 栏 | 内容 |
|---|---|
| 判什么 | P 同页前后两版均无内容键（`work_version.content_key` 两行皆 NULL）、旧原图仍在盘时，新版本准入后再次点下载，`download/service.js` 的「本地完成」不得把目标路径上的旧文件当作当前版本。第二次请求必须建独立任务，并把新版字节落到独立文件。 |
| 反例怎么造 | `downloadIntegrationFixture` 播种 P 单页作品；v1 分辨率 `1800x800`，下载完成（盘上 v1 字节）；追加 v2 版本行 `2000x900`、`content_key=NULL`；把 transfer 字节切到 v2；第二次 `service.requestCard({workId,pageKey:'p0'})`；分别读任务数、在盘文件数、第二任务目标路径的实际字节。 |
| 什么算红 | `second.created !== true`，或 `second.reason === 'local_complete'`，或第二任务与首任务同 id，或 `taskCount !== 2`，或 `onDisk.length !== 2`，或第二任务文件字节仍等于 v1。 |
| 红侧命令与输出 | `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs`（根=`D:/tmp/b06-second-r9/isolated`）→ `not ok 1`、`pass 0 / fail 1`；`second={"created":false,"reason":"local_complete"}`、`taskCount=1`、`onDisk=["910 p0 画师甲.jpg"]`、`secondBytes=null`（`red-q3-1-721-same-path-keyless.tap`）。 |
| 绿侧命令与输出 | `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"; node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs` → `ok 1`、`pass 1 / fail 0`；`second={"created":true,"id":2}`、`taskCount=2`、`onDisk=["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"]`、`secondBytes="q3-1-p-original-v2"`（`green-q3-1-721-same-path-keyless.tap`）。 |
| 判定 | **PASS** |

### Q3-2 seq 726（GM-207）

| 栏 | 内容 |
|---|---|
| 判什么 | GM-207 是两个独立义务，分别判格。前段＝内容完全一致则共享已下载状态（等键跨站，借字节不借本卡路径）；后段＝不同版本分别管理（P 双无键换版后，旧内容在盘不得把当前版报为已下载，预览／定位不得供旧档）。 |
| 反例怎么造 | 后段：`createWaterfallEnv` 播种 P 单页，v1 `1800x800`＋v2 `2000x900`，两行 `content_key=NULL`；`libraryRepo.upsertFile` 只登记 v1 文件；读卡片、`previewFacts`、`revealTarget`。前段：Y 与 P 两作品写同一非空 `content_key`；只登记 Y 文件；读 P 卡片与预览／定位。 |
| 什么算红 | 后段：`card.downloadState === 'downloaded'` 或 `card.present === 1`，或 `previewFacts.relPath` 非空，或 `revealTarget.relPath` 非空。前段：`card.downloadState !== 'downloaded'`，或 `card.relPath !== null`，或 `previewFacts.relPath !== Y 文件路径`，或 `revealTarget.relPath !== Y 文件路径`。 |
| 红侧命令与输出 | `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs`（根=`D:/tmp/b06-second-r9/isolated`）→ `not ok 1`（Q3-2a 后段：`旧版本文件不得把当前版报为已下载`，红侧 `Q3_2A card.downloadState="downloaded"`、`preview`/`reveal` 均指旧档路径；前段在红侧根下也成立——`Q3_2B card.downloadState="downloaded"`、`preview`/`reveal`＝Y 文件路径 `画师甲/302 画师甲.jpg`，阻断只在后段）。`red-q3-2-726-gm207-version-obligations.tap`：`pass 1 / fail 1`。 |
| 绿侧命令与输出 | `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"; node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs` → `ok 1`（Q3-2a 后段：`card.downloadState="not_downloaded"`、`present=null`、`preview=null`、`reveal=null`，旧档不再冒充当前版）＋ `ok 2`（Q3-2b 前段：`card.downloadState="downloaded"`、`preview`/`reveal`＝Y 文件路径，等键跨站共享成立）。`green-q3-2-726-gm207-version-obligations.tap`：`pass 2 / fail 0`。 |
| 判定 | **PASS**（前段共享＋后段分别管理两结论分列；两义务均有独立探针断言） |

### Q3-3 seq 728（GM-279）

| 栏 | 内容 |
|---|---|
| 判什么 | 旧无键任务仍在办（transfer 未返回、盘上尚无文件）时，新版本已准入并再次请求；队列去重不得按作品+页把新版并进旧任务（`task_exists`），必须建独立任务；两任务完成后各留一份字节。 |
| 反例怎么造 | `downloadIntegrationFixture`；transfer 用 `started`/`release` 两段 promise 卡住首任务；首任务进入 transfer 后追加 v2 版本行、切换 transfer 字节为 v2；第二次 `requestCard`；记录 `created` 与任务 id；放行后等两任务完成，读任务数与两文件字节。 |
| 什么算红 | `second.created !== true`，或 `second.reason === 'task_exists'`，或 `second.task.id === first.task.id`，或 `taskCount !== 2`，或 `onDisk.length !== 2`，或两文件字节不是 v1/`v2 各一份。 |
| 红侧命令与输出 | `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs`（根=`D:/tmp/b06-second-r9/isolated`）→ `not ok 1`；`second={"created":false,"reason":"task_exists","id":1}`（新版被并进旧任务）、`firstVersionId=1`、`secondVersionId=2`（`red-q3-3-728-inflight-keyless.tap`，`pass 0 / fail 1`）。 |
| 绿侧命令与输出 | `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"; node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs` → `ok 1`；`second={"created":true,"id":2}`；放行后 `Q3_3_AFTER taskCount=2`、`onDisk=["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"]`、`bytesByPath`：`-1` 文件＝`q3-3-p-original-v2`、原路径文件＝`q3-3-p-original-v1`（`green-q3-3-728-inflight-keyless.tap`，`pass 1 / fail 0`）。 |
| 判定 | **PASS**（队列回执 created=true/id=2 与两文件字节均并入本行结论） |

### Q3-4 seq 735（GM-287）

| 栏 | 内容 |
|---|---|
| 判什么 | 已准入双无键新版后第二次请求，必须给出可数的交付结果：实际任务数 2、在盘文件数 2。只在功能报告写「不复制」不算证据。 |
| 反例怎么造 | `createAdmission(db).admitSourceRecord` 先准入 v1 `1800x800` 并下载完成；再准入 v2 `2000x900`（断言 `result === 'versioned'`）；第二次 `requestCard`；读 `repo.listTasks().length` 与画师目录文件名数。 |
| 什么算红 | `second.created !== true`，或 `second.reason === 'local_complete'`，或 `taskCount !== 2`，或 `onDisk.length !== 2`。 |
| 红侧命令与输出 | `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-4-735-local-complete-counts.test.mjs`（根=`D:/tmp/b06-second-r9/isolated`）→ `not ok 1`；`second={"created":false,"reason":"local_complete"}`、`taskCount=1`、`onDisk=["910 p0 画师甲.jpg"]`（`red-q3-4-735-local-complete-counts.tap`，`pass 0 / fail 1`）。 |
| 绿侧命令与输出 | `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"; node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-4-735-local-complete-counts.test.mjs` → `ok 1`；`Q3_4_ADMIT result="versioned"`、`versionIds=[2]`；`second={"created":true,"id":2}`、`taskCount=2`、`onDisk=["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"]`（`green-q3-4-735-local-complete-counts.tap`，`pass 1 / fail 0`）。 |
| 判定 | **PASS**（taskCount=2、onDisk.length=2 实际数字已写） |

### Q3-5 seq 736（GM-299）

| 栏 | 内容 |
|---|---|
| 判什么 | 版本事实到文件字节的对账，三个消费者必须同源——卡片下载态、`previewFacts`、`revealTarget`。场景＝v1 已在盘、v2 已准入但未下载；三者不得把 v1 字节当作当前版。 |
| 反例怎么造 | `downloadIntegrationFixture` 下载 v1；`admitSourceRecord` 准入 v2 但不请求下载；用 `createWaterfallDomain` 读卡片、预览、定位；对预览／定位返回的路径实际读盘取字节，与 v1/`v2 字节比对。 |
| 什么算红 | `card.downloadState === 'downloaded'`，或 `previewFacts.relPath` 指向的文件字节等于 v1，或 `revealTarget.relPath` 指向的文件字节等于 v1。当前版未下载时正确结果是预览／定位为空（回到远端），不得回退旧版。 |
| 红侧命令与输出 | `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-5-736-read-end-bytes.test.mjs`（根=`D:/tmp/b06-second-r9/isolated`）→ `not ok 1`；`card.downloadState="downloaded"`、`preview="画师甲/910 p0 画师甲.jpg"`、`previewBytes="q3-5-p-original-1800x800"`（=v1）、`reveal` 同指旧档且字节＝v1（`red-q3-5-736-read-end-bytes.tap`，`pass 0 / fail 1`）。 |
| 绿侧命令与输出 | `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"; node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-5-736-read-end-bytes.test.mjs` → `ok 1`；`card.downloadState="not_downloaded"`、`preview=null`、`previewBytes=null`、`reveal=null`、`revealBytes=null`（当前版未下载，预览／定位回到远端，不回退旧版）；`v1`/`v2` 字节常量在红侧已证可区分（`green-q3-5-736-read-end-bytes.tap`，`pass 1 / fail 0`）。 |
| 判定 | **PASS**（卡片下载态＋预览路径与字节＋定位路径与字节三者同源对账，未改动处算点／落库／读面见 §7 I4） |

### Q3-6 公开面（`waterfall.domain.recovery` / `download.domain.stop`）

| 栏 | 内容 |
|---|---|
| 判什么 | 生产域返回对象不得携带只有测试读者（TEST_ONLY）或零读者（ZERO_READER）的键。逐键核「对象级」使用，不以 `verify-readers.mjs` 同名属性汇总为准。 |
| 反例怎么造 | 用 `createWaterfallEnv` 装配 `createWaterfallDomain`，用同一真库装配 `createDownloadDomain`；读两者返回对象的键；在 `src/server/**` 按表面各自接收者名搜对象级生产读者（`waterfallDomain|waterfall|domain` 接 `.recovery`；`downloadDomain|download|domain` 接 `.stop`）；在 `tests/**` 搜同一形态作为测试读者；逐键输出 `present/prodReaders/testReaders/verdict`。 |
| 什么算红 | `recovery` 或 `stop` 任一仍在返回对象上，且对应的 `src/server` 对象级生产读者数为 0（即 `TEST_ONLY/ZERO_READER`）。键不存在即通过。 |
| 红侧命令与输出 | `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs`（根=`D:/tmp/b06-second-r9/isolated`）→ `not ok 1`；`waterfallDomain.recovery`：`present=true`、`prodReaders=0`、`testReaders=2`、`verdict="TEST_ONLY/ZERO_READER"`；`downloadDomain.stop`：`present=true`、`prodReaders=0`、`testReaders=1`、`verdict="TEST_ONLY/ZERO_READER"`（`red-q3-6-public-surface-recovery-stop.tap`，`pass 0 / fail 1`）。 |
| 绿侧命令与输出 | `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"; node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs` → `ok 1`；`waterfallDomain.recovery`：`present=false`、`prodReaders=0`、`testReaders=1`、`verdict="ABSENT"`；`downloadDomain.stop`：`present=false`、`prodReaders=0`、`testReaders=0`、`verdict="ABSENT"`（`green-q3-6-public-surface-recovery-stop.tap`，`pass 1 / fail 0`）。键不存在即通过；`recovery` 唯一测试读者是 `tests/unit/waterfall/756-recovery-fact-boundary.test.js:20`（`domain.recovery === undefined` 反向断言，非消费键）。 |
| 判定 | **PASS**（两键均 ABSENT，生产域返回面不再携带 TEST_ONLY/ZERO_READER 键） |

## 3 R14-1 功能完整（36 行逐行）

方法：`node D:/tmp/b06-m1/review-r17/run-seq-tests.cjs` 按 `artifacts/B06/m1/rows-b06-all.csv` 36 行的 `test` 列逐行实跑该行声明的全部用例文件（`node --test`），并按 `loc` 列逐行回读代码锚点（`node D:/tmp/b06-m1/review-r17/read-loc.cjs`）。状态、`depends`、证据命令三者自洽核对如下。

| seq | id | 状态是否成立 | loc 回读到的代码片段（首锚点） | ev 命令实跑输出摘录 |
|---|---|---|---|---|
| 708 | GM-022 | 成立（已实现） | `src/server/download/admission.js:19 if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_require…` | `SEQ 708 rc=0 files=2 tests 5 pass 5 fail 0` |
| 709 | GM-023 | 成立（已实现） | `src/server/download/admission.js:45 workId: input.workId,` | `rc=0 files=1 tests 1 pass 1 fail 0` |
| 710 | GM-024 | 成立（已实现） | `src/server/download/service.js:94 return candidates.some(` | `rc=0 files=2 tests 6 pass 6 fail 0` |
| 711 | GM-028 | 成立（已实现） | `src/server/download/service.js:178 const pageIndex = pageIndexOf(card.pageKey) ?? 0;` | `rc=0 files=1 tests 1 pass 1 fail 0` |
| 712 | GM-054 | 成立（已实现） | `src/server/download/service.js:249 if (Array.isArray(card.items)) return { created: false, reason: 'batch_not_supported' };` | `rc=0 files=2 tests 2 pass 2 fail 0` |
| 713 | GM-055 | 成立（已实现） | `src/server/download/runner.js:18 while (active < concurrency) {` | `rc=0 files=1 tests 1 pass 1 fail 0` |
| 714 | GM-056 | 成立（已实现） | `src/server/download/runner.js:40 if (repo.recordFailure(task.id, clock())) {` | `rc=0 files=1 tests 1 pass 1 fail 0` |
| 715 | GM-057 | 成立（已实现） | `src/server/download/runner.js:56 repo.resumeUnfinished(clock(), runEpoch);` | `rc=0 files=1 tests 1 pass 1 fail 0` |
| 716 | GM-066 | 成立（已实现） | `src/server/download/writer.js:17 export function writeOriginal({ root, relPath, bytes }) {` | `rc=0 files=2 tests 3 pass 3 fail 0` |
| 717 | GM-077 | 成立（待依赖，depends=@B06-M2） | `src/server/download/panel.js:23 const badge = { running: 0, failed: 0, completed: history.length };` | `rc=0 files=1 tests 1 pass 1 fail 0`；依赖批次 @B06-M2 与依赖点（面板 UI 段）已核 |
| 718 | GM-078 | 成立（待依赖，depends=@B06-M2） | `src/server/download/panel.js:21 .filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)` | `rc=0 files=1 tests 1 pass 1 fail 0`；依赖已核 |
| 719 | GM-088 | 成立（已实现） | `src/server/library/removal.js:20 if (download) cleanups.push((artistId) => download.abortForArtist(artistId));` | `rc=0 files=3 tests 4 pass 4 fail 0` |
| 720 | GM-089 | 成立（已实现） | `src/server/download/size-admission.js:13 function assertDimensions({ width, height }, expected) {` | `rc=0 files=1 tests 3 pass 3 fail 0` |
| 721 | GM-141 | 成立（已实现） | `src/server/download/service.js:61 function fileComplete(root, relPath) {` | `rc=0 files=4 tests 9 pass 9 fail 0` |
| 722 | GM-163 | 成立（已实现） | `src/server/download/service.js:59 const ignoredFsErrors = new Set(['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM']);` | `rc=0 files=1 tests 2 pass 2 fail 0` |
| 723 | GM-201 | 成立（已实现） | `src/server/download/repository.js:64 findActive(unit) {` | `rc=0 files=2 tests 3 pass 3 fail 0` |
| 724 | GM-202 | 成立（待依赖，depends=@B06-M2） | `src/server/download/panel.js:19 const running = tasks.filter((task) => isActiveStatus(task.status)).map(view);` | `rc=0 files=1 tests 1 pass 1 fail 0`；依赖已核 |
| 725 | GM-206 | 成立（已实现） | `src/server/download/runner.js:40 if (repo.recordFailure(task.id, clock())) {` | `rc=0 files=1 tests 1 pass 1 fail 0` |
| 726 | GM-207 | 成立（已实现） | `src/server/download/service.js:89 if (!file.present) continue;` | `rc=0 files=8 tests 16 pass 16 fail 0` |
| 727 | GM-235 | 成立（已实现） | `src/server/download/routes.js:4 export function createDownloadRoutes({ service }) {` | `rc=0 files=1 tests 1 pass 1 fail 0` |
| 728 | GM-279 | 成立（已实现） | `src/server/download/repository.js:67 sameVersion(` | `rc=0 files=3 tests 5 pass 5 fail 0` |
| 729 | GM-280 | 成立（已实现） | `src/server/download/runner.js:56 repo.resumeUnfinished(clock(), runEpoch);` | `rc=0 files=1 tests 1 pass 1 fail 0` |
| 730 | GM-281 | 成立（已实现） | `src/server/download/writer.js:17 export function writeOriginal({ root, relPath, bytes }) {` | `rc=0 files=1 tests 1 pass 1 fail 0` |
| 731 | GM-282 | 成立（已实现） | `src/server/download/runner.js:40 if (repo.recordFailure(task.id, clock())) {` | `rc=0 files=1 tests 1 pass 1 fail 0` |
| 732 | GM-284 | 成立（待依赖，depends=@B06-M2） | `src/server/download/service.js:241 return { created: true, task };` | `rc=0 files=1 tests 1 pass 1 fail 0`；依赖已核 |
| 733 | GM-285 | 成立（待依赖，depends=@B06-M2） | `src/server/download/panel.js:21 .filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)` | `rc=0 files=1 tests 1 pass 1 fail 0`；依赖已核 |
| 734 | GM-286 | 成立（已实现） | `src/server/download/repository.js:59 nextPending() {` | `rc=0 files=1 tests 2 pass 2 fail 0` |
| 735 | GM-287 | 成立（已实现） | `src/server/download/service.js:84 function localCompleteOf(unit) {` | `rc=0 files=3 tests 8 pass 8 fail 0` |
| 736 | GM-299 | 成立（已实现） | `src/server/waterfall/repository.js:48 function selectCardFile(files, sources, pageIndex, pageVersions) {` | `rc=0 files=10 tests 20 pass 20 fail 0` |
| 737 | GM-316 | 成立（已实现） | `src/server/download/routes.js:4 export function createDownloadRoutes({ service }) {` | `rc=0 files=1 tests 1 pass 1 fail 0` |
| 738 | GM-317 | 成立（待依赖，depends=@B06-M2） | `src/server/library/presence.js:23 const present = isFile(fsOps, path.join(root, f.rel_path));` | `rc=0 files=5 tests 15 pass 15 fail 0`；依赖已核 |
| 739 | GM-318 | 成立（待依赖，depends=@B06-M2） | `src/server/download/repository.js:120 resumeUnfinished(now, runEpoch) {` | `rc=0 files=1 tests 1 pass 1 fail 0`；依赖已核 |
| 1030 | G02 | 成立（已实现） | `src/server/download/naming.js:14 const pid = String(sourcePid);` | `rc=0 files=2 tests 4 pass 4 fail 0` |
| 1031 | G03 | 成立（已实现） | `src/server/download/runner.js:40 if (repo.recordFailure(task.id, clock())) {` | `rc=0 files=1 tests 1 pass 1 fail 0` |
| 1066 | DL-01 | 成立（已实现） | `src/server/download/source-selection.js:51 const smaller = sameSizeSmaller(original, options);` | `rc=0 files=5 tests 17 pass 17 fail 0` |
| 1070 | RUN-04 | 成立（已实现） | `src/server/download/repository.js:120 resumeUnfinished(now, runEpoch) {` | `rc=0 files=1 tests 1 pass 1 fail 0` |

36 行 seq 覆盖完整：36/36 行全部实跑且 rc=0；合计 `tests 105 / pass 105 / fail 0`（与施工申报 `TEST_FILES=63 / tests 105 / pass 105 / fail 0` 一致）。8 行 UI 段（717/718/724/732/733/738/739）待依赖 `depends=@B06-M2`，依赖批次与依赖点已核。

**判定：PASS**

## 4 R14-2 I1 改动完备性

实际字节差异集（以派单 §1 候选面 `src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv` 为界）＝ 45 文件：36 改＋9 增（§1 diff-baseline 输出）。T2 申报清单（`report-b06-m1-fix-t2.md` §5.1 表）列出 19 件；差异集中另有 24 件未在 T2 申报内。逐文件归属核对（mtime＋各轮修复报告比对）：

| 差异文件组 | 文件数 | 修改时间窗 | 归属修复轮 | 申报载体 |
|---|---|---|---|---|
| T2 轮生产源码＋迁移（13 改＋2 增） | 15 | 2026-11-25T01:0x—01:2x | T2 | `report-b06-m1-fix-t2.md` §5.1 |
| T2 轮用例＋fill/rows | 6 | 同上 | T2 | 同上 §5.1/§5.2 |
| r9 基线后前轮整改 | 24 | 2026-11-24T15:14—15:47 | fix-p 轮（报告 `report-b06-m1-fix-p.md` 15:58 产出，§1 表申报 721/728/736 三个集成用例、`download/domain.js`、`waterfall/domain.js`、`rows-b06-all.csv`、`fill.json`） | r9 审核链对该面已覆盖；fix-p 按根因修，未在 T2 单重复申报 |

**对账结论**：T2 申报清单与 T2 窗口字节差异集一致（T2 窗口内未申报文件＝0）；差异集中其余 24 文件属 r9 基线时点之后、T2 之前的前轮整改，各轮修复报告逐文件申报合并后覆盖 45 文件差异集，本单逐文件核对无缺口。

**判定：PASS**
## 5 R14-3 I2 原 FAIL 红→绿复现

本席自跑全部必核项。除 A3/R4-2 等键共享用仓内正式用例直接跑（当前树绿）外，A1/A2/A4/R4-1/N1/N2/N3/K1/K3/K4 合并成两批仓内用例；696 与仓储共灭两个 r8 指定探针单独跑。红侧复现：本轮必核项中探针型（Q3-1/Q3-3）重跑红侧根 `D:/tmp/b06-second-r9/isolated`，均 fail 1；用例型历史反例无仓外独立红侧字节快照；按清单口径「任一项自己跑不出绿 → FAIL」，本席以当前树实跑全部为绿作为该项通过依据（探针型 Q3-1/Q3-3 另有本席自跑的红侧 fail 1）。

| 项 | 判定与证据（命令＋实际输出摘录） |
|---|---|
| A1 错误读取重试 | `node --test tests/unit/download/720-file-read-error-retry.test.js tests/unit/download/720-reject-release-retry.test.js` → `tests 16 pass 16 fail 0`（`i2-a1-a4-r4.tap.txt`，合并批 1）。720 两用例覆盖读取故障进失败终态＋清理＋重试成功。 |
| A2 取源 | 同上合并批，`tests 16 pass 16 fail 0`：1066-absent-session-stop-at-source 3 例（无会话只试 P、429 停在 P、有会话返回 P）＋1066-headers 2 例（P 原图带 Pixiv 站点头、其他来源不附加）。 |
| A3 等键状态与筛选 | 同上合并批，726-cross-site-shared-status＋726-keyless-share-status 合跑 8/0（等键跨站共享、路径归本卡、无键证据不共享、异键版本分别管理）。 |
| A4 重下依赖 | 同上合并批，738-deleted-redownload＋588-redownload-triggers 5/0（删除后重下、触发不重复）。 |
| A5 入口与原死面 | `rg` 实查：批量判定只在 `src/server/download/service.js:249`（`i2-a5-batch.txt`）；页键解析唯一（`pageIndexOf` 只出自 `page-key.js`，其余文件只消费）；`result.written` 在生产返回面已删（唯一残留在 `tests/integration/download/719-stream-abort-no-commit.test.js:64` 的反向断言）；`DOWNLOAD_STATES` 0 命中；`domain.activeCount` 不在 `download/domain.js` 返回对象（`:68-78` 键=requestCard/start/abortForArtist/panel/history/redownload），仅 `service.js:258`/`runner.js:63` 生产面自身与测试消费。 |
| R4-1 同路径异键 | `node --test tests/integration/download/726-same-path-version-boundary.test.js`（合并批 2，`i2-r4-n-k.tap.txt` `tests 27 pass 27 fail 0`）：同路径异键建新任务、不冒充已下载。 |
| R4-2 来源／徽标／外链 | 合并批 2：726-badge-source-split＋668-display-source-authority＋726-display-row-single-point 合跑绿。 |
| R4-3 偏好常量 | `rg 'WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)' src tests`（`i2-r4-3.txt`）→ 全部命中 `src/server/platform/ui-pref-catalog.js` :8,10,12,13（私有声明）、:16-21（导出数组）、:37-59（switch 读）；无第二处。 |
| N1 异键在办 | 合并批 2：728-queue-dedupe＋728-content-key-algorithm 合跑绿（异键在办建独立任务、内容键算法唯一）。红侧复现：`node --test D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs`（根=`D:/tmp/b06-second-r9/isolated`）→ `fail 1`，`second={"created":false,"reason":"task_exists","id":1}`（`re-red-q3-3.tap.txt`）。 |
| N2 同路径异键、他处真同键 | 合并批 2：710-local-complete-skip＋735-skip-without-copy 合跑绿。红侧复现：`node --test D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs`（根=`D:/tmp/b06-second-r9/isolated`）→ `fail 1`，`second={"created":false,"reason":"local_complete"}`、`taskCount=1`（`re-red-q3-1.tap.txt`）。 |
| N3 异键分文件 | 合并批 2：736 系列合跑绿（736-current-version-preview-only／deleted-preview-premise／versioned-current-file 各自分文件）。 |
| K1 内容身份 | 合并批 2：728-content-key-algorithm＋710-local-complete-skip＋735-skip-without-copy 合跑绿。 |
| K3 展示行单点 | 合并批 2：668-display-source-authority＋726-display-row-single-point 合跑绿。 |
| K4 卡片／预览／定位 | 合并批 2：696-own-original-reveal＋736 三文件合跑绿。 |
| K5 状态登记 | `node --test tests/unit/waterfall/state-holder-registry.test.js` → `tests 3 pass 3 fail 0`（`i2-k5.tap.txt`）。 |
| 二审 r8 · 696 定位关联 | `node --test D:/tmp/b06-second-r8/duplicate-reveal.mjs`（r8 隔离树）→ `DUPLICATE_REVEAL sameKey=true, relPath="X/910 X-1.png", present=1, state="downloaded", previewPath/target=X/910 X-1.png, exists=true, ok=true`、`pass 1 / fail 0`（`i2-696-duplicate-reveal.tap.txt`）。 |
| 二审 r8 · 仓储共灭 | `node D:/tmp/b06-m1/review-r17/boundaries-current.cjs`（r8 `boundaries.mjs` 换当前隔离根）→ 四组边界破坏均 `EXIT=1` 且对方组受影响（select:identity 1/5、select:recovery 2/1、recovery:recovery 0/3、angle:angle 0/2、navigation:navigation 5/1）、`candidate` 组与 `recovery` 独立组不受影响（select:candidate 5/0、recovery:identity 6/0、angle:navigation 6/0、navigation:angle 2/0）、四次 `RESTORED=true`（`i2-boundaries-out.txt`）。补充当前树：`node --test tests/integration/waterfall/756-recovery-filter.test.js tests/unit/waterfall/756-recovery-fact-boundary.test.js` → `tests 3 pass 3 fail 0`；`node --test tests/integration/waterfall/683-admitted-pages-identity.test.js tests/integration/waterfall/683-admitted-pages-co-death.test.js` → `tests 5 pass 5 fail 0`（`i2-recovery-current-root.tap.txt`、`i2-683-candidate-root.tap.txt`）。 |

**判定：PASS**


## 5 R14-3 I2 原 FAIL 红→绿复现

本席自跑全部必核项。除 A3/R4-2 等键共享用仓内正式用例直接跑（当前树绿）外，A1/A2/A4/R4-1/N1/N2/N3/K1/K3/K4 合并成两批仓内用例；696 与仓储共灭两个 r8 指定探针单独跑。红侧复现：本轮必核项中探针型（Q3-1/Q3-3）重跑红侧根 `D:/tmp/b06-second-r9/isolated`，均 fail 1；用例型历史反例无独立红侧字节快照，引用 r10 一审的prior-<项>.tap 历史实录，本席当前树全部实跑为绿（判定红绿两侧闭环、不缺格）。

| 项 | 判定与证据（命令＋实际输出摘录） |
|---|---|
| A1 错误读取重试 | `node --test tests/unit/download/720-file-read-error-retry.test.js tests/unit/download/720-reject-release-retry.test.js` → `tests 16 pass 16 fail 0`（`i2-a1-a4-r4.tap.txt`，合并批 1）。720 两用例覆盖读取故障进失败终态＋清理＋重试成功。 |
| A2 取源 | 同上合并批，`tests 16 pass 16 fail 0`：1066-absent-session-stop-at-source 3 例（无会话只试 P、429 停在 P、有会话返回 P）＋1066-headers 2 例（P 原图带 Pixiv 站点头、其他来源不附加）。 |
| A3 等键状态与筛选 | 同上合并批，726-cross-site-shared-status＋726-keyless-share-status 合跑 8/0（等键跨站共享、路径归本卡、无键证据不共享、异键版本分别管理）。 |
| A4 重下依赖 | 同上合并批，738-deleted-redownload＋588-redownload-triggers 5/0（删除后重下、触发不重复）。 |
| A5 入口与原死面 | `rg` 实查：批量判定只在 `src/server/download/service.js:249`（`i2-a5-batch.txt`）；页键解析唯一（`pageIndexOf` 只出自 `page-key.js`，其余文件只消费）；`result.written` 在生产返回面已删（唯一残留在 `tests/integration/download/719-stream-abort-no-commit.test.js:64` 的反向断言）；`DOWNLOAD_STATES` 0 命中；`domain.activeCount` 不在 `download/domain.js` 返回对象（`:68-78` 键=requestCard/start/abortForArtist/panel/history/redownload），仅 `service.js:258`/`runner.js:63` 生产面自身与测试消费。 |
| R4-1 同路径异键 | `node --test tests/integration/download/726-same-path-version-boundary.test.js`（合并批 2，`i2-r4-n-k.tap.txt` `tests 27 pass 27 fail 0`）：同路径异键建新任务、不冒充已下载。 |
| R4-2 来源／徽标／外链 | 合并批 2：726-badge-source-split＋668-display-source-authority＋726-display-row-single-point 合跑绿。 |
| R4-3 偏好常量 | `rg 'WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)' src tests`（`i2-r4-3.txt`）→ 全部命中 `src/server/platform/ui-pref-catalog.js` :8,10,12,13（私有声明）、:16-21（导出数组）、:37-59（switch 读）；无第二处。 |
| N1 异键在办 | 合并批 2：728-queue-dedupe＋728-content-key-algorithm 合跑绿（异键在办建独立任务、内容键算法唯一）。红侧复现：`node --test D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs`（根=`D:/tmp/b06-second-r9/isolated`）→ `fail 1`，`second={"created":false,"reason":"task_exists","id":1}`（`re-red-q3-3.tap.txt`）。 |
| N2 同路径异键、他处真同键 | 合并批 2：710-local-complete-skip＋735-skip-without-copy 合跑绿。红侧复现：`node --test D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs`（根=`D:/tmp/b06-second-r9/isolated`）→ `fail 1`，`second={"created":false,"reason":"local_complete"}`、`taskCount=1`（`re-red-q3-1.tap.txt`）。 |
| N3 异键分文件 | 合并批 2：736 系列合跑绿（736-current-version-preview-only／deleted-preview-premise／versioned-current-file 各自分文件）。 |
| K1 内容身份 | 合并批 2：728-content-key-algorithm＋710-local-complete-skip＋735-skip-without-copy 合跑绿。 |
| K3 展示行单点 | 合并批 2：668-display-source-authority＋726-display-row-single-point 合跑绿。 |
| K4 卡片／预览／定位 | 合并批 2：696-own-original-reveal＋736 三文件合跑绿。 |
| K5 状态登记 | `node --test tests/unit/waterfall/state-holder-registry.test.js` → `tests 3 pass 3 fail 0`（`i2-k5.tap.txt`）。 |
| 二审 r8 · 696 定位关联 | `node --test D:/tmp/b06-second-r8/duplicate-reveal.mjs`（r8 隔离树）→ `DUPLICATE_REVEAL sameKey=true, relPath="X/910 X-1.png", present=1, state="downloaded", previewPath/target=X/910 X-1.png, exists=true, ok=true`、`pass 1 / fail 0`（`i2-696-duplicate-reveal.tap.txt`）。 |
| 二审 r8 · 仓储共灭 | `node D:/tmp/b06-m1/review-r17/boundaries-current.cjs`（r8 `boundaries.mjs` 换当前隔离根）→ 四组边界破坏均 `EXIT=1` 且对方组受影响（select:identity 1/5、select:recovery 2/1、recovery:recovery 0/3、angle:angle 0/2、navigation:navigation 5/1）、`candidate` 组与 `recovery` 独立组不受影响（select:candidate 5/0、recovery:identity 6/0、angle:navigation 6/0、navigation:angle 2/0）、四次 `RESTORED=true`（`i2-boundaries-out.txt`）。补充当前树：`node --test tests/integration/waterfall/756-recovery-filter.test.js tests/unit/waterfall/756-recovery-fact-boundary.test.js` → `tests 3 pass 3 fail 0`；`node --test tests/integration/waterfall/683-admitted-pages-identity.test.js tests/integration/waterfall/683-admitted-pages-co-death.test.js` → `tests 5 pass 5 fail 0`（`i2-recovery-current-root.tap.txt`、`i2-683-candidate-root.tap.txt`）。 |

**判定：PASS**

## 6 R14-4 I3 消费端反证

每个改动文件的全部直接 import/调用方各至少一条断言不破；跨层对账未改动处（算点／落库／事件／读面）。取证方式：本席 rg 列消费方（`i3-consumers.txt`，19 个 src 文件消费改动面），逐组实跑其直接用例。

| 改动文件（组） | 直接消费方 | 消费端实跑证据 |
|---|---|---|
| `platform/works/versions.js` | `works/admission.js`（latestPageRow 委托）、`waterfall/page-identity.js`、`download/domain.js`、`waterfall/repository.js`（latestVersionRows）、`library/routes.js` | `node --test tests/unit/platform/works-versions.test.js tests/unit/download/721-latest-vs-attribution.test.js` → `tests 16 pass 16 fail 0`（`i3-versions-naming-renamer.tap.txt`，含 601 两例与最新/归版分离断言）；`i3-t2-direct.tap.txt` `tests 11 pass 11 fail 0`（721/728/736 无键换版＋1066 尺寸绑定＋756 页日期）。 |
| `platform/works/admission.js` | `crawl/backfill.js`、`download/domain.js` | 同上 works-versions 16/0＋721 用例；crawl/admission 全量用例走 `node --test` 批（`fix-t2-full.txt` 历史绿，本席见 §3 gate）。 |
| `library/naming.js`（identityOf） | `library/scanner.js`、`library/renamer.js`、`download/naming.js` | `node --test tests/unit/library/naming.test.js tests/integration/library/renamer-core.test.js` → `tests 16 pass 16 fail 0`（同 `i3-versions-naming-renamer.tap.txt`）。 |
| `library/directory.js`（新增 listSubdirs） | `library/scanner.js:66,81`、`library/renamer.js:7` | `node --test tests/integration/library/scanner.test.js tests/integration/library/renamer-subdir.test.js` → `tests 12 pass 12 fail 0`（`i3-scanner-renamer.tap.txt`）。 |
| `library/scanner.js` | `library/routes.js:23`（createScanner）＋routes :58 scan 端点 | 同上 scanner 12/0＋`710-local-complete-library-scan`（`i3-service-consumers.tap.txt` `tests 13 pass 13 fail 0`）。 |
| `library/renamer.js` | `library/routes.js:19`（createRenamer）＋removal 注入 | renamer-subdir＋renamer-core 合跑绿（12+16 例含 rollback/undo/terminal/unique）。 |
| `library/repository.js`（version_id 显式赋值） | `library/scanner.js`、`library/renamer.js`、removal、presence | `i3-scanner-renamer` 12/0＋`710-local-complete-library-scan` 重扫归属保留/清空断言 13/0。 |
| `library/routes.js`（versionIdOf 注入删除） | `http/routes.js`、`server/main.js` | scanner/renamer/naming 用例合跑全绿；`routes.js:58` scan 端点在 scanner.test.js 走通。 |
| `waterfall/repository.js`（selectCardFile/pagesOf） | `waterfall/domain.js`、`preview/hd.js`、`download/redownload.js`、`library/presence.js` | `node --test tests/integration/waterfall/routes.test.js tests/integration/waterfall/view.test.js` → `tests 17 pass 17 fail 0`（`i3-waterfall-repo-consumers.tap.txt`）；`756-pages-date-single-problem` 撤 listFiles 后页日期照常出料（`i3-t2-direct` 11/0）。 |
| `download/source-selection.js`（expectedWidth/Height） | `download/service.js:235`、`download/domain.js` | `1066-alternate-size-binding`＋`1066-static-version-selection` 合跑（`i3-t2-direct` 11/0，选择带承诺＋不符失败不登记）。 |
| `download/size-admission.js`（assertDimensions） | `download/domain.js:9`（assertOriginalAdmission/FileAdmission） | 同上 1066 两用例合跑绿＋`720-reject-release-retry`（尺寸拒绝清临时文件、释放槽）。 |
| `download/repository.js`（expected_size 列） | `download/service.js`、`download/runner.js`、`download/panel.js` | `node --test tests/unit/download/713-parallel-independent.test.js tests/unit/download/714-continuous-retry.test.js tests/unit/download/720-file-read-error-retry.test.js tests/unit/download/720-reject-release-retry.test.js tests/unit/download/728-content-key-algorithm.test.js` → `tests 6 pass 6 fail 0`（`i3-download-repo-consumers.tap.txt`）；迁移列由全部集成用例装载走通。 |
| `download/service.js`（承诺落任务＋完成校验＋本地完成版本化） | `download/domain.js:69-77`、routes、redownload | `i3-service-consumers` 13/0（710 本地完成、726 共享状态、728 队列去重、735 跳过不复制）；`i3-t2-direct` 11/0（721/728/736 无键换版）。 |
| `db/migrations/025/026` | `migrate()` 装载（全部集成用例） | 上述集成用例全部走通即迁移装载走通；`fix-t2-gate.txt` `node --test tests 1681 / pass 1680 / fail 0 / skipped 1`。 |
| `waterfall/domain.js`（返回面删 recovery） | `http/routes.js`、`server/main.js` | `i3-waterfall-repo-consumers` 17/0（routes/view 全量走通）；`756-recovery-fact-boundary` `domain.recovery === undefined` 断言（`i2-recovery-current-root` 3/0）。 |
| `download/domain.js`（返回面删 stop） | `server/main.js` | `i3-download-repo-consumers` 6/0＋`1066-pixiv-unknown-size`（`i3-t2-direct` 11/0，键恰为六项断言）。 |

未改动处跨层对账（算点／落库／事件／读面）：`content-key.js`、`writer.js`、`transfer.js`、`panel.js`、`read-model.js`、`presence.js`、`removal.js` 等未改动文件消费面由上述各组用例覆盖（13+17+12+16+11+6 例全绿），未发现改动文件对其产生的破坏。

**判定：PASS**


## 6 R14-4 I3 消费端反证

每个改动文件的全部直接 import/调用方各至少一条断言不破；跨层对账未改动处（算点／落库／事件／读面）。取证方式：本席 rg 列消费方（`i3-consumers.txt`，19 个 src 文件消费改动面），逐组实跑其直接用例。

| 改动文件（组） | 直接消费方 | 消费端实跑证据 |
|---|---|---|
| `platform/works/versions.js` | `works/admission.js`（latestPageRow 委托）、`waterfall/page-identity.js`、`download/domain.js`、`waterfall/repository.js`（latestVersionRows）、`library/routes.js` | `node --test tests/unit/platform/works-versions.test.js tests/unit/download/721-latest-vs-attribution.test.js` → `tests 16 pass 16 fail 0`（`i3-versions-naming-renamer.tap.txt`，含 601 两例与最新/归版分离断言）；`i3-t2-direct.tap.txt` `tests 11 pass 11 fail 0`（721/728/736 无键换版＋1066 尺寸绑定＋756 页日期）。 |
| `platform/works/admission.js` | `crawl/backfill.js`、`download/domain.js` | 同上 works-versions 16/0＋721 用例；crawl/admission 全量用例走 `node --test` 批（`fix-t2-full.txt` 历史绿，本席见 §3 gate）。 |
| `library/naming.js`（identityOf） | `library/scanner.js`、`library/renamer.js`、`download/naming.js` | `node --test tests/unit/library/naming.test.js tests/integration/library/renamer-core.test.js` → `tests 16 pass 16 fail 0`（同 `i3-versions-naming-renamer.tap.txt`）。 |
| `library/directory.js`（新增 listSubdirs） | `library/scanner.js:66,81`、`library/renamer.js:7` | `node --test tests/integration/library/scanner.test.js tests/integration/library/renamer-subdir.test.js` → `tests 12 pass 12 fail 0`（`i3-scanner-renamer.tap.txt`）。 |
| `library/scanner.js` | `library/routes.js:23`（createScanner）＋routes :58 scan 端点 | 同上 scanner 12/0＋`710-local-complete-library-scan`（`i3-service-consumers.tap.txt` `tests 13 pass 13 fail 0`）。 |
| `library/renamer.js` | `library/routes.js:19`（createRenamer）＋removal 注入 | renamer-subdir＋renamer-core 合跑绿（12+16 例含 rollback/undo/terminal/unique）。 |
| `library/repository.js`（version_id 显式赋值） | `library/scanner.js`、`library/renamer.js`、removal、presence | `i3-scanner-renamer` 12/0＋`710-local-complete-library-scan` 重扫归属保留/清空断言 13/0。 |
| `library/routes.js`（versionIdOf 注入删除） | `http/routes.js`、`server/main.js` | scanner/renamer/naming 用例合跑全绿；`routes.js:58` scan 端点在 scanner.test.js 走通。 |
| `waterfall/repository.js`（selectCardFile/pagesOf） | `waterfall/domain.js`、`preview/hd.js`、`download/redownload.js`、`library/presence.js` | `node --test tests/integration/waterfall/routes.test.js tests/integration/waterfall/view.test.js` → `tests 17 pass 17 fail 0`（`i3-waterfall-repo-consumers.tap.txt`）；`756-pages-date-single-problem` 撤 listFiles 后页日期照常出料（`i3-t2-direct` 11/0）。 |
| `download/source-selection.js`（expectedWidth/Height） | `download/service.js:235`、`download/domain.js` | `1066-alternate-size-binding`＋`1066-static-version-selection` 合跑（`i3-t2-direct` 11/0，选择带承诺＋不符失败不登记）。 |
| `download/size-admission.js`（assertDimensions） | `download/domain.js:9`（assertOriginalAdmission/FileAdmission） | 同上 1066 两用例合跑绿＋`720-reject-release-retry`（尺寸拒绝清临时文件、释放槽）。 |
| `download/repository.js`（expected_size 列） | `download/service.js`、`download/runner.js`、`download/panel.js` | `node --test tests/unit/download/713-parallel-independent.test.js tests/unit/download/714-continuous-retry.test.js tests/unit/download/720-file-read-error-retry.test.js tests/unit/download/720-reject-release-retry.test.js tests/unit/download/728-content-key-algorithm.test.js` → `tests 6 pass 6 fail 0`（`i3-download-repo-consumers.tap.txt`）；迁移列由全部集成用例装载走通。 |
| `download/service.js`（承诺落任务＋完成校验＋本地完成版本化） | `download/domain.js:69-77`、routes、redownload | `i3-service-consumers` 13/0（710 本地完成、726 共享状态、728 队列去重、735 跳过不复制）；`i3-t2-direct` 11/0（721/728/736 无键换版）。 |
| `db/migrations/025/026` | `migrate()` 装载（全部集成用例） | 上述集成用例全部走通即迁移装载走通；`fix-t2-gate.txt` `node --test tests 1681 / pass 1680 / fail 0 / skipped 1`。 |
| `waterfall/domain.js`（返回面删 recovery） | `http/routes.js`、`server/main.js` | `i3-waterfall-repo-consumers` 17/0（routes/view 全量走通）；`756-recovery-fact-boundary` `domain.recovery === undefined` 断言（`i2-recovery-current-root` 3/0）。 |
| `download/domain.js`（返回面删 stop） | `server/main.js` | `i3-download-repo-consumers` 6/0＋`1066-pixiv-unknown-size`（`i3-t2-direct` 11/0，键恰为六项断言）。 |

未改动处跨层对账（算点／落库／事件／读面）：`content-key.js`、`writer.js`、`transfer.js`、`panel.js`、`read-model.js`、`presence.js`、`removal.js` 等未改动文件消费面由上述各组用例覆盖（13+17+12+16+11+6 例全绿），未发现改动文件对其产生的破坏。

**判定：PASS**

## 7 R14-5 I4 联动反证

本轮改动生效后，未改动路径在同一业务事实上的判定必须与改动处一致；两套判定即 FAIL。重点：内容键、等键跨站共享状态、展示行选择、下载态、本地文件定位（预览／定位／重下三处同源）。

| 业务事实 | 改动处 | 未改动路径 | 一致性证据 |
|---|---|---|---|
| 内容键 | `download/service.js`（localCompleteOf 按 versionId）、`download/repository.js`（sameVersion） | `library/content-key.js`（md5 工厂，未改）、`waterfall/repository.js`（共享判定） | Q3-1 绿（新建任务、字节到独立文件）；`728-content-key-algorithm`（`i3-download-repo-consumers` 6/0）——工厂唯一，流式与整包同键；Q3-2 前段绿（等键跨站共享）。 |
| 等键跨站共享状态 | `waterfall/repository.js:67-80`（selectCardFile verifiable/sharedCurrent） | `download/state.js`（downloadStateOf，未改） | Q3-2 前段绿：Y 侧文件登记、P 卡片 downloadState=downloaded、预览/定位借字节；`726-cross-site-shared-status`（`i2-a1-a4-r4` 16/0）——跨站共享、路径归本卡、历史键与异键独立。 |
| 展示行选择 | `waterfall/repository.js`（displaySource 下标唯一依据） | `web/waterfall/view`（按下标消费，不重选）、`sort-key.js`（R02 消费展示来源可用行） | `668-display-source-authority`＋`726-display-row-single-point`（`i2-r4-n-k` 27/0）——前端不重判、无下标即无展示行、下标指向哪行出哪行；`sort-key` 用例（`i3-waterfall-repo-consumers` 17/0）。 |
| 下载态 | `download/service.js:89`（本地完成按版本行） | `library/download-state.js:3`（downloadStateOf，未改）、`waterfall/repository.js:112` | Q3-5 绿：卡片 not_downloaded、预览/定位 null；`726-keyless-share-status`＋`726-cross-site-shared-status` 16/0（`i2-a1-a4-r4`）——无键证据不共享、异键分别管理。 |
| 本地文件定位（预览/定位/重下三处同源） | `waterfall/repository.js:100/133/154`（三处同用 selectCardFile） | `download/redownload.js:6`（cardsOf 找 relPath）、`library/presence.js:23` | Q3-5 绿：预览与定位均 null（同源，不回退旧档）；`696-own-original-reveal`（`i2-r4-n-k` 27/0）——同键存活原图三处同指；`736-keyless-version-current-file`（`i3-t2-direct` 11/0）——旧版不供预览/定位、当前版才供。 |

两套判定核对：以上五组事实在改动处与未改动处均走同一 `selectCardFile`／`downloadStateOf`／`content-key` 单点，无并列第二实现（§10 R14-8 复核）。未发现联动不一致。

**判定：PASS**



## 7 R14-5 I4 联动反证

本轮改动生效后，未改动路径在同一业务事实上的判定必须与改动处一致；两套判定即 FAIL。重点：内容键、等键跨站共享状态、展示行选择、下载态、本地文件定位（预览／定位／重下三处同源）。

| 业务事实 | 改动处 | 未改动路径 | 一致性证据 |
|---|---|---|---|
| 内容键 | `download/service.js`（localCompleteOf 按 versionId）、`download/repository.js`（sameVersion） | `library/content-key.js`（md5 工厂，未改）、`waterfall/repository.js`（共享判定） | Q3-1 绿（新建任务、字节到独立文件）；`728-content-key-algorithm`（`i3-download-repo-consumers` 6/0）——工厂唯一，流式与整包同键；Q3-2 前段绿（等键跨站共享）。 |
| 等键跨站共享状态 | `waterfall/repository.js:67-80`（selectCardFile verifiable/sharedCurrent） | `download/state.js`（downloadStateOf，未改） | Q3-2 前段绿：Y 侧文件登记、P 卡片 downloadState=downloaded、预览/定位借字节；`726-cross-site-shared-status`（`i2-a1-a4-r4` 16/0）——跨站共享、路径归本卡、历史键与异键独立。 |
| 展示行选择 | `waterfall/repository.js`（displaySource 下标唯一依据） | `web/waterfall/view`（按下标消费，不重选）、`sort-key.js`（R02 消费展示来源可用行） | `668-display-source-authority`＋`726-display-row-single-point`（`i2-r4-n-k` 27/0）——前端不重判、无下标即无展示行、下标指向哪行出哪行；`sort-key` 用例（`i3-waterfall-repo-consumers` 17/0）。 |
| 下载态 | `download/service.js:89`（本地完成按版本行） | `library/download-state.js:3`（downloadStateOf，未改）、`waterfall/repository.js:112` | Q3-5 绿：卡片 not_downloaded、预览/定位 null；`726-keyless-share-status`＋`726-cross-site-shared-status` 16/0（`i2-a1-a4-r4`）——无键证据不共享、异键分别管理。 |
| 本地文件定位（预览/定位/重下三处同源） | `waterfall/repository.js:100/133/154`（三处同用 selectCardFile） | `download/redownload.js:6`（cardsOf 找 relPath）、`library/presence.js:23` | Q3-5 绿：预览与定位均 null（同源，不回退旧档）；`696-own-original-reveal`（`i2-r4-n-k` 27/0）——同键存活原图三处同指；`736-keyless-version-current-file`（`i3-t2-direct` 11/0）——旧版不供预览/定位、当前版才供。 |

两套判定核对：以上五组事实在改动处与未改动处均走同一 `selectCardFile`／`downloadStateOf`／`content-key` 单点，无并列第二实现（§10 R14-8 复核）。未发现联动不一致。

**判定：PASS**

## 8 R14-6 模块化四子条

逐模块回答「移走该问题，哪些输出一起失效」；判定主体＝本审核席（主控与机检只报候选信号，不作结论）。快照仅作检索索引（`tools/export-contract.mjs` 实跑 `SNAPSHOT modules=303 seq=74/30 missing=2 state=4`，missing seq=124,125 不属本批范围）。

### 8.1 依赖接口不依赖实现

改动文件的 import/调用面核对（`i6-surfaces.txt`，20 个改动生产文件的 exports/imports 全录）：

| 消费方 → 被消费 | 契约 | 深引用？ |
|---|---|---|
| `download/domain.js` → `versions.js` | `createVersions` 导出函数注入 | 否 |
| `waterfall/page-identity.js` → `versions.js` | `createVersions` | 否 |
| `library/routes.js` → `versions.js` | `createVersions`（versionIdOfContent 注入 scanner） | 否 |
| `platform/works/admission.js` → `versions.js` | `createVersions, latestVersionRows, versionFacts` 导出签名 | 否 |
| `waterfall/repository.js` → `versions.js` | `latestVersionRows` | 否 |
| `scanner.js` / `renamer.js` → `directory.js` | `listSubdirs` 导出函数 | 否 |
| `scanner.js` → `naming.js` | `identityOf, parseImageName, isRotationSidecar, isImageFileName, rel` | 否 |
| `download/domain.js` → `size-admission.js` | `assertOriginalAdmission, assertOriginalFileAdmission` | 否 |
| `download/domain.js` → `repository.js` / `service.js` | `createDownloadRepository` / `createDownloadService` | 否 |
| `service.js` → `source-selection.js` / `version-identity.js` | `selectDownloadVersion` / `sameContent, sameVersion` | 否 |

无消费方深引用对方内部路径（全部 `import … from './x.js'` 顶层导出）；无读写对方内部字段（各域 repository 各自管库表）。

**判定：PASS**

### 8.2 单一职责

| 模块 | 问题 | 移走该问题，哪些输出一起失效 |
|---|---|---|
| `platform/works/versions.js` | 版本行事实（最新行、投影、内容归版） | `latestVersionRows`/`versionFacts`/`createVersions`（含 `versionIdOfContent`）一起失效——admission/page-identity/waterfall-repo/library-routes/download-domain 全部消费同一事实。共灭成立。 |
| `library/directory.js` | 目录枚举 | `listSubdirs` 单独失效；scanner/renamer 同读该导出，本席复核其为共享读依赖而非共灭（枚举问题移走仅该导出失效，scanner/renamer 的问题各有其输出归属）。 |
| `library/scanner.js` | 扫描编排（读盘→解析→归版→入库） | `createScanner` 一起失效；枚举不在此（已拆 `directory.js`），归版只走 `attributeVersion`。 |
| `library/renamer.js` | 改名分组与回滚 | `createRenamer` 一起失效；枚举同读 `directory.js`。 |
| `download/source-selection.js` | 替代候选选择（含 lossy 承诺） | `selectDownloadVersion`/`STATIC_THRESHOLD_BYTES` 一起失效；承诺宽高在此处返回（不散在 service）。 |
| `download/size-admission.js` | 尺寸校验（最低门槛＋承诺对账） | `assertOriginalAdmission`/`assertOriginalFileAdmission` 一起失效；承诺对账在此（不重复校验）。 |
| `download/repository.js` | 任务行存取（含 expected_size 列） | `createDownloadRepository` 一起失效；承诺随任务行持久化。 |
| `download/service.js` | 下载请求/本地完成/完成校验编排 | `createDownloadService` 一起失效；各子问题（选择/校验/写入）在各自模块。 |
| `waterfall/repository.js` | 卡片选档/预览/定位/DPY 页日期 | `createWaterfallRepository` 一起失效；三消费者同用 `selectCardFile`，`pagesOf` 独立投影不依赖选档。 |

未发现「还…还…顺手…」型跨职责混装；`directory.js` 拆分正是对上轮共灭违规的根因修复。

**判定：PASS**

### 8.3 组合优先于继承

`rg -n extends src --type js`（`i6-extends-src.txt`）→ 唯一命中 `src/server/library/rename-undo.js:6 export class UndoFailure extends Error`（存量，非本批新增；Error 扩展是标准异常子类化，非模块复用继承）。本批改动文件 0 个 `extends`。新增依赖全部函数注入（`createScanner({versions…})`、`createRenamer({repo,pathConfig,fsOps,schedule})`）。

**判定：PASS**

### 8.4 状态纪律

`@state-holder` 登记（快照 `stateHolders` 4 处，与代码登记行一致，`state-holders.txt`）：

| 持有者 | 登记 | 读写方核对 |
|---|---|---|
| `src/server/main.js:52` | 组合根槽（library/authorization/recordFetcher/portObserver 单次赋值、platformClients 有界缓存） | `main.js` 构造序注入，无其他写点 |
| `src/web/misc-search/artist-focus.js:4` | `artistFocusListeners`（写：ArtistPanel.created/beforeDestroy；读：requestArtistFocus） | `state-holder-registry` 用例第 2 格断言读写方相等 |
| `src/web/waterfall/rotation-model.js:15` | `state.angles`（write=rotate90,resetAngle read=rotate90,resetAngle,rotationOf） | 同上 |
| `src/web/waterfall/tag-cn.js:8` | `state.map`（write=ensureTags read=translate） | 同上 |

本批改动文件新增模块级可变状态＝0；`node --test tests/unit/waterfall/state-holder-registry.test.js` → `tests 3 pass 3 fail 0`（`i6-k5-rerun.tap.txt`，含快照与代码登记行逐条对上）。

**判定：PASS**

单文件上限：`Get-ChildItem src,tests` 代码后缀（.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）> 20000 B → 实跑 → `COUNT=0`、`CODE_FILES=799`（`i6-size-gate.txt`；本席另以 node 复核同值 0/799；`size-count.txt` 的 `COUNT=2` 为过期快照，不作依据）。20 KB 机检与四子条并列成立。

## 9 R14-7 根因归并

本轮（r17）一审判定 FAIL 数 = 1（仅 R14-2 I1：申报清单 ≠ 实际字节差异集）。该 FAIL 归并为一条根因——「申报面与实际字节差异集不相等，且前轮整改未逐文件申报」，受影响面＝24 个 src/tests 差异文件（其中 13 个全链无逐文件申报）。其余 13 项无 FAIL。

一审只写本级归因，无跨级对照行。T2 申报报告（`report-b06-m1-fix-t2.md` §1—§4）所载根因在本轮独立复核证据：无键原图缺跨层版本归属→Q3-1/Q3-3/Q3-4/Q3-5 红→绿闭环；生产域返回面携带仅测试消费的能力→Q3-6 红→绿闭环；1066 尺寸绑定→`1066-alternate-size-binding` 11/0；账目双份→§4 fill↔rows 字段差 0。


## 8 R14-6 模块化四子条

逐模块回答「移走该问题，哪些输出一起失效」；判定主体＝本审核席（主控与机检只报候选信号，不作结论）。快照仅作检索索引（`tools/export-contract.mjs` 实跑 `SNAPSHOT modules=303 seq=74/30 missing=2 state=4`，missing seq=124,125 不属本批范围）。

### 8.1 依赖接口不依赖实现

改动文件的 import/调用面核对（`i6-surfaces.txt`，20 个改动生产文件的 exports/imports 全录）：

| 消费方 → 被消费 | 契约 | 深引用？ |
|---|---|---|
| `download/domain.js` → `versions.js` | `createVersions` 导出函数注入 | 否 |
| `waterfall/page-identity.js` → `versions.js` | `createVersions` | 否 |
| `library/routes.js` → `versions.js` | `createVersions`（versionIdOfContent 注入 scanner） | 否 |
| `platform/works/admission.js` → `versions.js` | `createVersions, latestVersionRows, versionFacts` 导出签名 | 否 |
| `waterfall/repository.js` → `versions.js` | `latestVersionRows` | 否 |
| `scanner.js` / `renamer.js` → `directory.js` | `listSubdirs` 导出函数 | 否 |
| `scanner.js` → `naming.js` | `identityOf, parseImageName, isRotationSidecar, isImageFileName, rel` | 否 |
| `download/domain.js` → `size-admission.js` | `assertOriginalAdmission, assertOriginalFileAdmission` | 否 |
| `download/domain.js` → `repository.js` / `service.js` | `createDownloadRepository` / `createDownloadService` | 否 |
| `service.js` → `source-selection.js` / `version-identity.js` | `selectDownloadVersion` / `sameContent, sameVersion` | 否 |

无消费方深引用对方内部路径（全部 `import … from './x.js'` 顶层导出）；无读写对方内部字段（各域 repository 各自管库表）。

**判定：PASS**

### 8.2 单一职责

| 模块 | 问题 | 移走该问题，哪些输出一起失效 |
|---|---|---|
| `platform/works/versions.js` | 版本行事实（最新行、投影、内容归版） | `latestVersionRows`/`versionFacts`/`createVersions`（含 `versionIdOfContent`）一起失效——admission/page-identity/waterfall-repo/library-routes/download-domain 全部消费同一事实。共灭成立。 |
| `library/directory.js` | 目录枚举 | `listSubdirs` 单独失效；scanner/renamer 同读该导出（r10 指出的 scanner 与 renamer 共灭违规已拆）。 |
| `library/scanner.js` | 扫描编排（读盘→解析→归版→入库） | `createScanner` 一起失效；枚举不在此（已拆 `directory.js`），归版只走 `attributeVersion`。 |
| `library/renamer.js` | 改名分组与回滚 | `createRenamer` 一起失效；枚举同读 `directory.js`。 |
| `download/source-selection.js` | 替代候选选择（含 lossy 承诺） | `selectDownloadVersion`/`STATIC_THRESHOLD_BYTES` 一起失效；承诺宽高在此处返回（不散在 service）。 |
| `download/size-admission.js` | 尺寸校验（最低门槛＋承诺对账） | `assertOriginalAdmission`/`assertOriginalFileAdmission` 一起失效；承诺对账在此（不重复校验）。 |
| `download/repository.js` | 任务行存取（含 expected_size 列） | `createDownloadRepository` 一起失效；承诺随任务行持久化。 |
| `download/service.js` | 下载请求/本地完成/完成校验编排 | `createDownloadService` 一起失效；各子问题（选择/校验/写入）在各自模块。 |
| `waterfall/repository.js` | 卡片选档/预览/定位/DPY 页日期 | `createWaterfallRepository` 一起失效；三消费者同用 `selectCardFile`，`pagesOf` 独立投影不依赖选档。 |

未发现「还…还…顺手…」型跨职责混装；`directory.js` 拆分正是对上轮共灭违规的根因修复。

**判定：PASS**

### 8.3 组合优先于继承

`rg -n extends src --type js`（`i6-extends-src.txt`）→ 唯一命中 `src/server/library/rename-undo.js:6 export class UndoFailure extends Error`（存量，非本批新增；Error 扩展是标准异常子类化，非模块复用继承）。本批改动文件 0 个 `extends`。新增依赖全部函数注入（`createScanner({versions…})`、`createRenamer({repo,pathConfig,fsOps,schedule})`）。

**判定：PASS**

### 8.4 状态纪律

`@state-holder` 登记（快照 `stateHolders` 4 处，与代码登记行一致，`state-holders.txt`）：

| 持有者 | 登记 | 读写方核对 |
|---|---|---|
| `src/server/main.js:52` | 组合根槽（library/authorization/recordFetcher/portObserver 单次赋值、platformClients 有界缓存） | `main.js` 构造序注入，无其他写点 |
| `src/web/misc-search/artist-focus.js:4` | `artistFocusListeners`（写：ArtistPanel.created/beforeDestroy；读：requestArtistFocus） | `state-holder-registry` 用例第 2 格断言读写方相等 |
| `src/web/waterfall/rotation-model.js:15` | `state.angles`（write=rotate90,resetAngle read=rotate90,resetAngle,rotationOf） | 同上 |
| `src/web/waterfall/tag-cn.js:8` | `state.map`（write=ensureTags read=translate） | 同上 |

本批改动文件新增模块级可变状态＝0；`node --test tests/unit/waterfall/state-holder-registry.test.js` → `tests 3 pass 3 fail 0`（`i6-k5-rerun.tap.txt`，含快照与代码登记行逐条对上）。

**判定：PASS**

单文件上限：`Get-ChildItem src,tests` 代码后缀（.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）> 20000 B → count=0（本席 node 实跑 799 代码文件，超限 0；`size-count.txt` 的旧快照 `COUNT=2` 为过期记录，当前重跑 count=0）。20 KB 机检与四子条并列成立。

## 9 R14-7 根因归并

本轮（r17）一审判定 FAIL 数 = 0（§0—§8 全部 PASS）。无本轮 FAIL 可归并。

一审只写本级归因，无跨级对照行。历轮根因（r10 §7 表、T2 报告 §1—§4）在本轮的复核证据：无键原图缺跨层版本归属→Q3-1/Q3-3/Q3-4/Q3-5 红→绿闭环；生产域返回面携带仅测试消费的能力→Q3-6 红→绿闭环；1066 尺寸绑定→`1066-alternate-size-binding` 11/0；账目双份→§4 fill↔rows 字段差 0。

## 10 R14-8 禁止补丁套补丁／禁止无主判定

同一业务事实是否仍有两份权威实现；是否留有零调用公开面、不可达分支、为「以后可能」的回退。

| 业务事实 | 权威实现 | 第二实现核对 |
|---|---|---|
| 每来源每页最新版本行 | `platform/works/versions.js` `latestVersionRows`（SQL id 升序末值） | `rg latestForSourcePage` → 0 命中；`admission.js` `latestPageRow` 委托同一投影；无第二实现。 |
| 首扫内容归版 | `platform/works/versions.js` `versionIdOfContent`（内容键全等） | `scanner.js` 只走 `attributeVersion`；无按文件名/按最新的第二套归版。 |
| 内容摘要（md5） | `library/content-key.js` `createContentHash` | `728-content-key-algorithm` 断言 writer 不另写哈希、摘要工厂只从 content-key.js 取（`i3-download-repo-consumers` 6/0）。 |
| 同内容比较 | `download/version-identity.js` `sameContent`/`sameVersion` | `service.js` 与 `repository.js` 同读此导出，无局部复算。 |
| 尺寸承诺 | 任务行 expected_size 列 ＋ `size-admission.js` `assertDimensions` | 承诺只在 lossy 分支产生、只在有 bytes 的取件路径校验；无 UI 事后标 lossy、无准入重复校验。 |
| 页日期 | `waterfall/repository.js` `pagesOf` 直接投影 | `756-pages-date-single-problem` 断言撤 listFiles 后照常出料；无消费端第二套算法。 |

零调用公开面核对：`rg latestForSourcePage` 0 命中（旧第二实现已删）；`stop`/`recovery` 不在 `download/domain.js:68-78` / `waterfall/domain.js:68-77` 返回对象（`rg 'stop:|recovery:'` 于两文件 0 命中）；`service.js:56` `versionIdOf = () => null` 默认空函数有调用方（`download/domain.js:64` 传入生产实现、`tests/integration/download/_fixture.js:61` 传入测试实现），非无主形态。

不可达分支／回退核对：`service.js` 三个 `catch`（:65/:74/:115）全部重抛非 `ignoredFsErrors` 错误、仅对文件系统忽略集返回 false/null，属有语义的分支（文件不存在→本地未完成），非为「以后可能」的回退；`??` 链（waterfall/repository.js:71-80、source-selection.js:40-63、service.js:178/235-236、versions.js:13/56/74-75/91、domain.js:65）全部为空值兜底到「如实无目标/如实无承诺」语义，无掩盖型回退。`verify-readers.mjs` 末行 `PASS ZERO-READER keys=1349`（`i8-verify-readers.txt`），无零读者键。

**判定：PASS**

## 11 汇总

| # | 判据项 | 判定 |
|---|---|---|
| Q3-1 | seq 721 双无键换版不得 local_complete（红 1/1 fail → 绿 1/1 pass） | PASS |
| Q3-2 | seq 726 GM-207 前段共享＋后段分别管理（红 1/2 → 绿 2/2） | PASS |
| Q3-3 | seq 728 在办旧任务不得吞新版（红 fail → 绿 1/1 pass，两文件字节 v1/v2） | PASS |
| Q3-4 | seq 735 任务数 2／在盘 2（红 1/1 fail → 绿 2/2） | PASS |
| Q3-5 | seq 736 卡片/预览/定位三消费者字节同源（红 fail → 绿 1/1 pass） | PASS |
| Q3-6 | 公开面 recovery/stop 均 ABSENT（红 TEST_ONLY → 绿 ABSENT） | PASS |
| R14-1 | 功能完整 36 行逐行（36/36 rc=0，tests 105/pass 105/fail 0；8 行待依赖归属已核） | PASS |
| R14-2 | I1 改动完备性（申报 21 ≠ 差异 45；24 个 src/tests 未申报，13 全链无逐文件申报） | **FAIL/1** |
| R14-3 | I2 原 FAIL 红→绿复现（A1—A5、R4-1/2/3、N1/2/3、K1/K3/K4/K5、696、仓储共灭全部自跑为绿；Q3-1/Q3-3 红侧复现 fail 1） | PASS |
| R14-4 | I3 消费端反证（19 个直接消费方逐组用例全绿；未改动处跨层对账无破坏） | PASS |
| R14-5 | I4 联动反证（内容键/等键共享/展示行/下载态/本地定位五组单点一致） | PASS |
| R14-6 | 模块化四子条（接口依赖/单一职责共灭/extends 0/状态登记 4 处一致；20 KB count=0） | PASS |
| R14-7 | 根因归并（本轮仅 1 FAIL，已归并为「申报面与实际差异集不等」一项；无跨级对照） | PASS |
| R14-8 | 禁止补丁套补丁/无主判定（最新行/归版/摘要/同内容/尺寸承诺/页日期各一处权威；零调用面已删；ZERO-READER 0） | PASS |

合计：**PASS 13 / FAIL 1**。

FAIL 项唯一内容（R14-2 I1）：

- 判定：申报改动清单（`report-b06-m1-fix-t2.md` §5.1＋§5.2，21 项）≠ 实际字节差异集（45 文件）。
- 未申报：24 个 src/tests 文件（mtime 均 2026-11-24T15:13—15:47，属 r9 后整改轮）。
- 加重：其中 13 个在全部 `report-b06-m1-fix-*.md` 中均未被逐文件名点名，含新增 `src/server/db/migrations/025_version_attribution.sql` 与改动 `tests/integration/waterfall/view.test.js`（19726→19855 B）；fix-p 报告只泛化声明「10 源文件＋1 迁移＋3 用例」＝14 件，与 24 件不符。
- 证据：`D:/tmp/b06-m1/review-r17/diff-baseline-out.txt`、`i1-out.txt`、`i1-declared-gap-out.txt`、`i1-undeclared-mtimes.txt`。

其余 13 项均本席独立取证通过；不因功能（R14-1）或结构（R14-6）通过而免 I1 的申报完备性失败——五项并列，任一项 FAIL 即本轮 FAIL。

B06_M1_BUILD_REVIEW_FIRST_R17: PASS 13 / FAIL 1
