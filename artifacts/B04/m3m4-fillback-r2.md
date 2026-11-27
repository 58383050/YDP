# B04 · M3+M4 记账整改 r2（对象＝记账二审 r1 的 E01/E02）

> 记账专属整改。唯一可写交付物＝`artifacts/B04/fill.json`（10 行）、由唯一授权导出器重生成的 `artifacts/B04/rule-table.md`、本报告。
> `src/`、`tests/` 一行未改；`artifacts/B04/m3m4-fillback.md`、两份审核报告、任何旧证据文件均未改；无 `git add/commit/stash/checkout`；无 agent；探针与快照一律在 `D:/tmp/`。
> 改前基线副本：`D:/tmp/fill-before-r2.json`（316878 B / `f5cae06f…`）。

---

## §0 判据

**判据＝项目最高要求（AGENTS.md 原文，五项，缺一不可，逐字照抄）**：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

**本单判定口径（用户 2026-11-13 派单）**：以原件规则原文＋当前源码＋可运行输出独立裁定「一审 PASS/0 与 二审 FAIL/2 谁对」，不采信任一审核结论本身；只改账、不改产品代码；实际未实现的行保留 `未实现` 并写准缺口，不靠改代码把账「做真」。可改字段仅 `status / depends / loc / ev / plan`，其中 `plan` 仅在 `status` 变更时同步「判已实现／判未实现／判待依赖」结论；只允许 10 个 `rows` 键变更（`250/301/302/303/318/324/1015/1016/1018/1108`），其余 305 行逐字节不变；`id` 不得改动、不得由后缀推断；`fill.json` 保持 315 行、键集合不变。

**决定性判据来源**：
- `ledger/BATCH_PLAN.md:210—213`（待依赖＝本批该做的已交付＋须附证据＋`depends`＋实现位置写「已交付到哪一步」）；
- `:216—222`（判定分支 D：判「已实现」须原文**每一项义务**都落甲／乙；(乙) 正向行为义务须有生产调用链，只有规格函数＋单测而无生产调用方不算成立；原文末尾实施状态注记既不豁免也不构成「永不实施」）；
- `:219`（(b)「本批已有可运行交付（有生产调用链）」不成立时不得写待依赖，只能未实现并按三列跨批登记）；
- `:247`（按义务段判、取段级最严；部分段交付＋部分段缺 → 整行未实现并在 `loc` 写明哪几段已交付／哪几段缺）；
- 用户红线：**有生产调用方＋通过断言时，不得仅因用例标题没点名 seq 而保留 `未实现`**；反之规格函数＋单测无生产调用方不算已实现。

**范围**：M3 56 条（`m3-report.md:4` 施工范围）＋ M4 86 条（`m4-report.md` §2 表首列）＝ **142**，互不相交；范围外 173。全表 315。

**记账锚点口径**：`ev` 中 `文件:行（index=N）` 为「对象起始行＋1 基序号」双锚，`index=N` 对应数组下标 `N−1`，规则原文语句在对象内部（如 seq250 对象 `{` 在 `G_CURRENT_EFFECTIVE_CLEAN.json:1594`、规则原文在 `:1598`、下标 249＝index 250 减 1）；`S_CURRENT.json` 为单行数组，以 `:1 list[18]`（S14 下标 18／1 基 19）定位；`UI_CHOICES_EFFECTIVE.json:148/:155/:169` 同为对象 `{` 起始行（C01/C02/C04 下标 24/25/27＝1 基 25/26/28）。这些是**记录指针**，不是「规则原文语句就在该行」的断言。四页签、八卡等页签级锚点均以 `文件:行` 指向真实语句。

---

## §1 两项二审发现是否成立（独立裁定）

**方法**：逐条打开 `02_现行规则原件_已修正/` 的 G／S／UI 原件全文，按句号／分号切义务段；读当前 `src/` 生产链与 `tests/` 声明；亲自实跑具名用例并记录实际输出。结论只由这三者推出，不引用一审或二审的判断语句作为证据。

### 结论：**二审 `FAIL/2` 正确；一审 `PASS/0` 在两项上都错。E01、E02 均成立，须改 10 行。**

### E01（seq250）：成立——原判「已实现」是正向虚报，但正确改判是「待依赖」而非「未实现」

**原件义务段切分**（`G_CURRENT_EFFECTIVE_CLEAN.json:1598`，G-CAND-262／seq250，全文逐字核）：

| 段 | 义务 | 类型 | 当前落点 |
|---|---|---|---|
| ① | 进入 S04 默认选中「端口监控」内分页 | 乙 | `DashboardPage.vue:39` `DEFAULT_TAB='ports'` |
| ② | 该页只呈现 7911—7918 八卡＋其后 PT26=A 默认展开的其他来源端口，不把成果／任务／历史堆在端口下方 | 乙＋甲 | `PortMonitorPage.vue`；内容不堆叠 |
| ③ | 抓取成果、真实批次可信去重汇总、单画师任务及其轮次历史**全部保留，在 S04 其他内部分页经用户切换查阅**，不删减 | 乙 | 任务／历史经 `TasksPage.vue`（M4）已交付；**成果／批次去重汇总查阅缺** |
| ④ | S04 四内页名称与顺序依 G280—G285 | 乙 | `DashboardTabs.vue:3`／`labels.js` `TABS` |
| ⑤ | 顶栏七入口全序依 G479，不拿外部 HTML 示意当选择 | 甲 | `AppBar.vue` |
| ⑥ | 端口八卡 PC 每排两张、正常高度不压缩、四排自然滚动，其他来源区域仍在八口后 | 乙 | `port-monitor.spec.js:13` |
| ⑦ | 「只显示端口」指端口分页内容范围，不要求 900px 首屏物理塞进八卡 | 作用域限定 | 非独立正向行为义务 |
| ⑧ | 页签切换不重启／暂停后台任务、不额外探测／下载，遵循 G216 抓取与原图下载分离 | 甲／保持 | `task-sup.spec.js` SUP-12／SUP-15 探针 0 命中 |

**代码事实（本轮实读，非转述审核）**：
```
$ grep -n "v-show\|v-if\|ResultsPage\|…\|components:" src/web/dashboard/DashboardPage.vue
19:      <PortMonitorPage v-show="tab === 'ports'" />
21:      <RuntimePage v-show="tab === 'runtime'" />
25:      <TasksPage v-if="tab === 'tasks'" ref="tasks" :route="route" />
32—34:  import … PortMonitorPage / RuntimePage / TasksPage …
49:      components: { DashboardTabs, PortMonitorPage, RuntimePage, TasksPage },
$ grep -rln "ResultsPage" src/web/   →  NO ResultsPage component
$ grep -n "抓取成果\|results" src/web/dashboard/labels.js src/web/dashboard/DashboardTabs.vue
labels.js:10:  { key: 'results', label: '抓取成果' },
DashboardTabs.vue:3:  …名称与从左到右顺序唯一来源＝labels.TABS（端口监控→抓取任务→抓取成果→运行状态）。
```
即：`DashboardPage.vue:19—25` **只挂载三个内页本体**（端口／运行状态／任务），`results` 只是页签标签、无对应 body 组件；`tab='results'` 时可见子组件数为 0。

**对二审反例的裁定**：二审 `m3m4-fillback-second-review-r1.md:295—299` 的 `{"tab":"results",…,"visibleBodyComponents":0}` **本轮在源码层可复现**——`DashboardPage.vue` 无成果页分支、全仓无 `ResultsPage` 组件、`labels.js` 的 `results` 仅为页签 key。该反例不「不可复现」、不「不正当」，故**不作反驳，予以采纳**：它证明的正是义务段 ③ 中「成果／批次去重汇总可切换查阅」未交付。
- 观察（观察层、不影响结论）：反例 JSON 的 `bodyComponents` 只列了 `PortMonitorPage`/`RuntimePage` 两个 `v-show` 组件，未含 `v-if` 的 `TasksPage`——这是「stub 只桩 always-rendered 节点」的产物，不改变 `results` 可见子组件为 0 的结论。
- 一审 `m3m4-fillback-first-review-r1.md:48` 以「`dashboard-shell.spec.js:26` 去书名号命中标题」为由保留「已实现」，**混淆了「标题存在」与「每一项义务都落甲／乙」**：判定分支 D（`:216`）要求逐义务段全过，段 ③ 无任何实现，`已实现` 不成立；且原 `loc` 自称「`DashboardPage.vue:25` 四内页分页挂载」是**假措辞**（实际三页），必须删除。

**为何判「待依赖」而非「未实现」**：段 ③ 缺的「成果内页（results）本体」按 `AGENTS.md §7.2` 路标**明确归属 `@M5` 成果内页（121 条）**，不是 M3/M4「本批该做而未做」的段；本批该做的 S04 壳、四页签名称与顺序、默认端口页、端口内容不堆叠、八卡两列四排、页签切换不重启后台等段，均已有生产调用链与可运行证据（§4 实跑）。故满足 `BATCH_PLAN.md:210—213` 待依赖三条件与 `:219` (b)「本批已有可运行交付（有生产调用链）」；`:247`「部分段缺 → 未实现」针对缺段**无批次归属（纯缺口）**的情形，本行缺段有 `@M5` 归属，走待依赖分支。这与用户派单 E01 判据「未交付段归属 `@M5` 成果内页 → 可用 `待依赖`＋`depends`＋『已交付到哪一步』」一致。

### E02（9 行）：成立——是反向漏判，须逐行回改「已实现」

**共同方法**：每行打开原件全文切义务段 → 核 `loc` 的纯状态机函数是否真被 `.vue` 生产组件消费（链 `DashboardPage.vue → TasksPage.vue → TaskDetail.vue → 子组件`）→ 找具名 `test()`＋`文件:行` → 本轮实跑记录输出。红线：有生产调用方＋通过断言，不得因用例标题没点名 seq 而保留未实现。

- **301/302/303**（G-CAND-315/316/317，PG36/37/38）：`task-state.js:128/:132/:137/:49` 的 `toggleEvent`/`eventAfterNewEvent`/`eventAfterTaskSwitch`/`mainGroupAfterTaskSwitch` 被 `TaskFailureTimeline.vue:67/:100—103/:105—108/:115` 与 `TaskDetail.vue:148—149` **真实 import 并消费**（非仅规格函数＋单测）。具名单测 `task-state.test.js:115`／`:55` 本轮 `14/14/0`，具名 e2e `task-page.spec.js:149`／`:102` 本轮 `12 passed`。三项义务段（单开、首次全收起、切任务全收起且组类型继承）逐段有生产链＋断言。
- **318**（G-CAND-332，PG53）：`task-state.js:143/:147` 被 `TaskLastRound.vue:98—100` 消费；`task-last-round.spec.js:17`（再点同源收起、汇总紧跟）＋单测 `:123` 本轮通过。
- **324**（G-CAND-338，PG59）：`task-state.js:169` `kpiDisplay` 被 `TaskRoundSummary.vue:47—50` 消费；窄屏三 KPI 纵排 `:122—131` 由 `task-scroll.spec.js:185`（600px 逐卡 y 断言）＋单测 `:142` 本轮通过。原件「不锁未经核查的像素断点」为**作用域限定**（规则本身不规定断点），实现用响应式媒体查询，e2e 在真实 600px 可用宽度验证，不构成未实现。
- **1015/1016/1018**（F17-S04-CONTENT-C01/C02/C04）：先核父行状态——`131`＝已实现、`132`＝已实现、`134`＝已实现（本轮 `r2-final-data.cjs` 输出）；三者分别 `decision_ref=G-CAND-138/139/141`。原账把这 3 个跟随行记「未实现」与父行相反，属账实不符；按「跟随行不建第二套判定」改为已实现并在 `loc` 写「跟随 seq xxx，父行状态＝已实现」。注：`1017`（F17-S04-CONTENT-C03）跟随 `133`，父行仍 `未实现`，**不在本单、维持未实现**（与二审 §2(a):85 一致）。
- **1108**（S14，`S_CURRENT.json:1 list[18]`）：切三义务段——(1) 逐任务运行／排队／失败／重试／恢复真实状态与详情并入仪表盘：生产链 `DashboardPage.vue:25 → TasksPage.vue:18/:32 → TaskGroups.vue:48 / TaskDetail.vue:52 / RuntimePage.vue:28—31`＋读模型 `task-view.js:6/:19—20/:60`；(2) 取消旧持久任务队列独立导航／页面（负向/甲）：`AppBar.vue:11` 仅 dashboard-toggle、`routes.js:13/:16` 仅 `#/dashboard` 精确形态与任务深链、`dashboard-shell.spec.js:129—133`「队列」0 命中、`logs-modal.spec.js:67` 路由枚举 0 命中；(3) 两段各有生产实现与断言。原 `loc`「义务段(1) 整段未交付／去向 @M4」与代码事实相反，须删。

**共同反驳一审口径**：一审 `m3m4-fillback-first-review-r1.md:35—40` 把 49 行保留未实现的理由写成「均无『全量生产 UI 链 + 点名该 seq 的通过 e2e 用例』同时成立」——其中「点名该 seq」是 `BATCH_PLAN.md:218` 之外**自造的加码条件**，与用户红线直接冲突；`loc` 里「缺点名 e2e 用例」是错误缺口措辞，本次全部删除。二审 `:319`「用例标题没有单独点名 seq，不等于不存在可运行证据；跟随行也不能在被引用规则有证据时继续按旧状态计数」经本轮独立复跑成立。

---

## §2 逐行重判表（10 行）

> 改前 → 改后状态；`depends` 变化；`plan` 仅在 `status` 变更时同步结论（10 行 status 全变，故 10 行 plan 全同步）。所有 `loc`/`ev` 锚点本轮实读源码核出，用例本轮实跑。

| seq（id） | 义务段切分与段级最严 | 改前 → 改后 | depends | 生产消费链（单一权威实现） | 可运行证据（文件:行＋用例名） | 本轮实跑 |
|---|---|---|---|---|---|---|
| **250**（G-CAND-262） | 8 段；①—⑧ 中 7 段已交付，独段③「成果／批次去重汇总经切换查阅」缺，归属 `@M5` | 已实现 → **待依赖** | `null → ["@M5"]` | `DashboardPage.vue:19—25` 三页本体、`:39/:43—44`；端口页不堆叠、八卡两列四排；页签切换不重启后台 | 已交付段：`dashboard-shell.spec.js:26`「250/276…只属当前内页」、`:16`「269/270/271 四内页正式名称与固定顺序」、`task-sup.spec.js` 探针 0 命中 | e2e 12/12；`tab='results'` 0 可见子组件（源码复现） |
| **301**（G-CAND-315） | 单开／点新收旧开新／再点当前收起／不跨层级；全部落乙有链 | 未实现 → **已实现** | `["@M4"] → 删除` | `DashboardPage.vue:25→TasksPage.vue:32→TaskDetail.vue:52→TaskFailureTimeline.vue`；`task-state.js:128 toggleEvent`／`:93 orderTimeline`；`:34` 原位展开、`:115 toggle()` | `task-state.test.js:115`「300—305…事件详情单开」(`:117`)；`task-page.spec.js:149`「299/300…失败恢复时间线…单开」(`:173—176`) | unit 14/14/0；e2e 12/12 |
| **302**（G-CAND-316） | 首次手动打开全收起、只显真实倒序摘要、显式点击才展开、不被异常抢占；全部落乙有链 | 未实现 → **已实现** | `["@M4"] → 删除` | `TaskFailureTimeline.vue:100—103` created→`task-state.js:137`、`:110—112` events watcher→`:132`、`:20—25` 摘要、`:34` 详情 | `task-state.test.js:115`(`:119—120`)；`task-page.spec.js:149`、`:102`(`:108—109` 主组默认全收起) | unit 14/14/0；e2e 12/12 |
| **303**（G-CAND-317） | 切任务保主组类型、新任务全部事件详情收起、只显与 B 匹配倒序摘要、不误配；全部落乙有链 | 未实现 → **已实现** | `["@M4"] → 删除` | `TaskDetail.vue:148—149`→`task-state.js:49`；`TaskFailureTimeline.vue:105—108` 重置、`:110—112` 不抢占、`:7—24` 当前任务摘要 | `task-state.test.js:115`(`:120`)、`:55`「288/289 跨任务继承组别类型」；`task-page.spec.js:102`(`:119—123`) | unit 14/14/0；e2e 12/12 |
| **318**（G-CAND-332） | 再点同源收起通栏详情、收起后汇总紧跟三卡、不删真实成果；全部落乙有链 | 未实现 → **已实现** | `["@M4"] → 删除` | `TaskLastRound.vue:49/:98—100/:91`→`task-state.js:143/:147`；`:34` v-if、`:43` `TaskRoundSummary`；`TaskRoundSummary.vue:6—19` | `task-state.test.js:123`(`:126`)；`task-last-round.spec.js:17`(`:37—39`)、`:41—42`；`task-scroll.spec.js:174` | unit 14/14/0；e2e 12/12 |
| **324**（G-CAND-338） | 窄屏三固定 KPI 逐张纵排固定顺序、缺数显未知不填 0、仅限本三卡；规则不规定断点为作用域限定 | 未实现 → **已实现** | `["@M4"] → 删除` | `TaskRoundSummary.vue:47—50`→`task-state.js:169 kpiDisplay`；`:122—131` @media 640px；`labels.js:238 KPI_LABELS` | `task-state.test.js:142`(`:150—152`)；`task-scroll.spec.js:185`(`:186—195`)；`task-last-round.spec.js:17`(`:40—44`) | unit 14/14/0；e2e 12/12 |
| **1015**（F17-S04-CONTENT-C01） | 跟随行；父行 131＝已实现，不建第二套判定 | 未实现 → **已实现** | 无（无此键） | 父行 `task-view.js:19—20/:60`、`TaskGroups.vue:108`、`task-routes.js:23` | 父行 `task-page.spec.js:77`、`task-routes.test.js:15`「131/260/132…」 | integ 9/9/0（定向 1/1/0）；e2e 12/12 |
| **1016**（F17-S04-CONTENT-C02） | 跟随行；父行 132＝已实现 | 未实现 → **已实现** | 无（无此键） | 父行 `TaskGroups.vue:47/:48/:53/:54`、`task-view.js:19—20/:60` | 父行 `task-page.spec.js:77`(`:86`)、`task-routes.test.js:15` | integ 9/9/0；e2e 12/12 |
| **1018**（F17-S04-CONTENT-C04） | 跟随行；父行 134＝已实现 | 未实现 → **已实现** | 无（无此键） | 父行 `RuntimePage.vue:28—31/:109—111`、`port-observer-query.js`、`AppBar.vue:11` | 父行 `runtime-page.spec.js:14`(`:21—24`)、`port-observer-query.test.js`、`dashboard-routes.test.js` | unit／integ 绿；e2e 12/12 |
| **1108**（S14） | (1)真实状态详情并入仪表盘 (2)无独立队列导航/页面（甲） (3)两段各有生产实现与断言；三段全落 | 未实现 → **已实现** | `["@M4"] → 删除` | (1)`DashboardPage.vue:25→TasksPage.vue:18/:32→TaskGroups.vue:48/TaskDetail.vue:52/RuntimePage.vue:28—31`＋`task-view.js:6/:19—20/:60`；(2)`AppBar.vue:11`、`routes.js:13/:16` | `task-page.spec.js:77/:149`、`runtime-page.spec.js:14`、`dashboard-shell.spec.js:111`(`:129—133`)、`logs-modal.spec.js:67` | e2e 12/12；unit／integ 绿 |

**`plan` 同步核对**：10 行 `plan` 末句分别为 `判待依赖`（250）／`判已实现`（其余 9 行），与新 `status` 一一对应（`r2-final-data.cjs` 逐行输出可查）。

**假措辞清除**：250 删除「`DashboardPage.vue:25` 四内页分页挂载」；301—324／1108 删除「缺口：缺点名该 seq 的通过 e2e 用例」「义务段(1) 整段未交付／去向 @M4」等与代码事实相反的缺口文字。`ev` 只保留本轮核为真的断言与实跑输出。

---

## §3 305 行未改、观察项与反驳

### 3.1 范围外 305 行逐字节不变

以 `D:/tmp/fill-before-r2.json`（改前）与当前 `artifacts/B04/fill.json`（改后）做 JSON 级自建 diff（权威）：

```
rows before = 315 | rows after = 315
key set identical = true
changed rows total = 10
  seq 250   fields=[loc,plan,ev,status,depends]  已实现 -> 待依赖
  seq 301   fields=[loc,plan,ev,status,depends]  未实现 -> 已实现
  seq 302   fields=[loc,plan,ev,status,depends]  未实现 -> 已实现
  seq 303   fields=[loc,plan,ev,status,depends]  未实现 -> 已实现
  seq 318   fields=[loc,plan,ev,status,depends]  未实现 -> 已实现
  seq 324   fields=[loc,plan,ev,status,depends]  未实现 -> 已实现
  seq 1015  fields=[loc,plan,ev,status]          未实现 -> 已实现
  seq 1016  fields=[loc,plan,ev,status]          未实现 -> 已实现
  seq 1018  fields=[loc,plan,ev,status]          未实现 -> 已实现
  seq 1108  fields=[loc,plan,ev,status,depends]  未实现 -> 已实现
outside_changed = 0
id changed anywhere = false
```

补充原始文本 diff：`diff -u D:/tmp/fill-before-r2.json artifacts/B04/fill.json` → `hunks = 7`、`changed +/- lines = 101`（原始 diff 会把相邻行合并进 hunk，故以 JSON 级自建 diff 为 `outside_changed=0` 的权威证明）。**10 行全部落在允许键集合内，其余 305 行字节不变；`id` 0 处改动；315 行、键集合不变。**

### 3.2 为何不牵动二审抽查过的其他行（反驳「既然抬 301—324，为何不抬同批其他行」）

二审 `m3m4-fillback-second-review-r1.md:70` 抽查 30 行，只把 9 行定为反向漏判，**其余 20 余行二审自己明确「未抬高整行」**（`:74—86`）。本单据 `BATCH_PLAN.md:247` 段级最严逐段核，维持未实现：

- **135/137/139/141**：`task-view.js:107` 起游标、边界、候选、遍历状态、聚合证据及逐 UID 状态仍空／未知——义务段缺，不能按展示半区抬整行。
- **201/206/209/211**：`TaskLastRound.vue:20` 起部分数字，不足以证全逐 PID 完整度、总页数未知表达、突出合计。
- **284/285**：占比钳制／窄屏判定有单测，但不能独立证全「实际内容可读约束与可用高度适配」。
- **291/294/297**：真实消费状态机且单测通过，但属复合义务，二审未仅凭状态机抬整行——本单同样不抬。
- **304**：`G:2256` 还要求「恢复更新时事件身份稳定 / 失败 ID→恢复 ID 展开承接」，恒返回旧键不能证明；**307**：合并后顶层 ID 来自恢复事件、未见展开迁移。二者仍有真实缺口（二审 `:79—80`）。
- **133/244/249**：读模型／事件历史组件已有，但「完整保留期限、真实 20 轮页码跳转」未由所引投影例证全。
- **243/267**：`DashboardPage.vue:19—25` 无成果页组件、跨任务成果汇总缺——与 E01 同源，按 `@M5` 归属另行登记（243 现为 `未实现+["@M5"]`，非本单 10 键，维持）。
- **1017**：跟随 `133`（未实现），**不**与 1015/1016/1018 一起抬高（二审 `:85` 明确）。

结论：抬判只发生在「原文每一项义务段都已落甲／乙且有生产链＋通过断言」的 9 行；半区／复合义务／负向缺段行按 `:247` 保留 `未实现`，**不构成「同批同类应一起翻」的漏改**。

### 3.3 观察项（描述层，不阻断、不计数、本单不处理）

- 二审/一审 O1：`277`、`1092` 的 `loc` 沿用「任务页未建」过时措辞；二者本就是 `待依赖`，`depends` 合法，属描述层，且不在本单 10 键内，**未改**。
- 一审 O2／O3、二审 O2／O3：锚点计数口径差异、seq250 嵌套书名号归一——均为描述层，不影响 E01/E02 实质判断。
- 二审 E01 反例 `bodyComponents` 未含 `v-if` 的 `TasksPage`：stub 桩节点产物（见 §1），不改变 `results` 0 可见的结论。
- `ev` 中「本次实跑 12 passed (8.6s)」对应 `D:/tmp/m3m4-r2-e2e-target.txt`；本轮 fresh 复跑为 `12 passed (8.8s)`（`D:/tmp/m3m4-r2-e2e-target-FRESH.txt`），两次均 `EXIT=0`、用例集相同。integ 定向 1/1/0（`D:/tmp/m3m4-r2-integ.txt`）与全文件 9/9/0（fresh）并存，指向同一通过用例。

### 3.4 未改产品代码

`git status --short -- src tests` 仍为 66 行（与改前一致，见 §4 第 7 项），`srfixhash3.cjs` 候选字节身份 `645394/83/0` 未变（§4 第 6 项）。**未靠改一行产品代码把账「做真」**；实际未实现的段（如成果页）保留缺口并登记 `@M5` 归属。

---

## §4 收口 8 项实际输出（命令＋实际输出）

| # | 命令 | 实际输出 |
|---|---|---|
| 1 | `node tools/export-batch-table.mjs B04`（唯一授权生成器） | `B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md`；重生成后 `sha256=d34814ba…` / `878232 B`（与整改后一致，确定性导出，无手改） |
| 2 | `node tools/verify-batch-table.mjs B04` | `PASS T1 行数 / T2 seq 序列 / T3 id·原件·条目 / T4 原文逐字 / T5 状态与证据 / T6 fill 键集合 315 全命中 / T7 fill 行对齐`；`统计：已实现 106 / 未实现 205 / 待依赖 4`；末行 **`PASS BATCH-TABLE B04`** |
| 3 | `node --test`（自动发现，全量） | `ℹ tests 836 / ℹ pass 835 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 1`，`NODE_TEST_EXIT=0`（`D:/tmp/m3m4-r2-nodetest-FRESH.txt`、`D:/tmp/r2-nt-bare.txt`）；显式 npm glob 子集 `745/744/0 fail/1 skip`，`EXIT=0`（`D:/tmp/m3m4-r2-nodetest-FRESH.txt`） |
| 4 | PowerShell `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | `GATE 4: >20000 B count = 0` |
| 5 | 四条校验器 | `verify-batch-plan.mjs` → **`PASS V1–V7`**；`verify-schedule.mjs` → **`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`**；`verify-batch-table.mjs B04` → **`PASS BATCH-TABLE B04`**（见 #2）；`verify-readers.mjs` → **`PASS ZERO-READER keys=801`** |
| 6 | `node D:/tmp/srfixhash3.cjs \| tail -1` | `TOTAL_BYTES=645394 FILES=83 MISSING=0`（＝`645394/83/0`），候选代码字节身份未变 |
| 7 | `git status --short -- src tests \| wc -l` | `66`（与改前一致，`src`/`tests` 未改） |
| 8 | 自建 JSON diff（改前副本 → 当前） | `rows before = 315 / rows after = 315`；`key set identical = true`；`changed rows total = 10`；**`outside_changed = 0`**；`id changed anywhere = false`（原文 diff 补充：`hunks = 7`、`changed +/- lines = 101`，`D:/tmp/r2-raw-FRESH.diff`） |

**支撑 10 行 `ev` 的三类具名证据（本轮实跑，命令＋实际输出）**：

```
$ node --test tests/unit/web/task-state.test.js
  ℹ tests 14 / ℹ pass 14 / ℹ fail 0 / ℹ skipped 0        UNIT_EXIT=0   (D:/tmp/m3m4-r2-unit-FRESH.txt)

$ node --test tests/integration/crawl/task-routes.test.js
  ✔ 131/260/132 GET /api/dashboard/tasks：默认四类＋滚动24h最近完成；其余状态经 allTasks 可查
  ℹ tests 9 / ℹ pass 9 / ℹ fail 0                          INTEG_EXIT=0  (D:/tmp/m3m4-r2-integ-FRESH.txt)
  （定向 -t 该用例：1/1/0，D:/tmp/m3m4-r2-integ.txt）

$ npx playwright test --workers=1 <12 个 file:line 具名用例>
  [1/12] … dashboard-shell.spec.js:16    [2/12] … :26   [3/12] … :42   [4/12] … :111
  [5/12] … logs-modal.spec.js:67         [6/12] … runtime-page.spec.js:14
  [7/12] … task-last-round.spec.js:17    [8/12] … task-page.spec.js:77
  [9/12] … task-page.spec.js:102         [10/12] … task-page.spec.js:149
  [11/12] … task-scroll.spec.js:174      [12/12] … task-scroll.spec.js:185
  12 passed (8.8s)                                          E2E_EXIT=0    (D:/tmp/m3m4-r2-e2e-target-FRESH.txt)
```

**候选身份**：`fill.json` 改前 `316878 B / f5cae06f…` → 改后 `326884 B / b6a77dac…`；`rule-table.md` 改前 `868066 B / fbe3fb00…` → 改后 `878232 B / d34814ba…`。两份审核报告与 `m3m4-fillback.md` 哈希本轮复核未变（`c4672749…` / `c55ad5fd…` / `89320b23…`）。

---

## §5 五项逐条表态（每项改法自证不违反第 2—5 项）

1. **功能完整 — 本单达成**。整改对象就是「账实不符」：E01 把虚报已实现的 seq250 按义务段改判 `待依赖` 并登记 `@M5` 归属与「已交付到哪一步」，E02 把 9 行有生产链＋通过断言却被压成未实现的行回改 `已实现`。10 行每行 `loc` 指明生产落点、`ev` 附具名用例与 `命令 + 实际输出`（§4 本轮实跑），`plan` 同步结论；142 行覆盖不丢（56＋86），未交付项有归属（250 `depends=["@M5"]`；其余未实现行原 `depends` 去向登记未动）。按最高要求 1 第一段，本批交付项有可运行证据、gate 全绿、未交付项有归属；G 行终态随第二段统一执行，本单不预填、不冒充收口。

2. **模块化 — 不违反**。本单**零产品代码改动**：`src/`、`tests/` 字节身份 `645394/83/0` 未变，`git status --short -- src tests` 仍 66 行。`>20000 B` count=0；`node --test` 835 pass / 0 fail；领域状态机 `task-state.js` 可脱离 UI 由 `task-state.test.js` 14/14 独立运行，依赖单向（`.vue` → `.js`）未变。`fill.json`／`rule-table.md` 为 `.json`／`.md`，不在 `pre-commit` 20 KB 硬拒的扩展名集合（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）内，且体积机检口径 `Get-ChildItem src,tests` 实测 count=0。

3. **禁止补丁套补丁 — 不违反**。10 行只是对**同一权威账目** `fill.json` 的字段订正，没有新建「补丁文件套补丁文件」、没有覆写链／旁路／兼容层／后置迁移；`rule-table.md` 只由唯一授权 `export-batch-table.mjs B04` 确定性重生成（重跑哈希不变，无手改）；被订正的 `loc`/`ev` 是既有职责里的定位与证据指针，不是新加一层实现。本报告是证据交付物，不是产品补丁。

4. **禁止给不存在的东西加判定、校验 — 不违反**。本单未新增任何公开面、校验分支、不可达分支或「以后可能」回退（因为产品代码一行未改）。每个 `loc`/`ev` 锚点本轮实读源码核出：`DashboardPage.vue:19—25` 三页挂载、`NO ResultsPage component`、`task-state.js:128/:132/:137/:143/:147/:169/:49` 与对应 `.vue` 消费、`task-routes.test.js:15` 等具名用例真实存在并实跑通过；`verify-readers.mjs` `PASS ZERO-READER keys=801` 印证无零读者新增面。删掉的恰是「四内页分页挂载」「缺点名 e2e 用例」等**给不存在的东西写的假判定**。

5. **必须留下良好的修改空间 — 不违反**。改动集中在 10 行账目字段，305 行逐字节不变（`outside_changed=0`）；`id` 0 改动；`status→depends` 单一表示一致（改后 `已实现` 行 WITH depends = 0，`待依赖` 行 `277/625/1092/250` 均有 `depends`，`未实现` 行的 `depends` 仅作跨批登记）；`plan` 结论与 `status` 同步、无自相矛盾；`fill.json` 仍是 `rule-table.md` 的单一来源（导出器确定性重生成）。一个小改动（翻 1 行状态）只牵动该行 5 个字段＋一次确定性导出，不扩散。

> 综上：每项改法均落在既有职责内、只订正账目指针与状态，未动产品结构、未新增判定面、未重复表示事实；第 2—5 项逐项成立，与第 1 项并列满足。

---

## §6 新统计与结论

**142 行范围（M3 56 ＋ M4 86）**：

| 口径 | 已实现 | 待依赖 | 未实现 | 合计 |
|---|---:|---:|---:|---:|
| 整改前（一审/二审共同基线） | 91 | 2 | 49 | 142 |
| **整改后** | **99** | **3** | **40** | **142** |

变化核对：250 `已实现→待依赖`（已实现 −1、待依赖 +1）；9 行 `未实现→已实现`（未实现 −9、已实现 +9）→ 99 / 3 / 40。

**全表 315 行**：整改前 `已实现 98 / 待依赖 3 / 未实现 214` → 整改后 **`已实现 106 / 待依赖 4 / 未实现 205`**（与 `verify-batch-table.mjs B04` 统计一致）。

**收口 8 项**（§4）全绿：导出确定性、`PASS BATCH-TABLE B04`、`node --test` 0 fail、`>20000 B` count=0、四校验器末行 PASS、`645394/83/0`、`git status src tests` 66 行、`outside_changed=0`。候选代码字节身份未变，产品代码未改，两份审核报告与旧报告未改。

按最高要求 1 第一段，本单已交付项（10 行改判）各有可运行证据、gate 全绿、未交付项有归属；逐行 G 终态勾选随第二段统一执行，本单不判、不冒充 B04 收口。

M3M4 FILLBACK R2 DONE n=10 142=已实现99/待依赖3/未实现40
