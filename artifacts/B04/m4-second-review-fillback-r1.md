FINAL: FAIL/3

# B04 · M4 记账出口二审 r1

本轮只读，未写文件。发现三项阻断：恢复合并的生产链未接通、内部过程漏掉确认恢复步骤、31 行存在命名锚点漂移。一审 PASS 与机械校验 PASS 不能消除这些反例。

## 1. 候选与独立计数

审核前后下列候选哈希均未变化：

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `artifacts/B04/fill.json` | 309216 | `351161b8c98896741ef7a4edec642caef809d84856fb61259b2a8ab4f47c0b63` |
| `artifacts/B04/rule-table.md` | 860407 | `d5f2b66b2bcec9ae9ae5cc305878d11c7acc17168b1fd9e8b5442e4652141e67` |
| `artifacts/B04/m4-fillback.md` | 10349 | `444387e349089178c7f8d51649c3b4bc6cd86220a18e4347a1d74424b5ae8f41` |

独立解析结果：

| 口径 | 已实现 | 未实现 | 待依赖 | 合计 |
|---|---:|---:|---:|---:|
| M4 磁盘登记 | 39 | 47 | 0 | 86 |
| 非 M4 行 | 59 | 167 | 3 | 229 |
| 全表磁盘登记 | 98 | 214 | 3 | 315 |
| 按本轮已证实反例调整的 M4 审核计数 | **35** | **51** | **0** | **86** |

与 39/47/0 的差异为 **306、308、309、310**：四行当前不能认可为已实现。上述调整未写回磁盘；其余行保留登记口径，不代表终局验收。

86 行 `status` 与 `m4-report.md` §2 的机械映射一致，39 行已实现的 `loc` 亦逐字一致。问题在于输入报告包含错误，逐字抄录仍会带入错误。`BATCH_PLAN.md:245—249` 明确要求回填按义务段及实际调用链复核。

## 2. 阻断项

### M4-SR-E01：306/308/309/310 的恢复合并生产链不可达

原件 G-CAND-320 要求：有可信关联且确认恢复的同次故障，失败与重试收纳到对应恢复条目，完整证据仍可展开。

实际链条：

- [task-view.js:78](<D:/program files/tools/codeg-YDP/src/server/crawl/task-view.js:78>) 的生产事件投影只输出 `id/ts/kind/source/summary/detail`，没有顶层 `chainId`。
- `TaskDetail.vue:45—48` 将 `detail.events` 原样传给时间线。
- [task-state.js:97](<D:/program files/tools/codeg-YDP/src/web/dashboard/task-state.js:97>) 仅根据顶层 `e.chainId` 进入恢复合并分支。
- `_task-payload.js:43—45` 却给 e2e 载荷人工添加了顶层 `chainId`，与生产投影不同形。

本轮使用真实内存数据库、迁移、repository、counters、`createTaskView` 和 `orderTimeline` 执行复核；没有文件数据库，也没有替换被核验的生产投影。播种同链两次失败和一次恢复，关联记录放在仓储实际承载的 `detail.chainId` 中，输出：

```json
{"database":":memory:","eventCount":3,"topLevelChainIds":[null,null,null],"detailChainIds":["c1","c1","c1"],"mergedCount":0,"renderedIds":[3,2,1]}
```

因此，e2e 的恢复合并通过记录不能证明生产接口可以触发该功能。四行当前的已实现判定不成立。

整改应回到既有事实供给与事件投影职责统一关联承载，并用生产同形载荷验证；暂不交付时，应如实退为未实现并登记去向。

### M4-SR-E02：308/309 漏掉内部最终确认恢复步骤

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:2307—2310` 要求内部过程包含首次失败、实际重试／再次失败、最终确认恢复，逐步按真实时间正序展示；`:2319—2320` 要求每一步先摘要、技术证据按需展开。

实际实现：

- `task-state.js:97—118` 将恢复事件单独保存在链头，`steps` 只收非恢复事件。
- [TaskFailureTimeline.vue:38](<D:/program files/tools/codeg-YDP/src/web/dashboard/TaskFailureTimeline.vue:38>) 只对 `e.steps` 渲染步骤摘要和展开入口。
- 恢复自身只在外层头部及 `:58—60` 的详情区呈现，没有作为内部最后一步提供摘要及按需明细。

将上项生产输出补成夹具使用的顶层关联形状后，同一生产纯函数实际输出：

```json
{"fixtureShapeMergedCount":1,"steps":[{"id":1,"kind":"failure","ts":10},{"id":2,"kind":"failure","ts":20}],"recoveryId":3,"recoveryInSteps":false}
```

`task-page.spec.js:162` 反而断言恰好两个内部步骤；`task-state.test.js:110` 同样排除了确认恢复。现有断言固化了缺失，并未覆盖完整义务。

此问题独立于 E01：即使接通关联字段，308/309 仍不能判已实现。

### M4-SR-E03：31 行 `labels.js` 命名锚点与源码不符

逐行核验明确写出“文件:行＋符号”的引用，发现以下 **31 个不同 seq** 至少有一处错锚：

| 声称符号 | 受影响 seq | 账目行号 → 实际定义行号 |
|---|---|---|
| `SOURCE_LABELS` | 135—142 | 214 → 212 |
| `SOURCE_ID_LABEL` | 201、202、203、204、206、209、211、433 | 215 → 213 |
| `CRAWL_DOWNLOAD_NOTE` | 208 | 256 → 254 |
| `TASK_TERMS` | 261、264 | 173 → 171 |
| `EVENT_KIND_LABELS` | 301—305、307、311、312 | 220 → 218 |
| `KPI_LABELS` | 322、323、324 | 226 → 224 |
| `SUMMARY_ROW_LABELS` | 325 | 231 → 229 |

例如 `fill.json:955` 把 `labels.js:220` 标成 `EVENT_KIND_LABELS`，而 [labels.js:220](<D:/program files/tools/codeg-YDP/src/web/dashboard/labels.js:220>) 实际是：

```js
export const EVENT_TIME_LABEL = '时间';
```

这不是符号不存在，而是**行号与声称符号不对应**；不能据此声称落点真实。错误已经从报告抄入 fill，再机械投影到 rule-table。

应修正报告及账目锚点后重新导出；不得挪动产品源码迎合旧行号。此项不要求把未实现行清零。

## 3. 抽查记录

实际读源码、用例及日志抽查 **29 行**：M4 26 行（18 已实现、8 未实现），另核既有待依赖3行。表中简称 `spec` 指 `tests/e2e/dashboard/task-page.spec.js`。

| seq | 登记状态 | 核查落点／用例 | 结果 |
|---|---|---|---|
| 272 | 已实现 | `TasksPage.vue:105—113`；spec `:238/:257/:275` | 返回恢复、最新状态重取、404 三例真实 |
| 278 | 已实现 | `TasksPage.vue:10/17/31`；spec `:24/:102` | 双栏与任务身份断言存在 |
| 279 | 已实现 | `TasksPage.vue:22/145`；spec `:24` | 默认比例、拖动和钳制断言存在 |
| 281 | 已实现 | `TasksPage.vue:176`；spec `:24` | 保存及刷新恢复有断言 |
| 282 | 已实现 | `task-routes.js:42/50`；集成 `:151` | GET/PUT 与跨 reader 读取存在 |
| 283 | 已实现 | `TasksPage.vue:38/41/42`；spec `:61` | 窄屏列表→详情→返回真实 |
| 286 | 已实现 | `TaskGroups.vue:9/118`；spec `:77` | 接线真实；滚动证据不足，见观察 O1 |
| 299 | 已实现 | `TaskFailureTimeline.vue:10/98`；spec `:149` | 排序断言存在；合并样本有 E01 差异 |
| 300 | 已实现 | `TaskFailureTimeline.vue:34/118`；spec `:149` | 原位展开、切新收旧存在 |
| 301 | 未实现 | `task-state.js:125`；unit `:115` | 状态如实；命名锚有 E03 |
| 302 | 未实现 | `task-state.js:134`；unit `:115` | 未冒充已实现；命名锚有 E03 |
| 303 | 未实现 | 同上 | 切任务清空键有单测；命名锚有 E03 |
| 304 | 未实现 | `task-state.js:129`；unit `:115` | 保留展开键有单测；命名锚有 E03 |
| 305 | 未实现 | 同上 | 未冒充滚动验证；命名锚有 E03 |
| 306 | 已实现 | `TaskFailureTimeline.vue:29/38`；spec `:149` | E01 |
| 307 | 未实现 | `task-state.js:93/125`；unit `:72` | 状态如实；该 unit 实际测来源单开 |
| 308 | 已实现 | `TaskFailureTimeline.vue:38/42`；spec `:149` | E01、E02 |
| 309 | 已实现 | `TaskFailureTimeline.vue:52/121`；spec `:149` | E01、E02 |
| 310 | 已实现 | 同上 | 单开断言存在，生产可达性受 E01 阻断 |
| 311 | 未实现 | `task-state.js:93`；unit `:87` | 状态如实；该 unit 实际测来源展开 |
| 312 | 未实现 | 同上 | 状态如实；不是摘要双时间验证 |
| 326 | 已实现 | `TaskHistory.vue:23`；spec `:198`；集成 `:133` | 倒序及排除当前轮有断言 |
| 327 | 已实现 | `TaskHistory.vue:30/40/115`；spec `:198` | 默认摘要、指定轮原位展开存在 |
| 328 | 已实现 | `TaskHistory.vue:40`；spec `:198` | 两轮同时展开有断言 |
| 329 | 已实现 | `TaskHistory.vue:115`；spec `:198` | 收一轮、保另一轮有断言 |
| 330 | 已实现 | `TaskHistory.vue:47/58/125`；spec `:198` | 来源分区及末尾汇总存在 |
| 277 | 待依赖 | store → `DashboardPage`／`PortMonitorPage` | 既有端口展开与滚动链存在，本轮未新增 |
| 625 | 待依赖 | `main.js:296` → routes → queue → repository | 服务半区链存在，本轮未新增 |
| 1092 | 待依赖 | AppBar → routes → App → DashboardPage | 入口链存在，本轮未新增 |

抽查文件和引用行号均存在；“行号存在”不等于符号或义务对应，E03 即为反例。

## 4. 欠账、depends、导出与 gate

**47 行欠账登记完整。** 独立核得：

- 第1组25行及第3组2行：`depends=["@M4"]`。
- 第2组16行：`depends=["@B05/B06","@M4"]`。
- 第4组1015—1018：文字逐行跟随131—134，不独立设 depends。
- 47 行全部为未实现，没有改写为待依赖逃逸。

**本轮新增 depends 实为43行，不是3行。** 它们是未实现行的归属指针，不是新增待依赖判定。`@M4` 是 §5「@B04/M4 续办」的缩记，并非逐字出现；去向语义可追到 §5，没有发现自创承接方向。

既有待依赖277、625、1092不在本轮 §5 的47行中，不能据本轮 §5 声称“3条新增指针逐字出现、三条件均通过”。本轮核实了其存续及生产半区，不重新为其历史判定背书。

**fill ↔ rule-table 一致。** 全315行 `loc/plan/ev/status` 四列比对，差异0；另抽131、135、208、272、286、301、306、308、322、330十行，四列均一致。

为遵守只读，本轮在 VM 中执行**原导出器未修改源码**，只把输出截获到内存，未写文件：

```text
exporter_unmodified=true
physical_write_count=0
identical=true
generated_bytes=860407
actual_bytes=860407
```

本轮实际运行：

```text
node tools/verify-batch-table.mjs B04
统计：已实现 98 / 未实现 214 / 待依赖 3
PASS BATCH-TABLE B04

node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-readers.mjs
PASS ZERO-READER keys=788
```

`src/tests` 共296个文件，`>20000 B` 数量0。审核前后全树内容指纹相同：

```text
2d8b2856a0d08a6e97c960c16aaf800f8327bdef363eaeb4f97cd71feb5f39c8
```

全量测试及浏览器测试会写文件，本轮未重跑；实读既有日志：

- `m4-node.txt:1668—1676`：798 tests，797 pass，0 fail，1 skipped，`NODE_EXIT=0`。
- `m4-e2e.txt:76/:117—118`：39 tests，39 passed，`E2E_EXIT=0`。

这些日志证明现有断言通过，不能补足 E01/E02。

## 5. 双跑误追加及守恒

“双跑后修复”有实际日志支持，并非仅凭报告自述：

| 过程 | 实际记录 |
|---|---|
| 首次回填 | `D:/tmp/b04m4fb.out:2230/:2264`：86行旧未实现→39/47，并写回 |
| 第二次运行 | `:2360/:2394`：同脚本再次执行，出现已实现→已实现 |
| 修复 | `:2949/:2983`：处理86行，后缀归一为一次 |
| 修复逻辑 | `m4-fillback-fix.cjs:45—53`：剥离重复的预期尾缀，再追加一次 |

本轮独立复核：

```text
M4_EV_SUFFIX_COUNTS {1:86}
EV_ORIGINAL_PREFIX_BAD []
NONM4_M4_FILENAMES []
IDS_DIFF []
HEAD_NOTES_PREFIX True
```

86 行均保留 HEAD 原 `ev` 的完整前缀，当前各有一次 M4 追加子句；未见删除合法旧证据或隐瞒双跑。

守恒证明的边界：未找到回填前完整 fill 快照，不能逐字重建其余229行及23条 notes 的历史零变化。前后源码改动清单确为52行且字节相同，结合 r2 后无更新文件可支持未改源码，但**改动清单相同不能单独证明内容相同**。

## 6. 观察项与五项表态

观察项，不另计阻断：

- **O1**：286 的 spec `:77—100` 没有滚动动作或显隐断言；壳测试 `dashboard-shell.spec.js:62` 测的是页签。左栏指令接线真实，但不能宣称任务左栏核心显隐已被该 e2e 测到。
- **O2**：`m4-fillback.md:25` 的“37行翻 plan、299/301无判语”有误；实际为38行翻判，仅已实现299没有该末句，301属于未实现行。
- **O3**：§5跟随说明称1015/1016/1018随被引行同判，但131/132/134已实现而跟随行仍未实现；其中“134仍欠账”亦过时。归属仍明确，不因未实现未清零另计阻断。
- **O4**：307、311、312所引用单测虽真实存在，实际测试的是来源展开行为，不能当作故障合并承接、恢复排序、摘要双时间的半区证据。
- **O5**：既有277/1092仍写“任务页本体未建”，625仍保留共享文件旧行号；这些属于本轮未改的历史记录，需与本轮43条新增归属区分。

五项逐条表态：

1. **功能完整：不成立。** 306/308/309/310 的已实现判定被生产运行反例推翻，另有31行错锚。
2. **模块化：未见本轮新增违反。** 领域链可脱离 UI 在内存数据库运行，单文件体积超限数0。
3. **禁止补丁套补丁：未见本轮新增违反。** 回填修复落回账目，rule-table 为机械投影，没有新增产品补丁链。
4. **禁止给不存在的东西加判定、校验：不成立。** 被记为已实现的恢复合并分支缺生产数据承载，仅由额外字段夹具触发。
5. **必须留下良好的修改空间：未见独立新增结构阻断。** fill 仍为判定源、导出一致；E03应在证据源头修正，不能改产品源码迁就旧坐标。

本轮结论仅针对 M4 记账出口：**三项阻断未关闭，不予 PASS；不提前执行 G 行终态判定。**