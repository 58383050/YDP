## 候选复算

六件均亲自复算。R1＝开工，R2＝收工；表内为 SHA-256 前 16 位。

| 对象 | R1 SHA／字节 | R2 SHA／字节 | 一致 |
|---|---|---|---|
| `artifacts/B04/m6-fillback.md` | `d5809d8576b6496e`／7736 | `d5809d8576b6496e`／7736 | 是 |
| `artifacts/B04/fill.json` | `2c6e3c587c734f0e`／403470 | `2c6e3c587c734f0e`／403470 | 是 |
| `artifacts/B04/m6-sweep.md` | `1c6fa8f2ef9d942a`／62032 | `1c6fa8f2ef9d942a`／62032 | 是 |
| `artifacts/B04/rule-table.md` | `89615673c820742c`／948027 | `89615673c820742c`／948027 | 是 |
| `ledger/SCHEDULE.md` | `a1831751d22df99d`／16722 | `a1831751d22df99d`／16722 | 是 |
| `artifacts/B04/m6-fillback-fix-r4.md` | `d5aca36686dd888b`／3450 | `d5aca36686dd888b`／3450 | 是 |

`src＋tests` 按指定口径生成 manifest：

```text
开工：COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
收工：COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
一致：是
```

审核窗口：`2026-11-15T06:41:27.772140Z—06:53:06.112807Z`。只有导出器重写了 `rule-table.md`，其字节未变；其余五件及全部源码、测试文件的 mtime 均未变。未写审核报告或临时脚本。

## C1 88 行对照

**PASS。** 机器解析原表，并应用 `m6-sweep.md:192`、`:193` 的改判；待依赖状态去掉批次说明后比较。

| seq | sweep | fill | 一致 |
|---:|---|---|---|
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
| 314 | 未实现 | 未实现 | 是 |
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
| 629 | 未实现 | 未实现 | 是 |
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

```text
C1_ROWS 88
MISMATCH 0
有效分布：已实现 32 / 待依赖 50 / 未实现 6
```

**不一致计数＝0。**

## C2 已实现 32 行证据

**PASS。** 32 行 sweep「判定依据」均完整进入对应 `ev`，逐行追到文件、用例或登记载体。下表省略共同前缀 `【M6 收口复核 · artifacts/B04/m6-sweep.md】`；证据首段以省略号截取。

路径缩写：

- `UT`＝`tests/unit/web/task-state.test.js`
- `TP`＝`tests/e2e/dashboard/task-page.spec.js`
- `DS`＝`tests/e2e/dashboard/dashboard-shell.spec.js`
- `TR`＝`tests/integration/crawl/task-routes.test.js`
- `CLOSE`＝`artifacts/B04/evidence/m6-closeout.md`

| seq | `ev` 首段 | 本轮追证结果 | 判定 |
|---:|---|---|---|
| 133 | `task-routes.test.js:132「…详情只读投影」＋TaskFailureTimeline.vue` | 当前 `TR:133`，断言真实事件、时间与原始 detail；`TP:149` 时间线交互 | PASS |
| 243 | `M5 已交付 ResultsPage.vue…＋…总览在最上` | `DashboardPage.vue:28` 挂载成果页；`results-artist-groups.spec.js:25` 检查总览位置 | PASS |
| 244 | `…详情只读投影＋TaskHistory.vue＋…历史轮次` | `TR:133`、`TP:180` 历史倒序、摘要、展开及汇总 | PASS |
| 249 | `task-routes…＋task-page…默认摘要` | `TP:189` 检查默认无展开详情，点击后才出现 | PASS |
| 250 | `dashboard-shell.spec.js:27「250/276…默认端口监控」` | `DS:27` 检查首次及重开默认页；成果页实际挂载 | PASS |
| 253 | `open-deferred.md §一…／§四…OPEN_DEFERRED` | 登记文件 `:12` 区域、`:37` 复检条件、`:45` 时点；未冒充界面已完成 | PASS |
| 256 | `m6-closeout.md §5 门控顺序登记` | `CLOSE:102`，`:109—112` 明列三阶段顺序 | PASS |
| 257 | `m6-closeout.md §6 交付物负向清单` | `CLOSE:119`，`:126—129` 明列禁止交付项及边界 | PASS |
| 261 | `task-notes…「261 用户可读短标签…」` | 当前 `task-notes.spec.js:28`、`:60`；六词、四类标签及真实类型映射断言存在 | PASS |
| 264 | `task-notes…「264 防误读四提示…」` | 当前 `task-notes.spec.js:43`，逐项比较四提示和六词 | PASS |
| 265 | `m6-closeout.md §7…53 项功能审计边界` | `CLOSE:139`、`:145—163`，明确需求覆盖确认与实现验收的边界 | PASS |
| 266 | `m6-closeout.md §8…四内容组为框架` | `CLOSE:165`、`:171—178`，回指最终页名、数量与顺序的权威条目 | PASS |
| 267 | `DashboardPage.vue:19—28 四内页分离…` | 四组件实际分离；`DS:17` 检查四个名称及固定顺序 | PASS |
| 277 | `…关闭 S04 再打开…＋task-scroll.spec.js:114` | 当前 `DS:86`；`task-scroll.spec.js:114` 检查两栏各自恢复位置 | PASS |
| 284 | `…分栏比例…＋…窄屏…＋TasksPage.vue:55` | 当前 `UT:35`、`:44`；组件实际导入并使用比例、窄屏函数 | PASS |
| 285 | `task-scroll.spec.js:255「285 两栏高度占用…」` | 用例实际测两栏高度比例和底部留白；`TasksPage.vue:284` 对应高度实现 | PASS |
| 291 | `…Y>P>D 异常优先…无异常则次级全收起` | 当前 `UT:65`，含无可信异常返回空展开键；`TP:126` 检查渲染 | PASS |
| 294 | `…手动查看不抢占＋TaskSourceProgress.vue` | 当前 `UT:83`、`TaskSourceProgress.vue:140` watcher 接入 | PASS |
| 295 | `…全收起才按 Y>P>D 自动展开` | 当前 `UT:65`、`:83`；组件调用同一状态函数 | PASS |
| 296 | `task-state.js:93 orderTimeline＋TaskFailureTimeline.vue；弱点…` | 文件可追；实际相关来源更新在 `TaskSourceProgress.vue:138—145`，未加入主动滚动。证据射程见 O-02 | PASS |
| 297 | `…切画师：新任务可信异常优先…` | 当前 `UT:91`、`TaskSourceProgress.vue:135` | PASS |
| 298 | `…原来源不存在→全收起` | 当前 `UT:95` 明确断言原来源缺失返回空展开键 | PASS |
| 304 | `…低频来源详情＋…事件详情单开` | 低频同号用例存在；本行事件义务实际由 `UT:140—145`、时间线 watcher `:113` 承担 | PASS |
| 305 | `…事件详情单开…新事件不抢占；弱点：滚动数值…` | `UT:140` 和 `TaskFailureTimeline.vue:111—115` 可追；无独立滚动数值断言，见 O-02 | PASS |
| 307 | `…故障链展开状态继承…＋task-page.spec.js:272` | 当前 `UT:191`、`:214` 等反例；`TP:272` 检查合并后仍展开；唯一键在 `task-state.js:142` | PASS |
| 311 | `…切画师…＋…时间线…按恢复确认时间排序` | 当前 `UT:91`、`:120—135`，分别检查来源选择及事件排序 | PASS |
| 312 | `…摘要同时保留首次失败时间` | 当前 `UT:133—134` 检查首次失败及确认恢复时间 | PASS |
| 319 | `…最近一轮来源卡…跨任务继承` | 当前 `UT:148—153`，来源存在则继承，否则收起 | PASS |
| 323 | `…三固定 KPI…未知，不填 0＋TaskRoundSummary.vue` | 当前 `UT:167`；`TaskRoundSummary.vue:47—50` 消费同一 `kpiDisplay` | PASS |
| 618 | `TasksPage.vue:6…无弹窗＋…无通知端点` | 已读任务页及其引用组件、路由；未发现阻塞弹窗／通知端点。旧端点数量描述见 O-02 | PASS |
| 1017 | `跟随…seq 133…证据＝task-routes.test.js:132` | 跟随对象及当前 `TR:133` 对齐，不新增第二套实现 | PASS |
| 1092 | `…B04-R1 S04-A 独立抓取仪表盘入口可达…` | 当前 `DS:205` 从首页点击真实入口，检查四页签和非示例呈现 | PASS |

```text
C2_COUNT=32
SWEEP_BASIS_NOT_IN_EV=0
```

本轮未重跑这些单元、集成及浏览器测试；本项使用亲读的文件定位与现存用例，跳过重跑的成立性见 C8。

## C3 待依赖 50 行归属

**PASS。** 逐行检查结果：

```text
C3_COUNT=50
depends 非空且符合项目组合批次格式=50
sweep 具体依赖点原文进入 ev=50
C3_BAD=[]
```

50 行当前 `depends` 均为 `["@B05/B06"]`。具体依赖点按相同内容合并展示，覆盖每个 seq：

| seq | 数量 | `ev` 中的具体依赖点 |
|---|---:|---|
| 135、136、137、138、139、140、141、142、201、202、203、204、206、209、211、433 | 16 | 组合根接线后，由 `counters.js` 的 `roundMetrics／batchMetrics／roundSnapshot` 产出真实指标 |
| 197、198、200、205、207、210、248、259、320、435、615、616、617、621、623、624、627、628、630、631、632、633、634、1032、1038 | 25 | `createEngine` 生产装配接入真实取数／配对，写入 `crawl_work／settlement／轮次快照` |
| 620 | 1 | `createGates` 的发布、分派生产调用方，以及 `engine.afterTask` 发布触发 |
| 626 | 1 | `queue→engine#enqueueRescan` 的 kick 接线 |
| 635 | 1 | `@B06 seq 747/748/749` 封面失败占位、重试补齐本体及 `createGates` 调用方 |
| 636、637、638、639、1067 | 5 | `@B05 seq 674` 统一入流／发布组合根及 `engine.afterTask` |
| 1104 | 1 | 各域生产写者经唯一 `logs/journal.js` 写入 crawl/task/port/platform 事件 |

亲跑：

```text
rg -n 'createEngine\(|createGates\(|routeDiscovery\(' src

src\server\crawl\engine.js:9:export function createEngine({
src\server\crawl\gates.js:9:export function createGates({ repository, clock }) {
src\server\crawl\gates.js:63:    routeDiscovery({ artistId }) {
RG_EXIT=0
```

只有定义，无生产调用；`src/server/main.js:230—232` 亦明确登记该接线去向。没有把域测试替身抬成生产链已交付。

## C4 未实现六行

**PASS。** 六行均为“未实现”；没有用 `@B05/B06` 代替当前欠账去向。314、629 的 `depends` 为空，但 `ev` 和 sweep 已写具体去向。

| seq | `fill.json` 起始行 | 保留的判定依据 | 具体去向 |
|---:|---:|---|---|
| 199 | 132 | `rg validDetail` 无命中，缺本轮取得事实载体 | 抓取侧写入本轮取得事实载体，跨批登记 |
| 314 | 979 | 固定 640px 阈值；四项探针结果保留 | 既有组件按可用空间判定，补布局断言 |
| 622 | 2053 | 点名／失败状态检索无命中；已有引擎测试只证半区 | TSP 失败状态 UI 主落点及点名 e2e |
| 625 | 2083 | 服务半区存在，前端无 rescan 发起方 | 右键全量重扫入口及执行前确认 |
| 629 | 2123 | 真实画师行无 `tasks`，旧用例经接缝注入 | 既有画师行读取职责补真实状态投影 |
| 1033 | 2296 | 引擎／门控只有定义，配对本体未交付 | 准入编排生产链、B05 相似检索及 B06 封面本体分别落实 |

本轮亲跑：

```text
rg -n 'validDetail' src tests
（无输出）
RG_EXIT=1

rg -n 'GM-145|适度失败|阻塞式弹窗|失败状态' src tests
（无输出）
RG_EXIT=1
```

`rg -n 'rescan|右键|contextmenu' src/web` 有普通右键相关命中，但没有 `rescan` 发起方；原证据“仅两处”的措辞已过时，见 O-02。314、629 的实跑输出见 A2。

## C5 GAP-01 落法

**PASS。**

- `fill.json:608` 起，seq 261 的 `status=已实现`。
- `ev` 含 `GAP-01` 和 `artifacts/B04/m6-gap-01-ruling.md` 指针。
- 裁定 `:34` 明确要求主体仍记已实现，缺口单独登记。
- `m6-fillback.md:7—9` 保留施工二审 r6 `FAIL/1` 的历史，没有改写为施工二审 PASS。

本轮结论只针对记账回填对象。

## C6 全表守恒与对齐

**PASS。** 自写内存核对脚本实际输出：

```text
FILL_KEYS 315 TABLE_ROWS 315 EXTRA 0 MISSING 0
COUNTS {"已实现": 259, "待依赖": 50, "未实现": 6}
ID_MISMATCH []
EMPTY_EV []
ILLEGAL_STATUS []
ALL4_MISMATCH []
```

`ALL4_MISMATCH` 比较全部 315 行的 `loc／plan／ev／status` 与导出表对应四列，按导出器规则处理转义。

校验器实跑：

```text
PASS T1 行数 — 表 315 / 计划 315
PASS T2 seq 序列 — 315 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 259 / 待依赖 50 / 未实现 6
PASS BATCH-TABLE B04
EXIT=0
```

两次裸导出均成功，且与开工字节相同，见 C8。

## C7 SCHEDULE 勾选依据

**PASS。** 机器核对：

```text
CHECKED_TARGET_COUNT 23
UNEXPECTED []
UNCHECKED []
MISSING []
```

实际汇总文件为 `artifacts/B04/evidence/m6-closeout.md`，下表简写 `CLOSE`。七个子项按第一段口径核“交付有证据、未交付有归属”；它们不是 315 条功能全部实现的声明。

| 已勾项 | SCHEDULE 行 | 本轮核得依据 |
|---|---:|---|
| B04-01 | 106 | 271 条＝243／26／2；未交付无归属缺口；CLOSE:39、43、75—84，另见 C2 任务／成果证据 |
| B04-02 | 107 | 26 条＝3／20／3；CLOSE:40、41、44、77；未交付逐条有归属 |
| B04-03 | 108 | 5 条＝4／1／0；CLOSE:39、43；日志生产写者未交付部分仍为待依赖 |
| B04-04 | 109 | 4 条均已实现；`journal.test.js:20、51、75`，`logs-domain.test.js:181、197、211`，`logs-modal.spec.js:31、52` |
| B04-05 | 110 | 4 条跟随登记；`TR:15、133`，`runtime-page.spec.js:14`，不另建实现 |
| B04-06 | 111 | 3 条＝0／2／1；`engine-egress.test.js`、`engine.test.js:11、33、57` 只承认域半区，生产链及本体缺口如实保留 |
| B04-07 | 112 | 2 条＝1／1／0；1067 随门控待依赖；1078 跟随 828 的诊断导出证据 |
| B04-R1 | 116 | CLOSE:39；当前 `DS:205` 入口及四内页 |
| B04-R2 | 117 | CLOSE:40；当前 `b04-r2-seq90-gate.test.js:17` |
| B04-R3 | 118 | CLOSE:41；同一用例 `:32—41、57` 补扫前置及门控断言 |
| B04-R4 | 119 | CLOSE:42；`pool-coexistence.test.js:17` 共存、留置及释放后继续 |
| B04-R5 | 120 | CLOSE:43；当前 `DS:224` 刷新前后任务相同、零写请求 |
| B04-R6 | 121 | CLOSE:44；随 R2 同一用例，当前 `:58` 明确互认 |
| SUP-03 | 250 | CLOSE:75；当前 `task-sup.spec.js:30` |
| SUP-04 | 251 | CLOSE:76；`results-paging.spec.js:19、55`，`results-routes.test.js:157` |
| SUP-05 | 252 | CLOSE:77；`scheduler.test.js:6、30、49`，`engine.test.js:165、228` |
| SUP-07 | 254 | CLOSE:78；当前 `task-sup.spec.js:58`、集成用例 `:78` |
| SUP-08 | 255 | CLOSE:79；`results-artist-groups.spec.js:138` |
| SUP-09 | 256 | CLOSE:80；`results-restart.spec.js:8` |
| SUP-10 | 257 | CLOSE:81；`results-paging.spec.js:36、55`，集成 `:157` |
| SUP-12 | 259 | CLOSE:82；当前 `task-sup.spec.js:90`、集成 `:98` |
| SUP-14 | 261 | CLOSE:83；当前 `task-sup.spec.js:124`、集成 `:121` |
| SUP-15 | 262 | CLOSE:84；当前 `task-sup.spec.js:144`、集成 `:143` |

表中计数顺序为“已实现／待依赖／未实现”。七组汇总为 `259／50／6`，未交付归属缺失数均为 0。`SCHEDULE.md` 指纹开工、收工均匹配候选，其他未勾项未被本轮改动。

§2／§3 对七个子项的索引覆盖范围见 O-03，不计功能阻断。

## C8 gate 实跑复算

**PASS。** 本轮亲跑，末行原文与 EXIT：

| 命令 | 末行原文 | EXIT |
|---|---|---:|
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` | 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=823` | 0 |

两次裸 CLI 按顺序执行，随后分别执行 `Get-FileHash` 并读取字节数：

```text
B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md
EXIT1=0
SHA1=89615673C820742C802BD8970DD7C3D100D751F839177DBA43738B947E362ADB
SIZE1=948027

B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md
EXIT2=0
SHA2=89615673C820742C802BD8970DD7C3D100D751F839177DBA43738B947E362ADB
SIZE2=948027
```

白名单体积实扫：

```text
CODE_FILES=338
COUNT_GT20K=0
```

全文件扫描另有 `src/server/pinyin-table.json=266981 B`；`.json` 不在指定 12 种代码扩展名中，不据此判 FAIL。

`git status --porcelain -- src tests`：

```text
EXIT=0
条数=96
包含 artifacts/=否
开工与收工逐行一致=是
```

96 条为开工时已有工作区状态，不解释为本轮新增改动。其输出指纹两次均为：

```text
0d8b3445b491d7f8d0dafc9b745c982f47aa729d1377a309e32aac45a48c0e30
```

源码、测试窗口证明：

```text
manifest 开工=收工
355 个文件 mtime 变化数=0
窗口内变更文件数=0
最新 mtime=2026-11-15T01:02:30.754Z
审核开工=2026-11-15T06:41:27.772140Z
```

因此本轮不重跑 `node --test／build／e2e` 的理由成立。**本报告不声称这些测试在本轮执行过。**

## A1 整改完备性

**PASS。** 重新核对指定新事实：

| 项 | 现文核证 |
|---|---|
| 10a | `m6-fillback.md:65` 完整留痕段在场；`fix-r4.md:11` 明确申报整段新增 |
| 10b | `:65` 含“`export-batch-table` 裸 CLI 幂等复算”，命中 1 次 |
| 10c | `BEFORE=AFTER=89615673c820742c` 命中 1 次；旧哈希表达命中 0 次 |
| 10d | `2026-11-15T01:02:30Z` 命中 0 次；“本文件内所有计数以 `259/50/6` 为唯一口径”命中 1 次 |
| 取代关系 | `fix-r4.md:7` 明写取代原第 10 行、不是追加；`:40` 再明确旧行被本表取代 |

`fix-r3.md:22` 旧行仍物理保留，但已被明确取代，未发现两套同时生效的申报要求。历史首版的逐字节复原限制见 O-07。

## A2 红→绿复现

**PASS。** 三条均由本轮自跑复核。

**FB-B01：** 重跑原 Python 探针：

```text
FIXED_VIEWPORT_BREAKPOINTS=['640']
CONTAINER_QUERY=False
WIDTH_OBSERVER=False
REFERENCED_E2E_LAYOUT_ASSERTIONS=False
EXIT=1
```

该红色结果证明布局义务仍未实现；当前 sweep 改判及 fill 均记“未实现”，具体去向已登记。关闭的是状态抬高问题。

**FB-B02：** 重跑原 `listArtistPanel` 探针：

```text
{"keys":["artistId","name","status","selected","formerNames","platformNames","accounts","pendingArchive"],"tasks":null}
EXIT=1
```

真实读取行仍无 `tasks`；当前账目已降为“未实现”，没有继续用接缝注入证明生产读取链。

**FB-B03：** 本轮裸 CLI 两次均 `EXIT=0`，SHA 均为 `89615673…362ADB`、948027 B，实产见 C8。

## A3 消费端反证

**PASS。**

- `verify-batch-table`：315 行顺序、原文、ID、状态及证据检查通过；另自行核对四列逐格一致，差异 0。
- `verify-batch-plan`：`PASS V1–V7`，EXIT 0。
- `verify-schedule`：`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，EXIT 0。
- `verify-readers`：`PASS ZERO-READER keys=823`，EXIT 0。
- 导出器：两次实际写盘均成功，字节与开工相同。
- seq 314：`rule-table.md:141=未实现`，与 fill 一致。
- seq 629：`rule-table.md:298=未实现`，与 fill 一致。

未仅凭校验器 PASS 推断证据语义成立；本轮另做了 C1—C5 的逐行比较和源文件追证。

## A4 观察项相关事实

**PASS。**

`m6-fillback.md` 的现行计数一致：

| 位置 | 现文口径 |
|---|---|
| `:16` | 原建议 34／50／4，明确说明改判后 32／50／6 |
| `:25` | 全表 259／50／6；227／84／4 明标“回填前” |
| `:31—33` | 已实现 259，含本批 32；待依赖 50；未实现 6 |
| `:37—46` | 六条未实现，六行去向 |
| `:59、65、83、85` | 当前全表均为 259／50／6 |

314、629 在 sweep 改判、fill、rule-table 三层均为“未实现”。没有现行计数互斥。

## 观察项

- **O-01 路径指针：** 派单及 `m6-fillback.md:17` 的 `artifacts/B04/m6-closeout.md` 不存在；实际证据在 `artifacts/B04/evidence/m6-closeout.md`，已找到并核读。
- **O-02 行号与证据射程：** 多处用例行号已漂移。296 的 `orderTimeline` 指针不直接证明来源异常展开后的滚动；304 的同号低频来源用例不直接证明事件不抢占；305 没有独立滚动数值断言。本轮追到了相关实际代码，但未做专项浏览器复测。618 的“路由仅一端点”、625 的“仅两处命中”也是历史描述，当前检索范围已有变化。
- **O-03 汇总索引范围：** CLOSE §2／§3 直接逐项登记的是六个 B04-R 和十个 SUP；七个 B04 子项须结合 fill 的规则证据及欠账归属核对，尤其日志组没有该两节中的独立汇总行。实际用例存在，按文档索引归属问题处理。
- **O-04 历史散文冲突：** sweep 原表及旧统计仍保留 34／50／4，由末尾改判覆盖；`:184` 与 GAP-01 裁定的状态表述冲突。当前机器账按明确裁定和改判执行。
- **O-05 旧字段保留：** 部分 `loc`、原证据尾段仍含旧缺口／旧去向；314、629 的 `depends` 为空，但具体欠账去向已在有效 `ev` 和 sweep 登记，不构成归属缺失。
- **O-06 历史 gate 指纹：** `evidence/m6-fillback-gate.txt:46、52` 留的是 `m6-fillback.md` 历史值 `1f7f6294d54cd702／7552`，与当前 `d5809d8576b6496e／7736` 不同。本轮已独立取得当前六件 R1/R2 和全部 gate 实产，没有把该旧留痕当现值。
- **O-07 历史验证边界：** 本轮未取得 10a 所述首版正文的独立字节副本，也不能凭现有 mtime 证明当时 sweep、fill 的写入先后；可独立确认的是当前申报完整、取代关系明确、终态同源一致。

以上均不计功能阻断。

## 结论

五项最高要求在本次**记账回填受审范围**内分别认定：

| 要求 | 认定 |
|---|---|
| 功能完整 | PASS：88 行不丢覆盖，证据、依赖及六条欠账去向齐全，gate 本轮实跑 |
| 模块化 | PASS：源码与测试未变，白名单超限数 0 |
| 禁止补丁套补丁 | PASS：sweep 定判、fill 承载、rule-table 单一导出，未增加实现旁路 |
| 禁止给不存在的东西加判定 | PASS：314／629 如实降级，未增造功能或证据 |
| 修改空间 | PASS：判定及导出仍有明确权威；历史文档重复表述列观察项 |

本轮已全量重判 C1—C8，没有沿用前轮结论。功能阻断数＝0。

SECOND_REVIEW: PASS/0