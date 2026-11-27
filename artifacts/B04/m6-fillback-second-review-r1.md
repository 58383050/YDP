## 候选复算

发现 **2 项状态抬高的功能阻断**；另有 **1 项严格命令口径下未完成的 gate**。全程未写文件。

六件独立复算如下；R1 为开工，R2 为收工，哈希列取 SHA-256 前 16 位：

| 文件 | R1 SHA | R1 字节 | R2 SHA | R2 字节 | 一致 |
|---|---|---:|---|---:|:---:|
| `artifacts/B04/fill.json` | ce4f4bbad5ad9426 | 402180 | ce4f4bbad5ad9426 | 402180 | 是 |
| `artifacts/B04/rule-table.md` | 7efd8235b5723c01 | 946737 | 7efd8235b5723c01 | 946737 | 是 |
| `ledger/SCHEDULE.md` | a1831751d22df99d | 16722 | a1831751d22df99d | 16722 | 是 |
| `artifacts/B04/m6-fillback.md` | 71b1117e955e4cea | 5404 | 71b1117e955e4cea | 5404 | 是 |
| `artifacts/B04/m6-sweep.md` | e6cd3305f92fb96f | 60629 | e6cd3305f92fb96f | 60629 | 是 |
| `artifacts/B04/m6-fillback-fix-r1.md` | a74a5bfe788bcf28 | 7273 | a74a5bfe788bcf28 | 7273 | 是 |

`src+tests` manifest：

```text
开工：COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
收工：COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
一致：是
```

开工时间 `2026-11-15T02:30:16Z`；最终复算时间 `2026-11-15T05:37:43Z`。`BYTES` 是 manifest 字符串字节数。

## C1 88 行对照

**PASS。** 下表将 sweep 的 `待依赖 @B05/B06` 归一为 `待依赖`；逐行直接比较状态，未用集合计数代替。

| seq | sweep | fill | 一致 |
|---:|---|---|:---:|
| 133 | 已实现 | 已实现 | 是 |
| 135 | 待依赖 | 待依赖 | 是 |
| 136 | 待依赖 | 待依赖 | 是 |
| 137 | 待依赖 | 待依赖 | 是 |
| 138 | 待依赖 | 待依赖 | 是 |
| 139 | 待依赖 | 待依赖 | 是 |
| 140 | 待依赖 | 待依赖 | 是 |
| 141 | 待依赖 | 待依赖 | 是 |
| 142 | 待依赖 | 待依赖 | 是 |
| 197 | 待依赖 | 待依赖 | 是 |
| 198 | 待依赖 | 待依赖 | 是 |
| 199 | 未实现 | 未实现 | 是 |
| 200 | 待依赖 | 待依赖 | 是 |
| 201 | 待依赖 | 待依赖 | 是 |
| 202 | 待依赖 | 待依赖 | 是 |
| 203 | 待依赖 | 待依赖 | 是 |
| 204 | 待依赖 | 待依赖 | 是 |
| 205 | 待依赖 | 待依赖 | 是 |
| 206 | 待依赖 | 待依赖 | 是 |
| 207 | 待依赖 | 待依赖 | 是 |
| 209 | 待依赖 | 待依赖 | 是 |
| 210 | 待依赖 | 待依赖 | 是 |
| 211 | 待依赖 | 待依赖 | 是 |
| 243 | 已实现 | 已实现 | 是 |
| 244 | 已实现 | 已实现 | 是 |
| 248 | 待依赖 | 待依赖 | 是 |
| 249 | 已实现 | 已实现 | 是 |
| 250 | 已实现 | 已实现 | 是 |
| 253 | 已实现 | 已实现 | 是 |
| 256 | 已实现 | 已实现 | 是 |
| 257 | 已实现 | 已实现 | 是 |
| 259 | 待依赖 | 待依赖 | 是 |
| 261 | 已实现 | 已实现 | 是 |
| 264 | 已实现 | 已实现 | 是 |
| 265 | 已实现 | 已实现 | 是 |
| 266 | 已实现 | 已实现 | 是 |
| 267 | 已实现 | 已实现 | 是 |
| 277 | 已实现 | 已实现 | 是 |
| 284 | 已实现 | 已实现 | 是 |
| 285 | 已实现 | 已实现 | 是 |
| 291 | 已实现 | 已实现 | 是 |
| 294 | 已实现 | 已实现 | 是 |
| 295 | 已实现 | 已实现 | 是 |
| 296 | 已实现 | 已实现 | 是 |
| 297 | 已实现 | 已实现 | 是 |
| 298 | 已实现 | 已实现 | 是 |
| 304 | 已实现 | 已实现 | 是 |
| 305 | 已实现 | 已实现 | 是 |
| 307 | 已实现 | 已实现 | 是 |
| 311 | 已实现 | 已实现 | 是 |
| 312 | 已实现 | 已实现 | 是 |
| 314 | 已实现 | 已实现 | 是 |
| 319 | 已实现 | 已实现 | 是 |
| 320 | 待依赖 | 待依赖 | 是 |
| 323 | 已实现 | 已实现 | 是 |
| 433 | 待依赖 | 待依赖 | 是 |
| 435 | 待依赖 | 待依赖 | 是 |
| 615 | 待依赖 | 待依赖 | 是 |
| 616 | 待依赖 | 待依赖 | 是 |
| 617 | 待依赖 | 待依赖 | 是 |
| 618 | 已实现 | 已实现 | 是 |
| 620 | 待依赖 | 待依赖 | 是 |
| 621 | 待依赖 | 待依赖 | 是 |
| 622 | 未实现 | 未实现 | 是 |
| 623 | 待依赖 | 待依赖 | 是 |
| 624 | 待依赖 | 待依赖 | 是 |
| 625 | 未实现 | 未实现 | 是 |
| 626 | 待依赖 | 待依赖 | 是 |
| 627 | 待依赖 | 待依赖 | 是 |
| 628 | 待依赖 | 待依赖 | 是 |
| 629 | 已实现 | 已实现 | 是 |
| 630 | 待依赖 | 待依赖 | 是 |
| 631 | 待依赖 | 待依赖 | 是 |
| 632 | 待依赖 | 待依赖 | 是 |
| 633 | 待依赖 | 待依赖 | 是 |
| 634 | 待依赖 | 待依赖 | 是 |
| 635 | 待依赖 | 待依赖 | 是 |
| 636 | 待依赖 | 待依赖 | 是 |
| 637 | 待依赖 | 待依赖 | 是 |
| 638 | 待依赖 | 待依赖 | 是 |
| 639 | 待依赖 | 待依赖 | 是 |
| 1017 | 已实现 | 已实现 | 是 |
| 1032 | 待依赖 | 待依赖 | 是 |
| 1033 | 未实现 | 未实现 | 是 |
| 1038 | 待依赖 | 待依赖 | 是 |
| 1067 | 待依赖 | 待依赖 | 是 |
| 1092 | 已实现 | 已实现 | 是 |
| 1104 | 待依赖 | 待依赖 | 是 |

**不一致计数 = 0。**

## C2 已实现行有可运行证据

**FAIL：34 行同源，32 行证据支持，314／629 两行不足以支撑“已实现”。**

机器逐行检查结果：

```text
implemented_count=34
same_evidence_count=34
mismatch=[]
```

下表省略共有前缀 `【M6 收口复核 · artifacts/B04/m6-sweep.md】`，证据首段按原文摘录。路径简称：`E/`＝`tests/e2e/dashboard/`，`U`＝`tests/unit/web/task-state.test.js`，`I/`＝`tests/integration/crawl/`。

| seq | ev 首段 | 独立核证 | 判定 |
|---:|---|---|---|
| 133 | `task-routes.test.js:132「133/244/249/…详情只读投影」＋TaskFailureTimeline.vue` | 当前 `I/task-routes.test.js:133`；详情断言在 `:153`，`E/task-page.spec.js:149` 有时间线证据 | PASS |
| 243 | `ResultsPage.vue（DashboardPage.vue:28 挂载）＋results.js:28 batchMetrics…` | 挂载存在；当前统计调用在 `src/server/crawl/results.js:129`；`E/results-artist-groups.spec.js:25` 核总览位置 | PASS |
| 244 | `task-routes.test.js:132…＋TaskHistory.vue＋task-page.spec.js:180…历史轮次` | `I/task-routes.test.js:133`、`E/task-page.spec.js:180` 有真实历史、倒序、摘要及多开断言 | PASS |
| 249 | `task-routes.test.js:132＋task-page.spec.js:180「…默认摘要」` | `E/task-page.spec.js:186` 核倒序、默认摘要 | PASS |
| 250 | `dashboard-shell.spec.js:27「250/276…默认端口监控」＋DashboardPage.vue:28…` | `E/dashboard-shell.spec.js:27` 核首入与重开归位，四内页实际挂载 | PASS |
| 253 | `evidence/open-deferred.md §一…／§四…OPEN_DEFERRED…` | 登记文件 `:4` 保持开放，`:12` 指明区域，`:37` 给复检条件；属登记义务 | PASS |
| 256 | `evidence/m6-closeout.md §5 门控顺序登记…` | 实际文件 `artifacts/B04/evidence/m6-closeout.md:102`，三阶段顺序在场 | PASS |
| 257 | `evidence/m6-closeout.md §6 交付物负向清单…` | 同文件 `:119`，含负向清单及自动测试落图边界 | PASS |
| 261 | `task-notes.spec.js:25「261 用户可读短标签…四类失败标签互斥不串位」` | 当前 `E/task-notes.spec.js:28`；`:60` 有实际失败类别渲染断言；GAP-01 按裁定保留 | PASS |
| 264 | `task-notes.spec.js:40「264 防误读四提示…」` | 当前 `E/task-notes.spec.js:43`，取真实常量逐条核文本 | PASS |
| 265 | `evidence/m6-closeout.md §7…53 项功能审计边界…` | 实际文件 `:139`，含“定案＝需求覆盖确认，不是实现验收” | PASS |
| 266 | `evidence/m6-closeout.md §8…四内容组为框架…` | 实际文件 `:165`，最终四内页依后发 Locked，未代选 | PASS |
| 267 | `DashboardPage.vue:19—28 四内页分离…dashboard-shell.spec.js:17…` | 四个不同组件挂载；`E/dashboard-shell.spec.js:17` 核名称与顺序 | PASS |
| 277 | `dashboard-shell.spec.js:70「277…会话态保留」＋task-scroll.spec.js:114…` | 当前壳用例在 `:86`；双栏用例 `E/task-scroll.spec.js:114` 实测滚动值 | PASS |
| 284 | `task-state.test.js:31「278/279/284 分栏比例…」＋:40「283/284 窄屏」…` | 当前 `U:35`、`:44`；`E/task-page.spec.js:24` 有拖动与恢复断言 | PASS |
| 285 | `task-scroll.spec.js:255「285 两栏高度占用…」` | 用例确在 `:255`，实测可用高度比例和底部留白 | PASS |
| 291 | `task-state.test.js:61「290/291/295…无异常则次级全收起」…` | 当前 `U:65`；`TaskSourceProgress.vue:122` 消费统一判定 | PASS |
| 294 | `task-state.test.js:79「294/295/308/309/310…手动查看不抢占」…` | 当前 `U:83`；组件 watcher 使用同一判定 | PASS |
| 295 | `task-state.test.js:61/79「…全收起才按 Y>P>D 自动展开」…` | 当前 `U:65`、`:83`；`task-state.js:96` 支持所述分支 | PASS |
| 296 | `task-state.js:93 orderTimeline＋TaskFailureTimeline.vue；弱点…` | 原指针不准；实际 `TaskSourceProgress.vue:138` 仅调整展开键，无主动滚动定位 | PASS，观察 |
| 297 | `task-state.test.js:87「297/298/311/312 切画师…」…` | 当前 `U:91`；生产 `task-state.js:74` 与组件调用在场 | PASS |
| 298 | `task-state.test.js:87「…原来源不存在→全收起」` | 当前 `U:95` 有对应反例，生产分支 `task-state.js:77` | PASS |
| 304 | `task-other-sources.spec.js:66「304 进度面低频来源详情」＋task-state.test.js:136…` | 低频来源同号不能替代保展；真正保展证据为 `U:140`、`TaskFailureTimeline.vue:111` | PASS，观察 |
| 305 | `task-state.test.js:136「300—305/314/315/318…新事件不抢占」；弱点…` | 当前 `U:140` 只验展开键；组件 `TaskFailureTimeline.vue:111` 不主动改滚动位置，未证明专项滚动运行断言 | PASS，观察 |
| 307 | `task-state.test.js:190「307 故障链展开状态继承…」＋task-page.spec.js:272…` | 当前 `U:191` 及反例用例；`E/task-page.spec.js:272` 核合并后展开态 | PASS |
| 311 | `task-state.test.js:87…＋:116「299/306—312 时间线…按恢复确认时间排序」` | 实质排序证据为当前 `U:120`、`:130`、`:134`；生产排序在 `task-state.js:135` | PASS |
| 312 | `task-state.test.js:116「…摘要同时保留首次失败时间」` | 当前 `U:133`；`TaskFailureTimeline.vue:28` 展示两时间 | PASS |
| 314 | `task-state.test.js:136「300—305/314/315/318 事件详情单开」＋task-last-round.spec.js:17` | 引用 unit 只验事件键；所引 e2e 无布局断言。生产 `TaskLastRound.vue:222` 使用固定视口阈值 `640px`，违反原件真实可用空间条件 | **FAIL，FB-B01** |
| 319 | `task-state.test.js:144「313—319/331/332/333…跨任务继承」` | 当前 `U:148`；`TaskLastRound.vue:86`、`:127` 消费同一继承判定 | PASS |
| 323 | `task-state.test.js:163「321—325/336—339/432…未知不填 0」…` | 当前 `U:167`，核名称、顺序、单位、未知与真零；组件消费统一口径 | PASS |
| 618 | `TasksPage.vue:6 注释「618 负向：本页无弹窗」＋服务侧…` | 已读组件 template／脚本，任务刷新无完成弹窗，相关路由无通知端点；不只采信注释 | PASS，观察 |
| 629 | `RowStatus.vue:29—33…四态行内直显＋row-state.spec.js:81「全量重扫排队中」` | 测试人工注入 `tasks`；真实 `artist-panel/query.js:53` 返回行无该字段，`ArtistRow.vue:101` 因而读为空数组 | **FAIL，FB-B02** |
| 1017 | `跟随行…验收跟随 seq 133…证据＝task-routes.test.js:132` | 当前真实用例 `I/task-routes.test.js:133`，随 133 同判 | PASS |
| 1092 | `dashboard-shell.spec.js:189「B04-R1 S04-A…」＋DashboardPage.vue:28…` | 当前 `E/dashboard-shell.spec.js:205` 核入口、四内页与集中信息 | PASS |

**1067 实际是待依赖，不属于这 34 行。** 它与 636—639 同判；跟随用例存在，组合根未接线仍保留待依赖。

314／629 的错误已存在于 sweep；回填忠实复制不影响 C1 通过，也不能消除 C2 的实际交付缺漏。

## C3 待依赖 50 行有归属

**PASS。** 50 行全部 `depends=["@B05/B06"]`；50 行 `ev` 均逐字保留 sweep 判定依据及其中的明确依赖点。无仅写批号而遗漏依赖点的行。

| seq | 行数 | ev 中的具体依赖点 |
|---|---:|---|
| 135–142、201–204、206、209、211、433 | 16 | 组合根接线后 counters 产真实指标，词汇与 UI 才有真实承载 |
| 197、198、200、205、207、210、248、259、320、435、615、616、617、621、623、624、627、628、630–634、1032、1038 | 25 | `createEngine` 生产装配及真实取数、配对、`crawl_work`／settlement／轮次快照写入 |
| 620 | 1 | `createGates` 发布／分派生产调用方及 `engine.afterTask` |
| 626 | 1 | 增量完成后 queue→engine 的自动 kick |
| 635 | 1 | B06 seq 747／748／749 本体及 `createGates` 生产调用方 |
| 636–639、1067 | 5 | B05 seq 674 发布接线及 `engine.afterTask` |
| 1104 | 1 | 各域生产写者经唯一 `logs/journal.js` 落账 |
| **合计** | **50** | **缺失 0** |

## C4 四行未实现

**PASS。** 四行均保持未实现，`depends` 均为本批欠账说明，没有用 `@B05/B06` 充抵。

| seq | 具体去向 | 保留及独立复核的依据 |
|---:|---|---|
| 199 | 抓取侧写入“本轮取得事实”载体，跨批登记 | `rg -n validDetail src tests`：`HITS=0`、`EXIT=1` |
| 622 | TSP 失败状态 UI 主落点＋点名 e2e | `rg -n 'GM-145\|622\|适度失败\|阻塞式弹窗\|失败状态' src tests`：`HITS=0`、`EXIT=1` |
| 625 | GM-219 右键入口＋执行前确认 UI | `rg -n /api/crawl/rescan src/web`：无输出、`EXIT=1`；现有右键仍为账号正常／停用 |
| 1033 | 三段分别登记；明确 B05 seq 683／686、B06 740–750 本体及准入接线 | `createEngine/createGates/routeDiscovery` 搜索只有定义及注释，无生产调用方 |

1033 的 `depends` 写“见 ev”，而 ev 已列出具体目标与三段欠账，未以笼统批号替代。

## C5 GAP-01 落法

**PASS。**

`fill.json:612` 的 ev 包含 `【GAP-01】`、`engine.js:219` 及 `artifacts/B04/m6-gap-01-ruling.md` 指针；状态字段仍为 `已实现`。

与裁定 `m6-gap-01-ruling.md:34` 一致：缺口独立登记，未混入状态字段。回填报告亦保留“施工二审 r6 FAIL/1，唯一阻断挂 GAP-01”的表述，没有改称施工二审 PASS。

## C6 全表守恒与对齐

**PASS（结构与同源性）。**

独立读取全部键并对照计划、规则账：

```text
COUNT=315
STATUS=已实现 261 / 待依赖 50 / 未实现 4
MISSING=[]
EXTRA=[]
BAD_ID=[]
BLANK_EV=[]
```

亲跑：

```text
PASS T1 行数 — 表 315 / 计划 315
PASS T2 seq 序列 — 315 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 261 / 待依赖 50 / 未实现 4
PASS BATCH-TABLE B04
EXIT=0
```

原导出器 ESM 源码在内存执行两轮，生成内容逐字节等于当前 `rule-table.md`，两轮均：

```text
BEFORE=GENERATED=AFTER=
7efd8235b5723c0181b5d8111cb8845626cb840c60f5398a8ad87703e29b8e57
EXIT=0
```

该执行截取写入内容到内存，没有运行写盘的裸 CLI；严格 C8 命令要求另见下节。

## C7 SCHEDULE 勾选依据

**PASS（勾选集合与证据索引）；不抵消 C2 两项错误。**

全文枚举恰好 23 个 `[x]`，无额外误勾。实际汇总路径是 `artifacts/B04/evidence/m6-closeout.md`，下表简称 `closeout`。

七个 A 组通过全组 seq 核证；closeout §2／§3 直接列的是 R 六项与 SUP 十项。

| 已勾项 | SCHEDULE 行 | 依据 |
|---|---:|---|
| B04-01 | 106 | 271 seq，账面 244已／26待／1未；ev、未交付归属均非空 |
| B04-02 | 107 | 26 seq，4／20／2；ev、归属均非空 |
| B04-03 | 108 | 5 seq，4／1／0；ev、归属均非空 |
| B04-04 | 109 | 4 seq，4／0／0；ev 非空 |
| B04-05 | 110 | 4 seq，4／0／0；ev 非空 |
| B04-06 | 111 | 3 seq，0／2／1；ev、归属均非空 |
| B04-07 | 112 | 2 seq，1／1／0；ev、归属均非空 |
| B04-R1 | 116 | closeout:39 → `E/dashboard-shell.spec.js:205` |
| B04-R2 | 117 | closeout:40 → `I/b04-r2-seq90-gate.test.js:17` |
| B04-R3 | 118 | closeout:41 → 同一用例内补扫门控断言 |
| B04-R4 | 119 | closeout:42 → `I/pool-coexistence.test.js:17` |
| B04-R5 | 120 | closeout:43 → `E/dashboard-shell.spec.js:224` |
| B04-R6 | 121 | closeout:44 → R2 同一运行证据，不双计 |
| SUP-03 | 250 | closeout:75 → `E/task-sup.spec.js:30`；`I/task-routes.test.js:197` |
| SUP-04 | 251 | closeout:76 → `E/results-paging.spec.js:19`、`:55` |
| SUP-05 | 252 | closeout:77 → `tests/unit/crawl/scheduler.test.js:6`、`:30`、`:49`；`engine.test.js:165`、`:228` |
| SUP-07 | 254 | closeout:78 → `E/task-sup.spec.js:58`；`I/sup-07-paging-no-side-effect.test.js:78` |
| SUP-08 | 255 | closeout:79 → `E/results-artist-groups.spec.js:138` |
| SUP-09 | 256 | closeout:80 → `E/results-restart.spec.js:8`；`I/task-routes.test.js:215` |
| SUP-10 | 257 | closeout:81 → `E/results-paging.spec.js:36`、`:55` |
| SUP-12 | 259 | closeout:82 → `E/task-sup.spec.js:90`；集成同族 `:98` |
| SUP-14 | 261 | closeout:83 → `E/task-sup.spec.js:124`；集成同族 `:121` |
| SUP-15 | 262 | closeout:84 → `E/task-sup.spec.js:144`；集成同族 `:143` |

运行留痕在场：`m6-b04-r-integration.txt` 为 `pass 2 / fail 0`，`m6-b04-r-e2e.txt` 为 `2 passed (4.3s)`。

SUP-01／02／06／11／13、REQ-D019-1…4 及其他批次均未勾。

## C8 gate 实跑复算

**FAIL：FB-B03。四支校验器已直接实跑；所列导出裸 CLI 两次未执行。**

| 命令／检查 | 本轮实际末行或输出 | EXIT |
|---|---|---:|
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` | 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=823` | 0 |
| 导出器原源码内存执行两轮 | 两次 `B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md`；生成字节与磁盘相等 | 0 |
| `git status --porcelain -- src tests` | 96 条；含 `artifacts/`＝否 | 0 |
| 白名单体积扫描 | `CODE_FILES=338`，`COUNT_GT20K=0` | 0 |

由于“不得写任何文件”和当前只读沙箱，导出器写入被截取至内存；**不能把该等价核对写成所列裸 CLI 已跑两次**，故严格 C8 不给 PASS。

`node --test`／build／e2e 本次不重跑的依据成立：

- 开工、收工 355 文件 manifest 完全一致。
- 全部路径及 mtime 列表的独立摘要前后均为  
  `5ef9929cb67938452bf8ab7c488a1182a67641c6b288686918c68a7fcfcfd734`。
- 最新源码 mtime 为 `2026-11-15T01:02:30.754Z`，早于回填窗口；窗口内变更文件数 0。
- `git status` 两端均为同一批 96 条累积未提交项。
- 同 manifest 的既有最终 gate 留痕为 `894 / 893 pass / 0 fail / 1 skip`、build `EXIT=0`、e2e `232 passed`。

全文件扫描另命中 `src/server/pinyin-table.json` 266981 B；它不在指定 12 类扩展名白名单，不据此判超限。

## A1 整改完备性

**FAIL（独立核证范围未闭合，列观察项，不新增功能阻断）。**

已独立核实：

- 一审 r1 两条 FAIL 确为 C8 未执行、候选未复算。
- `m6-fillback-c8-ruling.md` 当前不存在：`RULING_EXISTS False`。
- 原始探针分别保留 `DENIED/DENIED`、`OK/ALLOWED`、`OK/DENIED`。
- `D:/tmp/b04m6fbi2.out` event 182 的实际读取快照含：

```text
86: cliArgs.push('-y', '--disallowedTools', 'Edit', 'Write', 'NotebookEdit');
90: if (args['no-proxy']) {
```

核证限制：

```text
Get-Content C:/Users/24964/.codebuddy-accounts/codeg-team/wb-direct.cjs
PermissionDenied / UnauthorizedAccessException
EXIT=1
```

因此不能声称亲读了该仓外文件当前字节。`--permissions allow` 的 `unknown option` 也未找到独立原始日志。

另，最终探针支持的是 Write／Edit 工具不可用；原始日志显示 Bash 仍可写探针文件。报告应保留“指定工具限制＋只读纪律”的边界，不能泛称所有写入均被技术拦截。

## A2 红→绿复现

**FAIL，归并 FB-B03，不另计。**

四校验器、候选哈希、git 状态与体积检查均已由本轮亲跑转绿，候选复算不再依赖被审方给定值。

但 C8 要求的导出裸 CLI 两次仍未实跑，不能宣称一审 r1 的 C8 已按全部原始命令完整转绿。

## A3 消费端反证

**FAIL（语义静默通过），归并 FB-B01／FB-B02，不另计。**

三支消费者均能运行，机械对齐没有差异：

```text
verify-batch-table：PASS BATCH-TABLE B04                         EXIT=0
verify-schedule：PASS SCHEDULE（55 项 / 1120 条 / 后发 19）       EXIT=0
export 原源码：B04：315 条，已判定 315，未判定 0 → …             EXIT=0
```

但它们确实让 314／629 两行“已实现”通过：T5 检查状态合法、证据非空及位置格式，不判断证据是否覆盖实际义务；schedule 校验覆盖与归属。因此这些 PASS 不能抵消 C2 的实际反证。

不要求校验器解析中文散文；应修正源判定及其证据。

## A4 观察项处置

**PASS。**

留痕 `m6-fillback-gate.txt` 的 R1／R2 与磁盘现值逐行复算，**12/12 一致**：

| 文件 | SHA[:16]／字节 | 留痕 R1 行 | 留痕 R2 行 | 一致 |
|---|---|---:|---:|:---:|
| fill.json | ce4f4bbad5ad9426／402180 | 43 | 49 | 是 |
| rule-table.md | 7efd8235b5723c01／946737 | 44 | 50 | 是 |
| SCHEDULE.md | a1831751d22df99d／16722 | 45 | 51 | 是 |
| m6-fillback.md | 71b1117e955e4cea／5404 | 46 | 52 | 是 |
| m6-sweep.md | e6cd3305f92fb96f／60629 | 47 | 53 | 是 |
| m6-fillback-fix-r1.md | a74a5bfe788bcf28／7273 | 48 | 54 | 是 |

五项处置均真实落地：

- O-01：整改 §5 已区分账目／sweep 未变与报告追加留痕。
- O-02：已承认旧派单权限开关表述错误。
- O-03：gate 已重生成，包含整改报告，六件两轮均与现值一致。
- O-04：保留导出重写但字节不变的历史披露。
- O-05：gate:57 已明确白名单口径及 `.json` 例外。

## 观察项

- **O-01 路径**：派单及回填报告引用的 `artifacts/B04/m6-closeout.md` 不存在；实际文件在 `artifacts/B04/evidence/m6-closeout.md`，证据可追。
- **O-02 指针漂移及射程**：多处旧行号已漂移；296 的 `orderTimeline`、304 的同号低频来源用例不能单独证明所述滚动／事件义务。305 没有专项 `scrollTop` 运行断言，本轮不把尚未验证的浏览器行为增加为功能阻断。
- **O-03 散文差异**：1067 实际为待依赖；sweep §GAP-01 末行与裁定 §5 有表述冲突，但 fill 按明确裁定执行。均不占阻断名额。
- **O-04 A1 核证限制**：仓外工具当前文件被拒读，探针矩阵部分 flags 归因缺独立原始留痕，不能给无保留的“全部亲核”。
- **O-05 留痕时间**：整改写 `02:28:25Z`，当前 gate 实际为 `02:28:52.950Z`；六件现值比较仍全部相符。

## 结论

五项最高要求分别判定：功能完整 **FAIL**；模块化、禁止补丁套补丁、禁止无实际对象的判定、修改空间在本次回填改动范围内未发现新增违反。候选未变不代表 C2 的错误状态成立。

**FB-B01 — seq 314 状态抬高**

事实：[fill.json:983](<D:/program files/tools/codeg-YDP/artifacts/B04/fill.json:983>) 写已实现，但原件 `G_CURRENT_EFFECTIVE_CLEAN.json:2382` 明确要求基于真正可用空间、不预设固定屏幕阈值；[TaskLastRound.vue:222](<D:/program files/tools/codeg-YDP/src/web/dashboard/TaskLastRound.vue:222>) 唯一纵排条件为 `@media (max-width:640px)`，引用测试没有该布局断言。

应改：先在唯一来源 sweep 如实登记未交付义务及去向，再同源回填；若保留已实现，须先补齐既有组件内的实际功能和对应证据。

只读复现：

```powershell
@'
import re,sys
from pathlib import Path
s=Path('src/web/dashboard/TaskLastRound.vue').read_text(encoding='utf-8-sig')
found=re.findall(r'@media\s*\(max-width:\s*(\d+)px\)',s)
print('FIXED_VIEWPORT_BREAKPOINTS='+str(found))
print('CONTAINER_QUERY='+str('@container' in s))
print('WIDTH_OBSERVER='+str('ResizeObserver' in s))
t=Path('tests/e2e/dashboard/task-last-round.spec.js').read_text(encoding='utf-8-sig')
print('REFERENCED_E2E_LAYOUT_ASSERTIONS='+str(any(x in t for x in ['setViewportSize','boundingBox','flex-direction','grid-template-columns'])))
sys.exit(1 if found else 0)
'@ | python -X utf8 -B -
```

实际输出：

```text
FIXED_VIEWPORT_BREAKPOINTS=['640']
CONTAINER_QUERY=False
WIDTH_OBSERVER=False
REFERENCED_E2E_LAYOUT_ASSERTIONS=False
EXIT=1
```

**FB-B02 — seq 629 以测试注入字段代替生产读取链**

事实：[fill.json:2127](<D:/program files/tools/codeg-YDP/artifacts/B04/fill.json:2127>) 宣告已实现；[query.js:53](<D:/program files/tools/codeg-YDP/src/server/artist-panel/query.js:53>) 的真实画师行没有 `tasks`，而组件只消费该字段。所引测试明确通过 `seamPanel` 人工加入任务状态。

应改：把缺失读取段如实登记状态与具体归属；若保留已实现，须补齐既有画师行读取职责中的真实状态投影，并以真实链证据替换接缝渲染证据。先修 sweep，再同步派生账目。

只读复现：

```powershell
node --input-type=module -e "import {listArtistPanel} from './src/server/artist-panel/query.js'; const repo={listArtists:()=>[{id:1,status:'managed'}],listNames:()=>[],listAccounts:()=>[],currentName:()=> 'artist',isSelected:()=>true}; const row=listArtistPanel(repo).artists[0]; console.log(JSON.stringify({keys:Object.keys(row),tasks:row.tasks??null})); if(!Object.hasOwn(row,'tasks')) process.exitCode=1;"
```

实际输出：

```text
{"keys":["artistId","name","status","selected","formerNames","platformNames","accounts","pendingArchive"],"tasks":null}
EXIT=1
```

**FB-B03 — C8 指定的导出裸 CLI 两次缺本轮实跑证据**

事实：本轮完成了原导出器源码两轮内存执行及字节比较，未执行会写盘的 `node tools/export-batch-table.mjs B04` 裸 CLI，不能冒称满足该明确命令要求。

应改：在允许该生成动作的审核环境补足两次裸 CLI、EXIT 及前后 SHA；本轮内存结果只能作为同源字节证据。

应补实跑的命令：

```powershell
node tools/export-batch-table.mjs B04
Get-FileHash artifacts/B04/rule-table.md -Algorithm SHA256
node tools/export-batch-table.mjs B04
Get-FileHash artifacts/B04/rule-table.md -Algorithm SHA256
```

本项实际状态：**裸 CLI 未执行，无其 EXIT；内存执行 EXIT=0，两轮生成 SHA 均与磁盘相同。**

```text
SECOND_REVIEW: FAIL/3
```
