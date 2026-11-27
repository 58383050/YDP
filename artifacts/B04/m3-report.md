# B04 · M3 施工交付报告（S04 壳＋端口监控＋运行状态，56 条 seq）

- 判据＝项目最高要求五项（AGENTS.md 顶部）；本报告逐条自证见 §4。
- 施工范围＝`construction-plan.md` §7 M3 行（L665）：seq `134、212—243、245—247、251、252、254、255、258、263、268—271、273—277、434、1092、1100、1102、1108`（56 条）；产物清单照 §9 M3 行，不增不减。
- 证据文件：`artifacts/B04/evidence/m3-node.txt`（node --test 全文＋四支校验器末行）、`artifacts/B04/evidence/m3-e2e.txt`（playwright dashboard 目录全文）。
- 状态口径：本报告只登记「交付了什么、证据在哪」；G 行终态判定属主控记账出口（第二段统一执行），本报告不判「已实现」。

## 1. 新增 / 改动文件清单（含字节数）

### 新增（13）

| 文件 | 字节 | 内容 |
|---|---:|---|
| `src/server/db/migrations/013_port_observation.sql` | 1524 | `port_observation` 表（port/ts/kind/outcome/status/node_ref/exit_ip/verified/detail_json + idx(port,ts)）；M3 预留号独立迁移，010 不回改 |
| `src/server/crawl/port-observer.js` | 11574 | PO：createPortObserver（记录面 record/completeObservation、taskRecorder 接缝、出口观测登记链 probeOneExit＋decideExitRegistration、observeExits、只读视图 portsView/runtimeView）；probe 注入接缝（真机候选口被本机代理常驻占用的测试映射） |
| `src/server/crawl/port-observer-query.js` | 15968 | 展示推导纯函数（零 SQL/零出网/零时钟）：WINDOW_MS/runScoped/summarizeWindow/summarizeRun/deriveCooldown/classifySwitch/deriveFrequency/deriveStates/deriveStatus/deriveLast429/portEvents/buildPortView/buildRuntimeView |
| `src/web/dashboard/labels.js` | 7348 | LAB：S04 全部用词/文案唯一出处（TABS/PORT_STATUS/NODE_STATE/PIXIV_STATE/SWITCH_STAGE/OUTCOME_STATE/事件与空态用词/cooldownRemainingText/joinDualState/switchOkText 等），组件零内联固定用词 |
| `src/web/shell/scroll-visibility.js` | 2596 | SV：`scrollVisibility` 指令（下滑隐藏/上滑重现/页顶可见；隐藏 class＝`sv-hidden`）——275 显隐载体，M4 左栏复用同一指令 |
| `src/web/dashboard/DashboardPage.vue` | 5364 | DP：S04 壳（页签＋滚动容器＋cssVars tokens 下发；274 滚动记忆；276 重开归位；252/258 负向） |
| `src/web/dashboard/DashboardTabs.vue` | 2742 | 紧凑横向页签（269/270 名称与顺序唯一来自 labels.TABS；275 v-scroll-visibility） |
| `src/web/dashboard/PortMonitorPage.vue` | 5242 | PM：端口监控内页（两列网格容器查询降单列、固定序直出、其他来源分组/空态、SSE 被动重取＋visibilitychange） |
| `src/web/dashboard/PortCard.vue` | 10352 | PC：端口卡（标题栏原位展开、三信息区、429/冷却/频率/切换/过期、零请求三态、错误摘要单行截断；无任何触发动作） |
| `src/web/dashboard/PortCardStatus.vue` | 3453 | §14.2 预拆自 PortCard：状态/双事实短句/节点身份/隔离/冲突证据半区 |
| `src/web/dashboard/PortCardDetail.vue` | 5600 | PD：原位展开详情（本次运行累计＋事件表＋HTTP 状态类别筛选——筛选只改呈现） |
| `src/web/dashboard/RuntimePage.vue` | 5907 | RT：运行状态内页（请求计数口径、调度状态、缓存健康；封面域无采集如实「未知（无采集）」） |
| `tests/*` 新测试 **6 件** | 见下 | `tests/unit/crawl/port-observer-query.test.js` 15101（12 例） / `tests/unit/crawl/port-observer.test.js` 7459（6 例） / `tests/unit/web/store.test.js` 2706（3 例：274/273·231/218 store 半区） / `tests/integration/crawl/port-observer.test.js` 9351（4 例：239 登记链①②③＋239/221 集成） / `tests/integration/crawl/dashboard-routes.test.js` 4785（3 例：两 GET＋只读负向） / `tests/e2e/dashboard/{dashboard-shell,port-monitor,runtime-page}.spec.js` 7332/9248/3241（5＋9＋4 例） |

### 改动（13）

| 文件 | 字节 | 改动 |
|---|---:|---|
| `src/server/crawl/repository.js` | 18679 | 增量：appendPortObservation/completePortObservation（`WHERE … AND outcome='pending'` 翻转）/getPortObservation/listPortObservations/latestVerifiedExitPerPort/latestConflictPerPort/countTasksByStatus/countActiveCrawlTasks + decodePortRow（port_observation 唯一写者） |
| `src/server/crawl/routes.js` | 1995 | 前置两只读 GET：`/api/dashboard/ports`、`/api/dashboard/runtime`（observer 缺席＝404） |
| `src/server/crawl/rounds.js` | 3559 | 头注补 port_observation 归属注记（无逻辑改动） |
| `src/server/main.js` | 18973 | 组合根：publishCrawl、activePixivAccountUids、EXIT_ECHO_URL、observeSeam、createPortObserver 装配；启动链 `portObserver.observeExits().then(() => qualifyPixivPorts(...))` |
| `src/server/artist-panel/stream.js` | 2140 | 增 `CRAWL_CHANGED = 'crawl-changed'`（与 panel-changed/review-changed 同一单条流四事件类） |
| `src/server/platform/cache-governor.js` | 5520 | 增只读统计视图 `stats()`（{entries, unreadable}）——263 缓存健康读面（非动作面） |
| `src/server/platform/refresh.js` | 9298 | 签收 observe 接缝：包 `pool.run` 记录请求链（§3.3） |
| `src/server/platform/works/backfill.js` | 6597 | 同上（backfill 侧接缝） |
| `src/web/shell/store.js` | 6744 | uiState 增 `dashboardScroll`/`portExpanded`/`crawlRevision` + setDashboardScroll/togglePortExpanded/bumpCrawlRevision/onCrawlChanged（S04 会话态唯一持有者） |
| `src/web/shell/routes.js` | 1965 | 增 `#/dashboard` 精确形态解析（尾随路径与查询回 home） |
| `src/web/shell/AppBar.vue` | 1202 | 增「仪表盘」按钮（`data-testid="dashboard-toggle"`，S04 专属入口 seq 1092） |
| `src/web/App.vue` | 4151 | route.page==='dashboard' 挂 `<DashboardPage>`（与既有页同法） |
| `src/web/main.js` | 3358 | ES 订阅 `crawl-changed` → `bumpCrawlRevision()`（218 事件入口唯一接线） |

**测试登记类改动（5）**：`tests/integration/server/db.test.js` 3377（表清单 +port_observation） / `tests/unit/web/routes.test.js` 2019（+#/dashboard 解析用例） / `tests/unit/platform/egress-whitelist.test.js` 5493（EGRESS_WHITELIST +crawl/port-observer.js） / `tests/unit/platform/m7-negatives.test.js` 8325（前端请求出口白名单 +`/api/dashboard`） / `tests/unit/platform/cache-governor.test.js` 4742（导出枚举 +stats） / `tests/integration/identity/schema-negative.test.js` 8178（M3_CACHE_COVER_FILES 词面豁免：labels.js/PortCard.vue/RuntimePage.vue 的 `cover`/`recovered` 命中为缓存健康域合法用词）。另有 `tests/unit/crawl/_crawl-fixture.js`、`tests/integration/crawl/rounds.test.js` 为 M1/M2 期改动，不在本 M 面。

全仓体积机检：`find src tests -type f -size +20000c | wc -l`＝**0**（面内最大 18679，`repository.js`）。

## 2. 56 条 seq 落点表（后续记账出口的唯一输入）

落点缩写照 construction-plan §14 表（PO＝crawl/port-observer.js、POQ＝crawl/port-observer-query.js、REPO＝crawl/repository.js、CR＝crawl/routes.js、LAB＝dashboard/labels.js、DP/PM/PC/PD/RT、SV、STORE、RTE）。证据列：N＝`evidence/m3-node.txt`，E＝`evidence/m3-e2e.txt`。

| seq | 主落点 | 实现位置（文件:行 或 唯一 grep 字面） | 本 M 验证用例名 | 证据 |
|---:|---|---|---|---|
| 134 | RT | RuntimePage.vue `data-testid="runtime-requests-note"`；POQ `buildRuntimeView` | unit「134 runtimeView：调度状态计数来自 crawl_task 真实行；缓存统计经注入读面」；unit「134/263/268 运行状态视图…」；int「134/263/268 GET /api/dashboard/runtime…」；e2e「134 请求计数与调度状态：口径注明…」 | N,E |
| 212 | PM | PortMonitorPage.vue `data-testid="port-monitor-page"`；CR `'/api/dashboard/ports'` | int「212/215/213 GET /api/dashboard/ports…」；e2e「213/216/240…」＋「247 其他来源分组…」 | N,E |
| 213 | PC | PortCard.vue `` data-testid="port-card-status-${port}" ``；POQ `deriveStatus` | unit「213 端口状态推导：冷却 > 运行中 > 空闲 > 待确认/无可信数据 > 未知…」；int「212/215/213…」；e2e「213/216/240…」 | N,E |
| 214 | PC | PortCard.vue `.pc`＋PortMonitorPage.vue `.pm__grid`（`repeat(2, minmax(0, 1fr))`） | e2e「213/216/240 八张 Pixiv 候选口独立卡…宽屏两列四行」＋「434 端口卡保留各自独立边框…」 | E |
| 215 | PC | PortCard.vue `data-testid="port-card-section-network/requests/errors"`；POQ `buildPortView` | unit「215（PT03=C）端口视图全集：不可证字段如实 null/未知…」；int「212/215/213…」；e2e「241/215 卡片三信息区与首层字段…」 | N,E |
| 216 | PM | PortMonitorPage.vue（组内顺序＝服务端唯一排序直出，组件不重排，`load()` 注释 seq 216） | e2e「213/216/240…」（data-port 升序断言） | E |
| 217 | PC | PortCard.vue `.pc__head`（标题栏整行按钮＋`aria-expanded`） | e2e「217/223/231/255 标题栏原位展开…」 | E |
| 218 | PM | PortMonitorPage.vue `onCrawlChanged`；STORE `bumpCrawlRevision`；web/main.js `addEventListener('crawl-changed'`；stream.js `CRAWL_CHANGED` | unit store「218 crawl-changed 订阅链：bump 通知全部订阅者…」；unit「221/233 portsView…publish 经 record 通知端口」（服务端发布半区） | N |
| 219 | PC | PortCard.vue `data-testid="port-card-stale"`＋`LAST_UPDATE {{ formatTime(view.lastUpdateAt) }}` | unit「215（PT03=C）…stale＝本运行无观测而有历史」（过期判定服务端唯一口径＝PT12=C） | N |
| 220 | PC | POQ `summarizeWindow`（covered/分类计数/inFlight/lastError） | unit「220/232 时间窗（PT09=C/PT15=A）…」＋「220/232 覆盖判定…」 | N |
| 221 | PD | PortCardDetail.vue `data-testid="port-card-detail-run"`（本次运行口径）；POQ `summarizeRun`/`portEvents` | unit「221/222 本次运行累计：重启前历史不并入…」；unit「221/236 记录面…」；e2e「221/233 详情…」 | N,E |
| 222 | PC | POQ `deriveCooldown` | unit「222（PT08）冷却窗：末次 429＋Retry-After 推导…」 | N |
| 223 | PM | STORE `togglePortExpanded`（`if (list.length >= 2) list.shift()`） | e2e「217/223/231/255…」；unit store「273/231 端口卡展开上限两张…」 | N,E |
| 224 | PC | PortCard.vue `staleVisible`/`data-testid="port-card-last-update"`（PT12=C：无统一超时秒数，过期判定唯一口径＝本运行无观测） | unit「215（PT03=C）…stale＝本运行无观测而有历史」＋「220/232 覆盖判定…」 | N |
| 225 | PD | PortCard.vue `<PortCardDetail v-if="expanded" :view="view" />`（同卡内原位） | e2e「221/233 详情…」（详情在展开卡内直出）＋「217/223/231/255…」 | E |
| 226 | PC | POQ `deriveFrequency`（1.8s 最短间隔＋hasActiveWork） | unit「226/229/230（NH01/NH03/NH04）频率异常…」 | N |
| 227 | PC | POQ `deriveStates`；PortCardStatus.vue `data-testid="port-card-status-dual"`；LAB `NODE_STATE`/`PIXIV_STATE` | unit「227（NH01=C）双状态独立：节点通＋Pixiv 429 两态相异…」 | N |
| 228 | PC | PortCardStatus.vue `joinDualState(nodeText, pixivText)`（LAB `joinDualState` 唯一实现） | e2e「241/215…（NH01=C/NH02=B 两独立事实并列）」 | E |
| 229 | PC | PortCard.vue `frequencyVisible`（仅受影响卡显示） | unit「226/229/230…」 | N |
| 230 | PC | PortCard.vue `recoveredVisible`；POQ `deriveFrequency.cleared`（恢复后任一 ok 行即移除） | unit「226/229/230…」（含 `.cleared` 合同读点断言） | N |
| 231 | PM | STORE `togglePortExpanded`（第三张自动收起最早展开者，无提示） | e2e「217/223/231/255…」；unit store「273/231…」 | N,E |
| 232 | PC | PortCard.vue `zeroVisible`/`data-testid="port-card-zero-request"`/`port-card-no-sample` | unit「220/232」两例；e2e「232 窗口口径三态直示…」 | N,E |
| 233 | PD | PortCardDetail.vue `filteredEvents`（服务端倒序直出不重排）；POQ `portEvents` | unit「221/233 详情事件列表：本次运行范围、倒序直出…」；e2e「221/233…」 | N,E |
| 234 | PC | POQ `deriveLast429`；PortCard.vue `data-testid="port-card-last-429"` | unit「234（PT17=B）429 恢复提示与切换结果四态：未恢复不冒充已恢复…」 | N |
| 235 | PC | PortCardStatus.vue `nodeText2`（三态门控：别名直显/最后已知＋过期/当前节点未知） | e2e「241/215…」（`port-card-node`＝当前节点未知、不含端口号 `791`） | E |
| 236 | PO | POQ `classifySwitch`（isSwitchTriggerFailure＝network_error/4xx/429）；port-observer.js record 翻转（done 翻转 pending 行保留同链 chainId） | unit「236（PT19=C）切换 L 级四级互斥…」＋「236 L1→L3 翻转…」 | N |
| 237 | PC | PortCard.vue `switchText`（L0＝空串不出切换文案；L2 需节点证据） | unit「236（PT19=C）…（反例甲：不得凭选口结果出切换文案）」＋「234…四态」 | N |
| 238 | PC | PortCard.vue 负向（无重试/探活/切换/清理控件）；port-observer.js `errorSummary`（只存错误类摘要） | e2e「246/238 脱敏与负向…」；unit「246 脱敏收口…」 | N,E |
| 239 | PO | port-observer.js `decideExitRegistration`/`probeOneExit`/`observeExits`；REPO `latestVerifiedExitPerPort`/`latestConflictPerPort`；登记唯一经池 `setExitMapping` | int「239 登记链①②③」三例＋「239 冲突证据读面…」＋「239/221 集成…」 | N |
| 240 | PM | PortMonitorPage.vue（固定序直出，状态变更不移位由服务端保证） | e2e「213/216/240…」 | E |
| 241 | PC | PortCard.vue 三信息区 `pc__section` | e2e「241/215 卡片三信息区与首层字段…」 | E |
| 242 | PM | PortMonitorPage.vue `data-testid="port-monitor-other"`（默认展开无交互直显） | e2e「247 其他来源分组…」 | E |
| 243 | RS/RSP | **未交付**（派单 §缺口 (a)：web 半区＋RS 出口归 @M5） | — | — |
| 245 | PM | PortMonitorPage.vue `@container (max-width: 719px)`（容器查询＝容器实测最小可读卡宽派生，非固定视口断点） | e2e「213/216/240…」宽屏两列＋窄视口单列断言（600px 视口相邻卡同列） | E |
| 246 | PC | PortCard.vue `.pc__error`（ellipsis 截断）；port-observer.js `errorSummary`；REPO 写入侧脱敏 | unit「246 脱敏收口：失败行只存错误类摘要…」；e2e「246/238 脱敏与负向…」 | N,E |
| 247 | PM | PortMonitorPage.vue `data-testid="port-monitor-other-empty"`（一行紧凑空态，不造假卡） | e2e「247 其他来源分组：无逐口数据时一行紧凑空态…」 | E |
| 251 | DP | DashboardPage.vue `cssVars`（tokens.json 唯一来源，明暗随 `$vuetify.theme.dark` 分支） | e2e「251 S04 视觉走 tokens…：cssVars 与 tokens.json 逐项一致」 | E |
| 252 | DP | DashboardPage.vue 负向（无 h1/副说明/「独立预览」徽标） | e2e「252/254/258 壳负向…」 | E |
| 254 | DP | AppBar.vue `dashboard-toggle`（页签不进顶栏；顶栏仅既有项＋仪表盘入口） | e2e「252/254/258…」 | E |
| 255 | PC | PortCard.vue 负向（底部整行展开按钮不存在——展开整合在标题栏） | e2e「217/223/231/255…」 | E |
| 258 | DP | DashboardPage.vue/PortCard.vue 负向（无重试/手动刷新控件；读取失败保留旧值无重试按钮） | e2e「252/254/258…」（文案枚举 0 命中） | E |
| 263 | RT | RuntimePage.vue `data-testid="runtime-cache-cover"`/`runtime-cache-response`；cache-governor.js `stats()`；POQ `buildRuntimeView` cache | unit「134/263/268 运行状态视图…（封面域无采集＝null 如实未知）」；int「134/263/268 GET /api/dashboard/runtime…」；e2e「263 缓存健康…」＋「263(3) 只读负向…」 | N,E |
| 268 | RT | RuntimePage.vue 独立内页（缓存/调度健康归属本页，不并入端口监控页） | e2e「268 内容归属：运行状态独立页承载缓存/调度健康…」 | E |
| 269 | DP | LAB `TABS`（四内页正式名称唯一来源） | e2e「269/270/271 四内页正式名称与固定顺序…」 | E |
| 270 | DP | DashboardTabs.vue（从左到右固定：端口监控→抓取任务→抓取成果→运行状态） | e2e「269/270/271…」 | E |
| 271 | DP | DashboardTabs.vue `data-testid="dashboard-tabs"`（S04 内容区顶部紧凑横向页签，不进顶栏） | e2e「269/270/271…」 | E |
| 273 | PM | STORE `portExpanded`（跨内页记忆唯一持有者，上限跨页同样适用） | e2e「273 跨内页展开记忆…」；unit store「273/231 端口卡展开上限两张…」 | N,E |
| 274 | DP | DashboardPage.vue `saveScroll`/`restoreScroll`；STORE `dashboardScroll`（键限四内页） | e2e「274 四内页各自滚动记忆…」；unit store「274 各内页滚动记忆独立保存…」 | N,E |
| 275 | DP | shell/scroll-visibility.js `scrollVisibility`；DashboardTabs.vue `.dash-tabs.sv-hidden`（下滑隐藏/上滑立即重现/页顶可见；显隐只改可见性） | e2e「275 页签滚动显隐：下滑隐藏、上滑立即重现、页顶正常可见」 | E |
| 276 | DP | DashboardPage.vue `DEFAULT_TAB = 'ports'`（每次重新打开归位端口监控，不恢复关闭前页） | e2e「250/276 首次进入与每次重开默认「端口监控」…」 | E |
| 277 | DP | STORE（会话态唯一持有者；DashboardPage.vue mounted 不重置） | e2e「273…」＋「274…」（端口展开与滚动两域）；任务选择/筛选域 @M4 | N,E |
| 434 | PC | PortCard.vue `.pc`（独立边框＋`var(--dash-gap)` 卡间距） | e2e「434 端口卡保留各自独立边框与卡间距…」 | E |
| 1092 | DP | AppBar.vue `data-testid="dashboard-toggle"`；RTE `if (h === '/dashboard')`；App.vue `<DashboardPage v-else-if="route.page === 'dashboard'" />` | e2e「252/254/258…」（顶栏仪表盘专属入口＋页面可达）；unit routes「M3 #/dashboard 精确形态解析；尾随路径与查询回 home」 | N,E |
| 1100 | R（负向） | 负向：无 06:00 定时与手动查新入口（服务端判定 B02 已交付）；本批 dashboard 面无查新文案/入口 | unit「614 已收录画师的新作品自动检查仅在应用启动时按既有调度触发…无定时器注册（S09/1100）」；e2e「252/254/258…」（顶栏无「查新」文案） | N,E |
| 1102 | DP（负向） | 负向：无独立进度/覆盖统计展示与统计导航 | e2e「252/254/258…」（顶栏无「统计」）；int「§5.1 observer 缺席＝两 GET 不存在（404）；§5.3 dashboard 面只读（无非 GET 路由）」 | N,E |
| 1108 | DP（负向） | 负向：无独立任务队列导航/页（任务状态并入 S04 页签，任务页本体 @M4） | e2e「252/254/258…」（顶栏无「队列」） | E |

覆盖核对：56/56 逐条登记，无合并行；55 条有本 M 验证用例，1 条（243）未交付、归属 @M5（见 §5）。

## 3. 测试输出摘录（全文见证据文件）

`node --test`（全仓，含 M1/M2 全部既有用例）：

```
ℹ tests 770
ℹ suites 0
ℹ pass 769
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 11480…
```

M3 新增 **28 例**（unit query 12＋unit observer 6＋unit store 3＋int observer 4＋int routes 3）；另登记类改动例（routes.test +1、db.test 表清单等）计入 770 总数。e2e（playwright，webServer＝`node src/server/main.js`，channel: chrome）：

```
  22 passed (8.2s)
```

（dashboard-shell 6＋port-monitor 9＋runtime-page 4＋既有 logs-modal 3＝22，0 fail。）

体积机检与校验器：

```
>20000 B count=0        （find src tests -type f -size +20000c）
PASS ZERO-READER keys=765        （node tools/verify-readers.mjs）
PASS V1–V7                        （node tools/verify-batch-plan.mjs）
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）   （node tools/verify-schedule.mjs）
PASS BATCH-TABLE B04              （node tools/verify-batch-table.mjs B04）
```

### 施工中修复的真实缺陷（非补丁，均为根因修）

1. **observeExits 并行探测登记竞态**：同一出口 IP 两口并行探测时，占用判定随完成序漂移（`node --test` 间歇 fail，seq 239 用例复现）。根因修＝并行探测＋按候选口序串行裁决（`probeOneExit`＋`decideExitRegistration`，takenExits 无并发窗口）；修后该文件连跑 5 次 0 fail。
2. **Vue 2 模板作用域**：vite 编译产物对模板标识符发实例属性查找，模块导入不可直接进模板作用域——`PortCardStatus/PortCard/PortCardDetail/PortMonitorPage/RuntimePage` 模板用词/函数全部经 `data()`/`computed` 暴露（运行期静默抛错清空子树的根因）。
3. **组件标签 data-testid 覆盖**：Vue 2 父 attr 覆盖根元素同名 attr——DashboardPage 组件标签上的 `dashboard-page-ports/runtime` 会盖掉页面根自身 testid；改为页面根自带语义 testid，壳层断言改用页面根。
4. **`RuntimePage.vue` 漏 import `RUNTIME_TASK_STATE`**（data() 引用未导入符号，ReferenceError 清空子树）→ 补 import。
5. **零读者键收口（verify-readers 11 命中→0）**：删无调用方产出（`summarizeWindow.lastAt`、`summarizeRun.lastNetworkErrorAt`、返回面 `completeObservation`/`windowMs`——后者内部使用保留）；`.vue` 读点（`cleared`/`pixivState`/`entryPort`/`nodeStale`）在测试补合同读点断言。
6. **测试与实现口径对齐**：239 集成测试候选口被本机代理（verge-mihomo）常驻占用→改绑 ephemeral＋`probe` 注入接缝（不改 egress 形态，真 socket）；`classifySwitch` 不识别 429 为切换触发、`deriveStatus` 三段口径、`deriveLast429` 同链 429 后他口行判据——均按规则原文修正实现（非改测试凑绿）。

## 4. 五项逐条自证

1. **功能完整**：56 条 seq 逐条落点与验证用例见 §2（55 条有可运行用例，1 条未交付并给去向）；证据＝`命令＋实际输出`（§3 摘录，全文在 evidence 两文件）。gate：`node --test` 0 fail、`npx playwright test tests/e2e/dashboard/` 22 passed、`>20000 B` count=0、verify-readers/verify-batch-plan/verify-schedule/verify-batch-table B04 全 PASS。未交付项（243 及 244 除外域）均在 §2 标注归属，未把未闭合义务段写成「已实现」——终态判定留主控记账出口。
2. **模块化**：依赖单向（UI 只读 GET 取数；领域推导纯函数 POQ 零 SQL/零出网/零时钟，`node --test` 无 DOM 环境可跑）；表唯一写者＝REPO（PO 不持 SQL）；端口登记唯一经池 `setExitMapping`；状态短标签唯一经 LAB；配色尺寸唯一经 tokens（251 e2e 逐项断言 cssVars 与 tokens.json 一致）；全部新增/改动文件 ≤ 20000 B（机检 count=0；`port-observer.js` 11574/`port-observer-query.js` 15968 按 §14.2 预拆）。
3. **禁止补丁套补丁**：无覆写/旁路/兼容层；013 为独立迁移不回改 010；§3 所列 6 项缺陷全部根因修（竞态修裁决结构、模板作用域修暴露方式、零读者删产出面），无补丁文件装修。
4. **禁止给不存在的东西加判定**：verify-readers 末行 `PASS ZERO-READER keys=765`（11 个零读者产出：2 个键删除、2 个返回面删除、4 个补真实合同读点断言——`.vue` 读点为扫描器盲区，读点断言是合同验证不是造读者）；`queued` 恒 null（池等待队列不可读 P10）、`inflight` 无 pending 证据不代 0、`cache.cover=null`（B06 未接线如实未知）、`node_ref` 常态 null（本批无映射事实源）——未知不伪装 0。
5. **必须留下良好的修改空间**：`port-observer.js` probe 注入接缝使 B06 真机接线与本批测试解耦；`buildRuntimeView` cache.cover=null 使 B06 接线后自然显示真实值（判定零改动）；SV 指令单一实现供 M4 左栏复用；labels.js 单一用词出处；B06 封面缓存接入不牵涉本批任何判定文件改动。

## 5. 未完成 / 缺口清单（不自判「已实现」，逐条给去向）

1. **seq 243（SL01=B 抓取成果可信去重总览）**：未交付——web 半区＋RS 出口归 **@M5**（派单 §缺口 (a) 同口径）。本 M 未建任何 RSP/Results 组件、未改 `crawl/results.js`，无半成品。
2. **seq 1108「任务状态并入仪表盘」的正向半区**：负向（无独立队列导航/页）本 M 已证（e2e 顶栏枚举）；任务页本体（运行/排队/失败/重试状态呈现）随 **@M4**（页签已在 S04 就位，本批无占位假内容）。
3. **seq 277 的「任务选择/搜索筛选」保留域**：store 会话态已就位（唯一持有者），但任务页筛选本体 @M4——e2e 已证端口展开与滚动两域，筛选域随 **@M4** 验收。
4. **seq 1100 服务端调度判定**：本批引用 B02 既有用例（614 无定时器注册）作证据，本 M 无新增服务端改动（M3 范围只有负向导航面）。
5. **真机候选口出口观测**：本机 7911—7918 由本地代理客户端常驻占用，集成测试经 `probe` 注入接缝映射验证登记链；真机出口真实出网观测的形态不变（`EGRESS_WHITELIST` 已登记 `crawl/port-observer.js`），生产首启数据属运行期事实，不属本 M 断言范围。
6. **`deriveLast429` 的切换成功语义**：L2「已切换」判据＝同链 429 之后他口行 outcome（本批无节点映射事实源，不写「已验证」反例乙）；节点映射事实源落地批次（@M4/M5 起）接入时该判定自然升级，本批判定不冻结其上游。
