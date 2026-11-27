# B04 · M3+M4 记账一审 r2（只读；对象＝记账整改 r2 的 10 行改判）

> 只读审核。唯一写入文件＝本报告。探针/快照/导出副本一律在 `D:/tmp/`（`r2review-diff.cjs`、`r2review-rows.cjs`、`r2review-orig.cjs`、`r2review-anchors.cjs`、`r2review-142.cjs`、`r2review-export.mjs`、`r2review-rule-table-gen.md`、`r2review-*.txt`、`r2review-raw.diff`）。未改 `fill.json`、`rule-table.md`、`src/`、`tests/`、任何旧报告；未 `git add/commit/stash/checkout`；未派 agent。`node --test`、Playwright 12 具名用例、unit/integ 定向均为本轮**亲自实跑**，不只引报告声明。

---

## §0 判据与阻断口径

**判据＝项目最高要求（AGENTS.md 原文，五项，缺一不可，逐字照抄）**：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**阻断口径（用户 2026-11-13 裁定，逐字照抄）**：只有功能缺漏判阻断：① 功能未落地 ② 实测判错 ③ 数字失真 ④ 崩溃/不可达 ⑤ 缺可运行证据。记账环节的「功能缺漏」＝**把没有可运行证据的行判成「已实现」**、**把有可运行证据的行判成「未实现」**、**状态与代码/测试事实相反**、**数字与实际行数不符**、**`loc`/`ev` 指向不存在的文件/行/用例**。描述层一律降观察项，不计数、不阻断、不要求重审：报告措辞、散文归属、章节顺序、前后表述矛盾、旧报告未勘误、观察项未登记、台账描述与实现表述不一致。

**本单适用**：只审 10 行改判的账实相符性，不重审代码（代码两审已 PASS）。判「已实现」的权威口径＝`BATCH_PLAN.md:216—222`（判定分支 D：每一项义务段落甲／乙；(乙) 须本批有生产调用链，仅规格函数＋单测不算；原文末尾实施状态注记既不豁免也不阻断）、`:247`（按义务段判、取段级最严）、`:210—213/:219`（待依赖三条件）。**「用例标题须点名该 seq」不是判据**，与用户红线「有生产调用方＋通过断言时，不得仅因用例标题没点名 seq 而保留未实现」冲突。

---

## §1 候选核对（自测 sha／体积）

| 对象 | 本轮自测 | 派单 §1／报告声明 | 结论 |
|---|---|---|---|
| `artifacts/B04/fill.json` | `326884 B` / `sha256 b6a77dac1f72b02f…` | `326884 B / b6a77dac…` | ✓ |
| `artifacts/B04/rule-table.md` | `878232 B` / `sha256 d34814ba008e710c…` | `878232 B / d34814ba…` | ✓ |
| `artifacts/B04/m3m4-fillback-r2.md` | `32118 B` / `sha256 683decd02073…`，末行 `M3M4 FILLBACK R2 DONE n=10 142=已实现99/待依赖3/未实现40` | `32118 B`、末行一致 | ✓ |
| 改前基线 `D:/tmp/fill-before-r2.json` | `316878 B` / `f5cae06fe1c8…` | r2 §3.1 自称 `f5cae06f…`；与一审 r1／二审 r1 共同候选一致 | ✓ 基线真实存在、非事后拼凑 |

**旧报告未改（本轮自测）**：`m3m4-fillback.md` `89320b23…` / 32148 B、`m3m4-fillback-first-review-r1.md` `c4672749…` / 19547 B、`m3m4-fillback-second-review-r1.md` `c55ad5fd…` / 20290 B —— 与 r2 §4 声明一致。

**两审冲突概要**：一审 r1 `PASS/0`（49 行未实现全部合理、seq250 保留已实现）；二审 r1 `FAIL/2`（E01 seq250 虚报、E02 9 行反向漏判）。r2 据此改 10 行：`250 已实现→待依赖@M5`；`301/302/303/318/324/1015/1016/1018/1108 未实现→已实现`。本单独立裁谁对，见必判 7。

---

## §2 必判 1—7（逐条给证据）

### 必判 1 · 10 行改判是否账实相符（核心，逐行段级最严，自切义务段）

方法：自己用 `r2review-orig.cjs` 打开 `02_现行规则原件_已修正/` 的 G／UI／S 原件逐字切义务段；自己打开 `src/` 生产链与 `tests/` 声明；本轮实跑具名用例。不沿用 r2 §1 的切法作结论依据。

#### (A) `250 → 待依赖 + depends=["@M5"]` —— 成立

- **义务段自切**（`G-CAND-262`，`G_CURRENT_EFFECTIVE_CLEAN.json:1598`）：① 默认选中端口监控内页；② 该页只呈现 7911—7918 八卡＋其后其他来源端口、不堆成果/任务/历史；③ **抓取成果、真实批次可信去重汇总、任务及轮次历史全部保留，在 S04 其他内分页经用户切换查阅，不删减**；④ 四内页名称顺序依 G280—G285；⑤ 顶栏七入口全序依 G479；⑥ 八卡每排两张、正常高度、四排自然滚动；⑦「只显示端口」是内容范围限定；⑧ 页签切换不重启/暂停后台、不额外探测下载。
- **成果／去重汇总内页确实缺（自己开文件数）**：`src/web/dashboard/DashboardPage.vue:19/:21/:25` 只挂载 **3 个**内页本体 `<PortMonitorPage v-show>`／`<RuntimePage v-show>`／`<TasksPage v-if>`；`:22—24` 明文「成果页本体随 M5 交付，此处不为其建壳、无占位假内容」。全仓 `grep -rln "ResultsPage" src/` → **NO ResultsPage component**；`labels.js:7—11` `TABS` 四键中 `results` 仅为页签标签 key（`DashboardTabs.vue:3` 名称顺序唯一来源）。故 `tab='results'` 可见 body 组件＝0，二审 `m3m4-fillback-second-review-r1.md:295—299` 反例在源码层可复现。段 ③ 的「成果／批次去重汇总经切换查阅」无实现。
- **`@M5` 归属真成立**：`AGENTS.md:107` §7.2 路标明列「M5 成果内页 121」；DashboardPage.vue:23 注释同向。缺段有批次归属，非「本批该做而未做」的纯缺口。
- **三条件核（`BATCH_PLAN.md:210—213/:219`）**：(a) 本批该做的已交付且附证据 —— 默认端口页 `dashboard-shell.spec.js:26`（`:29—30` active＋可见、`:39` 切走 runtime 隐藏）、四页签名称顺序 `:16`、页签切换不重启后台 `task-sup.spec.js` 探针 0 命中、八卡两列四行 `port-monitor.spec.js:13` 真实存在；(b) `depends=["@M5"]` 指向真实承接里程碑；(c) `loc` 写「已交付到哪一步」、`ev` 写已交付段运行期证据、`plan` (4) 写「随 @M5 交付后补断言」、`loc` 缺口段写明成果内页未挂载与 `tab='results'` 可见子组件=0。三条件全满足，`:219`(b)「本批已有可运行交付（有生产调用链）」亦成立（`DashboardPage.vue:19—25` 生产链）。
- **假措辞已删净**：全仓 `grep -c "四内页分页挂载" artifacts/B04/fill.json` → **0**；改前 `loc` 的「`:25` 四内页分页挂载」已换为「`:19—25` 仅挂载 … 三个内页本体（无成果页壳、无占位假内容）」。`ev` 明写「成果页查阅义务未交付，去向 @M5，不冒充已实现」。
- **判定**：`待依赖` 与代码/测试事实一致，不是「把无证据行判已实现」，也不是「把有证据行判未实现」。

#### (B) `301/302/303/318/324 → 已实现` —— 逐段核，成立

共同生产链（自己开文件验）：`DashboardPage.vue:25` → `TasksPage.vue:32` → `TaskDetail.vue:52/57` → `TaskFailureTimeline.vue`／`TaskLastRound.vue:43` → `TaskRoundSummary.vue`；`src/web/dashboard/task-state.js` 为单一权威状态机，被 `.vue` 真实 `import` 并消费（非仅规格函数＋单测）。本轮实跑：`node --test tests/unit/web/task-state.test.js` → `14/14/0`；Playwright 12 具名用例 → `12 passed (8.4s) EXIT=0`。

| seq | 自切义务段（段级最严） | 生产调用链（真消费） | 真断言该段的通过用例（本轮实跑） |
|---|---|---|---|
| **301** G-CAND-315 PG36 | ①同时最多一条事件详情、点另一条先收旧再开新；②继承 G314 原位展开／再点收起／允许全收起／不建占位固定详情栏·弹窗·跳页（甲）；③单开仅限本时间线、不更动其他层级边界、不删减事件（甲/保持）；④G313 跨来源真实时间倒序、切换只改变可见展开项不删证据不改进度；⑤「本轮不决定首次打开/切画师/滚动密度」＝作用域限定非义务；⑥末尾 R45 基线/GRILL_ONLY 注记（`:220` 不豁免不阻断） | `task-state.js:128 toggleEvent`／`:93 orderTimeline`；`TaskFailureTimeline.vue:67` import、`:115 toggle()` 消费、`:34` `v-if="openEvent===e.id"` 条目下方原位展开、`:100—103/:105—108/:110—112` 三钩子 | `task-state.test.js:115`（`:117` 「301/315：切换事件收起上一条」、`:118` 再点收起、`:119` 新事件不抢占）；`task-page.spec.js:149`（`:173—176` 点独立失败后 `body-5` count=0、`body-2` 可见）—— 断言体真覆盖「点新收旧开新」 |
| **302** G-CAND-316 PG37 | ①首次手动打开主分组时所有事件详情默认收起、只显真实倒序摘要；②不得用后台未恢复异常自动抢占/提前展开；③来源级异常提示/真实错误状态/必要摘要仍明确可见、不把「未展开」写成「无异常」；④继承 G313/G314/G315；⑤不会自动打开父级主分组（与 G303/G301 分域）；⑥跨画师切换依 G317；⑦末尾 R46 注记 | `TaskFailureTimeline.vue:100—103 created()` 调 `task-state.js:137 eventAfterTaskSwitch()=null`；`:110—112 events` watcher 调 `:132 eventAfterNewEvent` 保持原态；模板 `:20—25` 恒渲染时间/类别/来源/摘要、`:34` 详情仅显式点击后展开 | `task-state.test.js:115`（`:120` `eventAfterTaskSwitch()=null`、`:119` 不抢占）；`task-page.spec.js:102`（`:108—109` 首次选择主分组默认全收起、不自动开父组）；`task-page.spec.js:149`（`:159—160` 须点击 head-5 才出现 body-5，其余细节在场） |
| **303** G-CAND-317 PG38 | ①切画师/任务时主分组类型继承、B 任务全部事件详情收起、只显与 B 匹配的跨来源倒序摘要；②不沿用 A 展开事件、不以相似故障代码/序号误配；③B 有未恢复异常也不自动展开、摘要如实呈现异常；④仅处理初始状态、与 G316 触发场景分开；⑤保留 G313/G314/G315/G302/G303；⑥区分 G311/G312 次级来源、不删减证据；⑦末尾 R47 注记 | `TaskDetail.vue:148—149` taskId watcher 调 `task-state.js:49 mainGroupAfterTaskSwitch`（组别类型继承）；`TaskFailureTimeline.vue:105—108` taskId watcher 无条件重置 `openEvent=eventAfterTaskSwitch()=null`、`openStep=null`；`:110—112` 不抢占 | `task-state.test.js:115`（`:120` 「303/317：切任务全部事件详情收起」）、`:55`（`:56—58` 288/289 继承组别类型）；`task-page.spec.js:102`（`:119—123` 改选任务 #2 后同类分组仍开、身份换为任务 #2） |
| **318** G-CAND-332 PG53 | ①再点同源卡收起通栏详情、允许全部收起；②收起后整轮汇总紧跟三来源摘要区、不留空白占位；③再点可重开、不删真实成果；④保留 G331 最多一个来源通栏、点另一来源替换；⑤保留 G330 通栏在三卡整体下方、汇总在其后；⑥G328 宽屏并排/窄屏纵排；⑦G216/R58 不显示下载成果、未知指标不造数；⑧G333 跨画师继承来源类型；⑨末尾 R63 注记 | `task-state.js:143 toggleLastRoundSource`／`:147`；`TaskLastRound.vue:49` import、`:98—100 toggle()` 消费、`:91` 切任务继承；模板 `:34` `v-if="opened"` 通栏详情、`:43` `<TaskRoundSummary>` **恒渲染**（收起即紧跟）、`:181—189` @media 窄屏纵排 | `task-state.test.js:123`（`:126` 「318/332：再点同来源收起」、`:125` 新来源替换）；`task-last-round.spec.js:17`（`:37—39` 再点 D 收起、`detail` count=0；`:41—42` 汇总紧跟）；`task-scroll.spec.js:174`（`:180—182` detail 在三卡下方、通栏同宽、summary 在 detail 之后） |
| **324** G-CAND-338 PG59 | ①窄屏三固定 KPI 逐张独占整行、固定顺序①新收录图片页②完整收录作品③部分收录作品不变、非「两并排一在下」；②只规定响应式呈现、不锁定未经核查的像素断点（规则本身不限定断点＝作用域限定），适配以真实可读可用宽度为准；③不因窄屏删卡/截断/把未知写成 0；④真实核实为零才显示 0、缺数显未知/待核实；⑤适用范围仅限本三卡、不改来源卡/任务列表窄屏；⑥G334/G335 其余指标默认完整显示、不得借窄屏改为需额外点击；⑦G337 名称顺序不变；⑧G214/G216/G219/G255 只显示抓取成果不展示下载结果；⑨不同来源不得未经去重相加；⑩末尾 R69 注记 | `task-state.js:169 kpiDisplay`；`TaskRoundSummary.vue:36` import、`:47—50 kpis()` 消费、`:122—131` `@media (max-width:640px)` `flex-direction:column`＋分隔线改上边框（选择器作用域仅 `.trs__kpis`）、`:20—31 .trs__rows` 恒平铺；`labels.js:238 KPI_LABELS` | `task-state.test.js:142`（`:150` 固定顺序 newPages/completeWorks/partialWorks、`:151—158` 名称与单位、`:159` 不以 0 代未知、`:161` 真实 0 才显示 0）；`task-scroll.spec.js:185`（`:186` 视口 600px、`:190` 三卡、`:193—195` 逐卡 y 坐标断言 `boxes[i].y >= 前卡 y+height`）；`task-last-round.spec.js:17`（`:40—44` 三 KPI 卡位、未知不填 0） |

**段级最严结论**：5 行的 (乙) 正向行为段均有 `.vue` 生产消费链＋真断言覆盖的通过用例；(甲) 否定/保持段（不建占位栏／不更动其他层级／不删证据／不下载／不去重相加／作用域限定）按 `BATCH_PLAN.md:217` 以缺席可证履行（组件内详情为条目下方 `v-if`、CSS 限定 `.trs__kpis`、`metricText` 未知不补位、负向文案枚举 0 命中），不要求生产调用链；末尾 `GRILL_ONLY/NOT_RUN` 注记按 `:220` 既不豁免也不阻断。**未发现任一段「无实现却整行抬判」**。

#### (C) `1015/1016/1018 → 已实现`（跟随行） —— 成立；`1017` 未被抬高

- 自己核父行当前状态与证据(`r2review-diff.cjs`/直接读 fill.json)：`131`(`G-CAND-138`)=**已实现**，`loc` `TaskGroups.vue:108`/`task-view.js:19/:60`/`task-routes.js:23`，`ev` `task-page.spec.js:77`＋`task-routes.test.js:15`；`132`(`G-CAND-139`)=**已实现**（父行 `ev` 含 `:86` 「已完成页数如实未知不填 0」）；`134`(`G-CAND-141`)=**已实现**（`RuntimePage.vue`＋`port-observer-query.js`＋`runtime-page.spec.js:14`）。本轮实跑 `task-routes.test.js` → `9/9/0` 且具名用例 `131/260/132 GET /api/dashboard/tasks…` 在场；`runtime-page.spec.js:14` 12/12 通过。
- 跟随行按「不建第二套判定」与父行同判：`1015` 随 `131`、`1016` 随 `132`、`1018` 随 `134`（UI 原件 `UI_CHOICES_EFFECTIVE.json` C01/C02/C04 的 `decision_ref` 分别＝G-CAND-138/139/141，自开原件核实）。三行 `ev` 改写为「父行状态＝已实现」＋父行具名证据，账实相符。
- **`1017` 仍为 `未实现`**（随 `133`，`133` 当前 `未实现`＋`depends=["@M4"]`），本轮自测 `1017 before=未实现 after=未实现`。**未被一起抬高**，与二审 §2(a):85 一致。

#### (D) `1108 (S14) → 已实现` —— 三段逐段核，成立

`S_CURRENT.json:1 list[18]` 原件逐字：「取消旧持久任务队列的独立用户导航/页面，将逐任务运行、排队、失败、重试、恢复的真实状态和详情并入已经通过 S04-A 保留的独立抓取仪表盘。」

- **段 (1) 真实状态与详情并入仪表盘（乙）**：生产链 `DashboardPage.vue:25` → `TasksPage.vue:18/:32`（`TaskGroups`／`TaskDetail`）→ `TaskGroups.vue:48` 真实 `task-row-status`、`TaskDetail.vue:52` `TaskFailureTimeline`（失败/重试/恢复事件详情，`orderTimeline` 合并链内部步骤含「再次失败」＝重试）、`RuntimePage.vue:28—31` 排队/运行中/让位/失败待恢复四状态；读模型 `src/server/crawl/task-view.js:6` `ATTENTION_STATUSES`／`:19—20`／`:60`。证据：`task-page.spec.js:77`（默认四状态集合）、`:149`（失败恢复时间线 3 步含恢复）、`runtime-page.spec.js:14`（`:21—24` 四类真实状态标签）—— 均本轮 12/12 实跑通过。
- **段 (2) 取消独立队列导航/页面（甲／负向）**：`src/web/shell/AppBar.vue:11` 仅 `dashboard-toggle`（无队列入口）；`src/web/shell/routes.js:13` 仅 `#/dashboard` 精确形态、`:16` 任务深链归仪表盘内页（无独立队列页路由）。**真有 0 命中断言**：`dashboard-shell.spec.js:111`（`:129—133` `header` `not.toContainText('统计')/('查新')/('队列')`）；`logs-modal.spec.js:67`（`:69—74` 路由枚举 `#/logs`/`#/diagnostics`/`#/tech-logs` 回 home、`logs-page` count=0；`:75—81` 导航枚举 0 命中）。两用例本轮 12/12 通过。
- **段 (3) 两段各有生产实现与断言**：由上 (1)(2) 直接成立。改前 `loc`「义务段(1) 整段未交付／去向 @M4」与代码事实相反，已删净。

#### (E) 反向检查（本轮最大风险）—— **未发现抬高**

- 逐行自切义务段（上 A—D）后，9 行 `已实现` 行无「仍有义务段无实现」者；每行至少一条生产调用链＋一条真断言覆盖通过用例（本轮 unit 14/14、integ 9/9、e2e 12/12、全量 `node --test` 835 pass/0 fail）。
- 自己核 **21 个已知有缺段的行**当前状态（`r2review-diff.cjs` 读改前/改后）：`135/137/139/141/201/206/209/211/243/244/249/267/284/285/291/294/297/304/307/133/1017` —— **全部仍为 `未实现`，状态变更数＝0**。即 r2／二审 E02 未把「半区／复合义务／负向缺段」行混入抬判。
- 结论：**二审 E02 无过判**，无须点名反证（详见必判 7）。

### 必判 2 · 改动边界（自建快照复算，权威＝JSON 级 diff）

用 `D:/tmp/fill-before-r2.json`（`f5cae06f…`）与当前 `fill.json`（`b6a77dac…`）自建 `r2review-diff.cjs`：

```
rows before = 315 | rows after = 315 | key set identical = true
changed rows total = 10
field distribution = {"loc":10,"plan":10,"ev":10,"status":10,"depends":7}
  depends 变更 7 行 = 250/301/302/303/318/324/1108（1015/1016/1018 本无此键，未动）
outside_changed = 0        id changed anywhere = false
changedKeys = [250,301,302,303,318,324,1015,1016,1018,1108]
missing from allowed = []  extra not in allowed = []
full table dist: before {已实现:98,待依赖:3,未实现:214} → after {已实现:106,待依赖:4,未实现:205}
```

- 原始文本 `diff -u` 补充复算（`D:/tmp/r2review-raw.diff`）：`hunks=7`、`changed +/- lines=101`、含 `"id"` 的变更行 **0** —— 与 r2 §3.1 自述精确一致，亦是「305 行逐字节未变／`id` 零改动」的原始层佐证（JSON 级 diff 为 `outside_changed=0` 的权威）。
- **`seq250 depends` 合法性**：改前该行**无 `depends` 键**（`hasOwn=false`，派单「由 `null` 变」属描述层简化），改后 `["@M5"]`。全表 `depends` 取值形态：array 55／键缺失 260，**无 `null`、无非法类型**；`["@M5"]` 另见 `243`（未实现）及组合 `["@B05/B06","@M5"]`、`["@M4","@M5"]`。`["@M5"]` 与全表写法一致、为合法结构化字段值。r2 一行新增该键属派单允许的 5 字段集（`status/depends/loc/ev/plan`），不改变 315 行键集合。
- **边界结论**：改 10 行、字段分布正确、`id` 零改动、315 行与键集合不变、305 行逐字节未变 —— 成立。

### 必判 3 · 锚点真实（逐个打开，不只判「在文件范围内」）

`r2review-anchors.cjs` 抽取 10 行 `loc`+`ev` 的全部 `文件:行`，逐个解析并打开：**`TOTAL ANCHORS=94 / FILE_MISSING=0 / OVER_EOF=0`**。抽验 **20+ 个**锚点原文（超过派单 15 个要求）：

| 锚点 | 打开的原文 | 是否真 `test()`／真实语句 |
|---|---|---|
| `tests/unit/web/task-state.test.js:115` | `test('300—305/314/315/318 事件详情单开…')` | ✓ 真声明，`:117/:120` 断言 301/303 |
| `tests/unit/web/task-state.test.js:123` | `test('313—319/331/332/333 最近一轮来源卡通栏详情…')` | ✓ `:126` 断言 318 |
| `tests/unit/web/task-state.test.js:142` | `test('321—325/336—339/432 整轮三固定 KPI…')` | ✓ `:150/:159` 断言 324 |
| `tests/unit/web/task-state.test.js:55` | `test('288/289 跨任务继承组别类型…')` | ✓ 断言 303 组别继承 |
| `tests/e2e/dashboard/task-page.spec.js:102` | `test('287/288/289/278 右侧主分组手风琴…')` | ✓ `:108—109` 默认全收起、`:119—123` 跨任务继承 |
| `tests/e2e/dashboard/task-page.spec.js:149` | `test('299/300/306/308/309/310 失败恢复时间线…')` | ✓ `:173—176` 点新收旧开新 |
| `tests/e2e/dashboard/task-last-round.spec.js:17` | `test('313/…/432 最近一轮与整轮汇总…')` | ✓ `:37—39` 再点同源收起、`:40—44` 三 KPI |
| `tests/e2e/dashboard/task-scroll.spec.js:174` | `test('316 通栏完整详情…')` | ✓ `:180—182` 通栏／汇总紧跟 |
| `tests/e2e/dashboard/task-scroll.spec.js:185` | `test('432 窄栏三 KPI 纵排…')` | ✓ `:186—195` 600px 逐卡 y 断言 |
| `tests/e2e/dashboard/runtime-page.spec.js:14` | `test('134 请求计数与调度状态…')` | ✓ `:21—24` 四真实状态标签 |
| `tests/e2e/dashboard/dashboard-shell.spec.js:16` | `test('269/270/271 四内页正式名称与固定顺序…')` | ✓ `:23` 名称顺序一对一 |
| `tests/e2e/dashboard/dashboard-shell.spec.js:26` | `test('250/276 首次进入与每次重开默认「端口监控」…')` | ✓ `:29—30/:39` 默认端口页／切走隐藏 |
| `tests/e2e/dashboard/dashboard-shell.spec.js:111` | `test('252/254/258 壳负向…')` | ✓ `:129—133` 「队列」0 命中（1108 负向） |
| `tests/e2e/dashboard/logs-modal.spec.js:67` | `test('828/1104 无独立运行错误日志/技术诊断页面…')` | ✓ `:69—74` 路由枚举 0 命中 |
| `tests/integration/crawl/task-routes.test.js:15` | `test('131/260/132 GET /api/dashboard/tasks…')` | ✓ 父行 131/132 证据，本轮 9/9 通过 |
| `src/web/dashboard/task-state.js:128/:137/:143/:169/:49` | `export function toggleEvent/eventAfterTaskSwitch/toggleLastRoundSource/kpiDisplay/mainGroupAfterTaskSwitch` | ✓ 单一权威状态机 |
| `src/web/dashboard/DashboardPage.vue:39/:25` | `const DEFAULT_TAB='ports'` / `<TasksPage v-if=…>` | ✓ 默认端口页／生产挂载 |
| `src/web/dashboard/TaskRoundSummary.vue:122` | `/* 324：窄屏三 KPI 逐张纵向排列…*/`（下接 `:123—131` @media） | ✓ 注释起始行，实现紧随 |
| `G_CURRENT_EFFECTIVE_CLEAN.json:1598/:2210/:2223/:2236/:2433/:2514` | 各 `rule` 原文 / 对象起始 `{` | ✓ 原件逐字可核 |
| `src/web/shell/routes.js:13` / `AppBar.vue:11` | `#/dashboard` 精确形态 / dashboard-toggle | ✓ 无独立队列页路由 |

**锚点口径说明（描述层，不阻断）**：`G_…json:1594`、`UI_CHOICES_EFFECTIVE.json:148/:155/:169`、`S_CURRENT.json:1` 指向对象起始行／单行数组，与 r2 §记账锚点口径「双锚：对象起始行＋1 基序号」一致；`TaskRoundSummary.vue:122`、`dashboard-shell.spec.js:129` 等指向注释行，其实现／断言在紧随数行内，均已打开确认。**无 `loc`/`ev` 指向不存在的文件/行/用例**。

### 必判 4 · 三本账

- **`fill.json` ↔ `rule-table.md`**：把唯一授权导出器复制到 `D:/tmp/r2review-export.mjs` 并仅把写盘目标改到 `D:/tmp/r2review-rule-table-gen.md`（**未改仓库文件**），`node D:/tmp/r2review-export.mjs B04` → `B04：315 条，已判定 315，未判定 0`。`cmp` 与 `artifacts/B04/rule-table.md` → **`BYTE_IDENTICAL: YES`**；仓库 `rule-table.md` sha 复核仍 `d34814ba008e710c`（未被改动）。导出器逐行读 `fill.json` 四列生成，逐字节一致即 315 行 `status/id/loc/plan/ev` 全对齐。
- **`verify-batch-table.mjs B04`**（本轮实跑）：`PASS T1…T7`（T6 fill 键集合 315 全命中、T7 fill 行对齐）；`统计：已实现 106 / 未实现 205 / 待依赖 4`；末行 **`PASS BATCH-TABLE B04`** —— 与派单 **106 / 205 / 4** 一致。
- **142 行口径**：不用 r2 自述，自己从 `m3-report.md:4`（56 条）＋ `m4-report.md` §2 表首列（86 条）重建：`M3=56 / M4=86 / 交集=[] / 并集=142`；10 个改动键全部落在并集内（250/301/302/303/318/324/1015/1016/1018 属 M4，1108 属 M3）。分布 `BEFORE 91/2/49` → **`AFTER 已实现 99 / 未实现 40 / 待依赖 3`**，与派单 **99 / 40 / 3**、r2 末行一致。
- **CSV**（`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`）：本轮自测 10 行涉及的 G-CAND（262/315/316/317/332/338/138/139/140/141）状态全部为占位 `未设计/未实现/未验收`、实现位置 `待新E1设计`、实际证据 `未执行`。按最高要求 1 第二段，逐行终态在 B00—B12 全部施工完成后一次性执行，此处不预填即不冲突；`1015/1016/1018`（F17 族）、`1108`（S 族）本就不在 536 G 行内。**三本账一致，成立**。

### 必判 5 · gate 与不回归（本轮亲自实跑）

| # | 命令 | 本轮实际输出 | 派单期望 |
|---|---|---|---|
| 1 | `node --test`（`TEMP/TMP=D:/tmp` 全量） | `ℹ tests 836 / ℹ pass 835 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 1`，`NODE_TEST_EXIT=0` | 0 fail ✓ |
| 2 | PowerShell `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | `SIZE_GT_20000_COUNT=0`；Bash `find src tests -type f -size +20000c \| wc -l` = `0` | count=0 ✓ |
| 3 | 四条校验器末行 | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B04`／`PASS ZERO-READER keys=801` | 末行 PASS ✓ |
| 4 | `node D:/tmp/srfixhash3.cjs \| tail -1` | `TOTAL_BYTES=645394 FILES=83 MISSING=0` | `645394/83/0` ✓ |
| 5 | `git status --short -- src tests \| wc -l` | `66` | 66（证明代码零改动）✓ |
| 6 | 具名证据实跑 | `node --test tests/unit/web/task-state.test.js` → `14/14/0`；`tests/integration/crawl/task-routes.test.js` → `9/9/0`（含具名 `131/260/132`）；Playwright 12 个 `文件:行` 具名用例 → **`12 passed (8.4s) E2E_EXIT=0`**（首跑因 webServer 子进程 PATH 缺 node 报 `EPERM/不是内部或外部命令`，显式 `export PATH="/c/Program Files/nodejs:$PATH"` 后通过——环境层，非功能缺陷） | 用例名可跑 ✓ |

**12 个实跑用例**＝`dashboard-shell.spec.js:16/:26/:42/:111`、`logs-modal.spec.js:67`、`runtime-page.spec.js:14`、`task-last-round.spec.js:17`、`task-page.spec.js:77/:102/:149`、`task-scroll.spec.js:174/:185` —— 恰为 10 行 `ev` 引用的全部 e2e 锚点，全部通过。

### 必判 6 · 五项逐条表态

| 项 | 结论 | 理由＋证据 |
|---|---|---|
| **1 功能完整** | **成立** | 10 行改判逐行账实相符：250 成果页真缺＋`@M5` 归属真成立＋假措辞删净；9 行 `已实现` 每行有生产调用链＋真断言通过用例（本轮 unit 14/14、integ 9/9、e2e 12/12、全量 835/0）；跟随行 1015/1016/1018 与父行 131/132/134 同判、1017 保持未实现；1108 三段含负向 0 命中断言。数字 `99/40/3`、`106/205/4`、改 10 行／305 未变均自测无失真；94 锚点 `FILE_MISSING=0/OVER_EOF=0`。不丢 seq 覆盖（56+86=142 自建重建），未交付项有归属（250 `depends=["@M5"]`）。G 行终态随第二段统一执行，本单不预填、不冒充收口。 |
| **2 模块化** | **成立（本单范围）** | 零产品代码改动：`git status --short -- src tests`=66、`srfixhash3.cjs`=`645394/83/0` 与改前一致；`>20000 B` count=0；`node --test` 835 pass/0 fail；领域状态机 `task-state.js` 可脱离 UI 由 `task-state.test.js` 14/14 独立运行，依赖单向（`.vue` → `.js`）未变。`fill.json`/`rule-table.md` 为 `.json`/`.md`，不在 pre-commit 20 KB 硬拒扩展名集合内。 |
| **3 禁止补丁套补丁** | **成立** | 10 行是对**同一权威账目** `fill.json` 的字段订正，无新建补丁文件／覆写链／旁路／兼容层／后置迁移；`rule-table.md` 仅由唯一授权 `export-batch-table.mjs B04` 确定性重生成，本轮导出到 D:/tmp 副本 `BYTE_IDENTICAL: YES`、仓库文件 sha 未变；被订正的 `loc`/`ev` 是既有职责内的定位与证据指针，不是新加一层实现。 |
| **4 禁止给不存在的东西加判定** | **成立** | 未新增公开面／校验分支／不可达分支／「以后可能」回退（产品代码零改动）；删掉的恰是给不存在的东西写的假判定：「四内页分页挂载」（实际三页，全仓计数 0）、「缺点名该 seq 的通过 e2e 用例」、「义务段(1) 整段未交付／去向 @M4」；`verify-readers.mjs` `PASS ZERO-READER keys=801` 印证无零读者新增面。 |
| **5 必须留下良好的修改空间** | **成立** | 改动集中 10 行 5 字段，305 行逐字节未变（`outside_changed=0`、raw diff `hunks=7/±101` 且 0 处 `"id"` 变更）；`id` 0 改动；`status→depends` 单一表示一致（改后 `已实现` 行 WITH depends=0；`待依赖` 行 250/277/625/1092 均有 depends）；`plan` 末句 `判待依赖`(250)／`判已实现`(其余 9 行) 与 status 一一对应；`fill.json` 仍是 `rule-table.md` 单一来源。 |

### 必判 7 · 两审冲突的独立裁决

**独立结论：二审 r1 `FAIL/2` 正确；一审 r1 `PASS/0` 在 E01、E02 两项上均错。r2 的 10 行改判方向正确、幅度准确。**

- **E01（seq250）二审对**：一审 `m3m4-fillback-first-review-r1.md:48` 以「`dashboard-shell.spec.js:26` 去书名号命中标题」为由保留 `已实现`，混淆了「标题存在」与「每一项义务段都落甲／乙」。该用例（自开 `:26—40`）只断言默认端口页 active／可见、切走后 runtime 隐藏，**完全不覆盖段 ③「成果／批次可信去重汇总经切换查阅」**。本轮独立复现：`DashboardPage.vue` 仅挂 3 个内页本体、全仓无 `ResultsPage`、`results` 仅页签 key → `tab='results'` 可见子组件 0，二审 `:295—299` 反例成立。原 `loc`「四内页分页挂载」是与代码事实相反的假措辞。故 `已实现` 为正向虚报。
- **改判为 `待依赖` 而非 `未实现` 亦正确**：缺段有真实 `@M5` 归属（`AGENTS.md:107`），本批该做的 7 段均有生产链与可运行证据，满足 `:210—213` 三条件与 `:219`(b)；`:247`「部分段缺→未实现」针对无批次归属的纯缺口。两审共同接受的 `277/1092`（`@M4/@M5` 里程碑待依赖）已确立该分支的工程口径。
- **E02（9 行）二审对**：一审 `m3m4-fillback-first-review-r1.md:35—40` 把 49 行保留 `未实现` 的理由写成「均无『全量生产 UI 链 ＋ 点名该 seq 的通过 e2e 用例』同时成立」——其中「点名该 seq」是 `BATCH_PLAN.md:216—222` 之外**自造的加码条件**，与用户红线直接冲突；`loc` 里「缺点名 e2e 用例」是把不存在的东西写成缺口。本轮自开源码证实 9 行均有 `.vue` 生产消费者（见必判 1(B)(C)(D)）＋真断言通过用例（实跑 14/14、9/9、12/12、835/0）：用例标题含 seq 范围（如 `task-state.test.js:115` 标题「300—305/314/315/318」即覆盖 301/302/303），不点名整 seq 不等于无可运行证据。跟随行 1015/1016/1018 与已实现父行 131/132/134 同判、1017 随未实现的 133 保持未实现，账实一致。
- **二审 E02 有无过判（把仍有缺段的行抬成已实现）？——无，无须点名反证。** 这是本单「反向检查」的结论，依据不是「二审说了算」，而是：① 自己逐行自切 9 行义务段，逐段核生产链／甲型缺席可证／真断言覆盖（必判 1(B)(C)(D)）；② 自己核 21 个已知有缺段的行（304/307/133/244/249/284/285/291/294/297/135/137/139/141/201/206/209/211/243/267/1017）改前改后状态**全部仍 `未实现`，变更数＝0**；③ 二审自身对 291/294/297「未仅凭状态机将复合义务整行抬高」、对 304/307「未抬高整行」的选择性，说明 E02 的 9 行是逐段甄别后的结果，不是整批翻牌。**未发现任何一行「为关掉二审而抬高、实际仍有义务段无实现」**。

---

## §3 新发现（标「阻断／不阻断」）

- **新发现 1（不阻断，描述层）**：`seq250` 的 `depends` 改前是**键缺失**（`hasOwn=false`），不是派单 §2.2 所述的 `null`；改后新增 `["@M5"]`。全表 `depends` 仅 `array`(55)／键缺失(260) 两种形态，无 `null`、无非法值；`["@M5"]` 另见 `243` 及组合值，写法一致合法。派单「由 null 变」属措辞简化，不改变字段合法性结论。
- **新发现 2（不阻断，描述层）**：`seq250` 的 `ev` 未显式引用 `port-monitor.spec.js:13`（「213/216/240 八张 Pixiv 候选口…宽屏两列四行」，本轮已打开确认为真 `test()`），而 `loc` 把「八卡两列四排」列为已交付段。该用例真实存在且在本轮 12 具名用例集之外仍有 `m3-e2e.txt` 等既有通过输出；属「证据指针未穷举」，非「缺可运行证据」（该行 `ev` 已含 3 条具名用例＋生产链，且状态为 `待依赖` 而非 `已实现`）。
- **新发现 3（不阻断，描述层）**：`src/web/dashboard/TaskRoundSummary.vue:122` 注释称「由容器查询实现，不锁死视口断点」，实际代码为 `:123` `@media (max-width:640px)` 视口查询。324 原件义务为「只规定响应式呈现、不锁定未经核查的像素断点」，规则本身不规定断点；实现以响应式媒体查询适配、e2e 在真实 600px 可用宽度逐卡 y 断言通过（`task-scroll.spec.js:185`）。注释措辞与代码不符属描述层，不构成未实现。
- **新发现 4（不阻断，描述层）**：部分锚点指向注释行／对象起始行（`TaskRoundSummary.vue:122`、`dashboard-shell.spec.js:129`、`G_…json:1594`、`UI_CHOICES_EFFECTIVE.json:148/:155/:169`、`S_CURRENT.json:1`），与 r2 §记账锚点口径「对象起始行＋1 基序号双锚」一致；94 锚点 `FILE_MISSING=0/OVER_EOF=0`，实现／断言均在紧随数行内，已逐个打开确认。
- **新发现 5（不阻断，描述层）**：r2 §3.3 自记「本次实跑 12 passed (8.6s)」、FRESH 文件为 `8.8s`，本轮独立复跑 `12 passed (8.4s)` 且 `EXIT=0`、用例集相同。计时差异非数字失真。
- **新发现 6（不阻断，描述层）**：范围外行（如 `133`、`277`、`1092`）仍带「缺点名该 seq 的通过 e2e 用例」「任务页未建」等旧措辞；状态未变、不在 10 键内、属一审/二审已登记的 O1 类观察项，按 §0.1 降观察、不要求重审。
- **新发现 7（不阻断，环境层）**：Playwright 首跑因 `config.webServer` 子进程 PATH 缺 `node` 报「'node' 不是内部或外部命令」；显式 `export PATH="/c/Program Files/nodejs:$PATH"` 后 12/12 通过。与本单账目、产品代码无关。

**阻断项：0 条。** 未发现「把无可运行证据的行判已实现」「把有证据的行判未实现」「状态与代码/测试事实相反」「数字与实际行数不符」「`loc`/`ev` 指向不存在的文件/行/用例」中任一情形。

---

## §4 未验证项／观察项分列

**未验证项（均不影响本单判定）**

- 代码两审结论本身未重审（派单明确「本单只审记账，不重审代码」）；本单引用其候选一致性，不引为功能证据。
- Playwright **全量** e2e（153 例）未重跑；本单只重跑 10 行 `ev` 所引的 12 个具名 `文件:行` 用例（12/12）＋ `node --test` 全量（835/0）＋ unit/integ 定向。既有 `m3-e2e.txt`／`m4-e2e.txt`／`m3m4-srfix-r11-e2e.txt` 通过输出本单只核存在与用例名，未重新执行。
- CSV 逐行终态判定（最高要求 1 第二段）不属本单范围，未判。
- r2 §3.1 原始 diff `hunks=7/±101` 本轮已复算一致；其「相邻行合并进 hunk」的解释属报告措辞，未单独验证（以 JSON 级 `outside_changed=0` 为权威）。
- `node --test` 的 1 个 skipped 用例未展开核查（全量 0 fail 已成立，派单只要求 0 fail）。

**观察项（§0.1 描述层，不计数、不阻断、不要求重审）**

- O1：`250` 的 `loc` 个别锚点（`:22—24`）指向组件注释，「成果页本体随 M5 交付」确在该注释内，属记录指针而非规则原文语句。
- O2：`301/302/303` 的 `loc` 含「保持义务」「PG36 不决定首次打开默认」等作用域/保持文字，与原件一致；非新增判定。
- O3：`ev` 中「本次实跑 12 passed (8.6s)」对应 `D:/tmp/m3m4-r2-e2e-target.txt`，本轮 fresh 为 `8.4s`；两次均 `EXIT=0`、用例集相同。
- O4：`277`/`1092` 旧「任务页未建」措辞、`133` 等「缺点名 e2e 用例」措辞（一审 O1／二审 O1 已登记）。
- O5：二审 E01 反例 JSON 的 `bodyComponents` 未含 `v-if` 的 `TasksPage`（stub 只桩 always-rendered 节点），不改变 `results` 可见子组件 0 的结论。

---

## §5 结论

必判 1—7 全部成立：10 行改判逐行账实相符（250 待依赖@M5 成立、9 行已实现段级最严成立、1017 未抬高、1108 三段含负向 0 命中成立、反向检查未发现抬高）；改动边界干净（10 行／305 行逐字节未变／`id` 0 改动／`depends` 合法）；94 锚点全部真实、抽验 20+ `文件:行` 均为真 `test()` 声明且断言覆盖义务；三本账一致（导出逐字节一致／`106/205/4`／142 口径 `99/40/3`／CSV 占位延后）；gate 全绿（`node --test` 835/0、size count=0、四校验器末行 PASS、`645394/83/0`、`git status src tests`=66、12 具名 e2e 12/12）；五项最高要求逐条成立。两审冲突独立裁定：**二审 r1 FAIL/2 正确、一审 r1 PASS/0 两项均错，二审 E02 无过判**。阻断项 0 条。

FINAL: PASS/0
