FIRST_REVIEW_FULL: PASS/5

# B06 M1 施工全量审核（一审 r21）

被审对象：当前仓库 `src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`。
差异基线：`D:/tmp/b06-second-r9/candidate-end.json`（822 键，`[size, mtime, sha256]`）＋ `D:/tmp/b06-second-r9/isolated`。
判据载体：`D:/tmp/b06-m1-checklist.md`（§2 六条 ＋ §3 八条，共 14 条）。
本席全部结论均由本席自跑命令产出，未沿用任何历史 PASS 结论，未采信 `fill.json`／施工报告自述。
证据根：`D:/tmp/b06-m1/review-r21/`（TAP 与原始输出）。

## 0 派单越界检查

逐项核派单四项：

| 项 | 结论 | 依据（派单原文摘录） |
|---|---|---|
| 给施工步骤 | 无 | 派单只给判据载体（`全文执行 D:/tmp/b06-m1-checklist.md`）与候选范围，未出现「先做 A 再做 B」的实现顺序 |
| 预下合规结论 | 无 | 派单要求「逐条给出判定与独立取证」，未写「应通过」「已整改完毕」一类结论 |
| 把引用当作要求 | 无 | 引用的是判据唯一载体（清单自述「本清单是 B06 M1 审核判据的唯一载体」），非以引用代替要求正文；`seq 1030` 命名格式为用户 2026-11-25 裁决原文照录 |
| 范围块 | 正确 | §6 `BATCH=B06`／`SEQ=708-739,1030,1031,1066,1070`（＝36 行，与 `rows-b06-all.csv` 逐 seq 一致）／`MUTATE=artifacts/B06/review/**` 覆盖本席报告路径 |

`派单越界检查：无`

## 1 基线与环境

```
$ node --version
v24.21.0

$ node -e "const j=require('D:/tmp/b06-second-r9/candidate-end.json');console.log(Object.keys(j).length)"
822
```

基线 `candidate-end.json` 每条为 `[size, mtime, sha256]`；本席用 sha256 逐文件比对（`D:/tmp/b06-m1/review-r21/i1-diff.mjs`），
不以 mtime 判差异（基线 mtime 为诊断时点，与内容无关）。

## 2 Q3-1 — Q3-6 判定

口径：红＝默认根 `D:/tmp/b06-second-r9/isolated`（未修候选）；绿＝`B06_PROBE_ROOT=D:/program files/tools/codeg-YDP`。
两侧均为本席实跑，输出存 `D:/tmp/b06-m1/review-r21/{red,green}-<probe>.tap.txt`。

### 2.1 汇总

| 条目 | seq | 红侧（r9 未修） | 绿侧（当前树） | 判定 |
|---|---|---|---|---|
| Q3-1 | 721 | fail 1／exit 1 | pass 1／exit 0 | PASS |
| Q3-2 | 726 | fail 1（后段）／pass 1（前段）／exit 1 | pass 2／exit 0 | PASS |
| Q3-3 | 728 | fail 1／exit 1 | pass 1／exit 0 | PASS |
| Q3-4 | 735 | fail 1／exit 1 | pass 1／exit 0 | PASS |
| Q3-5 | 736 | fail 1／exit 1 | pass 1／exit 0 | PASS |
| Q3-6 | 公开面 | fail 1／exit 1 | pass 1／exit 0 | PASS |

### 2.2 Q3-1 · 721（GM-141）同路径双无键换版

| 栏 | 本席判定与取证 |
|---|---|
| 判什么 | 两版 `content_key` 皆 NULL、旧原图仍在盘时，新版本准入后再次点下载，「本地完成」不得把目标路径旧文件当当前版；第二次必须建独立任务并落独立文件 |
| 红怎么造 | 默认根跑 `q3-1-721-same-path-keyless.test.mjs` |
| 红实测 | `# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,"second":{"created":false,"reason":"local_complete"},"taskCount":1,"onDisk":["910 p0 画师甲.jpg"],"secondBytes":null}` → `expected: true / actual: false`，`not ok 1`，`# fail 1` |
| 绿实测 | `# Q3_1 {... "second":{"created":true,"id":2},"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"secondBytes":"q3-1-p-original-v2"}` → `ok 1`，`# pass 1` |
| 判 | PASS（红侧命中清单所列 `created!==true` 且 `reason==='local_complete'`、`taskCount===1`；绿侧 created=true／任务 2／在盘 2／第二任务字节＝v2） |

### 2.3 Q3-2 · 726（GM-207）前后两段分别判

| 栏 | 前段（等键跨站共享） | 后段（不同版本分别管理） |
|---|---|---|
| 判什么 | Y／P 写同一非空 `content_key`、只登记 Y 文件时，P 卡报已下载、共享字节但不借本卡路径 | P 双无键换版、旧档仍在盘时，旧档不得冒充当前版；预览／定位不得供旧图 |
| 红实测 | `# Q3_2B {... "card":{"downloadState":"downloaded","present":1,"relPath":null},"preview":"画师甲/302 画师甲.jpg","reveal":"画师甲/302 画师甲.jpg"}` → `ok 2`（r9 即成立） | `# Q3_2A {... "card":{"downloadState":"downloaded","present":1,...},"preview":"画师甲/910 p0 画师甲.jpg","reveal":"画师甲/910 p0 画师甲.jpg"}` → `not ok 1`，`error:'旧版本文件不得把当前版报为已下载'` |
| 绿实测 | `# Q3_2B {... "card":{"downloadState":"downloaded","present":1,"relPath":null},"preview":"画师甲/302 画师甲.jpg","reveal":"画师甲/302 画师甲.jpg"}` → `ok 2` | `# Q3_2A {... "card":{"downloadState":"not_downloaded","present":null,...},"preview":null,"reveal":null}` → `ok 1` |
| 判 | PASS（前段共享：downloaded／relPath=null／预览定位＝Y 路径） | PASS（后段：not_downloaded／present≠1／预览定位＝null） |

分列结论：**前段共享成立**、**后段分别管理成立**，未合并为一条「共享」。

### 2.4 Q3-3 · 728（GM-279）在办无键任务 vs 新版

| 栏 | 本席判定与取证 |
|---|---|
| 判什么 | 首任务仍在 transfer（盘上无文件）时新版准入再请求；队列去重不得按作品+页把新版并进旧任务（`task_exists`），须建独立任务，完成后各留一份字节 |
| 红实测 | `# Q3_3 {"first":1,"second":{"created":false,"reason":"task_exists","id":1}...}` → `not ok 1`，`# fail 1` |
| 绿实测 | `# Q3_3 {"first":1,"second":{"created":true,"id":2}...}`；`# Q3_3_AFTER {"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"bytesByPath":{"...-1.jpg":"q3-3-p-original-v2","....jpg":"q3-3-p-original-v1"}}` |
| 判 | PASS（队列回执：红 `created=false/reason=task_exists/id=1`；绿 `created=true/id=2`；两文件字节＝v1／v2 各一份） |

### 2.5 Q3-4 · 735（GM-287）可数交付

| 栏 | 本席判定与取证 |
|---|---|
| 判什么 | 已准入双无键新版后第二次请求，必须给出可数结果：实际任务数 2、在盘文件数 2；只写「不复制」不算证据 |
| 红实测 | `# Q3_4 {"second":{"created":false,"reason":"local_complete"},"taskCount":1,"onDisk":["910 p0 画师甲.jpg"]}` → `not ok 1` |
| 绿实测 | `# Q3_4 {"second":{"created":true,"id":2},"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"]}` |
| 判 | PASS（`taskCount=2`、`onDisk.length=2` 均为实测数字；前置 `secondAdmission.result='versioned'`） |

### 2.6 Q3-5 · 736（GM-299）三消费者字节对账

| 栏 | 本席判定与取证 |
|---|---|
| 判什么 | v1 已在盘、v2 已准入未下载时，卡片下载态／`previewFacts`／`revealTarget` 三者同源，不得把 v1 字节当当前版；正确结果是预览／定位为空（回远端） |
| 红实测 | `# Q3_5 {... "card":{"downloadState":"downloaded","present":1,...},"preview":"画师甲/910 p0 画师甲.jpg","previewBytes":"q3-5-p-original-1800x800","reveal":...,"revealBytes":"q3-5-p-original-1800x800"}` → `not ok 1`（预览／定位实读字节＝v1） |
| 绿实测 | `# Q3_5 {... "card":{"downloadState":"not_downloaded","present":null,...},"preview":null,"previewBytes":null,"reveal":null,"revealBytes":null,"v1":"...1800x800","v2":"...2000x900"}` |
| 判 | PASS（卡片下载态、预览路径与字节、定位路径与字节四项齐备；未改动处对账见 §3 R14-5） |

### 2.7 Q3-6 · 公开面 `recovery` / `stop`

| 键 | present | prodReaders | testReaders | verdict |
|---|---|---|---|---|
| `waterfallDomain.recovery` | false | 0 | 1（`tests/unit/waterfall/756-recovery-fact-boundary.test.js:20`） | `ABSENT` |
| `downloadDomain.stop` | false | 0 | 0 | `ABSENT` |

红侧：`# Q3_6 {"verdict":[{"object":"waterfallDomain","key":"recovery","present":true,"prodReaders":0,"testReaders":2,"verdict":"TEST_ONLY/ZERO_READER"},{"object":"downloadDomain","key":"stop","present":true,"prodReaders":0,"testReaders":1,"verdict":"TEST_ONLY/ZERO_READER"}],"prodHits":[]}` → `not ok 1`。
绿侧：`"present":false` 两键均 ABSENT，`prodHits":[]` → `ok 1`。
判：PASS（逐键对象级判定，未按同名属性跨对象汇总；键不存在即通过）。

## 3 R14-1 — R14-8 判定

| 条 | 判 | 关键实测 |
|---|---|---|
| R14-1 功能完整（36 行） | PASS | loc 锚点 129 个全部存在且非空行；68 个证据文件存在并实跑 `119 tests / 119 pass / 0 fail`；状态 28 已实现／8 待依赖；8 行 depends 全为 `@B06-M2` 且依赖点为真缺口；`fill.json` 与 CSV 逐行 `loc/ev/status/depends` 比对 `BAD=0 ROWS=36` |
| R14-2 I1 改动完备性 | PASS | 实算差异 69 文件（新增 18／修改 51／删除 0），与申报表 `DECLARED=69 ACTUAL=69 BAD=0`；行段覆盖 `FILES=69 UNCOVERED=0` |
| R14-3 I2 原 FAIL 红→绿 | PASS | 标签映射的 25 个仓库用例 `61 tests / 61 pass / 0 fail`；`duplicate-reveal.mjs` → `ok:true`、`pass 1/fail 0`、exit 0；`boundaries.mjs` → 四个锚点各自指定组全红、四段 `RESTORED=true`、exit 0 |
| R14-4 I3 消费端反证 | PASS | 26 个改动 src 中 22 个被用例直达/经中间层到达；3 个 SQL 迁移与 `main.js`（组合根）无直引用（见下方边界说明）；每个直接 import 方均有 ≥1 条断言不破 |
| R14-5 I4 联动反证 | PASS | 内容键／版本身份／本地选档／下载态四类事实各只有一处权威；预览／定位／重下三处同源（`selectCardFile`）；Q3-2／Q3-5 与 A3／K3／K4 两侧一致 |
| R14-6 模块化四子条 | PASS | 新增 `extends` 0；新增模块级可变状态 0；状态持有者 4 处登记与代码一致；依赖面只取导出函数（逐模块见 §6） |
| R14-7 根因归并 | PASS | 本轮 0 FAIL，无待归并项；整改的「删除自检」由红侧实证（见 §3.7） |
| R14-8 禁补丁套补丁／禁无主判定 | PASS | 同一事实单权威（见 §3.8）；`verify-readers` 末行 `PASS ZERO-READER keys=1369`；`recovery`／`stop` 已从生产返回面移除 |

### 3.1 R14-1 取证明细

```
$ node D:/tmp/b06-m1/review-r21/check-rows.mjs
STATUS {"待依赖":8,"已实现":28}
PROBLEMS 0
```

```
$ node --test --test-reporter=tap <68 个证据文件>
EXIT=0
# tests 119
# pass 119
# fail 0
# skipped 0
```

`待依赖` 依赖点核实（非标签化）：

```
$ rg -n -A6 "download\(\)" src/web/waterfall/WaterfallPage.vue
362:    download() {},

$ rg -n "download" src/web/api.js        → 无输出（前端无下载 API 客户端）
$ Get-ChildItem src/web -Recurse -Filter "*anel*"  → 仅 artist-panel／AccountPanel／EvidencePanel／MiscGroupPanel，无下载面板
```

即 708／717／718／724／732／733／739 的「面板 UI 与前端下载接线」、738 的「用户点击消费」确为真实缺口，指向 `@B06-M2` 成立。

### 3.2 R14-2 取证明细

```
$ node D:/tmp/b06-m1/review-r21/i1-compare.mjs
DECLARED=69 ACTUAL=69 BAD=0

$ node D:/tmp/b06-m1/review-r21/i1-hunks.mjs
FILES=69 UNCOVERED=0
```

行段比对为逐文件 LCS 行差分：把每个改动文件相对 `D:/tmp/b06-second-r9/isolated` 的实际改动行，逐段核对是否落在申报的 `Lx-Ly` 内。
初版脚本对末行空串误报 2 处（`710-local-complete-library-scan` L250、`naming.test` L152），修正尾空行处理后 `UNCOVERED=0`；两文件实际行数为 249／151。

### 3.3 R14-3 取证明细

标签→用例映射由「TAP 子测试标题在 `tests/**` 中的唯一命中」反推（`D:/tmp/b06-m1/review-r21/map-labels.mjs`），不读历史结论：

| 标签 | 命中用例 | 结果 |
|---|---|---|
| A1 | `720-file-read-error-retry`、`720-reject-release-retry` | pass |
| A2 | `1066-absent-session-stop-at-source`、`1066-headers` | pass |
| A3 | `726-cross-site-shared-status`、`726-keyless-share-status`、`726-shared-status-consumers` | pass |
| A4 | `588-redownload-triggers`、`738-deleted-redownload` | pass |
| R4-1 | `726-same-path-version-boundary` | pass |
| R4-2／K2 | `external-links`（集成＋单元）、`726-badge-source-split` | pass |
| N1 | `726-version-in-flight-coexist`、`728-content-key-algorithm`、`728-queue-dedupe` | pass |
| N2 | `710-local-complete-skip`、`735-skip-without-copy` | pass |
| N3 | `736-versioned-current-file` | pass |
| K1 | `728-queue-content-identity`、`710-local-complete-skip`、`735-skip-without-copy` | pass |
| K3 | `668-display-source-authority`、`726-display-row-single-point` | pass |
| K4 | `696-own-original-reveal`、`736-current-version-preview-only`、`736-versioned-current-file` | pass |
| K5 | `state-holder-registry` | pass |

A5／R4-3 在共用清单与工作区均无探针定义（清单只列标签，未给探针路径；`review-r11/r12` 无对应 TAP）。
本席不臆造定义，改以其覆盖义务的实际用例取证：A5 所涉 736／710 由 N2／N3／K4 与 §4 的 736／710 行覆盖，R4-3 所涉 736 由 N3／K4 与 §4 的 736 行覆盖；两项均绿。此项按「定义缺失」记为观察 O-03，不计 FAIL。

```
$ node --test --test-reporter=tap <25 个映射用例>
EXIT=0
# tests 61 / # pass 61 / # fail 0
```

```
$ node D:/tmp/b06-second-r8/duplicate-reveal.mjs
DUPLICATE_REVEAL={"sameKey":true,"relPath":"X/910 X-1.png","present":1,"state":"downloaded","previewPath":"X/910 X-1.png","target":"X/910 X-1.png","exists":true,"spawn":["explorer","/select,",true],"ok":true}
✔ 696 locates its surviving same-digest original (225.2ms)
ℹ tests 1 / pass 1 / fail 0        EXIT=0
```

```
$ node D:/tmp/b06-second-r8/boundaries.mjs
select identity EXIT=1 (# tests 6 / pass 1 / fail 5)
select recovery EXIT=1 (# tests 3 / pass 2 / fail 1)
select candidate EXIT=0
select RESTORED=true
recovery identity EXIT=0
recovery recovery EXIT=1 (# tests 3 / pass 0 / fail 3)
recovery RESTORED=true
angle angle EXIT=1 (# tests 2 / pass 0 / fail 2)
angle navigation EXIT=0
angle RESTORED=true
navigation angle EXIT=0
navigation navigation EXIT=1 (# tests 6 / pass 5 / fail 1)
navigation RESTORED=true
EXIT=0
```

该脚本为共灭（变异）探针：在四个锚点各注入一次 `throw`，其指定组必须变红，随后恢复。四段 `RESTORED=true`、整体 exit 0 即成立。
本席另把同一探针指向当前树的独立副本（`D:/tmp/b06-m1/review-r21/tree`）复跑，逐组结果与 r8 完全同型（`select 5/1/0`、`recovery 6/0/3`、`angle 0/2`、`navigation 2/1`），说明 T7 改动后耦合未退化（输出：`D:/tmp/b06-m1/review-r21/boundaries-current.txt`）。

### 3.4 R14-4 取证明细

```
$ node D:/tmp/b06-m1/review-r21/consumers.mjs
CHANGED_SRC=26 NO_TEST=4
```

无测试到达的 4 项及理由：

- `src/server/db/migrations/025|026|027*.sql`：迁移由 `db.js#migrate` 在所有开库用例中执行，非可 import 模块；
- `src/server/main.js`：组合根，产品装配；其装配面由 `tests/e2e/fixtures/waterfall-env.js` 与各 `_fixture.js` 承担（`main.js` 无 import 方属正常，非零读者公开面——`verify-readers` 判 PASS）。

其余 22 个改动 src 均有用例到达，且每个直接 import 方都有断言：例如 `download/domain.js` 唯一直接 import 方 `wiring/download-domain.js` 由 `1066-pixiv-unknown-size.test.js` 驱动并通过；
`download/panel.js` 经 `read-model.js` 由 3 个用例覆盖；`library/scanner.js`、`library/renamer.js`、`library/directory.js` 各 6 个用例。

### 3.5 R14-5 取证明细

同一业务事实的单点与两侧一致：

| 事实 | 唯一权威 | 消费方 | 反证 |
|---|---|---|---|
| 内容身份 | `library/content-key.js`（`createContentHash`） | `writer.js`（整包/流式）、`scanner.js#contentKeyOfFile`、`service.js#fileContentKey` | 全文无第二处 `createHash`；`728-content-key-algorithm` 断言流式与整包同键 |
| 版本是否同一 | `download/version-identity.js#sameVersion/sameContent` | 队列复用（repository）、本地完成（service）、路径占用（service） | 头注释与实现一致；`726-same-path-version-boundary` 绿 |
| 当前版行 | `platform/works/versions.js#latestVersionRows` | 瀑布流选档、`versionIdOf`（下载落库） | 两处同源，`721-latest-vs-attribution` 绿 |
| 本地选档 | `waterfall/repository.js#selectCardFile` | 卡片态、`previewFacts`、`revealTarget`、`redownload`（经 `cardsOf`） | Q3-5 三消费者字节对账绿；`696`／`736`／`738` 用例绿 |
| 下载态 | `library/download-state.js#downloadStateOf` | 卡片、徽标、筛选 | 全文唯一实现；`736-*` 用例绿 |

### 3.6 R14-6 取证明细（逐模块见 §6）

```
$ rg -n "\bextends\b" src tests -g "*.js"
tests\unit\web\exit-flow.test.js:51:  class CountingSource extends FakeEventSource {
src\server\library\rename-undo.js:6:export class UndoFailure extends Error {
```

两处均为存量且不在本批改动集内（`rename-undo.js` 不在 I1 差异表）；本批新增文件 0 个 `extends`。
`@state-holder` 4 处（`rotation-model`、`artist-focus`、`tag-cn`、`main`）均为存量登记，本批未新增模块级可变状态；新增文件 `page-dates.js`／`directory.js`／`version-identity.js`／`size-admission.js` 顶层无 `let/var`，唯一顶层 `const` 为冻结常量 `NOT_ORIGINAL_STATIC`（只读集合）。

### 3.7 R14-7 根因归并

本轮 14 条无 FAIL，故无「按缺失的唯一权威归并」对象；下表只列本席对 T7 五根因的**事实层**核对，不含改法：

| T7 根因 | 事实层核对（本席实跑） | 删除自检 |
|---|---|---|
| R12-A1 标签来源 | `1030-selected-y-tags-chain`、`736-tagged-y-name-rescan` 绿 | 红侧 Q3 探针在 r9 基线（无该改动）复现红，说明移除即失效 |
| R12-A2 Y 名文法 | `buildYandereFileName` 为唯一构造处，`download/naming.js` 委托调用；解析／改名同源 | 同上 |
| R12-B 回落占用 | `repository.js#retry` 同时避让 `target_rel_path` 与 `original_rel_path`；`1066-fallback-path-collision` 绿 | 红侧 Q3-1/Q3-3/Q3-4 复现旧行为 |
| R12-C loc 锚点 | 36 行锚点全部存在且非空，`PROBLEMS 0` | — |
| R12-D `originalUrl` 零读者 | `source-selection.js` 返回对象已无 `originalUrl`（仅任务行 `original_url` 保留，有 `retry` 读方） | 全文检索确认 |

「修的是根因还是症状」：T7 的改动落在既有权威文件（`library/naming.js`、`card-resolver.js`、`download/repository.js`），未新建覆写层；
删除自检以 r9 基线红侧实证：把该批机件拿掉后 Q3-1—Q3-5 五条红态完整复现，问题仍在，故修的是根因而非症状。

### 3.8 R14-8 取证明细

- 同一事实无第二权威：内容键、版本身份、当前版行、本地选档、下载态各一处（§3.5）。
- 零调用公开面：`verify-readers` 末行 `PASS ZERO-READER keys=1369`；`waterfallDomain.recovery`、`downloadDomain.stop` 已不在返回对象上（Q3-6 逐键 `present=false`）。
- 不可达分支／「以后可能」回退：`service.js#localCompleteOf` 三分支（有键／有版本行／低层回落）均有现实入口——`requestCard` 在 P 无原生摘要时 `contentKey=null` 且 `versionId` 可空，第三支可达；`admission.js` 的 `source != null && artistName != null` 守卫服务于低层 `request()` 路径（`validate` 不强制 source），非重复校验。
- `source-selection.js` 已删除无读者字段 `originalUrl`（R12-D），未见替代旁路。

## 4 36 行逐行判定（seq 708—739、1030、1031、1066、1070）

公共证据：§3.1 的 `119 tests / 119 pass / 0 fail`（68 个证据文件）；下表 ev 列不再重复全量输出，只给该行证据文件实测结论。
loc 列为本席按锚点回读的代码片段（截断）；全部锚点存在且非空。

| seq | id | 状态 | loc 回读片段（截断） | ev 实测 | 判 |
|---|---|---|---|---|---|
| 708 | GM-022 | 待依赖 @B06-M2 | `admission.js:19 if (input.explicitClick !== true) return {created:false,reason:'explicit_click_required'}`；`service.js:180 if (!resolved) throw badRequest('card_source_unavailable')`；`routes.js:10 const result = await service.requestCard(body ?? {})` | `708-explicit-click-only`、`708-card-payload` pass | 成立（服务端接卡片载荷；前端接线缺，依赖点真） |
| 709 | GM-023 | 已实现 | `admission.js:19`（单张已解析单位）；`service.js:237 if (existing) return {created:false,reason:'task_exists',task:existing}` | `709-cluster-single-member` pass（传 3 簇成员，任务数 1） | 成立 |
| 710 | GM-024 | 已实现 | `service.js:96 fileComplete(...) && sameContent(fileContentKey(...), unit.contentKey)`；`admission.js:41 if (localComplete) return {created:false,reason:'local_complete'}` | `710-local-complete-skip`、`710-local-complete-library-scan` pass | 成立 |
| 711 | GM-028 | 已实现 | `service.js:177 async function resolveCardUnit(card)`；`repository.js:87 nextPending()` | `711-pixiv-page-unit` pass | 成立 |
| 712 | GM-054 | 已实现 | `service.js:262 if (Array.isArray(card.items)) return {created:false,reason:'batch_not_supported'}`；`routes.js:7 path:'/api/download/request'` | `712-no-batch-download`、`712-batch-route` pass | 成立 |
| 713 | GM-055 | 已实现 | `runner.js:18 while (active < concurrency)`；`service.js:54 schedule, clock, runEpoch`（注入） | `713-parallel-independent` pass | 成立 |
| 714 | GM-056 | 已实现 | `runner.js:40 catch { if (repo.recordFailure(...)) { schedule(...) } }`；`repository.js:87 nextPending()` | `714-continuous-retry` pass | 成立 |
| 715 | GM-057 | 已实现 | `runner.js:56 repo.resumeUnfinished(clock(), runEpoch)`；`repository.js:191 resumeUnfinished(now,runEpoch)` | `715-restart-resume` pass | 成立 |
| 716 | GM-066 | 已实现 | `writer.js:17 writeOriginal({root,relPath,bytes})`；`admission.js:21 format_conversion_not_allowed`；`content-key.js:5 createContentHash()` | `716-original-format`、`728-content-key-algorithm` pass | 成立 |
| 717 | GM-077 | 待依赖 @B06-M2 | `panel.js:22 history`；`panel.js:27 badge.failed/running`；`read-model.js:7 panel()` | `717-panel-progress` pass | 成立（服务端读面；面板 UI 缺，依赖点真） |
| 718 | GM-078 | 待依赖 @B06-M2 | `panel.js:20 buildPanel({tasks,runEpoch})`；`repository.js:199 listHistory()` | `718-completed-history` pass | 成立 |
| 719 | GM-088 | 已实现 | `removal.js:20 download.abortForArtist / crawl.abortForArtist`；`crawl/engine.js:249 abortForArtist`；`repository.js:183 abortForArtist` | `719-remove-artist-terminates`、`719-removal-terminates`、`719-crawl-terminates` pass | 成立 |
| 720 | GM-089 | 已实现 | `size-admission.js:13 width<1700 || height<770`；`service.js:142 verifyOriginal(result.bytes, expectedSizeOf(task))`；`runner.js:40` 失败重试 | `720-obtained-size-admission` pass | 成立 |
| 721 | GM-141 | 已实现 | `service.js:61 fileComplete`；`service.js:84 localCompleteOf`；`scanner.js:47 identityOf`；`versions.js:83 versionIdOfContent`；`naming.js:92 parseImageName` | `721-real-original-skip`、`721-keyless-version-local-complete`、`710-local-complete-library-scan`、`721-latest-vs-attribution` pass | 成立（另见 Q3-1） |
| 722 | GM-163 | 已实现 | `service.js:64 stat.isFile() && stat.size > 0`；`service.js:61 fileComplete` | `722-no-automatic-corruption-handling` pass | 成立 |
| 723 | GM-201 | 已实现 | `repository.js:87 nextPending()`；`service.js:235 const existing = repo.findActive(selected)` | `723-single-valid-task`、`723-duplicate-request-route` pass | 成立 |
| 724 | GM-202 | 待依赖 @B06-M2 | `panel.js:19 buildPanel`；`read-model.js:7 panel()`；`routes.js:17 path:'/api/download/panel'` | `724-single-progress-panel` pass | 成立 |
| 725 | GM-206 | 已实现 | `runner.js:40` 仅内部重试；`routes.js:4 createDownloadRoutes`（无立即重试路由） | `725-auto-retry-only` pass | 成立 |
| 726 | GM-207 | 已实现 | `service.js:91 file.contentKey != null && !sameContent(...)`；`waterfall/repository.js:48 selectCardFile`、`:67 sharedCurrent`、`:79 localPath/statusFile`；`022_local_file_content_key.sql:2` | 8 个 726 用例 pass；Q3-2 前后段分列 PASS | 成立 |
| 727 | GM-235 | 已实现 | `routes.js:4 createDownloadRoutes`；`filter.js:21 excludeDownloaded`、`:35 downloadFilterOf`、`:55 applyBoundary` | `727-no-single-image-ignore` pass | 成立 |
| 728 | GM-279 | 已实现 | `repository.js:87`；`content-key.js:5`；`023_download_task_content_key.sql:2`；`025_version_attribution.sql:3` | `728-queue-dedupe`、`728-content-key-algorithm`、`728-keyless-version-queue` pass | 成立（另见 Q3-3） |
| 729 | GM-280 | 已实现 | `runner.js:56 resumeUnfinished`；`repository.js:191`；`main.js:357 download.start()` | `729-restart-keeps-success` pass | 成立 |
| 730 | GM-281 | 已实现 | `writer.js:17 writeOriginal`（`fs.writeFileSync` 整份覆盖）；`repository.js:87` | `730-restart-from-scratch` pass | 成立 |
| 731 | GM-282 | 已实现 | `runner.js:40` 失败留队重试；`repository.js:87` | `731-wait-network-recovery` pass | 成立 |
| 732 | GM-284 | 待依赖 @B06-M2 | `service.js:241 targetRelPath: targetPathFor(...)`；`read-model.js:7`；`runner.js:18` | `732-background-progress` pass | 成立 |
| 733 | GM-285 | 待依赖 @B06-M2 | `panel.js:20`、`:22 history`；`repository.js:199`；`read-model.js:10 history()` | `733-panel-history-visible` pass | 成立 |
| 734 | GM-286 | 已实现 | `repository.js:87 ORDER BY id LIMIT 1`；`runner.js:18`；`runner.js:40` 同任务行重试 | `734-queue-order-infinite-retry` pass | 成立 |
| 735 | GM-287 | 已实现 | `service.js:84 localCompleteOf`、`:91`；`admission.js:41`；`scanner.js:47`；`versions.js:83` | `735-skip-without-copy`、`710-local-complete-library-scan`、`721-latest-vs-attribution` pass | 成立（另见 Q3-4） |
| 736 | GM-299 | 已实现 | `waterfall/repository.js:48`、`:100`、`:133`、`:154`；`download-state.js:3 downloadStateOf`；`naming.js:92` | 11 个 736 用例 pass | 成立（另见 Q3-5） |
| 737 | GM-316 | 已实现 | `routes.js:4`（仅请求/面板/管理历史）；`runner.js:56`；`runner.js:40`；`admission.js:41` | `737-no-pause-resume-retry` pass | 成立 |
| 738 | GM-317 | 待依赖 @B06-M2 | `presence.js:23 present=isFile(...)`；`library/routes.js:65 relPath`；`redownload.js:6 cardsOf→requestCard`；`waterfall/repository.js:102/111` | `738-deleted-redownload`、`588-redownload-triggers`、`736-versioned-current-file`、`736-keyless-current-file`、`710-local-complete-library-scan` pass | 成立（重下转 `requestCard`；点击段缺） |
| 739 | GM-318 | 待依赖 @B06-M2 | `repository.js:191 resumeUnfinished`；`panel.js:20`；`read-model.js:10`；`main.js:357` | `739-session-history` pass | 成立 |
| 1030 | G02 | 已实现 | `download/naming.js:15 downloadFileName`、`:20 P/Y/D 三支`；`library/naming.js:30 buildYandereFileName`、`:170 改名`；`service.js:186`；`card-resolver.js:63 tags: officialTags` | `1030-site-naming`、`1030-yandere-tags-naming`、`1030-tags-chain-e2e`、`708-platform-identity`、`1030-selected-y-tags-chain` pass | 成立（P=`<pid> p<n> <画师>`、Y=`yande.re <yid> <tags...>`、D=`D_<did> <画师>`，与 2026-11-25 裁决一致） |
| 1031 | G03 | 已实现 | `runner.js:40` 无上限重试；`repository.js:87`；`service.js:99`、`:104` | `1031-infinite-retry-no-pause` pass | 成立 |
| 1066 | DL-01 | 已实现 | `source-selection.js:52 sameSizeSmaller`、`:59 lossy/expected`；`service.js:235`、`:142`；`transfer.js:22`；`writer.js:29 createOriginalSink`；`http-get.js:103 httpStream`；`size-admission.js:13/17`；`026_download_task_expected_size.sql:3`；`repository.js:134 reserved` | `1066-static-version-selection`、`1066-unknown-version-size`、`1066-streaming-transfer`、`1066-pixiv-unknown-size`、`1066-alternate-size-binding`、`1066-fallback-path-collision` pass | 成立 |
| 1070 | RUN-04 | 已实现 | `repository.js:191`；`runner.js:56`；`routes.js:4` | `1070-unfinished-resume` pass | 成立 |

统计：28 已实现／8 待依赖；逐行均有可运行证据，`待依赖` 行依赖批次 `@B06-M2` 与依赖点均已核（§3.1）。

## 5 Gate 与四校验器

```
$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B06
PASS BATCH-TABLE B06

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=1369

$ Get-ChildItem src,tests -Recurse -File | ? { 代码后缀 -and Length -gt 20000 }
COUNT=0
```

全量 `node --test`（`tests/unit/**/*.test.js` ＋ `tests/integration/**/*.test.js`，417 文件）本席连跑三次：

| 次 | 结果 | 失败项 |
|---|---|---|
| 1 | `tests 1587 / pass 1584 / fail 2 / skipped 1`，exit 1 | `719 已终止的流式取件不提交正式文件`（`.part-` 残留）；`720 验证读取故障进入失败终态…`（status 仍 `running`，并报「test 结束后仍有异步活动／database is not open」） |
| 2 | `tests 1587 / pass 1586 / fail 0 / skipped 1`，exit 0 | — |
| 3 | `tests 1587 / pass 1585 / fail 1 / skipped 1`，exit 1 | `350/351/353 搜索字段…`（`TypeError: fetch failed`） |

三次失败项互不相同；三个失败文件单独跑均绿（719 单跑 15/15 绿、8 路并发 8/8 绿）。判为并行负载下的用例抖动，**不属本批 14 条判据的任何一条**（14 条的取证命令均确定性通过），按观察 O-01 挂账，不阻断。
同时据实登记：报告 §5 所称 `tests 1701 / pass 1700 / fail 0` 与本席实测的 1587 总数不符（见 O-02）。

## 6 模块化四子条逐模块

判据主体＝本席。逐模块回答「移走该问题，哪些输出一起失效」。

| 模块 | 承载问题 | 移走该问题→一起失效的输出 | 单一职责 | 依赖面 | 状态 |
|---|---|---|---|---|---|
| `download/service.js` | 下载域服务面（准入→去重→建任务→执行接线→中止） | `request`／`requestCard`／`start`／`stop`／`activeCount`／`abortForArtist` 全部 | 是 | 只 import 各模块导出函数（`admitDownload`、`writeOriginal`、`createRunner`、`selectDownloadVersion`、`sameContent`），未触内部字段 | 无模块级可变状态（`runner` 为局部闭包实例） |
| `download/repository.js` | 任务行持久化与状态机 | `createTask`／`findActive`／`nextPending`／`markRunning`／`recordFailure`／`retry`／`complete`／`abortForArtist`／`resumeUnfinished`／`listHistory` 全部 | 是 | 只读注入的 `db`，不跨域 | 无 |
| `download/runner.js` | 执行循环（并发／重试／恢复） | `start`／`stop`／`wake`／`activeCount` 全部 | 是 | 只经 `repo` 导出方法 | 闭包内 `active`／`started` 为实例状态，非模块级 |
| `download/writer.js` | 原图落盘与临时文件生命周期 | `writeOriginal`／`createOriginalSink` 全部 | 是 | 只 import `content-key` 导出 | 无 |
| `download/naming.js` | 下载文件名文法（逐站） | `downloadFileName`／`withExtension`／`withFreeName`／`extensionOfUrl` 全部 | 是（Y 文法委托 `library/naming`，未复制） | 委托 `buildYandereFileName`／`dedupeName`／`toFolderName` | 无 |
| `download/source-selection.js` | 选定取件版本（32MiB／同尺寸小版／流式） | `selectDownloadVersion`、`STATIC_THRESHOLD_BYTES` 全部 | 是 | 只 import `extensionOfUrl` | 顶层 `NOT_ORIGINAL_STATIC` 为冻结只读集合 |
| `download/size-admission.js` | 实得尺寸准入 | `assertOriginalAdmission`／`assertOriginalFileAdmission` 全部 | 是 | 只依赖 `sharp` 与 `fs` | 无 |
| `download/version-identity.js` | 版本是否同一 | `sameContent`／`sameVersion` 全部 | 是 | 纯函数 | 无 |
| `download/card-resolver.js` | 卡片身份→取件来源 | `createCardResolver` 全部 | 是 | 只经注入的 `cardOf`／`clients`／`session` | 无 |
| `download/domain.js` | 下载域默认装配（组合根） | `requestCard`／`start`／`abortForArtist`／`panel`／`history`／`redownload` 全部 | 是（纯装配，无业务判定） | 组合各模块导出 | 闭包内实例 |
| `waterfall/repository.js` | 「一张卡当前本地文件是哪一份」及其派生 | `cardsOf`／`previewFacts`／`revealTarget` 全部 | 是 | 只消费 `pageIdentity`／`released`／`libraryRepo` 导出与 `metadataRepo.tagsOf` | 无 |
| `waterfall/page-dates.js` | 已准入页的发布日期读面 | `pagesOf` 唯一输出 | 是 | 只消费 `released`／`pageIdentity`／`postedAtOf` | 无 |
| `waterfall/page-identity.js` | 页身份推导 | `versionRowsOf`／`pageKeysOf` 全部 | 是 | 纯读面 | 无 |
| `platform/works/versions.js` | 版本行事实 | `latestVersionRows`／`versionIdOfContent`／`latestForPage`／`attributeVersion` 全部 | 是 | 注入 `db` | 无 |
| `library/naming.js` | 本地文件名文法（构造／解析／改名／身份） | 全部导出 | 是 | 纯函数 | 无 |
| `library/scanner.js` | 文件夹级扫描与归属 | `scan` 唯一输出 | 是 | 经注入 `attributeVersion`／`repo`／`identityRepo` | 无 |
| `library/directory.js` | 子目录枚举 | `listSubdirs` 唯一输出 | 是 | 注入 `fsOps` | 无 |

组合优先：新代码 0 `extends`；装配一律函数注入（`createRoutes(deps)`／`createDownloadDomain(deps)`／`createWaterfallDomain(deps)`）。
依赖接口不依赖实现：跨模块只 import 导出函数；`download/service.js` 不读 `libraryRepo` 内部字段，只调 `listFiles`／`upsertFile` 等导出方法。

## 7 观察项（非阻断）

### O-01 全量测试在并行负载下抖动

证据：§5 三次全量跑分别为 `fail 2`／`fail 0`／`fail 1`，失败项互不相同（719／720／350-351-353）。单文件复跑全绿：
`719-stream-abort-no-commit` 串行 15/15、8 路并发 8/8；`719+720` 同跑 3/3；`results-routes`（350/351/353）单跑 `# tests 8 / # pass 8 / # fail 0`。
性质：用例层抖动，非本批 14 条判据的取证命令失败（14 条取证均确定性通过）。
风险：项目 gate 要求 `node --test` 0 fail，本项使该 gate 在重复执行下不可稳定复现；建议收口前先稳定这三处用例（尤其是 719／720 的异步收尾与临时文件清理断言）。

### O-02 报告 §5 的全量用例总数与实测不符

`artifacts/B06/m1/report-b06-m1-fix-t7.md` §5 记 `tests 1701 / pass 1700 / fail 0 / skipped 1`。
本席按 `package.json` 的 `test` 脚本同款 glob（`tests/unit/**/*.test.js` ＋ `tests/integration/**/*.test.js`）实得 `# tests 1587`；
补上 `tests/tools/scope-gate.test.mjs` 后实得 `# tests 1610 / # pass 1608 / # fail 1 / # skipped 1`。
两者均与 1701 不符，计数口径需主控澄清（不影响 §4 的逐行证据）。

### O-03 共用清单的 A5／R4-3 无探针定义

清单 §3 第 3 条列 `A1—A5`、`R4-1/2/3`，但工作区与清单内均无 A5／R4-3 的探针路径或断言正文（`review-r11`／`review-r12` 无对应 TAP）。
本席以实际覆盖义务的用例取证（§3.3），未臆造定义。建议清单补齐这两项的探针路径，否则「缺一条即该条 FAIL」无法对这两项执行。

### O-04 `download/naming.js` 旧结论注释与新裁决并存

`src/server/download/naming.js:6-9` 仍写「Y 本地名 `[选择] <id> <画师名>.<ext>`；不把 tags 当画师名」，
与同文件 `:14`「用户 2026-11-25 裁定：Y 站正式下载名 = `yande.re <yid> <tags...>.<ext>`」及实际实现相矛盾。
同一事实两处表示、其一已过期，属「必须留下良好的修改空间」（第 5 项）的维护隐患；不影响运行结果。

### O-05 `writer.js#discard` 临时文件清理无重试（Windows）

`src/server/download/writer.js` 的 `discard()` 用 `fs.rmSync(tempPath, { force: true })`，`force` 只忽略 `ENOENT`，不重试 `EBUSY`／`EPERM`。
与 O-01 中 `719` 的实测症状（断言「临时文件一并清理」时仍见 `yande.re 9101.png.part-31200-…`）方向一致；测试夹具自身用 `rmSync(..., {maxRetries:5, retryDelay:50})`，说明该平台风险已被知晓。
此处为**推断**（未取得 `EBUSY` 原始错误），故列观察不列 FAIL；若后续复现到 `EBUSY`，应作为 719 域内的清理义务缺口处理。

## 8 结论

14 条判据逐条成立，五项最高要求同时满足：

- 功能完整：36 行逐行有 loc 回读与实跑证据，`119/119` 绿；8 行 `待依赖` 依赖点经核实为真缺口。
- 模块化：依赖单向、单点权威、0 新增 `extends`、0 新增模块级可变状态、`COUNT=0`。
- 禁止补丁套补丁：T7 改动落回既有权威文件，无覆写层；红侧实证删除即失效。
- 禁止给不存在的东西加判定：`recovery`／`stop` 已从返回面移除，`verify-readers` PASS。
- 良好修改空间：同一事实单点表示（O-04 为一处过期注释，非代码重复）。

观察 5 项（O-01—O-05）不阻断本次判定，其中 O-01／O-05 建议在 M 收口前处理。

B06_M1_BUILD_REVIEW_FIRST_R21: PASS 14 / FAIL 0
