# B04 · M3 一审 r1（S04 壳＋端口监控＋运行状态，56 条 seq）

- 性质：只读一审（对原件 + rule-table 各行 loc/plan + 实际产物现场核）；除本报告外未改动任何既有文件。
- 判据＝项目最高要求五项（功能完整 / 模块化 / 禁止补丁套补丁 / 禁止给不存在的东西加判定 / 必须留下良好的修改空间）；判据回 `02_现行规则原件_已修正/`，不采信方案转述与报告自述。
- 审核对象：`artifacts/B04/m3-report.md` §2 56 行落点表、§5 缺口；`evidence/m3-node.txt`、`evidence/m3-e2e.txt`；`git status --porcelain -uall -- src/ tests/` 全部改动（本 M 只审 M3 面）；`construction-plan.md`（已两审 PASS）§4/§5/§6/§7/§8.6/§9/§14.2。
- 本 M 56 条：134、212—243、245—247、251、252、254、255、258、263、268—271、273—277、434、1092、1100、1102、1108（复算 1+32+3+6+4+5+1+1+1+1+1=56，与 §9 M3 行一致）。

FINAL: PASS/0

## 阻断

无。逐项复核未发现判定尺度所列任何事实错误：落点/符号/testid 均实存、用例名均实存、seq 243 未交付未被写成已实现、迁移号与字节无越界、`port_observation` 无第二写者、无新增池读取面/第二套资格判定、M4/M5 面未提前落地、20 KB 未超限、gate 全绿、机检统计 307/7/1 未改动。

## 观察项

- O1 `src/web/shell/AppBar.vue:8` 注释「seq 137 顶栏 S04 入口（B04 M3）」seq 号误：S04 专属入口是 **seq 1092**（§7 行 `1092 | S04 | DP`；m3-report §1/§2 均正确标 1092），137 是 G-CAND-146/TSP（M4）。仅注释措辞，不影响功能、落点与规则符合性；建议随维护改正。
- O2 §5.3 六项负向清单的「逐字枚举 0 命中」覆盖不完全：`探活`（runtime-page.spec.js:50）、`重试`（dashboard-shell.spec.js:103、runtime-page.spec.js:49）、`缓存清理`（runtime-page.spec.js:46—48 `清理缓存/重建/缓存管理`）、`端口切换/调换出口`（dashboard-routes.test.js:82 路由级「无探活/重试/切换/清理任何路由」）均有 0 命中；但 `Cookie 刷新`、`跳过/排除` 及 `端口切换` 未在 e2e 以专用文案逐字枚举（Cookie 仅以脱敏扫描 `Cookie:`/`token=` 0 命中，port-monitor.spec.js:166—168）。已穷举核实 `src/web/dashboard/` 与 `shell/` 的交互控件只有 画师/日志/仪表盘、4 个页签按钮、1 个标题栏展开按钮、LogsModal(M2) 三件（见 §B 命令），六类控制件在产品面零存在，§5.3 纪律成立——属「可更严的断言」，不计阻断。建议补一条统一枚举断言。
- O3 seq 245 的 `@container (max-width: 719px)`（PortMonitorPage.vue:124）派生断点未在 construction-plan §11 `[选择]` 表登记推导式/理由。原件 G-CAND-257 把阈值交由「依可用容器宽度/最小可读卡片宽度进行后续实现测量」，实现用容器查询（非固定视口断点）且注释说明派生口径，属原件授权范围、非自造行为；建议补登记一句话免二审追问。
- O4 AGENTS.md §0 记「`tokens.json` 的 #1976D2 等 Vuetify 默认值未继承原件，属已登记缺口」，但当前 `src/web/shell/tokens.json` 实为 `#1a73e8`/`#BA68C8`（无 1976D2）。属项目基线文档滞后（tokens.json 不在 M3 改动清单内），非 M3 缺陷；M3 组件零字面色值、cssVars 全取 tokens，符合 251。

## A/B/C/D/E 逐项结论

### A. 覆盖与落点真实性 — PASS
- 56 条逐条对 §2 表核 `实现位置`：全部文件存在、符号/testid 字面 grep 命中；§2 一律以「唯一 grep 字面」给出（无显式 `文件:行`），故无行号越界项。现场：
  - `grep -rnE "data-testid=" src/web/dashboard/ src/web/shell/AppBar.vue` → 命中 `dashboard-page`/`dashboard-tabs`/`port-monitor-page`/`port-card`/`port-card-status-${port}`/`port-card-section-{network,requests,errors}`/`port-card-stale`/`port-card-last-429`/`port-card-detail-run`/`runtime-requests-note`/`runtime-cache-{cover,response}`/`port-monitor-other{-empty}`/`dashboard-toggle` 等全部 §2 点名 testid。
  - `grep -nE "^(export )?function |^export const " src/server/crawl/port-observer-query.js` → `WINDOW_MS=5*60*1000`、`runScoped`/`summarizeWindow`/`summarizeRun`/`deriveCooldown`/`classifySwitch`/`deriveFrequency`/`deriveStates`/`deriveStatus`/`deriveLast429`/`portEvents`/`buildPortView`/`buildRuntimeView` 全在。
  - 其余符号逐一 `grep -rln` 均 ≥1 文件命中：`joinDualState`(labels.js:48/PortCardStatus.vue:9)、`nodeText2`(:61)、`switchText`(PortCard.vue:181)、`scrollVisibility`(scroll-visibility.js:45)、`DEFAULT_TAB='ports'`(DashboardPage.vue:36)、`saveScroll/restoreScroll`(:88/:92)、`togglePortExpanded`(store.js:134)、`bumpCrawlRevision`(:147 → web/main.js:48)、`onCrawlChanged`(PortMonitorPage.vue:70)、`CRAWL_CHANGED`(stream.js:15)、`cssVars`(:52)、`filteredEvents`(PortCardDetail.vue)、`zeroVisible/recoveredVisible/frequencyVisible/staleVisible`(PortCard.vue)、`errorSummary`(port-observer.js:113)、`portExpanded/dashboardScroll`(store.js)、`stats()`(cache-governor.js:97)。
  - 具体锚点复核：`repeat(2, minmax(0, 1fr))` = PortMonitorPage.vue:121、`@container (max-width: 719px)` = :124、`load()` 注释 seq 216 = :92、`if (list.length >= 2) list.shift()` = store.js:141、`<PortCardDetail v-if="expanded" :view="view" />` = PortCard.vue:80、`LAST_UPDATE {{ formatTime(view.lastUpdateAt) }}` = PortCard.vue:75、`.pc__error` ellipsis = :261—265、`if (h === '/dashboard')` = routes.js:13、`<DashboardPage v-else-if="route.page === 'dashboard'"` = App.vue:11、`/api/dashboard/ports|runtime` = routes.js:15/20。
- 用例名实存：M3 新测试 6 件 + 登记类改动 5 件逐文件列名（见下「锚点清单」），§2 点名的用例全部 grep 到且 seq 对得上。例：`213 端口状态推导…` = unit/crawl/port-observer-query.test.js:156；`239 登记链①②③` = integration/crawl/port-observer.test.js:81/110/144；`252/254/258 壳负向…` = e2e/dashboard/dashboard-shell.spec.js:87；`M3 #/dashboard 精确形态解析；尾随路径与查询回 home` = unit/web/routes.test.js:31；1100 所引 `614 已收录画师…无定时器注册（S09/1100）` = integration/crawl/rounds.test.js:41 实存。
- **seq 243 未交付**：`ls src/server/crawl/results.js` → 不存在；`grep -rnE "ResultsPage|ResultsArtistGroups|ResultsSearchBar|ResultsSourceFilter" src/` → 0 命中；DashboardPage.vue:22—24 明确「不为 M4/M5 建壳，此处无占位假内容」（只挂 PortMonitorPage/RuntimePage）。§2:88 标「未交付」「归属 @M5」，§5(1) 同口径，未写成已实现。
- 负向断言：见 O2；结构面穷举核实六类控制件零存在（命令见 §B），无「未枚举但实存」的事实错误。

### B. 硬约束 — PASS
- **迁移号**：`ls src/server/db/migrations/` → 001—013，无 014/015；`git status --porcelain -uall -- src/server/db/migrations/` → 仅 `?? 011_logs.sql`、`?? 012_crawl_settlement.sql`（M2 期未提交）、`?? 013_port_observation.sql`（**M3 唯一新增**）；`git diff --stat HEAD -- 001* 002* … 012*` → 空；`git diff HEAD -- src/server/db/migrations/010_crawl.sql` → 空（010 未回改）。013 头注亦声明 013＝M3 唯一新号、014/015 归 M4/M5、不改 001—012 一字节。
- **表唯一写者**：`grep -rniE "INSERT INTO port_observation|UPDATE port_observation|DELETE FROM port_observation|port_observation" src/ --include=*.js` → 写 SQL 仅在 `src/server/crawl/repository.js:280 INSERT` / `:293 UPDATE`；`grep -rniE "SELECT |INSERT |UPDATE |DELETE |CREATE TABLE|PRAGMA" src/server/crawl/port-observer.js src/server/crawl/port-observer-query.js` → **0 命中**（PO/POQ 零 SQL）。
- **池不动**：`git diff HEAD -- src/server/platform/port-pool.js` → 空（零改动）；`grep -rn "setExitMapping" src/` → 生产调用方仅 `port-observer.js:173`（main.js:110/324 为注释）；`grep -rn "exitSharedWithOtherAccount" src/` → 既有 `port-qualification.js:82` + 本批 `port-observer.js:206`（同一既有 API，池文件零改动＝无新增池读取面、无第二套资格判定）。
- **依赖单向**：`grep -rniE "import .*web/|from .*web/|require\(.*web/" src/server/crawl/` → 0 命中；UI 取数 `grep -rnE "/api/dashboard|fetch\(" src/web/dashboard/*.vue` → PortMonitorPage.vue:86 `/api/dashboard/ports`、RuntimePage.vue:103 `/api/dashboard/runtime`（GET 默认）；`grep -rniE "import .*(db|repository|sqlite)|from .*(db\.js|repository)" src/web/` → 仅 `review/*` 的 `feedback.js` 假阳性，`dashboard/*` 无直读库。
- **不建 M4/M5 面**：`grep -rnE "TasksPage|ResultsPage|Task[A-Z]|Results[A-Z]|NewArtistToasts|BatchKpiCards|OtherSourcesGroup" src/web/dashboard/` → 0 命中；`ls src/web/dashboard/` → 9 文件全为 M3 壳/端口卡/运行状态/labels；`src/web/shell/routes.js` TARGETS 仅 `review`（无 `task:`/`notification:`），`#/dashboard/task/:id` 仅出现在 `:6` 注释「深链随 M4」（明确推迟，非落地）。
- **单文件 ≤ 20000 B**：`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }` → `GT20000_COUNT=0`。
- **视觉**：`grep -rnEi "#[0-9a-f]{3,8}\b|rgb\(|rgba\(" src/web/dashboard/*.vue src/web/shell/scroll-visibility.js` → 0 命中；`grep -rn "1976D2" src/web/` → 0 命中；DashboardPage.vue:52—64 `cssVars` 全取 `tokens.json`（gapPx/radiusPx/motionMs/… + 明暗 `colors.dark/light` 分支）；DashboardTabs.vue:56、PortMonitorPage.vue:121 `var(--dash-gap)` 等。

### C. 机检复算 — PASS（自跑，不采信报告）
```
node --test                                  → ℹ tests 770 / pass 769 / fail 0 / cancelled 0 / skipped 1
npx playwright test tests/e2e/dashboard/     → 22 passed (8.5s)
Get-ChildItem … Length -gt 20000            → GT20000_COUNT=0
node tools/verify-readers.mjs                → PASS ZERO-READER keys=765
node tools/verify-batch-table.mjs B04        → 统计：未实现 307 / 已实现 7 / 待依赖 1
                                              PASS BATCH-TABLE B04
node tools/verify-batch-plan.mjs             → PASS V1–V7
node tools/verify-schedule.mjs               → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
```
- **统计仍 307/7/1**：自跑末行与 evidence/m3-node.txt:1003 一致；`stat` 显示 `fill.json` 15:46:49、`rule-table.md` 15:47:03（=M2 回填时点，m2-fillback.md 15:49），M3 产物时点 16:48—18:45，M3 未触碰账目文件；`git diff --stat HEAD -- artifacts/B04/fill.json artifacts/B04/rule-table.md` 的 346/99 行改动均为 M1/M2 期既存，非 M3。

### D. 规则符合性抽样 — PASS（13 条 ≥12，含任务指定全部项）
- 逐字核对：把 `rule-table.md` 原文列与 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 逐条比对（G-CAND-223/238/251/271/289 现场核 JSON 原文一致），`verify-batch-table.mjs` T4「原文逐字」PASS；S 族（1092=S04、1102=S10-1、1100=S09、1108=S14）回 `S_CURRENT.json`/同名条目。
- 无超出原文的自造行为：226 的 1.8s 取自 `limits.js:28 AJAX_SLOW_BATCH_MIN_INTERVAL_MS=1800`（:25 注释溯源 R09-PORT-01「间隔1.8秒」，**非发明阈值**，原件明令「未经确认不自行发明时间阈值」）；219 不设统一超时秒数（原件「具体过期时长阈值…仍 PENDING」），stale 唯一口径＝本运行无观测而有历史；218 无 `setInterval`/探活/Cookie 刷新/换口动作（SSE `crawl-changed` + `visibilitychange` 被动重取），原件「刷新周期…尚未Locked，不能擅定固定秒数」；239 不声称已验节点互异（原件「仅归档约束」），登记唯一经池 `setExitMapping`、约束执行回既有资格链。
- 同一规则无第二处实现：状态推导只在 POQ；用词只在 labels.js；滚动显隐只在 scroll-visibility.js；端口观测表写入只在 repository.js；231「不擅定跨页面/重启持久化」与 273 独立锁定跨页记忆互不越权（两条原文现场核）。
- 另抽读 212/218/223/263/268/274/277/434/1100/1108/245/247 原文核对：212 首屏默认端口监控（DEFAULT_TAB='ports'）、218 只读被动刷新、434 独立边框 `var(--dash-gap)`（PortCard.vue `.pc`）、245 两列/降单列容器查询、247 一行紧凑空态（`port-monitor-other-empty`）、1100/1102/1108 负向导航（顶栏 `统计/查新/队列` 0 命中）——均对得上，无第二实现。

### E. 五项逐条判定 — 见下节，五项均成立（PASS）。

## 五项逐条表态

1. **功能完整 — PASS**。56 条逐条落点（55 条有本 M 可运行用例、1 条 243 未交付且给 @M5 去向，§5 逐条给归属）；§2 未把未闭合义务段写成「已实现」，报告 §0 明言「本报告不判已实现」；gate 全绿（node --test 0 fail / 22 passed / size count=0 / 四支校验器 PASS）；统计 307/7/1 未动（本 M 不记账，符合第一段收口口径）。证据＝`命令＋实际输出`（evidence 两文件与自跑一致）。
2. **模块化 — PASS**。POQ 纯函数零 SQL/零出网/零时钟、`node --test` 无 DOM 可跑；UI 只读 GET，crawl/* 不 import web/*；单文件 count=0；PO/POQ 按 §14.2 预拆（11574/15968 B），PortCard 拆出 PortCardStatus.vue（功能边界，非纯搬运）。
3. **禁止补丁套补丁 — PASS**。013 独立迁移不回改 010（git diff 空）；port-pool.js 零 diff；无覆写/旁路/兼容层；报告 §3 所列 6 项缺陷均根因修（并行探测→按候选口序串行裁决、Vue 2 模板作用域经 data/computed 暴露、零读者删产出面）；同一业务规则单一权威实现（POQ 推导、labels 用词、SV 显隐、repository 写表、counters 口径）。
4. **禁止给不存在的东西加判定 — PASS**。`PASS ZERO-READER keys=765`（自跑）真无零读者；新增导出逐一有调用方：`createPortObserver`→main.js:241、`scrollVisibility`→DashboardTabs.vue:30/35、`stats()`→main.js:248 经 `cacheStats` 注入 `runtimeView`、`buildPortView/buildRuntimeView`→port-observer.js:207/237、`appendPortObservation`→port-observer.js:44、`latestVerifiedExitPerPort`→port-observer.js:124、`togglePortExpanded`→PortMonitorPage.vue:102、`setDashboardScroll`→DashboardPage.vue:90、`bumpCrawlRevision`→web/main.js:48、`deriveFrequency`→POQ:271。未知如实标未知、不代 0：`queued:null`（POQ:265，池等待队列不可读 P10）、`inflight` 无 pending 证据不代 0（:264）、`cover:null`（:290，B06 未接线）、`nodeRef` 常态 null（无映射事实源）；不为 PENDING 阈值写不可达分支/回退（219/226/218）。
5. **必须留下良好的修改空间 — PASS**。用词只在 `labels.js`（M3 七个 .vue 模板文本全部 `{{ 常量 }}`，中文仅出现在注释，现场 grep 核）；状态推导只在 `port-observer-query.js`；滚动显隐只在 `shell/scroll-visibility.js`（单一指令，M4 左栏复用，注释明示）；配色尺寸只在 `tokens.json`（cssVars 单一来源）；`port_observation` 表唯一写者；`probe` 注入接缝使 B06 真机接线与本批测试解耦；013 独立迁移号预留 014/015 归 M4/M5；DashboardPage 壳不持有任务/成果页占位。

## 抽样对照表（D 节：原件句子 → 实现位置 → 结论）

| seq | 规则ID | 原件句子（逐字摘） | 实现位置 | 结论 |
|---|---|---|---|---|
| 215 | G-CAND-223 | 「每口卡片直接显示：端口标识；可证实的运行/空闲/排队/冷却/未启用/未知状态…有范围与时间窗说明的HTTP状态分类…不可支持字段显示未知/无采集而非0」「计数时间窗由G228锁定为最近5分钟」 | PortCard.vue:26/32/54 三 `pc__section`，:46 `WINDOW_NOTE='近5分钟'`(labels.js:82)；POQ `buildPortView`:243、`summarizeWindow`:38 `WINDOW_MS=5*60*1000`；未知 `queued:null`/`inflight:null`(POQ:264—265) | PASS：可观察点全有承载，未知不代 0，无第二实现 |
| 219 | G-CAND-227 | 「必须同时显示数据最后更新时间；超出可信新鲜度后明显提示『数据已过期』…不得因缺少新观测自动断言端口故障」「具体过期时长阈值…仍 PENDING」 | PortCard.vue:19 `port-card-stale`＝labels.js:78 `STALE='数据已过期'`；:74—75 `port-card-last-update` + `LAST_UPDATE {{ formatTime(view.lastUpdateAt) }}`；POQ `deriveStatus`:175 stale＝本运行无观测而有历史（不设秒数阈值） | PASS：历史值＋更新时间同现；PENDING 阈值未擅定（第 4 项） |
| 222 | G-CAND-230 | 「根据当前真实且可靠的内部状态显示…准确阶段」「阶段信息不能把计划或发起尝试冒充切换成功」 | POQ `deriveCooldown`:80、`classifySwitch`:102（L0—L3 四级互斥）、`deriveLast429`:193；PortCard.vue:60/65/69；unit「222（PT08）…」query.test.js:74、unit「236（PT19=C）…反例甲」:83 | PASS：阶段由观测证据判；反例甲断言不凭选口结果出切换文案 |
| 226（频控） | G-CAND-238 | 「仅当有可靠证据确认…抓取请求启动频率确实异常，才…提示『抓取频率异常』」「合法的每口大批量AJAX至少1.8秒最短请求启动间隔…不应被当成异常」「未经确认不自行发明时间阈值」 | POQ `deriveFrequency`:137（gap < `LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS`、`AJAX_SLOW_BATCH_MIN_SIZE`、`hasActiveWork`）；limits.js:25—28 `1800` 注释溯源 R09-PORT-01「间隔1.8秒」；PortCard.vue:20/21 `frequencyVisible`/`recoveredVisible`；unit「226/229/230（NH01/NH03/NH04）」:120 | PASS：1.8s 溯源原件非发明；不误报、未知不伪装；无根因诊断/诊断页模块 |
| 231 | G-CAND-243 | 「点开第三张时自动收起最早展开者…不另弹限制提示」「不擅定跨页面/重启的展开持久化」 | store.js:134—141 `togglePortExpanded`（`if (list.length >= 2) list.shift()`）；e2e「217/223/231/255」port-monitor.spec.js:88、unit「273/231」store.test.js:29；跨内页记忆由 seq 273（G-CAND-287）独立锁定 | PASS：上限/逐出一致；跨页持久化不属本条擅定，两次原文无冲突、无越权 |
| 239 | G-CAND-251 | 「不同Pixiv端口不得共享同一个…真实出口公网IP」「相同IP不同节点名仍冲突…标为不可用或待确认并暂停」「路由切换前后…保存冲突证据」「仅归档约束，不实施代码更改」 | port-observer.js:146—177 `decideExitRegistration`/`probeOneExit`/`observeExits`（同 IP 他口占用→不登记＋verified=0 冲突证据行；回显不可解析→不登记）；:173 `pool.setExitMapping` 唯一登记口；repository.js:312/325 `latestVerifiedExitPerPort`/`latestConflictPerPort`；integration「239 登记链①②③」:81/110/144 | PASS：约束经既有资格链执行（exitKey null→`exitSharedWithOtherAccount` 三态→整口待确认暂停），不建第二套资格判定、不新增池读取面；不声称节点互异已验 |
| 246 | G-CAND-258 | 「主卡仅显示一行可信错误摘要，过长以省略号截断」「不泄露Cookie、代理认证秘密或访问令牌」「不新建错误处理入口或自动诊断模块」 | PortCard.vue:57—59 `pc__error` + :261—265 `text-overflow: ellipsis`；port-observer.js:113 `errorSummary`（只存 `network <kind>`/`HTTP <status>`）；PortCardDetail.vue:33—48 展开事件表；e2e「246/238」:162—172（Cookie:/token=/proxy-auth/Basic 0 命中、无复制诊断）；unit「246 脱敏收口」port-observer.test.js:70 | PASS：一行截断＋脱敏＋展开全文；无新入口/诊断模块 |
| 251 | G-CAND-263 | 「颜色风格随原瀑布流，沿用明暗主题与已有控件视觉」「不能另起一套独立的蓝白管理后台视觉体系」 | DashboardPage.vue:52—64 `cssVars` 全取 `tokens.json`（`$vuetify.theme.dark` 明暗分支）；组件零字面色值（grep 0）；e2e「251 S04 视觉走 tokens」dashboard-shell.spec.js:112（cssVars 与 tokens.json 逐项一致） | PASS：单一来源、明暗同步、无 #1976D2；未把演示 HTML 当基准 |
| 254 | G-CAND-267 | 「绝不是将S04…分页入口搬到全局顶部工具栏」「全局七个合法快捷入口不删、不自动重排」 | AppBar.vue:11 `dashboard-toggle`（与既有 画师/日志 并列、不重排）；DashboardTabs.vue:7—26 页签在 S04 内容区；e2e「252/254/258」:87—110（header 含 画师/日志/仪表盘，不含 端口监控/抓取任务/运行状态） | PASS：页签不进顶栏；G265 误读未执行（仅注释） |
| 258 | G-CAND-271 | 「S04新版界面不额外增加手动重试按钮或额外手动重试流程」「不因不新增按钮就删除已存在且仍合法的后台任务操作」 | dashboard 组件仅 4 页签＋1 展开按钮（穷举 0 重试控件）；e2e「252/254/258」:103—104 `not.toContainText('重试')/('手动刷新')`；runtime-page.spec.js:49；无删除既有后台操作 | PASS：负向成立，未扩大操作权限 |
| 275 | G-CAND-289 | 「向下滚动时隐藏；一向上滚动立即重新显示」「显隐只改变S04内页签的可见性」「不引入固定延迟/阈值等新选择」 | shell/scroll-visibility.js:15—27（top<=0 可见；top>lastTop 隐藏；top<lastTop 立即重现；rAF 节流非固定延迟）；DashboardTabs.vue:8 `v-scroll-visibility` + :66 `.dash-tabs.sv-hidden`；e2e「275 页签滚动显隐」dashboard-shell.spec.js:62 | PASS：方向显隐、页顶可见、只改 class 可见性；单一实现供 M4 复用（第 5 项） |
| 1092 | S04 | 「保留原项目独立抓取仪表盘和专属入口」 | AppBar.vue:11 `dashboard-toggle`→`openDashboard()` :24 `location.hash='#/dashboard'`；routes.js:13 `if (h === '/dashboard')`；App.vue:11 `<DashboardPage v-else-if="route.page === 'dashboard'" />`；e2e「250/276」dashboard-shell.spec.js:26 | PASS：专属入口＋页面可达；布局视觉留 F17 不越权判定 |
| 1102 | S10-1 | 「撤销…独立进度/覆盖统计展示与单独统计导航」「无须单独查看复杂的统计页面」 | 负向：e2e「252/254/258」:107 `not.toContainText('统计')`；dashboard-routes.test.js:70—83 恰两 GET、无非 GET 路由；无统计页/导航组件 | PASS：M3 只承载 UI 负向面，未建统计导出/导航（第 4 项） |

补充抽读（未入表但已核原文）：212（G-CAND-220 首屏端口监控）、218（G-CAND-226 只读被动刷新）、223（G-CAND-231 上限两张）、263（G-CAND-277 缓存健康可查看）、268（G-CAND-282 运行状态独立页）、274（G-CAND-288 四页滚动记忆）、277（G-CAND-291 同会话上下文）、434（G-CAND-455 独立边框/间距/两列四行）、1100（S09 无 06:00/手动查新）、1108（S14 无独立队列导航）、245（G-CAND-257 两列优先/降单列）、247（G-CAND-259 一行紧凑空态）——实现与原件逐句对得上，无第二处实现。

## 复核过的锚点清单

文档/账目：
- `AGENTS.md`（五项判据、§0 视觉基线、§6 可重复验证入口）；`artifacts/B04/construction-plan.md` §4(:136—166 迁移号显式分配表/013＝M3、014/015 归 M4/M5)、§5.1(:169—183 端点表「没有端点」清单)、§5.3(:189—198 S04 只读纪律六项)、§5.4(:200—204 `#/dashboard`)、§6.1(:208—234 22 文件基表)、§6.2/§6.3(:235—246 状态归属、tokens 唯一出处)、§7(:255—571 逐条落点表，本 M 56 行主落点/次落点/层)、§8.6(:612—634 端口观测/239 登记链/235—237 节点三态与 L0—L3)、§9(:665 M3 行 56 条)、§11(:725—740 P1—P11 `[选择]`)、§14.2(:782—798 预拆表)、§17(:820—826 方案五项表态)。
- `artifacts/B04/rule-table.md`：表头(:10 十列＝序号/seq/规则ID/原件/条目/原文/实现位置/验收计划/证据/状态)；本 M 抽样行 215/219/222/226/231/239/246/251/254/258/275/1092/1102 的 seq→规则ID 映射（42/46/49/53/58/66/73/78/81/85/102/322/324 行），与 §7 一致；原文与 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 抽查逐字一致。
- 原件现场：`G_CURRENT_EFFECTIVE_CLEAN.json`（536 条；G-CAND-223/238/251/271/289 全文比对）、`limits.js:25—28`（1.8s 溯源 R09-PORT-01）。
- `artifacts/B04/m3-report.md` §1 清单、§2 56 行、§3 测试摘录、§4 五项自证、§5 六项缺口；`evidence/m3-node.txt`（:788—795 770/769/0、:933 ZERO-READER、:1003 V1–V7、:1021 SCHEDULE、末段 BATCH-TABLE 307/7/1）、`evidence/m3-e2e.txt`（22 用例名 + `22 passed`）。

代码（src/）：
- `db/migrations/013_port_observation.sql`（13—25 行 DDL、唯一写者注记、013 号约束）；`crawl/port-observer.js`（全文 253 行：record/completeObservation/taskRecorder、decideExitRegistration/probeOneExit/observeExits、portsView/runtimeView、零 SQL、setExitMapping/:173、exitSharedWithOtherAccount/:206）；`crawl/port-observer-query.js`（derive* 全族、:264—265 inflight/queued、:290 cover:null、:137 deriveFrequency）；`crawl/repository.js`（:280 INSERT /:293 UPDATE /:312/:325 两读面）；`crawl/routes.js`（:15/:20 两 GET、:10 observer 缺席＝404）；`main.js`（:241 createPortObserver 装配、:248 cacheStats、:292 createCrawlRoutes）；`artist-panel/stream.js:15 CRAWL_CHANGED`；`platform/cache-governor.js:97 stats()`；`platform/refresh.js`/`works/backfill.js`（observe 接缝签收）；`platform/port-pool.js`（零 diff）。
- web：`dashboard/DashboardPage.vue`（:36 DEFAULT_TAB、:52—64 cssVars、:88/:92 滚动、:22—24 无 M4/M5 占位）、`DashboardTabs.vue`（:8 v-scroll-visibility、:24 tab.label、:66 sv-hidden）、`PortMonitorPage.vue`（:86 GET、:92 216 顺序、:121/:124 网格与容器查询）、`PortCard.vue`（:12 pc__head、:18 status、:19 stale、:26/32/54 三区、:57 pc__error、:75 LAST_UPDATE、:80 PortCardDetail、:181 switchText、:261 ellipsis）、`PortCardStatus.vue`（:9 joinDualState、:61 nodeText2、:11 port-card-node）、`PortCardDetail.vue`（:8 run、:33 events、filteredEvents）、`RuntimePage.vue`（:12 note、:36/:38 cache、:103 GET）、`labels.js`（:7 TABS 四序、:78 STALE、:82 WINDOW_NOTE、:107 RUNTIME_REQUESTS_NOTE、:111 CACHE_UNKNOWN）、`shell/scroll-visibility.js`（全文）、`shell/store.js`（:126/:134/:147）、`shell/routes.js`（全文，TARGETS 仅 review）、`shell/AppBar.vue`（全文，:8 O1 注释）、`shell/tokens.json`（#1a73e8/#BA68C8）、`App.vue`（:11 DashboardPage）、`main.js`（:48 crawl-changed）。

测试（tests/）：
- `unit/crawl/port-observer-query.test.js`（12 例名，:30/:49/:59/:74/:83/:120/:145/:156/:171/:205/:220/:248）；`unit/crawl/port-observer.test.js`（6 例，:51/:70/:86/:97/:116/:135）；`unit/web/store.test.js`（3 例，:15/:29/:43）；`integration/crawl/port-observer.test.js`（4 例，:81/:110/:144/:175）；`integration/crawl/dashboard-routes.test.js`（3 例全文，:70—83 只读负向）；`unit/web/routes.test.js:31`；`integration/crawl/rounds.test.js:41`（1100/614）；`e2e/dashboard/dashboard-shell.spec.js`（:87—110 壳负向、:112 251、:62 275、:26 250/276、:42 274）；`port-monitor.spec.js`（22 用例中的 9 例，:162—172 246/238）；`runtime-page.spec.js`（:44—53 263(3)）；`logs-modal.spec.js`（M2 三例）。

现场命令（全部自跑，末行见 §C 与 §B）：`git status --porcelain -uall`、`git diff --stat HEAD`/`git diff HEAD -- <文件>`、`stat -c '%y %n'`（账目时点）、`grep -rnE`（落点字面/负向/色值/SQL/池 API/依赖）、`ls`（migrations/dashboard）、`Get-ChildItem … -gt 20000`、`node --test`、`npx playwright test tests/e2e/dashboard/`、四支 `verify-*.mjs`、`node -e`（rule-table 行抽取、02 原件 JSON 逐字比对）。

---
结论：本 M 技术出口六 gate 全绿、56 条落点真实、未交付项（243）如实归属、硬约束与五项均成立；O1—O4 为措辞/可更严断言/登记建议，不阻断。**一审 r1：PASS/0**。按 §15 交二审（同一任务一套审核会话逐轮 resume）；本报告不构成 B04 收口、不构成 G 行终态判定。
