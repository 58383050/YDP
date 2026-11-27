# B04 M5 施工一审 r8（续同一审核会话）

- 审核对象：B04 M5（seq 331—431、436—455，共 121 seq）候选，整改交付 `artifacts/B04/m5-srfix-r7b.md`
- 上一轮结论：`artifacts/B04/m5-second-review-r3.md` `FAIL/3`（B01/B02/B03）
- 本轮口径：功能审核与记账核对合并——对 `artifacts/B04/m5-seq-obligations.json` 的 **2052 条义务句逐行判**，不抽样、不按 seq 概括

## 1. 候选哈希

```
开工前：FILES=351 TOTAL_BYTES=2534433 MANIFEST_SHA256=c166f211c9f1ad8f8a4a5ef60dbebfaf81149a2ff13cf4e0511113661a4c9f92
收工后：FILES=351 TOTAL_BYTES=2534433 MANIFEST_SHA256=c166f211c9f1ad8f8a4a5ef60dbebfaf81149a2ff13cf4e0511113661a4c9f92
```

两次相等，本轮未改动 `src/`、`tests/` 任何字节。

与主控给出的 `622037e4…25ac6` 差异说明：文件数与总字节完全相同；把两边 351 行按 `path` 逐条配对后，每条的 `sha256(前16位)+size` 完全相同，差异只在行排序（大小写/本地化排序不同），不是内容差异。本报告以自算值为准，并以此前后两次相等作为「只读」证据。

## 2. 交付 1：三条阻断逐条判

### B01 低频来源当前标题随右栏下滚隐藏 —— **关闭（真红→真绿）**

自跑（本轮实跑，不引用交付方数字）：

```
$ npx playwright test tests/e2e/dashboard/task-other-source-scroll.spec.js --project=chromium --reporter=line
  1 passed (3.0s)          EXIT=0
```

红态核验：`artifacts/B04/evidence/m5-r7-b01-before.txt` 是**同一 spec、同一命令**，失败点在 `task-other-source-scroll.spec.js:43`，`Expected pattern: /sv-hidden/  Received string: "osg__row"`，退出码 1。这是行为断言失败（行没有隐藏态），不是删断言或放宽匹配；after 文件记录的是同一 spec 的绿态，断言未被改写（`maxTop > 40`、下滚后 `K` 行含 `sv-hidden` 且 `Q` 行不含、上滚 40px 复原、回到 0 复原）。

单一实现与单一事实：

- `src/web/dashboard/OtherSourcesGroup.vue:27` `.osg__row` 绑定 `v-scroll-visibility="rowScrollGetter(item.key)"`；`:54` `directives: { scrollVisibility }` 复用 `src/web/shell/scroll-visibility.js`（唯一指令实现，`HIDDEN_CLASS='sv-hidden'`），未新增第二套隐藏逻辑；
- `OtherSourcesGroup` 自身**不持有**「当前来源」状态：`:62` 只声明 `headScrollGetter` 函数 prop，`:70` 转调；当前来源键仍只在 `TaskSourceProgress.vue:150-154` 的 `headScrollGetter` 内由 `expandedKey === key` 判定（第 3、5 项成立）。

判：**关闭**，非表面关闭。

### B02 主来源详情跨任务继承（`detail=null` 空窗） —— **关闭（真红→真绿，且走会话态单一权威）**

自跑：

```
$ npx playwright test tests/e2e/dashboard/task-main-source-inherit.spec.js --project=chromium --reporter=line
  2 passed (3.5s)          EXIT=0
```

红态核验：`m5-r7-b02-before.txt` 是同一 spec 两例均 `Expected: "true"  Received: "false"`（`aria-expanded`），退出码 1——失败点是真实继承行为，不是元素缺失。

逐条核验：

- 三处 `detail = null` 均保留：`src/web/dashboard/TasksPage.vue:136`（切任务先清详情）、`:182`（404）、`:200`（拉取失败）；未用「保留旧详情」绕过空窗；
- 继承走会话态单一权威：`src/web/shell/store.js:45` `taskUi.mainSourceOpen = { progress: null, lastRound: null }`、`:219-221` `setTaskMainSourceOpen` 为唯一写入口；`src/web/dashboard/other-sources-state.js:48-61` `createMainSourceOpen(surface)` 只有一个字面量 computed 名 `expandedKey`，唯一可变轴是 `surface`——上一轮自查引入的 `keyName` 幻影键已收敛（全仓 `keyName` 命中 0）；
- 切换判定仍只在 `src/web/dashboard/task-state.js`：`progressSourceAfterTaskSwitch`、`lastRoundSourceAfterTaskSwitch`（`initialSourceOpen` 仅在无会话值时给初值），未在组件里复制第二套判定；
- G352 低频子详情清空仍由 `other-sources-state.js:80-82` `otherDetailsAfterSwitch` → `[]` 承担；
- `Y > P > D` 异常优先级仍由 `task-state.js` `firstAnomalySource` 决定（spec 第 2 例：task2 无异常时显示 Y，有异常时按 Y>P>D）。

判：**关闭**，非表面关闭。

### B03 五个零消费者导出 —— **关闭**

自跑：

```
$ grep -rnE "export (const (DANBOORU_ORIGIN|PIXIV_ORIGIN|YANDE_ORIGIN)|async function identify|function listForPanel)" src tests
（无输出，exit 1，0 命中）
```

不是「删实现换静默」：

- `src/server/platform/adapters/danbooru.js:8,10` `const DANBOORU_ORIGIN` 仍作默认参数使用；`pixiv.js:14,16` 同理；
- `src/server/identity/identify.js:47` `async function identify` 仍在本文件 `:119` 调用；
- `src/server/identity/societies.js:80` `function listForPanel` 仍在 `:21` 调用；
- `YANDE_ORIGIN` 为真死常量（同文件零使用），删除不影响任何调用点。

判：**关闭**。

## 3. 交付 2：2052 行义务表逐行判（本轮重点）

- 判定表：`artifacts/B04/m5-obligation-verdict-r8.md`
- 行数与顺序：严格按 `m5-seq-obligations.json` 的 `records` 顺序，**一行一条、共 2052 行**，`itemId` 唯一、`SEQS=121`、`MISSING_ITEMS=0`
- **本轮 2052 行全部逐行判完，未抽样、未按 seq 概括、未合并行**
- 判定分布：

```
ROWS=2052 / in=1055 / partial=0 / out=3 / 非义务=994
```

- 三条 `out`（均为功能缺口，按判据一律阻断）：

| itemId | seq | 缺口 |
|---|---|---|
| 411-01 | 411 | 「离开可见结果视图即清除旧提示」只实现了切页卸载；`document` 转 hidden（切应用/最小化）时不清除 |
| 452-09 | 452 | 共享外框把「最近核实」辅助行一并包进组合边框内，违反「外框不得包围该辅助行」 |
| 454-08 | 454 | 同一根因（外框仅应包围三 KPI，不应包围下方时间行） |

- `partial` 为 0；`非义务` 994 行全部写了理由（过程声明／用户原话复述／空句／纯范围或作用域声明／复述其他 seq 已判规则），未用「非义务」回避判定义务句。
- 落盘节奏：判定分片 `D:/tmp/r8-v1.cjs … r8-v24.cjs` 每 10 个 seq 落一次盘，每次落盘后立即重渲染判定表（开工后首次落盘远早于 40 分钟），未在末尾一次性写 2052 行。

### 3.1 三条 out 的证据（逐条可复核）

**411-01**（规则原文含「含切到其他S04页、切换应用、最小化等使成果结果视图不再可见场景」）

- `src/web/dashboard/ResultsPage.vue:154-160`：只有 `beforeDestroy` 清 `timers` 与 `toasts`；
- `src/web/dashboard/DashboardPage.vue:32`：`ResultsPage v-if="tab==='results'"`——切页才卸载，才会走到 `beforeDestroy`；
- `src/web/dashboard/ResultsPage.vue:359-361`：`visibilitychange` 只在 `visible` 时 `load({background:true})`，`hidden` 时**不清除任何提示**、不终止计时；
- 全仓 `visibilitychange` 只有 ResultsPage 与 PortMonitorPage 两处，均无 hidden 清除分支；
- 测试 `tests/e2e/dashboard/results-toasts.spec.js:99` 只覆盖页签切换（卸载路径），未覆盖 `visibilityState=hidden`。
- 项目自身记账也把该口径写进验收计划：`artifacts/B04/fill.json:1757`「含切内页/切应用/最小化等结果视图不可见，R182 口径」。

结论：切应用/最小化后返回，旧提示仍在（且计时未终止），与 411-01、411-02、411-11 的「返回不恢复、不遗留未完成计时」相反。

**452-09 / 454-08**

- `src/web/dashboard/BatchKpiCards.vue:7-19`：`<section class="bkc">` 内先 `.bkc__cards`（三卡），后 `v-if="verifiedText"` 的 `.bkc__verified`（最近核实行）；
- `:115-119`：`.bkc { border: 1px solid var(--kpi-outer); border-radius; overflow: hidden }`——边框画在 section 上，因此把作为其子节点的核实行一起围进组合外框；
- 规则要求「G473 外框不能包围 G466—G469 的最近核实时间辅助行」「共享外框仅包围三 KPI 不包围下方时间行」；
- 测试 `tests/e2e/dashboard/results-kpi.spec.js:141/177` 只断言核实行 `borderTopWidth=0`、section 四边 1px、cell 无框，**未断言核实行在外框之外**，故未拦住。

结论：外框确实包围了核实行，属未落地。

## 4. 交付 3：121 行 seq 表锚点核验

- 行数：`ROWS 121 / UNIQUE 121`（`artifacts/B04/m5-seq-table.md`），与义务表 seq 集合完全一致（121 = 121，无缺项、无多项）
- 锚点：`代码位置` 列 188 个 `file:line(-line)` 锚点，`BAD 0`（文件均存在、行号均在文件行数内、所指行非空）；`实际运行断言` 列并检 354 个锚点亦 `BAD 0`
- 五处改动逐条核对：
  - seq 331/332/338/339：新增的 `OtherSourcesGroup.vue:27/62/119`、`TaskSourceProgress.vue:46/150-154`、`other-sources-state.js:48-61/80-82`、`store.js:45/213-215/219-221` 均真实存在且语义相符；
  - seq 361：`src/server/search-match.js:90-92` 确为 `matchesTerms`，语义相符；
  - seq 430：`ResultsPage.vue:16` **不符**——第 16 行是根 div 的 `>`，`rp__scroll` 滚动容器在 `:17`（`grep -n "rp__scroll"` → `17:`）。登记为缺陷 E03；
  - 表头 Playwright 计数 `220 passed` 与 r7b 交付的全量结果一致（本轮未复跑全量，只复跑两条定向 spec）。
- 121 行状态列现均为 `in`，与义务表逐句判定不一致：义务表已判出 3 条 `out`（411-01、452-09、454-08），seq 表仍标 `in`。seq 表属记账侧，本轮只判不改，登记为观察项 O-02。

## 5. 交付 4：新缺陷、断言真实性、五项表态

### 5.1 新缺陷

| 编号 | 位置 | 性质 | 说明 |
|---|---|---|---|
| M5-FR8-E01 | `ResultsPage.vue:154-160`、`:359-361` | 功能缺口（阻断） | 411-01：视图不可见（切应用/最小化）不清除提示；只有卸载才清 |
| M5-FR8-E02 | `BatchKpiCards.vue:7-19`、`:115-119` | 功能缺口（阻断） | 452-09/454-08：共享外框把「最近核实」辅助行包进框内 |
| M5-FR8-E03 | `artifacts/B04/m5-seq-table.md` seq 430 行 | 证据锚点错位（记账缺陷） | 写 `ResultsPage.vue:16`，实际滚动容器在 `:17`，`:16` 是 `>` |

**是否第 N 次表面收口**：

- E02：r1 曾判 seq 452「成立」，依据是「section 四边均 1px；cell border 0、radius 0」（`artifacts/B04/m5-fix-review-r1.md:148`）——只验了「框存在且卡内无框」，没有验「框不包围核实行」。本轮是同一位置的**第 2 次**判定，前一次属表面收口（元素存在＋边框宽度，而非规则的排除条款）。
- E01：r1—r7 的审核报告均未出现 411（`grep -l "411" artifacts/B04/m5-*review*.md` 无命中），属逐行判首次暴露，不是第 N 次。
- B01/B02/B03：B02 是第 3 次反复（r6 FAIL/1 → r7 FAIL/3 → r7b），但本轮已改为「会话态单一权威 + 组件不持状态」，不是局部补丁；B01/B03 为一次性真修复。

### 5.2 测试真实断言扫描

对新增/改动的 `task-other-source-scroll.spec.js`、`task-main-source-inherit.spec.js`、`results-kpi.spec.js` 逐条看：

- 无 `if (count > 1)` 之类包裹式空断言，无「只断言元素存在」的用例；
- `task-other-source-scroll.spec.js`：断言具体类名 `sv-hidden` 的有/无、`maxTop > 40`、上滚 40px 后复原——是行为断言；
- `task-main-source-inherit.spec.js`：断言 `aria-expanded="true"`、低频详情 `toHaveCount(0)`、`data-open="1"`——是状态断言；
- `results-kpi.spec.js`：断言具体文本 `12,345 页`、等宽差 `<1.5px`、零间距差 `<1.5px`、`borderTopWidth=0px`、外框色阶 `<` 内线、窄屏字号 `<22px` 且 `scrollWidth-clientWidth ≤1`、150ms 窗口内第二次赋值后熄灭 `<200ms`——数值与时间断言均为具体阈值；唯一 `toBeTruthy()`（`:129`）用于「首次改值必须点亮高亮」的观测事件存在性，其后紧跟 `:130-132` 的数值时序断言，不构成空断言。

结论：本轮新增/改动用例无空断言、无以存在性代替行为。

### 5.3 五项逐条表态

1. **功能完整**：**不成立**。2052 行已逐行判完，但 `out=3`（E01/E02），且均无「已实现」证据可换。
2. **模块化**：成立。`>20000 B` 代码文件 `GT20000_COUNT=0`；`src/server` 无对 `src/web` 的 import（唯一命中 `src/server/platform/connection-state.js:3` 是注释）；领域层（`task-state.js`、`other-sources-state.js`）不依赖 DOM，单测覆盖。
3. **禁止补丁套补丁**：成立。B02 改为会话态单一权威（`store.js:45` + `other-sources-state.js:48-61`），未保留第二套判定；`expandedKey`/`openSource` 已统一（`openSource` 全仓 0 命中）。
4. **禁止给不存在的东西加判定**：成立。`verify-readers` `PASS ZERO-READER keys=823`；上一轮自引入的 `keyName` 幻影键已 0 命中；`createMainSourceOpen` 只有 `surface` 一个可变轴，无无调用方的公开面。
5. **必须留下良好的修改空间**：基本成立。同一事实（当前主来源键、低频父组开合、子详情）各只有一处表示；但 E02 的「组合外框边界」与 E03 的锚点错位说明记账与实现之间仍有单点漂移，需随 E01/E02 整改一并收敛。

## 6. 观察项（非阻断）

- **O-01**：`artifacts/B04/m5-seq-table.md` 状态列 121 行全 `in`，与义务表 3 条 `out` 不一致；seq 表属记账，PASS 后由主控回填时应同步改这 3 行。
- **O-02**：411-02、430-21、431-30、441-14 等「G428 口径保留」类句子，本轮按「保留声明」判 `非义务`；E01 修好后这几行需复核是否改为 `in`。
- **O-03**：`results-kpi.spec.js:129` 的 `toBeTruthy()` 仅为观测事件存在性，已由其后的数值断言兜底，不构成空断言。
- **O-04**：`m5-r7-b02-after.txt` 记的是全量 220 passed；本轮只复跑两条定向 spec（1 passed / 2 passed），未复跑全量，属证据范围差异，不影响结论。
- **O-05**：`m5-seq-table.md` 表头写 `871 例，870 pass / 1 skip / 0 fail`，与本轮 `node --test` 实测一致。

## 7. gate 实跑汇总（本轮自跑）

```
$ node --test
ℹ tests 871 / pass 870 / fail 0 / cancelled 0 / skipped 1 / todo 0 / duration_ms 13318

$ node tools/verify-batch-plan.mjs          → PASS V1–V7
$ node tools/verify-schedule.mjs            → PASS S6 后发需求对应 — 19 条
                                              PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B04     → 统计：已实现 106 / 未实现 205 / 待依赖 4
                                              PASS BATCH-TABLE B04
$ node tools/verify-readers.mjs             → PASS ZERO-READER keys=823

$ npx playwright test tests/e2e/dashboard/task-other-source-scroll.spec.js --project=chromium --reporter=line
  1 passed (3.0s)   EXIT=0
$ npx playwright test tests/e2e/dashboard/task-main-source-inherit.spec.js --project=chromium --reporter=line
  2 passed (3.5s)   EXIT=0

$ 单文件体积（src/tests，.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）
GT20000_COUNT=0
```

gate 全绿不等于功能完整：本轮 gate 全绿，但 2052 行逐句判出 3 条 `out`（E01/E02），按判据「`out`／`partial` 一律阻断」，不得用「整体已达标」概括。

## 8. 结论

- 三条旧阻断（B01/B02/B03）**全部关闭**，均有本轮自跑命令与红→绿证据；
- 2052 条义务句**全部逐行判完**（`in=1055 / partial=0 / out=3 / 非义务=994`），无抽样；
- 新增 2 个功能缺口根因（3 条阻断行）＋ 1 个证据锚点错位，五项中第 1 项不成立。

FINAL: FAIL/3
