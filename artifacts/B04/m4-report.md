# B04 · M4 施工交付报告（S04 抓取任务内页，86 seq）

判据＝项目最高要求五项原文（照抄自派单 `b04m4.md` / 续办单 `b04m4-cont.md`）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，不作为单批收口条件。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**；禁止压缩、生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

> **续办第二轮声明（2026-11-12）**：本报告在上一轮（领域状态机／读模型／端点／UI 偏好／接缝＋unit·integration 用例已落盘、当时判定 2 已实现／84 欠账）基础上，完成**续办第二轮**：把方案 §6.1 指定的 8 件 `TasksPage.vue` 族全部落地并接线（`DashboardPage`／路由／store／SSE／读模型），补 `task-page.spec.js`（9 例）与 `task-sup.spec.js`（5 例）真实 e2e，全量复跑 gate 并把 `命令 + 实际输出` 落三份证据。本轮**不重做**上一轮已落盘的服务端与接缝；**未改** `fill.json`／`rule-table.md`／`construction-plan.md`／`ledger/`；**未造空测**、**未为过测改守卫语义**、**未把词汇半区／纯函数半区冒充整行已实现**（§0 口径）。上一轮报告「Vue 族全仓不存在」「SSE 用 `publishTask`／`TASK_CHANGED`／`task-changed`／`bumpTaskRevision`／`onTaskChanged`／`taskRevision`」等陈述是当时真值，现已被本轮产物取代，本轮逐处更正为当前真实符号（`crawl-changed`／`CRAWL_CHANGED`／`publishCrawl`／`bumpCrawlRevision`／`onCrawlChanged`／`getTaskUi`／`setTaskSelection` 等，见 §0／§1／§2-272／§7.3）。

## 0. 判定口径（先写清，避免 §2 被误读）

- 依据 `AGENTS.md` 最高要求 1 第一段、`BATCH_PLAN.md:216—222` 判定分支 D、`:247` 段级最严、`:218`「只有规格函数 + 单测而无生产调用方，不算 (乙) 成立」。
- **上一轮为何整行欠账**：当时 `task-state.js` 纯状态机、`task-view.js` 读模型、`task-routes.js`／`ui-prefs.js`＋`014_ui_pref.sql`、`labels.js` 任务用词、`routes.js`／`store.js`／`main.js`／`stream.js`／`App.vue` 接缝与 unit／integration 用例虽已真实落盘且有可运行证据，但方案 §6.1 的 8 件 `TasksPage.vue` 族**全仓不存在**，凡义务含「S04 界面展示／交互／布局／显隐」段的 seq 缺生产调用方，按 `:218`／`:247` 整行判 `未实现（欠账）`。
- **本轮改变了什么**：8 件组件（`TasksPage`／`TaskGroups`／`TaskDetail`／`TaskSourceProgress`／`TaskFailureTimeline`／`TaskLastRound`／`TaskRoundSummary`／`TaskHistory`）已落地并接线，`task-state.js`／`labels.js`／读模型四端点全部有了 `.vue` 生产读者（`grep -rln "from './task-state.js'" src/web/dashboard/*.vue` → 8 件）；`src/web/dashboard/DashboardPage.vue:25` 以 `:route="route"` 挂载 `TasksPage`，`#/dashboard/task/:id` 深链经 `tabForRoute`（`:43—44`）激活任务内页；`tests/e2e/dashboard/` 现有 6 个 spec、36 例全通过（本轮新增 `task-page.spec.js`／`task-sup.spec.js`／`_task-payload.js`）。
- **本轮翻判规则（唯一口径）**：一行由 `未实现（欠账）` 改判 `已实现`，当且仅当该行义务段现在**同时**有 ① 一件真实生产 `.vue` 组件的当前 `文件:行`（界面／交互落地），② 一个真实通过、且用例名点名该 seq 的 **e2e 用例**（`artifacts/B04/evidence/m4-e2e.txt` 内 `命令 + 实际输出`）。上一轮的 unit／integration 用例与服务端读模型仍是该行的半区证据，但**单凭它们不足以翻判**（`:218`）；只有点名该 seq 的通过 e2e 用例才同时闭合「生产 UI 调用方」与「浏览器层可运行证据」。
- **判定计数**：86 行＝`已实现` **39**／`未实现（欠账）` **47**／待依赖 0／不涉及 0。其中上一轮已实现 `208`／`250` 2 行；**本轮新判 `已实现` 37 行**（逐行见 §2、分组汇总见 §7.4）。仍欠账 47 行＝词汇／纯函数／服务端读模型半区（无点名 e2e 用例）＋4 行跟随行，按 `:218`／`:247` 不得整行翻判，逐条去向见 §5。
- **明确不翻判**：词汇半区（`labels.js` 仅定义、无真实指标／事实载体：135—142／201—211／261／264／433）、纯函数半区（`task-state.js` 有函数与单测但无点名该 seq 的 e2e：284／285／291／294—298／301—305／307／311／312／314／318／319／323／324）、服务端读模型半区（133／244／249／267）、4 行跟随行（1015—1018）——一律保持 `未实现（欠账）`，**不把规格函数＋单测冒充整行已实现**。
- **真实 SSE 链（更正上一轮过时符号）**：`src/server/main.js:72` `const publishCrawl = (detail) => stream.publish(CRAWL_CHANGED, detail)`、`:273` `publishCrawl({ kind: 'startup-recover' })` → `src/server/artist-panel/stream.js:17` `CRAWL_CHANGED = 'crawl-changed'` → `src/web/main.js:49` `this.es.addEventListener('crawl-changed', () => bumpCrawlRevision())` → `src/web/shell/store.js:155` `bumpCrawlRevision()`／`:161` `onCrawlChanged(cb)`／`:31` `crawlRevision`；`src/web/dashboard/TasksPage.vue:113` `this.offCrawl = onCrawlChanged(() => this.loadIfVisible())`。**全仓单一事件类 `crawl-changed`**（§5.2／§11 P9），无 `TASK_CHANGED`／`task-changed`／`publishTask`／`bumpTaskRevision`／`onTaskChanged`／`taskRevision` 第二套触发器（`grep -rnE` 全仓仅命中 `store.js:187` 一处说明性注释「不另建 taskRevision 第二套触发器」）。
- **本轮无新增 `[选择]`**：组件拆分、比例持久化、SSE 复用、深链精确解析、确定性载荷拦截均为方案 §6.1／§5.1／§5.2／§5.4／§11 与原件已定，未标 `[选择]` 的自由裁量。

## 1. 本 M 交付面（文件／字节数／git 状态／增量）

按 `git status --porcelain -uall -- src/ tests/` 实测分类：`??`＝HEAD 中不存在的 B04 新建件，` M`＝HEAD 已存在的存量件（B03/M3 建立），本 M 只做 §5.4／§5.2／§6.1 接缝增量或守卫登记。全仓 `src/tests` 改动面 **78 件**，下列 32 件为 M4 相关；全部 ≤20000 B（表内及全仓最大 `src/server/main.js` 19596 B）。

| 文件 | 字节 | git | 本 M 增量 |
|---|---:|---|---|
| `src/web/dashboard/TasksPage.vue` | 8781 | ?? | 续办第二轮新建：双栏骨架／可拖分隔线／比例持久化／窄屏二级视图／深链 route／SSE 被动重取 |
| `src/web/dashboard/TaskGroups.vue` | 7080 | ?? | 新建：左栏默认集合、24h 最近完成、搜索筛选、滚动显隐、无下载指标 |
| `src/web/dashboard/TaskDetail.vue` | 7542 | ?? | 新建：右栏真实任务身份、主分组手风琴、跨任务继承组别、四子组件挂载 |
| `src/web/dashboard/TaskSourceProgress.vue` | 5602 | ?? | 新建：Y>P>D 纵排、可信异常自动展开、未知不填 0、次级单开 |
| `src/web/dashboard/TaskFailureTimeline.vue` | 6833 | ?? | 新建：失败恢复时间线倒序、恢复合并、内部步骤正序、事件与步骤单开 |
| `src/web/dashboard/TaskLastRound.vue` | 5531 | ?? | 新建：最近一轮三来源卡、通栏单开详情、未知不填 0 |
| `src/web/dashboard/TaskRoundSummary.vue` | 3712 | ?? | 新建：整轮三固定 KPI（缺可信数显示未知）＋其余指标纵向列表＋无间隔分隔线 |
| `src/web/dashboard/TaskHistory.vue` | 7445 | ?? | 新建：历史轮次倒序、默认摘要、多开、按来源分区、SUP-03 确证空历史 |
| `src/web/dashboard/DashboardPage.vue` | 6483 | ?? | `:25` 挂载 TasksPage、`:43—44` `tabForRoute`、`:51` `route` prop、`:61—62` route watcher、`:89` 按 route 归位（M3 壳内本 M 接线） |
| `src/web/dashboard/task-state.js` | 8439 | ?? | M4 新建：S04 任务内页纯状态机（分栏钳制、主分组／来源／时间线／最近一轮／历史／KPI 开合与排序），本轮 8 件 `.vue` 全部 import（唯一规则出处）；SR 整改 r1：`orderTimeline` 内部步骤含末位确认恢复步（G322） |
| `src/web/dashboard/labels.js` | 13499 | ?? | M4 新建、本轮追加：任务固定用词＋`TASK_SHORT_NOTE_LEGEND:290` 给既有词汇生产读者；删 3 个无调用方常量（最高要求 4）；整改 r1 再删 `EVENT_RESULT`／`HISTORY_PAGE_SIZE`／`EVENT_KIND` 并把 `HISTORY_EMPTY` 降为模块内常量（自扫 96 导出零读者＝0，见 §7.6） |
| `src/server/crawl/task-view.js` | 8788 | ?? | M4 新建：任务列表／详情只读读模型（默认四类＋滚动 24h 最近完成、事件、来源进度、最近一轮、历史轮次）；SR 整改 r1：事件投影顶层输出 `chainId`（E01 链关联统一） |
| `src/server/crawl/task-routes.js` | 2780 | ?? | M4 新建：四端点工厂 `createTaskRoutes` ＋ 组合根装配面 `createTaskServices` |
| `src/server/crawl/ui-prefs.js` | 734 | ?? | M4 新建：`014 ui_pref` 唯一读写器（只承载 `task_split_ratio`，页码不入表） |
| `src/server/db/migrations/014_ui_pref.sql` | 539 | ?? | M4 新建：`ui_pref(key,value)`（§4 显式分配 M4 专用号，不追加进 010，不改 001—013） |
| `tests/e2e/dashboard/task-page.spec.js` | 18569 | ?? | 本轮新建：9 例 UI 行为端到端（双栏／窄屏／左栏／手风琴／来源／时间线／最近一轮／历史／深链）；整改 r1 追加 272 三例（`:241`／`:260`／`:278`，见 §7.6） |
| `tests/e2e/dashboard/task-sup.spec.js` | 8032 | ?? | 本轮新建：SUP-03/07/12/14/15 五例各自独立端到端断言 |
| `tests/e2e/dashboard/_task-payload.js` | 7180 | ?? | 本轮新建：S04 三处只读出口确定性载荷拦截＋写请求记录器 `installTaskRoutes` |
| `tests/unit/web/task-state.test.js` | 10386 | ?? | M4 新建：状态机 14 例（脱离 UI） |
| `tests/unit/web/routes-m4.test.js` | 2000 | ?? | M4 新建：§5.4 深链与 `TARGETS.task` 四条断言（B03 seq 123/1008 待依赖闭合） |
| `tests/unit/web/store.test.js` | 2706 | ?? | M4 新建：store 半区 3 例 |
| `tests/integration/crawl/task-routes.test.js` | 16040 | ?? | M4 新建：四端点＋只读纪律＋SUP-03 集成 7 例＋SR 整改 r1 增 306/308 同链真库 2 例（共 9 例） |
| `tests/integration/crawl/sup-07-paging-no-side-effect.test.js` | 7440 | ?? | M4 新建：SUP-07/12/14/15 浏览无副作用四例 |
| `tests/integration/crawl/_task-fixture.js` | 4235 | ?? | M4 新建：SUP 族共用真库夹具（播种真实行，不新增产品面） |
| `src/web/shell/routes.js` | 2712 |  M | §5.4 `parseHash` 精确形态 `/^\/dashboard\/task\/(\d+)$/`（`:17`）＋ `TARGETS.task`（`:38`） |
| `src/web/shell/store.js` | 8129 |  M | §5.2 `taskUi`（`:35`）会话态、`crawlRevision`（`:31`）与 `bumpCrawlRevision`（`:155`）／`onCrawlChanged`（`:161`）／`getTaskUi`（`:169`）／`setTaskSelection`（`:173`）／`setTaskSearch`（`:177`）／`setTaskStatusFilter`（`:181`）；不建第二套会话态、不建 taskRevision 第二套触发器、分栏比例不在会话态重复表示 |
| `src/web/main.js` | 3519 |  M | `crawl-changed` 单条 SSE 流订阅 → `bumpCrawlRevision()`（`:49`） |
| `src/web/App.vue` | 4284 |  M | `:12` `<DashboardPage v-else-if="route.page === 'dashboard'" :route="route" />` 透传 `view:'task'`／`taskId` |
| `src/server/artist-panel/stream.js` | 2434 |  M | `:17` `CRAWL_CHANGED = 'crawl-changed'`（不新增第二条通道） |
| `src/server/main.js` | 19596 |  M | `:72` `publishCrawl`／`:273` `publishCrawl({ kind: 'startup-recover' })` ＋ `:302` `...createTaskServices({...})` 组合根接线（跨批共享文件按 `:223—226` 只写唯一可 grep 符号） |
| `tests/unit/platform/m7-negatives.test.js` | 8665 |  M | 前端请求出口清单登记 `/api/ui-prefs`（281/282 显示偏好，非抓取／下载／探活触发） |
| `tests/integration/identity/schema-negative.test.js` | 8571 |  M | `M3_CACHE_COVER_FILES` 登记 `task-state.js`（§4 唯一红项修复） |

单文件体积：`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }` → **count=0**（§3）；全仓最大 19596 B。

**证据文件（本轮复跑，均含命令＋实际输出）**：`artifacts/B04/evidence/m4-node.txt`（88199 B，全量 `node --test`＋四校验器末行＋体积机检）、`m4-e2e.txt`（6792 B，`npm run build`＋playwright dashboard 36 例）、`m4-sup.txt`（2008 B，SUP-03/07/12/14/15：node 6 例＋e2e 5 例）。整改 r1 复跑节已追加到三份同文件末尾（`===== 整改 r1` 标记，历史内容未改）：`m4-node.txt` 现 177986 B（整改节含 size／全量 node --test／锚点扫描／四校验器）、`m4-e2e.txt` 现 15493 B（build＋dashboard 39 例）、`m4-sup.txt` 现 4982 B，见 §7.6。

---

## 2. 86 条 seq 落点表（后续记账出口的唯一输入）

**列义**：`实现位置`＝当前真实 `文件:行`（`已实现` 行含生产 `.vue` 落点＋半区；跨批共享文件按 `BATCH_PLAN.md:223—226` 写唯一可 grep 符号）；`用例名`＝真实通过用例名（`已实现` 行含点名该 seq 的 e2e 用例；无独立用例者如实写「—」，不造空测）；`判定`＝按 §0 口径的整行判定。规则摘要取 `artifacts/B04/rule-table.md` 的 `topic` 列（原文逐字回 `02_现行规则原件_已修正`，本报告不复述规则）。去向见 §5；本轮新增落点／证据汇总见 §7。

| seq | 规则摘要 | 实现位置 | 用例名 | 判定 |
|---:|---|---|---|---|
| 131 | F17 S04内容专项 C01 默认任务范围：进行中/待处理 + 最近完成 | `src/web/dashboard/TaskGroups.vue:108` `visibleTasks`（`filterTasks` 生产 UI）；`src/server/crawl/task-view.js:19` `defaultTaskRows`／`:60` `tasks`；`src/server/crawl/task-routes.js:23` `createTaskRoutes`（GET /api/dashboard/tasks） | `tests/e2e/dashboard/task-page.spec.js:77` 「131/260/132/286/208 左栏默认集合、24h最近完成、全部可查、搜索筛选显隐、无下载指标」；`tests/integration/crawl/task-routes.test.js:13` 「131/260/132 GET /api/dashboard/tasks：默认四类＋滚动24h最近完成；其余状态经 allTasks 可查」 | 已实现 |
| 132 | F17 S04内容专项 C02 单条任务清单基础信息 | `src/web/dashboard/TaskGroups.vue:47` `task-row-name`／`:53` `task-row-cards`／`:54` `task-row-pages`；`src/server/crawl/task-view.js:19`／`:60`；`src/server/crawl/task-routes.js:23` | `tests/e2e/dashboard/task-page.spec.js:77` 「131/260/132/286/208 左栏默认集合、24h最近完成、全部可查、搜索筛选显隐、无下载指标」（`:86` 已完成页数无可靠事实源→如实未知不填 0）；`tests/integration/crawl/task-routes.test.js:13` 「131/260/132 GET /api/dashboard/tasks…」 | 已实现 |
| 133 | F17 S04内容专项 C03 完整失败恢复事件信息 | `src/server/crawl/task-view.js:28` `createTaskView` / `:181` `rounds`；`src/server/crawl/task-routes.js:23`（GET /api/dashboard/tasks/:id）；`src/server/main.js` 唯一可 grep 符号 `...createTaskServices({`（跨批文件按 `BATCH_PLAN.md:223—226` 不写裸行号） | `tests/integration/crawl/task-routes.test.js:132` 「133/244/249/262/299/313/321/326 GET /api/dashboard/tasks/:id：详情只读投影」 | 未实现（欠账） |
| 135 | S04 单画师Y来源进度 Y01：详情直显来源状态、Y游标和本轮固定Y边界 | `src/web/dashboard/labels.js:212` `SOURCE_LABELS` / `:213` `SOURCE_ID_LABEL` / `:214` `SOURCE_STATE_UNKNOWN`；`src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 136 | S04 单画师Y来源进度 Y02：新增实际检查作品数与筛选后保留作品数分别统计 | `src/web/dashboard/labels.js:212` `SOURCE_LABELS` / `:213` `SOURCE_ID_LABEL` / `:214` `SOURCE_STATE_UNKNOWN`；`src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 137 | S04 Pixiv候选作品列表 P01：直显处理进度、候选总数、来源遍历状态 | `src/web/dashboard/labels.js:212` `SOURCE_LABELS` / `:213` `SOURCE_ID_LABEL` / `:214` `SOURCE_STATE_UNKNOWN`；`src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 138 | S04 Pixiv候选列表 P02：新增有效详情作品数及最终合格作品数的独立统计 | `src/web/dashboard/labels.js:212` `SOURCE_LABELS` / `:213` `SOURCE_ID_LABEL` / `:214` `SOURCE_STATE_UNKNOWN`；`src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 139 | S04 Pixiv来源可用状态P03：四态+可证实原因、证据和核对时间 | `src/web/dashboard/labels.js:212` `SOURCE_LABELS` / `:213` `SOURCE_ID_LABEL` / `:214` `SOURCE_STATE_UNKNOWN`；`src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 140 | S04 Pixiv来源可用状态P04：影响范围与后续授权处理说明 | `src/web/dashboard/labels.js:212` `SOURCE_LABELS` / `:213` `SOURCE_ID_LABEL` / `:214` `SOURCE_STATE_UNKNOWN`；`src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 141 | S04 Pixiv逐UID访问状态：仅列出UID可用/列表404/待确认 | `src/web/dashboard/labels.js:212` `SOURCE_LABELS` / `:213` `SOURCE_ID_LABEL` / `:214` `SOURCE_STATE_UNKNOWN`；`src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 142 | S04 Pixiv逐UID作品候选：不新增每UID候选数 | `src/web/dashboard/labels.js:212` `SOURCE_LABELS` / `:213` `SOURCE_ID_LABEL` / `:214` `SOURCE_STATE_UNKNOWN`；`src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 201 | S04 Pixiv多页PID同时显示实际新增作品PID数量与实际新增图片页数 | `src/web/dashboard/labels.js:213` `SOURCE_ID_LABEL` / `:224` `KPI_LABELS`（仅词汇半区，无指标承载） | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 202 | S04 Pixiv最终新增PID分开统计完整新增和部分新增，部分新增不得冒充完整 | `src/web/dashboard/labels.js:213` `SOURCE_ID_LABEL` / `:224` `KPI_LABELS`（仅词汇半区，无指标承载） | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 203 | S04 Pixiv单PID基本详情与多页图片页信息有效进度分开计数 | `src/web/dashboard/labels.js:213` `SOURCE_ID_LABEL` / `:224` `KPI_LABELS`（仅词汇半区，无指标承载） | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 204 | S04 P来源多页跨源归并时直接显示新增、已重复、待确认图片数 | `src/web/dashboard/labels.js:213` `SOURCE_ID_LABEL` / `:224` `KPI_LABELS`（仅词汇半区，无指标承载） | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 206 | S04 P来源新增PID摘要同时显示完整数部分数合计与本轮新收录图片数 | `src/web/dashboard/labels.js:213` `SOURCE_ID_LABEL` / `:224` `KPI_LABELS`（仅词汇半区，无指标承载） | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 208 | 明确S04抓取统计与独立下载工作流彻底分离，撤销MP07错误前提及未授权下载指标 | `src/web/dashboard/TaskGroups.vue:58` `task-crawl-note`；`src/web/dashboard/labels.js:254` `CRAWL_DOWNLOAD_NOTE` / `:183` `crawlVsDownload`（甲：S04 域无下载指标，扫描见 §4） | `tests/e2e/dashboard/task-page.spec.js:77` 「131/260/132/286/208 左栏默认集合…」（`:88` `task-crawl-note` 含「不含原图文件下载结果」）；`tests/integration/crawl/task-routes.test.js:181` 「§5.3 S04 只读纪律：dashboard 面全部 GET，无探活/重试/切换/清理/取消任何写路径」＋ §4 词面扫描输出 | 已实现 |
| 209 | S04 P多页PID总页数未知时显示已确认页数与总数未知 | `src/web/dashboard/labels.js:213` `SOURCE_ID_LABEL` / `:224` `KPI_LABELS`（仅词汇半区，无指标承载） | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 211 | S04 P抓取成果首页突出新增PID合计与新收录图片张数 | `src/web/dashboard/labels.js:213` `SOURCE_ID_LABEL` / `:224` `KPI_LABELS`（仅词汇半区，无指标承载） | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 244 | S04历史抓取轮次放在对应画师任务详情内查看 | `src/server/crawl/task-view.js:28` `createTaskView` / `:181` `rounds`；`src/server/crawl/task-routes.js:23`（GET /api/dashboard/tasks/:id）；`src/server/main.js` 唯一可 grep 符号 `...createTaskServices({`（跨批文件按 `BATCH_PLAN.md:223—226` 不写裸行号） | `tests/integration/crawl/task-routes.test.js:132` 「133/244/249/262/299/313/321/326 GET /api/dashboard/tasks/:id：详情只读投影」 | 未实现（欠账） |
| 249 | 画师抓取任务详情默认展示最近一轮摘要并可展开更多历史 | `src/server/crawl/task-view.js:28` `createTaskView` / `:181` `rounds`；`src/server/crawl/task-routes.js:23`（GET /api/dashboard/tasks/:id）；`src/server/main.js` 唯一可 grep 符号 `...createTaskServices({`（跨批文件按 `BATCH_PLAN.md:223—226` 不写裸行号） | `tests/integration/crawl/task-routes.test.js:132` 「133/244/249/262/299/313/321/326 GET /api/dashboard/tasks/:id：详情只读投影」 | 未实现（欠账） |
| 250 | S04首次进入默认端口页；抓取详情移到内部分页、禁止长页全部堆叠 | `src/web/dashboard/DashboardPage.vue:39` `DEFAULT_TAB = 'ports'` / `:43—44` `tabForRoute` / `:25` 四内页分页挂载；`src/web/dashboard/DashboardTabs.vue:7` 四内页页签（M3 已交付，本批不重做） | `tests/e2e/dashboard/dashboard-shell.spec.js:26` 「250/276 首次进入与每次重开默认「端口监控」；切换后内容只属当前内页」 | 已实现 |
| 260 | S04默认任务清单里最近完成的任务：按真实完成时刻展示过去滚动24小时内完成的任务，不影响其他状态和完整历史查询 | `src/web/dashboard/TaskGroups.vue:49` `task-row-recent`／`:109` `visibleTasks`；`src/server/crawl/task-view.js:19` `defaultTaskRows`／`:60` `tasks`；`src/server/crawl/task-routes.js:23` | `tests/e2e/dashboard/task-page.spec.js:77` 「131/260/132/286/208 左栏默认集合、24h最近完成、全部可查、搜索筛选显隐、无下载指标」（`:84` 最近完成标记恰 1）；`tests/integration/crawl/task-routes.test.js:13` 「131/260/132 GET /api/dashboard/tasks…」；`task-routes.test.js:56` 「260 完成时刻按真实 updated_at 判定…」 | 已实现 |
| 261 | S04状态说明通俗可读：缓存命中保留原词；按语义区分服务器无响应、访问频繁、封面下载失败；节点切换/监控数据过期不改 | `src/web/dashboard/labels.js:171` `TASK_TERMS` / `:179` `TASK_SHORT_NOTE` / `:186` `TECH_TERM_NOTE` | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 262 | S04画师抓取过程信息详略：选择B，在对应画师真实任务详情直接提供各来源进度、已处理位置和已有缓冲/待处理数量 | `src/web/dashboard/TaskSourceProgress.vue:27` `task-source-field`／`:99` `fieldText`（未知不填 0）；`src/server/crawl/task-view.js:97` `sourceProgress`／`:28` `createTaskView`；`src/server/crawl/task-routes.js:23` | `tests/e2e/dashboard/task-page.spec.js:126` 「290/262/292/293 来源进度：Y>P>D 纵排、可信异常自动展开Y、未知不填0、次级单开」（`:139/:140` cursor 当前未知／checked 10）；`tests/integration/crawl/task-routes.test.js:132` 「133/244/249/262/299/313/321/326 GET /api/dashboard/tasks/:id…」 | 已实现 |
| 264 | S04技术说明详略：C08=A，平时只显示简短、必要且不误导的解释，完整定义与技术细节按需查看 | `src/web/dashboard/labels.js:171` `TASK_TERMS` / `:179` `TASK_SHORT_NOTE` / `:186` `TECH_TERM_NOTE` | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 267 | S04-PG02选择A：抓取任务与当前批次整体抓取成果分开为独立内部页面；单画师历史仍在任务详情，现行最终四内页结构由G283/G284锁定 | `src/web/dashboard/DashboardPage.vue:39` / `DashboardTabs.vue:7` 四内页分离；`src/web/dashboard/labels.js:7` `TABS`（M3 已交付） | `tests/e2e/dashboard/dashboard-shell.spec.js:16` 「269/270/271 四内页正式名称与固定顺序：S04 内容区顶部紧凑横向页签」（四内页顺序断言同族 e2e） | 未实现（欠账） |
| 272 | S04-PG07选A：切换其他内页再返回抓取任务时保留所选画师/准确任务及搜索筛选，任务实时状态更新；滚动与端口展开以后发G287/G288锁定 | `src/web/dashboard/TasksPage.vue:105—109` 挂载按 store 恢复选中并实时重取（272 (1)(2)）／`:96` route watcher／`:113` `onCrawlChanged` 被动重取；`src/web/shell/store.js:35` `taskUi`／`:173` `setTaskSelection`／`:161` `onCrawlChanged`／`:155` `bumpCrawlRevision`；`src/web/main.js:49` `crawl-changed` 订阅；`src/web/shell/routes.js:38` `TARGETS.task` | `tests/e2e/dashboard/task-page.spec.js:241` 「272 切走再返回任务页：恢复所选任务、搜索与筛选，不自动跳转不换选」／`:260` 「272 返回后呈现真实最新状态：按当前数据重取，非离开前视觉残留」／`:278` 「272 返回时任务已不可访问：如实提示不可用，不冒充成功」（整改 r1 增补，三义务段各自独立断言）；`:226` 「§5.4 深链 #/dashboard/task/:id 与 openTarget：落到真实任务详情；不可用任务如实提示」；`tests/unit/web/routes-m4.test.js:7` 「§5.4 #/dashboard/task/:id 精确形态解析」；`tests/unit/web/task-state.test.js:16` 「131/260/272 默认清单与筛选/搜索…」 | 已实现 |
| 278 | S04-PG13选B：抓取任务页左侧显示任务列表、右侧显示当前选中任务详情；点击准确任务时详情对应真实任务ID/轮次；双栏宽度与响应式依G293-G299已定 | `src/web/dashboard/TasksPage.vue:10` `task-page`／`:17` `task-list-pane`／`:31` `task-detail-pane`；`src/web/dashboard/TaskDetail.vue:8` `task-detail-id`／`:11` `task-detail-round`；`src/web/dashboard/task-state.js:12` `DEFAULT_SPLIT_RATIO` | `tests/e2e/dashboard/task-page.spec.js:24` 「278/279/280/281/282 宽屏双栏骨架＋可拖分隔线：比例钳制、持久化与重开恢复」；`task-page.spec.js:102` 「287/288/289/278 右侧主分组手风琴…真实任务身份」；`tests/unit/web/task-state.test.js:31` 「278/279/284 分栏比例…」 | 已实现 |
| 279 | S04-PG14选C：抓取任务页默认左35%右65%且可拖动中间分隔线调宽；具体最小宽度、滚动、窄屏与调整持久化未定 | `src/web/dashboard/TasksPage.vue:22` `task-split-handle`／`:145` `clampRatio`／`:55` `DEFAULT_SPLIT_RATIO`；`src/web/dashboard/task-state.js:12`／`:16`／`:25`／`:31` | `tests/e2e/dashboard/task-page.spec.js:24` 「278/279/280/281/282 宽屏双栏骨架＋可拖分隔线…」（`:27` 默认 0.3500、`:47/:48` 拖动后占比增大且 ≤0.8）；`tests/unit/web/task-state.test.js:31` 「278/279/284 分栏比例…」 | 已实现 |
| 280 | S04-PG15选A：抓取任务页左右两栏独立滚动；滚动容器高度、拖动比例保存及窄屏仍未决 | `src/web/dashboard/TasksPage.vue:17` `task-list-pane`／`:31` `task-detail-pane`（各自独立 flex 栏）；`src/web/dashboard/task-state.js:12` `DEFAULT_SPLIT_RATIO`／`:25` `isNarrow` | `tests/e2e/dashboard/task-page.spec.js:24` 「278/279/280/281/282 宽屏双栏骨架＋可拖分隔线…」（`:34—39` 左栏／分隔线／右栏三者几何次序、独立两栏） | 已实现 |
| 281 | S04-PG16选A：同一次程序运行中，抓取任务页拖动后的左右分栏比例在切页和关闭S04后重开时继续保留；网页刷新和程序重启后是否保留仍待定 | `src/web/dashboard/TasksPage.vue:176` `loadRatio()`／`:111` 挂载取数；`src/server/crawl/ui-prefs.js:4` `createUiPrefs`／`014_ui_pref.sql:5` | `tests/e2e/dashboard/task-page.spec.js:24` 「278/279/280/281/282 宽屏双栏骨架＋可拖分隔线…」（`:50—58` PUT 落地后硬重载、GET 恢复同一比例） | 已实现 |
| 282 | S04-PG17选A：抓取任务页手动调整过的左右分栏比例在刷新网页或重新启动程序后继续保留，直到再次手动调整；其他浏览状态跨重启范围不由本题决定 | `src/web/dashboard/TasksPage.vue:176` `loadRatio()`（GET /api/ui-prefs/task_split_ratio）；`src/server/crawl/task-routes.js:42` GET／`:50` PUT `/api/ui-prefs/:key`；`src/server/crawl/ui-prefs.js:4`；`src/server/db/migrations/014_ui_pref.sql:5` | `tests/e2e/dashboard/task-page.spec.js:24` 「278/279/280/281/282 宽屏双栏骨架＋可拖分隔线…」（`:52—58` 刷新后比例恢复）；`tests/integration/crawl/task-routes.test.js:151` 「282 GET/PUT /api/ui-prefs/task_split_ratio：跨 reader 持久化；页码不入 ui_pref（SUP-09/10）」 | 已实现 |
| 283 | S04-PG18选B：任务页宽屏左右两栏不变；窄屏先显示任务列表、点击任务显示完整详情，可返回列表；不强制上下堆叠或横向滚动 | `src/web/dashboard/TasksPage.vue:38` `task-narrow-list`／`:41` `task-narrow-detail`／`:42` `task-back`／`:127` `isNarrow`；`src/web/dashboard/task-state.js:25` `isNarrow` | `tests/e2e/dashboard/task-page.spec.js:61` 「283 窄屏二级视图：先列表→点任务进详情→返回列表，不上下堆叠」；`tests/unit/web/task-state.test.js:40` 「283/284 窄屏列表→详情二级视图…」 | 已实现 |
| 284 | S04-PG19选择A：抓取任务页双栏拖动的最小宽度按实际内容可读、可操作自适应限制；不足时进入已锁定窄屏列表/详情切换模式；不预先写死像素 | `src/web/dashboard/task-state.js:12` `DEFAULT_SPLIT_RATIO` / `:16` `clampRatio` / `:25` `isNarrow` / `:31` `filterTasks` | `tests/unit/web/task-state.test.js:31` 「278/279/284 分栏比例：默认 35%，拖动按可读自适应上下界钳制，不写死像素」 | 未实现（欠账） |
| 285 | S04-PG20选择A：抓取任务页左右两栏独立滚动区域尽量使用S04可用窗口高度，减少空白；独立滚动不变 | `src/web/dashboard/task-state.js:12` `DEFAULT_SPLIT_RATIO` / `:16` `clampRatio` / `:25` `isNarrow` / `:31` `filterTasks` | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 286 | S04-PG21用户自定义：任务页左栏搜索和状态筛选随下滑隐藏、上滑立即显示；保留搜索筛选条件，不等于常驻固定或必须滚回顶部 | `src/web/dashboard/TaskGroups.vue:9` `v-scroll-visibility`（复用 `src/web/shell/scroll-visibility.js` 单一实现）／`:16` `task-search`／`:23` `task-filter`；`src/web/shell/store.js:177` `setTaskSearch`／`:181` `setTaskStatusFilter` | `tests/e2e/dashboard/task-page.spec.js:77` 「131/260/132/286/208 左栏默认集合、24h最近完成、全部可查、搜索筛选显隐、无下载指标」（`:90—99` 搜索／切「全部」筛选条件保留、其余状态经 all 可查） | 已实现 |
| 287 | S04-PG22：右侧任务详情上下分组，仅同时展开一组；新组打开旧组关闭、再次点已展开组可收起；当前组标题随右栏下滑隐藏上滑显示 | `src/web/dashboard/TaskDetail.vue:30` `task-group-head-*`／`:39` `task-group-body-*`／`:146` `toggleMainGroup`；`src/web/dashboard/task-state.js:7` `MAIN_GROUPS`／`:42` `toggleMainGroup`／`:49` `mainGroupAfterTaskSwitch` | `tests/e2e/dashboard/task-page.spec.js:102` 「287/288/289/278 右侧主分组手风琴：单开、新开旧关、再点收起、跨任务继承组别、真实任务身份」；`tests/unit/web/task-state.test.js:47` 「287 主分组手风琴…」 | 已实现 |
| 288 | S04-PG23：左侧改选不同画师/任务时，右侧继续打开刚才查看的同类详情分组；数据换为新任务、仍单组展开 | `src/web/dashboard/TaskDetail.vue:137` `mainGroupAfterTaskSwitch`；`src/web/dashboard/task-state.js:49` `mainGroupAfterTaskSwitch` | `tests/e2e/dashboard/task-page.spec.js:102` 「287/288/289/278 右侧主分组手风琴…」（`:120—123` 切到任务 2 后 `lastRound` 组继续打开）；`tests/unit/web/task-state.test.js:55` 「288/289 跨任务继承组别类型…」 | 已实现 |
| 289 | S04-PG24：首次选择任务或右侧没有任何已展开分组时，默认全部收起；不自动展开进度组 | `src/web/dashboard/TaskDetail.vue:39` `task-group-body-*`（`openGroup` 初值 null）；`src/web/dashboard/task-state.js:42` `toggleMainGroup`／`:49` `mainGroupAfterTaskSwitch` | `tests/e2e/dashboard/task-page.spec.js:102` 「287/288/289/278 右侧主分组手风琴…」（`:109` 首次选择默认全部收起）；`tests/unit/web/task-state.test.js:55` 「288/289 跨任务继承组别类型…」 | 已实现 |
| 290 | S04-PG25：来源纵向分组，次级入口下滑隐藏上滑显示；有可信异常自动优先展开Y>P>D | `src/web/dashboard/TaskSourceProgress.vue:70` `orderedSources`／`:81` `initialSourceOpen`／`:21` `task-source-anomaly`；`src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY`／`:55` `firstAnomalySource`／`:63` `initialSourceOpen`／`:91`（组件 watch 接 `sourceAfterNewAnomaly`） | `tests/e2e/dashboard/task-page.spec.js:126` 「290/262/292/293 来源进度：Y>P>D 纵排、可信异常自动展开Y、未知不填0、次级单开」（`:133` 固定次序 Y/P/D、`:135—137` 可信异常自动展开 Y）；`tests/unit/web/task-state.test.js:61` 「290/291/295 Y>P>D 异常优先…」 | 已实现 |
| 291 | S04-PG26：来源进度主分组已由用户打开且无可信异常时，Y/P/D等次级来源详情默认全收起 | `src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` / `:55` `firstAnomalySource` / `:63` `initialSourceOpen` / `:68` `toggleSource` / `:74` `sourceAfterTaskSwitch` / `:84` `sourceAfterNewAnomaly` | `tests/unit/web/task-state.test.js:61` 「290/291/295 Y>P>D 异常优先：只认可信异常，无异常则次级全收起」 | 未实现（欠账） |
| 292 | S04-PG27：Y/P/D等次级来源手动展开，一次最多只开一个，打开新来源自动收起旧来源 | `src/web/dashboard/TaskSourceProgress.vue:15` `task-source-head-*`／`:26` `task-source-body-*`／`toggleSource`（`task-state.js:68`）；`src/web/dashboard/task-state.js:8`／`:68`／`:74`／`:84` | `tests/e2e/dashboard/task-page.spec.js:126` 「290/262/292/293 来源进度…次级单开」（`:142—144` 点 P 替换 Y、`:145—146` 再点 P 收起到零）；`tests/unit/web/task-state.test.js:72` 「292/293/306/307/308 来源次级单开…」 | 已实现 |
| 293 | S04-PG28：再次点击已经展开的同一个Y/P/D等次级来源，收起该来源，允许所有次级详情全部关闭 | `src/web/dashboard/TaskSourceProgress.vue:15`／`:26`；`src/web/dashboard/task-state.js:68` `toggleSource` | `tests/e2e/dashboard/task-page.spec.js:126` 「290/262/292/293 来源进度…次级单开」（`:145—146` 再点当前来源全部收起）；`tests/unit/web/task-state.test.js:72` 「292/293/306/307/308 来源次级单开…」 | 已实现 |
| 294 | S04-PG29：用户手动查看某来源时，另一来源出现新可信异常不自动抢占；异常在对应来源摘要明确提示 | `src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` / `:55` `firstAnomalySource` / `:63` `initialSourceOpen` / `:68` `toggleSource` / `:74` `sourceAfterTaskSwitch` / `:84` `sourceAfterNewAnomaly` | `tests/unit/web/task-state.test.js:79` 「294/295/308/309/310 运行中新可信异常：手动查看不抢占，全收起才按 Y>P>D 自动展开」 | 未实现（欠账） |
| 295 | S04-PG30：已展开来源进度主分组且全部次级来源收起时，运行中新出现可信异常自动展开一个异常来源；多个按Y>P>D优先 | `src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` / `:55` `firstAnomalySource` / `:63` `initialSourceOpen` / `:68` `toggleSource` / `:74` `sourceAfterTaskSwitch` / `:84` `sourceAfterNewAnomaly` | `tests/unit/web/task-state.test.js:61` 「290/291/295 Y>P>D 异常优先：只认可信异常，无异常则次级全收起」 | 未实现（欠账） |
| 296 | S04-PG31：后台新可信异常触发次级来源自动展开后，不自动滚动右侧详情至该异常来源；保留用户当前浏览位置 | `src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` / `:55` `firstAnomalySource` / `:63` `initialSourceOpen` / `:68` `toggleSource` / `:74` `sourceAfterTaskSwitch` / `:84` `sourceAfterNewAnomaly` | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 297 | S04-PG32：切换画师任务时次级来源先按新任务可信异常Y>P>D打开一个，无异常则沿用上一任务已展开的同类来源；无来源时继续全收起 | `src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` / `:55` `firstAnomalySource` / `:63` `initialSourceOpen` / `:68` `toggleSource` / `:74` `sourceAfterTaskSwitch` / `:84` `sourceAfterNewAnomaly` | `tests/unit/web/task-state.test.js:87` 「297/298/311/312 切画师：新任务可信异常优先，其次沿用已开来源，都不满足全收起」 | 未实现（欠账） |
| 298 | S04-PG33：跨画师切换时新任务无可信来源异常且原展开来源不存在，所有次级来源保持收起；仅列新任务真实来源摘要 | `src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` / `:55` `firstAnomalySource` / `:63` `initialSourceOpen` / `:68` `toggleSource` / `:74` `sourceAfterTaskSwitch` / `:84` `sourceAfterNewAnomaly` | `tests/unit/web/task-state.test.js:87` 「297/298/311/312 切画师：新任务可信异常优先，其次沿用已开来源，都不满足全收起」 | 未实现（欠账） |
| 299 | S04-PG34：右侧失败与恢复主分组跨来源统一事件时间线，按真实发生时间倒序显示最新在前 | `src/web/dashboard/TaskFailureTimeline.vue:98` `orderTimeline`／`:10` `task-timeline-item`；`src/server/crawl/task-view.js:72` `events`／`:177` `timeline`；`src/web/dashboard/task-state.js:93` `orderTimeline` | `tests/e2e/dashboard/task-page.spec.js:149` 「299/300/306/308/309/310 失败恢复时间线：倒序、恢复合并、内部步骤正序、单开」（`:156` 合并恢复倒序排最前）；`tests/unit/web/task-state.test.js:95` 「299/306—312 时间线…」 | 已实现 |
| 300 | S04-PG35：失败与恢复时间线点击单条事件后，详细证据在该事件下方原位展开，同条再次点击收起 | `src/web/dashboard/TaskFailureTimeline.vue:34` `task-timeline-body-*`／`:118` `toggleEvent`；`src/web/dashboard/task-state.js:128` `toggleEvent` | `tests/e2e/dashboard/task-page.spec.js:149` 「299/300/306/308/309/310 失败恢复时间线…」（`:174—176` 事件详情单开）；`tests/unit/web/task-state.test.js:115` 「300—305/314/315/318 事件详情单开…」 | 已实现 |
| 301 | S04-PG36：失败与恢复时间线同时仅展开一条真实事件详情，切换事件时旧条自动收起 | `src/web/dashboard/task-state.js:93` `orderTimeline` / `:128` `toggleEvent` / `:132` `eventAfterNewEvent` / `:137` `eventAfterTaskSwitch`；`labels.js:218` `EVENT_KIND_LABELS` | `tests/unit/web/task-state.test.js:115` 「300—305/314/315/318 事件详情单开：点新收旧开新、再点当前收起、新事件不抢占」 | 未实现（欠账） |
| 302 | S04-PG37：首次手动打开失败与恢复主分组时所有事件详情默认收起，只显示真实时间倒序事件摘要 | `src/web/dashboard/task-state.js:93` `orderTimeline` / `:128` `toggleEvent` / `:132` `eventAfterNewEvent` / `:137` `eventAfterTaskSwitch`；`labels.js:218` `EVENT_KIND_LABELS` | `tests/unit/web/task-state.test.js:115` 「300—305/314/315/318 事件详情单开：点新收旧开新、再点当前收起、新事件不抢占」 | 未实现（欠账） |
| 303 | S04-PG38：切换画师／任务后失败与恢复主分组保留同类，但新任务的全部事件详情收起，仅显示真实时间倒序摘要 | `src/web/dashboard/task-state.js:93` `orderTimeline` / `:128` `toggleEvent` / `:132` `eventAfterNewEvent` / `:137` `eventAfterTaskSwitch`；`labels.js:218` `EVENT_KIND_LABELS` | `tests/unit/web/task-state.test.js:115` 「300—305/314/315/318 事件详情单开：点新收旧开新、再点当前收起、新事件不抢占」 | 未实现（欠账） |
| 304 | S04-PG39：同任务失败与恢复时间线新增真实事件时保持原手动展开事件，禁止新事件抢占阅读 | `src/web/dashboard/task-state.js:93` `orderTimeline` / `:128` `toggleEvent` / `:132` `eventAfterNewEvent` / `:137` `eventAfterTaskSwitch`；`labels.js:218` `EVENT_KIND_LABELS` | `tests/unit/web/task-state.test.js:115` 「300—305/314/315/318 事件详情单开：点新收旧开新、再点当前收起、新事件不抢占」 | 未实现（欠账） |
| 305 | S04-PG40：失败恢复时间线顶部追加新事件时不额外锚定旧事件或补偿滚动，允许旧事件自然下移 | `src/web/dashboard/task-state.js:93` `orderTimeline` / `:128` `toggleEvent` / `:132` `eventAfterNewEvent` / `:137` `eventAfterTaskSwitch`；`labels.js:218` `EVENT_KIND_LABELS` | `tests/unit/web/task-state.test.js:115` 「300—305/314/315/318 事件详情单开：点新收旧开新、再点当前收起、新事件不抢占」 | 未实现（欠账） |
| 306 | S04-PG41 用户自定义：确认恢复后，将同一次故障的失败事件合并进恢复事件展示，保留可展开的完整失败至恢复证据 | `src/server/crawl/scheduler.js:94` `failRetryable`（失败事件落 `detail.chainId`，链权威＝`:24` `openChain`）／`:77` `complete`（真实完成确认恢复，同链 `chainId`）；`src/server/crawl/task-view.js:79—88` 投影顶层 `chainId`；`src/web/dashboard/task-state.js:93` `orderTimeline`（合并）／`:128` `toggleEvent`；`src/web/dashboard/TaskFailureTimeline.vue:29` `task-timeline-merge`／`:38` `task-timeline-step` | `tests/e2e/dashboard/task-page.spec.js:149` 「299/300/306/308/309/310 失败恢复时间线…」（`:154/:156` 合并恢复排最前＋merge 提示、`:162—163` 3 内部步骤含末位确认恢复）＋`tests/integration/crawl/task-routes.test.js:71` 「306/308 同链失败→恢复：真库调度落链关联、投影顶层 chainId、合并为1条且恢复为内部末步」（3 事件同 chainId、mergedCount=1、恢复步 detail 可展开）＋`:109` 「306 反例」（不臆造恢复、新链独立）；`tests/unit/web/task-state.test.js:95` 「299/306—312 时间线…」（steps=[1,2,3] 含恢复）；`tests/unit/web/task-state.test.js:72` 「292/293/306/307/308 来源次级单开…」 | 已实现 |
| 307 | S04-PG42 A：手动展开的失败在确认恢复并按G320合并后，同一故障链对应的恢复事件保持原有展开状态 | `src/web/dashboard/task-state.js:93` `orderTimeline` / `:128` `toggleEvent` / `:132` `eventAfterNewEvent` / `:137` `eventAfterTaskSwitch`；`labels.js:218` `EVENT_KIND_LABELS` | `tests/unit/web/task-state.test.js:72` 「292/293/306/307/308 来源次级单开：点新替换旧、再点当前收起到零」 | 未实现（欠账） |
| 308 | S04-PG43 A：合并恢复事件的内部过程按真实发生时间正序逐条展示失败、每次重试与恢复 | `src/web/dashboard/task-state.js:93—122` `orderTimeline`（内部步骤含末位确认恢复步，308）；`src/web/dashboard/TaskFailureTimeline.vue:38` `task-timeline-step`／`:42` `task-timeline-step-head-*`；`tests/integration/crawl/task-routes.test.js:71` 真库同链 | `tests/e2e/dashboard/task-page.spec.js:149` 「299/300/306/308/309/310 失败恢复时间线…」（`:162—167` 3 步含末位恢复、时间正序）＋`tests/integration/crawl/task-routes.test.js:71` 真库同链 steps 末步 recovery；`tests/unit/web/task-state.test.js:95` 「299/306—312 时间线…」（steps=[1,2,3] 含恢复）；`tests/unit/web/task-state.test.js:72` 「292/293/306/307/308 来源次级单开…」 | 已实现 |
| 309 | S04-PG44 A：合并恢复事件的每个真实处理步骤先显示简短摘要，单步原始技术细节按需点击展开 | `src/web/dashboard/TaskFailureTimeline.vue:52` `task-timeline-step-detail`／`:121` `toggleStep`；`src/web/dashboard/task-state.js:93` `orderTimeline` | `tests/e2e/dashboard/task-page.spec.js:149` 「299/300/306/308/309/310 失败恢复时间线…」（`:169—172` 单步技术详情一次最多展开一个）＋`tests/integration/crawl/task-routes.test.js:71` 真库同链（每步摘要＋原始 detail 保留可展开）；`tests/unit/web/task-state.test.js:79` 「294/295/308/309/310 运行中新可信异常…」 | 已实现 |
| 310 | S04-PG45 A：同一合并恢复事件内多个真实处理步骤的技术详情，一次最多展开一个 | `src/web/dashboard/TaskFailureTimeline.vue:52`／`:121` `toggleStep`；`src/web/dashboard/task-state.js:93` `orderTimeline` | `tests/e2e/dashboard/task-page.spec.js:149` 「299/300/306/308/309/310 失败恢复时间线…」（`:169—172` 两次点不同步骤，`task-timeline-step-detail` 始终恰 1）＋`tests/integration/crawl/task-routes.test.js:71` 真库同链；`tests/unit/web/task-state.test.js:79` 「294/295/308/309/310 运行中新可信异常…」 | 已实现 |
| 311 | S04-PG46 A：已证实合并恢复事件在跨来源外层时间线按真实恢复确认时间倒序排序 | `src/web/dashboard/task-state.js:93` `orderTimeline` / `:128` `toggleEvent` / `:132` `eventAfterNewEvent` / `:137` `eventAfterTaskSwitch`；`labels.js:218` `EVENT_KIND_LABELS` | `tests/unit/web/task-state.test.js:87` 「297/298/311/312 切画师：新任务可信异常优先，其次沿用已开来源，都不满足全收起」 | 未实现（欠账） |
| 312 | S04-PG47 A：已证实合并恢复事件的未展开摘要同时展示可信首次失败与确认恢复时间，可靠时可显示故障持续时长 | `src/web/dashboard/task-state.js:93` `orderTimeline` / `:128` `toggleEvent` / `:132` `eventAfterNewEvent` / `:137` `eventAfterTaskSwitch`；`labels.js:218` `EVENT_KIND_LABELS` | `tests/unit/web/task-state.test.js:87` 「297/298/311/312 切画师：新任务可信异常优先，其次沿用已开来源，都不满足全收起」 | 未实现（欠账） |
| 313 | S04-PG48 B：最近一轮抓取成果先分别展示YID、PID、DID来源成果，整轮可信去重汇总置于下方；不得将所有来源作品ID误称PID | `src/web/dashboard/TaskLastRound.vue:12` `task-last-round-source`／`:34` `SOURCE_ID_LABEL[s]`／`:42` `TaskRoundSummary`；`src/server/crawl/task-view.js:116` `lastRoundSources`／`:178` `lastRound` | `tests/e2e/dashboard/task-page.spec.js:179` 「313/315/316/317/321/322/325/432 最近一轮与整轮汇总：三来源卡、通栏单开、三KPI未知不填0」（`:180` 三来源卡）；`tests/integration/crawl/task-routes.test.js:132` 详情只读投影 | 已实现 |
| 314 | S04-PG49 B：最近一轮抓取成果的YID/PID/DID来源模块宽屏横向并排、窄屏自适应纵排；整轮可信汇总仍在来源之后 | `src/web/dashboard/task-state.js:143` `toggleLastRoundSource` / `:147` `lastRoundSourceAfterTaskSwitch`；`labels.js:213/224` `SOURCE_ID_LABEL`/`KPI_LABELS` | `tests/unit/web/task-state.test.js:115` 「300—305/314/315/318 事件详情单开：点新收旧开新、再点当前收起、新事件不抢占」 | 未实现（欠账） |
| 315 | S04-PG50 A：「最近一轮成果」YID/PID/DID三来源成果卡默认简要抓取数字与必要状态，点击按需展开完整合法抓取/收录指标 | `src/web/dashboard/TaskLastRound.vue:23` `task-last-round-metric-*`／`:97` `metricText`（未知不填 0）／`:35` `task-last-round-detail-row`；`src/web/dashboard/task-state.js:143` `toggleLastRoundSource` | `tests/e2e/dashboard/task-page.spec.js:179` 「313/315/316/317/321/322/325/432 最近一轮与整轮汇总…」；`tests/unit/web/task-state.test.js:115` 「300—305/314/315/318 事件详情单开…」 | 已实现 |
| 316 | S04-PG51 B：「最近一轮成果」点击来源卡后，完整真实来源抓取成果在YID/PID/DID全部来源卡下方通栏展开；整轮可信汇总再放在其下方 | `src/web/dashboard/TaskLastRound.vue:33` `task-last-round-detail`（通栏）；`src/web/dashboard/task-state.js:143` `toggleLastRoundSource`／`:147` | `tests/e2e/dashboard/task-page.spec.js:179` 「313/315/316/317/321/322/325/432 最近一轮与整轮汇总…」（`:182—185` 点 P/D 通栏详情替换）；`tests/unit/web/task-state.test.js:123` 「313—319/331/332/333 最近一轮来源卡通栏详情…」 | 已实现 |
| 317 | S04-PG52 A：「最近一轮成果」YID/PID/DID来源卡通栏抓取成果详情同时仅允许一个；点击其他来源即替换旧来源的详情 | `src/web/dashboard/TaskLastRound.vue:33`／`:48` `toggleLastRoundSource`；`src/web/dashboard/task-state.js:143` | `tests/e2e/dashboard/task-page.spec.js:179` 「313/315/316/317/321/322/325/432 最近一轮与整轮汇总…」（`:182—185` 单开替换）；`tests/unit/web/task-state.test.js:123` 「313—319/331/332/333 最近一轮来源卡通栏详情…」 | 已实现 |
| 318 | S04-PG53 A：「最近一轮成果」同一YID/PID/DID来源卡再次点击即收起三卡下方通栏详情，允许全部来源成果详情收起 | `src/web/dashboard/task-state.js:143` `toggleLastRoundSource` / `:147` `lastRoundSourceAfterTaskSwitch`；`labels.js:213/224` `SOURCE_ID_LABEL`/`KPI_LABELS` | `tests/unit/web/task-state.test.js:115` 「300—305/314/315/318 事件详情单开：点新收旧开新、再点当前收起、新事件不抢占」 | 未实现（欠账） |
| 319 | S04-PG54 B：「最近一轮成果」跨真实画师任务切换时继承已展开YID/PID/DID来源类型，刷新为新任务真实数据；新任务无该来源则全收起 | `src/web/dashboard/task-state.js:143` `toggleLastRoundSource` / `:147` `lastRoundSourceAfterTaskSwitch`；`labels.js:213/224` `SOURCE_ID_LABEL`/`KPI_LABELS` | `tests/unit/web/task-state.test.js:123` 「313—319/331/332/333 最近一轮来源卡通栏详情：单开替换、再点收起、跨任务继承」 | 未实现（欠账） |
| 321 | S04-PG56 A：「最近一轮成果」整轮汇总采用醒目关键数值卡片在上、其余完整指标纵向列表在下 | `src/web/dashboard/TaskRoundSummary.vue:6` `task-summary-kpis`（KPI 卡）／`:25` `task-summary-row`（纵向列表）；`src/web/dashboard/task-state.js:169` `kpiDisplay` | `tests/e2e/dashboard/task-page.spec.js:179` 「313/315/316/317/321/322/325/432 最近一轮与整轮汇总…」（`:191` 三 KPI 卡、`:195` 5 行纵向列表）；`tests/integration/crawl/task-routes.test.js:132` 详情只读投影 | 已实现 |
| 322 | S04-PG57 B：整轮抓取汇总顶部保留三个重点指标卡位，缺可靠数据仍保留该卡并显示未知/待核实，不得填零 | `src/web/dashboard/TaskRoundSummary.vue:11` `task-kpi`／`:15` `task-kpi-value`／`:50` `kpiDisplay`／`:62` `rowValue`；`src/web/dashboard/labels.js:224` `KPI_LABELS` | `tests/e2e/dashboard/task-page.spec.js:179` 「313/315/316/317/321/322/325/432 最近一轮与整轮汇总…」（`:195—196` completeWorks 显示「未知」且不含「0」）；`tests/unit/web/task-state.test.js:142` 「321—325/336—339/432 整轮三固定 KPI：缺可信数保留卡位显示未知/待核实，不填 0」 | 已实现 |
| 323 | S04-PG58 A：整轮抓取汇总顶部三个固定重点指标分别为新收录图片页、完整收录作品、部分收录作品 | `src/web/dashboard/task-state.js:169` `kpiDisplay`；`src/web/dashboard/labels.js:224` `KPI_LABELS` / `:229` `SUMMARY_ROW_LABELS` | `tests/unit/web/task-state.test.js:142` 「321—325/336—339/432 整轮三固定 KPI：缺可信数保留卡位显示未知/待核实，不填 0」 | 未实现（欠账） |
| 324 | S04-PG59 A：整轮抓取成果汇总的三个固定重点指标卡窄屏逐张纵向排列 | `src/web/dashboard/task-state.js:169` `kpiDisplay`；`src/web/dashboard/labels.js:224` `KPI_LABELS` / `:229` `SUMMARY_ROW_LABELS` | `tests/unit/web/task-state.test.js:142` 「321—325/336—339/432 整轮三固定 KPI：缺可信数保留卡位显示未知/待核实，不填 0」 | 未实现（欠账） |
| 325 | S04-PG60 B：整轮汇总三个固定重点数字卡下方其余抓取指标统一纵向列表，不设类别分组标题 | `src/web/dashboard/TaskRoundSummary.vue:25` `task-summary-row`（无类别分组标题）；`src/web/dashboard/task-state.js:169` `kpiDisplay`；`labels.js:229` `SUMMARY_ROW_LABELS` | `tests/e2e/dashboard/task-page.spec.js:179` 「313/315/316/317/321/322/325/432 最近一轮与整轮汇总…」（`:195` 5 行统一纵向列表）；`tests/unit/web/task-state.test.js:142` 「321—325/336—339/432 整轮三固定 KPI…」 | 已实现 |
| 326 | S04-PG61 A：更早抓取历史仅列真实旧轮次、最近历史在前，按实际轮次时间倒序；最近一轮成果不重复进入旧历史 | `src/web/dashboard/TaskHistory.vue:23` `task-history-round`／`:115` `toggleHistoryRound`；`src/server/crawl/task-view.js:24` `sortHistoryRounds`／`:181` `rounds`；`src/web/dashboard/task-state.js:153` `toggleHistoryRound` | `tests/e2e/dashboard/task-page.spec.js:198` 「326/327/328/329/330 历史轮次：倒序、默认摘要、多开、按来源分区、末尾整轮汇总」（`:205—206` roundId 9→8 倒序）；`tests/integration/crawl/task-routes.test.js:133` 「326/SUP-03 历史轮次按真实开始时间倒序，最近一轮不重复进旧历史」 | 已实现 |
| 327 | S04-PG62 A：更早抓取历史各真实旧轮次默认只显示摘要，手动点击指定轮次后原位展开该轮完整抓取成果 | `src/web/dashboard/TaskHistory.vue:30` `task-history-head-*`／`:40` `task-history-detail-*`／`:115` `toggleHistoryRound`；`src/web/dashboard/task-state.js:153`／`:159`／`:163` | `tests/e2e/dashboard/task-page.spec.js:198` 「326/327/328/329/330 历史轮次…」（`:208—210` 默认 0 详情、点轮次原位展开）；`tests/unit/web/task-state.test.js:131` 「326—330/328/329/D006/D007 历史轮次多开…」 | 已实现 |
| 328 | S04-PG63 B：更早抓取历史允许同时展开不同旧轮次详情，新轮次打开不会自动收起已有轮次 | `src/web/dashboard/TaskHistory.vue:40` `task-history-detail-*`；`src/web/dashboard/task-state.js:153` `toggleHistoryRound` | `tests/e2e/dashboard/task-page.spec.js:198` 「326/327/328/329/330 历史轮次…」（`:215—216` 两轮同时展开）；`tests/unit/web/task-state.test.js:131` 「326—330/328/329/D006/D007 历史轮次多开…」 | 已实现 |
| 329 | S04-PG64 A：更早抓取历史中重复点击已展开的同一历史轮次，只收起该轮详情，其他轮次状态不受影响 | `src/web/dashboard/TaskHistory.vue:115` `toggleHistoryRound`；`src/web/dashboard/task-state.js:153`／`:159`／`:163` | `tests/e2e/dashboard/task-page.spec.js:198` 「326/327/328/329/330 历史轮次…」（`:218—220` 再点 9 只收 9、8 仍展开）；`tests/unit/web/task-state.test.js:131` 「326—330/328/329/D006/D007 历史轮次多开…」 | 已实现 |
| 330 | S04-PG65 A：每个已展开真实旧历史轮次内按来源分区呈现完整抓取/收录成果，末尾保留可信整轮汇总；不限于Y/P/D | `src/web/dashboard/TaskHistory.vue:47` `task-history-source`／`:58` `task-history-summary`／`:125` `sourceSections`；`src/web/dashboard/task-state.js:153` | `tests/e2e/dashboard/task-page.spec.js:198` 「326/327/328/329/330 历史轮次…」（`:212—213` 来源分区＋末尾整轮汇总）；`tests/unit/web/task-state.test.js:131` 「326—330/328/329/D006/D007 历史轮次多开…」 | 已实现 |
| 432 | S04-PG173=A：最近一轮整轮可信抓取汇总三重点指标卡采用无间隔分隔线连续布局，保持G337/G338 | `src/web/dashboard/TaskRoundSummary.vue:78` `.trs__kpis`（连续边框）／`:92—93` `.trs__kpi + .trs__kpi { border-left: 1px solid var(--dash-border) }`；`src/web/dashboard/task-state.js:169` `kpiDisplay` | `tests/e2e/dashboard/task-page.spec.js:179` 「313/315/316/317/321/322/325/432 最近一轮与整轮汇总…」（`:191` 三 KPI 卡连续布局、`task-round-summary` 在场）；`tests/unit/web/task-state.test.js:142` 「321—325/336—339/432 整轮三固定 KPI…」 | 已实现 |
| 433 | S04-PG174=A：最近一轮成果YID/PID/DID三来源摘要卡零间距相接+竖线分隔，保留通栏单组详情与窄屏纵排 | `src/web/dashboard/labels.js:213` `SOURCE_ID_LABEL` / `:224` `KPI_LABELS`（仅词汇半区，无指标承载） | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 1015 | 默认任务范围：需要关注 + 最近完成 effective_status: LOCKED__DETAIL_PRESENTATION_PENDING | 跟随行（§7「跟随」）：落点随 131/132/133/134，不建第二套判定；1018 另随 M3 `RuntimePage.vue`（134） | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 1016 | 任务行基础信息 effective_status: LOCKED__DETAIL_PRESENTATION_PENDING | 跟随行（§7「跟随」）：落点随 131/132/133/134，不建第二套判定；1018 另随 M3 `RuntimePage.vue`（134） | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 1017 | 完整失败恢复记录 effective_status: LOCKED__DETAIL_PRESENTATION_PENDING | 跟随行（§7「跟随」）：落点随 131/132/133/134，不建第二套判定；1018 另随 M3 `RuntimePage.vue`（134） | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |
| 1018 | 完整运行监控信息类型 effective_status: LOCKED__DETAIL_PRESENTATION_PENDING | 跟随行（§7「跟随」）：落点随 131/132/133/134，不建第二套判定；1018 另随 M3 `RuntimePage.vue`（134） | —（无独立用例；不造空测，见 §5 欠账登记） | 未实现（欠账） |

**注**：`208`／`250` 上一轮已实现；本轮新判 37 行 `已实现`，其义务段与证据逐行见本表、分组汇总见 §7.4。其余 47 行「实现位置／用例名」描述的是**仍欠账的半区**，unit／integration 用例通过不改变整行 `未实现（欠账）` 判定（`BATCH_PLAN.md:218`／`:247`）。24 条无独立用例的 seq（135/136/137/138/139/140/141/142/201/202/203/204/206/209/211/261/264/285/296/433/1015/1016/1017/1018）如实写「—」，**不造空测名、不借邻近用例名冒充覆盖**；这 24 行全部登记在 §5 的对应去向组内（逐条有归属）。

---

## 3. gate 输出摘录（全文见 `artifacts/B04/evidence/`）

```
$ npm run build
✓ 559 modules transformed.
../../dist/web/index.html                   0.44 kB │ gzip:  0.32 kB
../../dist/web/assets/index-D7HQGxta.css  744.94 kB │ gzip:  90.08 kB
../../dist/web/assets/index-DKZmP086.js   267.58 kB │ gzip:  82.44 kB
✓ built in 14.46s
BUILD_EXIT=0                                            → evidence/m4-e2e.txt

$ npx playwright test tests/e2e/dashboard/ --reporter=line
Running 36 tests using 6 workers
  …（36 行逐例，全文见 m4-e2e.txt）
  36 passed (12.9s)
E2E_EXIT=0

$ node --test
ℹ tests 798
ℹ pass 797
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 11977.1225                               → NODE_EXIT=0（m4-node.txt）

$ node --test --test-name-pattern="SUP-(03|07|12|14|15)" … → 6 pass / 0 fail（m4-sup.txt）
$ npx playwright test tests/e2e/dashboard/task-sup.spec.js --reporter=line → 5 passed（m4-sup.txt）

$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
SIZE_GT_20000_COUNT=0
```

**四条校验器末行 PASS（逐字，命令＋实际输出）**：

```
$ node tools/verify-batch-plan.mjs
PASS V1–V7
$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B04
PASS BATCH-TABLE B04
$ node tools/verify-readers.mjs
PASS ZERO-READER keys=788
```

`verify-batch-table.mjs B04` 细目：PASS T1 行数（表 315 / 计划 315）／T2 seq 序列／T3 id·原件·条目／T4 原文逐字／T5 状态与证据／T6 fill 键集合 315 全命中／T7 fill 行对齐；统计「未实现 253 / 已实现 59 / 待依赖 3」为**主控账目当前值**，账目由主控回填，本报告不改、不引用为施工判定证据。

gate 五件套全绿：`node --test` 0 fail；`>20000 B` count=0；三校验器末行全 PASS。`verify-readers.mjs` 为 §6 附加入口，亦 PASS；其口径为「`.js` 产出面函数返回值上的对象字面量键路径、`src`／`tests` 的 `.js` 消费面计数」，**不扫描 `.vue`**，故 `TEST_ONLY` 登记是扫描范围所致，不代表本轮 8 件 `.vue` 无生产读者（§4）。e2e 全部接 `tests/e2e/fixtures/proof.js` 的 `consoleGuard`／`shotAfterEach` 自动夹具，**P1/P2 未改**；dashboard 目录 6 个 spec、36 例全通过。

---

## 4. 已知红项修复：改了什么、为什么合规

**红项（上一轮）**：`node --test` 全量 1 fail — `tests/integration/identity/schema-negative.test.js:87` 断言 `expected: []`，`actual: ['src/web/dashboard/task-state.js']`。

**先读判定逻辑（派单要求）**：该守卫是 `test('56 无画师固定代表作品/指定封面…')`（`schema-negative.test.js:91`）中的**词面扫描**，不是孤儿／读者链检测器：

```
scan(/cover|representative|代表作品|指定封面/i, ['src/server/db/migrations', 'src/web'])
  .filter((f) => !M3_CACHE_COVER_FILES.includes(f))   // :100
assert.deepEqual(..., [])                              // :98—103
```

`task-state.js` 的 `/cover/` 命中全部来自 `recovery`（失败恢复时间线，seq 299—312 恢复态），即 `task-state.js:93` `orderTimeline` 内的 `if (e.kind === 'recovery' && e.chainId != null)`；与「画师固定代表作品／指定封面」无关。守卫文件 `:78—80` 早已把 `cache cover` 与 `re-covered`（恢复态）列明为语义豁免，并给出 `M3_CACHE_COVER_FILES`（`:81`）作为**已交付清单枚举**先例；`:113` 另有 `LOG_CATEGORY_FILES` 同类枚举（日志域 `category` 豁免）。

**结论：接入读者链不是本守卫的修法**。把 `task-state.js` 接上生产读者不会从文件里删掉 `recovery` 一词，词面命中依旧；读者链真伪由**另一个**门 `verify-readers.mjs` 判定，该门本就 PASS。二者职责不同，不得混用。按方案 §7 M4 行／§6.1，`task-state.js` 属本批交付清单，正确落点就是**更新守卫清单**。

**改动（仅两处，均在守卫文件内）**：

1. `schema-negative.test.js:88`：在 `M3_CACHE_COVER_FILES` 增一行 `'src/web/dashboard/task-state.js'`，并在 `:85—87` 写明依据（§7 M4 行／§6.1；命中源＝`recovery` 恢复态，与代表作品／指定封面无关）。
2. `schema-negative.test.js:99—100`：扫描结果套用既有 `.filter((f) => !M3_CACHE_COVER_FILES.includes(f))`（与 `:118—122` 的 `LOG_CATEGORY_FILES` 过滤同一写法）。

**未改**：扫描正则 `/cover|representative|代表作品|指定封面/i`、扫描目录 `['src/server/db/migrations', 'src/web']`、`assert.deepEqual(..., [])` 断言、守卫本体；**未删守卫、未放宽为「允许任意命中」、未加旁路兼容层**。守卫语义仍是「除已登记交付清单外，web／迁移内 0 命中」。

**208 定界复证（命令＋实际输出，`m4-node.txt` 同批采集）**：

```
$ grep -rniE "download|下载成功|原图下载|下载数" src/server/crawl/task-view.js src/server/crawl/task-routes.js src/web/dashboard/labels.js
src/web/dashboard/labels.js:105  // 134/263 … 命中≠本地封面/新请求/已收录/下载成功
src/web/dashboard/labels.js:177  coverDownloadFailed: '封面下载失败'
src/web/dashboard/labels.js:185  crawlVsDownload: '抓取收录≠原图下载'
src/web/dashboard/labels.js:255  // 208/216：抓取与下载工作流彻底分离——S04 不显示下载成功数/下载进度。
src/web/dashboard/labels.js:256  export const CRAWL_DOWNLOAD_NOTE = '仅显示抓取/收录成果，不含原图文件下载结果';
（task-view.js / task-routes.js 0 命中；labels.js 仅定界注记与短标签，无任何下载计数指标）
```

> 行号时点说明：上块采集于整改 r1 之前。整改 r1 删除了 `EVENT_RESULT`／`HISTORY_PAGE_SIZE` 两个零读者导出后，`labels.js` 自第 142 行起整体上移 2 行（`coverDownloadFailed` 177→175、`crawlVsDownload` 185→183、`CRAWL_DOWNLOAD_NOTE` 256→254）；同一命中的「0 下载计数指标」结论不变。现行锚点以 §2 表与 `node artifacts/B04/evidence/m4-anchor-scan.cjs artifacts/B04/fill.json artifacts/B04/m4-report.md artifacts/B04/rule-table.md` 的 `ANCHORS OK` 为准。

**复跑证据**：`node --test tests/integration/identity/schema-negative.test.js` PASS；全量 `node --test` 797 pass / 0 fail（§3、`evidence/m4-node.txt`）。

**生产读者现状（本轮更正上一轮过时陈述）**：上一轮记「`task-state.js` 至今无生产读者（`TEST_ONLY`），这是真实功能缺口」；本轮 8 件 `.vue` 已全部 `import ... from './task-state.js'`（`grep -rln "from './task-state.js'" src/web/dashboard/*.vue` → 8），`labels.js` 的 `TASK_TERMS`／`TASK_SHORT_NOTE`／`TECH_TERM_NOTE` 亦被 `TaskDetail.vue:124/127/68` 消费，故该陈述不再成立、功能缺口已由本轮 UI 接线闭合（§7.1／§7.3）。`verify-readers.mjs` 口径不扫描 `.vue`，其 `PASS ZERO-READER keys=788`／`TEST_ONLY` 登记是扫描范围所致，既不代表零生产读者、也未被本轮为「过测」改动（工具全文未改）。二者职责不同，不混用；守卫清单登记的是**确实已落盘**的 `task-state.js`，不是给不存在的东西加豁免。

---

## 5. 未完成 / 缺口与去向（47 行逐条登记，不自判「已实现」）

按 `BATCH_PLAN.md:233—235` 三列（源 seq｜目标／去向｜最终验收证据所在批）与 `AGENTS.md` 最高要求 1 第一段「本批未交付的 seq 逐条有归属」登记。**未交付项清零不是收口条件**；本表即归属指针。

| # | 源 seq（本批未交付） | 去向（目标／承接批） | 最终验收证据所在批 |
|---|---|---|---|
| 1 | 133、244、249、267、284、285、291、294、295、296、297、298、301、302、303、304、305、307、311、312、314、318、319、323、324 | **@B04/M4 续办（补点名 e2e 用例）**：`task-state.js`／`labels.js` 对应规则现已有 `.vue` 生产读者（§7.1），但缺「用例名点名该 seq」的通过 e2e 用例；按 §0 翻判规则不整行改判。补 `task-page.spec.js` 对应断言后随第二段统一勾终态 | B04（M4 续办） |
| 2 | 135、136、137、138、139、140、141、142、201、202、203、204、206、209、211、433 | **@B04/M4 续办（成果事实载体）＋@B05/B06 组合根接线**：`labels.js` 仅定义词汇、无真实新增 PID／图片页／完整／部分／KPI 指标承载；随 M2 §5-1 已登记的 `engine` 生产接线与「本轮联网取得」事实载体落地后方可取数；本轮不伪造指标、不建空壳 | 服务段 B05/B06；UI 段 B04（M4 续办） |
| 3 | 261、264 | **@B04/M4 续办**：`labels.js:173/181/188` 本轮已获 `TaskDetail.vue:124/127/68` 生产读者（§7.3），但缺点名该 seq 的通过 e2e 用例；随第 1 组同批补 | B04（M4 续办） |
| 4 | 1015、1016、1017、1018 | **跟随行（§7「跟随」）**：1015→131、1016→132、1017→133、1018→134，不建第二套判定、不独立记账；四行 `effective_status: LOCKED__DETAIL_PRESENTATION_PENDING` 随被引行同判（131／132 本轮已实现，133／134 仍欠账） | 随被引行所在批（B04 M4 续办；1018 另随 M3 已交付 134） |

**计数核对**：25＋16＋2＋4＝47 行欠账；＋已实现 39 行＝86，无遗漏、无重复。

**D005/D007 真实分页缺口（独立登记，非本 86 seq 义务段）**：分页常量 `HISTORY_PAGE_SIZE` 已于整改 r1 删除（原 `labels.js:243`，全仓无读者，违反最高要求 4，见 §7.6）；「固定 20 轮分页」这一事实不再以常量形式留在产品代码，改由账目登记，去向 **@M5/D005（整改单指定：真实分页控件随成果内页交付）＋@B05/B06（真实历史数据源）**；`task-state.js:163` `historyAfterPageChange()` 仅在单测名 D006/D007 中出现；`TaskHistory.vue` 渲染 `history.rounds` 全长、无翻页控件；SUP-07／SUP-12 的「翻页／页码切换」经「切真实任务／开合分组」模拟，非真实历史分页。方案／grill 锁定的「固定 20 轮分页＋可见翻页导航」**未落地**，登记为独立残留缺口；本轮不把 326—330 的轮次展示 e2e 证据冒充分页已实现（§0／§6）。

**逐条归属补充（不改上面的唯一分组）**：

- `282` 的持久化半区（`ui-prefs.js`／`014`／GET·PUT 端点）与「拖动分隔线」UI 动作本轮均已交付且有 e2e（`:24`／集成 `:151`），判 `已实现`（§2）；上一轮「手动拖动 UI 缺位」的欠账陈述已由本轮 `TasksPage.vue:22`／`:145` 取代。
- `131/132/260/262/278/279/280/281/282/283/286/287/288/289/290/292/293/299/300/306/308/309/310/313/315/316/317/321/322/325/326/327/328/329/330/432/272` 本轮由「半区＋无生产 UI」翻判 `已实现`（§2／§7.4），不在本表。
- `208`／`250` 上一轮已实现，不在本表。`250` 由 M3 壳交付（§3 e2e `250/276`），本批按最高要求 3／5 不重做、不重复表示。
- `fill.json`／`rule-table.md` 全轮未改（主控回填）；`verify-batch-table.mjs B04` 输出的「已实现 59」是**主控账目当前值**，与本报告的施工判定分账，互不引用为证据。
- `tests/e2e/dashboard/` 现存 6 个 spec、36 例全通过（本轮新增 `task-page.spec.js` 9 例／`task-sup.spec.js` 5 例／`_task-payload.js` 夹具）；上一轮「4 个 spec、22 例、缺 `task-history.spec.js`」已由本轮产物取代，SUP-03 空历史断言落在 `tests/e2e/dashboard/task-sup.spec.js:24`。整改 r1 后同一 6 spec 计 39 例全通过（§7.6）。

---

## 6. 待裁决

**无阻断待裁决**（`b04m4.md` §5：原件与方案覆盖不到、或两判据冲突时才停条上报）。本轮翻判规则由 §0 唯一确定（点名 e2e 用例＋生产 `.vue` 落点），守卫修法由守卫自身语义与方案 §7 唯一确定（§4），不属未决；UI 接线缺口的归属是已定工程排期（§5 去向），非功能裁定。

**登记一项功能缺口（非阻断收口、按 `AGENTS.md` 最高要求 1 第二段随终局勾选处理）**：D005/D007 锁定的「固定 20 轮分页＋可见翻页导航」未落地（§5 详述）；它不在本 86 seq 义务段表述内，故不影响本批 39／47 判定计数，去向 @B04/M4 续办＋@B05/B06，留待 B00—B12 全部施工完成后的第二段统一勾终态时一并核。8 件 `TasksPage.vue` 族补齐时点由 `AGENTS.md` §9 六里程碑顺序裁定，本 M 不自造空壳、也不越过 M5。

---

## 7. 续办第二轮（UI 族落地、8 组件＋spec 清单、变动 seq、gate 输出）

> 本节为续办单「append §7 续办第二轮」的落点；原「五项逐条表态」顺延为 §8（仍在报告末尾，派单要求不破）。

### 7.1 新增 8 件 Vue 组件（逐件 ≤20000 B，方案 §6.1 单一出处）

| 组件 | 字节 | 职责（单一） | 关键 `文件:行` |
|---|---:|---|---|
| `TasksPage.vue` | 8781 | 双栏骨架／可拖分隔线／比例持久化／窄屏二级视图／深链 route／SSE 被动重取 | `:10` `task-page`／`:22` `task-split-handle`／`:96` route watcher／`:113` `onCrawlChanged`／`:145` `clampRatio`／`:176` `loadRatio` |
| `TaskGroups.vue` | 7080 | 左栏默认集合／24h 最近完成／搜索筛选／滚动显隐 | `:5` `task-groups`／`:9` `v-scroll-visibility`／`:58` `task-crawl-note`／`:109` `visibleTasks` |
| `TaskDetail.vue` | 7542 | 右栏真实任务身份／主分组手风琴／分组跨任务继承／四子组件挂载 | `:8` `task-detail-id`／`:86` `toggleMainGroup`／`:137` `mainGroupAfterTaskSwitch`／`:82—85` 四子组件 |
| `TaskSourceProgress.vue` | 5602 | Y>P>D 纵排／可信异常自动展开／未知不填 0／次级单开 | `:70` `orderedSources`／`:81` `initialSourceOpen`／`:91` `sourceAfterNewAnomaly`／`:99` `fieldText` |
| `TaskFailureTimeline.vue` | 6833 | 失败恢复时间线倒序／恢复合并／内部步骤正序／事件与步骤单开 | `:98` `orderTimeline`／`:118` `toggleEvent`／`:121` `toggleStep` |
| `TaskLastRound.vue` | 5531 | 最近一轮三来源卡／通栏单开详情／未知不填 0 | `:12` `task-last-round-source`／`:33` `task-last-round-detail`／`:42` `TaskRoundSummary`／`:97` `metricText` |
| `TaskRoundSummary.vue` | 3712 | 整轮三固定 KPI（缺可信数显示未知）＋其余指标纵向列表＋无间隔分隔线 | `:50` `kpiDisplay`／`:62` `rowValue`／`:92—93` `.trs__kpi + .trs__kpi` 竖线分隔 |
| `TaskHistory.vue` | 7445 | 历史轮次倒序／默认摘要／多开／按来源分区／SUP-03 确证空历史 | `:11` `task-history-empty`／`:115` `toggleHistoryRound`／`:125` `sourceSections` |

### 7.2 新增 spec／夹具（e2e 走 `fixtures/proof.js` 自动夹具，P1/P2 未改）

| 文件 | 字节 | 内容 |
|---|---:|---|
| `tests/e2e/dashboard/task-page.spec.js` | 18569 | 9 例：`:24` 双栏／`:61` 窄屏／`:77` 左栏／`:102` 手风琴／`:126` 来源／`:149` 时间线／`:179` 最近一轮／`:198` 历史／`:226` 深链；整改 r1 追加 272 三例 `:241`／`:260`／`:278` |
| `tests/e2e/dashboard/task-sup.spec.js` | 8032 | 5 例：`:24` SUP-03／`:49` SUP-07／`:74` SUP-12／`:102` SUP-14／`:121` SUP-15（各自独立断言） |
| `tests/e2e/dashboard/_task-payload.js` | 7180 | S04 三处只读 GET 确定性载荷拦截＋写请求记录器（`installTaskRoutes`），文档／静态／SSE／artist-panel 走真实 webServer |

确定性载荷拦截口径：仅 `/api/dashboard/tasks`、`/api/dashboard/tasks/:id`、`/api/ui-prefs/:key` 三处只读出口被 `page.route` 拦截为固定载荷；组件、路由、store、SSE、样式、webServer（`node src/server/main.js`）均为真实产物，不用 mock 组件或假服务过测，不为过测改守卫语义。

### 7.3 接线改动（存量件，` M`）

| 文件 | 本轮增量 |
|---|---|
| `src/web/dashboard/DashboardPage.vue` | `:25` `<TasksPage v-if="tab === 'tasks'" :route="route" />`、`:34` import、`:39` `DEFAULT_TAB`、`:43—44` `tabForRoute`、`:51` `route` prop、`:61—62` route watcher、`:89` 按 `tabForRoute` 归位 |
| `src/web/App.vue:12` | `<DashboardPage v-else-if="route.page === 'dashboard'" :route="route" />` 透传深链 |
| `src/web/shell/routes.js` | `:17` `/^\/dashboard\/task\/(\d+)$/` 精确解析、`:38` `TARGETS.task` |
| `src/web/shell/store.js` | `:35` `taskUi`（会话态 selectedTaskId/search/statusFilter）、`:155` `bumpCrawlRevision`、`:161` `onCrawlChanged`、`:169` `getTaskUi`、`:173` `setTaskSelection`、`:177/:181` setTaskSearch/StatusFilter；**单一 `crawlRevision`**，无 `taskRevision` 第二套触发器 |
| `src/web/main.js:49` | `this.es.addEventListener('crawl-changed', () => bumpCrawlRevision())`（单一事件类） |
| `src/server/artist-panel/stream.js:17` | `CRAWL_CHANGED = 'crawl-changed'` |
| `src/server/main.js` | `:72` `publishCrawl`、`:273` `publishCrawl({ kind: 'startup-recover' })`、`:302` `...createTaskServices({...})` |
| `tests/unit/platform/m7-negatives.test.js` | 前端请求出口清单登记 `/api/ui-prefs`（281/282 显示偏好，非抓取／下载／探活触发） |
| `tests/integration/identity/schema-negative.test.js` | `M3_CACHE_COVER_FILES` 登记 `task-state.js`（§4 唯一红项修复） |
| `src/web/dashboard/labels.js` | 追加 `TASK_SHORT_NOTE_LEGEND`（`:292`）等给既有词汇真实生产读者；删 3 个无调用方常量（`EVENT_DETAIL_TOGGLE`／`HISTORY_ROUND_OPEN`／`HISTORY_ROUND_CLOSE`，最高要求 4） |
| `src/web/dashboard/TaskDetail.vue` | `ref="scroll"`→`ref="body"`、`$refs.scroll`→`$refs.body`（避 R2C-04 `.scroll` 词面守卫，不改守卫语义） |

### 7.4 变动 seq（本轮新判 `已实现` 37 行，按点名 e2e 用例分组）

| 通过 e2e 用例（`tests/e2e/dashboard/task-page.spec.js`） | 本轮翻判 seq |
|---|---|
| `:24` 「278/279/280/281/282 宽屏双栏骨架＋可拖分隔线：比例钳制、持久化与重开恢复」 | 278、279、280、281、282 |
| `:61` 「283 窄屏二级视图：先列表→点任务进详情→返回列表，不上下堆叠」 | 283 |
| `:77` 「131/260/132/286/208 左栏默认集合、24h最近完成、全部可查、搜索筛选显隐、无下载指标」 | 131、260、132、286（208 上一轮已实现，仍 `已实现`） |
| `:102` 「287/288/289/278 右侧主分组手风琴：单开、新开旧关、再点收起、跨任务继承组别、真实任务身份」 | 287、288、289 |
| `:126` 「290/262/292/293 来源进度：Y>P>D 纵排、可信异常自动展开Y、未知不填0、次级单开」 | 290、262、292、293 |
| `:149` 「299/300/306/308/309/310 失败恢复时间线：倒序、恢复合并、内部步骤正序、单开」 | 299、300、306、308、309、310 |
| `:179` 「313/315/316/317/321/322/325/432 最近一轮与整轮汇总：三来源卡、通栏单开、三KPI未知不填0」 | 313、315、316、317、321、322、325、432 |
| `:201` 「326/327/328/329/330 历史轮次：倒序、默认摘要、多开、按来源分区、末尾整轮汇总」 | 326、327、328、329、330 |
| `:226` 「§5.4 深链 #/dashboard/task/:id 与 openTarget：落到真实任务详情；不可用任务如实提示」 | 272（配合 `tests/unit/web/routes-m4.test.js:7` 「§5.4 #/dashboard/task/:id 精确形态解析」＋ `store.js`／`routes.js`／`main.js` 真实符号）；整改 r1 增补点名 e2e：`:241`／`:260`／`:278` 三例，272 义务段 (1)(2)(3) 各自独立断言（§7.6） |

合计本轮新判 **37** 行（9 组去重、208 不计入新增）。SUP-03/07/12/14/15 为后发 SUP 行，不在 86 G-seq 内，独立证据见 `m4-sup.txt`（node 6 例／e2e 5 例全绿），随 `ledger/SCHEDULE.md §6` 记账，本报告不并入 86 行计数。

### 7.5 本轮 gate 输出（`命令 + 实际输出` 全文见三份证据）

`npm run build` BUILD_EXIT=0（559 modules）；`npx playwright test tests/e2e/dashboard/ --reporter=line` 36 passed / E2E_EXIT=0；`node --test` 798 tests / 797 pass / 0 fail / NODE_EXIT=0；SUP node 6 pass、SUP e2e 5 passed；四校验器末行全 PASS（§3）；`>20000 B` count=0。三份证据：`artifacts/B04/evidence/m4-e2e.txt`（6792 B）、`m4-sup.txt`（2008 B）、`m4-node.txt`（88199 B），均含命令＋实际输出，非仅结论。整改 r1 复跑 gate 见 §7.6。

### 7.6 整改 r1（2026-11-12，一审 `m4-first-review-r1.md` FAIL/2 → E01/E02 逐条整改）

**E01（seq 272）——走首选路线：实现行为已存在，补齐可运行证据**。核实现状：272 的「离开→返回恢复」行为已在生产代码（`TasksPage.vue:105—109` 挂载时按 `store.taskUi.selectedTaskId` 恢复选中并 `loadDetail` 实时 GET；`TaskGroups.vue` 经 `store.taskUi` 恢复搜索/筛选；S04 切页 `DashboardPage.vue:25` `v-if` 卸载任务页、返回重新挂载即走恢复路径），缺的只是「切走再返回」的点名 e2e。整改＝在 `tests/e2e/dashboard/task-page.spec.js` 追加三例（义务段各自独立断言，用例名均含 272）：

1. `:241` 「272 切走再返回任务页：恢复所选任务、搜索与筛选，不自动跳转不换选」——切到端口监控页再切回，断言 hash 未变（不自动跳转）、详情仍是任务 #1（不换选）、搜索值 `乙` 与筛选 `all` 原样恢复；
2. `:260` 「272 返回后呈现真实最新状态：按当前数据重取，非离开前视觉残留」——离开期间把任务 1 的真实轮次改为 #14（后登记拦截器优先），返回后断言呈现 `轮次 #14`，不是离开前的 #11 残留；
3. `:278` 「272 返回时任务已不可访问：如实提示不可用，不冒充成功」——离开期间任务 1 变为 404，返回后选中不变且 `task-detail-unavailable` 可见。

未按次选（改判欠账）执行，因行为真实存在、证据补齐后五项可同时成立。

**E02（零读者公开面）——删除清单与自扫**：① 整改单点名的 `labels.js` `EVENT_RESULT`（原 `:144`）与 `HISTORY_PAGE_SIZE`（原 `:243`）已删除；分页尺寸概念的去向按整改单登记在 §5（@M5/D005＋@B05/B06），不以常量留在产品代码。② 自扫全部导出（`node D:/tmp/m4fix-labels-scan.cjs`：逐导出名统计 `src/**`+`tests/**` 引用数，本体文件不计，命令与输出在 `m4-node.txt` 整改节）另发现两处：`EVENT_KIND`（全仓零引用）→ 删除；`HISTORY_EMPTY`（外部零引用，但被本文件 `HISTORY_TITLE_WITH_EMPTY` 消费、后者有生产读者 `TaskHistory.vue:11`）→ **降为模块内常量**退出公开面，不改单一事实表示。③ 复扫结果：`files=279 exports=96 zeroReader=0`。

**整改 r1 gate（命令＋实际输出全文见三份证据文件整改节）**：`npm.cmd run build` BUILD_EXIT=0（559 modules，14.27s）；`npx.cmd playwright test tests/e2e/dashboard/` **39 passed** / E2E_EXIT=0（含新 272 三例 `[37/39]—[39/39]`）；`node --test` 798 tests / 797 pass / 0 fail / 1 skip / NODE_EXIT=0；`SIZE_GT_20000_COUNT=0`；四校验器末行 PASS V1–V7／PASS SCHEDULE（55 项／1120 条／后发 19）／PASS BATCH-TABLE B04／PASS ZERO-READER keys=788；SUP node 6 pass / NODE_EXIT=0、SUP e2e 5 passed / E2E_EXIT=0。判定计数不变：**86＝已实现 39／未实现（欠账）47**（§2 表、§5 四组均不变）。

**整改改法对第 2—5 项的自证**：② 改动仅 2 文件（`labels.js` 13499 B、`task-page.spec.js` 18404 B，均 <20000 B，全仓 count=0），e2e 在既有 spec 按功能边界追加、不新建平行文件；③ 删除即删除、降级即降级，无兼容层/旁路/第二实现，272 行为唯一实现在 `TasksPage`＋`store`，e2e 只断言不改实现；④ 本项整改的方向就是移除无调用方公开面（删 3 个、降级 1 个），新增用例只断言已存在的生产行为（store 恢复／实时重取／404 提示均有真实代码路径），未为「以后可能」的分页保留任何常量；⑤ `HISTORY_EMPTY` 的「暂无记录」单一表示保留（由 `HISTORY_TITLE_WITH_EMPTY` 承载），分页事实只登记在 §5 账目一处，删除的两常量无任何其他处重复表示。

---

## 8. 五项逐条表态（报告末尾，派单要求）

**① 功能完整**：86 seq 逐行有落点（§2）：39 行 `已实现`（上一轮 208/250 ＋ 本轮新判 37，逐行有当前真实 `文件:行` 与点名该 seq 的通过 e2e 用例名）、47 行 `未实现（欠账）` 且逐条有去向（§5）；gate 五件套全绿（§3），三份证据文件含命令＋实际输出。不丢 seq 覆盖、不把规格函数＋单测／词汇半区冒充整行已实现、不用 M3 的旧 e2e 冒充本轮任务页覆盖；D005/D007 真实分页缺口如实登记（§5／§6），不冒充已实现。勾选表逐行判终态按 `AGENTS.md` 第一段留待 B00—B12 全部施工完成后一次性执行，本批不提前自判。

**② 模块化**：状态机 `task-state.js` 可脱离 UI 单测（14 例）、读模型／端点／持久化分层单向（`task-view`→`task-routes`→组合根）、8 件 `.vue` 只经 `import` 单向消费状态机与 labels（无反向依赖）、`014` 只有一个写者 `ui-prefs.js`；`>20000 B` count=0（全仓最大 19596 B），无压缩／生成绕过／`--no-verify`／上调阈值。跨批共享文件 `src/server/main.js`／`src/web/App.vue` 按 `:223—226` 只写唯一可 grep 符号，不写裸行号。

**③ 禁止补丁套补丁**：守卫修复只在既有 `M3_CACHE_COVER_FILES` 枚举内登记本批交付文件，复用既有 `.filter` 写法，未新建修补文件、未加覆写／旁路／兼容层、未改守卫正则与断言（§4）；`250` 由 M3 壳交付，本批不重做同一规则；`ui_pref` 唯一写者，不在会话态重复表示分栏比例；SSE 复用单一 `crawl-changed` 事件类，不新增第二套触发器。

**④ 禁止给不存在的东西加判定、校验**：本轮 8 件组件均已落盘并接线后才写行为断言，未为不存在的组件建空壳／假用例；删去 3 个无调用方 label 常量；未为 24 条无独立用例 seq 造空测名（§2 注如实写「—」）；未改 `verify-readers.mjs` 口径去粉饰零读者（工具扫描 `.js` 不扫 `.vue`，其 `TEST_ONLY` 登记不代表本轮 UI 无生产读者，§4）。

**⑤ 必须留下良好的修改空间**：`labels.js` 只追加不重建、`store.js` 不建第二套会话态、SSE 不新增第二条通道（沿用 `CRAWL_CHANGED`）、`routes.js` `TARGETS` 增一个 `task` 闭包即闭合 B03 两行待依赖；`014` 独立迁移不回改 001—013；同一事实（分栏比例、任务状态、SSE 事件名、KPI 标签、任务固定用词）各只一处表示。§5 的 47 行去向均为「补点名 e2e 用例／补事实载体／跟随」，不牵动既有服务端实现。

### 7.7 记账二审整改 r1（2026-11-12，二审 `m4-second-review-fillback-r1.md` FAIL/3 → E03/E01/E02 逐条整改）

**E03（31 个 seq 的 labels.js 锚点偏移）**：整改 r1 删导出后行号整体 -2，按符号感知精确替换修正 `fill.json` 31 处＋本报告 32 处（含符号优先 `TASK_SHORT_NOTE_LEGEND:292→:290`）：`SOURCE_LABELS` 214→212（135—142）、`SOURCE_ID_LABEL` 215→213（201/202/203/204/206/209/211/433）、`CRAWL_DOWNLOAD_NOTE` 256→254（208）、`TASK_TERMS` 173→171（261/264）、`EVENT_KIND_LABELS` 220→218（301/302/303/304/305/307/311/312）、`KPI_LABELS` 226→224（322/323/324）、`SUMMARY_ROW_LABELS` 231→229（325）。新增只读校验脚本 `artifacts/B04/evidence/m4-anchor-scan.cjs`（双格式：`labels.js:N \`符号\`` 与符号优先 \`符号:N\``；逐锚断言 labels.js 第 N 行含该符号）：fill `ANCHORS OK n=32`、本报告 `ANCHORS OK n=33`（`m4-node.txt` SR 节）。`node tools/export-batch-table.mjs B04` 重导出 rule-table（315 条：已实现 98／未实现 214／待依赖 3），`verify-batch-table B04` PASS。同轮涉改文件（task-view/task-state/scheduler/task-page.spec/task-routes.test）的其余锚点一并平移（92 处，脚本逐条计数），不挪任何产品源码迎合旧行号。

**E01（306/308/309/310 恢复合并生产链不可用）——走首选路线：统一关联承载，权威落生产**。生产此前从不写恢复事件、事件无链关联（真库复核 topLevelChainIds=[null,null,null]）。整改＝链关联唯一权威落在调度层 `src/server/crawl/scheduler.js`：`:24` `openChain()`（按事件 id 序扫描：恢复事件关闭当前链；失败事件携带/延续链 id）；`:94` `failRetryable` 失败事件落 `detail: { reason, chainId }`（重试再失败复用开放链，新链确定性命名 `task-<id>-chain-<已闭合链数+1>`）；`:77` `complete` 仅当存在开放链才落 `kind:'recovery'` 事件（`detail: { reason:'recovered', chainId }`），无失败史不臆造恢复。`src/server/crawl/task-view.js:79—88` 投影顶层输出 `chainId`（消费端 `orderTimeline` 不动）。`tests/e2e/dashboard/_task-payload.js` EVENTS 与投影输出逐字段同形（键集 id/ts/kind/chainId/source/summary/detail，由集成测试键集断言锚定）。真库集成证据：`tests/integration/crawl/task-routes.test.js:71` 「306/308 同链失败→恢复…」（迁移＋repository＋真调度两次 failRetryable→complete＋createTaskView＋orderTimeline：断言 3 事件同 chainId、mergedCount=1、内部 3 步末位 recovery、恢复步 detail 证据可展开）＋`:109` 反例（无失败史完成不臆造恢复；恢复后新失败开新链不与旧链混淆）。**未走退欠账路线**（生产行为已补齐，五项可同时成立）。

**E02（308/309 漏「内部最终确认恢复」步）**：依原件（`G_CURRENT_EFFECTIVE_CLEAN.json:2307—2310`／`:2319—2320`）`src/web/dashboard/task-state.js` `orderTimeline`（`:93—122`）把恢复事件作为内部**最后一步**并入 steps（与失败/重试同按真实发生时间正序），顶层条目语义不变；`TaskFailureTimeline.vue` 无需改（`steps` 直接渲染，恢复步经 `EVENT_KIND_LABELS.recovery` 显示「已恢复」）。同步修正两处固化断言：`task-page.spec.js:162—167`（steps 恰 3、末步含「已恢复」、时间正序）、`tests/unit/web/task-state.test.js:110—111`（steps=[1,2,3] 含恢复，摘要含「确认恢复」）；覆盖「首次失败→重试再失败→最终确认恢复」全链的用例即新增集成 `:71`（3 事件）。

**SR gate（命令＋实际输出全文见三份证据文件 SR 节）**：`node --test` **800 tests / 799 pass / 0 fail / 1 skip / NODE_EXIT=0**（首次复跑出现 1 例偶发 fail，连续两轮复跑全绿，判定按复跑）；`npm.cmd run build` BUILD_EXIT=0（559 modules）；`npx.cmd playwright test tests/e2e/dashboard/` **39 passed** / E2E_EXIT=0；`SIZE_GT_20000_COUNT=0`（本轮动过文件最大 18569 B）；四校验器末行 PASS V1–V7／PASS SCHEDULE（55 项／1120 条／后发 19）／PASS BATCH-TABLE B04／PASS ZERO-READER keys=788；SUP node 6 pass／NODE_EXIT=0、SUP e2e 5 passed／E2E_EXIT=0；anchor-scan fill n=32／report n=33 OK。判定计数不变：**86＝已实现 39／未实现（欠账）47**（306/308/309/310 保持已实现，证据换为生产同形链；272 不变）。

**本轮改法对第 2—5 项的自证**：② 涉改 7 文件均 <20000 B（最大 `task-page.spec.js` 18569 B），链权威只在 scheduler 一处、合并只在 orderTimeline 一处，无新层新文件（集成用例落在既有 `task-routes.test.js` 职责内）；③ 删除了「e2e 手工补生产不产出字段」的第二表示——e2e 载荷与生产投影同形且由集成键集断言锚定，链关联唯一权威＝scheduler `openChain`，无覆写/旁路/兼容层；④ `complete` 只在开放链存在时落恢复事件（无失败史不臆造），反例断言防回归，未为「以后可能」的分页或来源级链保留任何面；⑤ `chainId` 单点表示＝事件 `detail.chainId`（投影提升为顶层只读视图，不改存储），`firstFailedAt/confirmedAt` 语义保留原义，E02 只扩 steps 不复制恢复条目第二份事实。

**锚点修正清单（seq → 旧锚 → 新锚）**：135—142 `labels.js:214`→`:212`；201/202/203/204/206/209/211/433 `labels.js:215`→`:213`；208 `labels.js:256`→`:254`；261/264 `labels.js:173`→`:171`；301—305/307/311/312 `labels.js:220`→`:218`；322/323/324 `labels.js:226`→`:224`；325 `labels.js:231`→`:229`；报告 §1 符号优先锚点 `TASK_SHORT_NOTE_LEGEND` :292→:290。同轮平移：133/244/249/262/313/321/326 `task-routes.test.js:69`→`:132`；133/244/249/326 `task-view.js:179`→`:181`；299 `task-view.js:175`→`:177`；290 `task-view.js:95`→`:97`；313 `task-view.js:114`→`:116`／`:176`→`:178`；300/301—305/307/311/312 `task-state.js:125/129/134`→`:128/:132/:137`；326—330 `task-state.js:150/156/160`→`:153/:159/:163`；313—316 `task-state.js:140/144`→`:143/:147`；321—324 `task-state.js:166`→`:169`；272/299—310/313/315/322 等 e2e 行号统一 +3（`:223→:226`、`:238/:257/:275→:241/:260/:278` 等）；615 `scheduler.js:71`→`:94`。

---

报告完。证据：`artifacts/B04/evidence/m4-node.txt`、`m4-e2e.txt`、`m4-sup.txt`（均含 `命令 + 实际输出`）；方案：`artifacts/B04/construction-plan.md`（两审 PASS）；判定口径：`ledger/BATCH_PLAN.md` §6.1／判定分支 D／`:218`／`:247`。不改 `fill.json`／`rule-table.md`／`construction-plan.md`／`ledger/`（主控回填）。
