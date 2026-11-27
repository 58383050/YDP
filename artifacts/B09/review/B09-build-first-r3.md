# B09 施工 · 一审增量 r3（整改 r1 后）

判据 = 项目最高要求（五项，源 `AGENTS.md`「最高要求」）；规则回 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`。
范围＝整改面与其回归（R1/R2/R4/R5/N2 ＋ 522/523/526 未破坏 ＋ 结构四条增量 ＋ 本域 gate）。
上游：`artifacts/B09/review/B09-build-first-r2.md`（FAIL 2）。整改报告只作线索。

## §1 结论

B09_BUILD_REVIEW: PASS 5 / FAIL 0

五项整改面逐条闭合：R1（seq 524 已核实行逐站状态）、R2（seq 525 未登记入口）、R4（seq 526 关闭后不回读）、
R5（一张词表／删死分支）、N2（「零生产调用方」文字）均有可运行证据，且都在仓外副本做过删除反证。
522／523／526 未被破坏（B09 61 条全绿）；结构四条增量全过；本域 gate 全绿（全量 `1337/1336/0/1`、`COUNT=0`、四校验器 PASS）。
本轮无新增阻断。§5 登记 8 条观察（O1／O2 须在 B09 收口前裁定），均非本整改引入、不并入本结论。
自跑命令一律在仓库根；变异实验在 `D:\tmp\b09-r3\mut-a8242003`（`src`/`tests` 副本 ＋ `node_modules` Junction），变异后即还原。

## §2 R1／R2／R4／R5／N2 逐项

### R1（seq 524，原 §7-N1）已核实行保留逐站状态 — PASS

原文（G-CAND-545 rule 3）：「每张原图仍有独立可追踪的本地路径/文件标识、缩略图、
**逐来源 Yande/IQDB/SauceNAO 实际查询状态**、可信原作品链接、匹配候选及冲突证据」。

实现：`src/server/misc-search/repository.js:82-90` `saveVerified` 收 `attempts`/`notQueried`
并按与未决行同一形状写入 `evidence`（`JSON.stringify({ attempts, notQueried })`，写入点唯一）；
`:25-26` 读回同一份 `evidence`；`src/server/wiring/misc-search.js:73-74` 把 `searchImage` 已产出的
两份事实原样传入，不在 wiring 二次推导。迁移 `020_misc_search.sql:32-33` 只留两条 CHECK
（`verified ⇒ artist_id + original_url`、`未决行不得带 verified_artist_id`），
原「`verified ⇒ evidence IS NULL`」已就地删除，未新增 021。

自跑（真实 `migrate` ＋真实域 ＋真实 SQLite，`node D:\tmp\b09-r3\probe-r1.mjs`）：
```
verified row attempts = [["yande","ok","verified"]]
verified row notQueried = [["iqdb","stopped_after_verified"],["saucenao","stopped_after_verified"]]
frontend states = [["yande","queried","已查询",""],["iqdb","not_queried","","已核实原创，停止后续查询"],["saucenao","not_queried","","已核实原创，停止后续查询"]]
CHECK1 undecided+artist = rejected: CHECK constraint failed: status = 'verified' OR verified_art
CHECK2 verified-without-url = rejected: CHECK constraint failed: status <> 'verified' OR (verified_a
close = {"batchId":1,"removed":1,"remaining":1,"batchKept":true}
after close: groups = 0 unknown = [ 'b.png' ] status = closed
rows after close = [["b.png","no_match","has-evidence"]]
```
即：已核实行 yande 有查询记录、iqdb/saucenao 为 `notQueried(stopped_after_verified)`，前端不再三站全 `absent`；
两条 CHECK 仍守判决边界；关闭批次仍只删 `verified` 行（未决 `b.png` 与其 `evidence` 保留），与 526 不冲突。

旧错误契约已更正：`526-persist-undecided.test.js:72-73` 由 `attempts === null` 改为断言逐站非空；
`rg -n "attempts.*null|null.*attempts" tests` 已无「`attempts` 为 null」的断言（余下均为 `reason: null` 载荷字面量）。
`repository.js:25-26` 的 `evidence===null ? null` 是新建批次 `pending` 行的真实读面（默认 NULL），不是死分支。

红→绿自跑（仓外副本把 `saveVerified` 的 `evidence` 改回 `NULL`）：
```
✖ 524 已核实行从真实 SQLite 读回逐站状态：已查站点留在 attempts，停搜站点留在 notQueried
✖ 524 已核实行前端映射不再三站全 absent：yande=queried，iqdb/saucenao=not_queried 且带停搜原因
✔ 524 迁移 CHECK 仍禁止未决行带已核实画师
ℹ tests 3 / pass 1 / fail 2
```
还原后 3/3 绿。判定：**PASS**。

### R2（seq 525，原 §3-①）未登记入口 — PASS

原文（G-CAND-546 rule 3）：「当点击的可信画师尚未入库时，只允许**进入现有「一次处理一位画师」的
搜索、证据复核、身份确认及添加流程**，最终仍须用户明确核实与确认；不新建第二套画师注册系统，
不直接按图片标签绑定跨平台 UID，不因结果分组自动成为已登记画师」。

实现：`src/web/misc-search/view-artist.js:21-36` `unregistered` → `enabled:true`、
`term = accountUid ?? artist.name`、带 `hint`、target 不含 `artistId`（不伪造 UID、不带已建身份）；
`src/web/misc-search/open-artist.js:5-16` 落点只写既有会话态三处（`setPanelMode('search')`、
`setPanelSearch(term)`、`setViewingArtist(null)`、`setPanelOpen(true)`），不写库、不发建画师请求；
`src/web/misc-search/misc-search-api.js:14-38` 仍只有四个既有端点，无建画师面。

「只预填是否算进入流程」的判定：**算**。侧栏关闭时 `setPanelOpen(true)` 使 `App.vue:24-25` 挂载 `ArtistPanel`，
其 `mounted()` 在 `$nextTick` 调 `restoreSearch()`（`ArtistPanel.vue:245-255`、`:353-356`），命中
`panelMode==='search' && panelSearch!==''` 即 `applySearch(panelSearch)` → 真实 `GET /api/artist-panel?q=<term>`（`:309-338`）。
侧栏已开时只更新检索框（`PanelHeader.vue:33-45`），由用户按既有「提交才发请求」规则触发（`ArtistPanel.vue:271-284`）——
既有侧栏自身的规则，不是新造旁路。原文要的是「进入现有…流程」，本批给的是该流程的真实入口；
「证据复核、身份确认及添加」属该流程内部下一步，落库入口依赖 `@B03 seq 505`，本批不补、不假装已通。

自跑：`node --test tests/unit/web/525-misc-search-view-artist.test.js` → `tests 7 / pass 7 / fail 0`；
`tests/unit/misc-search/525-view-artist.test.js` 与 `tests/integration/misc-search/525-view-artist.test.js` 同轮全绿。
删除反证（仓外副本把 `unregistered` 改回 `enabled:false`）：
```
✖ 525 未登记：可点进入既有画师侧栏检索，预填可信来源 UID，并注明仍需人工确认
ℹ tests 7 / pass 6 / fail 1
```

交付边界如实登记：`artifacts/B03/fill.json` `rows['505']`（G-CAND-526）`status=未实现`，
其 `loc` 写明「真实 UI 链路无法进入人工确认」；整改报告 `report-b09-remediation-r1.md:79-80`
写明 `@B03 seq 505` 且「不补 505、不假装已通」。判定：**PASS**（B09 自身 `fill.json` 未建，见 §5-O6）。

### R4（seq 526，原观察 6）关闭后不回读 — PASS

原文（G-CAND-547 rule 2）：「已通过可靠来源核实且当前搜图任务处理完成、或用户明确完成复核的图片，
在当前正在查看的结果页仍可展示真实状态和证据；**关闭批次/会话后不额外保留其完整逐图结果**、
已核实画师分组和复核日志历史」。

实现：`src/web/misc-search/batch-close.js:4-13` `closeAndReload` 只判服务端已返回的 `batchKept`：
`false` → `apply(null)` 并返回 `null`（不发第二次读）；`true` 才 `readBatch`。
`MiscSearchPage.vue:250-261` 只调这一个入口，`apply` 内清 `selected`/`openGroups`。
服务端 `repository.js:104-114` 仍「删 verified 行 → 无剩余才删批次」，`batchKept` 只有这一处产出。

自跑：`node --test tests/unit/web/526-close-reload.test.js` → `tests 2 / pass 2 / fail 0`
（`calls === [['close',9]]`、`applied === null`、无抛错；对照用例 `batchKept===true` 时
`[['close',9],['read',9]]` 且载荷被应用）。
删除反证（仓外副本去掉 `if (!closed.batchKept)` 分支）：
```
✖ 526 关闭全部已决批次后不再发 GET：直接回空态且无错误态
  AssertionError: 关闭后不得再读同一批次
    actual: [ [ 'close', 9 ], [ 'read', 9 ] ]
    expected: [ [ 'close', 9 ] ]
ℹ tests 2 / pass 1 / fail 1
```
判定：**PASS**（关闭后未决项不可再推进另计 §5-O2，非本整改引入）。

### R5（原观察 1／2）一张词表、删死分支 — PASS

原文（G-CAND-544 rule 3）：「…某来源无法调用、**达到限额**、触发风控、**超时**、无法核实时，
不冒充已完整查询或原创已确认；**分别记录已查询、未查询、跳过原因、错误与候选证据**，
按实情给出未确认/待处理状态」；G-CAND-547 rule 3 同列「搜索服务限流、连接超时…分别保留真实待处理原因」。

一张词表：`src/web/misc-search/misc-search-labels.js:16-35` 只有
`ATTEMPT_STATUS_LABELS`（`ok/unavailable/limited/timeout/error`）与
`REASON_LABELS`（`not_connected/rate_limited/deadline_exceeded/file_missing/source_failed`）两张表，
`FAILURE_REASONS` 已删（`rg -n "FAILURE_REASONS|VIEW_ARTIST_REASONS|unknown_state" src tests` → 零命中）；
唯一消费点 `result-model.js:27-31`（attempt.status / attempt.reason）、`:42`（notQueried 原因）、
`:56`（failureReason）全经 `labelOf`，未登记键回原文、不臆造。

死分支：`view.js:14-36` 只产 `registered`／`unregistered`／`disputed` 三态，
`view-artist.js:9-45` 无第四种返回、无兜底键。判定与「`limited` 是否只为测试造键」分开陈述：

来源侧产出普查（`node D:\tmp\b09-r3\label-producers.mjs`，对每个键 `rg -F` 全仓 `src`、排除词表自身）：
`not_connected`→`sources.js:19`；`error`→`search-image.js:28`；`file_missing`→`wiring:57`；
`source_failed`→`wiring:78`；`stopped_after_verified`→`search-image.js:8`；
`rate_limited`／`deadline_exceeded`→**src 零命中**（只在词表）；`limited`／`timeout`→src 仅命中
`src/web/dashboard/labels.js:35/187`（仪表盘自己的词表，非本域 producer）；`ok`→无 src producer（由注入源返回）。

本席判定这不构成「给不存在的东西加判定」，理由是三条可核事实：① 这四键不是分支/公开面/回退，而是
**原文点名要求分别记录的两种状态**（限流、超时）的唯一文案载体；② 它们经真实生产接缝可达——
`sources` 是 `createMiscSearchDomain({sources})`（`wiring/misc-search.js:18`）与 `searchImage({sources})`
（`search-image.js:47`）的注入参数，`evidence` 按 `attempts` 原样落库（`repository.js:88`），故 526
「下次打开恢复」读回的已存状态必须可渲染；③ 按「无 producer 即删」同一标准，`ok` 也须删（生产默认源只返
`unavailable`），而 `ok` 是核实路径的前提——该标准自相矛盾。故判词表保留，「每键须有 producer」作 §5-O4 前置约束。

实测：`node D:\tmp\b09-r3\probe-labels.mjs` → `failureLabel='未接入'`、
三站 `['未接入','未接入','未接入']`；`tests/unit/web/524-misc-search-result-model.test.js` 5/5 绿
（`limited→受限`、`timeout→超时`、`rate_limited→来源限流`、`deadline_exceeded→查询超时`、`not_connected→未接入`）。
判定：**PASS**（若二审取「键必须有生产 producer」严格读法，本条应改判 FAIL 1，判据与实测已全部列明）。

### N2（文字更正）「零生产调用方」 — PASS

实测 `rg -n "registerArtist" src tests`：`src/` 只命中定义 `src/server/identity/binding.js:45`
与 `src/web/misc-search/view-artist.js:25` 的注释；`tests/` 96 行命中调用
（`tests/unit/identity/societies.test.js:16/40/41/67`、`tests/integration/artist-panel/sup-13-restart-snapshot.test.js:18` 等）。
表述已改准：`view-artist.js:25`「零生产调用方」、`artifacts/B09/build/report-b09-web.md:61`
「**零生产调用方**（…另有测试调用方，生产代码零调用）」；旧「全仓只命中定义本身」字样已不复存在。判定：**PASS**。

## §3 回归与结构四条

### 3.1 522／523／526 未被整改破坏

按文件列表（不按目录）跑 B09 12 个文件，同一命令：
```
node --test tests/unit/misc-search/522-source-order.test.js \
  tests/unit/misc-search/523-stop-on-verified.test.js \
  tests/unit/misc-search/524-group-by-artist.test.js \
  tests/unit/misc-search/524-verified-evidence.test.js \
  tests/unit/misc-search/525-view-artist.test.js \
  tests/unit/misc-search/526-persist-undecided.test.js \
  tests/integration/misc-search/525-view-artist.test.js \
  tests/integration/misc-search/526-batch-persist.test.js \
  tests/integration/misc-search/526-create-routes-wiring.test.js \
  tests/unit/web/524-misc-search-result-model.test.js \
  tests/unit/web/525-misc-search-view-artist.test.js \
  tests/unit/web/526-close-reload.test.js
ℹ tests 61 / pass 61 / fail 0 / skipped 0
```
522／523 的编排与判定未被改动（`search-image.js`、`verify.js`、`sources.js` 与 r2 一致）；
526 的「关闭只删 verified、未决项与批次保留」由 `526 集成：关闭批次只删本批已决逐图结果…` 覆盖且绿。
归属快照 `seqTests` 含 522—526 五键、`unattributedTests` 无本域条目（`--seqs …522-526` 跑法：
`SNAPSHOT modules=248 seq=34/33 missing=0 state=0`）。

### 3.2 依赖接口不依赖实现

`export-contract.mjs` 生成的快照（本席跑在 `D:\tmp\b09-r3\snapshot-b09.json`，不入仓）显示本域外指依赖只有四条：
`src/server/db.js`、`src/server/errors.js`、`src/web/shell/store.js`、`src/web/shell/tokens.json`——
全是导出面，无深引用内部路径、无读写他域内部字段。
域外反向只有三个入口：`src/server/http/routes.js:27`→`misc-search/routes.js`（导出的 `createMiscSearchRoutes`）、
`src/server/main.js:44`→`wiring/misc-search.js`（导出的 `createMiscSearchDomain`）、
`src/web/App.vue:61`→`MiscSearchPage.vue`（组件默认导出）。方向单向，无环。

### 3.3 单一职责（共灭问答，逐个回答）

- `src/web/misc-search/batch-close.js`（本批新增，540 B）：全部输出＝「关闭后是否回读、回读到什么」。
  移走「关闭后页面去向」这个问题，`closeAndReload` 的返回值与 `apply` 调用一起失效；
  `MiscSearchPage.vue:250-261` 的 `close()` 随即无去向。全仓 `rg "batchKept"` 的判定点只有
  `batch-close.js:6` 一处（其余为 `repository.js:110/113` 的产出与用例断言）——无第二处判定，判**单一职责成立**。
- `view-artist.js` vs `open-artist.js`：`view-artist.js` 是纯函数，只产「三态→{enabled,label,hint,target}」，
  无 import `store`、无副作用；`open-artist.js` 只把落点写进既有会话态，不含任何三态判定。
  移走「按钮该不该点/写什么」→ 前者全失效；移走「落点怎么落到侧栏」→ 后者全失效。两个问题不同，
  **判「该分开」，现状正确**（不合并）。
- `src/server/misc-search/repository.js`：全部输出只归属「020 两表的唯一写者/读面」，移走则建批、推进写、读四区、关闭一起失效；
  `view.js` 只归属「逐图结论→四区+查看判定」（注释 `:3` 与实测一致：移走它 `groups/unknown/conflict/failed` 与 `viewArtist` 一起消失）。
- 既有（非本批新增）候选信号：`result-model.js` 同时承载「四区载荷→渲染行」与「逐图来源→渲染行」，
  两者由同一份 `read` 载荷派生、同一页面一处消费；本轮不改，按整改报告 §8-2 交审核席，记 §5-O7，不阻断。

### 3.4 组合优先于继承

`rg -n "extends\s+[A-Za-z]|mixins\s*:"` 在 `src/server/misc-search`、`src/web/misc-search`、
`src/server/wiring/misc-search.js`、`tests/{unit,integration}/misc-search` → 零命中。
`closeAndReload` 走参数注入（`{ closeBatch, readBatch, batchId, apply }`），`createMiscSearchDomain({ db, identityRepo, sources, fsOps, clock })`
是组合根装配，未建类、未加继承链。

### 3.5 状态纪律

`rg -n "@state-holder" src` → 零命中；快照 `stateHolders: []`，与本域代码一致（本域无模块级可变状态持有者）。
模块级常量逐条核过：`enumerate.js:10 IMAGE_EXT`（`new Set`，只读 `.has`）、`advance-plan.js:8 AWAITING_QUERY`（只读 `.has`）、
`repository.js:8 UNDECIDED`（只读展开）、`sources.js:5/13`（`Object.freeze`）、
`misc-search-labels.js:4-61`（全部 `Object.freeze`）、`MiscSearchPage.vue:147 EMPTY_ZONES`（只读常量）——
无 `.add/.delete/.set` 调用，无写入点。会话态仍只经 `shell/store.js`（已豁免持有者）既有函数写入。

### 3.6 新增公开面

本批新增导出只有 `closeAndReload`（`batch-close.js:4`）。生产消费方 `MiscSearchPage.vue:144/252` 真实调用；
`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1193`，`closeAndReload` 未出现在 TEST_ONLY 列表
（`.vue` 计入消费面）。快照中本域 17 个模块的 `exports` 与 `rg` 实测一致，无「无调用方的公开面」新增。

### 3.7 单文件体积

```
Get-ChildItem src,tests -Recurse -File  （11 种扩展名，>20000 B）
COUNT=0
```
本域最大件 `src/web/misc-search/MiscSearchPage.vue` 14 270 B；新增 `batch-close.js` 540 B。按功能边界预拆，无压缩/生成绕过。

## §4 gate

全部为本席在仓库根自跑（并行会话正在改 `src/server/similarity/*`、`src/web/waterfall/*`，未影响本域结果）：

| 项 | 命令 | 实际输出 |
|---|---|---|
| B09 用例（12 文件 / 61 条） | `node --test <12 个文件>` | `tests 61 / pass 61 / fail 0 / skipped 0` |
| 全量 | `node --test`（本轮末次复跑） | `tests 1340 / pass 1339 / fail 0 / skipped 1`（并行会话在增用例；首跑 `1337/1336/0/1`） |
| 单文件体积 | 11 扩展名扫 `src,tests`，`>20000` | `COUNT=0`（最大 `MiscSearchPage.vue` 14 270 B） |
| 批量计划 | `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次表 | `node tools/verify-batch-table.mjs B09` | `SKIP T6 无 fill.json`；`统计：（待填） 5`；末行 `PASS BATCH-TABLE B09` |
| 零读者 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1193` |

说明：全量首跑出现 `tests/integration/account-health/runner-evidence.test.js` 一条 `Error: bad port`
（`_fixture.js:169`），同命令复跑 `fail 0`——属该用例自身端口取值的偶发，非 B09 域，按归属登记不计入本结论。
`verify-batch-table B09` 的 T6 SKIP 与「5 行待填」是 B09 尚无 `fill.json`（见 §5-O6），不是 gate 红。

## §5 新问题与观察项

以下均**非本整改引入**、不构成新增阻断，按「登记归属、不并入本结论」处理。

### O1（观察 · 归属 B09 收口前裁定）关闭后未决行不可继续推进

实测（`node D:\tmp\b09-r3\probe-close-pending.mjs`）：
```
created total = { pending: 3, no_match: 0, conflict: 0, failed: 0, verified: 0 }
closed with 3 pending = {"batchId":1,"removed":0,"remaining":3,"batchKept":true}
after: status = closed counts = {"pending":3,"no_match":0,"conflict":0,"failed":0,"verified":0}
advance after close = rejected: batch_closed
```
即 `remaining>0` 时批次被置 `closed`，`requireOpenBatch`（`wiring/misc-search.js:23-28`）随后拒绝
`advance`／`close`，而 repository 与 wiring 全无「重开」写面（`rg "status = 'open'"` 本域零命中）。
原文 G-CAND-547 rule 3 要求「下次打开只恢复未决待办和未完任务；继续查询时遵守 G543 顺序和 G544…」，
这里「恢复」到了、但「继续查询」被关闭动作永久锁死。与 526 rule 2「关闭批次/会话后不额外保留其完整逐图结果」
不冲突（该句管已决结果），但需判定：关闭是否只清已决项而**保持批次可推进**，还是语义上等于放弃剩余未决项。
本席不代替施工方定方案；建议 B09 收口前由主控裁定并补一条「关闭后未决项如何继续」的用例。

### O2（观察 · 归属 B09 收口前裁定）跨会话无批次发现入口

`MiscSearchPage.vue` 无 `mounted/created`，`batchId` 不落 `sessionStorage`/`localStorage`（`rg` 零命中），
HTTP 面只有新建与按 id 读（`routes.js:5-33` 四条），无「列出批次」端点。故进程重启后只能重扫目录建**新**批次；
526 rule 3「下次打开只恢复未决待办和未完任务」在**同进程内**成立（会话态 `data` 在内存），跨重启无入口回旧批次。
原句未明写「重启后自动恢复」，故不计 FAIL；若二审按「跨会话持久保存」读作跨重启，则此条应升阻断，判据已列明。

### O3（观察 · 既有，非本批）`batch_not_found` 在已发布库上可能不可达

`closeBatch` 在 `remaining===0` 时连批次行一起删（`repository.js:108-111`），页面随即回空态
（`batch-close.js:6-8`，本批已修「关完报错」）。此后同一 id 的 `read/advance/close` 走
`notFound('batch_not_found')`（`wiring/misc-search.js:25/96`）。本地 `020_misc_search.sql` 尚未发布
（未跟踪、`.data/r275.db` user_version=19），当前属合法构造；若将来已发布且出现「id 已知但批次被删」的入口，
该错误面才有真实读者。本轮不判违规，登记待 B09 收口时与 O1 一并处理。

### O4（观察 · 词表维护约束）状态/原因键必须有生产 producer

§2-R5 的判定前提是「这四键（`limited`/`timeout`/`rate_limited`/`deadline_exceeded`）由注入源契约承载」。
现状 `src/` 无 producer（仅默认源 `unavailable/not_connected` 与 `error`）。后续接入真实三站时必须让适配器按此词表产出，
否则词表会重新变成「只为测试造键」；建议届时补「适配器 → 词表键集合相等」用例。本条只作约束登记，不阻断。

### O5（观察 · 既有）`NOT_QUERIED_REASONS` 只有一个键

`stopped_after_verified` 的唯一 producer 是 `search-image.js:8/54`，当前无其它「未查询原因」，不算造键；
但 526 要求「分别保留真实待处理原因」，将来新增不查原因（用户取消、离线）须同步词表，否则 `labelOf` 回原文英文。

### O6（观察 · 记账）B09 尚无 `fill.json`

`verify-batch-table B09` → `SKIP T6 无 fill.json`、`统计：（待填） 5`。五 seq 终态按最高要求 1 第二段统一执行，
本轮不判；但 `@B03 seq 505` 依赖只写在 `report-b09-remediation-r1.md:79-80` 与 `artifacts/B03/fill.json rows['505']`，
B09 自身账未建、`depends` 无法机检。建议收口时随施工报告同轮补 `fill.json`（522—526 五行 + 505 依赖点）。

### O7（观察 · 单一职责候选信号，既有）`result-model.js` 承载两件事

`result-model.js` 同时做「四区载荷→渲染行」与「逐图来源→渲染行」。两者由同一份 `read` 载荷派生、同页一处消费，
移走任一问题另一问题仍成立（不共灭），严格按判据属**两个职责**。本批未改动该文件；整改报告 §8-2 已主动交审核席。
建议在收口或下一个触及该文件的批次按「四区投影」/「来源行投影」拆开；本轮记候选信号不阻断。

### O8（观察 · 文字线索，非阻断）`report-b09-web.md` §5 缺口说明仍是整改前状态

`report-b09-web.md:5` 已按 N2 改准，但同文件 §5 缺口说明仍以「禁用按钮」描述 `unregistered` 入口（整改后已可点）。
属报告与代码的时点差，不影响代码判定；建议收口整理报告时同步，避免下一轮审核按旧文字判。

### 本轮操作披露

`node tools/export-contract.mjs` 默认 `--out` 是 `artifacts/B05/m5/build/contract-snapshot.json`；本席首次调用未带
`--out`，把一份新快照写进 B05 目录（越出本单允许写入面）。该文件此前不存在（`git ls-files` 0 条），已就地删除，
目录恢复为本轮开始状态（其余文件 mtime 未变）；后续快照一律 `--out D:\tmp\b09-r3\…`。本席对 `src/`、`tests/` 零写入。
