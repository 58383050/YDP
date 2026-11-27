# B04 施工方案（抓取轮次与 S04 仪表盘）

- 依据：`AGENTS.md` §7.3；`ledger/SCHEDULE.md` §B04 与 §6；`ledger/BATCH_PLAN.md` §2/§6（含 6.1 待依赖三条件、判定分支 D、跨批可变文件锚定）/§8；`artifacts/B04/rule-table.md`（315 行，两审通过）与 `artifacts/B04/fill.json`（B04 账目唯一修改位置）。
- 本文件只回答四件事：模块怎么分、文件放哪里、怎么构建、每条规则落在哪个文件的哪个符号。
  **规则是什么、怎么判，一律回 `02_现行规则原件_已修正/` 与 `artifacts/B04/rule-table.md` 各行 loc/plan**，本文件不复述规则原文。
- 本文件是方案，不是证据；不改 `02`、`ledger/`、`tools/`、`artifacts/B04/fill.json`、`rule-table.md`、CSV，方案阶段零代码零账目变更。
- 判据 = 项目最高要求五项（`AGENTS.md` 顶部 2026-11-04 原文）；每项设计自证见 §17。
- 结构模板沿 `artifacts/B03/construction-plan.md`（只学结构，不抄结论）；prove-it 与批次收口的分账口径见 `artifacts/B03/prove-it-验收.md` §判据范围——**本批同理：任何里程碑验收 PASS 不构成批次收口依据**。

## 0. 一页结论

| 项 | 取值 |
|---|---|
| 交付形态 | 继承 B03 已定形态（本机 Node + 回环 Web、`node:sqlite`、Vue 2.7.16 + Vuetify 2.7.2），**零新增运行时依赖**（拼音表为仓内数据文件，见 §11 P5） |
| 规则落点 | 315 / 315 条各有一处主落点，见 §7；引用/汇总行（1015—1018、1067、1078）跟随被引行，不建第二套判定 |
| 模块数 | 服务端新增 2 域（`crawl` 12 文件、`logs` 4 文件）+ 服务端共用 `search-match.js`（拼音派生）与数据文件 `pinyin-table.json` + 6 份迁移（010—015，分配见 §4）；前端新增 `web/dashboard` 基表 22 文件（§6.1）＋随 M2 补登 `LogsModal.vue` 1＋§14.2 预拆派生文件（落地时补登）+ `shell` 2 模块（`scroll-visibility.js`、`error-report.js`）；既有文件增量接线 11 处（§2.4，其中 1 处为测试白名单登记表） |
| 需你裁定 | 0 项功能未决；`[选择]` 11 项（§11）自决供否决（拼音表数据文件不受 20 KB 钩子拦截，实核见 §18-1） |
| 待依赖预期 | seq 636—639（入流下游=瀑布流 B05，依赖点 seq 674；1067 汇总行跟随同判不独立登记）、seq 635（封面自动重试补齐=B06，依赖点 seq 747—749）；seq 1033 与 622 不设待依赖——承担链与断言全在本批，回填按 (a)(b)(c) 对实际产物判未实现/已实现（§10.4 承担链）；依赖批收口后由本批改判，不由他批代改 |
| 他批接缝 | B02（启动轮/准入/端口池/出网白名单）、B03（勾选集/右键菜单/行内状态/SSE/路由）、B05（瀑布流/发布排序 674/主题）、B06（下载两链分离/封面缓存）、B08（导出门控 seq 31）——§14.1 |

## 1. 范围与出口

### 1.1 本批负责（A 块，315 条）

| 项 | 条数 | 范围 |
|---|---:|---|
| B04-01 抓取轮次、全量重扫、排队与合并 | 271 | seq 131—142、197—455（M05 全部：轮次/队列/调度/统计 + S04 任务、成果、端口监控、运行状态四内页） |
| B04-02 抓取轮次的补充与边界 | 26 | seq 614—639（GM_F04：启动触发、范围决策、重扫队列、GM-324/325/326/327 门槛入流） |
| B04-03 抓取侧决定 | 5 | seq 1092/1100/1102/1104/1108（S04 保留、S09 删调度、S10-1/S11/S14 否定面） |
| B04-04 后台日志保留、内容与查看入口 | 4 | seq 825—828（GM_F15） |
| B04-05 引用记录（跟随同编号 G） | 4 | seq 1015—1018（跟随 131—134，不单独实现） |
| B04-06 抓取侧全局条目 | 3 | seq 1032/1033/1038（G04/G05/G11） |
| B04-07 抓取侧领域登记 | 2 | seq 1067/1078（RUN-01/RUN-12 汇总行，跟随被引行） |

### 1.2 本批接收（B 块，B04-R1…R6，归属 B02）

只验各该行 `artifacts/B02/rule-table.md` loc/plan 中**指向本批**的部分，执行口径：

| 行 | seq | 本批验什么 | 执行位置 |
|---|---|---|---|
| B04-R1 | 49 | plan(2) 四个替代能力之「S04-A 独立抓取仪表盘」在本批产物上入口可达、集中呈现可核信息（与 seq 1092 同一断言） | `tests/e2e/dashboard/shell.spec.js`（用例名含 `B04-R1`） |
| B04-R2 | 90 | plan(4) 新发现作品先过 GM-324/325 门控再入流——门控本体＝本批 `crawl/gates.js`（B02 ev 三列登记的承接目标）；以 B02 既有启动查新夹具注入未过门槛样本，断言不提前入流 | `tests/integration/crawl/b04-r2-seq90-gate.test.js` |
| B04-R3 | 594 | plan(4) 补扫作品照常过门控、不产生未过门控入流——同 R2 同一门槛实现（单一实现，不双计） | 同 R2 用例加补扫前置夹具 |
| B04-R4 | 818 | 本批只核「B04 新增后台任务（抓取轮次）经池仲裁以 background tier 共存、被压留置不丢失」；前台两类（预览/下载）发起方在 B05/B06，不代验 | `tests/integration/crawl/pool-coexistence.test.js` |
| B04-R5 | 820 | plan(1) 浏览器刷新不产生新轮——S04/前端建面后在真实前端上复核（与 seq 614/1100 同一判定、单一实现） | `tests/e2e/dashboard/shell.spec.js`（用例名含 `B04-R5`） |
| B04-R6 | 1081 | 与 seq 90 同组用例互认（双重登记），以 R2 同一运行证据覆盖两行、不双计 | 随 R2 证据 |

### 1.3 后发需求断言随批执行（SCHEDULE §6 @B04 十项）

SUP-03/07/12/14/15 随 M4（任务页与更早历史浏览面）；SUP-04/08/09/10 随 M5（成果页分页）；SUP-05 随 M1（调度三档与插队）。断言逐句回 `ledger/DECISION_LEDGER.md` §2（本方案不复述原文），用例名带 SUP 编号，落 `artifacts/B04/evidence/`，见 §10.3。

### 1.4 出口定义

1. 315 条逐条在 `fill.json` 有状态与证据（`文件:行`、符号字面或用例名），且断言的运行证据在 `artifacts/B04/evidence/` 可复跑；回填按判定分支 D 逐段判（§10.4）。
2. B04-R1…R6 有独立记录；SUP 十项有独立记录；SCHEDULE §6 十行与 315 行同时勾满才算批次收口。
3. 四支校验器仍 PASS（`verify-batch-plan` / `verify-schedule` / `verify-batch-table B04` / `verify-readers`）；`src/`、`tests/` 不进入任何机械校验的散文解析。

## 2. 运行形态与基线

### 2.1 形态（继承，不重述）

B03 形态（`artifacts/B03/construction-plan.md` §2）全部沿用：本机 Node 进程 + 同端口静态前端与 `/api`、`node:sqlite` 单文件库、`platform/http-get.js` 唯一出网点。B04 增量只有两块：

```
[本机 Node 进程]
    ├─ （既有）http / identity / attribution / account-health / library / artist-panel / platform
    ├─ crawl/   抓取轮次域：轮次、调度、队列、门槛入流、结算、统计、端口观测（新）
    ├─ logs/    日志域：保留 30 天、脱敏、查询、诊断包导出（新）
    └─ node:sqlite 增 010—015 六份迁移（012＝M2 结算增量；013＝port_observation（M3）、014＝ui_pref（M4）、015＝crawl_participation（M5），按 §4 显式分配表）
[浏览器]
    └─ #/dashboard  S04 独立抓取仪表盘（四内页：端口监控/抓取任务/抓取成果/运行状态）＋顶栏专属入口（新）
```

### 2.2 技术栈

零变化（`package.json` 不动）。不引入：调度库（cron/node-schedule——S09 明令删除定时，启动触发用既有 `startupRefresh` 链）、拼音库（§11 P5 自带数据表）、WebSocket（SSE 已够）、ORM。

### 2.3 构建与脚本

零变化：`npm run dev / build / start / test / test:e2e` 照旧。测试目录新增 `tests/unit/crawl`、`tests/unit/logs`、`tests/unit/web`（已有）、`tests/integration/crawl`、`tests/integration/logs`、`tests/e2e/dashboard/`。

### 2.4 既有文件增量接线（全部为内容层，回一审）

| 文件 | 改什么 | 唯一可 grep 字面（禁裸行号锚定） |
|---|---|---|
| `src/server/main.js` | 装配 crawl 域与 logs 域、启动窗 239 出口观测（先于资格核验）、启动轮登记 | `qualifyPixivPorts(auth.accountUid).then(() => startupRefresh.startRound())`（实核 1 命中；出口观测挂此链之前、crawl 轮次登记挂此链；crawl/logs routes 行插于 `createPanelRoutes` 行后） |
| `src/web/App.vue` | 内容槽增 `#/dashboard` 分支（含 `view:'task'`+`taskId` 消费：TasksPage 左栏选中该任务、TaskDetail 右栏展示，seq 278 双栏结构） | `<SourceButtons v-else :accounts="accounts" :refresh="refresh" />`（其上插入 dashboard 分支，骨架不动） |
| `src/web/shell/routes.js` | `parseHash` 增两个精确形态：`#/dashboard` 与 `/^\/dashboard\/task\/(\d+)$/`→`{page:'dashboard',view:'task',taskId:Number(m[1])}`（与既有 `/^\/review\/(\d+)$/` 同形；499 纪律：额外路径段、查询尾、非数字等非精确形态一律回 home，不猜测、不做 decode、无 URIError 路径）；`TARGETS` 增 `task` 一行（B03 账目 seq 123 登记的待依赖闭合）；**不注册 `notification`**（归 B08，B03 账目 seq 558「深链目标随 B08」，其 null 反馈保持不变） | `if (h === '/platform') return { page: 'platform' };`、`const TARGETS = {` |
| `src/web/shell/AppBar.vue` | 增 S04 专属入口按钮（seq 1092；与「画师」按钮同类构件） | `<v-btn text data-testid="panel-toggle" @click="togglePanel">画师</v-btn>`（旁并列新增，不重排既有项） |
| `src/web/shell/store.js` | 增 S04 会话内状态（选中内页、端口展开 ≤2、筛选、四页滚动、分栏比例会话值） | 既有 `getPanelUi` 导出旁新增独立命名导出，不改既有键 |
| `src/web/shell/stream`（`src/server/artist-panel/stream.js`） | 增事件常量 `CRAWL_CHANGED`（事件 `crawl-changed`，与既有 `panel-changed`/`review-changed` 同一条 SSE 流新增，不排类序） | 既有 `export const PANEL_CHANGED = 'panel-changed';` 与 `export const REVIEW_CHANGED = 'review-changed';` 两行（实核各 1 命中；`CRAWL_CHANGED` 常量行插于两者之后） |
| `src/web/artist-panel/ArtistRow.vue` | 画师行右键菜单增「全量重扫」项＋确认（seq 625；B03 只渲染、触发落 B04） | **新建**画师行右键菜单——`src/` 无既有 `contextmenu` 处理器（全树唯一命中在 `SourceButtons.vue:25`，属账号按钮，不复用）；按 GM-219 原文新建，施工时以新建处理器在 `ArtistRow.vue` 内给出唯一字面锚 |
| `src/web/artist-panel/RowStatus.vue` | 行内重扫/排队状态展示（seq 629；状态写入方是 B04，B03 只渲染——B03 方案 §13.1 已登记此接缝） | 既有行内状态标签组件插槽 |
| `src/server/artist-panel/query.js` | 画师列表名称匹配增拼音并集命中（354/355 列表面；连续包含语义不变 352，**多词 AND 不引入画师列表**，仅成果页 361） | `const hits = new Set(searchArtists(repo, needle).map((hit) => hit.artistId));`（实核 1 命中；拼音命中集并 `hits`） |
| `src/web/main.js` | 装配前端异常采集 `error-report.js`（seq 1104：采集→批量上报 `/api/logs/ui`） | `new Vue({`（实核 1 命中） |
| `src/server/platform/http-get.js` 调用方白名单 | `crawl/engine.js` 与 `crawl/port-observer.js` 加入出网白名单（工程守卫同步改） | `tests/unit/platform/egress-whitelist.test.js` 的调用方表 |

不改：`platform/port-pool.js`（分配/资格语义是 B02 权威；seq 239 的供给链在本批 crawl 域补齐，登记走池**既有** `setExitMapping` 唯一登记口，见 §8.6）、`platform/adapters/*`、`platform/works/admission.js`（准入权威，只引用）、`identity/*`（画师列表匹配扩展在 `artist-panel/query.js` 链上，不动 identity 写路径）、`attribution/*`。`platform/refresh.js` / `works/backfill.js` 仅接收组合根注入的**可选记录回调**（端口观测与队列投递接缝，§14.1），不改其判定与退避分支。

## 3. 模块划分

分界线沿「变什么」切：轮次生命周期、调度次序、队列、门槛、统计口径、结算、观测、日志各自独立成点。

### 3.1 新增模块表

| 模块 | 职责（一句话） | 拥有的表 | 对外 | 允许依赖 |
|---|---|---|---|---|
| `server/crawl` | 抓取轮次域：轮次与批次身份、三档调度与插队、重扫/补扫队列、GM-324/325 门槛统一入流、PID 结算、统计聚合、端口观测、参与记录与成果查询 | 010 全部 | `GET /api/dashboard/*`、`POST /api/crawl/rescan`、SSE `crawl-changed` | `db`、`platform`（engine 经 `http-get`；gates 读 `platform/works/admission` 判定结果——只调用其导出函数）、`identity`（只读勾选集与画师事实，经查询函数） |
| `server/logs` | 日志域：后台日志写入与 30 天保留、脱敏、可搜索查询、脱敏诊断包导出、前端异常接收持久化 | 011 全部 | `GET /api/logs`、`POST /api/logs/ui`（写，1104）、`POST /api/logs/export` | `db` |
| `web/dashboard` | S04 四内页与共用构件（其他来源分组、状态文案、格式化） | 无 | — | `shell`、`/api`、SSE |
| `server/search-match.js` | 中文显示名→拼音形式（全拼候选串＋逐字首字母缩写）的唯一派生纯函数，匹配按逐字读音集合推进、不枚举组合；数据文件 `server/pinyin-table.json` 同附 | 无 | 函数调用（消费方：`crawl/results.js`、`artist-panel/query.js`） | 无 |
| `web/shell/error-report.js` | 前端异常采集：`window.onerror`/`unhandledrejection`/`Vue.config.errorHandler` 统一入口、缓冲批量上报 `POST /api/logs/ui`（1104） | 无 | HTTP 上报 | 无 |
| `web/shell/scroll-visibility.js` | 滚动下行隐藏、上行立即重现的共用指令（四个独立作用域单一实现） | 无 | Vue 指令 | 无 |

### 3.2 硬纪律（沿 B03 §3.2，三条不变）

1. **表只有一个写者**：010 三域表只由 `crawl/repository.js` 写、011 只由 `logs/journal.js` 写、014 只由组合根注入的 prefs 读写器写；跨域只读走查询函数。
2. **同一规则只有一个实现点**：门槛入流只经 `crawl/gates.js`（seq 636 唯一权威，B02 的 90/594 与本批 1067 只引用）；统计口径只经 `crawl/counters.js`；PID 结算只经 `crawl/settlement.js`；端口分配只属 `platform/port-pool.js`（seq 239 的出口登记供给链在 `crawl/port-observer.js`，登记走池既有 `setExitMapping`，不建第二套资格判定）；调度三档只经 `crawl/scheduler.js`；拼音派生只经 `server/search-match.js`；成果页先筛后分页只经 `crawl/results.js`；画师列表名称匹配只经既有 `artist-panel/query.js` 链（`searchArtists` SQL 为包含执行体，拼音命中由 query.js 并集，多词 AND 不引入画师列表）；滚动显隐只经 `shell/scroll-visibility.js`；S04 状态短标签只经 `dashboard/labels.js`；千分位/单位同行只经 `dashboard/format.js`；配色尺寸只经 `tokens.json`。§7 表是这一点的逐条版本。
3. **依赖单向**：`web → /api → routes → 服务/纯函数 → repository → db`；域间只调用对方导出的用例函数；禁反向 import。

### 3.3 跨域调用点（沿 B03 §3.3 登记式，新增行如下）

| 调用方 | 被调用 | 用途 |
|---|---|---|
| `crawl/scheduler.js` | `identity` 勾选集只读查询 | SUP-05 三档判定输入（勾选/曾勾选/从未勾选） |
| `crawl/gates.js` | `platform/works/admission.js` 准入判定结果（只读其导出） | seq 636 统一入流前置（不复制准入） |
| `crawl/engine.js` | `platform/http-get.js` | 抓取出网唯一通道（白名单 +1） |
| `crawl/port-observer.js` | `platform/port-pool.js` **既有 API**：登记走 `setExitMapping`（唯一登记口，池头注已指定本批 seq 239 为供给方）、隔离三态读 `exitSharedWithOtherAccount`（唯一生产读点，r6 R3-B01 链）；**不新增池读取面、不改池**（§8.6） |
| `crawl/results.js` | `server/search-match.js` | 成果页拼音形式筛选（354/355 成果面，先筛后分页链 §8.9） |
| `artist-panel/query.js` | `server/search-match.js` | 画师列表拼音并集命中（354/355 列表面） |
| `crawl/queue.js` | `crawl/engine.js#enqueueRescan` | 队列投递到执行编排 |
| `platform/refresh.js` / `works/backfill.js`（经组合根注入可选回调） | `crawl/port-observer.js#record`、`crawl/queue.js#enqueue` | 既有 B02 链的观测登记与补扫入队（不改其判定） |
| `logs/journal.js` | —（被 `crawl/engine.js`、`crawl/queue.js` 调用 `append`） | seq 630 等完成落日志（共用同一存储，seq 827/828 同源） |
| `web/dashboard/*` | `shell/scroll-visibility.js`、`dashboard/labels.js`、`dashboard/format.js` | 共用纯函数（各单一实现；文本匹配已全部服务端化，web 不再依赖 search-match） |

## 4. 数据所有权与表

只列表、键、归属；非键列由具体 seq 推出，**不预置没有 seq 支撑的列**。本批已落 `010/011/012`；`013/014/015` 按 §4 显式分配表预留（M3/M4/M5 各一号，且号序＝落地序），不改 001—009（D2 沿用）。

**编号硬约束（2026-11-11 主控裁定，M2 一审 r2 P4 触发；二审 r1 E4 修订为显式分配）**：`src/server/db.js:55—56` 为 `if (version <= current) continue`，**同一 `user_version` 只能有一份迁移文件**——后加的同号文件在任何已到该版本的库上被静默跳过（`:51` 的 fail-fast 不触发，故障静默）。已落：`010_crawl.sql`（M1 五表）→ `011_logs.sql`（M2 日志域）→ `012_crawl_settlement.sql`（M2 结算增量：`crawl_work.settlement` 列 ＋ `crawl_round_stat` 表）。

**迁移号显式分配表（唯一权威表示；按里程碑顺序预先分配、互不占用）**：

| 迁移号 | 文件 | 归属里程碑 |
|---|---|---|
| 013 | `013_port_observation.sql` | M3（端口观测表） |
| 014 | `014_ui_pref.sql` | M4（UI 偏好） |
| 015 | `015_crawl_participation.sql` | M5（成果页参与表） |

**号序必须与落地序严格一致，且严格递增**（不是「只要唯一即可」）。理由在 `src/server/db.js:43—64` 的 `migrate()` 四步：①`:44` `const current = getUserVersion(db)` 读库的 `user_version`；②`:45—49` 扫目录、`:49` `maxVersion` ＝**文件名最大号**；③`:51—53` `current > maxVersion` 才 fail-fast（**目录最大号不因后补低号而变小，所以这条不会触发**）；④`:54—61` 逐份应用，`:56` `if (version <= current) continue`、`:60` 每份应用后 `PRAGMA user_version = ${version}`——即 `user_version` 恒等于**已应用的最大号**。因此后落地的低号文件满足 `version <= current` 被**静默跳过**。由此得两条：① 同一号只归一个里程碑；② **后施工的里程碑只能取比先前已落号更大的号**，不得插号、不得回头补低号（二审 r1 E4 与一审 r5 候选阻断同因：把 014 分给 M5、015 分给 M4 时，M4 先落地推进到 15，M5 后加 014 即被跳过，`crawl_participation` 永不建表）。原「新增迁移一律取当前最大号 + 1」规则作废——它与本表冲突时以本表为准，本表已把后续号一次排定。

本节的**取代效力**：`010_crawl.sql` 头注「`crawl_round_stat` 属 M2、`port_observation` 属 M3、`crawl_participation` 属 M5，随其里程碑追加」是 M1 期的历史记录，已被本节取代——该迁移此后**不再追加任何新表**；原文保留不改，以保证已应用迁移的字节不变（改注释会让「010 与 HEAD 逐字节一致」的证据失效）。

| 迁移 | 表 | 主键 / 唯一 | 归属 | 服务的规则组（seq 例） |
|---|---|---|---|---|
| 010_crawl.sql | `crawl_round` | id；唯一(batch_id) | crawl | 轮次与批次身份 207/248/614/638/639 |
| | `crawl_task` | id；idx(artist_id,round_id)、idx(status) | crawl | 任务行 131/132、三档 SUP-05、行级状态（B03 只渲染） |
| | `crawl_task_event` | id；idx(task_id,ts) | crawl | 失败/恢复事件 133/299—312 |
| | `crawl_work` | id；唯一(round_id,source,work_id) | crawl | 候选/收录/去重/发布 136—142、197—211、636—639 |
| | `crawl_participation` | PK(batch_id,artist_id,source) | crawl | 成果页参与 341—347、362—364、383（**M5 建 `015_crawl_participation.sql`（预留号），不追加进 010**） |
| | `rescan_queue` | id；idx(artist_id,status) | crawl | 重扫队列 624—634 |
| | `port_observation` | id；idx(port,ts) | crawl | 端口监控 215—247、seq 239 出口登记与冲突证据（exit_ip/verified 列支撑可验证出口互异）（**M3 建 `013_port_observation.sql`（预留号），不追加进 010**） |
| 011_logs.sql | `log_entry` | id；idx(ts) | logs | 825—828、630、1104（后台持久化载体） |
| 012_crawl_settlement.sql | `crawl_round_stat` | id；idx(round_id,taken_at) | crawl | 轮次快照 207/244/249（只追加不改写）；同迁移 `ALTER TABLE crawl_work ADD COLUMN settlement`（259 结算状态机） |
| 014_ui_pref.sql | `ui_pref` | key PK | crawl（组合根注入读写器） | 282 分栏比例跨重启；SUP-11/13 五类之「UI 偏好」承载；B05 明暗主题（seq 128）届时加自身 key 行 |

## 5. 接口面与界面边界

### 5.1 端点（全部 JSON，`/api` 前缀；全部只读除注明外）

| 方法 | 路径 | 所属 | 性质 |
|---|---|---|---|
| GET | `/dashboard/ports` | crawl | 端口监控只读（池状态视图：既有 `exitSharedWithOtherAccount`/`setExitMapping` 事实 ＋ `port_observation` 聚合；seq 212—247） |
| GET | `/dashboard/tasks`、`/dashboard/tasks/:id` | crawl | 任务清单与详情（四类默认过滤 131、来源进度 262、历史轮次 244/249、事件 299） |
| GET | `/dashboard/results?sources=&q=&page=` | crawl | 成果页**先筛后分页**唯一出口（341—347、364、435）：来源 OR（364/378）× 文本多词 AND（361/375）× 拼音形式（354/355 经 SM）→ 筛后集合按 CR=20 分页（366 D012）；载荷含 `total/page/pageSize` |
| GET | `/dashboard/runtime` | crawl | 运行状态（134/263/268；缓存健康读 platform/cache-governor 既有只读面） |
| POST | `/crawl/rescan` | crawl | 写（seq 625 右键确认后提交；经 `rescan_queue`，**无取消排队入口** seq 627） |
| GET/PUT | `/ui-prefs/:key` | crawl | 282 分栏比例（仅 `task_split_ratio` 一个 key，B05 再加自己的） |
| GET | `/logs?q=&category=` | logs | 827 可搜索查询 |
| POST | `/logs/ui` | logs | 写（1104 前端异常采集批量上报；服务端唯一脱敏器后落 `log_entry`，与引擎日志同表同保留） |
| POST | `/logs/export` | logs | 写（828 脱敏诊断包导出；门控依据＝G-CAND-36=A 后发覆盖登记，最终验收证据所在批 B08 已三列登记） |

**没有**端点：手动触发新一轮查新、手动重试按钮后端、取消排队、暂停/终止任务、端口测连通（seq 49 甲段）、诊断/统计独立页数据源（S10-1/S11）、任何 S04 触发的探活/下载/缓存清理（seq 212/218/258/263 只读纪律）。

### 5.2 推送

单条 SSE（既有 `stream.js`）增事件 `crawl-changed`：载荷「变了什么」（任务/轮次/参与/端口观测的变更提示），前端收到后重取对应 GET。S04 打开期间的自动刷新（seq 218）只经 SSE+重取，不主动探测。

### 5.3 S04 只读纪律（本批界面动作分档，沿 B03 §5.3 口径）

| 档 | 动作 | 是否出网 |
|---|---|---|
| 自动 | S04 打开/切内页/滚动/展开收起/筛选/搜索/SSE 到达后重取 | 否，只读本地 `/api` |
| 自动 | 前端异常批量上报（1104，`error-report.js` 缓冲后 POST `/logs/ui`） | 仅本地回环 `/api`，无平台出网 |
| 提交 | 画师列表右键→确认→全量重扫（seq 625） | 是（经队列，出网在引擎执行时经 `http-get`，依据为 GM-218 原文，不属 C12） |
| 提交（他批） | 点下载（B06）、导出诊断包的取数（本批只读本地日志） | — |

S04 内**永不**出现：探活、重试按钮、端口切换、缓存清理、Cookie 刷新、跳过/排除控件（seq 212/218/222/258/263/268/635 的负向断言即此清单的逐条枚举）。

### 5.4 路由与入口

- `#/dashboard`（S04 唯一入口形态；四内页切换为 S04 内容区顶部紧凑横向页签 seq 271，**不进**全局顶栏 seq 254）。
- `TARGETS` 增 `` task: (id) => `#/dashboard/task/${id}` `` 一行（id 为 S04 任务数值 id，**不用 `encodeURIComponent`**）：B03 `RowStatus.vue` 的 `openTarget('task', task.id)` 由此从 null 变为可达（B03 账目 seq 123/1008 登记的待依赖闭合）；`parseHash` 增精确形态 `#/dashboard/task/:id`（`/^\/dashboard\/task\/(\d+)$/`＋`Number`，与既有 review 形态同风格）→`{page:'dashboard',view:'task',taskId}`（499：仅精确形态，不猜测）。断言四条：正常 id 命中；`/dashboard/task/123/extra` 回 home；`/dashboard/task/123?x=1` 回 home；非数字回 home。消费链＝App.vue dashboard 分支→TasksPage 左栏选中该任务→TaskDetail 右栏展示（seq 278 双栏；验收＝同一画师同一轮次/任务 ID 同一任务，seq 123 plan(1)）。`notification` 不在本批注册（归 B08，B03 账目 seq 558「深链目标随 B08」），其 null→「该报错暂不可处理」反馈保持不变。
- 日志查看入口（seq 827）：顶栏「日志」按钮 → 居中模态（与 `SourceManagerModal` 同类构件），可搜索；**不是独立页面**（S11 负向不触发），不在 S04 四内页之列（seq 268 内容归属不被扩充）。`[选择]` 见 §11 P4。

## 6. 前端结构

### 6.1 `web/dashboard/`（基表 22 文件；`LogsModal.vue` 随 M2 落地补登，§14.2 预拆派生文件随落地补登）

| 文件 | 承载（一句话） |
|---|---|
| `DashboardPage.vue` | S04 壳：四页签命名/顺序/紧凑横排（269—271）、默认页与重开（276/250）、页签滚动显隐（275）、四页滚动记忆（274）、同会话上下文（277）、主题适配（251）、无大标题（252 负向）、页签不上顶栏（254 负向）、无手动重试（258 负向） |
| `PortMonitorPage.vue` | 端口监控内页容器：首屏默认（212）、分组（213/242）、排序（216/240）、双卡上限（223/231）、自动刷新（218）、跨页展开记忆（273）、空态（247）、响应式（214/245） |
| `PortCard.vue` | 端口卡：首层信息（215）、三信息区（241）、状态/短句/标识（226—230/232）、429 阶段与恢复（222/234）、节点（235—237）、时间窗（220）、过期（219/224）、标题栏交互（255）、独立边框（434）、零请求（232）、错误摘要脱敏（246）、频率异常（226） |
| `PortCardDetail.vue` | 原位展开详情：事件列表（221）、排序（233）、原位布局（225/217）、请求记录筛选 |
| `RuntimePage.vue` | 运行状态内页：监控信息（134）、缓存健康（263）、内容归属（268） |
| `TasksPage.vue` | 抓取任务内页左栏与骨架：双栏（278—280）、可拖分栏（279/284/285）、比例记忆与持久化（281/282）、窄屏二级视图（283）、左栏搜索筛选显隐（286）、任务行（132）、最近完成过滤（260）、跨页返回恢复（272）、无弹窗（618 负向） |
| `TaskDetail.vue` | 右栏详情宿主：任务身份定位（131）、手风琴分组（287—289）、跨任务继承（288）、历史轮次区（244/249） |
| `TaskGroups.vue` | 右栏上下分组开合细则（287/289/288 的开合与显隐） |
| `TaskSourceProgress.vue` | 「当前任务及来源进度」组：各来源进度（262/135—142 展示面）、纵排与异常自动展开（290—298）、封面占位（622/635） |
| `TaskFailureTimeline.vue` | 「失败与恢复」组：统一时间线（299—312）、恢复聚合（306—312）、单开/保展/不锚定（300—305） |
| `TaskLastRound.vue` | 「最近一轮成果」组：来源区（313—319）、来源卡与通栏（315—318）、双单位/分类/未知总数（201—204/209）、三卡布局（433） |
| `TaskRoundSummary.vue` | 整轮可信汇总：直接全显（320 展示面）、重点卡+明细（321—325）、最近一轮三卡零间距（432） |
| `TaskHistory.vue` | 「更早抓取历史」组：排序（326）、默认摘要（327）、多开（328）、独立收起（329）、轮内来源分区（330）、空历史禁用与「暂无记录」（SUP-03） |
| `ResultsPage.vue` | 抓取成果内页骨架：批次总览层级（341）、搜索栏位置（357）、跨页记忆/滚动/定位（378—382）、总览滚走（430）、页码分页与钳制（SUP-04/09/10）——只消费服务端载荷 `total/page/pageSize`，不本地切页（P11） |
| `ResultsArtistGroups.vue` | 画师分组：两级结构（342—346）、参与筛选（347）、展开保留（359/383）、实时入列（383）、可信更新（384）、跨页返回收起（SUP-08） |
| `ResultsSearchBar.vue` | 成果页搜索：即时筛选（348—356）、空态（356）、显隐（358）、无匹配计数（360/377 负向）、多词 AND 展示联动（361） |
| `ResultsSourceFilter.vue` | 来源筛选：入口/多选/OR/组合 AND（362—368/364）、排布与显隐（369—372）、已选计数（373—376）、跨页记忆（378）——选择状态随请求参数交服务端 `crawl/results.js` 执行（364/366），本地不过滤集合 |
| `NewArtistToasts.vue` | 新画师提示区：生成/可见性/排序/限高/锚点/暂停/移除/动画/滚动条/失败反馈全族（385—429） |
| `BatchKpiCards.vue` | 批次三 KPI 卡：零间距/竖线/外框/圆角/色阶（431—455）、千分位（443）、核实时间行（445—448）、变更高亮（441/450）、负向（437/444/451） |
| `OtherSourcesGroup.vue` | 「其他来源」统一分组（全 UI 共用）：注册表驱动（331—340）、空态隐藏（334）、跨画师继承（338/339）、稳定排序（340） |
| `labels.js` | S04 状态短标签唯一出处（六处固定用词 261、说明层级 264、失败文案 421—423 文案） |
| `format.js` | 数值呈现唯一出处：千分位（443）、数值+单位同行（439）、未知态（不得 0 代） |

### 6.2 状态归属

| 状态 | 存哪 | 生命周期 |
|---|---|---|
| 轮次/任务/事件/候选/参与/重扫队列/端口观测/日志 | sqlite（迁移归属见 §4 分配表：010 轮次·任务·事件·候选·重扫队列、011 日志、012 结算状态·轮次快照、013 端口观测（M3）、015 参与表（M5）；不在此重复列举） | 持久 |
| 分栏比例 | sqlite `ui_pref`（014） | 跨刷新/重启（282） |
| 选中内页、端口展开、四页滚动、筛选与搜索词、成果页页码与来源选择、提示区 | `shell/store.js` | 同次运行（重启清空：SUP-09 页码回 1、D014 任务不恢复） |
| 提示计时/暂停/锚点 | 组件内 | 提示生命周期（388—412） |

### 6.3 视觉常量

`tokens.json` 唯一出处。S04 全部取既有令牌：`gapPx:8`、`radiusPx:6`、`motionMs:150`（seq 404/405 直接命中既有值，**不新增第二处 150ms 表示**）、`fastScroll` 族（seq 416—419 的 5/8/14/32px 中 8/14 已有，5px 常态宽与 32px 最短为新增键，登记入 `fastScroll` 同族）、明暗两套 colors。**不引入 Vuetify 默认 `#1976D2`**（AGENTS.md §0 已登记缺口不扩散）；确需新状态色时按冻结原件 `ydStyle`/`customStyle` 同类构件取值并登记进 `tokens.json`，组件零字面色值。S04 不自带字体/阴影/圆角体系（seq 251 沿用原瀑布流主题变量，B05 建面时同一来源对齐）。

## 7. 逐条落点表（315 条）

用法：按 seq 回 `artifacts/B04/rule-table.md` 读该行 loc/plan；本表只给落点与层，不重复判定。
缩写（前缀 `src/server/`）：`R`=crawl/rounds.js、`S`=crawl/scheduler.js、`SC`=crawl/scope.js、`Q`=crawl/queue.js、`G`=crawl/gates.js、`E`=crawl/engine.js、`C`=crawl/counters.js、`ST`=crawl/settlement.js、`RS`=crawl/results.js、`PO`=crawl/port-observer.js、`REPO`=crawl/repository.js、`CR`=crawl/routes.js、`LJ`=logs/journal.js、`LQ`=logs/query.js、`LD`=logs/diagnostics.js、`LR`=logs/routes.js、`SM`=search-match.js（拼音派生，数据文件 pinyin-table.json 同附）、`AQP`=artist-panel/query.js、`M10/11/12/13/14/15`=db/migrations/010_crawl.sql/011_logs.sql/012_crawl_settlement.sql/013_port_observation.sql/014_ui_pref.sql/015_crawl_participation.sql。
（前缀 `src/web/`）：`DP`=dashboard/DashboardPage.vue、`PM`=dashboard/PortMonitorPage.vue、`PC`=dashboard/PortCard.vue、`PD`=dashboard/PortCardDetail.vue、`RT`=dashboard/RuntimePage.vue、`TP`=dashboard/TasksPage.vue、`TD`=dashboard/TaskDetail.vue、`TG`=dashboard/TaskGroups.vue、`TSP`=dashboard/TaskSourceProgress.vue、`TFT`=dashboard/TaskFailureTimeline.vue、`TLR`=dashboard/TaskLastRound.vue、`TRS`=dashboard/TaskRoundSummary.vue、`TH`=dashboard/TaskHistory.vue、`RSP`=dashboard/ResultsPage.vue、`RAG`=dashboard/ResultsArtistGroups.vue、`RSB`=dashboard/ResultsSearchBar.vue、`RSF`=dashboard/ResultsSourceFilter.vue、`NAT`=dashboard/NewArtistToasts.vue、`BKC`=dashboard/BatchKpiCards.vue、`OSG`=dashboard/OtherSourcesGroup.vue、`LM`=dashboard/LogsModal.vue、`LAB`=dashboard/labels.js、`FMT`=dashboard/format.js、`SV`=shell/scroll-visibility.js、`ERP`=shell/error-report.js、`STORE`=shell/store.js、`RTE`=shell/routes.js、`TOK`=shell/tokens.json、`AR`=artist-panel/ArtistRow.vue、`ROWST`=artist-panel/RowStatus.vue。
`EV`=`artifacts/B04/`（登记型/负向枚举的证据载体）。`负向`=只验不存在；`跟随`=不单独实现、验收跟随被引 seq。一条规则只认定第一个文件为主落点。

| seq | 规则ID | 主落点 | 次落点 | 层 |
|---:|---|---|---|---|
| 131 | G-CAND-138 | TP | C | UI/SRV |
| 132 | G-CAND-139 | TP | CR | UI/SRV |
| 133 | G-CAND-140 | TFT | CR | UI/SRV |
| 134 | G-CAND-141 | RT | PO | UI/SRV |
| 135 | G-CAND-142 | TSP | CR | UI/SRV |
| 136 | G-CAND-143 | C | TSP | SRV/UI |
| 137 | G-CAND-144 | TSP | C | UI/SRV |
| 138 | G-CAND-145 | C | TSP | SRV/UI |
| 139 | G-CAND-146 | TSP | C | UI/SRV |
| 140 | G-CAND-147 | TSP | — | UI |
| 141 | G-CAND-148 | TSP | — | UI |
| 142 | G-CAND-149 | TSP | — | UI（负向） |
| 197 | G-CAND-205 | C | — | SRV |
| 198 | G-CAND-206 | C | — | SRV |
| 199 | G-CAND-207 | C | — | SRV |
| 200 | G-CAND-208 | C | — | SRV |
| 201 | G-CAND-209 | TLR | — | UI |
| 202 | G-CAND-210 | TLR | ST | UI |
| 203 | G-CAND-211 | TLR | — | UI |
| 204 | G-CAND-212 | TLR | — | UI |
| 205 | G-CAND-213 | ST | TLR | SRV/UI |
| 206 | G-CAND-214 | TLR | — | UI |
| 207 | G-CAND-215 | R(M10) | TH | DB/SRV+UI |
| 208 | G-CAND-216 | C | TP | SRV/UI（定界） |
| 209 | G-CAND-217 | TLR | — | UI |
| 210 | G-CAND-218 | C | E | SRV |
| 211 | G-CAND-219 | TLR | — | UI |
| 212 | G-CAND-220 | PM | DP | UI |
| 213 | G-CAND-221 | PC | PO | UI/SRV |
| 214 | G-CAND-222 | PC | — | UI |
| 215 | G-CAND-223 | PC | PO | UI/SRV |
| 216 | G-CAND-224 | PM | — | UI |
| 217 | G-CAND-225 | PC | — | UI |
| 218 | G-CAND-226 | PM | — | UI |
| 219 | G-CAND-227 | PC | — | UI |
| 220 | G-CAND-228 | PC | PO | UI/SRV |
| 221 | G-CAND-229 | PD | PO | UI/SRV |
| 222 | G-CAND-230 | PC | PO | UI/SRV |
| 223 | G-CAND-231 | PM | — | UI |
| 224 | G-CAND-232 | PC | PO | UI/SRV |
| 225 | G-CAND-233 | PC | — | UI |
| 226 | G-CAND-238 | PC | — | UI |
| 227 | G-CAND-239 | PC | — | UI |
| 228 | G-CAND-240 | PC | — | UI |
| 229 | G-CAND-241 | PC | — | UI |
| 230 | G-CAND-242 | PC | S | UI/SRV |
| 231 | G-CAND-243 | PM | — | UI |
| 232 | G-CAND-244 | PC | — | UI |
| 233 | G-CAND-245 | PD | — | UI |
| 234 | G-CAND-246 | PC | — | UI |
| 235 | G-CAND-247 | PC | — | UI |
| 236 | G-CAND-248 | PC | — | UI |
| 237 | G-CAND-249 | PC | — | UI |
| 238 | G-CAND-250 | PC | — | UI（负向） |
| 239 | G-CAND-251 | PO | — | SRV |
| 240 | G-CAND-252 | PM | — | UI |
| 241 | G-CAND-253 | PC | — | UI |
| 242 | G-CAND-254 | PM | — | UI |
| 243 | G-CAND-255 | RS | RSP | SRV/UI |
| 244 | G-CAND-256 | TD | TH | UI |
| 245 | G-CAND-257 | PM | — | UI |
| 246 | G-CAND-258 | PC | — | UI |
| 247 | G-CAND-259 | PM | — | UI |
| 248 | G-CAND-260 | R | C | SRV |
| 249 | G-CAND-261 | TD | — | UI |
| 250 | G-CAND-262 | DP | — | UI |
| 251 | G-CAND-263 | DP | TOK | UI |
| 252 | G-CAND-264 | DP | — | UI（负向） |
| 253 | G-CAND-266 | EV | — | 登记 |
| 254 | G-CAND-267 | DP | — | UI（负向） |
| 255 | G-CAND-268 | PC | — | UI |
| 256 | G-CAND-269 | EV | — | 登记 |
| 257 | G-CAND-270 | EV | — | UI（负向·交付物清单） |
| 258 | G-CAND-271 | DP | — | UI（负向） |
| 259 | G-CAND-273 | ST | C | SRV |
| 260 | G-CAND-274 | TP | C | UI/SRV |
| 261 | G-CAND-275 | LAB | — | UI |
| 262 | G-CAND-276 | TSP | CR | UI/SRV |
| 263 | G-CAND-277 | RT | — | UI/SRV |
| 264 | G-CAND-278 | LAB | — | UI |
| 265 | G-CAND-279 | EV | — | 登记 |
| 266 | G-CAND-280 | EV | — | 登记 |
| 267 | G-CAND-281 | DP | TP/RSP | UI |
| 268 | G-CAND-282 | RT | — | UI |
| 269 | G-CAND-283 | DP | — | UI |
| 270 | G-CAND-284 | DP | — | UI |
| 271 | G-CAND-285 | DP | — | UI |
| 272 | G-CAND-286 | TP | STORE | UI |
| 273 | G-CAND-287 | PM | STORE | UI |
| 274 | G-CAND-288 | DP | STORE | UI |
| 275 | G-CAND-289 | DP | SV | UI |
| 276 | G-CAND-290 | DP | — | UI |
| 277 | G-CAND-291 | DP | STORE | UI |
| 278 | G-CAND-292 | TP | — | UI |
| 279 | G-CAND-293 | TP | — | UI |
| 280 | G-CAND-294 | TP | — | UI |
| 281 | G-CAND-295 | TP | STORE | UI |
| 282 | G-CAND-296 | TP | M14/CR | UI/DB |
| 283 | G-CAND-297 | TP | — | UI |
| 284 | G-CAND-298 | TP | — | UI |
| 285 | G-CAND-299 | TP | — | UI |
| 286 | G-CAND-300 | TP | SV | UI |
| 287 | G-CAND-301 | TG | — | UI |
| 288 | G-CAND-302 | TG | — | UI |
| 289 | G-CAND-303 | TG | — | UI |
| 290 | G-CAND-304 | TSP | — | UI |
| 291 | G-CAND-305 | TSP | — | UI |
| 292 | G-CAND-306 | TSP | — | UI |
| 293 | G-CAND-307 | TSP | — | UI |
| 294 | G-CAND-308 | TSP | — | UI |
| 295 | G-CAND-309 | TSP | — | UI |
| 296 | G-CAND-310 | TSP | — | UI |
| 297 | G-CAND-311 | TSP | — | UI |
| 298 | G-CAND-312 | TSP | — | UI |
| 299 | G-CAND-313 | TFT | CR | UI/SRV |
| 300 | G-CAND-314 | TFT | — | UI |
| 301 | G-CAND-315 | TFT | — | UI |
| 302 | G-CAND-316 | TFT | — | UI |
| 303 | G-CAND-317 | TFT | — | UI |
| 304 | G-CAND-318 | TFT | — | UI |
| 305 | G-CAND-319 | TFT | — | UI |
| 306 | G-CAND-320 | TFT | E | UI/SRV |
| 307 | G-CAND-321 | TFT | — | UI |
| 308 | G-CAND-322 | TFT | — | UI |
| 309 | G-CAND-323 | TFT | — | UI |
| 310 | G-CAND-324 | TFT | — | UI |
| 311 | G-CAND-325 | TFT | — | UI |
| 312 | G-CAND-326 | TFT | — | UI |
| 313 | G-CAND-327 | TLR | — | UI |
| 314 | G-CAND-328 | TLR | — | UI |
| 315 | G-CAND-329 | TLR | — | UI |
| 316 | G-CAND-330 | TLR | — | UI |
| 317 | G-CAND-331 | TLR | — | UI |
| 318 | G-CAND-332 | TLR | — | UI |
| 319 | G-CAND-333 | TLR | — | UI |
| 320 | G-CAND-334 | C | TRS | SRV/UI |
| 321 | G-CAND-335 | TRS | — | UI |
| 322 | G-CAND-336 | TRS | — | UI |
| 323 | G-CAND-337 | TRS | C | UI/SRV |
| 324 | G-CAND-338 | TRS | — | UI |
| 325 | G-CAND-339 | TRS | — | UI |
| 326 | G-CAND-340 | TH | CR | UI/SRV |
| 327 | G-CAND-341 | TH | — | UI |
| 328 | G-CAND-342 | TH | — | UI |
| 329 | G-CAND-343 | TH | — | UI |
| 330 | G-CAND-344 | TH | — | UI |
| 331 | G-CAND-345 | OSG | — | UI（架构） |
| 332 | G-CAND-346 | OSG | — | UI |
| 333 | G-CAND-347 | OSG | — | UI |
| 334 | G-CAND-348 | OSG | — | UI |
| 335 | G-CAND-349 | OSG | — | UI |
| 336 | G-CAND-350 | OSG | — | UI |
| 337 | G-CAND-351 | OSG | — | UI |
| 338 | G-CAND-352 | OSG | — | UI |
| 339 | G-CAND-353 | OSG | — | UI |
| 340 | G-CAND-354 | OSG | — | UI |
| 341 | G-CAND-355 | RSP | RS | UI/SRV |
| 342 | G-CAND-356 | RAG | — | UI |
| 343 | G-CAND-357 | RAG | — | UI |
| 344 | G-CAND-358 | RAG | — | UI |
| 345 | G-CAND-359 | RAG | — | UI |
| 346 | G-CAND-360 | RAG | RS | UI/SRV |
| 347 | G-CAND-361 | RAG | RS | UI/SRV |
| 348 | G-CAND-362 | RSB | — | UI |
| 349 | G-CAND-363 | RSB | — | UI |
| 350 | G-CAND-364 | RS | SM | SRV（unit） |
| 351 | G-CAND-365 | RS | — | SRV（unit） |
| 352 | G-CAND-366 | AQP | — | SRV（unit） |
| 353 | G-CAND-367 | RS | — | SRV（unit） |
| 354 | G-CAND-368 | SM | RS/AQP | SRV（unit） |
| 355 | G-CAND-369 | SM | RS/AQP | SRV（unit） |
| 356 | G-CAND-370 | RSB | — | UI |
| 357 | G-CAND-371 | RSB | — | UI |
| 358 | G-CAND-372 | RSB | SV | UI |
| 359 | G-CAND-373 | RAG | — | UI |
| 360 | G-CAND-374 | RSB | — | UI（负向） |
| 361 | G-CAND-375 | RS | — | SRV（unit） |
| 362 | G-CAND-376 | RSF | RS | UI/SRV |
| 363 | G-CAND-377 | RSF | — | UI |
| 364 | G-CAND-378 | RS | RSF | SRV/UI |
| 365 | G-CAND-379 | RSF | — | UI |
| 366 | G-CAND-380 | RSF | RS | UI/SRV |
| 367 | G-CAND-381 | RSF | — | UI |
| 368 | G-CAND-382 | RSF | — | UI |
| 369 | G-CAND-383 | RSF | — | UI |
| 370 | G-CAND-384 | RSF | SV | UI |
| 371 | G-CAND-385 | RSF | — | UI |
| 372 | G-CAND-386 | RSF | — | UI |
| 373 | G-CAND-387 | RSF | — | UI |
| 374 | G-CAND-388 | RSF | — | UI |
| 375 | G-CAND-389 | RSF | — | UI |
| 376 | G-CAND-390 | RSF | — | UI |
| 377 | G-CAND-394 | RSF | — | UI（负向） |
| 378 | G-CAND-395 | RSP | STORE | UI |
| 379 | G-CAND-396 | RSP | — | UI |
| 380 | G-CAND-397 | RAG | RSP | UI |
| 381 | G-CAND-398 | RAG | — | UI |
| 382 | G-CAND-399 | RSP | — | UI |
| 383 | G-CAND-400 | RAG | RS | UI/SRV |
| 384 | G-CAND-401 | RAG | E | UI/SRV |
| 385 | G-CAND-402 | NAT | — | UI |
| 386 | G-CAND-403 | NAT | — | UI |
| 387 | G-CAND-404 | NAT | — | UI |
| 388 | G-CAND-405 | NAT | — | UI |
| 389 | G-CAND-406 | NAT | — | UI（unit 计时） |
| 390 | G-CAND-407 | NAT | — | UI（unit 计时） |
| 391 | G-CAND-408 | NAT | — | UI |
| 392 | G-CAND-409 | NAT | RS | UI/SRV |
| 393 | G-CAND-410 | NAT | — | UI（unit 计时） |
| 394 | G-CAND-411 | NAT | — | UI |
| 395 | G-CAND-412 | NAT | — | UI |
| 396 | G-CAND-413 | NAT | — | UI |
| 397 | G-CAND-414 | NAT | — | UI |
| 398 | G-CAND-415 | NAT | — | UI |
| 399 | G-CAND-416 | NAT | — | UI |
| 400 | G-CAND-417 | NAT | — | UI |
| 401 | G-CAND-418 | NAT | — | UI |
| 402 | G-CAND-419 | NAT | — | UI |
| 403 | G-CAND-420 | NAT | — | UI |
| 404 | G-CAND-421 | NAT | TOK | UI |
| 405 | G-CAND-422 | TOK | NAT | UI |
| 406 | G-CAND-423 | NAT | — | UI |
| 407 | G-CAND-424 | NAT | — | UI |
| 408 | G-CAND-425 | NAT | — | UI |
| 409 | G-CAND-426 | NAT | — | UI（unit 计时） |
| 410 | G-CAND-427 | NAT | — | UI（unit 计时） |
| 411 | G-CAND-428 | NAT | — | UI |
| 412 | G-CAND-429 | NAT | — | UI |
| 413 | G-CAND-430 | NAT | — | UI |
| 414 | G-CAND-431 | NAT | — | UI |
| 415 | G-CAND-432 | NAT | — | UI |
| 416 | G-CAND-433 | NAT | TOK | UI |
| 417 | G-CAND-434 | NAT | TOK | UI |
| 418 | G-CAND-435 | NAT | TOK | UI |
| 419 | G-CAND-436 | NAT | TOK | UI |
| 420 | G-CAND-437 | NAT | — | UI（负向） |
| 421 | G-CAND-438 | NAT | — | UI |
| 422 | G-CAND-439 | NAT | — | UI |
| 423 | G-CAND-440 | NAT | — | UI |
| 424 | G-CAND-441 | NAT | — | UI |
| 425 | G-CAND-446 | NAT | — | UI |
| 426 | G-CAND-447 | NAT | — | UI |
| 427 | G-CAND-448 | NAT | — | UI |
| 428 | G-CAND-449 | NAT | — | UI |
| 429 | G-CAND-450 | NAT | TOK | UI |
| 430 | G-CAND-451 | RSP | — | UI |
| 431 | G-CAND-452 | BKC | — | UI |
| 432 | G-CAND-453 | TRS | — | UI |
| 433 | G-CAND-454 | TLR | — | UI |
| 434 | G-CAND-455 | PC | — | UI |
| 435 | G-CAND-456 | C | BKC | SRV/UI |
| 436 | G-CAND-457 | BKC | — | UI |
| 437 | G-CAND-458 | BKC | — | UI（负向） |
| 438 | G-CAND-459 | BKC | — | UI |
| 439 | G-CAND-460 | BKC | FMT | UI |
| 440 | G-CAND-461 | BKC | — | UI |
| 441 | G-CAND-462 | BKC | — | UI |
| 442 | G-CAND-463 | BKC | — | UI |
| 443 | G-CAND-464 | BKC | FMT | UI |
| 444 | G-CAND-465 | BKC | — | UI（负向） |
| 445 | G-CAND-466 | BKC | — | UI/SRV |
| 446 | G-CAND-467 | BKC | — | UI |
| 447 | G-CAND-468 | BKC | — | UI |
| 448 | G-CAND-469 | BKC | — | UI |
| 449 | G-CAND-470 | BKC | — | UI |
| 450 | G-CAND-471 | BKC | — | UI |
| 451 | G-CAND-472 | BKC | — | UI（负向） |
| 452 | G-CAND-473 | BKC | — | UI |
| 453 | G-CAND-474 | BKC | — | UI |
| 454 | G-CAND-475 | BKC | TOK | UI |
| 455 | G-CAND-476 | BKC | TOK | UI |
| 614 | GM-048 | R | — | SRV |
| 615 | GM-050 | S | — | SRV |
| 616 | GM-058 | R | — | SRV |
| 617 | GM-059 | SC | — | SRV |
| 618 | GM-091 | TP | — | UI（负向） |
| 619 | GM-126 | S | — | SRV |
| 620 | GM-138 | G | S | SRV |
| 621 | GM-144 | E | M10 | SRV/DB |
| 622 | GM-145 | TSP | — | UI |
| 623 | GM-146 | G | — | SRV |
| 624 | GM-218 | SC | Q | SRV |
| 625 | GM-219 | AR | CR | UI/SRV |
| 626 | GM-220 | Q | — | SRV |
| 627 | GM-221 | Q | — | SRV（负向 UI+接口） |
| 628 | GM-222 | Q | M10 | SRV/DB |
| 629 | GM-223 | ROWST | — | UI |
| 630 | GM-232 | LJ | Q | SRV |
| 631 | GM-233 | Q | — | SRV |
| 632 | GM-234 | Q | — | SRV |
| 633 | GM-241 | Q | — | SRV |
| 634 | GM-242 | Q | — | SRV |
| 635 | GM-315 | TSP | E | UI/SRV |
| 636 | GM-324 | G | M10 | SRV/DB |
| 637 | GM-325 | G | — | SRV |
| 638 | GM-326 | G | — | SRV |
| 639 | GM-327 | G | — | SRV |
| 825 | GM-164 | LJ | — | SRV |
| 826 | GM-165 | LJ | — | SRV |
| 827 | GM-166 | LQ | LR/LM | SRV/UI |
| 828 | GM-167 | LD | — | SRV |
| 1015 | F17-S04-CONTENT-C01 | TP | — | 跟随 131 |
| 1016 | F17-S04-CONTENT-C02 | TP | — | 跟随 132 |
| 1017 | F17-S04-CONTENT-C03 | TFT | — | 跟随 133 |
| 1018 | F17-S04-CONTENT-C04 | RT | — | 跟随 134 |
| 1032 | G04 | S | — | SRV |
| 1033 | G05 | E | — | SRV |
| 1038 | G11 | E | — | SRV |
| 1067 | RUN-01 | G | — | 跟随 636—639 |
| 1078 | RUN-12 | LD | — | 跟随 828 |
| 1092 | S04 | DP | — | UI |
| 1100 | S09 | R | — | SRV（负向） |
| 1102 | S10-1 | DP | — | UI（负向） |
| 1104 | S11 | LD | LJ/ERP | SRV/UI |
| 1108 | S14 | DP | — | UI（负向） |

自检：315 行 / 315 个 seq；行序与 `fill.json` 的 `rows` 键序逐行相同（131—142、197—455、614—639、825—828、1015—1018、1032/1033/1038、1067/1078、1092/1100/1102/1104/1108），无重复、无缺行；引用/汇总行 1015—1018、1067、1078 标「跟随」，不构成第二实现。`node tools/verify-batch-table.mjs B04` 校验 fill.json / rule-table.md，不读本表。

## 8. 算法与口径（数据结构、状态机、与既有域的边界）

### 8.1 轮次与批次身份（`crawl/rounds.js`）

- `crawl_round`：`id`、`batch_id`（UUID，`crypto.randomUUID`）、`kind`（incremental | full-rescan | mixed）、`status`（`open → running → settling → closed`）、`started_at`、`ended_at`。
- **唯一开轮位**：`src/server/main.js` 启动钩子 `startupRefresh.startRound()` 链（seq 614/1100：仅启动触发；06:00 定时与手动新轮入口不存在——`R` 内调度注册枚举 0 命中是该负向的核验位）。普通瀑布流刷新（前端 F5）只重载已有数据、不触达开轮链（seq 614(2)/820，同一判定单一实现）。
- 批次身份跨重启延续（seq 248）：进程启动时若存在 `status != closed` 的轮次行，复用其 `batch_id` 续跑，不新建；已 `closed` 批次不混入当前（跨批次断言）。不凭空生成恢复成功事实。
- 轮次划分与归并（GM-326/327/146）：旧轮残留时确实划分的新一轮作品独立开展必要相似度并按门槛发布；手动重扫运行中同期增量新作并入该重扫轮（分派判定只经 `G` 一处，`R` 只持轮次行）。

### 8.2 任务与调度（`crawl/scheduler.js` + `crawl/engine.js`）

- `crawl_task.status`：`queued → running → yielding → failed_retryable → done | failed_terminal`；`tier ∈ {1,2,3}`。
- **三档（SUP-05，唯一实现 `S`）**：档 1＝当前勾选画师任务（前台队列）；档 2＝取消勾选后未完成任务（降档继续、不取消不改内容不弃成果）；档 3＝从未勾选画师任务。输入只读 `identity` 勾选集查询；优先级变化只改调度次序，不触发已完成相似度重算。
- **插队（SUP-05 / D019-3）**：让位点＝当前进行中图片完成边界（`engine` 的图片步进循环处），低档任务在图片边界落 `yielding` 并持久化进度；高档任务结束后立即接续，按已持久化进度继续，不重抓已完成图片、不重算已完成相似度。暂停只发生在调度层，**不新增任何用户可操作的暂停/取消/插队入口**（PF-048/G03 约束）。
- 同画师进行中去重（seq 619）：任务进行中重复触发不新建同任务；普通刷新是否开新轮只按 614/1100 判，不在本条另立分支。
- 画师级失败隔离与独立重试（615/632）：单画师失败不阻塞他画师；失败任务独立自动重试（次数/退避与 B02 限流域一致，`S04` 不加手动重试 258）。
- **与 B02 池的边界（seq 1032 G04）**：抓取任务对平台的请求一律以 `tier:'background'` 过池（与既有 refresh/backfill 一致）；G04 的「前台最高」类目＝预览/下载（B05/B06 发起，走池内既有 preview/download tier）。SUP-05 三档只是 crawl 调度器内部次序，不改池仲裁语义、不建第四 tier。`[选择]` §11 P2。
- 准入与封面次序（1033/1038 承担链，§10.4）：`engine` 按「获取资料 → 统一准入（引用 `platform/works/admission` 判定结果）→ 才处理封面候选」排序；**逐对＝串行且有完成回执**——引擎编排对同一作品逐对推进，上一对拿到被调方（B05 相似检索 / B06 封面缓存）**逐对返回结果**后才取下一对，断言对象＝「执行序＋回执序」（unit），不是队列长度或投递次数；**复用＝读配对记录**——配对记录（B06 表，跨批三列登记）命中即跳过重算/重投，断言形态＝第二次运行「被调方计算调用计数为 0」（integration），而非「未再投递」；相似检索计算本体与封面缓存存储本体归 B05/B06 自身行（跨批三列登记，不充当依赖点）。

### 8.3 重扫/补扫队列（`crawl/queue.js`）

- `rescan_queue`：`status ∈ queued → running → done | failed_retryable`；FIFO 按确认提交先后（631）；自动恢复账号补扫与人工全量重扫**共用同一队列**（633，不存在第二套队列——结构核）；同画师重复提交合并为一项、保留最早排队位（626/634）；与旧任务归并（627）；重启后队列持久化恢复、顺序不变（628）；已确认排队无取消入口（627 负向：控件与接口枚举 0 命中）；范围计算（624）以账号覆盖范围为准（B03 裁定），只补缺漏、不重复已有正式下载记录，抓取/入库与文件下载不互为前提（与 208 同向）。

### 8.4 门槛与统一入流（`crawl/gates.js`，seq 636 唯一权威）

- `crawl_work.release_state`：`candidate → gate_pending → released | partial_released`；`settlement ∈ pending_settle → settled | reopen`（seq 259 结算状态机在 `ST`）。
- 同画师同一轮合格日常新作与历史重扫补录统一进待发布集合，重扫完毕且满足必要相似度检索要求后同一发布时点入流（636）；扫描/检索期间只存候选、元数据、任务与封面缓存，不提前成卡；少数相似度失败的部分成功发布例外按 GM-325（637），失败项继续自动重试、禁止人工排除/跳过（635 一致）；入流时机引用 GM-323 发布排序（seq 674→B05，跨批引用已登记）。
- **本批可运行交付＝门槛判定 + 集合状态翻转 + 读取面**；「入流」的瀑布流呈现归 B05 → 回填预期 `待依赖 depends=["B05"]`（§10.4）。

### 8.5 统计口径（`crawl/counters.js`，全部「真实现测、未知标未知、不推算」）

- Y 两项（136/197/198）：检查数按不同 Y 作品 ID 去重（同 ID 重试/恢复只计 1，跨重启续跑不混计、不可靠标未知）；保留数＝现有筛选/准入/跨源归并后本轮实际新增。
- P 各项（137/138/199/200/203/205）：候选位置/总数/三态直显；有效详情＝本轮联网取得且验证有效（复用缓存不计，D001 缺页不计）；最终合格＝归并后本轮新增；完整/部分归类＝本轮结束时该 PID 应收录页齐全（`ST` 判定器），至少一页本轮真实新增才计新增 PID。
- 汇总时机（210/259）：PID 未结束不入本轮汇总；有可信终止事实后按实际已收录页结算；未收录/待确认/未知不计；后续合法补抓只计真正新增。
- 批次口径（243/248/320/435）：同 PID/同页跨任务引用去重不重复相加；不可靠关联标注范围不足；跨源无可靠映射不冒充去重合计；批次三卡复用 seq 323 配置（仅配置与顺序，统计对象＝整批）。
- 全部计数器为 `C` 纯函数 + `REPO` 读取，单测以注入序列断言；反例（游标差值/请求数/缓存命中/下载数填充）0 命中。

### 8.6 端口观测（`crawl/port-observer.js`）

- **记录面**：`port_observation` 记录 port、ts、kind（请求类别）、outcome（2xx/4xx/429/网络错误）、node_ref（节点身份的**去敏别名**，仅当存在节点映射证据时非空——本批无映射事实源，该列常态为空，见下文「节点展示」；不含鉴权/密钥/完整代理 URL，为 seq 235 脱敏断言对象；本机端口号不是节点身份，无「端口即节点」语义）、exit_ip、verified、detail。写入方＝抓取引擎经 `http-get` 的请求回路 + 组合根注入 refresh/backfill 的可选记录回调。
- **seq 239 出口观测与登记链**（B02 `port-qualification.js` 头注已指定本批为登记供给方，登记点＝池既有 `setExitMapping` 唯一登记口；池分配/资格语义不改）：
  - 时机＝启动窗（`main.js` 启动链，先于 `qualifyPixivPorts` 资格核验）：逐候选口（`LIMITS.PORT_CANDIDATES` 既有导出）经 `http-get({egress:{kind:'port',port}})` 做一次出口观测，取得可验证出口事实＝**真实出口公网 IP**。观测目标＝公网出口回显端点（`[选择]` §11 P8；替代＝复用平台校验路径，但其不回显出口 IP，无法满足 239「可验证」前提）。出网授权＝本批把 `src/server/crawl/port-observer.js` 加入 `egress-whitelist.test.js` 的 `EGRESS_WHITELIST` 调用方表（与 B06 同法「每批登记」；白名单只判 import 方、不判端点 URL，实核 `:41—57`），观测经既有 `http-get` 通道发起，不新增通道。
  - **上游节点身份本批无可信事实源**（`src/` 无节点名/上游映射读取链，实核 0 命中），不新增读取链、不新增池公开面；**本机代理端口只是「代理入口」事实**（`egress.kind='port'` 既有语义：隧道即本机那一口的代理），按 235 原文**不得当作节点身份**（原文明令「不把拟切换节点、历史节点或端口号 7912 误当当前上游节点」）。239 的可验判据因此只有**出口公网 IP 互异**——「同一 IP 即判冲突」，比原文更严（原文「相同IP不同节点名仍冲突」支持此读法）；「不同 IP 却同一上游节点」本批**不可验**，**不声称已验证节点互异**；只在**观测失败/回显不可解析**时按 239 原文「可验证不足 → 标待确认并暂停」生效（exitKey 保持 null）。
  - 登记：可验证且无冲突 → `setExitMapping(port, exitIP)`（本批为其首个生产调用方；exitKey 取值＝出口 IP，池既有单键语义，不新增字段）；登记前与 `port_observation` 已登记事实比对，**同一出口 IP 已被他口占用 → 该口不登记**（exitKey 保持 null）＋冲突证据行落表（239「保存冲突证据」；记录时间为 238 明许的必要技术信息）。
  - 约束执行＝既有资格链：exitKey null → `exitSharedWithOtherAccount` 三态返回 null → port-qualification 既有判定 isolation=null → 整口不合格并暂停该口请求（r5/r6 已实装，即 239「标为不可用/待确认并暂停，不能假装满足 8 口」）；后登记遇冲突即不登记 → 合格口集合天然互异。**不建第二套资格判定，不新增池读取面**。
  - 路由切换验证：`run()` 换口只在 qualified 口中选（池 switchPort 既有判定）且排除同 exitKey——切换不制造冲突；切换前后证据＝观测记录行（断言＝切换样本留痕）。
  - 断言（账目 239 plan 三条）：(1) integration 以观测登记+分配结果断言同时启用口出口互异（跨图片口与元数据口）；(2) 缺额样本（回显失败/冲突）断言相关口待确认暂停、不假装 8 口；(3) 切换样本断言冲突证据留存。
- 429 阶段（222/234）：只显示观测记录可证的阶段（末次 429＋Retry-After 推得冷却窗、恢复回观测）；池内不可读的内部量（在途槽位、等待队列长度）非原文要求字段，不为之新增池读取面；证据不足的子态显示「未知/切换中或未知」，不伪造、不探活。
- **节点展示（235/236/237）**：
  - **节点身份（`node_ref`）三态**，门控依据＝**节点映射证据**，不是 IP 验证：有可信映射证据（本批无来源；将来 B02/环境提供则消费）→ 直显**去敏别名**；无映射证据 → **「当前节点未知」**（不得因 IP 已验证且未过期就进已知/最后已知分支）；监控数据过期：有别名 → 「最后已知节点 <别名>（数据已过期）」，无别名 → 「当前节点未知（出口 IP 数据已过期）」。
  - **代理入口与出口 IP 另列**：两者是真实事实，单独字段展示（「代理入口 7913」「出口 IP x.x.x.x」），不参与节点身份判定、不改写节点字段。
  - **切换门控（236）**：四级互斥、同一时刻只有一个状态成立、按证据由弱到强逐级判定，不留并行分支：
    - **L0 仅决定/选口**（有 `switchPort` 选口结果、无切换后真实请求观测记录）→ 显示「**切换结果未知/切换中**」；**禁止**显示「路由已切换」「新节点请求待验证」（后者以路由已切为前提；实读 `src/server/platform/port-pool.js:259`，`switchPort` 只选口、不执行切换、不产生切换结果证据）。
    - **L1 有路由切换结果证据**＝切换决定之后**首个真实请求的观测记录**（记录 `port`＝新口；本批唯一可得的路由生效证据，**不得用 `switchPort` 返回值**）且该请求尚未判定成功/失败 → 「**路由已切换 · 新节点请求待验证**」（248 原文文案）。
    - **L2 该请求真实成功** → 展示「**代理入口 <port> 请求成功**」（入口事实）；无节点映射证据时节点验证恒为「未知」，**禁止**写「新节点请求已验证」（248 要求请求可**可靠关联到节点 B**，本机端口不构成该关联）。
    - **L3 该请求失败** → 显示失败／「Pixiv 访问受限」，**禁止**把路由生效冒充访问恢复。
    - 兜底：以上证据皆无 → 「切换结果未知/切换中」。节点身份未知时，各级文案都不得出现节点名。
  - **摘要（237）**：主卡「最后可信结果」只在**有节点映射证据**时才用「已切至 <别名>」；无映射时按 237(2) 显示「切换结果未知/切换中」（不得凭计划目的地或端口号显示 C）；**独立验证列不因摘要省略**；早期失败仍进 PT16 倒序展开、PT10 真实记录保留。
  - **保留**：脱敏（不含鉴权/密钥/完整代理 URL）、负向（打开/浏览不探测、不切换、不改退避＝seq 212 只读纪律同一条）。
  - 断言归属：235(1)(2)、236(1)(2)、237(1)(2) 落 integration（记录样本驱动，`evidence/m3-node.txt`）；235(3)/236(3) 落 e2e 动作枚举 0 命中（探针与切换调用）；**反例一条：IP 已验证且新鲜、仅知本机入口、无上游映射时，节点字段仍为「当前节点未知」，且不得出现「最后已知节点」**；**反例甲：仅有选口结果、无切换后真实请求观测记录 → 页面不出现「路由已切换」「新节点请求待验证」，只出现「切换结果未知/切换中」（integration，同上证据文件）**；**反例乙：入口请求成功但无节点映射证据 → 页面不出现「新节点请求已验证」，节点字段仍为「当前节点未知」（integration，同上证据文件）**。

### 8.7 日志域（`logs/`，B04-04 + 630 + 1104）

- `log_entry`：`ts`、`category`（crawl/task/port/platform/ui）、`level`、`message`、`detail_json`（已脱敏）。单一存储：630 完成落日志、827 查询、828 导出、1104 后台持久化逐类断言同源（结构核）。
- 保留 30 天（825）：写入时惰性清理 + 进程启动清理一次，无定时器（`[选择]` §11 P6）；清理不影响长期管理记录（integration 快照断言）。
- 脱敏（826/246）：密码/Cookie/令牌/代理认证 0 出现——写入前过滤函数唯一实现于 `LJ`，扫描断言。
- 查看入口（827）：顶栏「日志」按钮 → 居中模态可搜索（§5.4）；导出（828）：同模态内手动导出脱敏诊断包；无独立技术日志页（1104 负向：路由枚举 0 命中）。
- 前端异常持久化链（1104 正向）：采集（`web/shell/error-report.js`：`window.onerror`＋`unhandledrejection`＋`Vue.config.errorHandler` 统一入口，装配于 `web/main.js`，实核锚 `new Vue({` 1 命中）→ 传输（缓冲批量 `POST /api/logs/ui`）→ 脱敏（复用 `LJ` 唯一脱敏器，传输载荷仅含异常摘要与位置信息、不拼装原始对象；服务端复用 `LJ` 唯一脱敏器过滤后落库）→ 持久化（`log_entry` category='ui'，同表同写者同 30 天保留 825）→ 查看（仅 827 模态，无独立页）。断言：integration 逐类（账目 1104 plan(2)）＋e2e 页面枚举 0（plan(1)）。

### 8.8 成果页分页与浏览不变式（SUP 族）

- 分页（SUP-04）：画师分组按稳定顺序固定分页、每页 20 位、显示实际页码与导航、**任一有效页一次直达**、末页按真实剩余数、不存在页号不产生空白页。
- 页码来源（SUP-09/10）：程序重启回第 1 页（页码不入 `ui_pref`）；批次变化致最大页号减小时钳到末页，不显示不存在页码。
- 跨页返回（SUP-08）：翻页后返回原页，该页此前展开的画师组全部收起（同页内 343/344/345 语义不变）。
- 副作用禁令（SUP-07/12/14/15）：翻页/直达/开合重置/切画师只改浏览表现——抓取/下载/探活计数不增、后台任务快照逐项不变、任务/画师/轮次身份与统计不变。四条**各自独立断言**（DECISION_LEDGER 明令不互相替代），同一「后台快照对比」夹具族分别取断言。
- 空历史（SUP-03）：确证无历史时分组禁用/低强调 +「暂无记录」，点击与键盘均不展开；未确证不得显示「暂无记录」。

### 8.9 文本匹配与分页（服务端先筛后分页；`crawl/results.js` 筛选组合 + `search-match.js` 拼音派生，单测承载 350/351/352/353/354/355/361/366）

- **成果页链**（`RS`，`GET /dashboard/results?sources=&q=&page=`）：来源多选 OR（364/378）→ 与文本搜索 AND（365/G379）→ 文本内部空格分隔多关键词逐词 AND、可跨字段（361/G375）、连续子串任意位置包含（350/351）、拉丁大小写折叠（353）→ 字段＝真实显示名＋既有合法账号＋有效别名（350/G364）＋中文显示名拼音形式（354/355 经 `SM`）→ **筛后集合**按 CR=20 页码分页（366 D012=B：先筛后分页），载荷含 `total/page/pageSize`。客户端只发送与呈现，不本地匹配、不本地切页（P1/P11）——否则「当前页无、后页有」的名称漏检、筛后总页数失真。
- **画师列表链**（既有 `AQP` → `searchArtists` SQL）：连续任意位置包含（352）、字段＝列表既有授权字段；拼音形式经 `SM` 并集命中（354/355 列表面）；**多词 AND 不引入画师列表**（365 原文明令组合逻辑不扩展至画师列表）。`PanelHeader.vue` 无需改动（其职责仅输入与提交事件，匹配全在服务端链）。
- **拼音派生**（`SM` 纯函数 + `pinyin-table.json`）：中文显示名 → 全拼候选串与逐字首字母候选集合；匹配按逐字读音集合推进、不枚举组合（§11 P7）；覆盖＝数据源全部有标准读音汉字（§11 P5）；派生表示不落库、不写别名/账号、不改身份数据、UID 精确检索不受影响（354/355 负向）；**字无标准读音**（数据源本就不含该字读音）不产生拼音字母，该名称仍可经普通文本包含命中——这是如实表现，非范围缩减；**数据缺口**（数据源应含而未含）不属此类，按数据源证据清单核查，不得混写。
- G78 证伪别名排除、G72 平台+UID 精确定位回归（两表面各自用例，不共用断言）。

## 9. 施工顺序与里程碑

| 里程碑 | 范围（seq） | 条数 | 产物 | 出口 gate | 预估证据文件 |
|---|---|---:|---|---|---|
| M1 引擎与队列 | 614—639、1032、1033、1038、1067 | 30 | crawl 域核心（rounds/scheduler/scope/queue/gates/engine/repository）、M10 迁移、`POST /crawl/rescan`、出网白名单 +1 | 三档与插队、FIFO 与合并、门槛入流、重启恢复的 unit+integration 绿；engine 出网守卫测试绿 | `artifacts/B04/evidence/m1-node.txt` |
| M2 统计口径与日志 | 197—200、205、207、210、248、259、320、435、825—828、1078、1104 | 17 | counters/settlement、轮次快照、logs 域（M11）、日志模态端点、`web/shell/error-report.js` 采集装配（1104） | 计数器反例矩阵、结算时序、30 天保留与脱敏扫描绿；前端异常采集→持久化链 integration 绿（§8.7） | `evidence/m2-node.txt` |
| M3 S04 壳＋端口监控＋运行状态 | 134、212—243、245—247、251、252、254、255、258、263、268—271、273—277、434、1092、1100、1102、1108 | 56 | `web/dashboard` 壳与四页签、PortMonitorPage/PortCard/PortCardDetail、RuntimePage、端口观测表（`013_port_observation.sql`，M3 预留号独立迁移，**不追加进 010**）接线、PO、SSE `crawl-changed`、顶栏入口与 `#/dashboard` 路由 | 端口卡字段/排序/双卡上限/显隐/脱敏 e2e 绿；239 出口观测登记链 integration 绿（§8.6）；S04 只读探针 0 命中；S09/S10-1/S11/S14 负向枚举 0 命中 | `evidence/m3-e2e.txt`、`m3-node.txt` |
| M4 S04 抓取任务内页 | 131—133、135—142、201—204、206、208—209、211、244、249、250、260—262、264、267、272、278—319、321—330、432、433、1015—1018 | 86 | TasksPage/TaskDetail/TaskGroups/TaskSourceProgress/TaskFailureTimeline/TaskLastRound/TaskRoundSummary/TaskHistory、labels.js、SV、AR 右键与 ROWST 行内状态 | 双栏/手风琴/时间线/历史全部 e2e 绿；SUP-03/07/12/14/15 断言绿；ROWST 行级状态读写链 integration 绿 | `evidence/m4-e2e.txt`、`m4-sup.txt` |
| M5 S04 抓取成果内页 | 331—340、341—377、378—431、436—455 | 121 | ResultsPage/RAG/RSB/RSF/NAT/BKC/OSG、SM（+拼音表，服务端）、FMT、M15 | 分页/钳制/直达/搜索族/来源筛选族/提示区全族/三卡全族 e2e+unit 绿；先筛后分页链（§8.9）unit+integration 绿；SUP-04/08/09/10 断言绿 | `evidence/m5-e2e.txt`、`m5-sup.txt` |
| M6 收口 | 253、256、257、265、266 | 5 | OPEN_DEFERRED 登记区、门控顺序登记、交付物负向清单、阶段确认登记；B04-R1…R6 与 SUP 十项汇总复核；`fill.json` 回填（内容层→一审） | §1.4 三条同时成立 | `evidence/m6-closeout.md` |

覆盖自检（可复算）：六段范围两两不交——seq 210（主落点 C，counters）计入 M2，M4 为 208—209、211，不含 210；30+17+56+86+121+5 = 315，与 §7 行数相等，无遗漏、无重复（同一 seq 只在主落点里程碑计入；次落点随该里程碑一并交付验证，如 243 的 web 半区随 M5、364 的 RS 出口随 M5、622/635 的引擎半区随 M1）。

每个里程碑的出口分两层：**技术出口**（上表 gate：产物测试绿）＋**记账出口**（技术出口过一审、二审 PASS 后**立即**回填本 M 全部 seq——判定分支 D 在此刻执行（§10.4），同一 CSV 工作副本单一写者＝本批记录员，快照先行；回填内容层变更回一审）→ 才进下一 M；`ledger/README.md`「二审 PASS 即记账」即此。M6 只做汇总复核（全表两两不交复算、seq 索引核、SUP 十行与 A/B 两块勾行、四支校验器），不补做前 M 回填。

顺序理由：先引擎与数据（M1）再口径（M2）再壳与只读页（M3）再任务页（M4）最后成果页与全局扩展（M5）；前一里程碑出口是后一里程碑输入（M2 计数器读 M1 引擎产出的真实序列；M4/M5 全部取数面在 M2 定型）。SUP-05 随 M1（调度本体）、SUP-03/07/12/14/15 随 M4、SUP-04/08/09/10 随 M5，M6 只汇总复核不补做。

## 10. 验收与证据

### 10.1 测试分层与命名（沿 B03 §9.1）

| 层 | 位置 | 覆盖 |
|---|---|---|
| 单元 | `tests/unit/crawl|logs|web/*.test.js` | 纯函数：计数器、结算、三档排序、时间窗、匹配函数、计时器（389/390/393/404/409/410）、格式化 |
| 集成 | `tests/integration/crawl|logs/*.test.js` | 路由→真库（临时文件）；出网经本地假平台（真实 socket，不 mock）；重启用例真进程重启 |
| E2E | `tests/e2e/dashboard/*.spec.js` | 几何、双栏拖动、页签/滚动显隐、开合规则、提示区生命周期、三卡布局；全部接 `tests/e2e/fixtures/proof.js`（console 守卫 + auto `shotAfterEach` 落图，P1/P2 单一实现不动） |

每条规则用例名固定含 seq：`test('636 统一入流门槛', ...)`；SUP 用例名含 SUP 编号；B 块用例名含 `B04-R*`。夹具一律经真实 API 建立，不为验收新增产品面（可复用 `tests/e2e/fixtures/*`）。负向断言＝枚举 0 命中（控件/路由/写路径），承载在对应 spec 的独立用例。

### 10.2 证据落盘

```
artifacts/B04/evidence/
  m1..m6-<layer>.txt     各里程碑测试输出机器原文（含 pass/fail 与用例名）
  seq-index.csv          seq,状态,证据种类,证据位置 —— 人工索引，不自动校验
  manual-*.md            肉眼判项（配色观感、150ms 动效观感、明暗主题可读性）
  open-deferred.md       seq 253 登记区（OPEN_DEFERRED，不判 PASS/RESOLVED）
```

### 10.3 SUP 十项断言落位

| 项 | 断言要点（逐句回 DECISION_LEDGER §2，此处只列落位） | 用例 | 里程碑 |
|---|---|---|---|
| SUP-05 | 三档可观察 + 插队进度连续不重抓不重算 + 重启队列保持（GM-222 联动） | `tests/integration/crawl/sup-05-scheduling-tiers.test.js` | M1 |
| SUP-03 | 禁用/低强调 +「暂无记录」+ 点击键盘不展开 + 无假轮次/空白卡/无数据页码 | `tests/e2e/dashboard/task-history.spec.js`（用例名含 SUP-03） | M4 |
| SUP-07 | 历史翻页/直达/返回：请求计数、任务状态、成果、轮次四不变，往返 10 次 | `tests/integration/crawl/sup-07-paging-no-side-effect.test.js` | M4 |
| SUP-12 | 页码切换/开合重置：抓取/下载/探活计数、后台任务记录、身份、成果四组不变，重复 5 次 | 同夹具族独立用例 | M4 |
| SUP-14 | 切画师/任务：旧轮次收起 + 计数不增 + 任务快照逐项相等 | 同夹具族独立用例 | M4 |
| SUP-15 | 切页/切画师后台任务快照逐项不变（与 SUP-12/14 各自独立断言） | 同夹具族独立用例 | M4 |
| SUP-04 | 任一有效页 k 一次直达、筛选保留、末页真实剩余、不存在页号无空白页 | `tests/e2e/dashboard/results-paging.spec.js`（含 SUP-04） | M5 |
| SUP-08 | 翻页返回原页全部收起；343/344/345 同页语义回归 | `tests/e2e/dashboard/results-artist-groups.spec.js` | M5 |
| SUP-09 | 重启后回第 1 页、无页码残留 | `tests/e2e/dashboard/results-restart.spec.js` | M5 |
| SUP-10 | 页号超范围钳到末页、不渲染空页/假画师/第 0 页 | `tests/e2e/dashboard/results-paging.spec.js` | M5 |

### 10.4 状态回填与「待依赖」预期（回填时按判定分支 D 逐段判）

- 回填三条件沿 `BATCH_PLAN.md` §6 里程碑回填三条（按义务段判、回填前两次机械扫描、不引用施工报告完成声明）；执行时机＝每里程碑二审 PASS 后立即回填本 M 的 seq（§9/§15.3），非全批末尾一次性；跨批可变文件（`src/server/main.js`、`src/web/App.vue`）的行只写唯一 grep 字面（§2.4 表，已逐字面 grep -c=1 实核），不写裸行号。
- 预期待依赖（(a)(b)(c) 三条件同时成立才可写；否则「未实现」+ 跨批三列登记；每条依赖点写到具体目标 seq 并核对 `BATCH_PLAN.csv` 归属，不以文件册名充当依赖点）：
  - seq 636/637/638/639：本批交付门槛判定+集合状态+读取面（有生产调用链）；(c)＝原文「一起进入瀑布流」「发布排序见 GM-323」的呈现与排序归他批——依赖点＝seq 674（GM-323，BATCH_PLAN 归 B05）与瀑布流消费 → `depends=["B05"]`。
  - seq 1067：运行口径汇总行（notes[14] 互认口径，§7 层列标「跟随 636—639」），不独立登记依赖，回填跟随 636—639 同判。
  - seq 635：(c)＝原文「后台自动重试、成功后原位补齐」的执行本体归他批——依赖点＝seq 747（GM-305 后台自动重试）/ 748（GM-306 占位原位替换）/ 749（GM-307 占位可点进详情），BATCH_PLAN 均归 B06 → `depends=["B06"]`。
  - seq 622：原文（GM-145）两项义务——「展示适度失败状态」「不制造阻塞式弹窗」——全部本批可交付（§7 主落点 TSP），无跨批交付条款，(c) 不成立 → **不进待依赖**，回填按 (a)(b)(c) 判「未实现/已实现」；「封面自动重试补齐」是 635（GM-315）原文之语，不并入本行。
  - seq 1033：原文（G05）三段义务——按旧项目准入机制获取资料、封面缓存与相似度匹配逐对进行、已完成配对可复用——**三段分开判**，按 `ledger/BATCH_PLAN.md` §6.1 (a)(b)(c) 对实际产物实判：本批交付的是**编排与回执落账**（§8.2：准入次序；逐对串行＋完成回执；复用读配对记录）；**若 B05 相似检索 / B06 封面缓存本体未交付，则 (b)「可运行交付与生产调用链」不成立，相关段只能判「未实现」，不得因编排落地改判**；方案阶段记账保持「未实现」（不预支）。相似检索执行本体（B05 自身行 seq 683/686）与封面缓存存储本体（B06 自身行 740—750）作 1033 的跨批三列登记（引用关系），不充当依赖点。
  - seq 828/1078：导出本体本批完整交付（可判已实现）；G-CAND-36 门控的最终验收证据所在批 B08 已三列登记，B08 收口时复核，不构成本批待依赖。
- 待依赖行不计入本批已实现；依赖批收口后由本批（单一写入者）改判并补最终证据。

## 11. `[选择]`（原件未写的取舍，供否决或改选）

| # | 事项 | 取舍 | 理由 | 替代方案 | 影响文件 |
|---|---|---|---|---|---|
| P1 | S04 内页前端数据获取与匹配执行位置 | 四内页全部经 `/api/dashboard/*` 只读取数 + SSE 重取；成果页的来源筛选与文本匹配**全部在服务端** `crawl/results.js` 执行（先筛后分页，§8.9），客户端只发送 `q/sources/page` 并呈现载荷 | 366 D012=B 明令先对来源与名称筛选后的集合分页——客户端匹配＋服务端分页无法保证「当前页无、后页有」命中与正确总页数；匹配单一权威；负向纪律（打开不发探活）天然成立 | 客户端匹配已取集合（违 366，无法正确分页） | `dashboard/*`、`RS`、`SM`、`CR` |
| P2 | 抓取任务的池内 tier | 抓取请求走 `tier:'background'`（与既有 refresh/backfill 一致）；G04 前台类目＝预览/下载（B05/B06）；SUP-05 三档只在 crawl 调度器内部 | 不动 B02 池仲裁语义（port-pool 16951 B 近 20KB，且分配权威在 B02 seq 92）；「抓取资料后封面缓存与相似检索后台」说明抓取资料本身非后台档，但亦非预览/下载类目，取后台不与 G04 冲突 | 新建第四 tier `crawl`（改池排序语义，动 B02 权威文件） | `S`、`E` |
| P3 | 日志存储形态 | `log_entry` sqlite 表（011）；`platform/fact-journal.js`（平台事实 JSONL，B06/B08 消费契约）保持独立不并入 | 30 天滚动清理与可搜索查询在表上最简；factJournal 是跨批消费契约，并入会改 B02/B06 交付物语义 | 统一并入 JSONL（查询需全文件扫描） | `LJ/LQ/LD` |
| P4 | 日志查看入口形态 | 顶栏「日志」按钮 → 居中模态（同类构件复用），非独立页面、不入 S04 四内页 | S11 负向禁独立页；seq 268 已锁定运行状态内页内容清单，加塞日志区会扩锁面 | 放运行状态内页尾部（扩 268 锁定内容，需另行裁定） | `AppBar.vue`、新 `web/dashboard/LogsModal.vue`（§6.1 尾注：随 M2 落地补登） |
| P5 | 拼音派生数据来源 | 仓内拼音映射数据文件 `src/server/pinyin-table.json`，由所登记拼音数据源导出；数据源＝开源拼音字典（MIT 许可，如 mozillazg/pinyin-data），新来源先登记 `sources/SOURCE_RECORD.json` 新增「数据源」节；覆盖＝该数据源所含**全部有标准读音的汉字**，不人为限定区段（CJK 基本区/扩展区均不预设边界），施工时给出字数与区段清单作为证据（覆盖范围以数据源实测清单为准，不在方案里写死承诺）；无标准读音的字不产生拼音字母，名称仍可经普通文本包含命中（如实，非范围缩减）；不引入 npm 运行时依赖 | 354/355 针对真实已登记中文显示名，无「仅常用字」边界——用常用字表属功能降级，不能用 `[选择]` 授权；数据文件不受 20 KB 钩子拦截（§14.2/§18-1 实核） | npm 拼音库（引入运行时依赖，体积与许可需另审） | `SM`＋数据文件 |
| P6 | 日志清理时机 | 写入时惰性清理（删 ts 超 30 天）+ 启动清理一次；无定时器 | GM-164 只锁「仅保留 30 天」结果，不锁机制；与 B02「无守护进程、无定时器」取向一致 | 每日定时清理（引入常驻 timer） | `LJ` |
| P7 | 多音字读音匹配口径 | **不枚举组合的序列匹配**：拼音匹配按「名称第 i 字的读音集合 Sᵢ」逐字推进（等价于笛卡尔积全展开，但不实际展开、无组合上限、无降级、不漏匹配）；实现形态＝逐字推进的匹配循环（或等价前缀结构），断言含多音字用例与「组合数很大仍命中非主读音」的反例 | 354/355 要求「从真实中文显示名得到的拼音」可命中——多音字只取主读音会漏真实读法（如「长安」）；「组合数超界只保留主读音」是未定义降级（既漏匹配又无上界依据），不允许；原件未写组合口径，标 `[选择]` | 预展开全部组合（组合数无界，内存不可控）；仅每字主读音（漏真实读法） | `SM`、`RS`、`AQP` |
| P8 | 端口观测的采集点与 239 观测目标 | 采集＝抓取引擎请求回路记录回调 + 组合根向 refresh/backfill 注入可选记录回调 + 239 出口观测链（同一 `port-observer.js`，§8.6）；观测目标＝公网出口回显端点（取得出口 IP）；**节点身份无事实源、不声称已验；展示按 §8.6 三态（节点映射证据门控）；本机端口只作代理入口另列**；`port-observer.js` 加入 `EGRESS_WHITELIST`（与 B06 同法）；池事实经既有 API（`setExitMapping` 登记、`exitSharedWithOtherAccount` 三态）与本批观测记录，**不新增池读取面** | 不改 port-pool 判定（B02 权威）；出口登记唯一口＝池 `setExitMapping`（池头注已指定本批为供给方）；观测事实单一存储 `port_observation`；可验判据＝出口 IP 互异（比原文更严，原文「相同IP不同节点名仍冲突」支持；235 原文禁止把端口号当节点身份） | 改 port-pool 增事件发射/快照导出（动 B02 权威文件）；编造节点名事实源；把本机端口当节点身份；观测目标复用平台校验路径（不回显出口 IP，无法满足 239「可验证」前提） | `PO`、`main.js` |
| P9 | `crawl-changed` SSE 事件粒度 | 单事件类 + 变更提示载荷，前端按当前内页重取对应 GET | 沿 B03 C7 单流模式；不为四内页建四条流 | 四事件类（stream.js 面扩大，无 seq 支撑） | `stream.js` |
| P10 | seq 222/234 的 429 阶段数据来源 | 只显示本批观测记录可证的阶段（末次 429＋Retry-After 推得冷却窗）；池内不可读内部量（在途槽位、等待队列）非原文要求字段，不为之新增池读取面；缺证子态如实显「未知」 | 「真实且可靠的内部状态」是原文前提；缺证据不伪造是全批口径；原文未要求展示池内全部内部量 | 待 B02 增退避状态读取面（跨批登记，见 §14.1） | `PO`、`PC` |
| P11 | 20 轮/页与 20 位/页的常量出处 | 页尺寸常量仅一处：`crawl/CR` 定义页尺寸常量 20（D005/SUP-04 原文锁定值）；前端**不持有**页尺寸常量、不二次切页，只消费响应载荷中的页码与页尺寸 | 原文锁值；单一表示——页尺寸只在服务端定义一次，前端消费不复制值 | 前端本地切页并另持一份常量（分页口径两处表示，违反最高要求 5） | `CR`（定义）；`RSP` 仅消费响应载荷 |

## 12. 改动影响面（小改动不牵全局）

| 改什么 | 只动 | 连带 |
|---|---|---|
| 某项统计口径 | `C` 一处 | 其单测 |
| 三档/插队规则 | `S` | 其单测 |
| 门槛判定 | `G` | B02 90/594 与本批 1067 的引用断言（互认不双计） |
| 队列规则 | `Q` | 其集成测试 |
| 日志保留/脱敏 | `LJ` | 其单测 |
| 状态短标签文案 | `LAB` | 无 |
| 数值格式 | `FMT` | 无 |
| 匹配规则 | 拼音派生只改 `SM` | `RS`/`AQP` 两调用方回归；成果页筛选组合只改 `RS`（其单测） |
| 滚动显隐参数 | `SV` | 四个作用域回归 |
| 某内页展示 | 对应 `.vue` | 颜色才动 TOK |
| 新增一来源进 S04 | 来源注册表一行 + OSG 自动容纳 | 无（331 架构承诺） |
| 表结构 | 新迁移 + `REPO` | 无历史文件改动 |
| 多一个内页 | 不适用（四页已锁，seq 266 禁第五页） | — |

## 13. 本批不建（负向清单）

- 不建瀑布流、卡片、预览、下载、封面缓存本体、相似检索执行、备份、F13 通知、设置页、来源适配器——各归其批（1033 的引擎侧顺序/复用断言由 crawl engine 自身承载，§10.4 承担链；相似检索计算本体与封面缓存存储本体仍归 B05/B06 自身行）。
- 不建 06:00 定时调度、手动触发新一轮入口、手动重试按钮、取消排队、暂停/终止任务入口、端口测连通（seq 49 甲段）、独立统计页/诊断页/技术日志页、S04 手动刷新按钮。
- 不为 S04 增加探活、Cookie 刷新、缓存清理、端口切换、跳过/排除控件；打开 S04 不发起任何平台请求。
- 不改 `port-pool.js` 分配/资格语义、不复制准入/去重/门槛判定；不建第二套队列、第二套统计；拼音派生只此一处（SM），各表面匹配组合各归唯一落点（§3.2：成果页 `RS`、画师列表 `AQP` 链），不建第三套。
- 不迁移/不重写 `platform/fact-journal.js`（P3）。
- 不预置第五内页、不预置未接入来源的占位卡、不以演示 HTML 作验收基准（seq 257）；seq 253 差异区只登记不重设计。
- 不为「以后可能」加字段/表/端点；每列每表每端点都有 seq 指得到。

## 14. 风险与待办

### 14.1 他批接缝（不代验、不代实现）

| 方向 | 内容 | 现状 |
|---|---|---|
| B02 → B04 | 启动轮 `startupRefresh.startRound()` 是唯一开轮链；gates 是 B02 90/594 plan(4) 的承接目标（B 块 R2/R3/R6）；准入与端口分配权威不复制；refresh/backfill 只接收**可选**记录/入队回调注入（不改判定分支——该两文件构造签名增可选参数属内容层，回一审） | 已交付（B02 M5/M7 产物在仓） |
| B04 → B02 | seq 239 出口观测登记的生产供给方由本批承接（登记点＝池既有 `setExitMapping`，B02 port-qualification 头注已预留；池 API 不变）；出网授权＝本批把 `crawl/port-observer.js` 加入 `EGRESS_WHITELIST`（与 B06 同法「每批登记」，无 B02 供应方增量）；seq 49 的 S04-A 替代能力、seq 820 前端刷新复核 | 本批 M1/M3 交付 |
| B03 → B04 | 勾选集读（SUP-05）；AR 右键与 ROWST 行内状态（B03 §13.1 预留接缝）；`stream.js` 加事件、`routes.js` 加目标、`store.js` 加状态；**seq 123/1008 待依赖闭合**：`TARGETS` 增 `task`＋路由携带任务标识（本批 M4，§5.4 消费链）；`notification` 归 B08（B03 账目 seq 558 已登记），本批不注册 | B03 已收口该部分，增量改动回一审 |
| B04 → B05 | 发布排序 674（跨批引用）；瀑布流消费 released；seq 251 主题与 B05 同源对齐；seq 636—639 待依赖（依赖点 674）；相似检索执行本体 seq 683/686 为 B05 自身行（本批 1033 仅三列登记，不待依赖） | B05 未施工 |
| B04 → B06 | 抓取/下载两链分离（208/624）；封面补齐执行（seq 635 待依赖，依赖点 747—749；seq 622 本批按义务段判）；factJournal 恢复事件消费（RUN-04，B06） | B06 未施工 |
| B04 → B08 | seq 828 门控最终验收证据所在批（三列登记已在 fill.json）；618 完成呈现不经通知组件（F13 归 B08） | B08 未施工 |

### 14.2 20 KB 钩子风险（按功能预拆，单文件 ≤20 KB）

| 文件 | 预估 | 拆法 |
|---|---|---|
| `NewArtistToasts.vue`（385—429 共 45 条） | 高（约 25—30 KB） | 拆 `toast/useToastTimers.js`（计时/暂停/锚点纯逻辑）+ `NewArtistToasts.vue`（渲染）；必要时再拆 `ToastItem.vue` |
| `PortCard.vue`（约 20 条） | 高 | 拆 `PortCardStatus.vue`（状态/短句/标识）+ `PortCard.vue`（信息区/交互） |
| `BatchKpiCards.vue`（26 条） | 中高 | 拆 `KpiCard.vue`（单卡/布局/边框）+ `BatchKpiCards.vue`（组合/核实时间行） |
| `TaskSourceProgress.vue` / `TaskFailureTimeline.vue` | 中 | 前者拆 `SourceBlock.vue`；后者拆 `TimelineItem.vue` |
| `port-observer.js` | 中 | 观测记录与聚合查询分 `port-observer.js` + `port-observer-query.js` |
| `pinyin-table.json`（数据） | 高（体量以数据源实测为准，§11 P5） | **数据文件，非代码**；实核 `.git/hooks/pre-commit` size-check 的 `case` 白名单仅含代码后缀（`*) continue` 兕底），`.json` 从不被拦截，无需裁定（§18-1）；数据文件体量本身在此记录，不设条件分支 |
| `crawl/results.js`（RS） | 中低 | 筛选组合纯函数与分页同文件；超限时拆 `results-filter.js`（组合逻辑） |
| `DashboardPage.vue`（DP 16 条） | 中 | 壳布局与页签编排、逻辑薄；超限时拆 `DashboardTabs.vue` |
| `TaskLastRound.vue`（TLR 15 条） | 中 | 展示面为主；超限时拆 `RoundSourceCard.vue` |
| `ResultsSourceFilter.vue`（RSF 15 条） | 中 | 超限时拆 `FilterChips.vue`（已选计数/排布半区） |
| `ResultsArtistGroups.vue`（RAG 11 条） | 中低 | 超限时拆 `ArtistGroupBlock.vue` |
| `PortMonitorPage.vue`（PM 10 条）/ `OtherSourcesGroup.vue`（OSG 10 条） | 低 | 容器/注册表驱动，无拆分预期 |
| `TasksPage.vue` / `ResultsPage.vue` | 中 | 已按容器+子组件拆分，容器只留布局与状态接线 |

### 14.3 验收观感风险

- B02/B03 批次未收口项（如 seq 90 待依赖）与本批断言的交点，证据须写明「夹具驱动 + 接缝现状」，不得写成端到端已通。
- 计时类断言（389/390/393/404/409/410）用注入 clock 的 unit 承载；e2e 只验存在性与终态，不拿真实墙钟赌毫秒。

## 15. 派单与审核

1. 本方案先过目：用户直接裁定，或走一审（只读、对原件 + `rule-table.md` 各行 loc/plan）→ 二审（`gpt-6.1-sol / ultra` 只读）。同一任务一套审核会话逐轮 `--resume`。
2. 通过后按 §9 里程碑派执行 Agent（编码一律派执行席；席位按序 3→5→24→28→12，卡死换下一席并整体转交剩余范围）；派单一律带五项原文开头，方案不作通过条件，判定以 02 原文与各行 plan 收窄。
3. 每里程碑完成后主控核产物字节、跑测试、对 §7 逐条核对落点 → 一审 → 二审；**二审 PASS 后立即回填本 M 的 seq**（判定分支 D 在此刻执行，§10.4；同一 CSV 单一写者、快照先行），再进下一里程碑；候选字节变化按改动层判定是否回一审。
4. 全批收口：M6 汇总复核（全表覆盖复算、seq 索引核、SUP 十行与 A/B 两块勾选、四支校验器末行 PASS）→ 收口审核；各 M 的 seq 已在 §15.3 逐里程碑回填，M6 不再集中补做。

## 16. 账目问题清单

对 `artifacts/B04/fill.json`（315 行）与 `rule-table.md` 做了完整性核对（行数、seq 键序、notes 登记组与行 ev 对写、SCHEDULE §B04 计数、G557 失效清单比对）：

1. **未发现错行、缺行、状态矛盾**：315 行与 §B04 七个子项计数一致（271+26+5+4+4+3+2=315）；notes[1]「不涉及 0 条」复核成立；后发撤销/覆盖/互认登记（notes[4]—[7]、[12]—[14]）在对应行 ev 均有对写。
2. **观察 1 处（不阻断，不停工，定性非「笔误」）**：notes[2] 写「按 SCHEDULE.md §4 拆为勾选粒度子项 B04-01…B04-07」。实读 SCHEDULE：七子项的**列举处**是 §3（各批勾选清单），**拆分授权处**是 §4（「开工前可以把大项拆成批内子项」）——「按 §4 拆」可解为依授权拆，并非纯笔误，但未同时指到列举处 §3，表述不完整；该句不影响任何判定、状态或校验（`verify-schedule` 不读 notes），建议随下次记录维护一并改，不由本方案顺手改账。
3. 结论：无需回退账目审核，方案继续。

## 17. 五项逐条表态（结论 + 依据）

1. **功能完整：满足** — §7 表 315/315 每条一处主落点、无丢 seq（行序即 fill.json 键序自检）；§9 六段两两不交、解析计数=声明计数、合计 315；成果页先筛后分页链（§8.9）与 seq 239 出口观测执行链（§8.6）闭环可验；SUP 十项逐条落位（§10.3）；B 块 R1—R6 逐行给执行口径（§1.2）；待依赖预期逐条给具体依赖 seq 与 (c) 条款（§10.4）；收口判据回原始 grill 勾选表工作副本逐行勾满，方案不预支。
2. **模块化：满足** — 服务端两新域各自拥有表与唯一写者（§3.1/§4）；领域（计数器/调度/门槛/匹配/计时）全部纯函数化可脱离 UI 测试（§8/§10.1）；依赖单向、跨域调用逐行登记（§3.3）。
3. **禁止补丁套补丁：满足** — 每一业务规则单一权威实现点在 §3.2 逐一点名（gates 门槛、counters 口径、settlement 结算、port-pool 分配/资格语义不动、出口登记唯一走池 setExitMapping、拼音派生 SM 唯一、成果页筛选 RS 唯一、画师列表匹配 AQP 既有链唯一、scroll-visibility 显隐、labels 文案、format 格式）；B02 权威（准入/分配/池）只引用不复制；引用/汇总行跟随不重写（§7 尾注）；画师列表匹配复用既有 query.js 链不另建第二套。
4. **禁止给不存在的东西加判定：满足** — §5.1 端点表带「没有端点」清单；§13 负向清单与 S04 只读纪律逐条对应 seq 的负向断言；无调用方不建（无第五内页、无未接入来源占位卡、无取消排队端点）；未知如实标未知不代 0（§8.5）；**不把不存在的池快照接口当作前提**（P8/P10 改经既有 API 与本批观测记录，§8.6）；拼音全量覆盖不做范围缩减（P5/P7）；数据文件不受钩子拦截为实核事实（§18-1），全文无为其预留的裁定分支或停工条件。
5. **必须留下良好的修改空间：满足** — §12 影响面表逐项「只动 + 连带」；tokens/labels/format/拼音派生（SM）/scroll-visibility 各自单一表示；成果页筛选与画师列表匹配各归唯一落点不互相菉延；20KB 风险文件预拆（§14.2）；跨批可变文件只留 grep 字面锚且已实核唯一（§2.4）；迁移只追加不改旧；每里程碑两审后立即回填（§9/§15.3），账目不积压。

## 18. 本方案的已知未决

1. **拼音表数据文件（非未决）**：`pinyin-table.json` 体量见 §14.2。实核 `.git/hooks/pre-commit` size-check 的 `case` 白名单仅含代码后缀（`*.js|*.mjs|*.cjs|*.jsx|*.ts|*.tsx|*.vue|*.css|*.scss|*.sass|*.less|*.html`，其余走 `*) continue` 兜底），`.json` 从不被 size-check——**不存在拦截场景**，直接按 P5 落仓内数据文件，无需用户裁定、无开工前置。
2. **自决项提示（非未决，供否决）**：§11 P1—P11 共 11 项 `[选择]`；其中 P2（抓取走 background tier）若改选会影响 seq 818 B 块断言口径，P4（日志入口形态）若改选会触及 seq 268 锁面——这两项改动需回一审。
3. **随批推进的观察项**：seq 222/234 的 429 阶段展示依赖 B02 退避/切换内部状态的可读出口；本批按 P10 只显可信子集、缺证显未知；若 B02 后续补读取面，按承接条款由本批补最终证据，不构成本批阻断。
4. E1-D012-01/02/03 已由 D020（SUP-08/09/10）闭合，本批出口不再引用为未决；`F17-UI01-NAVIGATION-REGRILL-01` 已关闭，与本批无关。

FINAL: DONE
