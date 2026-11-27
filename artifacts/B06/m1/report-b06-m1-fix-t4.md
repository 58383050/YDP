# B06 M1 整改 T4 — 按二审 r11 三项根因分节落盘

## 0 依据与方向判定（PLAYBOOK §3.9）

唯一依据：`artifacts/B06/review/B06-m1-build-second-r11.md`（`PASS 9 / FAIL 5`，`ROOTCAUSE_ALIGN: 分歧 3`）。
工作清单：该报告 §6 根因归并表的三行阻断（根因 A、B、C），逐行修根因，不按 R14 编号打补丁。

1. **根因 A（726 后段 / 736）**：冲突后缀 `-N` 是 `dedupeName` 的合法产出，解析契约未识别，扫描把
   `Audit/910 Audit-1.jpg` 判为无法归属。删掉局部补丁后问题仍在，故修在唯一解析点
   `library/naming.js#parseImageName`：画师段剥离本域拥有的 `-<数字>` 去重后缀，扫描/改名/读面共用同一契约。
2. **根因 B（1066 / DL-01）**：沿既有择档→任务行→校验／调度→读面链补齐四段事实：
   (a) 任务行持久化原件体积，实得字节不小于原件即不合格；
   (b) 替代被证伪后重新排队转走原件流式取件（恢复原件 URL／扩展名／目标路径）；
   (c) 面板与管理历史投影任务行 `lossy`；
   (d) 既有本地完成跳过与合法替代正例不回退。
3. **根因 C（756 / DPY）**：`pagesOf`（已准入页发布日期读取）与本卡原图选档不共灭，从
   `waterfall/repository.js` 剥离到单一职责模块 `waterfall/page-dates.js`，`main.js:220` 与相关测试
   直接消费新归处，不留旧出口透传。

## 1 根因 A — 正式下载冲突名纳入图库唯一文件身份契约（726 后段、736）

### 1.1 红态（r11 原件探针，未改码前实跑）

命令：`node --test --test-reporter=tap D:/tmp/b06-m1/review-r11/official-filename-rescan.test.mjs`

原始输出摘录（完整 TAP 存于 `D:/tmp/b06-m1/review-r11/official-filename-rescan.tap`，本报告不复制第二份）：

```
R11_RESCAN {"first":"Audit/910 Audit.jpg","second":"Audit/910 Audit-1.jpg", ...,
  "updated":["Audit/910 Audit.jpg"],"unattributed":["Audit/910 Audit-1.jpg"],
  "registeredKey":"4a5f0787...","registeredVersion":2,"actualKey":"125ea0cd...",
  "card":"downloaded","preview":"Audit/910 Audit-1.jpg","reveal":"Audit/910 Audit-1.jpg","created":true}
not ok 1 - R11: a registered collision filename uses the same scan authority as the normal filename
  actual:   ['4a5f0787...','downloaded','Audit/910 Audit-1.jpg','Audit/910 Audit-1.jpg',true]
  expected: ['125ea0cd...','not_downloaded',null,null,true]
# tests 1 / # pass 0 / # fail 1
```

红态成立：冲突名 `Audit/910 Audit-1.jpg` 被 `parseImageName` 解析为画师 `Audit-1`，与目录 `Audit` 不符，
扫描拒绝归版（`unattributed`），`local_file` 仍登记旧版本键，卡片显示 `downloaded` 且预览/定位指向已被换回
旧字节的文件，同时下载入口又判该版本未完成（`created:true`）——同一版本在三处事实互相矛盾。

### 1.2 实现位置与改法

| 位置 | 事实 |
|---|---|
| `src/server/library/naming.js:21` | `DEDUPE_SUFFIX = /-(\d+)$/`：本域拥有「同名冲突 -N」后缀，登记在唯一解析模块内。 |
| `src/server/library/naming.js:77-89` | `parseImageName` 在画师段剥离该后缀。`dedupeName`/`withFreeName` 产出的 `-N` 与扫描解析共用同一契约；`stem` 仍保留后缀，冲突名唯一性不丢。 |

解析点只有一个：扫描（`scanner.js` 归属比对）、本卡文件身份（`waterfall/repository.js#fileBelongsToCard`）、
改名（`replaceArtistName`）都经它，无第二套后缀判定。

### 1.3 绿态

同一 r11 探针复跑（存 `artifacts/B06/m1/fix-t4-green-a.tap.txt`）：

```
R11_RESCAN {"first":"Audit/910 Audit.jpg","second":"Audit/910 Audit-1.jpg",
  "oldKey":"125ea0cd...","newKey":"4a5f0787...",
  "updated":["Audit/910 Audit-1.jpg","Audit/910 Audit.jpg"],"unattributed":[],
  "registeredKey":"125ea0cd...","registeredVersion":1,"actualKey":"125ea0cd...",
  "card":"not_downloaded","preview":null,"reveal":null,"created":true}
ok 1 - R11: a registered collision filename uses the same scan authority as the normal filename
```

关键断言全绿。文件级 exit 1 来自探针自身收尾竞态：末次 `request()` 建任务后 `t.after` 立即关库，在飞执行
触发 `database is not open`；红态同一竞态亦存在（`official-filename-rescan.tap` 末段同样记录），不是产品断言失败。

同一场景已沉淀为仓内正式用例（收尾先停调度，exit 0）：

命令：`node --test --test-reporter=tap tests/integration/download/736-conflict-name-rescan.test.js`

```
ok 1 - 736 冲突名重扫按实得字节归版：卡片/预览/定位与下载入口一致
# tests 1 / # pass 1 / # fail 0
```

### 1.4 删除自检

拿掉 `src/server/library/naming.js:21,85` 的后缀剥离后，冲突名重新落入 `unattributed`，卡片/预览/定位/下载
入口分别输出互相矛盾的事实——问题仍完整存在，故修的是根因而非补丁；剥离后本文件没有为扫描/改名/读面新增
任何旁路判定，符合「同一业务规则只有一个权威实现」。

## 2 根因 B — 1066 / DL-01 站方替代版全链闭环

### 2.1 红态（r11 原件探针，未改码前实跑）

命令：`node --test --test-reporter=tap D:/tmp/b06-m1/review-r11/dl01-cross-layer.test.mjs`

原始输出（完整 TAP 存于 `D:/tmp/b06-m1/review-r11/dl01-cross-layer.tap`，本报告不复制第二份）：

```
ok 1 - R11: known complete original in another valid library path already satisfies the click
not ok 2 - R11: successful site JPEG carries the lossy explanation into the panel data
not ok 3 - R11: same dimensions do not make an actually larger alternate eligible
not ok 4 - R11: a disproved alternate leaves the available original download path reachable
# tests 4 / # pass 1 / # fail 3
```

三条反例分别对应：合法替代版完成后面板/历史丢弃 `lossy`；替代版同像素但实得字节 42610006 > 原件
41943040 仍被登记完成；替代版证伪后只对同一 URL 反复取件，原件流式路径不可达。红态成立。

仓内用例同场景（`tests/integration/download/1066-alternate-full-chain.test.js`）在实现前的红态输出存于
`artifacts/B06/m1/fix-t4-red-b.tap.txt`：`# tests 3 / # pass 0 / # fail 3`。

### 2.2 实现位置与改法

| 位置 | 事实 |
|---|---|
| `src/server/db/migrations/027_download_task_original_source.sql:3-6` | 任务行新增 `original_url/original_ext/original_rel_path/original_size`：替代版的回落来源与「严格小于原件」上限随准入一次落库，重启同样成立。 |
| `src/server/download/source-selection.js:56-65` | 选替代版时带出 `originalUrl`（`:63`）与 `originalSize`（`:64`，原件实得字节）；原件来源与体积只在此处择档时确定，不另建第二套判定。 |
| `src/server/download/repository.js:25-28,37-39` | `createTask` 形参缺省 `originalUrl/Ext/RelPath/Size = null`，`INSERT` 列表与占位符同步扩四列——非替代任务写 null，原件路径不涉及。 |
| `src/server/download/service.js:243-247` | 建任务时仅 `lossy` 任务写入原件回落事实；`originalUrl` 取择档前 `unit.url`（原件），`originalSize` 取择档结果。 |
| `src/server/download/service.js:144-147` | 实得字节 `>= task.original_size` 即抛 `download_alternate_not_smaller`，不进入 `complete`，任务留在 failed。 |
| `src/server/download/repository.js:103-122` | `retry`：失败行为「替代版（`lossy=1`）且原件来源存在且 `url <> original_url`」时整组切换为原件流式（`url/ext/target_rel_path/stream=1/lossy=0`，清空 `expected_*` 与四项原件列，`:107-117`），再重新排队（`:118-122`）；原件自身失败（`lossy=0`）仍按原 URL 重试，失败行保留被证伪的替代版事实。 |
| `src/server/download/panel.js:14` | 面板视图投影 `lossy`；`repository.js:151-158 listHistory` 的 SELECT 已投影 `lossy`（`:154`），管理历史与面板同一事实。 |

回落放在**重新排队边**（`retry`）而不是失败时立刻改行：失败行必须保留「这次取的是替代版 URL、`lossy=1`、
期望尺寸 2000x900」的取证事实（`1066-alternate-size-binding.test.js` 第 4 条即此断言）；改行会让取证记录
丢失，且与「失败行即下载历史」的唯一事实源冲突。切换发生在下一次取件前，任务行落库后重启仍生效。

### 2.3 绿态

同一 r11 探针复跑（存 `artifacts/B06/m1/fix-t4-green-b-probe.tap.txt`）：

```
ok 1 - R11: known complete original in another valid library path already satisfies the click
ok 2 - R11: successful site JPEG carries the lossy explanation into the panel data
ok 3 - R11: same dimensions do not make an actually larger alternate eligible
ok 4 - R11: a disproved alternate leaves the available original download path reachable
# tests 4 / # pass 4 / # fail 0
```

关键事实（探针原始行）：

- `R11_HISTORY {"taskLossy":1,...,"lossy":1,...}`：任务行、面板、管理历史三面同一 `lossy` 事实。
- `R11_ACTUAL_BYTES {"advertisedOriginalSize":41943040,"actualJpegSize":42610006,...,"status":"failed","registered":0,"transfers":[{"url":".../file.jpg","stream":0}]}`：实得字节超原件即不合格、不登记、不切换 URL。
- `R11_DISPROVED_ALTERNATE {"before":{"url":".../file.jpg","status":"failed","attempts":1},"after":{"url":".../file.png","status":"completed"},"transfers":[{"url":".../file.jpg","stream":0},{"url":".../file.png","stream":1}],"files":1}`：证伪后第二次取件转走原件流式并按真实扩展名 `.png` 落盘。
- `R11_ORIGINAL {"created":false,"reason":"local_complete","selectedUrl":null,"taskCount":0}`：盘上已有完整大原件时本地完成跳过，正例不回退。

仓内正式用例（`node --test --test-reporter=tap tests/integration/download/1066-alternate-full-chain.test.js`，
存 `artifacts/B06/m1/fix-t4-green-b.tap.txt`）：

```
ok 1 - 1066 合法替代版完成：任务行、面板历史与管理历史同一 lossy 事实
ok 2 - 1066 实得字节不小于原件：同尺寸也不得登记完成
ok 3 - 1066 替代被证伪：重新排队转走原件流式，按真实扩展名落盘
# tests 3 / # pass 3 / # fail 0
```

下载域全量回归（`node --test --test-reporter=tap tests/unit/download tests/integration/download`，
存 `artifacts/B06/m1/fix-t4-download-tests.tap.txt`）：`# tests 157 / # pass 157 / # fail 0`，exit 0。

### 2.4 删除自检

拿掉 `027` 的四列与 `repository.js#retry` 的整组切换后，探针 3/4 条重新变成「同尺寸即可完成」与
「反复拉同一替代 URL、原件流式不可达」，问题完整复现——修的是既有择档→任务行→校验/调度→读面链上的
缺段，不是补丁或旁路；面板与历史读面读的是任务行同一列，没有第二份 `lossy` 表示。

## 3 根因 C — `pagesOf` 剥离归位，满足单一职责共灭（756 / DPY）

### 3.1 红态（剥离前候选，未改码）

命令（红侧根＝剥离前候选副本 `D:/tmp/b06-m1/pre-t4-c`，与工作树仅差本根因的四处改动）：
`$env:B06_PROBE_ROOT="D:/tmp/b06-m1/pre-t4-c"; node --test --test-reporter=tap D:/tmp/b06-m1/probes/c-page-dates-co-death.test.mjs`

原始输出（存 `artifacts/B06/m1/fix-t4-red-c.tap.txt`）：

```
# C_READ {"surface":["admittedPagesOf","cardsOf","pagesOf","previewFacts","revealTarget"],
  "hasPageDatesModule":false,"before":null,"after":null,
  "legacyAfter":[{"workId":1,"pageKey":"p0","postedAt":100},{"workId":1,"pageKey":"p1","postedAt":100}],"admitted":2}
not ok 1 - C: page dates live outside card selection and survive its removal
  error: 卡片模块不再导出页日期 / true !== false
# tests 1 / # pass 0 / # fail 1
```

红态成立：同一模块 `waterfall/repository.js` 的返回面同时含本卡原图选档（`cardsOf/previewFacts/revealTarget`）
与页日期（`pagesOf`）；`libraryRepo.listFiles` 抛错（本地选档失效）后 `pagesOf` 仍完整输出 p0/p1 两条日期
——两份输出不共灭，正是 r11 §5「W/repository FAIL」的实测反例。

红侧基线自洽性核对（排除「用新用例跑旧码」的伪红）：同一副本的旧实现配旧用例
`node --test --test-reporter=tap tests/unit/waterfall/683-admitted-pages-co-death.test.js
tests/integration/waterfall/756-pages-date-single-problem.test.js tests/unit/waterfall/726-display-row-single-point.test.js
tests/unit/dpy/757-no-refresh.test.js tests/integration/waterfall/dpy-filter.test.js`
→ `# tests 12 / # pass 12 / # fail 0`（exit 0）。即红侧只有本根因探针失败，其余既有用例全绿。

### 3.2 实现位置与改法

| 位置 | 事实 |
|---|---|
| `src/server/waterfall/page-dates.js:1-28`（新增） | 单一职责模块 `createPageDates({ released, pageIdentity })` → `{ pagesOf }`：只回答「已发布集合内某画师某平台的页身份与发布日期」，只依赖 `released`／`pageIdentity`／`display-source#postedAtOf`，不读本地文件。 |
| `src/server/waterfall/repository.js:165` | 删除 `pagesOf` 函数与 `display-source` 导入；返回面收为 `{ previewFacts, revealTarget, cardsOf }`——移走本卡选档问题，该模块全部输出一起失效。 |
| `src/server/waterfall/domain.js:15,48,73` | 域内按组合根装配新增 `const pageDates = createPageDates({ released, pageIdentity })`（`:48`），返回面加 `pageDates`（`:73`）；两模块各取同一 `released`／`pageIdentity` 实例，无第二份事实。 |
| `src/server/main.js:220` | DPY 注入改为 `waterfallDomain.pageDates.pagesOf(query)`；不保留 `repository.pagesOf` 兼容转发。 |

消费面同步：`tests/integration/waterfall/_waterfall-fixture.js` 暴露 `pageDates: domain.pageDates`；
`756`、`683`、`726`、`dpy-filter`、`757` 五处用例改为直读新出口，`683` 另加「`repository` 不含 `pagesOf`」
与「本地选档失效后页日期不变」两条断言。

### 3.3 绿态

同一探针跑当前工作树：
`$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"; node --test --test-reporter=tap D:/tmp/b06-m1/probes/c-page-dates-co-death.test.mjs`

```
# C_READ {"surface":["admittedPagesOf","cardsOf","previewFacts","revealTarget"],"hasPageDatesModule":true,
  "before":[{"workId":1,"pageKey":"p0","postedAt":100},{"workId":1,"pageKey":"p1","postedAt":100}],
  "after":[{"workId":1,"pageKey":"p0","postedAt":100},{"workId":1,"pageKey":"p1","postedAt":100}],
  "legacyAfter":null,"admitted":2}
ok 1 - C: page dates live outside card selection and survive its removal
# tests 1 / # pass 1 / # fail 0
```

（存 `artifacts/B06/m1/fix-t4-green-c.tap.txt`）

waterfall＋dpy 四个目录全量（`node --test --test-reporter=tap "tests/unit/waterfall/*.test.js"
"tests/integration/waterfall/*.test.js" "tests/unit/dpy/*.test.js" "tests/integration/dpy/*.test.js"`，
存 `artifacts/B06/m1/fix-t4-waterfall-dpy.tap.txt`）：`# tests 240 / # pass 240 / # fail 0`，exit 0。

归属快照重跑：`node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-m1/review-t4/contract.json`
→ `SNAPSHOT modules=304 seq=74/36 missing=0 state=4`（新增 `waterfall/page-dates.js` 一个模块，`missing=0` 即
每 seq 仍有归属）。

### 3.4 删除自检

拿掉 `waterfall/page-dates.js` 并把 `pagesOf` 放回 `waterfall/repository.js` 后，红态完整复现（探针首条断言
失败、`legacyAfter` 仍输出 p0/p1）——即被移除的正是「不共灭的出口」，不是无关代码。反向：删掉
`cardsOf/previewFacts/revealTarget` 后 `pageDates.pagesOf` 照常出料（683 第 2 条用例即此断言），两份输出
从此各自成模块、各自共灭，且 `main.js` 与全部测试只认新出口，没有兼容转发层。

## 4 r9 基线以来全量累计改动申报（单一累计表）

基线：`D:/tmp/b06-second-r9/candidate-end.json`（候选字节）＋ `D:/tmp/b06-second-r9/isolated`（行段对照）。
覆盖面：`src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`。
下表由 `node D:/tmp/b06-m1/i1-check.cjs <本报告> --emit` 实算生成后写入（`node D:/tmp/b06-m1/emit-table.cjs <本报告>`），
不含手抄行。

<!-- I1_TABLE_START -->
| 文件 | 状态 | 字节 基线→当前 | 实测算行段 |
|---|---|---|---|
| `artifacts/B06/fill.json` | modified | 22528→24233 | L1-L293 |
| `artifacts/B06/m1/rows-b06-all.csv` | modified | 11525→13002 | L1-L38 |
| `src/server/db/migrations/025_version_attribution.sql` | added | 0→325 | L1-L5 |
| `src/server/db/migrations/026_download_task_expected_size.sql` | added | 0→332 | L1-L5 |
| `src/server/db/migrations/027_download_task_original_source.sql` | added | 0→476 | L1-L7 |
| `src/server/download/admission.js` | modified | 2111→2153 | L48-L54 |
| `src/server/download/domain.js` | modified | 2721→3121 | L11-L17, L36-L42, L59-L73 |
| `src/server/download/panel.js` | modified | 955→978 | L11-L17 |
| `src/server/download/repository.js` | modified | 4127→5624 | L19-L31, L33-L42, L44-L56, L76-L82, L101-L120, L151-L158 |
| `src/server/download/service.js` | modified | 9151→10875 | L23-L29, L40-L46, L53-L59, L77-L107, L139-L151, L161-L177, L190-L201, L206-L212, L238-L250 |
| `src/server/download/size-admission.js` | modified | 2122→2520 | L9-L24, L29-L42, L48-L54 |
| `src/server/download/source-selection.js` | modified | 2827→3419 | L50-L68 |
| `src/server/download/version-identity.js` | modified | 1027→1257 | L1-L7, L13-L21 |
| `src/server/library/directory.js` | added | 0→437 | L1-L10 |
| `src/server/library/naming.js` | modified | 4435→5520 | L16-L24, L49-L73, L82-L88 |
| `src/server/library/renamer.js` | modified | 17393→17395 | L4-L10 |
| `src/server/library/repository.js` | modified | 4484→4706 | L67-L93, L96-L111 |
| `src/server/library/routes.js` | modified | 5344→5521 | L10-L16, L19-L33 |
| `src/server/library/scanner.js` | modified | 4464→5019 | L5-L13, L17-L25, L38-L58 |
| `src/server/main.js` | modified | 19883→19882 | L217-L223 |
| `src/server/platform/works/admission.js` | modified | 13838→13965 | L18-L24, L98-L111, L146-L152 |
| `src/server/platform/works/versions.js` | modified | 2047→4883 | L5-L32, L57-L108 |
| `src/server/waterfall/domain.js` | modified | 3936→4165 | L12-L18, L44-L52, L70-L77 |
| `src/server/waterfall/page-dates.js` | added | 0→1155 | L1-L29 |
| `src/server/waterfall/page-identity.js` | modified | 1238→1062 | L8-L15 |
| `src/server/waterfall/repository.js` | modified | 11070→10329 | L6-L16, L22-L42, L45-L69, L162-L166 |
| `tests/integration/download/1066-alternate-full-chain.test.js` | added | 0→6414 | L1-L144 |
| `tests/integration/download/1066-alternate-size-binding.test.js` | added | 0→2618 | L1-L63 |
| `tests/integration/download/1066-pixiv-unknown-size.test.js` | modified | 5059→5271 | L104-L119 |
| `tests/integration/download/710-local-complete-library-scan.test.js` | modified | 2281→11661 | L4-L14, L48-L249 |
| `tests/integration/download/721-keyless-version-local-complete.test.js` | added | 0→4526 | L1-L113 |
| `tests/integration/download/726-cross-site-shared-status.test.js` | modified | 3854→3900 | L58-L64 |
| `tests/integration/download/726-keyless-share-status.test.js` | modified | 2023→2168 | L20-L28 |
| `tests/integration/download/728-keyless-version-queue.test.js` | added | 0→3941 | L1-L114 |
| `tests/integration/download/736-conflict-name-rescan.test.js` | added | 0→4811 | L1-L104 |
| `tests/integration/download/736-danbooru-prefix-match.test.js` | modified | 2909→3050 | L17-L30, L49-L55 |
| `tests/integration/download/736-deleted-preview-premise.test.js` | modified | 3490→3535 | L23-L31, L36-L42 |
| `tests/integration/download/736-download-state.test.js` | modified | 1698→1768 | L19-L31 |
| `tests/integration/download/736-keyless-current-file.test.js` | modified | 5205→5347 | L26-L34 |
| `tests/integration/download/736-keyless-version-current-file.test.js` | added | 0→2319 | L1-L36 |
| `tests/integration/download/736-per-card-status.test.js` | modified | 1448→1499 | L21-L27 |
| `tests/integration/download/736-selection-parity.test.js` | modified | 2739→2875 | L22-L50 |
| `tests/integration/download/738-deleted-redownload.test.js` | modified | 4903→4973 | L90-L102 |
| `tests/integration/download/_fixture.js` | modified | 2887→3150 | L8-L14, L34-L40, L58-L65 |
| `tests/integration/waterfall/756-pages-date-single-problem.test.js` | added | 0→1998 | L1-L43 |
| `tests/integration/waterfall/_waterfall-fixture.js` | modified | 5559→6846 | L14-L22, L37-L51, L96-L116, L123-L131 |
| `tests/integration/waterfall/dpy-filter.test.js` | modified | 2817→2816 | L38-L44 |
| `tests/integration/waterfall/routes.test.js` | modified | 5050→5114 | L42-L54 |
| `tests/integration/waterfall/view.test.js` | modified | 19726→19855 | L73-L85, L208-L220 |
| `tests/unit/download/1066-static-version-selection.test.js` | modified | 4542→4747 | L35-L45 |
| `tests/unit/download/721-latest-vs-attribution.test.js` | added | 0→2179 | L1-L50 |
| `tests/unit/dpy/757-no-refresh.test.js` | modified | 1691→1690 | L16-L22 |
| `tests/unit/waterfall/683-admitted-pages-co-death.test.js` | modified | 3659→4383 | L5-L11, L18-L28, L34-L41, L44-L53, L68-L82 |
| `tests/unit/waterfall/726-display-row-single-point.test.js` | modified | 4004→4003 | L76-L82 |
| `tests/unit/waterfall/756-recovery-fact-boundary.test.js` | modified | 1610→1712 | L17-L23 |
<!-- I1_TABLE_END -->

## 5 全量 Gate 与四校验器

### 5.1 全量测试

命令：`node --test --test-reporter=tap`（仓根，全量）

```
1..1685
# tests 1685
# suites 0
# pass 1684
# fail 0
# cancelled 0
# skipped 1
# todo 0
# duration_ms 39502.7512
```

完整 TAP 存 `artifacts/B06/m1/fix-t4-full-gate.tap.txt`（约 170 KB），exit 0。

### 5.2 单文件体积机检

命令：`Get-ChildItem src,tests -Recurse -File | Where-Object { $exts -contains $_.Extension.ToLower() }`
（`$exts` ＝ `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`，阈值 `> 20000`）

```
CODE_FILES=802 CODE_COUNT=0
```

本单新增／改动的实现文件均远小于阈值（最大者 `src/server/download/service.js` 10875 B，新增
`src/server/waterfall/page-dates.js` 1155 B）。

### 5.3 四条校验器（末行）

| 命令 | 末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1352` |

### 5.4 I1 累计申报与账目一致

`node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t4.md`（存 `artifacts/B06/m1/fix-t4-i1.txt`）：

```
actual=55
declared=55
undeclared=0
extra_declared=0
size_mismatch=0
uncovered_hunks=0
no_iso=2
NO_ISO artifacts/B06/fill.json
NO_ISO artifacts/B06/m1/rows-b06-all.csv
RESULT: PASS
```

`no_iso=2` 的口径与 t3 报告相同：基线快照只冻结 `src/`、`tests/`、`tools/`，不含 `artifacts/`，
故两账按整档申报（`L1-L293`、`L1-L38`），字节变化另有独立见证（下表）。脚本不把「无基线可比」
写成「已逐行比对」。

账目两件当前字节与指纹（`Get-FileHash -Algorithm SHA256`）：

| 文件 | 字节 | SHA-256 | 末次写入 |
|---|---|---|---|
| `artifacts/B06/m1/rows-b06-all.csv` | 13002 | `236994CE440185F029AACA73670A6D431CA2CBC0A4800C6FDB4B8538952AB568` | 2026-11-25T09:25:03 |
| `artifacts/B06/fill.json` | 24233 | `0F7315D187859D888824D4B96D240E2E1F15F10748DF0948DDB0C1D11F31B673` | 2026-11-25T09:25:03 |

两账单一索引：`node D:/tmp/b06-m1/r18-fill-cmp.cjs` → `ROWS=36 FILLROWS=36 FIELD_DIFF=0`
（id／loc／ev／status／depends 逐行相等）。

`loc` 指向真实声明行：CSV 全部 `loc` 锚点逐条实读，`ANCHOR_PROBLEMS=0`（文件存在、行号在范围内、
该行非空）。本单改动的两处 `loc` 相关行号核对：

- `736` 的 `src/server/waterfall/repository.js:48/100/133/154` 仍落在本卡选档（`selectCardFile`、
  `cardOf` 投影、`revealTarget` 返回）——本单只删 `pagesOf`，这三处未移位。
- `1066` 的 `src/server/download/source-selection.js:51`＝`const smaller = sameSizeSmaller(...)`、
  `:59`＝`lossy: true,`、`service.js:142`＝`if (result.bytes) {`、`service.js:235`＝`if (!decision.created) return decision;`
  ——均在本单改动的函数体内，语义未变（新增行在 `:64` 与 `:244-247`）。

### 5.5 新候选指纹

`node D:/tmp/b05-fp.cjs`：

```
FILE=833 BYTES=58111
SHA=d4be7822ccbbfeca933bd3cc6343dd717978ee0d4737bff0514b471354eaf2dc
```

### 5.6 三项根因探针在累计候选上复跑（防止分节施工互相打翻）

三节依次落码后，再用同一批 r11 原件探针跑**最终**工作树，确认 §1／§2／§3 的绿不是各自时点的绿：

| 探针 | 命令（均带 `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"`） | 结果 |
|---|---|---|
| 根因 B | `node --test --test-reporter=tap D:/tmp/b06-m1/review-r11/dl01-cross-layer.test.mjs` | `ok 1—4`，`# tests 4 / # pass 4 / # fail 0`，exit 0（存 `artifacts/B06/m1/fix-t4-final-b-probe.tap.txt`） |
| 根因 A | `node --test --test-reporter=tap D:/tmp/b06-m1/review-r11/official-filename-rescan.test.mjs` | 断言 `ok 1`（`unattributed:[]`、`registeredKey=125ea0cd…`＝`actualKey`、`card:not_downloaded`、`preview/reveal:null`）；文件级 exit 1 仍只来自探针自身 `t.after` 关库竞态（TAP 记 `database is not open`，与 §1.3 同一现象、非产品断言失败）。存 `artifacts/B06/m1/fix-t4-final-a-probe.tap.txt` |
| 根因 C | `node --test --test-reporter=tap D:/tmp/b06-m1/probes/c-page-dates-co-death.test.mjs` | `ok 1`，`# tests 1 / # pass 1 / # fail 0`，exit 0（存 `artifacts/B06/m1/fix-t4-green-c.tap.txt`） |

根因 A 的文件级 exit 1 已由仓内等价用例消除：`tests/integration/download/736-conflict-name-rescan.test.js`
同一场景、收尾先 `f.service.stop()`，`node --test` → `# pass 1 / # fail 0`、exit 0。

## 6 自证与删除自检

### 6.1 逐条表态（最高要求第 2—5 项）

| 项 | 表态 | 依据 |
|---|---|---|
| 2 模块化 | 不违反 | 新增 `waterfall/page-dates.js` 只承载「已准入页的页身份与发布日期」一个问题，依赖方向单向（`page-dates → display-source`，`domain → page-dates`），不反向被依赖；无新增 `extends`；无新增全局／模块级可变状态（`createPageDates` 返回纯闭包读面，无写入）；三个改动文件 11 KB／4.2 KB／1.2 KB，均远低于 20 KB，未做压缩或拆分绕过。 |
| 3 禁止补丁套补丁 | 不违反 | 三条根因都修在既有唯一权威点：冲突名后缀在 `library/naming.js` 唯一解析处、替代版回落事实在既有任务行（新列由 `027` 迁移加在同一表）、页日期归入单一职责模块后 `main.js` 只换注入源；没有覆写、旁路、兼容层，`repository.pagesOf` 直接删除而非保留转发。 |
| 4 不给不存在的东西加判定 | 不违反 | `027` 四列只服务 `lossy=1` 任务（原件路径写 null），`retry` 的切换条件带 `lossy = 1 AND original_url IS NOT NULL AND url <> original_url` 三重真实前提，`original_size` 只在非空时校核；`page-dates.js` 只导出 `pagesOf` 一个函数，唯一消费方是 `main.js:220` 与用例；未留不可达分支或「以后可能」的回退。 |
| 5 必须留下良好的修改空间 | 不违反 | `lossy` 只有任务行一处表示，面板与历史都从该行投影，未复制第二份；页日期只有 `page-dates.js` 一处实现，`main.js`、`dpy-filter`、`757`、`756`、`683`、`726` 全部改为同一出口；后续改动只需改一处。 |

### 6.2 逐根因删除自检（一行一条）

- **A（冲突名解析）**：删掉 `naming.js:21,85` 的后缀剥离，冲突名重新落入 `unattributed`，卡片／预览／定位／下载入口四处事实再次互相矛盾——问题完整复现，证明改的是根因点。
- **B（1066 / DL-01）**：删掉 `027` 四列与 `repository.js#retry` 的整组切换，探针第 3／4 条回退为「同尺寸即可完成」「反复拉同一替代 URL、原件流式不可达」——两条反例同时复现，证明四段事实缺一不可。
- **C（`pagesOf` 共灭）**：把 `pagesOf` 放回 `waterfall/repository.js` 并撤掉 `page-dates.js`，探针首条断言失败且 `legacyAfter` 仍输出 p0/p1（本地选档已失效仍出料）——不共灭完整复现；剥离后两份输出各自共灭。

### 6.3 观察项（非阻断，挂账）

- r11 §5 指出的 `createDownloadService().request/stop/activeCount`、`createVersions().getVersion` 属测试专用表面，r9 已存在，本单未触碰，按单列存量观察挂账。
- `706/705` 等 seq 归属 `@B06 M2`，本单未扩边。

## 7 结论

三项根因均已按 r11 §6 归并表逐条修在既有权威点，红→绿两侧都有实跑输出，全量 Gate 与四校验器全绿，
I1 累计申报 `RESULT: PASS`（`undeclared=0 / extra_declared=0 / size_mismatch=0 / uncovered_hunks=0`）。

B06_M1_FIX_T4: DONE 3 / PARTIAL 0
