LEGACY_AUDIT: DONE/45

# B05 存量登记审 · 四清单（只读盘点）

本文件只做登记：逐项写事实与影响面，不判定、不给整改方案。整改审在 M3 施工收口后按本账逐项出方案另走两审。

## 0. 基线与行号口径

| 项 | 值 |
|---|---|
| 冻结副本 | `/tmp/legacy-snapshot2`（`cp -r src tests tools`，仓库外副本） |
| 文件数 | 434（`src/` + `tests/` + `tools/`） |
| 清单哈希 | `sha256sum` 清单文件 `1cf334d5a7709dea3ca6ec42acb520fb52e0d986861df3a5820001cddff46f7b` |
| 冻结时刻 | 2026-11-16T12:32:46Z |
| 一致性 | 间隔取两次清单逐行相同（无写入漂移）；全部 `.js`/`.mjs` 过 `node --check`（0 失败） |

**为什么用冻结副本**：M3 施工与盘点并行，工作区文件在盘点期间被改写。首次冻结（12:25:22Z）时 `src/server/main.js` 正处于半写状态——`publishLoginFact` 在 :126/:203 被引用但文件内无定义，属撕裂快照。故重新冻结并做语法与稳定性校验。**本报告全部 `文件:行` 以该冻结副本为准**；工作区当前行号可能已有偏移（例如 `src/server/main.js` 首次冻结 16820 B、二次冻结 17579 B，两次之间仍在被改写）。

**范围**：`src/`（服务端 9 域 + web 8 目录）、`tests/`、`tools/`。未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链。不审 M3 方案与新建文件计划。

**条数**：清单 1＝18，清单 2＝12，清单 3＝2，清单 4＝13，合计 45。

---

## 1. 清单 1 · 深引用（18 条）

判定口径：① import/调用对方**非导出面**或跨域深路径；② 读写对方**内部字段**；③ 绕过公开契约直接取内部状态。

**全仓核对结论：① 为 0** —— 全部跨域 import 的目标符号均在对方 `export` 面上（逐个核对 `export function`），未发现深路径导入。清单 1 的实体是 ② 与 ③，以及「跨域导出符号消费但未在方案 §3.3 登记」（作为 ③ 的登记面证据）。

### 1.1 前端：读写 `store.js` observable 内部字段（8 条）

| # | 文件:行 | 事实 | 消费方/影响面 |
|---|---|---|---|
| 1 | `src/web/shell/store.js:254` → `src/web/dashboard/ResultsPage.vue:134` | `getResultsUi()` 返回 results 段 observable 本体，ResultsPage 在 computed `ui()` 持有本体后**直接写内部字段 16 处**：:317 `this.ui.q=value`、:318/:323/:342/:348/:358 `this.ui.page=…`、:322 `this.ui.q=''`、:329/:338/:346 `this.ui.allSources=…`、:330/:336/:339/:347 `this.ui.sources=…`、:360 `this.ui.expanded.splice(0)`、:369 `list.push(artistId)`、:373 `this.ui.otherOpen=!…`。store 未导出任何 `setResults*`（对照：panel 段有 `setPanelMode`/`setPanelSearch`/`setPanelScroll`，task 段有 `setTaskSelection`/`setTaskSearch`） | 读者＝ResultsPage 自身（`load` :218、`readScrollState` :174 经 `this.ui.page`）；影响面＝成果页会话态（q/page/sources/allSources/expanded/otherOpen）的写入口全在组件内，store 不掌握写点；组件替换或改名即丢写路径 |
| 2 | `store.js:98` → `src/web/artist-panel/ArtistPanel.vue:121` | `data(){ ui: getPanelUi() }` 持有 panel 段本体，读内部字段：:139/:148/:151/:159 `panelMode`/`panelSort`、:168/:208 `exceptionNotice`、:178/:215 `panelPopover`、:272 `panelMode`、:355/:399 `panelSearch`。写侧走 `setPanelMode`(:272) 等导出 setter | 读者＝ArtistPanel 及经 props 下发的子组件（PanelList/RowStatus）；影响面＝侧栏会话态读侧依赖 store 内部键名，键改名需改组件 |
| 3 | `store.js:98` → `src/web/dashboard/DashboardPage.vue:71` | computed 直接 `return getPanelUi()`，把 observable 本体交模板 | 读者＝DashboardPage 模板与其四个内页；影响面＝仪表盘全部内页共用一本体读 panel 段 |
| 4 | `store.js:214` → `src/web/dashboard/TasksPage.vue:87` | computed 直接 `return getTaskUi()` | 读者＝TasksPage 模板（:86 `taskUi()`）；影响面＝任务页读 task 段全部键 |
| 5 | `store.js:214` → `src/web/dashboard/TaskGroups.vue:98` | computed 直接 `return getTaskUi()` | 读者＝TaskGroups 模板；影响面＝任务分组视图读同一本体 |
| 6 | `store.js:98` → `ResultsPage.vue:175`、`TasksPage.vue:215` | 跨段读：成果页读 `getPanelUi().dashboardScroll.results`、任务页读 `.tasks`（panel 段的子对象）；写侧走 `setDashboardScroll`(:175) | 读者＝两页的 `saveScroll`/`restoreScroll`（ResultsPage :181/:186、TasksPage :206/:214）；影响面＝两页共享 panel 段一个子对象，滚动锚点键形状跨页耦合 |
| 7 | `store.js:98`/`:214` → `PortMonitorPage.vue:64`、`App.vue:90`/`:93`、`TaskHistory.vue:121` | 读 `getPanelUi().portExpanded`、`.panelOpen`、`.logsOpen`；读 `getTaskUi().historyOtherOpen` | 读者＝端口页、App 根壳、任务历史；影响面＝壳层与内页读同一 panel/task 本体，壳层开合状态无 setter 之外的读契约 |
| 8 | `src/web/dashboard/other-sources-state.js:27`/`:53` | 读 `getTaskUi().otherOpen[surface]`、`.mainSourceOpen[surface]`；写经 :14 导入的 `setTaskOtherOpen`/`setTaskMainSourceOpen` | 读者＝`TaskLastRound.vue:70`、`TaskSourceProgress.vue:71`（`mixins: [...]` 组合，非继承）；影响面＝mixin 直接依赖 store 内部键形状，键改则两个组件同坏 |

### 1.2 测试：绕过公开契约取组件/框架内部（5 条）

| # | 文件:行 | 事实 | 消费方/影响面 |
|---|---|---|---|
| 9 | `tests/e2e/dashboard/results-kpi.spec.js:45–52`、`:103` | 经 `document.querySelector('[data-testid="batch-kpi"]').__vue__` 取组件实例后**写组件 data**：:46 `vm.kpis = [...]`；:103 取 `vm.$el` 读内部 class 做 MutationObserver 计时 | 影响面＝该用例以改写组件内部 data 模拟服务端换序；组件 data 改名即红，且不经任何公开面 |
| 10 | `tests/e2e/waterfall/paging.spec.js:36`、`:161`、`:166`、`:168`、`:200`、`:204`、`:244`、`:251`、`:262`、`:310`、`:314`、`:316`、`:340`（13 处） | 取 `.waterfall-page` 的 `__vue__`，读组件内部字段作断言输入：`vm.wf.version`、`vm.pendingPage`、`vm.refreshError`、`vm.items` | 影响面＝冻结视图/翻页契约的断言依赖组件内部命名；字段改名即 13 处同红 |
| 11 | `tests/e2e/waterfall/waterfall.spec.js:218`、`:266`、`:267` | `__vue__` 读 `vm.items`；读 `.wf-grid`、`.posts-image-card` 的组件实例 | 影响面＝瀑布流渲染断言依赖内部字段与子组件实例 |
| 12 | `tests/e2e/waterfall/restart-strict.spec.js:72`、`:74` | `__vue__?.state`、`__vue__.wf.strict` | 影响面＝重启恢复断言依赖内部字段 |
| 13 | `waterfall.spec.js:250`/`:255`、`dashboard-shell.spec.js:175`/`:199`、`review-workbench-failure.spec.js:69`/`:74` | 写框架实例内部：`__vue__.$vuetify.theme.dark = true/false`（6 处） | 影响面＝主题类用例以写 Vuetify 内部布尔切暗色，不经产品主题入口（`src/web/shell/theme-state.js`） |

### 1.3 服务端：跨域导出符号消费与 §3.3 登记对不上（5 条）

| # | 文件:行 | 事实 | 消费方/影响面 |
|---|---|---|---|
| 14 | `src/server/attribution/review.js:12`（:209 调用） | `import { writeBinding, unbindAccount } from '../identity/binding.js'`；:209 `unbindAccount(identityRepo, touched)`。文件头 :9 自述「跨域调用（§3.3 登记）：…writeBinding·unbindAccount」；而 B03 M4 方案 §3.3 新增表只列 `review.js → binding.js#writeBinding` 一行，**`unbindAccount` 未列** | 影响面＝绑定/解绑唯一写路径的两个消费点（:214 `writeBinding`、:209 `unbindAccount`），登记账只覆盖一处 |
| 15 | `src/server/attribution/confirm.js:8` | `import { writeBinding } from '../identity/binding.js'`（用于 `confirmAccountBinding`）。头注 :7 自述「绑定唯一写路径 binding.js#writeBinding（§3.3 登记）」，但 M4 §3.3 表只列 `review.js` 一行，**confirm.js 未列** | 影响面＝同一跨域依赖出现第二个 import 站点；绑定写路径的跨域调用点登记不完整 |
| 16 | `src/server/waterfall/repository.js:7`（:43 使用） | `import { parseImageName } from '../library/naming.js'`。B05 §3.3 表列了 `waterfall/repository.js → library/repository.js`（只读 local_file），**未列 `library/naming.js`** | 影响面＝瀑布流读模型依赖命名解析规则，该依赖不在登记表；naming 规则变更不触发跨域影响面核对 |
| 17 | `src/server/waterfall/routes.js:14`、`:15`、`:16` | 路由文件内实例化他域工厂：`createGates`（crawl/gates.js）、`createPriorityResolver`（platform/priority.js）、`createUiPrefs`（crawl/ui-prefs.js）。B05 §3.3 登记的是 `waterfall/repository.js → crawl/gates.js#releaseSet`（能力面），**装配点 routes.js 未登记**；文件头 :8–:10 自述「装配序列全仓仅此一处（R03）」 | 影响面＝跨域工厂实例化集中在路由文件；装配与端点处理同文件（见清单 2 第 11 条） |
| 18 | `src/server/platform/adapters/danbooru.js:7`（:44 使用）、`konachan.js:8` | `danbooru.js` 从 `./yandere.js` 取 `toPostedAtMs`；`konachan.js` 从 `./yandere.js` 取 `createMoebooruClient`。同族适配器互取导出符号；B05 证据 `artifacts/B05/evidence/receipts.md:28` 记为「`toPostedAtMs` 权威符号（现宿主 `yandere.js`，R03 折回）」，非 §3.3 跨域登记项 | 影响面＝三适配器形成以 `yandere.js` 为中心的依赖星形；`yandere.js` 变更同时影响 D/K 两源 |

> 已登记、不计入本清单的对照项（供整改审核对登记账完整性）：`attribution/ownership.js:7 → library/naming.js#toFolderName`（B03 M4 §3.3「目录名派生函数」）、`crawl/task-routes.js:9 → waterfall/prefs.js`（B05 §2.4 白名单增量）、`artist-panel/query.js:7 → identity/names.js`（B03 §3.3 第三行「四域只读」）。

---

## 2. 清单 2 · 单一职责存疑（12 条）

判定口径：模块描述需要「还…还…顺手…」才说得清；一个文件承载多个互不相关的职责面。逐条给职责面数、面清单与各自消费方。体积为冻结副本实测字节。

| # | 文件:行（面清单） | 事实 | 消费方/影响面 |
|---|---|---|---|
| 1 | `src/server/main.js`（17579 B）<br>6 面：① :38–:297 进程装配/启动链（config·db·journal·repo·factory·routes·server·listen）② :86 `platformClients` + :87 `platformClient()` 出网客户端缓存 ③ :159 `activePixivAccountUids` + :166 `pixivAuthorization` 授权身份解析 ④ :117 `qualifyPixivPorts` 端口资格核验 ⑤ :177 `onArtistAccountBound` 绑定后补捞编排（授权分辨＋端口资格＋记录回捞＋事实日志）⑥ :275 `publishLoginFact` 事实日志发布 | 组合根之外还承载 5 个业务函数；`services` 聚合 :281、路由装配 :301 也在同一文件。业务面④⑤依赖③的授权解析，三者与装配链共处一文件 | 无 import 者（`package.json` start 入口直接跑）；影响面＝进程启动的唯一入口，任何业务面改动都触碰组合根，改一个域要改同一个文件 |
| 2 | `src/server/library/renamer.js`（19133 B）<br>7 面：① :138 `doRename` 命名计划与冲突消解 ② :52 `undoMoves` + :37 `UndoFailure` 回退/撤销 ③ :205 `renameArtistFolder` 单次改名 ④ :129 `runBackgroundRetry` + :236 `retryPendingRename` 后台重试 ⑤ :275 `mergeArtistFolders` 目录合并 ⑥ :374 `clearForArtist` 按画师清理 ⑦ :119 `pendingRename` 单例作业状态 + :383 `pending()` 查询 | 同一文件同时是「计划器」「执行器」「回滚器」「重试调度器」「合并器」「清理器」；作业状态与执行体同处 | 消费方＝`src/server/library/routes.js:9` 导入 / `:18` 调用（唯一生产消费方）；影响面＝重命名全部语义单文件承载，任一面的改动风险覆盖另六面 |
| 3 | `src/server/attribution/review.js`（16514 B）<br>7 面：① :52 `receiveItem` 受理/去重 ② :96 `applyDecision` 判定应用 ③ :137 `applyConfirm` 确认写体 ④ :183 `undoDecision` 撤销 ⑤ :248 `repairExecuted` 修复执行回执 ⑥ :281 `listView` 列表读模型 ⑦ :301 `editNote` 备注 | 写入面（②③④⑤）与读模型（⑥）同文件；确认写体由 review 注入 `confirm.js` 调用，两侧职责边界在运行时才显形 | 消费方＝`src/server/main.js:11` + 6 个测试文件（`tests/e2e/fixtures/m3-env.js:20`、`tests/integration/artist-panel/sup-13-restart-snapshot.test.js:19`、`tests/integration/attribution/source-preference.test.js:13`、`tests/integration/attribution/_fixture.js:13`、`tests/integration/library/_fixture.js:14`、`tests/unit/attribution/review.test.js:7`）；影响面＝审核域全部动作的单点入口 |
| 4 | `src/server/platform/accounts/login.js`（15567 B）<br>4 面：① :86 `puppeteerLauncher` 受控浏览器启动 ② :116 `encryptCredential` + :124 `decryptCredential` 凭据加解密 ③ :132 `createAccountLogin` 流程状态机（:144 `startLogin`、:170 `runFlow`、:211 `completeLogin`、:249 `failFlow`、:263 `getFlow`、:268 `snapshot`、:355 `cancelFlow`）④ :274 `verifyStored`、:336 `verifySession`、:342 `markSessionInvalid`、:350 `sessionDisabled`、:316 `cookiesFor` 会话校验/失效 | 浏览器生命周期、密钥学、状态机、会话判定四类职责同一文件；`:133 flows`/`:134 inflightByPlatform` 状态与全部四面耦合（见清单 4） | 消费方＝`src/server/main.js:15` + 6 个测试/fixture（`tests/e2e/fixtures/platform-env.js:11`、`tests/integration/platform/port-qualification.test.js:17`、`refresh.test.js:13`、`row13-cross-source.test.js:16`、`_fixture.js:12`、`_refresh-helpers.js:10`）；影响面＝登录/会话的全部语义单文件 |
| 5 | `src/server/crawl/port-observer.js`（14184 B）<br>4 面：① :72 `record`、:90 `completeObservation`、:103 `taskRecorder` 观测写入 ② :163 `probeOneExit`、:174 `parseExitIp`、:220 `observeExits` 出网探测 ③ :184 `decideExitRegistration`、:153 `registeredExits` 出口登记判定 ④ :238 `portsView`、:279 `runtimeView`、:233 `loadRows`、:134 `mapOutcome`、:144 `errorSummary` 两个视图组装 | 写面、探测面、判定面、读模型四面同文件；判定面（③）是业务规则，与网络探测（②）同处 | 消费方＝`src/server/main.js:32` + 3 个测试（`tests/integration/crawl/dashboard-routes.test.js:12`、`port-observer.test.js:16`、`tests/unit/crawl/port-observer.test.js:8`）；影响面＝端口观测与出口登记的唯一实现文件 |
| 6 | `src/web/dashboard/ResultsPage.vue`（17667 B）<br>5 面：① :218 `load` 数据装载 ② :171–:217 滚动锚点与恢复（`getScrollContainer`/`readScrollState`/`saveScroll`/`restoreScroll`/`currentAnchor`/`applyRestore`/`keepAnchor`）③ :255–:314 toast 生命周期（`syncToasts`/`addToast`/`removeToast`/`clearToasts`/`onToastHover`/`onToastScroll`/`onToastDragStart`/`onToastDragEnd`/`locate`）④ :316–:382 筛选与分页（`onSearch`/`clearSearch`/`toggleSource`/`selectAll`/`goPage`/`toggleArtist`/`toggleOther`/`toggleOtherItem`）⑤ :383 `onVisibility` 可见性重取 | 数据装载、滚动锚点、toast 计时与拖拽、筛选分页、可见性五面同组件；toast 面自带 4 个拖拽/悬停处理器 | 消费方＝`src/web/dashboard/DashboardPage.vue`；影响面＝成果页全部交互；且本组件是 results 段 observable 的唯一写者（清单 1 第 1 条） |
| 7 | `src/web/artist-panel/ArtistPanel.vue`（18840 B）<br>6 面：① :309 `applySearch` 检索（本地过滤 + `/api/identify`）② :384 `enterException`、:391 `exitException`、:396 `leaveException`、:483 `focusNextException` 异常筛选与定位 ③ :404 `onSelect`、:414 `onSelectBatch`、:421 `onSolo` 勾选提交 ④ :425 `toggleOther`、:434 `closePopover`、:445 `reanchor` 其他来源浮层定位 ⑤ :460 `onViewportChange`、:465 `measure`、:469 `onScrolled`、:474 `scrollToArtist` 滚动显隐与测量 ⑥ :489 `onKeydown`、:494 `cancelLeave`、:497 `scheduleLeave` 键处理与离栏收起定时器 | 检索、异常定位、勾选提交、浮层锚定、滚动测量、键盘与定时器六面同组件；面④⑤⑥彼此共享 DOM 测量结果 | 消费方＝`src/web/App.vue`；影响面＝侧栏全部交互面，单文件近 19 KB（上限 20 KB） |
| 8 | `src/web/dashboard/TasksPage.vue`（12798 B）<br>6 面：① :160 `loadList`、:270 `refreshAll` 列表装载 ② :172 `loadDetail` 详情装载 ③ :206 `saveScroll`、:214 `restoreScroll`、:224 `settleScroll` 滚动保存/恢复 ④ :248 `loadRatio`、:257 `persistRatio` 分栏比例持久化 ⑤ :264 `onVisibility`、:267 `loadIfVisible` 可见性门控 ⑥ :146 `startDrag`、:149 `onDrag`、:155 `endDrag` 拖拽调宽 | 列表、详情、滚动、比例持久化、可见性、拖拽六面同组件；比例持久化直接触 `ui_pref` 端点 | 消费方＝`src/web/dashboard/DashboardPage.vue`；影响面＝任务页全部交互；`persistRatio` 与 `saveScroll` 两套持久化语义同处 |
| 9 | `src/web/waterfall/WaterfallPage.vue`（17265 B）<br>5 面：① :171 `applyView` 视图应用 ② :240 `consumeSeek`、:257 `clearIntent` seek 意图消费 ③ :260 `commit`、:266 `loadMore` 提交/翻页 ④ :318 `onBlacklistChanged` 黑名单变更 ⑤ :322 `openCtx` 右键菜单 | 视图契约、跳页意图、分页提交、黑名单联动、右键菜单五面同组件；②的清理函数被五处调用（方案 m3-plan §2 已登记为唯一清理函数） | 消费方＝`src/web/App.vue`；影响面＝瀑布流全部交互；M3 §2 已把 `page`/`pageCount`/`seekRequest` 的写入方指定为本组件 |
| 10 | `src/web/review/ReviewWorkbench.vue`（15981 B）<br>4 面：① :118 `reload`、:173 `fetchUnfiltered` 列表装载 ② :137 `locate`、:183 `scrollSelected`、:189 `backToList` 定位与滚动 ③ :200 `importFile`、:236 `verifyImport` 导入与校验 ④ :81 `knownKinds`、:85 `exportHref` 导出面派生 | 列表装载、定位滚动、文件导入与校验、导出面四类职责同组件；导入面自带两步（导入→校验）状态 | 消费方＝`src/web/App.vue`（+ `tests/unit/web/review-feedback.test.js`）；影响面＝审核工作台全部交互 |
| 11 | `src/server/waterfall/routes.js`（5040 B）<br>2 面：① :27 `createWaterfallRoutes` 端点处理 ② :31–:40 域内装配（实例化 `createGates`/`createUiPrefs`/`createPriorityResolver`/repository/view/reveal） | 端点处理与域内装配同文件。**边界项**：文件头 :8–:10 已声明「原 services.js 的域内组装折回本文件…装配序列全仓仅此一处」，属方案显式折回，非无意识混装；记录供整改审决定是否拆分 | 消费方＝`src/server/http/routes.js:18` + 3 个测试/fixture；影响面＝瀑布流端点与装配同点修改 |
| 12 | `src/web/review/ReviewItem.vue`（18545 B）<br>2 面：① 单条审核卡展示（:162 `statusLabel`、:165 `paramGroup`、:176 `badgeClass`、:179 `say` 等）② 四类动作（:192 `apply`、:213 `saveNote`、:233 `undo`、:249 `applyRepair`） | 展示与动作同组件。**边界项**：四类动作同属「一张卡的交互面」，职责面数只有 2；体积 18545 B 已接近上限，记录供整改审看是否按「展示/动作」拆分 | 消费方＝`src/web/review/ReviewWorkbench.vue`（+ `tests/unit/web/review-feedback.test.js`）；影响面＝审核卡渲染与四类动作 |

---

## 3. 清单 3 · extends（2 条）

| # | 文件:行 | 事实 | 消费方/影响面 |
|---|---|---|---|
| 1 | `src/server/library/renamer.js:37` | `class UndoFailure extends Error`。Y＝语言内置 `Error`，**非产品内继承**；仅用于 :39 构造 `undo_failed: …` 消息、:40 设 `name`，:59/:73 在回退链上抛出，:125 注释说明后台重试边界承接该异常 | 生产代码唯一的 `extends`。消费方＝`library/routes.js`（经 `createRenamer` 间接）与 `tests/integration/library/renamer-rollback-terminal.test.js`；影响面＝回退失败的单一信号类型，非继承体系 |
| 2 | `tests/unit/web/exit-flow.test.js:51` | `class CountingSource extends FakeEventSource`。Y＝同文件 :8 定义的测试假 `EventSource`（:20 装到 `globalThis.EventSource`），**非产品内继承**，仅用于 :52–:56 计数构造次数 | 测试侧唯一 `extends`。影响面＝该用例以计数子类验证 `stream()` 重开时新建实例；产品代码无对应继承关系 |

**Vue 侧核对**：全仓无 `extends:` 基类继承；`src/web/dashboard/TaskLastRound.vue:70`、`TaskSourceProgress.vue:71` 用 `mixins: [...]`（组合），`other-sources-state.js` 以工厂 + mixin 提供行为，不构成类继承。

---

## 4. 清单 4 · 未登记全局可变状态（13 条）

判定口径：模块级或工厂闭包内的**可写**状态（外部可写的变量、单例缓存、事件监听/订阅登记表、计数器），且不在已登记持有者之列。

已登记白名单＝B02 §2.3（端口池资格/冷却/槽计数、连接状态、会话有效标志）、B03 §6.4、B04 §6.2、B05 §6.2、B05 m3-plan §2、B03 M4 方案 §3.3，外加豁免名单 `src/web/shell/store.js`、`src/web/shell/panel-stream.js`。

`src/web/shell/hotkeys.js` 按用户口径不在本轮范围（该文件在冻结副本中已存在且 M3 §2 已登记 `current`，本报告不列）。

| # | 文件:行 | 事实 | 消费方/影响面 |
|---|---|---|---|
| 1 | `src/server/platform/http-get.js:18` | `const proxyAgents = new Map()`（`egress 标识 -> ProxyAgent`），:19 `agentFor`（:21 `proxyAgents.get`）惰性创建后**永不清理、无容量上限**；模块级、跨请求复用 | 读者＝`agentFor`（全仓唯一出网点内部）；影响面＝按 egress 组合无界增长；出口/代理配置变更后旧 Agent 留在表内，无失效路径 |
| 2 | `src/server/platform/accounts/login.js:133` | `const flows = new Map()`（`flowId -> flow`），注释「成功/失败后保留供查询」；:155/:160 写入，:235/:256 只删 `inflightByPlatform`，`flows` **只增不删**；:167 `nextFlowId()` 用 `flows.size + 1` 生成 id | 读者＝:263 `getFlow`、:268 `snapshot`、:355 `cancelFlow`；影响面＝进程内登录流程登记表无界增长；id 生成依赖表大小，删除语义变更即 id 语义变更 |
| 3 | `src/server/platform/accounts/login.js:134` | `const inflightByPlatform = new Map()`（`platform -> flowId`），:161 写、:235/:256 删；同平台在途去重的唯一登记表 | 读者＝:151 `startLogin` 去重判定、:356 `sessionDisabled` 反查；影响面＝同平台并发登录闸门的全部状态；工厂闭包内单例，组合根只实例化一次 |
| 4 | `src/server/platform/refresh.js:42` | `let round = null`（活动轮次状态，`null`＝无在途轮）；:173 赋值、:144/:176 置空、:150 判重、:57 `inFlightCacheKeys()` 读 | 读者＝`startRound`/`inFlightCacheKeys`（组合根注入 `cacheGovernor.sweep`）；影响面＝启动查新的在途轮唯一状态；进程内单例 |
| 5 | `src/server/library/renamer.js:119` | `let pendingRename = null`（单例重命名作业，含 `failed`/`error`）；:133 标失败、:221/:255/:261/:375 清空、:227 建立、:383 `pending()` 只读快照 | 读者＝`library/routes.js` 经 `createRenamer` 暴露的 `pending`/`retryPendingRename`；影响面＝全库同时只允许一个待重试改名作业；与 :236 后台重试强耦合 |
| 6 | `src/server/library/path-config.js:27`/`:28` | `const pauses = new Set()` + `const gateHistory = []`，经 :29–:35 的 `gate` 对象暴露 `pause/resume/reasons/isPaused/history`；`gateHistory` **只增不删**（每次 pause/resume 各 push 一条） | 读者＝`renamer.js`（:212/:231/:246/:267 调 `pathConfig.gate.pause/resume`）、`library/routes.js`；影响面＝下载/保存闸门的进程内状态与无界历史；闸门原因集合是跨请求共享的可写集合 |
| 7 | `src/server/http.js:92` | `let inflight = 0`（API 在途计数），:95 `+= 1`、:137 `-= 1`、:141 `handle.inflight = () => inflight` 暴露只读 | 读者＝`src/server/lifecycle/routes.js:39/:42` 的排空循环（`hooks.getInflight()`）；影响面＝退出排空判定的唯一输入；计数与请求生命周期绑定，异常路径漏减会阻塞退出 |
| 8 | `src/server/db.js:23` | `const depth = new WeakMap()`（事务嵌套深度，键＝db 实例），:25 读、:28 写 `d+1`、:39 写回 `d`；模块级、跨调用共享 | 读者＝`withTransaction`（全仓唯一事务实现）；影响面＝嵌套事务 SAVEPOINT 命名的唯一来源；异常路径未归零会使后续事务误判嵌套层级 |
| 9 | `src/server/artist-panel/stream.js:20` | `const clients = new Set()`（SSE 订阅者登记表），`createEventStream()` 闭包内；`subscribe` 加入、连接关闭时移除 | 读者＝`publish` 广播路径、`main.js:60` 单例；影响面＝单条 SSE 的全部订阅者；漏移除会向已断开的 `res` 写数据 |
| 10 | `src/web/shell/scroll-visibility.js:10` | `const BOUND = new WeakMap()`（元素 → 绑定状态：`tops` Map、`raf`、`container`），:39 `set`、:85/:90 `get`、:94 `delete`；模块级 | 读者＝7 个组件（`DashboardTabs.vue`、`OtherSourcesGroup.vue`、`ResultsPage.vue`、`TaskDetail.vue`、`TaskGroups.vue`、`TaskSourceProgress.vue`、`TopBar.vue`）+ `tests/unit/web/scroll-visibility.test.js`；影响面＝指令级绑定登记表；WeakMap 键为 DOM，元素移除即不可达，但 `raf` 句柄在 `delete` 前仍可能被调度 |
| 11 | `src/web/shell/error-report.js:8`/`:9` | `const buffer = []`（异常摘要缓冲）+ `let installed = false`（全局三源安装标志），均在 `createErrorReport()` 闭包内；`web/main.js` 在 `new Vue` 前装配一次，故为进程级单例 | 读者＝`capture`/`flush`/`install`；影响面＝前端异常上报的全部缓冲与一次性安装门；`flushSize` 满批才发，进程结束前未满批的条目丢失（属既定行为，非缺陷判定） |
| 12 | `src/server/main.js:59`/`:86`/`:100`/`:108`/`:109` | 组合根模块级可变接线：`:59 let library = null`、`:86 const platformClients = new Map()`（source → 平台客户端）、`:100 let recordFetcher`（惰性赋值）、`:108 let portObserver = null`、`:109 const observeSeam = { taskRecorder: (task) => portObserver.taskRecorder(task) }`。赋值点 :144（recordFetcher）、:212（library）、:242（portObserver） | 读者＝启动链（`server.listen` 回调内使用 `library`/`portObserver`）与 `observeSeam` 的注入消费方；影响面＝组合根用「先声明后赋值」绕过构造序，任何在赋值前触达的调用会拿到 `null`；`platformClients` 无失效路径（同第 1 条性质） |
| 13 | `src/server/waterfall/snapshot.js:17`/`:18` | `let nextId = 1` + `const documents = new Map()`（`viewId → 快照文档`，:14 `MAX_DOCUMENTS = 8`，:58 超限淘汰最早）；`createSnapshotStore()` 闭包内，`waterfall/view.js:12` 构造、`waterfall/routes.js:31` 每路由工厂一份（组合根单例）。**部分登记**：B05 §6.2 与 §11 P9 登记「冻结视图映射为会话内存态（viewId＋version），不落表」，但**未点名持有者文件**；§6.2 把该映射归 `shell/store.js`（前端），服务端这份 `documents` 未被任何表点名 | 读者＝`freeze`/`seek`/`anchorByCurrent`（`view.js` 消费）；影响面＝服务端持有浏览文档实体，进程内 8 份上限、淘汰即旧 `viewId` 失效（409 stale_view）；登记账与代码持有者不一致，后续整改需先对齐口径 |

### 4.1 已登记、不计入本清单的对照项

| 文件:行 | 状态 | 登记出处 |
|---|---|---|
| `src/server/platform/sessions.js:8`/`:9`/`:10` | `sessions` Map、`lapsed` Set、`recoveryConsumer` | B02 §2.3「会话有效标志」（代码注释亦标 §2.3） |
| `src/server/platform/port-pool.js:43`/`:44` | `ports` Map、`waiters` 数组 | B02 §2.3「端口池资格/冷却/槽计数」 |
| `src/server/lifecycle/routes.js:23` | `let exiting = false`（退出防重入） | B05 m3-plan §2「S12 退出协议」行点名该文件 |
| `src/web/shell/theme-state.js:6`/`:7` | `mode`、`target` | B05 m3-plan §2「主题当前值」 |
| `src/web/shell/exit-flow.js:7` | `state = Vue.observable({confirmOpen, phase, error})` | B05 m3-plan §2「S12 退出协议」行点名该文件 |
| `src/web/shell/store.js:81`/`:82`/`:83`、`panel-stream.js:5`/`:6` | 会话态中枢与 SSE 单例 | 豁免名单（用户指定） |

### 4.2 排除口径（扫描命中但未列入）

- **只读常量/分派表**：`src/server/identity/binding.js:267 ACCOUNT_CHANGES`（只 `get`）、`src/server/platform/adapters/*` 的能力表、`src/web/dashboard/labels.js` 的 `TABS`/`PORT_STATUS`、`src/web/review/item-model.js:23 KIND_PARAMS`、`src/web/dashboard/task-state.js` 的 `MIN_RATIO`/`MAX_RATIO`、`src/web/shell/topbar-model.js:4 ACTIONS`（`Object.freeze` 逐项冻结）、`src/server/platform/port-pool.js:38–:40` 的三个成员集。判定依据：无写点。
- **函数内局部变量**：`probe-plan.js:26/50/51`、`counters.js:83/84`、`confirm.js:81/82`、`review.js:138/139`、`settlement.js:24`、`http.js:49/71` 等，生命周期限于单次调用。
- **测试文件级夹具**：`tests/**` 顶层 `let env`/`let ids`/`let seq` 等（如 `tests/e2e/account-buttons-interaction.spec.js:14–:17`），单文件、每用例重赋，非产品侧跨请求状态。
- **`tools/*.mjs` 的派生索引**：`export-batch-plan.mjs:101`、`verify-batch-plan.mjs:27/35`、`verify-schedule.mjs:58` 等，脚本加载时一次构造、之后只读，一次性 CLI 进程。

---

## 5. 盘点方法自述

**扫描范围**：`src/`（服务端 9 域：identity / attribution / account-health / library / artist-panel / platform / crawl / logs / waterfall；web 8 目录：shell / artist-panel / dashboard / review / waterfall / platform 等）、`tests/`（unit / integration / e2e / fixtures）、`tools/`，共 434 文件（含 `.vue`、`.json`、`.sql`、`.mjs`）。**逐文件判，未抽样**：清单 2 的候选集来自体积 + 函数面双指标，清单 1/4 来自全量机械扫描后逐条人工确认。

**检索手段**：

1. 自写 Node 扫描脚本（4 个）：顶层 `let`/`var`、`new Map`/`Set`/`WeakMap`、顶层对象/数组字面量；每个文件的头注释与 `export` 清单；Vue 组件的 `data`/`computed`/`methods`/`emits`/`fetch` 调用清单；跨模块 import 图（`import ... from '..'` 归一为目标路径后按域分组）。
2. 反向 import 查询：对每个候选文件按 `from '.*<文件名>'` 精确匹配消费者，避免同名子串误命中。
3. 定点 `grep`：`__vue__`、`$vuetify`、`this.ui.`、`getPanelUi()/getResultsUi()/getTaskUi()`、`class .* extends`、`new Map|new Set|new WeakMap`、`from '..`。
4. 逐文件阅读：清单 2 的 12 个文件全部读完（含函数体与返回面），清单 4 的 13 条全部回读写入点与读者。

**如何判定「未登记」**：建立白名单后逐条比对，白名单＝

- B02 方案 `artifacts/B02/candidates/b02-plan.r6.1.md` §2.3（不落盘的运行态：端口池资格/冷却/槽计数、连接状态、会话有效标志）、§1.3 跨域调用点；
- B03 方案 `artifacts/B03/construction-plan.md` §3.3（3 行）、§6.4 状态归属；B03 M4 方案 `artifacts/B03/candidates/m04-plan.3e99fd4f.1.md` §3.3（新增 4 行）；
- B04 方案 `artifacts/B04/construction-plan.md` §3.3、§6.2 状态归属；
- B05 方案 `artifacts/B05/construction-plan.md` §2.4（既有文件增量接线）、§3.3、§6.2 状态归属、§11 P9；B05 `artifacts/B05/m3-plan.md` §2 状态归属表；
- 豁免名单：`src/web/shell/store.js`、`src/web/shell/panel-stream.js`。

判定规则：

- **状态**（清单 4）：文件/闭包内的可写状态在上述任一张表中被点名（含「会话内存态」「进程内 LRU」这类**状态类**登记，但需该表点名持有者文件或明确该状态类）→ 视为已登记；只在注释里自称登记、方案表中查不到 → 仍列未登记并注明「自述」。
- **跨域调用**（清单 1.3）：§3.3 表按「调用方 → 被调用符号」逐行比对；表中有同域但不同符号（如只列 `writeBinding` 未列 `unbindAccount`）或只登记能力面未登记装配点 → 列为未登记。
- **单一职责**（清单 2）：只按「职责面数 ≥2 且面之间不共享同一生命周期/同一输入」入选；方案已显式声明折回或面数仅 2 的，列入但标「边界项」。

**已知局限**（不修饰）：

1. 基线是并行施工中的时点快照，M3 收口后行号会漂移；本报告只保证与 `1cf334d5…46f7b` 清单一致。
2. 清单 2 的「职责面」是阅读归纳，非机械可判；面清单已给到函数级行号，便于复核时逐面对账。
3. 清单 4 的「外部可写」按可达性判定（模块级导出或工厂返回面可达即算）；`http-get.js` 的 `proxyAgents` 虽无导出，但经 `agentFor` 间接可增长，按「单例缓存」计入。
4. 未覆盖动态可达性（如运行时 `eval`、字符串拼装的模块加载）；全仓检索未见此类用法。
