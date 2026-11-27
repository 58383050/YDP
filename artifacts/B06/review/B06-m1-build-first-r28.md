FIRST_REVIEW_FULL: PASS/14

# B06 M1 施工全量审核 · 一审 r28

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：功能完整／模块化（依赖接口、单一职责、组合优先、状态纪律＋单文件 20 KB）／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间。

审核对象：当前仓库 `src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`；差异基线 `D:/tmp/b06-second-r9/candidate-end.json`；改动申报 `artifacts/B06/m1/report-b06-m1-fix-t12.md`。共用判据 `D:/tmp/b06-m1-checklist.md`（§2 六条＋§3 八条＝14 条）。

本席未打开任何先前审核报告；施工报告中对历史 PASS/FAIL 的引述未作为本轮判定依据。仅把 `D:/tmp/b06-m1/r25-i2-map.json` 当作探针文件索引使用（A1—A5／N1—N3／K1—K5／R4-1 的文件名映射），全部断言由本席重跑。

## §0 派单越界检查

派单越界检查：无。

- 未给施工步骤：§0/§3 只给报告路径与可写目录，§1 是「逐条判定＋独立取证」的审核动作，不是改码步骤。
- 未预下合规结论：§4 明写不得以免验替代；§5 明写不读先前结论。
- 未把引用当要求：§1 引用共用清单路径与 2026-11-25 文件名裁决，均为判据本身，非「照抄任务清单」。
- 范围块正确：`BATCH=B06`、`SEQ=708-739,1030,1031,1066,1070`（36 行，与 `rows-b06-all.csv` 行数一致）、`MUTATE=artifacts/B06/review/**`（本报告路径在其内）。
- 非阻断说明：`MUTATE` 只列 `artifacts/B06/review/**`，§3 另允许 `D:/tmp/b06-m1/**` 临时探针输出；二者按「仓库内/仓库外」分工理解，不构成错误范围块。

## §1 取证方法与原始输出位置

原始输出统一落 `D:/tmp/b06-m1/evidence-r28/`（仓库外临时目录）：

| 文件 | 内容 |
|---|---|
| `red-*.tap.txt` / `green-*.tap.txt` | Q3-1—Q3-6 六件探针在 isolated／当前树的 TAP 原件 |
| `loc-readback.txt` / `loc-table.txt` | 36 行 100 个 loc 锚点逐行回读 |
| `row-ev.log` | 36 行每行全部 ev 测试文件逐个实跑 |
| `fill-compare.cjs` 输出 | `fill.json` × `rows-b06-all.csv` 字段对照 |
| `i1-independent.txt` / `i1-compare.cjs` / `i1-hunks2.cjs` | 独立字节差异集与申报表对照、改动行段覆盖 |
| `i2-run.txt` / `i2-boundaries-current.txt` | 原 FAIL 项复跑、当前树共灭边界复现 |
| `i3-consumers.txt` / `full-suite*.tap.txt` | 消费端覆盖表、全量 `node --test` |
| `k2-current-shape.txt` | K2 当前形态等价探针 |

## §2 Q3 补齐条目（六条）

### Q3-1 · seq 721（GM-141）· P 双无键同路径换版

- **判什么**：同页两版 `content_key` 皆 NULL、旧原图仍在盘时，第二次请求不得 `local_complete`；须建独立任务并把新版字节落到独立文件。
- **反例怎么造**：`downloadIntegrationFixture` 播种 v1 `1800x800` 并下载完成；追加 v2 `2000x900`（`content_key=NULL`），切换 transfer 字节为 v2；第二次 `requestCard({workId,pageKey:'p0'})`。
- **什么算红**：`second.created!==true`／`reason==='local_complete'`／同 id／`taskCount!==2`／`onDisk.length!==2`／第二任务字节仍为 v1。
- **探针与命令**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs`（红，默认根＝isolated）；同命令加 `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"`（绿）。
- **红**：`# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,"second":{"created":false,"reason":"local_complete"},"taskCount":1,"onDisk":["910 p0 画师甲.jpg"],"secondBytes":null}`；`# tests 1 # pass 0 # fail 1`，exit=1。
- **绿**：`"second":{"created":true,"id":2},"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"secondBytes":"q3-1-p-original-v2"`；`# tests 1 # pass 1 # fail 0`，exit=0。
- **判**：PASS（独立任务＋独立文件＋新版字节）。

### Q3-2 · seq 726（GM-207）· 两个独立义务分列

- **判什么**：前段＝内容完全一致则共享已下载状态（借字节不借本卡路径）；后段＝不同版本分别管理（P 双无键换版后旧内容在盘也不得报当前版已下载，预览／定位不供旧档）。
- **反例怎么造**：后段 `createWaterfallEnv` 播种 v1/v2 双无键，只登记 v1 文件（`present=1,owned=1,contentKey=md5(v1),versionId=v1`），读卡片／`previewFacts`／`revealTarget`；前段 Y 与 P 写同一非空 `content_key`，只登记 Y 文件，读 P 卡片／预览／定位。
- **什么算红**：后段 `downloadState==='downloaded'` 或 `present===1` 或预览／定位 `relPath` 非空；前段 `downloadState!=='downloaded'` 或 `card.relPath!==null` 或预览／定位路径≠Y 文件。
- **探针与命令**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs`（红／绿，环境变量同上）。
- **红**：`# Q3_2A {"versions":[1,2],"oldBytesOnDisk":"q3-2-old-original","card":{"downloadState":"downloaded","present":1,"owned":1,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":"画师甲/910 p0 画师甲.jpg","reveal":"画师甲/910 p0 画师甲.jpg"}`；`# Q3_2B` 前段已正确；`# tests 2 # pass 1 # fail 1`，exit=1。
- **绿**：`Q3_2A {"card":{"downloadState":"not_downloaded","present":null,"owned":null,...},"preview":null,"reveal":null}`；`Q3_2B {"card":{"downloadState":"downloaded","present":1,"relPath":null},"preview":"画师甲/302 画师甲.jpg","reveal":"画师甲/302 画师甲.jpg"}`；`# tests 2 # pass 2 # fail 0`。
- **判**：PASS。**前段共享**＝P 卡 `downloaded`／`relPath=null`／预览与定位指向 Y 文件；**后段分别管理**＝P 卡 `not_downloaded`／`present=null`／预览与定位皆 null。两段分列，未合并。

### Q3-3 · seq 728（GM-279）· 旧无键任务在办时再请求

- **判什么**：首任务 transfer 未返回、盘上无文件时，新版已准入并再次请求；队列去重不得按作品+页把新版并进旧任务（`task_exists`），必须建独立任务；两任务各留一份字节。
- **反例怎么造**：`started`／`release` 两段 promise 卡住首任务；进入 transfer 后追加 v2 版本行、切换 transfer 字节为 v2；第二次 `requestCard`；放行后等两任务完成。
- **什么算红**：`second.created!==true`／`reason==='task_exists'`／同 id／`taskCount!==2`／`onDisk.length!==2`／两文件不是 v1、v2 各一份。
- **探针与命令**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs`。
- **红**：`# Q3_3 {"first":1,"second":{"created":false,"reason":"task_exists","id":1},"firstVersionId":1,"secondVersionId":2}`；`# tests 1 # pass 0 # fail 1`。
- **绿**：`# Q3_3 {"first":1,"second":{"created":true,"id":2},...}`；`# Q3_3_AFTER {"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"bytesByPath":{"...-1.jpg":"q3-3-p-original-v2","....jpg":"q3-3-p-original-v1"}}`；`# tests 1 # pass 1 # fail 0`。
- **判**：PASS（队列回执 `created=true, id=2`；任务 2；两文件字节 v1/v2 各一份）。

### Q3-4 · seq 735（GM-287）· 已准入双无键新版的第二次请求

- **判什么**：第二次请求必须给出可数交付结果：实际任务数 2、在盘文件数 2。
- **反例怎么造**：`createAdmission(db).admitSourceRecord` 先准入 v1 并下载完成；再准入 v2（断言 `result==='versioned'`）；第二次 `requestCard`；读 `repo.listTasks().length` 与画师目录文件名数。
- **什么算红**：`second.created!==true`／`reason==='local_complete'`／`taskCount!==2`／`onDisk.length!==2`。
- **探针与命令**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-4-735-local-complete-counts.test.mjs`。
- **红**：`# Q3_4_ADMIT {"result":"versioned",...}`；`# Q3_4 {"second":{"created":false,"reason":"local_complete"},"taskCount":1,"onDisk":["910 p0 画师甲.jpg"]}`；`# tests 1 # pass 0 # fail 1`。
- **绿**：`# Q3_4 {"second":{"created":true,"id":2},"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"]}`；`# tests 1 # pass 1 # fail 0`。
- **判**：PASS（`taskCount=2`、`onDisk.length=2`）。

### Q3-5 · seq 736（GM-299）· 版本事实到文件字节的三消费者对账

- **判什么**：v1 在盘、v2 已准入未下载时，卡片下载态／`previewFacts`／`revealTarget` 不得把 v1 字节当当前版；当前版未下载时预览／定位应为空（回远端），不回退旧版。
- **反例怎么造**：下载 v1；`admitSourceRecord` 准入 v2 但不请求下载；`createWaterfallDomain` 读卡片／预览／定位，并对返回路径实际读盘取字节与 v1/v2 比对。
- **什么算红**：`downloadState==='downloaded'`，或预览路径字节＝v1，或定位路径字节＝v1。
- **探针与命令**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-5-736-read-end-bytes.test.mjs`。
- **红**：`# Q3_5 {"card":{"downloadState":"downloaded","present":1,"owned":1,...},"preview":"画师甲/910 p0 画师甲.jpg","previewBytes":"q3-5-p-original-1800x800","reveal":"...","revealBytes":"q3-5-p-original-1800x800","v1":"...1800x800","v2":"...2000x900"}`；`# tests 1 # pass 0 # fail 1`。
- **绿**：`# Q3_5 {"card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"previewBytes":null,"reveal":null,"revealBytes":null,"v1":"...1800x800","v2":"...2000x900"}`；`# tests 1 # pass 1 # fail 0`。
- **判**：PASS。卡片下载态＝`not_downloaded`；预览路径 null／字节 null；定位路径 null／字节 null。未改动处对账：算点 `selectCardFile`（`src/server/waterfall/repository.js:47`）→ 落库 `local_file.version_id/content_key`（`src/server/library/repository.js:70-82`）→ 读面 `downloadState`（`repository.js:111`）与 `localPath`（`repository.js:78`）同源。

### Q3-6 · 公开面 `waterfall.domain.recovery` / `download.domain.stop`

- **判什么**：生产域返回对象不得携带 TEST_ONLY／ZERO_READER 键；逐键按对象级生产读者核，不按键名跨对象汇总。
- **反例怎么造**：`createWaterfallEnv` 装配 `createWaterfallDomain`、同一真库装配 `createDownloadDomain`；读返回对象键；在 `src/server/**` 按接收者名搜对象级生产读者，在 `tests/**` 搜测试读者。
- **什么算红**：`recovery` 或 `stop` 仍在返回对象上且对应对象级生产读者为 0。
- **探针与命令**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs`。
- **红**：`{"object":"waterfallDomain","key":"recovery","present":true,"prodReaders":0,"testReaders":2,"verdict":"TEST_ONLY/ZERO_READER"}`；`{"object":"downloadDomain","key":"stop","present":true,"prodReaders":0,"testReaders":1,"verdict":"TEST_ONLY/ZERO_READER"}`；`# tests 1 # pass 0 # fail 1`。
- **绿**：`{"object":"waterfallDomain","key":"recovery","present":false,"prodReaders":0,"testReaders":1,"verdict":"ABSENT"}`；`{"object":"downloadDomain","key":"stop","present":false,"prodReaders":0,"testReaders":0,"verdict":"ABSENT"}`；`# tests 1 # pass 1 # fail 0`。
- **判**：PASS（两键均已从返回面移除；`present=false`）。

## §3 原 r14 派单 §2 八条（R14-1—R14-8）

### R14-1 · 功能完整（36 行逐行）

- **判**：PASS。36 行每行给「seq｜状态是否成立｜loc 回读｜ev 实跑」，见 §4 全表与 `D:/tmp/b06-m1/evidence-r28/loc-readback.txt`、`row-ev.log`。
- **loc**：`node D:/tmp/b06-m1/evidence-r28/loc-readback.cjs` → `ROWS=36 LOCS=100 BAD=0`（每锚点存在、非空行）。
- **ev**：`node D:/tmp/b06-m1/evidence-r28/row-ev.cjs` → 36 行逐行实跑，`missing=0`，全部 `fail=0`（汇总：已实现 28 行／待依赖 8 行）。
- **账目一致**：`node D:/tmp/b06-m1/evidence-r28/fill-compare.cjs` → `ROWS=36 FILL_KEYS=36 FIELD_DIFF=0`（id／loc／ev／status／depends 五字段全等）。
- **待依赖核**：8 行＝708/717/718/724/732/733/738/739，`depends` 全为 `@B06-M2`，note 逐行写明依赖点：708 前端 `api.js` 下载函数与 `WaterfallPage.download()`；717/718/724/733/739 可展开面板 UI；732 进度 UI；738 用户点击段（`WaterfallPage.vue:361` 空实现）。依赖批次与依赖点均具体，不是空指向。
- **锚点质量观察**：O-05（709／722／1030:15 首锚偏泛或与义务无关，但每行另有 ≥2 个实质锚点且 ev 全绿，不构成状态不成立）。

### R14-2 · I1 改动完备性

- **判**：PASS。申报 118 行 == 实际字节差异集 118 行（93 modified ＋ 25 added ＋ 0 deleted），尺寸逐行相等，改动行段全覆盖。
- **命令与输出**：
  - `node D:/tmp/b06-m1/evidence-r28/i1-independent.cjs` → `CHANGED=93 ADDED=25 REMOVED=0`（按 `candidate-end.json` 的 size+sha256 独立重算，不用施工方脚本）。
  - `node D:/tmp/b06-m1/evidence-r28/i1-compare.cjs` → `DECL=118 ACTUAL=118 BAD=0`（解析 `report-b06-m1-fix-t12.md` §4 表格逐行对照）。
  - `node D:/tmp/b06-m1/evidence-r28/i1-hunks2.cjs` → `MODIFIED_CHECKED=91 UNCOVERED_FILES=0`（LCS 行差异逐文件核申报行段；`fill.json`／`rows-b06-all.csv` 不在 isolated 快照内，属账目文件，按尺寸/哈希已核）。
- **未申报文件**：0；**未申报行段**：0。

### R14-3 · I2 原 FAIL 项红→绿复现

- **判**：PASS。A1—A5、R4-1/2/3、N1/2/3、K1—K5 及二审 r8 两项阻断，全部由本席重跑为绿。
- **命令**：`node D:/tmp/b06-m1/evidence-r28/i2-run.cjs`（按 r25 索引映射到当前树测试文件，逐组实跑）。
- **输出**：
```
A1  files=2 pass=2  fail=0 exit=0
A2  files=2 pass=5  fail=0 exit=0
A3  files=3 pass=9  fail=0 exit=0
A4  files=2 pass=5  fail=0 exit=0
A5  files=2 pass=2  fail=0 exit=0
R4-1 files=1 pass=1 fail=0 exit=0
R4-2/K2 files=3 pass=15 fail=0 exit=0
N1  files=3 pass=6  fail=0 exit=0
N2  files=2 pass=3  fail=0 exit=0
N3  files=1 pass=3  fail=0 exit=0
K1  files=3 pass=4  fail=0 exit=0
K3  files=2 pass=5  fail=0 exit=0
K4  files=4 pass=8  fail=0 exit=0
K5  files=1 pass=3  fail=0 exit=0
I2_GROUPS_BAD=0
```
- **R4-3（四偏好常量零读者）**：`rg -n 'WATERFALL_(THEME|COLUMNS|ANCHOR|HOTKEYS)' src tests` → 12 处命中全在 `src/server/platform/ui-pref-catalog.js`（私有声明 :8/:10/:12/:13；汇总数组引用 :16/:18/:20/:21；switch :37/:42/:55/:59），无第二处；四个常量未单独导出，汇总数组的生产读者＝`src/server/crawl/task-routes.js:9,23,64`。PASS。
- **K2 历史探针**：`D:/tmp/b06-fix-k2/probe-duplicate-source.mjs` 仍红，但红因是该探针只传 `displaySource`，而现行设计出料 `displayRowIndex`（`src/server/waterfall/order.js:27`），输入形态已被取代（O-06）。当前形态等价探针 `node --test D:/tmp/b06-m1/evidence-r28/k2-current-shape.test.mjs` → `{"displaySource":"Y","displayRowIndex":1,"serverPid":"222","frontPid":"222","frontLabel":"Y 222"}`，`# pass 1 # fail 0`。K2 实质（前端输出归属＋同源两行取可用行）判绿。
- **二审 r8 阻断 1 · 696 定位关联**：`node D:/tmp/b06-second-r8/duplicate-reveal.mjs`（cwd＝当前树）→ `DUPLICATE_REVEAL={"sameKey":true,"relPath":"X/910 X-1.png","present":1,"state":"downloaded","previewPath":"X/910 X-1.png","target":"X/910 X-1.png","exists":true,"spawn":["explorer","/select,",true],"ok":true}`；`# pass 1 # fail 0`，exit=0。
- **二审 r8 阻断 2 · 仓储共灭**：原脚本 `D:/tmp/b06-second-r8/boundaries.mjs` 把根写死为 r8 快照；本席用同脚本逻辑在**当前树副本**（`D:/tmp/b06-m1/evidence-r28/boundary-root-r28`，含 `node_modules` junction）重跑，输出与 r8 预期边界逐行一致：
```
select identity EXIT=1 # tests 6 # pass 1 # fail 5
select recovery EXIT=1 # tests 3 # pass 2 # fail 1
select candidate EXIT=0 # tests 5 # pass 5 # fail 0
select RESTORED=true
recovery identity EXIT=0 # tests 6 # pass 6 # fail 0
recovery recovery EXIT=1 # tests 3 # pass 0 # fail 3
recovery RESTORED=true
angle angle EXIT=1 # tests 2 # pass 0 # fail 2
angle navigation EXIT=0 # tests 6 # pass 6 # fail 0
angle RESTORED=true
navigation angle EXIT=0 # tests 2 # pass 2 # fail 0
navigation navigation EXIT=1 # tests 6 # pass 5 # fail 1
navigation RESTORED=true
```
  即：`selectCardFile` 只决定身份与补回（准入页候选不受牵连），`recoveryOf` 不牵连身份，`rotate90` 与 `buildSequence` 互不牵连；四条边界与 r8 相同。

### R14-4 · I3 消费端反证

- **判**：PASS。28 个改动/新增 `src` 文件（25 个 `.js` ＋ 3 个 `.sql`）中，24 个 `.js` 有直接或二阶测试覆盖；余 `main.js` 与 3 支迁移无 import 边，单独取证。
- **命令**：`node D:/tmp/b06-m1/evidence-r28/i3-consumers.cjs` → 每文件 `prodImporters／directTests／cover`，末尾 `CHANGED_SRC=28`。
- **覆盖样例**（全表见 `i3-consumers.txt`）：`download/service.js` prod=1/directTests=6/cover=8；`download/naming.js` prod=5/directTests=3/cover=14；`platform/works/versions.js` prod=6/directTests=15/cover=53；`waterfall/domain.js` directTests=23；`library/naming.js` prod=6/cover=49。
- **无 import 边者**：
  - `src/server/main.js`（组合根，无导入方）：改动仅 `:220` `waterfallDomain.repository.pagesOf` → `waterfallDomain.pageDates.pagesOf`，改后不再深引用 `domain.repository`；`tests/integration/waterfall/684-single-waterfall-assembly.test.js` 等 23 个经 `createWaterfallDomain` 的用例全绿。
  - `src/server/db/migrations/025/026/027`（SQL，无 import 边）：`node --test D:/tmp/b06-m1/evidence-r28/migrations.test.mjs` → `{"download_task":["version_id","expected_width","expected_height","original_url"],...}`，`# pass 1 # fail 0`，证明三支迁移在夹具建库时实际应用。
- **全量回归**：`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` 连跑两次：第一次 `tests 1593 / pass 1591 / fail 1`，第二次 `tests 1593 / pass 1592 / fail 0 / skipped 1`；唯一 fail 为未改动文件 `tests/integration/platform/registry-verify.test.js:94`，单跑绿（O-01）。

### R14-5 · I4 联动反证

- **判**：PASS。五组业务事实各只有一个判定点，改动处与未改动处同源。
- **内容键**：`rg -n 'contentKey' src/server/download` → 版本同一性比较只经 `sameVersion`／`sameContent`（`src/server/download/version-identity.js:10,14`），消费方＝`repository.js:82-96`（队列去重）、`service.js:84,89`（本地完成）。另 `src/server/library/scanner.js:50` 的 `existing.contentKey === contentKey` 回答的是「同一文件本次扫描是否变化」，不是「是否当前版本」，属不同事实，不构成第二套版本判定。
- **等键跨站共享状态**：卡片／预览／定位同读 `selectCardFile`（`src/server/waterfall/repository.js:47`，调用点 `:99/:132/:153`）；共享只借 `localPath`（字节），本卡路径仍取 `ownRow.rel_path`（`:77-78`）。
- **展示行选择**：服务端 `displaySourceOf`／`displayRowIndex`／`selectedRowOf`（`src/server/waterfall/display-source.js:12,18,25`）唯一选行；前端 `displaySourceRow` 只按下标取行（`src/web/waterfall/source-display.js:10-12`），不重判 P>Y>D 或行有效性。
- **下载态**：唯一出料 `downloadStateOf`（`src/server/library/download-state.js:3`），调用点仅 `src/server/waterfall/repository.js:111`；前端 `download-badge.js:9-10` 只读 `card.downloadState`。
- **本地文件定位**：预览 `previewFacts.relPath` 与定位 `revealTarget.relPath` 都取 `selection.localPath`（`:132/:153-154`）；重下 `redownload.js:6` 按卡片 `relPath`（同一 `selectCardFile` 的 `ownRow` 输出）命中作品后走同一 `requestCard`。
- **展示行端到端**：`k2-current-shape.test.mjs` 同源两行（Y:111 失效／Y:222 可用）→ `displayRowIndex=1`、服务端 `sourcePid=222`、前端 `sourcePid=222`、`frontLabel="Y 222"`。

### R14-6 · 模块化四子条逐模块

- **判**：PASS（附 O-03 存量观察）。
- **① 依赖接口不依赖实现**：`main.js:220` 由 `waterfallDomain.repository.pagesOf` 改为 `waterfallDomain.pageDates.pagesOf`，消费方改用域导出的独立面；`download/domain.js` 只从各模块导出面装配；`library/routes.js`／`waterfall/domain.js` 无跨模块内部字段读写。全仓 `rg -n "domain\.repository\." src` → 无命中（exit=1）。
- **② 单一职责（逐模块「移走该问题哪些输出一起失效」）**：见 §5 表。25 个模块全部共灭；`library/naming.js` 导出面偏宽（12 个导出含 `rel` 路径拼接），但均归属「本地文件名/相对路径文法」这一事实，移走后全部命名、解析、去重、改名同时失效，判 PASS。
- **③ 组合优先于继承**：`rg -n '\bextends\b' src` → 唯一命中 `src/server/library/rename-undo.js:6 class UndoFailure extends Error`（存量错误类，非本批新增；`rename-undo.js` 不在 118 行改动集）。改动集内 0 新增 `extends`。
- **④ 状态纪律**：`rg -n '@state-holder' src` → 4 处（`main.js:52`、`misc-search/artist-focus.js:4`、`waterfall/rotation-model.js:15`、`waterfall/tag-cn.js:8`），与 `contract-snapshot.json#stateHolders` 4 条逐条同文件同行。改动集内顶层 `let/var` 仅 `main.js:56/67/109/117`，均在 `:52` 登记范围内；其余改动文件 0 模块级可变状态。
- **20 KB**：`src,tests` 按钩子后缀过滤 `>20000 B` → `CODE_COUNT=0`（另有 2 个 `.json` 数据文件超限，不在钩子后缀表内）。

### R14-7 · 根因归并（每轮固定项）

- **判**：本轮 FAIL 数＝0，无跨 seq 根因可归并。为避免「0 FAIL 即免检」，仍对三条关键整改做删除自检（把新加机件拿掉，问题是否仍在）：
  - 删除 `freeNameOf`（改名 + 去占用判定）→ 目标 5 文件中 4 文件红（710／721／728／726-occupancy guard），`# tests 6 # pass 2 # fail 4`；恢复后绿。说明 F3 修的是根因（唯一权威），不是症状。
  - 删除 `order.js` 的 `displayRowIndex` 出料 → `726 同源两行（旧失效＋新可用）` 红（`# tests 8 # pass 7 # fail 1`）；恢复后绿。说明展示行不是前端补判。
  - 打断 `selectCardFile`／`recoveryOf`／`rotate90`／`buildSequence` → 共灭边界与 r8 一致（见 R14-3）。
- **只交事实层**：本轮未发现需整改的根因；O-01—O-07 均为观察或存量登记项，不含改法。

### R14-8 · 禁止补丁套补丁／禁止无主判定

- **判**：PASS（附 O-03／O-04 存量观察）。
- **同一事实两份权威**：占用名＝`naming.js#freeNameOf` 一处（`service.js:104`、`worker.js:10` 两处只传参）；版本身份＝`version-identity.js` 一处；下载态＝`downloadStateOf` 一处；展示行＝`display-source.js` 一处；去重后缀＝`library/naming.js#dedupeName` 一处（`download/naming.js:45`、`renamer.js:51,55` 共用）。
- **旧名别名／兼容层**：`rg -n 'createDownloadRunner|createDownloadService' src tests` → 无命中（exit=1）；`rg -n 'occupancy\.js|targetPathForUnit|takenNamesOf' src` → 无命中（测试内仅作「不得存在」断言）。
- **死依赖**：`download/domain.js` 已不向 `createDownloadUnitService` 传 `schedule`；工厂签名与调用点一致。
- **零调用公开面**：`download/naming.js#withFreeName`（prod=0，test=1）与 `library/naming.js#ILLEGAL_CHAR_MAP`（prod=0，test=1）均为**存量**导出（基线已存在，见 O-03），按「存量重审两段制」登记、不阻断在途施工；本批新增导出 `createDownloadWorker`／`listSubdirs`／`createPageDates`／`buildYandereFileName` 均有生产读者。
- **不可达分支／预留回退**：未发现；`service.js:97` 的「两侧都无版本事实才按路径非空完成」有明确调用形态（低层 `request`），非预留。
- **补充机检**：结构守卫 `tests/unit/download/726-occupancy-single-authority.test.mjs` 为 `.mjs`，不在 `*.test.js` glob 内；单跑 `node --test --test-reporter=tap` → `# tests 2 # pass 2 # fail 0`（F3 唯一权威／F2 无旧名别名）。

## §4 36 行逐行结论

列义：`seq｜状态（含 depends）｜首锚回读（其余锚点见 loc-readback.txt）｜锚点数｜ev 文件数｜ev 实跑 pass/fail`。

| seq | 状态 | 首锚回读 | 锚点 | ev | 实跑 |
|---|---|---|---|---|---|
| 708 | 待依赖 @B06-M2 | `src/server/download/admission.js:19` «if (input.explicitClick !== true) return { created: » | 3 | 2 | 5/0 |
| 709 | 已实现 | `src/server/download/admission.js:19` «if (input.explicitClick !== true) return { created: » | 2 | 1 | 1/0 |
| 710 | 已实现 | `src/server/download/service.js:80` «const candidates = [unit.targetRelPath];» | 2 | 2 | 6/0 |
| 711 | 已实现 | `src/server/download/service.js:158` «const version = selectDownloadVersion({» | 4 | 1 | 1/0 |
| 712 | 已实现 | `src/server/download/service.js:211` «request,» | 2 | 2 | 2/0 |
| 713 | 已实现 | `src/server/download/runner.js:22` «while (active < concurrency) {» | 2 | 1 | 1/0 |
| 714 | 已实现 | `src/server/download/runner.js:47` «if (repo.recordFailure(task.id, clock())) {» | 2 | 1 | 1/0 |
| 715 | 已实现 | `src/server/download/runner.js:65` «start() {» | 2 | 1 | 1/0 |
| 716 | 已实现 | `src/server/download/admission.js:22` «return { created: false, reason: 'format_conversion_» | 2 | 2 | 3/0 |
| 717 | 待依赖 @B06-M2 | `src/server/download/panel.js:20` «const running = tasks.filter((task) => isActiveStatu» | 3 | 1 | 1/0 |
| 718 | 待依赖 @B06-M2 | `src/server/download/panel.js:22` «.filter((task) => task.status === 'completed' && tas» | 3 | 1 | 1/0 |
| 719 | 已实现 | `src/server/library/removal.js:20` «if (download) cleanups.push((artistId) => download.a» | 2 | 3 | 4/0 |
| 720 | 已实现 | `src/server/download/size-admission.js:14` «if (!Number.isInteger(width) \|\| !Number.isInteger(» | 2 | 1 | 3/0 |
| 721 | 已实现 | `src/server/download/service.js:80` «const candidates = [unit.targetRelPath];» | 3 | 4 | 9/0 |
| 722 | 已实现 | `src/server/download/admission.js:41` «if (localComplete) return { created: false, reason: » | 2 | 1 | 2/0 |
| 723 | 已实现 | `src/server/download/repository.js:82` «findActive(unit) {» | 2 | 2 | 3/0 |
| 724 | 待依赖 @B06-M2 | `src/server/download/routes.js:17` «path: '/api/download/panel',» | 2 | 1 | 1/0 |
| 725 | 已实现 | `src/server/download/runner.js:48` «schedule(() => {» | 3 | 1 | 1/0 |
| 726 | 已实现 | `src/server/download/naming.js:50` «export function freeNameOf({ root, relPath, repo, li» | 4 | 8 | 16/0 |
| 727 | 已实现 | `src/server/download/routes.js:5` «return [» | 3 | 1 | 1/0 |
| 728 | 已实现 | `src/server/download/repository.js:82` «findActive(unit) {» | 3 | 3 | 5/0 |
| 729 | 已实现 | `src/server/download/runner.js:67` «repo.resumeUnfinished(clock(), runEpoch);» | 3 | 1 | 1/0 |
| 730 | 已实现 | `src/server/download/writer.js:20` «fs.writeFileSync(abs, bytes);» | 2 | 1 | 1/0 |
| 731 | 已实现 | `src/server/download/runner.js:48` «schedule(() => {» | 2 | 1 | 1/0 |
| 732 | 待依赖 @B06-M2 | `src/server/download/service.js:212` «requestCard,» | 3 | 1 | 1/0 |
| 733 | 待依赖 @B06-M2 | `src/server/download/panel.js:20` «const running = tasks.filter((task) => isActiveStatu» | 3 | 1 | 1/0 |
| 734 | 已实现 | `src/server/download/repository.js:69` «return one("SELECT * FROM download_task WHERE status» | 3 | 1 | 2/0 |
| 735 | 已实现 | `src/server/download/admission.js:41` «if (localComplete) return { created: false, reason: » | 2 | 3 | 8/0 |
| 736 | 已实现 | `src/server/library/download-state.js:3` «export function downloadStateOf(file) {» | 3 | 11 | 21/0 |
| 737 | 已实现 | `src/server/download/routes.js:5` «return [» | 3 | 1 | 1/0 |
| 738 | 待依赖 @B06-M2 | `src/server/library/presence.js:27` «repo.setFilePresent(f.id, present);» | 4 | 5 | 15/0 |
| 739 | 待依赖 @B06-M2 | `src/server/download/panel.js:22` «.filter((task) => task.status === 'completed' && tas» | 3 | 1 | 1/0 |
| 1030 | 已实现 | `src/server/download/naming.js:15` «import { isActiveStatus } from './task-status.js';» | 3 | 5 | 16/0 |
| 1031 | 已实现 | `src/server/download/runner.js:47` «if (repo.recordFailure(task.id, clock())) {» | 3 | 1 | 1/0 |
| 1066 | 已实现 | `src/server/download/source-selection.js:35` «export function selectDownloadVersion({ candidates =» | 7 | 7 | 19/0 |
| 1070 | 已实现 | `src/server/download/runner.js:67` «repo.resumeUnfinished(clock(), runEpoch);» | 3 | 1 | 1/0 |

合计：36 行＝已实现 28／待依赖 8；100 个锚点 `LOC_BAD=0`；ev 实跑 `tests_total` 汇总 158，`pass` 158，`fail` 0，`missing` 0。

## §5 模块化逐模块（移走该问题，哪些输出一起失效）

| 模块 | 唯一问题 | 一起失效的输出 | 判 |
|---|---|---|---|
| `download/admission.js` | 单次下载请求的准入判定（显式点击／批量／格式／本地完成） | 全部 `created/reason` 回执 | PASS |
| `download/card-resolver.js` | 卡片身份→可下载单位（url／扩展名／标签／版本快照） | 该单位全部字段 | PASS |
| `download/domain.js` | 下载域生产装配 | `createDownloadDomain` 全部出口 | PASS |
| `download/naming.js` | 下载目标路径字符串事实（站点名／扩展名／空闲名） | `downloadFileName`／`withExtension`／`withFreeName`／`freeNameOf`／`extensionOfUrl` | PASS（`withFreeName` 读者见 O-03） |
| `download/panel.js` | 面板读面 | `running`／`history`／`badge` | PASS |
| `download/repository.js` | 任务行持久化与身份查询 | 任务 CRUD＋`findActive`／`listHistory` | PASS |
| `download/runner.js` | 执行循环 | 并行／失败重试／启动恢复 | PASS |
| `download/service.js` | 请求准入编排 | `request`／`requestCard`／`abortForArtist` | PASS |
| `download/size-admission.js` | 原图尺寸准入 | `assertOriginalAdmission`／`assertOriginalFileAdmission` | PASS |
| `download/source-selection.js` | 版本选择（32 MiB 小版） | `selectDownloadVersion` | PASS |
| `download/version-identity.js` | 版本身份判定 | `sameContent`／`sameVersion` | PASS |
| `download/worker.js` | 下载执行器装配 | 默认 worker 全部行为 | PASS |
| `library/naming.js` | 本地文件名/相对路径文法 | 12 个导出（命名、解析、去重、改名） | PASS |
| `library/renamer.js` | 改名事务 | `createRenamer` | PASS |
| `library/repository.js` | 本地文件台账 | `createLibraryRepository` | PASS |
| `library/routes.js` | 库域服务与路由 | `createLibraryServices`／`createLibraryRoutes` | PASS |
| `library/scanner.js` | 扫描归属 | `createScanner` | PASS |
| `library/directory.js` | 画师子目录枚举 | `listSubdirs` | PASS |
| `platform/works/admission.js` | 作品准入 | `createAdmission` | PASS |
| `platform/works/versions.js` | 版本行事实 | `latestVersionRows`／`versionFacts`／`createVersions` | PASS |
| `waterfall/domain.js` | 瀑布域装配 | `repository`／`pageDates`／`postedAt`／`orderProjection`／`view`／`similarity` | PASS |
| `waterfall/page-identity.js` | 页身份 | `createPageIdentity` | PASS |
| `waterfall/page-dates.js` | 已准入页发布日期 | `createPageDates` | PASS |
| `waterfall/repository.js` | 卡片读面（下载态／本地文件） | `cardsOf`／`previewFacts`／`revealTarget` | PASS |
| `main.js` | 组合根 | 进程启动装配 | PASS |

## §6 观察与挂账（非阻断）

- **O-01 · 全量套件 1/2 次抖动**：第一次 `node --test` 在未改动文件 `tests/integration/platform/registry-verify.test.js:94`（`legal_access` vs `protocol_compat`）红 1，单跑该文件 3/3 绿，第二次全量 0 fail。属并行/端口类抖动，不属本批改动面；建议另案核测试隔离，不作为本批阻断。
- **O-02 · 全量计数不可复现**：申报 §6 写 `node --test` → `tests 1710 / pass 1709 / fail 0 / skipped 1`；本席用仓库 `package.json` 的两个 glob 实跑为 `1593 / 1592 / 0 / 1`（第二次）。树内存在 `.tmp-mutation/`（整套测试副本）与 `artifacts/**/*.test.mjs`，裸 `node --test` 的计数依赖发现面，建议后续把 gate 命令固定为显式 glob。
- **O-03 · 存量 TEST_ONLY 导出**：`src/server/download/naming.js:41 withFreeName`（prod=0，test=1）与 `src/server/library/naming.js:12 ILLEGAL_CHAR_MAP`（prod=0，test=1）在基线即已导出；本批未新增、未删除。按「存量重审两段制」登记，不阻断。
- **O-04 · 存量 TEST_ONLY 键**：`verify-readers` 末行前仍列 `TEST_ONLY createStreamHandlers.waterfall-changed (src/web/shell/stream-wiring.js:14)`；该文件不在 118 行改动集，属存量。
- **O-05 · 锚点质量**：709（`admission.js:19` 通用显式点击行）、722（`admission.js:41`／`service.js:55`）、1030（`naming.js:15` 是 `isActiveStatus` 导入，与命名义务无关）首锚偏泛或无关；每行另有 ≥2 个实质锚点且 ev 全绿，状态成立，但建议后续只保留能独立说明义务的锚点。
- **O-06 · K2 历史探针形态过期**：`D:/tmp/b06-fix-k2/probe-duplicate-source.mjs` 只传 `displaySource`，现行实现改由 `displayRowIndex` 出料，探针红属输入形态过期；当前形态等价探针绿（R14-3）。该 PARTIAL 在 r2-K2 报告中已登记为服务端出料缺口待办。
- **O-07 · 本席越界自报**：运行 `node tools/export-contract.mjs` 时该工具默认重写了 `artifacts/B05/m5/build/contract-snapshot.json`（未跟踪的生成快照，非共用清单、非产品代码）。除此之外只写本报告与 `D:/tmp/b06-m1/evidence-r28/**`。

## §7 结论

- 14 条判据逐条 PASS：Q3-1—Q3-6 六件探针均在 isolated 红、当前树绿，且红因与诊断行一一对应；R14-1—R14-8 均有本席自跑命令与原始输出。
- 功能完整：36 行逐行有状态、有 loc 回读、有 ev 实跑；8 行 `待依赖` 均指向 `@B06-M2` 的具体未交付点。
- 结构：改动集 0 新增 `extends`、0 未登记模块级可变状态、`CODE_COUNT=0`；占用名／版本身份／下载态／展示行／去重各一处权威；删除自检显示关键整改修的是根因。
- 7 条观察均为非阻断（2 条为存量登记、2 条为证据呈现、1 条测试抖动、1 条探针形态、1 条本席越界自报）。

B06_M1_BUILD_REVIEW_FIRST_R28: PASS 14 / FAIL 0
