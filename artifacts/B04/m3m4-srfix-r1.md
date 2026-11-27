# B04 · M3+M4 合并整改 r1 报告（施工二审 25 条阻断关闭）

判据＝项目最高要求五项（功能完整／模块化＋单文件 ≤20 KB／禁止补丁套补丁／禁止给不存在的东西加判定校验／良好修改空间）。
基线＝当前工作树（未回退任何已落盘 M3/M4 代码）；未改 `artifacts/B04/fill.json`、`rule-table.md`、`m3-report.md`、`m4-report.md`。

## 0. 本轮 gate 实跑（一次全量，不逐文件排查）

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 领域测试 | `node --test`（仓库根，全量） | `tests 812 / pass 811 / fail 0 / skipped 1`，EXIT=0（证据 `evidence/m3m4-srfix-node.txt`） |
| 浏览器验收 | `npx playwright test --workers=1` | `142 passed (1.9m)`，EXIT=0（证据 `evidence/m3m4-srfix-e2e.txt`） |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | `COUNT=0` |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=798` |
| 批次表 | `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |

> 上一轮出现的「空输出 + Exit 1」是沙箱里 bash 重定向的噪音，不是测试失败；本轮只在正常环境下跑了一次全量 `node --test` 与一次全量 Playwright，未再做单文件/双文件组合排查。

## 1. 25 条逐条关闭表

缩写：`POQ`＝`src/server/crawl/port-observer-query.js`，`PO`＝`src/server/crawl/port-observer.js`，
`TV`＝`src/server/crawl/task-view.js`，`TP`＝`src/web/dashboard/TasksPage.vue`，
`DP`＝`src/web/dashboard/DashboardPage.vue`，`TD`＝`src/web/dashboard/TaskDetail.vue`。

### M3（13 条）

| 编号 | 对应 seq | 改法（文件:行） | 关闭证据 | 状态 |
|---|---|---|---|---|
| M3-SR-E01 | 234（连带 215/241） | `POQ:213` `deriveLast429({port,rows,allRows})`：429 与恢复只取本口 `rows`，`allRows` 仅用于同链切换证据 | 反例 R1 现输出 `7912.last429=null`（`evidence/m3m4-srfix-probe.txt`）；用例 `E01 429 恢复历史只取本口事实`；e2e `234 429 恢复只依据本口事实：7911 显示已恢复＋切换成功，7912 无恢复历史` | 已关闭 |
| M3-SR-E02 | 226/227/228 | `POQ:160-187` `deriveStates`：`pending` 不再推出 reachable/error，未完成＝unknown | 反例 R2 现输出 `{"nodeState":"unknown","pixivState":"unknown","observedAt":900}`；用例 `227 …pending 不当已证实结果`（`port-observer-query.test.js`） | 已关闭 |
| M3-SR-E03 | 134/215/220/221/233 | `PO:192-193` 取行改 `limit: null`；`POQ:244` `portEvents` 不再截 200 条 | 反例 R3 现输出 `runtime=5001 / portRun=5001 / detailEvents=5001`；用例 `E03 查询不截断` | 已关闭 |
| M3-SR-E04 | 229/230 | `POQ:142-160` `deriveFrequency`/`deriveLast429` 以末次间隔为准，恢复后再异常重新告警 | 反例 R4 现输出 `{"abnormal":true,"recovered":false,"cleared":false}`；用例 `E04 恢复后再次异常`；e2e `229/230 频率异常只在受影响卡显示，恢复后转「已恢复」` | 已关闭 |
| M3-SR-E05 | 134/263/268 | `RuntimePage.vue:14-46,86-89,116-125`：请求/调度/缓存响应初值 `null`，缺失与失败一律走 unknown 分支 | e2e `134/263 E05 未加载／缺失／读取失败一律未知：不以 0 冒充真实计数`（null 载荷与 503 两段） | 已关闭 |
| M3-SR-E06 | 215 | `PortCard.vue:34-37,169-171`：首层「请求类型」行，无证据＝未知；`labels.js:158-165` 词表唯一出处 | e2e `215 请求类型在主卡首层直接可读`；反例 R9 计数由 0 → 首层 `requestKind` 读取 | 已关闭 |
| M3-SR-E07 | 219/227 | `PortCard.vue:77-81` 最后更新时间去掉 `staleVisible` 条件；`PortCardStatus.vue:15-17,76-80` 新增最后可靠观测时间 | 反例 R10 元素条件已改 `v-if="view.lastUpdateAt != null"`；e2e `219/227 最后更新时间与最后可靠观测时间各自呈现` | 已关闭 |
| M3-SR-E08 | 235 | `POQ:273-290` 过期分支改判「本运行是否给出过节点证据」，历史节点 `nodeStale=true` 可达 | 反例 R5 现输出 `{"stale":true,"nodeRef":"safe-node-B","nodeStale":true}`；用例 `E08 历史节点分支可达`；e2e `235 节点身份三态` | 已关闭 |
| M3-SR-E09 | 235/239/1092 | `labels.js:168-169,267` 新增 `EXIT_UNKNOWN`/`LAST_OBSERVED`/`DASHBOARD_ENTRY`；`PortCardStatus.vue:74`、`AppBar.vue:11,27` 改为引用 | 反例 R8 的取值来源已在 labels（`EXIT_UNKNOWN`）；e2e `235 节点身份三态` 与 `252/254/258` 顶栏「仪表盘」断言 | 已关闭 |
| M3-SR-E10 | 218/219/222/224/225/226—230/233—237/246/251/274/277 | 新增浏览器断言：`port-card-states.spec.js`（8 例）、`dashboard-shell.spec.js:42-84,136-166`（四页滚动、关闭重开、暗色 tokens） | `npx playwright test --workers=1` → 142 passed；逐条：215/219/226—230/234/235/241（新 spec）、246/238（原 spec 保留）、274/275/277/251（壳 spec） | 已关闭 |
| M3-SR-E11 | 239 | `PO:27-40` `isPublicIpv4`（排除私网/回环/保留段）、`PO:158-176` `parseExitIp` 仅接受可验证公网 IPv4 | 反例 R11 现输出 `999.999.999.999`/`10.0.0.1` `registered:false`、`203.0.113.3` `registered:true`；用例 `E11 出口登记` | 已关闭 |
| M3-SR-E12 | 239 | `port-qualification.js:93-103` 第七项 `nodeIsolation`（未知节点＝不合格）；`port-pool.js:69-80` 资格门控；`tests/unit/platform/port-pool-helpers.js` `FULL` 补 `nodeIsolation:true`；`tests/integration/platform/port-qualification.test.js:121` 期望补 `node_isolation` | 反例 R14 现输出 `qualified:false, failedItems:["node_isolation"]`；用例 `E12 两口共享同一上游节点`、`E12 节点身份未知` | 已关闭 |
| M3-SR-E13 | 215/220/241 | `PO:118-123` `mapOutcome` 分出 `5xx`；`migrations/013_port_observation.sql` CHECK 增加 `'5xx'`；`labels.js:134-140,149-156`、`PortCard.vue:47`、`PortCardDetail.vue:12,29` 分列 | 反例 R12 现落库 `{"outcome":"5xx","status":503}`；用例 `E13 HTTP 分类`；e2e `215/220/241 HTTP 5xx 独立成类` | 已关闭 |

### M4（12 条）

| 编号 | 对应 seq | 改法（文件:行） | 关闭证据 | 状态 |
|---|---|---|---|---|
| M4-SR-E01 | 272/278/288 | `TP:133-140,171-193`：改选即清旧详情并复位 unavailable；`loadDetail` 带 `detailRequestId`，旧响应与失败响应都不得写回 | 反例 `TASK_IDENTITY` 现输出 `{selectedTaskId:2, renderedDetailId:null, unavailable:true}`；e2e `272/278 过期响应不覆盖后来的选择`、`272/278 详情读取失败：如实提示不可用` | 已关闭 |
| M4-SR-E02 | 262/313/321/323/325/432 | `TV:75-76` 传 `artistId`；`counters.js` `roundMetrics/roundSnapshot` 按画师切片；`TV:38` 任务行用本画师 cardCount | 反例 R1 现输出 `artist1 {cardCount:1,Ychecked:1,lastRoundYchecked:1}`、`artist2 {cardCount:2,Ychecked:2,lastRoundYchecked:2}`；用例 `E02 单画师任务只统计本画师` | 已关闭 |
| M4-SR-E03 | 326 | `TV:164-170` 旧历史加 `started_at <`（同刻按 `r.id <`）约束 | 反例现输出 `oldTaskHistoryIds: []`；用例 `E03 更早历史只含早于当前轮次` | 已关闭 |
| M4-SR-E04 | SUP-03 | `TD:26-41,137-176`：确证空历史时标题 `disabled`/`aria-disabled` 且文案带「暂无记录」，`toggleGroup` 早返回；`TaskHistory.vue` 删除正文内空态块（标题即承载） | 反例 `SUP03` 现输出 `{openGroup:null, titleDisabled:true, titleText:'更早抓取历史 · 暂无记录'}`；e2e `SUP-03 确证空历史：分组标题本身禁用/低强调…` | 已关闭 |
| M4-SR-E05 | 287 | `TD:19-68,209-214`：四组各自 `section` 纵向排列，标题紧接本组正文（不再横排导航＋单块正文） | 反例 `GROUP_LAYOUT` 现输出 `display: flex; flex-direction: column`；e2e `287 纵向内容分组：四组标题与正文自上而下排列` | 已关闭 |
| M4-SR-E06 | 290 | `TaskSourceProgress.vue:12-25,101-106,138-142,165-169`：来源标题接 `v-scroll-visibility`（仅当前展开来源绑容器） | 反例 `SOURCE_SCROLL` 现输出 `true true`；e2e `287/290 当前组标题与当前来源标题随右栏下滑隐藏、上滑重现` | 已关闭 |
| M4-SR-E07 | 290/294/295 | `TV:100-121`：先收集 recovery 的 `chainId`，同链已恢复的失败不再计入 `hasAnomaly` | 反例 `RECOVERED_ANOMALY` 现输出 `[["Y",false],["P",false],["D",false]]`；用例 `E07 已确认恢复的历史失败不再判当前异常` | 已关闭 |
| M4-SR-E08 | 315 | `TaskLastRound.vue:31-39,73-81`：通栏详情改用 `LAST_ROUND_DETAIL_FIELDS`（三项摘要＋完整/部分/待核实作品数）；`labels.js:299-307`；`TV:125-132` 供字段 | 反例 `DETAIL_KEYS 6 3 1`（详情 6 键、摘要 3 键、摘要循环 1 处）；e2e `313/315/…` 断言详情 6 行且含三类作品数 | 已关闭 |
| M4-SR-E09 | 274/277 | `DP:123-155` 任务页委托 `saveScroll/restoreScroll`；`TP:196-224` 两栏分别存取（`settleScroll` 等列表与详情都渲染后再应用）；`store.js:134-142` 同一记忆允许 `{left,right}` | 反例 `SCROLL_MEMORY` 现输出 `stored:{left:240,right:460}`；e2e `274/277 任务页两栏滚动位置：切走再返回各自恢复原位`；单测 `274 …` 增对象断言 | 已关闭 |
| M4-SR-E10 | 275 | `DP:15,88-121`：`@scroll.capture` 收内页任意滚动，`scrollHub` 提供稳定「当前有效滚动容器」（`scrollTop` 取最后滚动者），页签指令只绑一次 | 反例 `TABS left true / right true / up true`；e2e `275 任务页内滚动驱动四页签显隐：左右两栏下滑都隐藏` | 已关闭 |
| M4-SR-E11 | 286（含 280/281/282/316/432） | 新增 `tests/e2e/dashboard/task-scroll.spec.js`（8 例：287/286/280/287+290/275/274+277/316/432）；`dashboard-shell.spec.js:69-84` 补「关闭 S04 再打开」 | 反例 `SCROLL_TEST_REFERENCES` 现为 `{'task-page.spec.js':0,'task-scroll.spec.js':52}`（滚动断言按功能边界独立成文件，报告 §3 说明）；142 passed 含上述 8 例＋壳 7 例 | 已关闭 |
| M4-SR-E12 | P5（299—312） | `labels.js` 删除 `EVENT_SOURCE_LABEL`；`TV:12-16` 五个只内部使用的符号去 export；`tools/verify-readers.mjs` 消费面补 `.vue` `<script>`（原只扫 `.js`，界面唯一消费者的字段会被误判零读者） | 反例 `UNUSED_LABEL_TEMPLATE_READ false false`（模板不读、labels 已无该键）；`PASS ZERO-READER keys=798` | 已关闭 |

**统计：已关闭 25／不采纳 0。**

## 2. 旧行为红 → 新行为绿

旧态基准＝两份二审报告 §2 记录的反例原文（旧代码已被本轮修正覆盖，不能原地回退复跑，故逐条引用其输出作为旧态基准）。
新态＝本轮同一反例脚本的输出（`evidence/m3m4-srfix-probe.txt`）。

| 编号 | 旧态（二审记录） | 新态（本轮复跑） |
|---|---|---|
| M3-SR-E01 | `7912.last429={"at":100,"recovered":true,...}`（R1 原文：无任何事件的 7912 也获得恢复历史） | `R1 … {"port":7912,"last429":null,"events":0}` |
| M3-SR-E02 | `R2 {"nodeState":"reachable","pixivState":"error"}` | `R2 {"nodeState":"unknown","pixivState":"unknown","observedAt":900}` |
| M3-SR-E03 | `R3 {…"runtime":5000,"portRun":5000,"detailEvents":200}` | `R3 {…"runtime":5001,"portRun":5001,"detailEvents":5001}` |
| M3-SR-E04 | `R4 {"abnormal":true,"recovered":true,"cleared":true}` | `R4 {"abnormal":true,"recovered":false,"cleared":false}` |
| M3-SR-E05 | `R7-before {"cache":{"entries":0,"unreadable":0}}` / `R7-after` 同值 / `R7-null` 同值 | 三态均渲染 `runtime-run-unknown` / `runtime-cache-response-unknown`（e2e `134/263 E05` 两段实跑） |
| M3-SR-E06 | `R9-mainReqKindTokens 0` | 首层 `port-card-request-kind` 渲染 `请求类型 AJAX 请求`（e2e `215 …`） |
| M3-SR-E07 | `R10-update <div v-if="staleVisible" …>` | `PortCard.vue:79` `<div v-if="view.lastUpdateAt != null" …>`；e2e `219/227 …` 通过 |
| M3-SR-E08 | `R5 {"stale":true,"nodeRef":null,"nodeStale":false}` | `R5 {"stale":true,"nodeRef":"safe-node-B","nodeStale":true}` |
| M3-SR-E09 | `R8-inline "未知（未核验）"`（组件内联） | 同文案改由 `labels.EXIT_UNKNOWN` 提供；`labels.js:168` 命中，组件零内联 |
| M3-SR-E10 | `19 例（6/9/4）`，过期/更新时间/频率/429/切换元素引用 0 | `142 passed`；新增 spec 8 例＋壳 3 例覆盖上述元素 |
| M3-SR-E11 | `R11-registration […"registered":true…]`（999.999.999.999、10.0.0.1 均登记） | `R11-registration` 两者 `registered:false, ip:null`，仅 `203.0.113.3` 登记 |
| M3-SR-E12 | `R14 [{"port":7911,"qualification":{"qualified":true,"failedItems":[]}}…]` | `R14` 两口均 `qualified:false, failedItems:["node_isolation"]` |
| M3-SR-E13 | `R12-status [{"outcome":"4xx","status":503}…]` | `R12-status [{"outcome":"5xx","status":503}…]` |
| M4-SR-E01 | `TASK_IDENTITY {"selectedTaskId":2,"renderedDetailId":1,"unavailable":false}` | `TASK_IDENTITY {…"renderedDetailId":null,"unavailable":true}`；乱序场景 `TASK_IDENTITY_OUT_OF_ORDER {requested:3, renderedDetailId:null}` |
| M4-SR-E02 | `{"artistId":1,…"Ychecked":3,"lastRoundYchecked":3}` / `{"artistId":2,…3,3}` | `{artistId:1,cardCount:1,Ychecked:1,lastRoundYchecked:1}` / `{artistId:2,cardCount:2,Ychecked:2,lastRoundYchecked:2}` |
| M4-SR-E03 | `{"oldRoundId":1,"newerRoundId":2,"oldTaskHistoryIds":[2]}` | `{"oldRoundId":1,"newerRoundId":2,"oldTaskHistoryIds":[]}` |
| M4-SR-E04 | `SUP03 {"openGroup":"history","titleDisabled":false}` | `SUP03 {openGroup:null, titleDisabled:true, titleText:'更早抓取历史 · 暂无记录'}` |
| M4-SR-E05 | `GROUP_LAYOUT display: flex; flex-wrap: wrap; gap: var(--dash-gap); …` | `GROUP_LAYOUT display: flex; flex-direction: column; gap: var(--dash-gap);` |
| M4-SR-E06 | `SOURCE_SCROLL false false` | `SOURCE_SCROLL true true` |
| M4-SR-E07 | `RECOVERED_ANOMALY [["Y",true],["P",false],["D",false]]` | `RECOVERED_ANOMALY [['Y',false],['P',false],['D',false]]` |
| M4-SR-E08 | `DETAIL_KEYS ["newCount","checked","newPages"] 2` | `DETAIL_KEYS 6 3 1`（6 个详情键／3 个摘要键／摘要循环 1 处） |
| M4-SR-E09 | `SCROLL_MEMORY {"left":240,"right":460,"stored":0}` | `SCROLL_MEMORY {left:240,right:460,stored:{left:240,right:460}}` |
| M4-SR-E10 | `TABS left false / right false / outer true` | `TABS left true / right true / up true` |
| M4-SR-E11 | `SCROLL_TEST_REFERENCES 0` | `SCROLL_TEST_REFERENCES {'task-page.spec.js':0,'task-scroll.spec.js':52}`（同一 UI 族按功能边界拆成两个 spec，见 §3） |
| M4-SR-E12 | `UNUSED_LABEL_TEMPLATE_READ false`（且 `EVENT_SOURCE_LABEL` 仍存在） | `UNUSED_LABEL_TEMPLATE_READ false false`（模板不读且键已删除）；`PASS ZERO-READER keys=798` |

## 3. 未能在本轮验证的面

- **浏览器验收本轮真实执行**：`npx playwright test --workers=1` 实际起服务、进 Chrome、跑完 142 例（`evidence/m3m4-srfix-e2e.txt` 末行 `142 passed (1.9m)`）。**未使用任何替代取证，也未把上一轮 39 passed 当作本轮结果。**
- 上一轮报告的 `EPERM: mkdir D:\tmp\m4-sr-readonly-data` 属沙箱环境问题，本轮不复现，也未据此判定任何产品缺陷。
- **单文件 `node --test` 的空输出/Exit 1 是 bash 重定向噪音**，已按主控裁定停止排查；全量 `node --test` 一次跑完 `812/811/0/1`。
- 本轮新增/调整的验证文件（按功能边界，承接既有职责）：
  - `tests/e2e/dashboard/task-scroll.spec.js` — 承接「任务页滚动与布局」子族（286/287/290/280/275/274/277/316/432），载荷仍由 `_task-payload.js` 唯一提供；
  - `tests/e2e/dashboard/task-identity.spec.js` — 承接「任务身份绑定与失败路径」（E01 的两条反例）；
  - `tests/e2e/dashboard/port-card-states.spec.js` + `_port-payload.js` — 承接「端口卡状态与观测呈现」子族（215/219/226—230/234/235/241），载荷与 `buildPortView` 同形；
  - `tests/e2e/dashboard/runtime-page.spec.js` 增 1 例 — E05 的界面未知态（null 载荷与 503 两段）。
  拆分原因：`task-page.spec.js` 已 19046 B，再加滚动族会越过 20 KB 上限；这是「按功能边界拆分」而非新建分层。
- **仍属欠账、不在本轮 25 条内**：314（按容器真实宽度横排/纵排，现为视口断点）、285（两栏高度自适应）、307（合并后承接失败展开）、324（窄右栏三卡）、1018 等；它们已在 B04 方案 §13／欠账清单登记，本轮未以「改判定」方式抹平。
- 282 的「程序重启」以浏览器 reload ＋ `ui_pref` 持久化 integration 用例（`task-routes.test.js`）覆盖；进程级重启未单独复跑，不声称已验。

## 4. 五项逐条表态

1. **功能完整**：25 条每条都有可复跑证据（上表「关闭证据」列给出用例名／`文件:行`／命令输出），M3 的 R1—R14、M4 的 R1 与 R2 反例脚本在整改后原样重跑并逐条对照；未交付项仍按 `@Bxx`／欠账登记，未用判定措辞替代实现。
2. **模块化**：新增代码全部落在既有职责文件（聚合在 `port-observer-query.js`、资格在 `port-qualification.js`／`port-pool.js`、投影在 `task-view.js`、壳在 `DashboardPage.vue`、页在 `TasksPage.vue`），未新建层；`src/tests` 单文件 `>20000 B` count=0，超出风险的文件按功能拆成多个 spec 而不是压缩。
3. **禁止补丁套补丁**：同一规则只有一个权威实现——429 判定只在 `deriveLast429`、频率判定只在 `deriveFrequency`、滚动显隐只在 `scroll-visibility.js`（`scrollHub` 只是容器聚合，不复制显隐逻辑）、两栏滚动只存 store 一处；没有覆写、兼容层或后置迁移修缮（`013` 是未提交的新迁移，直接补 `5xx` 取值）。
4. **禁止给不存在的东西加判定、校验**：删除无最终消费者的 `EVENT_SOURCE_LABEL` 与 `task-view.js` 五个仅内部使用的导出；`verify-readers` 补 `.vue` 消费面后 `ZERO_READER 0`，说明保留的导出都有真实读者；`deriveLast429` 去掉无证据的跨口借用，`pending` 不再推结论，`nodeIsolation` 未知即不合格——都是删掉凭空的判定而不是新增。
5. **良好的修改空间**：滚动位置、任务选择、筛选仍由 `store.js` 单处持有（`dashboardScroll` 允许 `{left,right}` 是同一事实的两种形态，没有第二份状态）；`scrollHub` 与 `innerPage()` 让壳只转交、页自己存取，改一处不牵动他处；`LAST_ROUND_DETAIL_FIELDS` 与 `LAST_ROUND_METRICS` 分离，摘要与详情各自演进。

M3M4 SR-FIX DONE closed=25/25 tests=812 fail=0 size=0
