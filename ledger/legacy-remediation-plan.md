# B05 存量整改方案 v4（登记账 45 条逐项 · 只出方案不落码）

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据，不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**状态**：DRAFT v4（2026-11-17）。v1→v2 按一审 r1 `FAIL/13`（`ledger/legacy-remediation-plan-review-r1.md` §1 B-01…B-13）整改；v2→v3 按二审全量 r1 `FAIL/3`（`ledger/legacy-remediation-plan-review-second-r1.md` §3.2 S-01—S-03）整改；v3→v4 只按二审增量 r2 `FAIL/1`（`ledger/legacy-remediation-plan-review-second-r2.md` §2.3 **S-04**）修第二次变化间距与 δ 下界，不重开 S-01—S-03。差异集：v1→v2 见 §6，v2→v3 见 §8，v3→v4 见 §9。待一审增量。
**v4 指纹**：`100557 B / 867 行`；SHA-256 见交付回执（自指哈希无法写入文件自身，写后以 `Get-FileHash ledger/legacy-remediation-plan.md -Algorithm SHA256` 实测为准）。v3 输入候选：`93134 B / 793 行 / 3bc28f7b373abc22e299b495a548ad7eede0838f4ed1bbd8a997c43bf0bca4b9`。
**范围**：`ledger/legacy-audit.md` 全部 45 条（深引用 18／单一职责 12／extends 2／未登记全局可变状态 13）。登记账一字未改，仍是唯一事实来源；本文件只出方案，落码按本文件经两审 PASS 后另批派发。
**只读**：`ledger/legacy-audit.md`、`fill.json`、`rule-table.md` 与任何产品代码本方案一字不改。

---

## 0. 基线与行号口径

登记账基线是冻结副本 `1cf334d5…46f7b`（`/tmp/legacy-snapshot2`，2026-11-16T12:32:46Z）。本方案每条位置结论均取自**当前工作区实读（2026-11-17）**；登记账行号只作索引，与实读冲突处以本文件为准。v1 的「其余 41 条命中文件与 HEAD 无差异」一句已删除——该结论不成立（`store.js`、`ArtistPanel.vue`、`danbooru.js` 等均有改动，多个新文件是 untracked），且与本方案判据无关。

| 文件 | 当前体积 | 本方案引用的关键行 |
|---|---|---|
| `src/server/main.js` | 17579 B | `:49` repo 装配、`:99` backfill、`:117` qualify、`:124` login、`:144` recordFetcher、`:148` portQualifier、`:159/:166` 授权、`:177` 绑定后补捞、`:242` portObserver、`:275` publishLoginFact、`:281` services、`:301` createRoutes |
| `src/server/attribution/review.js` | 16514 B | `:12` binding import、`:183` undoDecision、`:193/:266` repairExecuted 使用、`:248` repairExecuted 定义、`:309` 返回面 |
| `src/server/library/renamer.js` | 19133 B | `:37` UndoFailure、`:119` pendingRename、`:133` 失败终态、`:188/:225/:259/:349` 四处 `instanceof UndoFailure`、`:221/:255/:261/:375` 清空、`:227` 建立、`:383` pending() |
| `src/server/platform/accounts/login.js` | 15567 B | `:20` PROTOCOLS、`:79` CHROME_CANDIDATES、`:86` puppeteerLauncher、`:132` createAccountLogin、`:145/:190/:293/:337` PROTOCOLS 四处使用 |
| `src/server/crawl/port-observer.js` | 14184 B | `:116/:126` mapOutcome/errorSummary 写路径、`:134/:144` 定义、`:238` portsView、`:279` runtimeView |
| `src/server/crawl/port-observer-query.js` | — | `:268` buildPortView、`:310` buildRuntimeView（既有读模型） |
| `src/web/shell/store.js` | 13412 B | `:53` resultsUi、`:98` getPanelUi、`:214` getTaskUi、`:254` getResultsUi |
| `src/web/dashboard/ResultsPage.vue` | 17667 B | 17 个赋值点见 §3.1；`:134` computed `ui()`；`:255–305` toast 方法 |
| `src/web/waterfall/WaterfallPage.vue` | 17265 B | `:5` 根节点、`:69` state、`:76` pendingPage、`:257` clearIntent |
| `src/web/waterfall/WaterfallMasonry.vue` | 4877 B | `:6` `.wf-grid`、`:12–:14` 卡片 DOM 属性 |

---

## 1. 总览

### 1.1 判定分布（唯一标签，45/45）

标签定义：**A** 完全不改（零代码）；**A′** 不改但随拆分移动；**B** 只补登记（零代码）；**B′** 补登记、代码判不改（零代码）；**C** 测试侧或单点小改（不新建产品文件）；**D** 产品可读面/契约改动（不新建文件）；**E** 按功能边界拆分（新建文件）。

**A 与 B 的边界**：A 的「完全不改」＝零代码且不新增登记条目；各 A 行引用的 §2.1 S-xx 是全案随附的**现状状态登记**（13 条统一列在 §2.1，随方案生效），不是 A 的施工项。B 的「只补登记」＝零代码但新增一条登记/判据条目（跨域调用表、构造序/终态判据等）。P0 只计 B/B′，因此不存在同一行同时算 A 与 P0 的双重计数。

| 档 | 条数 | 编号 |
|---|---|---|
| **A 完全不改** | 15 | 2-5、2-7、2-8、2-9、2-10、2-11、2-12、3-2、4-2、4-3、4-7、4-8、4-9、4-10、4-11 |
| **A′ 不改但随拆分移动** | 1 | 3-1（随 2-2 迁入 `rename-undo.js`） |
| **B 只补登记** | 12 | 1.1-2、1.1-3、1.1-4、1.1-5、1.1-6、1.1-7、1.1-8、1.3-16、1.3-17、4-4、4-5、4-12 |
| **B′ 补登记，代码判不改** | 4 | 1.3-14、1.3-15、1.3-18、4-13 |
| **C 小改** | 4 | 1.2-9、1.2-13、4-1、4-6 |
| **D 可读面/契约改动** | 4 | 1.1-1、1.2-10、1.2-11、1.2-12 |
| **E 按功能边界拆分** | 5 | 2-1、2-2、2-3、2-4、2-6 |
| **合计** | **45** | 15+1+12+4+4+4+5 = **45** |

**按清单交叉核对（逐条枚举）**：

- **清单 1（18）**：B 9（1.1-2…1.1-8、1.3-16、1.3-17）｜B′ 3（1.3-14、1.3-15、1.3-18）｜C 2（1.2-9、1.2-13）｜D 4（1.1-1、1.2-10、1.2-11、1.2-12）＝ **18 ✓**
- **清单 2（12）**：A 7（2-5、2-7、2-8、2-9、2-10、2-11、2-12）｜E 5（2-1、2-2、2-3、2-4、2-6）＝ **12 ✓**
- **清单 3（2）**：A 1（3-2）｜A′ 1（3-1）＝ **2 ✓**
- **清单 4（13）**：A 7（4-2、4-3、4-7、4-8、4-9、4-10、4-11）｜B 3（4-4、4-5、4-12）｜B′ 1（4-13）｜C 2（4-1、4-6）＝ **13 ✓**

### 1.2 45 条逐项表

列说明：**账行**＝`ledger/legacy-audit.md` 的 L 行（只读索引）；**位置**＝当前工作区实读；**判定**＝唯一标签；**批次**见 §4。

#### 清单 1 · 深引用（18 条）

| # | 账行 | 位置（当前实读） | 判定 | 改法 / 理由 | 批次 |
|---|---|---|---|---|---|
| 1.1-1 | L35 | `store.js:254` `getResultsUi` → `ResultsPage.vue:134` computed `ui()`；**17 个赋值点**：`:317/:318/:322/:323/:329/:330/:336/:338/:339/:342/:346/:347/:348/:358/:360/:369/:373` | **D** | 为 results 段补 **7 个 setter**（`setResultsQuery`／`setResultsPage`／`toggleResultsSource`／`selectAllResultsSources`／`resetResultsExpanded`／`toggleResultsArtist`／`toggleResultsOther`），17 个赋值点全部改经 setter；**删 `setResultsSources`**（无调用方）；**读侧保留 `getResultsUi()` 本体**，键集在 §2.3 冻结。逐点映射见 §3.1 | P3 |
| 1.1-2 | L36 | `store.js:98` `getPanelUi` → `ArtistPanel.vue:121` `data(){ ui: getPanelUi() }` | **B** | 登记「panel 段：读＝本体、写＝setter」；被读键集冻结于 §2.3（`panelMode`／`panelSort`／`panelSearch`／`panelPopover`／`exceptionNotice`／`viewingArtistId`／`panelScroll`） | P0 |
| 1.1-3 | L37 | `store.js:98` → `DashboardPage.vue:71` | **B** | 同 1.1-2 的读面契约；`DashboardPage` 把本体交模板属只读下发；键集 §2.3 | P0 |
| 1.1-4 | L38 | `store.js:214` `getTaskUi` → `TasksPage.vue:87` | **B** | 同 1.1-2；task 段键集 §2.3 | P0 |
| 1.1-5 | L39 | `store.js:214` → `TaskGroups.vue:98` | **B** | 同 1.1-2；task 段键集 §2.3 | P0 |
| 1.1-6 | L40 | `store.js:175` `setDashboardScroll`；读侧 `getPanelUi().dashboardScroll.results`（`ResultsPage.vue:175`）、`.tasks`（`TasksPage.vue:215`）；`DashboardPage.vue:158` 读 `.dashboardScroll[key]` | **B** | `dashboardScroll` 挂在 panel 段是**已定的单一事实**（四个内页共用一本滚动位表）。登记为「唯一持有者＝`store.js` panel 段；跨段读是设计而非越界」，键集 §2.3 点名 `dashboardScroll.{ports,tasks,results,runtime}` | P0 |
| 1.1-7 | L41 | `PortMonitorPage.vue:64`（`portExpanded`）、`App.vue:90/:93`（`panelOpen`／`logsOpen`）、`TaskHistory.vue:121`（`historyOtherOpen`） | **B** | **零代码**：不新增 `isPanelOpen()`（无调用方公开面，撞第 4 条）；四处读（3 个文件）均为只读、写侧均有 setter，登记为读写配对。v1 的 C 标签与「实际零代码」自相矛盾，v2 统一为 B | P0 |
| 1.1-8 | L42 | `dashboard/other-sources-state.js:27/:53` 读 `getTaskUi().otherOpen[surface]`／`.mainSourceOpen[surface]`；写走 `setTaskOtherOpen`／`setTaskMainSourceOpen` | **B** | mixin 已是工厂＋组合（`mixins: [...]`，非继承），读写成对且全经导出面；键集 §2.3 冻结 `otherOpen`／`mainSourceOpen` 的 `progress`／`lastRound` 两键 | P0 |
| 1.2-9 | L48 | `tests/e2e/dashboard/results-kpi.spec.js:40–56`（`vm.kpis = [...]` 换序）、`:96–139`（两处 `vm.kpis = kpis(...)`）、`:103`（`vm.$el` 仅取 DOM 节点）；`tests/e2e/dashboard/_results-payload.js:74–94` `buildPayload` 已支持 `overview`，`:98–103` `installResultsRoutes` 已接收 `options.overview` | **C** | 改为**经路由桩 `overview` 注入**：换序用例 `openResults(page, { overview: { kpis: [重排], verifiedAt: null, scope: null, caliber: null, sources: [] } })`；150ms 高亮用例给 `_results-payload.js` 增 `setOverviewQueue([overviewAt(12346), overviewAt(12347)])`——**队列元素是完整 overview 对象**（`kpis` 在其中一层），不是 KPI 数组（S-01）；页面侧只派发 `visibilitychange`，不再写组件 prop。`vm.$el` 保留（只取 DOM 节点，不读组件字段）。详见 §3.2.1 | P1 |
| 1.2-10 | L49 | `tests/e2e/waterfall/paging.spec.js` **13 处**：`:36/:161/:166/:168/:200/:204/:244/:251/:262/:310/:314/:316/:340` | **D** | `WaterfallPage.vue:5` 根节点新增 **5 个只读属性**：`data-wf-state`／`data-wf-version`／`data-wf-view`／`data-wf-page`／`data-wf-pending`；13 处逐点替换见 §3.2.2，其中 `:250–254`（3 键）与 `:261–265`（4 键）**按原精确键集投影**、不整体展开（S-02）。`pendingPage` 实读 **2 处**（`:166/:204`）；`items` 计数实读 **5 处**（`:169/:252/:263/:317/:341`）＋`:36` 的 `items.map` 1 处；`viewId` 3 处（`:169/:317/:341`）。指引统一指向 §5，不再写「§2.4」 | P4 |
| 1.2-11 | L50 | `tests/e2e/waterfall/waterfall.spec.js:218–226`（`vm.items` → 逐卡 `resolution`）、`:266–277`（`card.$listeners`／`masonry.$listeners`），断言 `:278–280` | **D** | `:218` 的比例断言改从**新增只读 DOM 属性 `data-resolution`**（`WaterfallMasonry.vue:12–:14` 同族）取得，`vm.items` 与 `resOf` 映射整体删除；`:266–277` 的 `$listeners` 面**保留实例读取**并写明「无 DOM 等价物」理由（事件监听集合不是布局/DOM 状态，Vue 2 `$listeners` 是公开运行时面；该断言只证明没有 `open` 消费者、`ctx`／`reveal` 仍在，DOM 无对应可读面）。不把布局断言伪装成事件断言，反之亦然 | P4 |
| 1.2-12 | L51 | `tests/e2e/waterfall/restart-strict.spec.js:72`（`__vue__?.state`）、`:74`（`__vue__.wf.strict`）；`:76/:77` 已读 `wf-filter__mode--active` 类 | **D** | `state` → 根节点 `data-wf-state`；`wf.strict` → 既有选中类（`filter-strict`／`filter-lenient` 的 `wf-filter__mode--active`），**不新增 `data-value`**（O-09：既有可读面已够，补属性撞第 4 条） | P4 |
| 1.2-13 | L52 | 6 处 `__vue__.$vuetify.theme.dark`：`tests/e2e/waterfall/waterfall.spec.js:251/:256`、`tests/e2e/dashboard/dashboard-shell.spec.js:179/:203`、`tests/e2e/review-workbench-failure.spec.js:69/:74` | **C** | 测试改走真实用户入口：点击既有 `data-testid="topbar-theme"`（`TopBarActions.vue:11` 由 `topbar-model.js:9` 下发；`tests/e2e/account-buttons-visual.spec.js:165` 已有先例）。零产品改动、零新增面。`theme.spec.js` 不在此 6 处内，不动 | P1 |
| 1.3-14 | L58 | `attribution/review.js:12` import、`:209` `unbindAccount`、`:214` `writeBinding` | **B′** | 代码判不改（目标符号都在 `identity/binding.js` 导出面）。补登记 `#unbindAccount`；2-3 拆分后调用点随 `undoDecision` 迁入 `attribution/undo.js`，§3.3 只保留一行并在 P5 改挂，不新增第二行 | P0 |
| 1.3-15 | L59 | `attribution/confirm.js:8` import、`:169` 调用 | **B′** | 同 1.3-14；补 `attribution/confirm.js → identity/binding.js#writeBinding` | P0 |
| 1.3-16 | L60 | `waterfall/repository.js:7` import、`:43` `parseImageName` | **B** | 补 `waterfall/repository.js → library/naming.js#parseImageName`（只读，命名解析规则） | P0 |
| 1.3-17 | L61 | `waterfall/routes.js:14/:15/:16` 导入 `createGates`／`createPriorityResolver`／`createUiPrefs`；实例化在 `:34`（gates）／`:40`（priority）／`:39`（ui-prefs） | **B** | 装配点登记为 `waterfall/domain.js`（M4 后域内装配折回该文件；审计时点为 `routes.js:14/:15/:16`），权威表述见 §3.3 与漂移说明。补**三行**（v1 写「两行」但列三行，O-08）：`→ crawl/gates.js#createGates`、`→ platform/priority.js#createPriorityResolver`、`→ crawl/ui-prefs.js#createUiPrefs` | P0 |
| 1.3-18 | L62 | `platform/adapters/danbooru.js:7`、`konachan.js:8` 从 `yandere.js` 取符号 | **B′** | 同族适配器共用解析器是**正确的单一实现**（`konachan.js:5–7` 头注已声明）。抽 `moebooru.js` 只把星形换线性、不动判定，却改 3 文件并加一层无行为转发——撞第 5 条与第 4 条。判不改，补登记一行 | P0 |

#### 清单 2 · 单一职责（12 条）

| # | 账行 | 位置（当前实读） | 判定 | 改法 / 理由 | 批次 |
|---|---|---|---|---|---|
| 2-1 | L74 | `src/server/main.js`（17579 B）：`qualifyPixivPorts :117`、`activePixivAccountUids :159`、`pixivAuthorization :166`、`onArtistAccountBound :177`、`publishLoginFact :275`；装配面 `:59/:86/:87/:100/:108/:109`；`services :281`、`createRoutes :301` | **E** | 把 **③（`activePixivAccountUids`＋`pixivAuthorization`，两个函数）＋④`qualifyPixivPorts`＋⑤`onArtistAccountBound` 共 4 个函数**移到新建 `platform/authorization.js`；**⑥ `publishLoginFact` 留组合根**（一行投影，是注入缝）。`createAuthorization` 依赖写全（含缺的 `backfill`）：`{ db, login, journal, records, backfill, ports }`；`isolationAccountUid` 一并迁入授权面，`activePixivAccountUids` 保持私有。`qualifyPixivPorts` 3 个调用点 `:134/:182/:321` 全部改接。详见 §3.4 | P5 |
| 2-2 | L75 | `library/renamer.js`（19133 B）：`UndoFailure :37`、`undoMoves :52`、`moveAll :65`、`pendingRename :119`、`doRename :138`、`renameArtistFolder :205`、`retryPendingRename :236`、`mergeArtistFolders :275`、`clearForArtist :374`、`pending() :383` | **E** | 拆出**回退/撤销体**（`UndoFailure`＋`undoMoves`＋`moveAll`）→ `library/rename-undo.js`；主文件保留计划器／执行器／重试／合并／清理。`UndoFailure` **不由 `renamer.js` 再导出**（第 3 条禁止兼容层）；全仓 `instanceof UndoFailure` **4 处**（`:188/:225/:259/:349`）改为从新文件 import，测试无符号 import（零测试改动）。详见 §3.6 | P5 |
| 2-3 | L76 | `attribution/review.js`（16514 B）：`receiveItem :52`、`applyDecision :96`、`applyConfirm :137`、`undoDecision :183`、`repairExecuted :248`、`listView :281`、`editNote :301` | **E** | 拆出**撤销写入体** `undoDecision` → `attribution/undo.js`（与 `confirm.js` 同构：confirm＝确认写入体，undo＝撤销写入体）。**`repairExecuted` 权威归属＝`review.js`**（同时被 `repairApproval.read :266` 使用；不随 undo 迁出、不复制），经参数注入 `createUndo`。`createReviewServices` 返回面不变，7 个 tests/ 文件（含 3 个 fixture）import 零变化。详见 §3.5 | P5 |
| 2-4 | L77 | `platform/accounts/login.js`（15567 B）：`PROTOCOLS :20`、`CHROME_CANDIDATES :79–:84`、`puppeteerLauncher :86–:114`、凭据加解密 `:116/:124`、`createAccountLogin :132`、会话判定 `:274/:316/:336/:342/:350` | **E** | **只拆浏览器启动器**：`CHROME_CANDIDATES` **随 `puppeteerLauncher` 一起迁入** `platform/accounts/browser.js`（常量是 launcher 唯一使用的输入；留在 `login.js` 会形成 `login → browser → login` 反向依赖，复制则同一事实两处）。凭据加解密、流程状态机、会话判定判不改（拆出要跨文件传 `credentialKey`，无收益）。`PROTOCOLS` 留 `login.js`，实读 **4 处使用**（`:145/:190/:293/:337`，v1 写「三处」漏计 `verifySession`）。详见 §3.7 | P5 |
| 2-5 | L78 | `crawl/port-observer.js`（14184 B）：写面 `:72/:90/:103`、探测面 `:163/:174/:220`、判定面 `:153/:184`、视图装配 `:238/:279`、`loadRows :233`、`mapOutcome :134`、`errorSummary :144` | **A** | **不改**：纯读模型**已经**在既有 `crawl/port-observer-query.js`（`buildPortView :268`、`buildRuntimeView :310`）；`portsView`／`runtimeView` 是带实时依赖（repo／pool／isolation／cacheStats）的装配函数，搬走会造第二条读模型路径；`mapOutcome`／`errorSummary` 在写路径 `:116/:126` 使用，不是读模型。14184 B 无体积压力。详见 §3.8 | — |
| 2-6 | L79 | `dashboard/ResultsPage.vue`（17667 B）：装载 `:218`、滚动 `:171–:217`、toast `:255–:314`（`syncToasts :255`／`addToast :271`／`removeToast :279`／`clearToasts :286`／`onToastHover :290`／`onToastScroll :294`／`onToastDragStart :298`／`onToastDragEnd :301`／`locate :305`）、筛选分页 `:316–:382`、可见性 `:383` | **E** | 新建 `toast/useResultsToasts.js`，导出 **`createResultsToasts()` 返回静态 mixin**（不是工厂参数注入）；`timers` 的创建与清理一并纳入 mixin 的 `created()`／`beforeDestroy()`（`this.timers`，实例级，非模块级）。`toasts`／`knownArtists`／`firstLoad` 与 9 个方法移入 mixin；`ResultsPage` 只 `mixins: [createResultsToasts()]`。详见 §3.9 | P3 |
| 2-7 | L80 | `artist-panel/ArtistPanel.vue`（18840 B）：`scheduleLeave :497`／`cancelLeave :494`／`onKeydown :489`，守卫读 `modalOpen`／`panelPopover`／`document.activeElement`／`$el` | **A** | **不改**：`scheduleLeave` 的开头守卫依赖组件 DOM 与浮层状态，`onKeydown` 不是定时器生命周期；只包一个 `setTimeout` 的新文件收益低于接口成本（要注入 `shouldLeave`，把判定拆两处）。`leave-timer` 从 P5 与 E 类清单移除 | — |
| 2-8 | L81 | `dashboard/TasksPage.vue`（12798 B） | **A** | `detail` 是全组件共享输入；拆滚动/比例持久化会把它变两处表示（第 5 条）。12798 B 无压力 | — |
| 2-9 | L82 | `waterfall/WaterfallPage.vue`（17265 B）：`applyView :171`、`consumeSeek :240`、`clearIntent :257`、`commit :260`、`loadMore :266`、`onBlacklistChanged :318`、`openCtx :322` | **A** | `clearIntent` 是 m3-plan §2 登记的**唯一清理函数**，实读 **7 个调用点**（`:143/:220/:232/:244/:249/:263/:309`）；`commit`／`loadMore`／`applyView` 共用同一个 `items` 事实。拆任何一面都会把 `items` 或清理判定变两处 | — |
| 2-10 | L83 | `review/ReviewWorkbench.vue`（15981 B）：`reload :118`／`fetchUnfiltered :173`、`locate :137`／`scrollSelected :183`／`backToList :189`、`importFile :200`／`verifyImport :236`、`knownKinds :81`／`exportHref :85` | **A** | **不改**：`api.js` 是 B02 平台账号面的请求封装，不是全仓唯一 fetch 点——组件内已有大量 `fetch('/api/…')` 直写（`ReviewWorkbench.vue:121/:175/:209` 等）；真实约束是 `egress-whitelist.test.js:64–94` 的逐文件守卫：每个 `fetch(` 首参必须是 `/api/…` 字面量。注入 `post`／`get` 会把首参变变量（守卫红）；在 `import-flow.js` 内另起 fetch 则新增第二个请求抽象。`verifyImport :239` 调 `reload()`（重取＋定位＋筛选态），不是简单 GET；纯解析只有 `JSON.parse(text)` 一行，下沉为一行造模块（第 5 条）。网络调用留组件 | — |
| 2-11 | L84 | `waterfall/routes.js`（5040 B）：端点 `:27`＋域内装配 `:31–:40` | **A** | 登记账已标边界项，属 R03 显式折回；5040 B 无压力，拆开要新建 `services.js` 再挪一次装配——正是「后置修缮基线」（第 3 条） | — |
| 2-12 | L85 | `review/ReviewItem.vue`（18545 B）：展示 `:162–:191`、四类动作 `:192–:260`；动作读 `paramGroup`／`params`／`verdict`／`note`／`say`（`:162–:191`） | **A** | **不改**：四类动作依赖同一张卡的表单状态（5 个字段），拆成子组件要 5 个 props＋5 个 emit，父组件仍是状态持有者，同一状态两处表示（第 5 条）；审计账本身标「一张卡的交互面」。18545 B 未超限，本批无腾字节需求。从 P5 与 E 类清单移除 | — |

#### 清单 3 · extends（2 条）

| # | 账行 | 位置（当前实读） | 判定 | 改法 / 理由 | 批次 |
|---|---|---|---|---|---|
| 3-1 | L93 | `library/renamer.js:37` `class UndoFailure extends Error`（`:39` super／`:40` name／`:41` cause；`:59` 抛出；4 处 `instanceof`；`:125` 注释） | **A′** | 不改：最高要求 2 **第三子条**（组合优先于继承）只约束**新代码**；存量 `extends Error` 是语言内置错误类型，非产品内继承体系。改「Error＋code 字段」要动抛出与 4 处 `instanceof`，换来同一信号第二种写法（第 3 条）。随 2-2 迁入 `rename-undo.js`，性质不变。v1 误引「第四子条」（状态纪律），已改（O-07） | 随 P5 |
| 3-2 | L94 | `tests/unit/web/exit-flow.test.js:51` `class CountingSource extends FakeEventSource`（`:52–:56` 计数） | **A** | 测试侧、同文件局部；`FakeEventSource` 也是本文件 `:8` 定义的假件。换包装函数要复制 `addEventListener`／`close` 转发，更长更易错 | — |

#### 清单 4 · 未登记全局可变状态（13 条）

| # | 账行 | 位置（当前实读） | 判定 | 改法 / 理由 | 批次 |
|---|---|---|---|---|---|
| 4-1 | L110 | `platform/http-get.js:18` `const proxyAgents = new Map()`，`:19` `agentFor`，`:21` get，永不清理 | **C** | ① 补登记 §2.1 S-01。② LRU：命中时 `delete`＋`set` 续期；`size > K_CAP` 时删最早并 `agent.close?.()`（`close` 而非 `destroy`，等待在途请求完成；`K_CAP > 候选口数` 使端口 Agent 永不被淘汰；proxy 当前无生产调用方，故无在途 proxy Agent）。`K_CAP = LIMITS.PORT_CANDIDATES.length + 4`；**4 是 [选择]**，当前**无 proxy 生产线路**（`network-health.js` 只有导出，src 内无调用者）。详见 §3.10 | P2 |
| 4-2 | L111 | `login.js:133` `const flows = new Map()`（只增不删），`:167` `nextFlowId` 用 `flows.size + 1` | **A** | **不改**：`flows` 保留成功/失败流程是 HTTP 查询面（`platform/routes.js:60` `login.getFlow`），删了失败原因就读不到。上界＝平台数×人工登录次数（人工操作，非自动增长）。**v1 的「改 id 格式」理由错误（O-03）**：`login-${now()}-${flows.size+1}` 与备选 `login-${now()}-${++flowSeq}` 格式完全相同，真正变化是尾段语义（map size→单调计数）。结论可保留，但不能用「改格式」论证；改用「保留查询面＋人工上界」。详见 §3.10 | — |
| 4-3 | L112 | `login.js:134` `const inflightByPlatform = new Map()` | **A** | 同平台在途去重的唯一登记表，写 `:161`、删 `:235/:256` **成对**，有界＝平台数；现状登记见 §2.1 S-03（随方案生效） | — |
| 4-4 | L113 | `platform/refresh.js:42` `let round = null`（`:144/:176` 置空、`:173` 赋值、`:150` 判重） | **B** | 补登记 §2.1 S-04 与「no round」判据（工厂闭包、单在途轮）；不改 | P0 |
| 4-5 | L114 | `library/renamer.js:119` `let pendingRename = null`（`:133` 标失败、`:221/:255/:261/:375` 清空、`:227` 建立、`:242` 失败入口拦截、`:383` `pending()`） | **B** | **v1 的「有 HTTP 读面／failed 用户可见终态」两个前提均不成立（B-12）**：`library/routes.js:26–27` 未解构 `renamer`，无 `/api/library/*` 端点调用 `pending()`。真实消费面：生产只有 `retryPendingRename`／`clearForArtist` 内部读；`pending()` 快照的读者是 **5 个集成测试文件、15 处断言**（`renamer-core`／`removal`／`renamer-removal`／`renamer-rollback-undo`／`renamer-rollback-terminal`）。**结构上限＝1**（单槽，不是 Map/数组）；显式出口＝下一次 `doRename` 成功清空（`:221`）或新失败覆盖（`:227`）、画师移除 `clearForArtist`（`:375`）。失败原因保留是 seq 591(3) 语义。登记 §2.1 S-05，零代码 | P0 |
| 4-6 | L115 | `library/path-config.js:27/:28` `const pauses = new Set()` + `const gateHistory = []`（`:30/:31` 各 push 一条） | **C** | `pauses` 登记（`add`/`delete` 成对、有界）。`gateHistory` 唯一读者＝`tests/integration/library/renamer-core.test.js:140`（生产零读者），设 `MAX_HISTORY = 200`，超限 `shift()`；[选择] 200≈100 次改名/合并，足够测试与分析。登记 §2.1 S-06/S-07 | P2 |
| 4-7 | L116 | `http.js:92` `let inflight = 0`（`:95` `+= 1`、`:137` `-= 1`、`:141` 只读暴露） | **A** | `finally` 必减（`:136–:138`），唯一读者＝退出排空；现状登记见 §2.1 S-08（随方案生效） | — |
| 4-8 | L117 | `db.js:23` `const depth = new WeakMap()`（`:25` 读、`:28` 写、`:39` 写回） | **A** | `finally` **恢复入栈前深度 `d`**（`:39` `depth.set(db, d)`；嵌套时 d>0，不是一律归零，N-04），键＝db 实例；现状登记见 §2.1 S-09（随方案生效） | — |
| 4-9 | L118 | `artist-panel/stream.js:20` `const clients = new Set()`（`subscribe` 加、`res.on('close')` 删） | **A** | `close` 时移除，成对；现状登记见 §2.1 S-10（随方案生效） | — |
| 4-10 | L119 | `shell/scroll-visibility.js:10` `const BOUND = new WeakMap()`（`:39` set、`:85/:90` get、`:94` delete、`:89–:95` `unbind`） | **A** | 实读 `unbind` 在 `:89–:95`，`:93` **已** `cancelAnimationFrame(state.raf)`（v1 引 `:102–:107` 为旧行号）。`detach` 只在容器替换时调用、元素仍在树上，raf 对当前元素的 `setHidden` 是正确显隐；取消会漏一次显隐。判不改，现状登记见 §2.1 S-11（随方案生效） | — |
| 4-11 | L120 | `shell/error-report.js:8/:9` `const buffer = []` + `let installed = false`（`createErrorReport` 闭包，`web/main.js` 装一次） | **A** | `pagehide` 强制 flush（`:31–:33`）；`installed` 一次性门；现状登记见 §2.1 S-12（随方案生效） | — |
| 4-12 | L121 | `src/server/main.js`：`let library = null :59`、`platformClients :86`、`platformClient() :87`、`recordFetcher :100`、`portObserver :108`、`observeSeam :109`；赋值 `:144/:212/:242` | **B** | **零代码，只登记**（v1 的「C＋B」双标签改为单 B，O-11）：§2.1 S-13 写构造序不变量——`portObserver` 赋值 `:242` 早于唯一调用点 `listen` 回调 `:317–:336`；`platformClients` key 有界＝`source_adapter` 行数。不采用 v1 的 `observeSink?.()` 改法（`?.` 会造出「未赋值」伪分支，且比现状更松） | P0 |
| 4-13 | L122 | `waterfall/snapshot.js:17/:18` `let nextId = 1` + `const documents = new Map()`（`:14` `MAX_DOCUMENTS = 8`，`:58` 超限淘汰） | **B′** | **零代码，只登记＋对齐口径**（v1 的「B＋C」双标签改为单 B′）：§2.1 S-14 点名服务端 `documents` 持有者；与前端 `shell/store.js` 的 `waterfallUi.viewId` 是**两端各持一份、以 viewId 关联**，不是重复表示。`nextId` 单调递增，不改 | P0 |

---

## 2. 状态登记与键集冻结

### 2.1 状态持有者补登记表（第 2 条第四子条落地载体）

本表与 B02 §2.3／B03 §6.4／B04 §6.2／B05 §6.2／B05 m3-plan §2 并列。后续新增模块级可写状态必须在本表登记或说明为何不需要。

| 编号 | 状态 | 持有者（文件:位置） | 生命周期 | 读者 | 说明 / 为何不需收敛 |
|---|---|---|---|---|---|
| S-01 | `proxyAgents: Map<egressKey, ProxyAgent>` | `src/server/platform/http-get.js:18` | 进程 | `agentFor`（唯一） | LRU 上限 `LIMITS.PORT_CANDIDATES.length + 4`（4 为 proxy 余量 [选择]，当前无 proxy 生产线路）；命中续期，超限 `close()` 后删最早（4-1） |
| S-02 | `flows: Map<flowId, flow>` | `src/server/platform/accounts/login.js:133` | 进程 | `getFlow`／`snapshot`／`cancelFlow`／`sessionDisabled` | 不收敛：流程保留是 HTTP 查询面（`platform/routes.js:60`）；上界＝平台数×人工登录次数；id 格式与现值相同，不设淘汰（4-2） |
| S-03 | `inflightByPlatform: Map<platform, flowId>` | `login.js:134` | 进程 | `startLogin` 去重、`sessionDisabled` 反查 | `set`/`delete` 成对（`:161`↔`:235/:256`），有界＝平台数（4-3） |
| S-04 | `round: object / null` | `src/server/platform/refresh.js:42` | 进程（工厂单例） | `startRound`／`inFlightCacheKeys` | 单在途轮；置空 `:144/:176`（4-4） |
| S-05 | `pendingRename: object / null` | `src/server/library/renamer.js:119` | 进程（工厂单例） | 生产：`retryPendingRename`／`clearForArtist`；快照 `pending()`：5 个集成测试文件（15 处断言） | **单槽上限＝1**；成功清空 `:221`、新失败覆盖 `:227`、画师移除 `:375`；无 HTTP 读面；失败原因保留是 seq 591(3)（4-5） |
| S-06 | `pauses: Set<reason>` | `src/server/library/path-config.js:27` | 进程 | `gate.reasons/isPaused`、`renamer`、`library/routes` | `add`/`delete` 成对，要求集合有界（4-6） |
| S-07 | `gateHistory: Array<{action,reason}>` | `path-config.js:28` | 进程 | `gate.history()`（仅测试 `renamer-core.test.js:140`） | `MAX_HISTORY = 200`，超限 `shift()`（4-6） |
| S-08 | `inflight: number` | `src/server/http.js:92` | 进程（handler 单例） | `handle.inflight()` → `lifecycle/routes.js:39/:42` | `finally` 必减；唯一读者＝退出排空（4-7） |
| S-09 | `depth: WeakMap<db, number>` | `src/server/db.js:23` | 进程 | `withTransaction`（唯一） | `finally` **恢复入栈前深度 `d`**（`:39` `depth.set(db, d)`；嵌套事务恢复 d>0 是正确行为，不是一律归零）；键＝db 实例（4-8、N-04） |
| S-10 | `clients: Set<res>` | `src/server/artist-panel/stream.js:20` | 单事件流实例 | `publish` 广播 | `close` 时移除（4-9） |
| S-11 | `BOUND: WeakMap<el, state>` | `src/web/shell/scroll-visibility.js:10` | 页面 | `unbind`（`:89–:95`，`:93` `cancelAnimationFrame` ＋ `BOUND.delete`）／`componentUpdated` | 已收口，不改（4-10） |
| S-12 | `buffer: []` + `installed: boolean` | `src/web/shell/error-report.js:8/:9` | 页面（装一次） | `capture`／`flush`／`install` | `pagehide` 强制 flush；一次性安装门（4-11） |
| S-13 | `library`／`platformClients`／`recordFetcher`／`portObserver`／`observeSeam`／`authorization`（本方案新增槽） | `src/server/main.js:59/:86/:100/:108/:109`；`authorization` 声明于 `:49` 前、赋值于 `:154` 后（§3.4） | 进程（组合根模块级） | 启动链 `:317–:336`、`createRoutes(services,…)` `:301`；`authorization` 读方＝`repo.onAccountAdded`（`:52` 惰性包装）、`login.onBound`（`:132–:134`）、`startupRefresh`（`:199`）、`portObserver`（`:248`）、`listen`（`:317/:321`） | 构造序不变量：`portObserver` 赋值 `:242` 早于唯一调用点 `listen` 回调；`platformClients` key 有界＝`source_adapter` 行数；`authorization` 只在实例化后经惰性包装取值、构造后不再改写（4-12、N-01） |
| S-14 | `nextId: number` + `documents: Map<viewId, snapshot>` | `src/server/waterfall/snapshot.js:17/:18` | 进程（工厂单例） | `freeze`／`seek`／`anchorByCurrent` | 上限 8，淘汰旧 `viewId` → 409 `stale_view`；与前端 `waterfallUi.viewId` 两端各持一份、以 viewId 关联（4-13） |

### 2.2 既有白名单（沿用，不重登）

`src/server/platform/sessions.js:8/:9/:10`（B02 §2.3）｜`platform/port-pool.js:43/:44`（B02 §2.3）｜`lifecycle/routes.js:23`（B05 m3-plan §2）｜`web/shell/theme-state.js:6/:7`（B05 m3-plan §2）｜`web/shell/exit-flow.js:7`（B05 m3-plan §2）｜`web/shell/store.js:81/:82/:83`、`panel-stream.js:5/:6`（豁免名单）｜`web/shell/hotkeys.js` 的 `current`（B05 m3-plan §2，用户口径不在本轮范围）。

### 2.3 读面键集冻结（O-01，接受「键名即契约」的前提）

1.1-2…1.1-8 与 1.1-1 的读侧保留「getter 返回本体」；为避免该口径退化成无约束的深引用，**冻结以下键集**。组件只允许读表内键；新增读取须先在本表登记（改键必须同时改 §2.1 与消费方）。

**panel 段（`getPanelUi()` 返回 `uiState` 本体）**

| 键 | 类型 | 读方（当前实读） | 写入口 | 失效路径 |
|---|---|---|---|---|
| `panelOpen` | boolean | `App.vue:90` | `setPanelOpen`／`togglePanel` | 页面重建 |
| `panelMode` | `'search'`／`'exception'` | `ArtistPanel.vue:14/16/31/139/148/159/228/272/355`、`PanelList.vue:45` | `setPanelMode` | 页面重建 |
| `panelSearch` | string | `ArtistPanel.vue:14/355/399` | `setPanelSearch` | 页面重建 |
| `panelSort` | `'name'`／`'name-desc'`／`'default'` | `ArtistPanel.vue:15/151/159`、`PanelList.vue:58` | `setPanelSort` | 页面重建 |
| `panelScroll` | number | `PanelList.vue:117` | `setPanelScroll` | 页面重建 |
| `panelPopover` | `number / null` | `ArtistPanel.vue:178/215/426/439/446/499`、`PanelList.vue:34` | `setPanelPopover` | 页面重建 |
| `viewingArtistId` | `number / null` | `ArtistPanel.vue:484`、`PanelList.vue:33` | `setViewingArtist` | 页面重建 |
| `exceptionNotice` | `{text,seq} / null` | `ArtistPanel.vue:168/208` | `showExceptionNotice`／`clearExceptionNotice` | 页面重建 |
| `logsOpen` | boolean | `App.vue:93` | `setLogsOpen` | 页面重建 |
| `portExpanded` | number[] | `PortMonitorPage.vue:64` | `togglePortExpanded` | 页面重建 |
| `dashboardScroll` | `{ports,tasks,results,runtime}` | `DashboardPage.vue:158`、`ResultsPage.vue:175`、`TasksPage.vue:215` | `setDashboardScroll` | 页面重建 |

**task 段（`getTaskUi()`）**

| 键 | 类型 | 读方 | 写入口 | 失效路径 |
|---|---|---|---|---|
| `selectedTaskId` | `number / null` | `TasksPage.vue:90/113/272` | `setTaskSelection` | 页面重建 |
| `search` | string | `TaskGroups.vue:18/113` | `setTaskSearch` | 页面重建 |
| `statusFilter` | string | `TaskGroups.vue:23/112` | `setTaskStatusFilter` | 页面重建 |
| `otherOpen` | `{progress,lastRound}` | `other-sources-state.js:27` | `setTaskOtherOpen` | 页面重建 |
| `mainSourceOpen` | `{progress,lastRound}` | `other-sources-state.js:53` | `setTaskMainSourceOpen` | 页面重建 |
| `historyOtherOpen` | number[] | `TaskHistory.vue:121` | `setTaskHistoryOtherOpen` | 页面重建 |

**results 段（`getResultsUi()`；1.1-1 写侧改 setter、读侧保留）**

| 键 | 类型 | 读方 | 写入口 | 失效路径 |
|---|---|---|---|---|
| `q` | string | `ResultsPage.vue:28/145` | `setResultsQuery` | 页面重建 |
| `page` | number | `ResultsPage.vue:226/352/354` | `setResultsPage`／`setResultsQuery` | 页面重建（SUP-09 回第 1 页） |
| `sources` | `string[] / null` | `ResultsPage.vue:31/224` | `toggleResultsSource`／`selectAllResultsSources` | 页面重建 |
| `allSources` | boolean | `ResultsPage.vue:32/224` | `toggleResultsSource`／`selectAllResultsSources` | 页面重建 |
| `expanded` | number[] | `ResultsPage.vue:56` | `resetResultsExpanded`／`toggleResultsArtist` | 页面重建 |
| `otherOpen` | boolean | `ResultsPage.vue:57` | `toggleResultsOther` | 页面重建 |

> 未列键（如 `panelDraft`、`reviewFilter`、`reviewRevision`、`crawlRevision`、`taskUi`／`resultsUi`／`waterfallUi` 整段）不属于组件读取契约：有专用 getter／订阅入口的走专用入口，不得经 `getPanelUi()` 深读。`panelDraft` 只在 `store.js` 内部使用。

### 2.4 本方案新增的模块级状态：新模块 0 个（组合根槽 1 个已登记）

- `authorization.js`、`browser.js`、`undo.js`、`rename-undo.js` 都是工厂/无状态函数，不持有模块级可写状态。
- `useResultsToasts.js` 的 `timers` 是 `this.timers`（**实例级**，Vue 组件生命周期持有），不是模块级；`createResultsToasts()` 返回静态 mixin，模块级无状态。
- `main.js` 的 `authorization` 是**组合根槽**（`let` 声明 + 一次赋值），与既有 `library`／`portObserver` 同型，已并入 §2.1 S-13 登记；它不是新模块内的状态持有者，故新模块的模块级可写状态仍为 **0 个**（N-01）。

---

## 3. 关键改法详述（只写要落码的条目）

### 3.1 store setter 面契约（1.1-1）

**现状**：`getResultsUi()` 返回 observable 本体（`store.js:254–256`）；`ResultsPage.vue:134` computed `ui()` 持有本体后**直接赋值 17 处**。登记账 L35 的「16 处」是计数笔误（它自己列了 17 个行号），v2 以行号枚举为准：**17 个赋值点**。

**为什么读侧保留本体**：读者只有 `ResultsPage` 一个（`grep getResultsUi` 仅 `:96` import、`:134` computed）；把 6 个键各造一个 getter 调用方仍是同一组件——只增行数、不复用（第 5 条）。`getPanelUi()`／`getTaskUi()` 已是「读本体、写 setter」同一模式，results 段改第二种会造第四种 store 契约。读侧键集已在 §2.3 冻结，不是无约束深引用。

**store 新增导出（7 个，全部有调用方）**：

```js
// ---- 成果页会话态写入口（B05 存量整改 1.1-1；与本段既有 setPanel*/setTask* 同构）----
export function setResultsQuery({ q, page }) {
  const r = uiState.resultsUi;
  r.q = q;
  r.page = page;
}
export function setResultsPage(page) {
  uiState.resultsUi.page = page;
}
export function toggleResultsSource(key) {
  const r = uiState.resultsUi;
  if (r.allSources) { r.allSources = false; r.sources = [key]; return; }
  const list = r.sources ?? [];
  const i = list.indexOf(key);
  if (i >= 0) list.splice(i, 1); else list.push(key);
  r.sources = list.length === 0 ? null : list;
  if (list.length === 0) r.allSources = true;
}
export function selectAllResultsSources() {
  uiState.resultsUi.allSources = true;
  uiState.resultsUi.sources = null;
}
export function resetResultsExpanded() {
  uiState.resultsUi.expanded.splice(0);
}
export function toggleResultsArtist(artistId) {
  const list = uiState.resultsUi.expanded;
  const i = list.indexOf(artistId);
  if (i >= 0) list.splice(i, 1); else list.push(artistId);
}
export function toggleResultsOther() {
  uiState.resultsUi.otherOpen = !uiState.resultsUi.otherOpen;
}
```

**入参由调用方保证，setter 不做二次校验（S-03，第 4 条）**：

- `q` 只来自 `ResultsSearchBar.vue:12` 的原生输入 `.value`（字符串；清空为 `''`）。
- `page` 只来自三类真实来源：`ResultsPage.vue:67/74` 的 `v-for p in data.pageCount`（正整数）、`ResultsPage.vue:342/:348` 的常量 `1`、`onSearch`／`clearSearch` 的显式 `page: 1`。
- 全部调用点（`ResultsPage.vue:67/74/342/348`、`ResultsSearchBar.vue:12`）都已给齐参数，没有缺参、非字符串或非法页的输入；因此不设默认值、不设 `typeof`／`Number.isInteger` 判定、不设非法值回退。`setResultsQuery` 的 `page` 为必填（两个调用点都显式给 `1`）。
- 这是对页面既有行为的等价迁移（原 `ResultsPage.vue:317/318/322/323` 直接赋值），不是新增产品语义；也不新增「非法 setter 输入」测试来制造需求。

**17 个赋值点 → setter 映射（逐点闭合）**：

| 行 | 现写法 | 改为 |
|---|---|---|
| `:317` | `this.ui.q = value` | `setResultsQuery({ q: value, page: 1 })` |
| `:318` | `this.ui.page = 1` | 并入上一行 |
| `:322` | `this.ui.q = ''` | `setResultsQuery({ q: '', page: 1 })` |
| `:323` | `this.ui.page = 1` | 并入上一行 |
| `:329` | `this.ui.allSources = false` | `toggleResultsSource(key)` |
| `:330` | `this.ui.sources = [key]` | 同上 |
| `:336` | `this.ui.sources = list` | 同上 |
| `:338` | `this.ui.allSources = true` | 同上 |
| `:339` | `this.ui.sources = null` | 同上 |
| `:342` | `this.ui.page = 1` | `setResultsPage(1)` |
| `:346` | `this.ui.allSources = true` | `selectAllResultsSources()` |
| `:347` | `this.ui.sources = null` | 同上 |
| `:348` | `this.ui.page = 1` | `setResultsPage(1)` |
| `:358` | `this.ui.page = page` | `setResultsPage(page)` |
| `:360` | `this.ui.expanded.splice(0)` | `resetResultsExpanded()` |
| `:369` | `list.push/splice`（`list = this.ui.expanded`） | `toggleResultsArtist(artistId)` |
| `:373` | `this.ui.otherOpen = !this.ui.otherOpen` | `toggleResultsOther()` |

**读点不动（实读）**：`this.ui` 6 处（`:145` `q`、`:224/:225/:226` `sources`/`q`/`page`、`:352/:354` `page`）＋模板 5 处（`:28` `q`、`:31/:32` `sources`/`allSources`、`:56/:57` `expanded`/`otherOpen`）。`pageScrollTop`／`pendingPageScroll` 是组件局部，不进 store。

**合并写**：`onSearch` 原「写 q→写 page→load」三步合为 `setResultsQuery({ q, page: 1 })`；中间态（q 新、page 旧）不可观测。当前无 watcher 读取该中间态，行为等价且净改善（不会发出 page 旧的新 q 请求）。

**字节**：`store.js` 13412 B + 7 个函数约 +1.3 KB ≈ 14.7 KB；`ResultsPage.vue` 17667 B − 本项约 0.6 KB，且 2-6 同时 −约 3.2 KB → ≈ 13.9 KB。均 <20 KB。

**自证**：第 2 条——写点收进唯一持有者 `store.js`，组件不再写 store 内部；第 3 条——不建第二个 store、无兼容层；第 4 条——7 个 setter 全部有调用方，`setResultsSources` 已删；第 5 条——17 处写点只有一个权威入口。

### 3.2 测试面改造（1.2-9／1.2-10／1.2-11／1.2-12／1.2-13）

#### 3.2.1 1.2-9：KPI 换序与高亮窗口改走路由桩

- **换序用例**（`results-kpi.spec.js:40–56`）：`openResults(page, { overview: { kpis: [{key:'partialWorks',value:1},{key:'completeWorks',value:2},{key:'newPages',value:3}], verifiedAt: null, scope: null, caliber: null, sources: [] } })`；断言卡片 `data-key` 顺序。`installResultsRoutes` 在 `_results-payload.js:98–103` 已接收 `options.overview`，`buildPayload :74–91` 已用它生成载荷；`openResults :8–14` 已透传 options。**不新增网络桩，只是换夹具输入。**
- **150ms 高亮用例**（`:96–139`）：`_results-payload.js` 增 `state.overviewQueue = []`，并在返回对象上暴露 `setOverviewQueue(list) { state.overviewQueue.push(...list); }`（与既有 `setOverview` 同处）。**队列元素＝完整 overview 对象**（`{ kpis, verifiedAt, scope, caliber, sources }`，与 `buildPayload :74–91` 的 `overview` 参数、`ResultsPage.vue:19–23` 的 `data.overview.*` 消费同形；KPI 数组只在 `overview.kpis` 这一层）。处理器改为：
  ```js
  const overview = state.overviewQueue.shift() ?? state.overview;
  await route.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify(buildPayload({ ...request, dataset: state.dataset, sourceOptions: state.sourceOptions, overview })) });
  ```
  不再整体 spread `state`，队列字段不会进载荷；队列空时回落 `state.overview`（`setOverview` 仍服务 `:134–138` 的单卡用例）。队列在 `openResults` **之后**设置，因此首屏 GET 不消费队列。
  测试侧：
  ```js
  const overviewAt = (value) => ({
    kpis: [{ key: 'newPages', value }, { key: 'completeWorks', value: 678 }, { key: 'partialWorks', value: 90 }],
    verifiedAt: null, scope: null, caliber: null, sources: [],
  });
  routes.setOverviewQueue([overviewAt(12346), overviewAt(12347)]);
  ```
  页面内 MutationObserver 的观察配置须**同时覆盖 class 与文本**：`observe(card, { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true })`——现有 `:112` 只观察 `class`，捕不到 `batch-kpi-value` 的文本更新。
  **两次派发必须串行，且间隔必须可核**：`ResultsPage.load`（`:218–:233`）用 `requestSeq` 丢弃旧响应，先发后到的那次会被吞掉。正确顺序＝`const r1 = page.waitForResponse((r) => r.url().includes('/api/dashboard/results'));` → 派发 `visibilitychange` → `await r1` 并等文本变为 `12,346 页`（`on` 已记录）→ `await page.waitForTimeout(90)` → 派发第二次 → 等文本变为 `12,347 页`。δ＝`assign2.t - on.t`，90ms 等待使 δ 落在 **[80, 150)**：既晚于首值完成（串行纪律），又仍在首个 150ms 窗口内；δ 本身由记录到的时刻核出，不靠 sleep 断言。
  - `on`＝首次 `kc--flash` 出现；
  - `assign2`＝`batch-kpi-value` 文本首次变为 `12,347 页`（由文本 mutation 取时刻，不再靠人工 `snap`）；
  - `off`＝`kc--flash` 消失。
  **δ 与两种实现的时刻表**（δ 取 80–90ms；错误实现＝每次变化都清 timer 重计 150ms）：

  | 实现 | on | assign2 | off | off−on | 上界判定 |
  |---|---:|---:|---:|---:|---|
  | 正确：第二次变化不清 timer | 0ms | 90ms | 150ms | 150ms | 通过 |
  | 错误：第二次变化重启 timer | 0ms | 90ms | 240ms | 240ms | **红** |
  | 错误：第二次变化「立刻」到达（δ≈5ms） | 0ms | 5ms | 155ms | 155ms | 仅靠上界会假绿 |

  第三行正是 S-04：δ 无下界时，`<150`／`<200` 两条上界挡不住重启。因此断言清单改为：

  1. `on` 存在——首次改值必须点亮高亮（挡「根本没触发」）；
  2. `assign2.t - on.t >= 80`——**δ 下界**，挡「立刻派发」及一切无法区分重启的小间隔（δ≤50ms 的假绿区排除）；
  3. `assign2.t - on.t < 150`——第二次变化仍落在首个 150ms 窗口内（seq 450 原义务）；
  4. `off.t - on.t < 200`——挡「每次变化重启 150ms 计时」：错误实现 `off−on = δ+150 ≥ 230`（δ=80 时 230、δ=90 时 240）；
  5. `batch-kpi-value` 文本为 `12,347 页`——挡「第二次值未应用」；
  6. `:134–138` 单卡不牵连（`routes.setOverview(...)`＋一次刷新）——挡「全卡重绘／牵连」。

  `vm.$el` 保留（只取 DOM 节点）。
- **为什么不是「A 不改」**：v1 的理由（`kpis` 是 computed setter、换序只能改网络响应）两条都与实读不符——`kpis` 是 `BatchKpiCards.vue:43` 的 prop，`:88` 是 watch 不是 computed setter；路由桩本来就支持 `overview`。测试继续写 prop 的旁路已消除。

#### 3.2.2 1.2-10：`data-wf-*` 只读面与 13 处替换

`WaterfallPage.vue:5` 根节点新增 5 个属性（每个都有 e2e 消费者）：

| 属性 | 绑定 | 消费者（paging.spec.js） |
|---|---|---|
| `data-wf-state` | `state` | `restart-strict.spec.js:72`（1.2-12） |
| `data-wf-version` | `wf.version` | `:161/:169/:200/:244/:252/:263/:310/:317/:341`（9 处） |
| `data-wf-view` | `wf.viewId ?? ''` | `:169/:317/:341`（3 处） |
| `data-wf-page` | `wf.page` | `:169/:263/:317/:341`（4 处） |
| `data-wf-pending` | `pendingPage === null ? '0' : '1'` | `:166/:204`（2 处） |

**13 处逐点替换**（`readView` 是新增测试内 helper，统一读根节点，**类型显式归一**，W-05）：

```js
const root = () => document.querySelector('[data-testid="waterfall-page"]');
const countCards = () => root().querySelectorAll('[data-work-id]').length;
const readView = () => ({
  version: Number(root().dataset.wfVersion), // DOM 属性是字符串，断言用数字
  viewId: root().dataset.wfView,             // 字符串（空串＝无视图）
  page: Number(root().dataset.wfPage),       // 同上
  items: countCards(),                       // 数字
});
// 严格模式：读既有选中类（ViewFilterControl.vue:10/:17），不新增 data-value
const strictMode = () => (document.querySelector('[data-testid="filter-strict"]')
  .classList.contains('wf-filter__mode--active') ? 'strict' : 'lenient');
```

`data-wf-page`／`data-wf-version` 落 DOM 后都是字符串，故 `Number(...)`；`viewId` 保持字符串；`items` 用计数。以上全部是**浏览器侧** helper（`page.evaluate` 内调用），不引入 Playwright API。需要精确键集的两处**不整体展开**（见下表 #8／#9）。

| # | 行 | 现读 | 改为 |
|---|---|---|---|
| 1 | `:36` | `vm.items.map(c => workId#pageKey)` 去重 | `[...document.querySelectorAll('[data-work-id]')].map(el => `${el.dataset.workId}#${el.dataset.pageKey === 'single' ? '' : el.dataset.pageKey}`)`（与 `cardInstanceKey` 的 `pageKey ?? ''` 同义） |
| 2 | `:161` | `wf.version === v` | `Number(root().dataset.wfVersion) === v` |
| 3 | `:166` | `pendingPage === null` | `root().dataset.wfPending === '0'` |
| 4 | `:167–171` | `{version,viewId,page,items.length}` | `readView()`（保留 `viewId`：跨视图不得串数据的主断言） |
| 5 | `:200` | `wf.version === v` | 同 #2 |
| 6 | `:204` | `pendingPage === null` | 同 #3 |
| 7 | `:244` | `wf.version === v` | 同 #2 |
| 8 | `:250–254` | `{version,strict,items.length}` | `const v = readView(); ({ version: v.version, strict: strictMode(), items: v.items })`——**只投影 3 键**，不带 `viewId`／`page` |
| 9 | `:261–265` | `{version,strict,page,items.length}` | `const v = readView(); ({ version: v.version, strict: strictMode(), page: v.page, items: v.items })`——**只投影 4 键**（与 #8 是两个独立 `page.evaluate`，各自取快照） |
| 10 | `:310` | `wf.version === v` | 同 #2 |
| 11 | `:314` | `refreshError === ''` | `await expect(page.getByTestId('waterfall-refresh-error')).toHaveCount(0)` |
| 12 | `:315–319` | `{viewId,version,page,items.length}` | `readView()`（保留 `viewId`：跨文档主断言） |
| 13 | `:339–342` | `read()` 同 #12 | `readView()`（保留 `viewId`：两页签各自冻结） |

**两处精确键集（S-02）**：`paging.spec.js:250–254` 与 `:261–265` 都是 `toEqual` 精确比较 3／4 键，`readView()` 的完整快照含 `viewId`，整体展开会让页面完全正确也判红——必须按 #8／#9 投影回原键集。版本、严格模式、卡片数、以及「加载更多 200 且 45 张」（`:255–260`、`:320–324`）的断言一律不动，不得靠删断言过关。其余 readView 站点（#4／#12／#13）保留 `viewId`，那里它正是「跨文档／跨视图不得串数据」的主断言。

**计数改实读**：`pendingPage` 2 处（v1 写 3 处）；`items.length` 5 处＋`items.map` 1 处（v1 写 2 处）；`viewId` 3 处（v1 的 4 个属性没有 viewId 的 DOM 替身，无法改完 13 处）。位置指引统一指向 §5（v1 写「§2.4」，本方案无此节）。

#### 3.2.3 1.2-11：分辨率走 `data-resolution`，`$listeners` 保留并说明

- `WaterfallMasonry.vue:12–:14` 的 `.wf-grid__item` 增 `:data-resolution="entry.card.resolution ?? ''"`（只读、消费者 `waterfall.spec.js:218–226`）。该用例：
  ```js
  return [...document.querySelectorAll('[data-testid^="waterfall-item-"]')].map((el) => {
    const rect = el.querySelector('[data-testid="card-cover"]').getBoundingClientRect();
    const [w, h] = String(el.getAttribute('data-resolution')).split('x').map(Number);
    return { width: rect.width, height: rect.height, error: rect.height - (rect.width * h) / w };
  });
  ```
  `vm.items`／`resOf` 映射整体删除。
- `:266–277` 的 `$listeners` 面**保留实例读取**：该断言证明的是「卡片没有 `open` 监听者、masonry 没有 `open` 监听者、卡片仍有 `ctx`／`reveal`」——这是**事件消费者面**，不是布局模型。DOM 没有「监听器集合」的等价可读属性；造一个 `data-listeners="ctx,reveal"` 等于把 wiring 复制成产品属性（同一事实两处表示，第 5 条），且会被误当成行为契约。Vue 2 `$listeners` 是公开运行时面，保留读取并在此写明理由，不伪装成布局断言。
- 该用例 `:278–280` 的三条断言不变；`:281–283` 的 `role`／`tabindex`／`cursor` 仍是 DOM 断言。

#### 3.2.4 1.2-12：`data-wf-state` ＋既有选中类

- `restart-strict.spec.js:72` → `data-wf-state === 'ready'`。
- `:74` 的 `wf.strict` 删除；`ui` 对象改为 `{ strictActive, lenientActive, items }`（`:76/:77` 已在读选中类），断言 `strictActive=true`、`lenientActive=false`。**不加 `data-value`**（O-09）。

#### 3.2.5 1.2-13：主题走顶栏真实入口

6 处 `page.evaluate(() => ... $vuetify.theme.dark = true/false)` 改为走真实入口，且**先读后点、不假定初态**（持久偏好可能是 dark，W-04）：

```js
async function ensureTheme(page, wantDark) {
  const btn = page.getByTestId('topbar-theme');
  if ((await btn.getAttribute('aria-pressed')) !== String(wantDark)) await btn.click();
  await expect.poll(() => btn.getAttribute('aria-pressed')).toBe(String(wantDark));
}
```

按钮由 `TopBarActions.vue:11` 渲染 `data-testid`，`topbar-model.js:9` 下发；`aria-pressed` 来自 `TopBarActions.vue:84–88` 的 `pressed('theme')`（`dark ? 'true' : 'false'`）。同法先例：`tests/e2e/shell/theme.spec.js:92–93`（`if (!(await isDark(page))) click()` ＋ `expect.poll(...).toBe(true)`）。不直写 `$vuetify.theme.dark`，也不依赖前序用例留下的主题态。零产品改动。

**自证**：第 1 条——5 条测试面全部有替代断言；第 2 条——新增 DOM 属性都是只读快照，消费者明确；第 4 条——每个属性至少 1 个消费者，`data-value` 不新增；第 5 条——13 处收敛为 4 个浏览器侧 helper（`root`／`countCards`／`readView`／`strictMode`），不重复写选择器。

### 3.3 跨域调用登记增量（1.3-14…1.3-18）

本表即跨域调用登记的**新增载体**（证据只增不改，N-02）：不改动 B05 §3.3／B03 M4 §3.3 已过审原件，施工时由主控把本表作为新的登记交付物记索引。1.3-14 的两行按 2-3 拆分后的最终归属登记；P0 阶段调用点仍在 `review.js:209/:214`，P5 随代码改挂 `undo.js`，**只此一行，不双列**：

| 调用方 | 被调用 | 用途 | 来源 |
|---|---|---|---|
| `attribution/undo.js` | `identity/binding.js#unbindAccount` | 解绑恢复（改判前解绑） | 1.3-14 补登记（P5 前在 `review.js:209`） |
| `attribution/undo.js` | `identity/binding.js#writeBinding` | 按 before 绑回原画师 | 1.3-14 补登记（P5 前在 `review.js:214`） |
| `attribution/confirm.js` | `identity/binding.js#writeBinding` | 确认即绑定 | 1.3-15 补登记 |
| `waterfall/repository.js` | `library/naming.js#parseImageName` | 命名解析（只读） | 1.3-16 补登记 |
| `waterfall/domain.js` | `crawl/gates.js#createGates` | 域内装配（R03 折回） | 1.3-17 补登记 |
| `waterfall/domain.js` | `platform/priority.js#createPriorityResolver` | 域内装配（R03 折回） | 1.3-17 补登记 |
| `waterfall/domain.js` | `crawl/ui-prefs.js#createUiPrefs` | 域内装配（R03 折回） | 1.3-17 补登记 |
| `platform/adapters/danbooru.js`、`konachan.js` | `platform/adapters/yandere.js` | 同族解析器复用（非跨域） | 1.3-18 补登记 |

B03 M4 §3.3 已列 `attribution/review.js → identity/binding.js#writeBinding`；其上表新增的 `#unbindAccount` 与 P5 后改挂 `undo.js` 的归属，均以本表为准，不回头改写已过审原件。

**载体漂移说明（2026-11-17 r1）**：1.3-17 三条边在 B05 M4 施工时随域内装配由 `waterfall/routes.js` 折回 `waterfall/domain.js`（`domain.js:6`／`:7`／`:8` import，`:15`／`:23`／`:22` 实例化）；`routes.js:22` 只消费 `{ domain, reveal }`，不再是调用方。本表以 `domain.js` 为准，与 `domain.js:1—4` 头注一致；不改动 M4 装配落点。

**自证**：第 2 条——全部是导出符号；第 3 条——一行一个调用事实，不复制；第 5 条——登记与代码归属同步迁移。

### 3.4 `main.js` 拆出授权/补捞面（2-1）

**拆分边界**（按职责，不按行数）：

```
新建 src/server/platform/authorization.js
  导出 createAuthorization({ db, login, journal, records, backfill, ports })
  内含（原 main.js 行号 → 新文件）：
    :159 activePixivAccountUids  → 私有（唯一 SELECT）
    :166 pixivAuthorization      → 返回面
    :177 onArtistAccountBound    → 返回面
    :117 qualifyPixivPorts       → 返回面（P 端口资格核验）
  返回面：{ pixivAuthorization, onArtistAccountBound, qualifyPixivPorts, isolationAccountUid }
  isolationAccountUid = () => activePixivAccountUids()[0] ?? null（原 :248 的注入值，语义不变）
  不 import main.js；不反向依赖；LIMITS 从 platform/limits.js 常量导入
```

**依赖表（写全，含 v1 缺的 `backfill`）**：

| 注入名 | 来源（main.js） | 用途 |
|---|---|---|
| `db` | `:41` | `activePixivAccountUids` 的唯一 SELECT |
| `login` | `platformLogin :124` | `cookiesFor`（`pixivAuthorization`／`qualifyPixivPorts`） |
| `journal` | `factJournal :47` | `backfill_completed`／`backfill_failed`（`port_qualification_failed` 的 catch 仍在 `main.js:135` 的 `onBound`，未迁） |
| `records` | `recordFetcher :144` | `fetchAccountRecords` |
| `backfill` | `platformBackfill :99` | `runBackfill`（v1 漏项） |
| `ports` | `portQualifier :148` | `qualifyPort`（逐候选口） |

**`qualifyPixivPorts` 的 3 个调用点全部改接**：

- `:134` `onBound` 回调（`createAccountLogin` 注入）：`authorization.qualifyPixivPorts(detail.accountUid)`；
- `:182` `onArtistAccountBound` 内部：移入 `authorization.js` 后直接调同文件函数；
- `:321` `server.listen` 启动链：`authorization.qualifyPixivPorts(auth.accountUid)`。

**构造序（必须在方案里写死）**：

1. `let authorization;` 声明在 `repo`（`:49`）之前——`:52` 的 `onAccountAdded: (fact) => authorization.onArtistAccountBound(fact)` 是惰性包装，运行时才取值（与 `observeSeam` 同型）。
2. `createAuthorization({...})` 在 `portQualifier`（`:154`）之后实例化；`platformLogin` 的 `onBound` 同样用惰性包装引用 `authorization`（登录完成是用户动作，必晚于模块初始化）。
3. `startupRefresh :196–:208`（`authorization` 属性在 `:199`）的 `authorization: authorization.pixivAuthorization`、`portObserver :248` 的 `isolationAccountUid: authorization.isolationAccountUid`、`:317`／`:321` 的启动链均在实例化之后。

**`main.js` 保留**：组合根装配（`platformClients`／`platformClient()`／`recordFetcher`／`portObserver`／`observeSeam`／`library`）、`publishLoginFact`（`:275`，一行投影，是注入缝）、`services`／`createRoutes`／`createHandler`／`listen`。

**编号口径**：迁出的是 ③（`activePixivAccountUids`＋`pixivAuthorization`，2 个）＋④＋⑤＝**4 个函数**；⑥ `publishLoginFact` 留组合根。v1 的「③④⑤⑥ 四函数」既把 ③ 少算一个又把 ⑥ 算进迁出，已改。

**字节**：`main.js` 17579 B − 约 4.2 KB ＋ 约 0.35 KB 接线 ≈ 13.7 KB；`authorization.js` ≈ 4.6 KB。均 <20 KB。

**自证**：第 1 条——4 个业务函数全部有落点，3 个调用点无遗漏；第 2 条——依赖经参数注入、单向；第 3 条——不建第二份 SELECT、不复制 `publishLoginFact`；第 4 条——`isolationAccountUid` 有真实消费方（`portObserver`），不是无调用方面；第 5 条——`main.js` 只剩组合根，改一个域不再触碰入口文件。

### 3.5 `review.js` 拆出撤销写入体（2-3）

**新文件** `src/server/attribution/undo.js`：

```js
import { badRequest, notFound, conflict } from '../errors.js';
import * as ownership from './ownership.js';
import { writeBinding, unbindAccount } from '../identity/binding.js';

export function createUndo({ attributionRepo, identityRepo, requireItem, repairExecuted, changed, operator }) {
  function undoDecision(decisionId) { /* 原 review.js:183–245 整体迁入；上述 import 为导出面依赖 */ }
  return { undoDecision };
}
```

**`repairExecuted` 权威归属＝`review.js`（二选一已定）**：它同时被 `undoDecision`（`:193`）与 `repairApproval.read`（`:266`）使用。若随 undo 迁出，`repairApproval` 要反向依赖 `undo.js`；若复制，违反单一实现。故：

- 定义留 `review.js:248`（497 执行闭合谓词，与 `repairApproval` 同域）；
- `createUndo` 经参数 `repairExecuted` 注入（函数注入，不是 import 反向依赖）；
- `requireItem` 同样注入（避免复制 `invalid_id`／`item_not_found` 两处校验）；
- `operator: OPERATOR`（`:33` 常量）注入，undo 内不另定义。

**`undo.js` 的依赖分两类**：① **静态 import**（导出面，不经 `review.js` 转手）＝`../errors.js` 的 `badRequest/notFound/conflict`、`./ownership.js` 的 `restoreOwnershipSnapshot`、`../identity/binding.js` 的 `unbindAccount`／`writeBinding`；② **工厂注入**＝`attributionRepo`（`getDecision`／`hasAppliedSuccessor`／`transaction`／`markDecisionUndone`／`addDecision`／`getItem`／`deleteProposal`／`setItemNote`／`setItemStatus`）、`identityRepo.getAccount`、`requireItem`、`repairExecuted`、`changed`、`operator`。`undo.js` 不 import `review.js`，反向依赖为零。

**`review.js` 接线**：

- `:12` 删除 `writeBinding, unbindAccount` import（拆分后本文件不再直接使用；登记改挂 `undo.js`，见 §3.3）；
- `:9–10` 头注同步改写为「跨域调用（§3.3 登记）：`attribution/undo.js` → `identity/binding.js#writeBinding·unbindAccount`；`library/repair.js#buildRepairPlan` 经组合根注入，本文件不 import library」——与 `:12` 的 import 删除同批完成，不留过时归属（W-07）；
- `:183–245` 删除函数体；
- `:309` 返回面保留 `undoDecision`，实现改为 `undo.undoDecision`；
- `const undo = createUndo({ attributionRepo, identityRepo, requireItem, repairExecuted, changed, operator: OPERATOR });` 放在 `return` 前（函数声明提升，`repairExecuted` 文本位置不影响）。

**测试 import 变化：0 处**。7 个 import `review.js` 的文件：`tests/unit/attribution/review.test.js`（`KINDS, VERDICTS`＋`createReviewServices`）、`tests/unit/attribution/reminder-type-negative.test.js`（`KINDS`）、`tests/integration/artist-panel/sup-13-restart-snapshot.test.js`、`tests/integration/attribution/source-preference.test.js`、`tests/integration/attribution/_fixture.js`、`tests/integration/library/_fixture.js`、`tests/e2e/fixtures/m3-env.js`。它们只用 `createReviewServices`／`KINDS`／`VERDICTS`；返回面与枚举都不变，故零改动。`tests/unit/attribution/dependency-direction.test.js:73–77` 断言「kind 清单只允许 review.js 一处」——不受影响。

**字节**：`review.js` 16514 B − 约 2.8 KB ＋ 约 0.4 KB 接线 ≈ 14.1 KB；`undo.js` ≈ 2.9 KB。

**自证**：第 2 条——`createUndo` 依赖全经接口注入，`undo.js` 不被 `review.js` 反向依赖；第 3 条——`repairExecuted` 只有一份；第 4 条——不复制校验；第 5 条——撤销写入体与确认写入体同构，后续改撤销只动一个文件。

### 3.6 `renamer.js` 拆出回退/撤销体（2-2）

**新文件** `src/server/library/rename-undo.js`：

- `class UndoFailure extends Error`（`renamer.js:37–:43` → 迁入）；
- `undoMoves(fsOps, moves, count, dirs)`（`:52–:61` → 迁入，`export`）；
- `moveAll(fsOps, moves)`（`:65–:76` → 迁入，`export`；`doRename` 仍使用）。

**`renamer.js` 的 import 面**：`import { UndoFailure, undoMoves, moveAll } from './rename-undo.js';`——`undoMoves` 除 `moveAll` 内部使用外，还在 `:192`（改名失败回退）／`:353`（合并失败回退）被直接调用，不能只导出 `moveAll`。

**`renamer.js` 保留** `doRename`／`renameArtistFolder`／`retryPendingRename`／`mergeArtistFolders`／`clearForArtist`／`pending`／`runBackgroundRetry` 与计划器私有函数。文件名统一为 `rename-undo`（v1 的「回收站」命名与实际「回退/撤销」语义不符，O-06）。

**`UndoFailure` 的 import 面**：

- `renamer.js` 内 **4 处** `instanceof UndoFailure`（`:188/:225/:259/:349`，v1 写 2 处）改为 `import { UndoFailure } from './rename-undo.js'`；
- **不再从 `renamer.js` 导出 `UndoFailure`**（第 3 条：再导出是兼容层）。v1 行 98 先写「再导出」又自我否定，v2 只保留否定结论；
- 生产：`grep UndoFailure src` 只有 `renamer.js` 自身；测试：2 个文件提到名字但**无符号 import**（`renamer-rollback-undo.test.js:58–59` 用 `e.name === 'UndoFailure'`，`renamer-rollback-terminal.test.js` 只在注释/文案）——**测试零改动**。

**迁移顺序**：新文件先导出三个符号 → `renamer.js` 改 import（同一提交内完成，不留两处定义）→ `node --test tests/integration/library/renamer-*.test.js` 全绿。

**字节**：`renamer.js` 19133 B − 约 2.0 KB ≈ 17.1 KB；`rename-undo.js` ≈ 2.2 KB。均 <20 KB。

**自证**：第 2 条——`rename-undo.js` 只依赖注入的 `fsOps`，无模块状态；第 3 条——`UndoFailure` 单一导出点；第 4 条——不新增判定；第 5 条——回退逻辑与计划/执行分开，改回退不碰 17 KB 主文件。

### 3.7 `login.js` 拆出浏览器启动器（2-4）

**新文件** `src/server/platform/accounts/browser.js`：

- `CHROME_CANDIDATES`（`login.js:79–84`）**随 `puppeteerLauncher` 一起迁入**；
- `puppeteerLauncher`（`:86–:114`）迁入，`fs` import 随迁（`login.js` 的 `fs` 只被 launcher 使用，可删）；
- `browser.js` 只导出 `puppeteerLauncher`。

**为什么不把 `CHROME_CANDIDATES` 留 `login.js`**：它是 launcher 的唯一输入；留下会形成 `login → browser → login` 反向依赖，复制则同一事实两处（第 2/5 条）。v1 没有给第三种选择，B-07 即此。

**`PROTOCOLS` 不搬**：登录协议表被 `startLogin`（`:145`）、`runFlow`（`:190`）、`verifyStored`（`:293`）、`verifySession`（`:337`）**4 处**使用（v1 写「三处」，漏 `verifySession`）。搬走要反向 import。

**`createAccountLogin` 签名不变**：`browserLauncher = puppeteerLauncher` 的默认值改为从 `./browser.js` import；测试注入 `browserLauncher` 的 6 个文件不受影响。

**字节**：`login.js` 15567 B − 约 2.6 KB ≈ 12.9 KB；`browser.js` ≈ 2.8 KB。

**自证**：第 2 条——依赖单向（`login → browser`，无反向）；第 3 条——常量只有一份；第 4 条——不新增公开面（`browser.js` 只导出 launcher）；第 5 条——受控浏览器生命周期独立，改启动器不碰登录状态机。

### 3.8 `port-observer.js` 不拆读模型（2-5，判 A）

**实读结论**：

- 纯读模型**已经**在既有 `crawl/port-observer-query.js`：`buildPortView :268`、`buildRuntimeView :310`，`port-observer.js:19–22` 已 import。再建 `crawl/port-views.js` 会把读模型拆到两个新老文件（第 2 条单一职责／第 5 条两处表示）。
- `portsView :238–276` 不是纯函数：它调 `repository.listPortObservations`／`latestObservationPerPort`／`latestConflictPerPort`／`countActiveCrawlTasks`、`pool.exitSharedWithOtherAccount`、`isolationAccountUid`、`registeredExits`、`candidates`。`portsView({ rows, now })` 的签名覆盖不了这些输入，v1 的「纯读模型」不成立。
- `mapOutcome :134`／`errorSummary :144` 在写路径 `record` 的 `:116/:126` 使用，不是「只喂两个 view」；搬进纯读模型会让新文件职责混杂。
- `decideExitRegistration :184` 读 `registeredExits()` 的实时集合并共享 `takenExits` 累加，必须与 `observeExits` 同文件。

**结论**：保持 `port-observer.js` 现状（写面／探测面／登记判定／视图装配同域），纯计算继续留在 `port-observer-query.js`。14184 B 无体积压力；不新建 `port-views.js`。2-5 判 **A**，从 P5 与 E 类清单移除。

**自证**：第 2 条——读模型只有一个权威文件；第 3 条——不造第二实现；第 4 条——不新增无调用方函数；第 5 条——不把实时依赖搬来搬去。

### 3.9 toast 面拆成静态 mixin（2-6）

**新文件** `src/web/dashboard/toast/useResultsToasts.js`：

```js
import tokens from '../../shell/tokens.json';
import { createToastTimers } from './useToastTimers.js';

export function createResultsToasts() {
  return {
    data() {
      return { toasts: [], knownArtists: new Set(), firstLoad: true };
    },
    created() {
      this.timers = createToastTimers({
        durationMs: tokens.results.toastDurationMs,
        scrollIdleMs: tokens.results.toastScrollIdleMs,
      });
    },
    beforeDestroy() {
      this.clearToasts();
    },
    methods: {
      syncToasts(data, background) { /* ResultsPage.vue:255–269 原样迁入 */ },
      addToast(group) { /* :271–278 原样迁入 */ },
      removeToast(artistId) { /* :279–283 原样迁入 */ },
      clearToasts() { /* :286–289 原样迁入 */ },
      onToastHover(artistId, on) { /* :290–293 原样迁入 */ },
      onToastScroll() { /* :294–296 原样迁入 */ },
      onToastDragStart() { /* :298–300 原样迁入 */ },
      onToastDragEnd() { /* :301–303 原样迁入 */ },
      locate(toast) { /* :305–314 原样迁入 */ },
    },
  };
}
```

- `timers` 生命周期**由 mixin 的 `created`／`beforeDestroy` 持有**（`this.timers`，实例级）；`ResultsPage.vue` 删除自己的 `created` 里 `createToastTimers` 段与 `beforeDestroy` 里的 `this.clearToasts()`（mixin 的钩子先执行，组件只留 `offCrawl`／`visibilitychange` 清理）。
- `ResultsPage.vue` 的 `data` 删除 `toasts`／`knownArtists`／`firstLoad`；`methods` 删除 9 个 toast 方法；`mixins: [createResultsToasts()]`。
- `NewArtistToasts` 的 props/events 不变；`onVisibility` 仍调 `this.clearToasts`（mixin 方法）。
- v1 的 `createResultsToasts({ timers, )` 伪代码（缺右括号、工厂拿不到实例 `timers`）已删除。

**字节**：`ResultsPage.vue` 17667 B − 约 3.2 KB ≈ 14.5 KB（1.1-1 再 −0.6 KB）；`useResultsToasts.js` ≈ 3.4 KB。

**自证**：第 1 条——toast 方法全部有落点；第 2 条——工厂返回静态 mixin、组合非继承、`timers` 实例级；第 3 条——不复制计时器；第 4 条——mixin 无公开面；第 5 条——toast 面独立，改提示不碰装载/滚动/分页。

### 3.10 零代码与小改条目的判据（2-7／2-10／2-12／4-1／4-2／4-5）

- **2-7（A）**：`scheduleLeave` 守卫读 `modalOpen`／`panelPopover`／`document.activeElement`／`$el`；`onKeydown` 是键盘生命周期，不是定时器。只包 `setTimeout` 要注入 `shouldLeave`，把同一判定拆两处（第 5 条），收益低于成本。
- **2-10（A）**：`api.js` 只承载平台账号面请求，组件内 `fetch('/api/…')` 直写是现状；真实约束是 `egress-whitelist.test.js:64–94` 的逐文件守卫（每个 `fetch(` 首参必须是 `/api/…` 字面量）。注入 `post`／`get` 会让首参变变量；在 `import-flow.js` 另起 fetch 则新增第二个请求抽象。`verifyImport :239` 调 `reload()`（重取＋定位＋清筛选），不是简单 GET；纯解析只有一行 `JSON.parse`。`src/web/api.js:5` 头注仍写「B02 前端唯一的 /api 请求出口；组件不做网络逻辑」，与组件内既有字面量 fetch 不符（W-06）：本项不改产品代码，也不借机推全仓 API 集中化；该头注的适用范围说明按登记账另案处理，施工不据此收窄既有调用。
- **2-12（A）**：四类动作读 `ReviewItem` 的表单状态 `paramGroup`／`params`／`verdict`／`note`／`say`；拆成子组件要 5 props＋5 emits，父组件仍是状态持有者，同一状态两处表示。18545 B 未超限，本批无腾字节需求。
- **4-1（C）**：见 §2.1 S-01；LRU 只淘汰 `size > K_CAP` 时最早键，因 `K_CAP > 候选口数`，端口 Agent 不会被淘汰；当前无 proxy 生产线路，`+4` 是 [选择]。
- **4-2（A）**：`flows` 是 HTTP 查询面（`platform/routes.js:60`），删除会让失败原因不可读；上界＝人工登录次数。不设淘汰，因此 id 不需要单调计数器；v1 的「改 id 格式」理由不成立（格式相同）。
- **4-5（B）**：见 §1.2 行；单槽上限 1，出口＝下一次 `doRename` 覆盖/清空、`clearForArtist`；`pending()` 是测试读面，不是 HTTP 读面。

---

## 4. 分批建议（施工顺序）

| 档 | 内容 | 条数 | 代码改动 | 风险 |
|---|---|---|---|---|
| **P0 纯登记补账** | B 12＋B′ 4（清单见下；§2.1 的 13 条状态登记不在此 16 条内，随方案生效） | 16 | 0 行 | 零 |
| **P1 测试侧小改** | 1.2-9／1.2-13 | 2 | 5 个测试文件 | 低（零产品代码） |
| **P2 单点小改** | 4-1／4-6 | 2 | `http-get.js`／`path-config.js` | 低 |
| **P3 前端契约＋toast 拆分** | 1.1-1（17 个写点→7 个 setter）／2-6（先拆后改） | 2 | `store.js`／`ResultsPage.vue`／新 `useResultsToasts.js` | 中（唯一写点迁移，有 e2e） |
| **P4 测试可读契约** | 1.2-10／1.2-11／1.2-12 | 3 | `WaterfallPage.vue`／`WaterfallMasonry.vue`＋3 个 e2e | 中（改断言面，全量 e2e 复跑） |
| **P5 服务端拆分** | 2-1／2-2／2-3／2-4 | 4 | 4 个新文件＋4 个改文件 | 高（结构变动，每步 `node --test`） |
| **随批** | 3-1（随 2-2 移动） | 1 | 0 | — |
| **不改** | A 15 条 | 15 | 0 | — |

**编号清单（与 §1.1 一一对应）**：

- P0：1.1-2、1.1-3、1.1-4、1.1-5、1.1-6、1.1-7、1.1-8、1.3-14、1.3-15、1.3-16、1.3-17、1.3-18、4-4、4-5、4-12、4-13（16）。
- P1：1.2-9、1.2-13（2）。
- P2：4-1、4-6（2）。
- P3：1.1-1、2-6（2）。
- P4：1.2-10、1.2-11、1.2-12（3）。
- P5：2-1、2-2、2-3、2-4（4）；3-1 随 2-2，不单独施工。
- 不改：2-5、2-7、2-8、2-9、2-10、2-11、2-12、3-2、4-2、4-3、4-7、4-8、4-9、4-10、4-11（15）。
- 合计：16+2+2+2+3+4+1+15 = **45**。

**P0 执行口径**：本方案 §2.1／§2.3／§3.3 即登记增量的**唯一新载体**（证据只增不改，N-02）；施工时由主控把 B/B′ 16 条记入批次索引，不改写已过审的 B05 §6.2／B03 M4 §3.3 原文，也不改产品代码。**§2.1 的 13 条状态登记（S-01…S-14 共 14 行，4-6 占 S-06/S-07 两行）随本方案生效即全部登记，不按批次拆分，也不计入 P0 的 16 条**——其中 4-1／4-6 的登记行随 P2 代码一并核对，4-3／4-7…4-11 等 A 类登记行随本方案文本生效。P0 的 16 条只指 B/B′ 的跨域调用与判据补账，避免同一行双重计数。P0 不要求 G 行勾选（终态随最高要求 1 第二段统一执行）。

**文件计数（B-13 重算）**：

- P0：0 产品文件。
- P1：5 个测试文件（`tests/e2e/dashboard/results-kpi.spec.js`、`tests/e2e/dashboard/_results-payload.js`、`tests/e2e/waterfall/waterfall.spec.js`、`tests/e2e/dashboard/dashboard-shell.spec.js`、`tests/e2e/review-workbench-failure.spec.js`），0 产品文件。
- P2：2 个产品文件（`http-get.js`、`path-config.js`），0 测试文件。
- P3：**1 个新文件**（`useResultsToasts.js`）＋2 个改文件（`store.js`、`ResultsPage.vue`）。
- P4：2 个产品文件（`WaterfallPage.vue`、`WaterfallMasonry.vue`）＋3 个 e2e 文件（`tests/e2e/waterfall/paging.spec.js`、`tests/e2e/waterfall/waterfall.spec.js`、`tests/e2e/waterfall/restart-strict.spec.js`）。
- P5：**4 个新文件**（`authorization.js`、`rename-undo.js`、`undo.js`、`browser.js`）＋4 个改文件（`main.js`、`renamer.js`、`review.js`、`login.js`）。
- 全案新文件 **5 个**（v1 误写 8 个）；全案产品改文件＝P2 2＋P3 2＋P4 2＋P5 4＝**10 个**（`store.js`、`ResultsPage.vue`、`http-get.js`、`path-config.js`、`WaterfallPage.vue`、`WaterfallMasonry.vue`、`main.js`、`renamer.js`、`review.js`、`login.js`）；测试改动 8 处（P1 5＋P4 3），去重后 **7 个测试文件**（`waterfall.spec.js` 跨 P1 主题与 P4 分辨率两次改动）。

**每档验收（对齐 `AGENTS.md` 第一段收口）**：

- P0：§2.1／§2.3／§3.3 文本存在且引用行号可 `grep`；`node tools/verify-schedule.mjs` 仍 PASS。
- P1—P4：涉及测试全绿（`npx playwright test <spec>`）＋`node --test` 0 fail＋`>20000 B count=0`。
- P5：每拆 1 文件后 `node --test` 0 fail＋`>20000 B count=0`；四条校验器末行 PASS。

---

## 5. 测试可读契约登记（防误删）

| 位置 | 名称 | 消费者 |
|---|---|---|
| `ResultsPage.vue:13–15` | `data-page`／`data-total`／`data-page-count` | `results-kpi.spec.js`、e2e |
| `ResultsPage.vue:12` | `data-testid="results-page"` | 多个 e2e |
| `WaterfallPage.vue:5`（**新增 5 个**） | `data-wf-state`／`data-wf-version`／`data-wf-view`／`data-wf-page`／`data-wf-pending` | `paging.spec.js`（13 处）／`restart-strict.spec.js` |
| `WaterfallMasonry.vue:12–:14`（**新增 1 个**） | `data-resolution` | `waterfall.spec.js:218–226` |
| `WaterfallPage.vue:13` | `data-testid="waterfall-refresh-error"` | `paging.spec.js:314` |
| `WaterfallMasonry.vue:12–:14` | `data-work-id`／`data-page-key`（既有） | `paging.spec.js:36`（去重）、`waterfall.spec.js:223` |
| `ViewFilterControl.vue:10/:17` | `wf-filter__mode--active`（既有） | `restart-strict.spec.js:76/:77`、`paging.spec.js` 的 `strict` |
| `BatchKpiCards.vue` | `data-testid="batch-kpi"`／`batch-kpi-card`／`batch-kpi-value` | `results-kpi.spec.js` |

**不登记为 DOM 契约**：`card.$listeners`／`masonry.$listeners`（`waterfall.spec.js:266–277`）——事件监听集合没有 DOM 等价物，保留实例读取。P4 完成后，**本方案改动的 spec 中**保留的 `__vue__` 只有这 2 处＋`results-kpi.spec.js:103` 的 `vm.$el`（只取 DOM 节点）；范围外的 `__vue__`（如 `tests/e2e/artist-panel/selection.spec.js:88` 读 `anchorId`）不在本方案 45 条内，未动，也不据此声称全仓清零。

---

## 6. 修订史与差异集（v1 → v2）

| 项 | v1 问题（一审） | v2 改法 |
|---|---|---|
| **B-01** | 5/7/8 个 setter 三处不一致；`setResultsSources` 无调用方；`setResultsExpanded`／`setResultsOtherOpen` 不存在；直写数 16/22/23 三处 | 冻结 **7 个**导出；删 `setResultsSources`；改为 `resetResultsExpanded`／`toggleResultsOther`；**17 个赋值点**逐点映射（§3.1），§1.2／§3.1／§4 三处同数；读点实读 6＋5 处 |
| **B-02** | 「kpis 是 computed setter」「只能改网络响应」两条事实错误 | 1.2-9 改 **C**：换序走 `installResultsRoutes` 的 `overview`；150ms 用例加 `setOverviewQueue`；删除 **3 处** `vm.kpis` 赋值（`:46/:119/:122`），保留 `:103` 的 `vm.$el`（只取 DOM 节点）（§3.2.1） |
| **B-03** | 13 处清单缺 `viewId`；`pendingPage` 3 处实为 2；`items.length` 2 处实为 5；指向不存在的 §2.4 | 补 `data-wf-view` 共 **5 个**属性；13 处逐点表（§3.2.2）；计数实读；指引改 §5 |
| **B-04** | 把 `$listeners` 面误认成布局模型；`:218` 无分辨率来源 | `$listeners` 保留＋「无 DOM 等价物」理由；`:218` 改用 `data-resolution`（§3.2.3） |
| **B-05** | 缺 `backfill`；`activePixivAccountUids` 私有但 `:248` 仍读；`qualify` 漏 `:134`；「四函数」编号不符 | 依赖表写全 6 项；`isolationAccountUid` 迁入授权面、`activePixivAccountUids` 私有；3 个调用点全列；编号＝③(2)＋④＋⑤＝4 个；构造序写死（§3.4） |
| **B-06** | `repairExecuted` 归属未定；无工厂/迁移契约 | 权威留 `review.js`，经参数注入 `createUndo`；给出 `createUndo` 依赖、`review.js` 接线、7 个 tests/ 文件（含 3 个 fixture）import 零变化（§3.5） |
| **B-07** | `CHROME_CANDIDATES` 未随 launcher 迁；`PROTOCOLS` 3 处实为 4 | 常量随 launcher 迁入 `browser.js`；`PROTOCOLS` 四处使用留 `login.js`；`fs` 随迁（§3.7） |
| **B-08** | 与 `port-observer-query.js` 重复；`portsView` 非纯；`mapOutcome/errorSummary` 属写路径 | 2-5 改 **A**：不建 `port-views.js`；读模型已在 query 文件，装配留 `port-observer.js`（§3.8） |
| **B-09** | `createResultsToasts({ timers, )` 伪代码；`timers` 生命周期未交代 | **`createResultsToasts()` 返回静态 mixin**；`timers` 由 mixin `created` 创建、`beforeDestroy` 清理（§3.9） |
| **B-10** | `createImportFlow({post,get})` 与 `api.js` 唯一出口/字面量守卫冲突；`reload` 未覆盖 | 2-10 改 **A**：网络调用留组件；写明字面量守卫、`verifyImport → reload()`、纯解析只有一行（§3.10） |
| **B-11** | 2-12 「E 拆」又「不列为必做」；4 emit 不足 | 2-12 改 **A**：表单 5 字段同属一张卡，拆开两处表示；从 P5 与 E 类清单移除；§1.1／§4 统计同步 |
| **B-12** | 「`pending()` 有 HTTP 读面」「failed 用户可见终态」均不成立 | 核实：`library/routes.js:26–27` 未解构 `renamer`，无端点；改为「单槽上限 1＋下一次 doRename 覆盖/清空＋clearForArtist」；`pending()` 读者为 5 个测试文件（15 处断言）（§3.10／S-05） |
| **B-13** | A/B/C 多处标签；P0=11 实为 16；P5=8 实为 4；2-12 未定 | 每条单标签；总数 15/1/12/4/4/4/5；P0=16、P1=2、P2=2、P3=2、P4=3、P5=4；新文件 5 个（P3 1＋P5 4）；2-12 归 A（§1.1／§4） |
| **O-01** | 只写「键名即契约」，未冻结键集 | §2.3 冻结 panel／task／results 三段键集（键、类型、读方、写入口、失效路径）；未列键不得深读 |
| **O-02** | 行号漂移与错误 census | §0 改为当前实读；`unbind :89–:95`、`UndoFailure` 4 处、`clearIntent` 7 处、`pendingPage` 2 处、`items` 5 处、`dashboard-shell` 全路径；删除「41 文件无差异」 |
| **O-03** | 4-2 用「改 id 格式」作否定理由 | 改为「保留 HTTP 查询面＋人工上界」；指出备选格式相同、真正变化是尾段语义 |
| **O-04** | `+4` 余量无生产调用方未写明 | 写明当前无 proxy 生产线路；`K_CAP > 候选口数` 使端口 Agent 不被淘汰；命中续期、删除前 `close()`（不 `destroy`，等在途完成） |
| **O-05** | 2-7 为 20 行定时器造模块 | 2-7 改 **A**；写明守卫依赖组件 DOM/浮层、`onKeydown` 非定时器 |
| **O-06** | 2-2 行内先「再导出」又自我否定；「回收站」名不副实 | 只保留否定结论；统一 `rename-undo` |
| **O-07** | 3-1 误引第 2 条第四子条 | 改引第三子条（组合优先于继承） |
| **O-08** | 1.3-17 说「两行」列三行 | 改「三行」 |
| **O-09** | 1.2-12 拟补 `data-value` | 删除；用既有 `wf-filter__mode--active` |
| **O-10** | 1.2-10 指向 §2.4 | 改指 §5 |
| **O-11** | 4-12「C＋B」、4-13「B＋C」双标签 | 4-12＝B、4-13＝B′，各一个标签 |
| **O-12** | 1.1-1「22 处」与 18＋5 不符 | 与 B-01 同源，改为 17 个赋值点 |
| **O-13** | 2-9 说 `clearIntent` 五处 | 实读 7 处（`:143/:220/:232/:244/:249/:263/:309`） |
| **O-14** | 2-6 方法行号偏 1–4 行 | 改为 `:255/:271/:279/:286/:290/:294/:298/:301/:305` |
| **O-15** | `dashboard-shell.spec.js` 简写 | 全路径 `tests/e2e/dashboard/dashboard-shell.spec.js` |

---

## 7. 整改表态（五项逐条）

### 第 1 项 · 功能完整

- 45/45 有唯一标签与结论（15 A／1 A′／12 B／4 B′／4 C／4 D／5 E），四条清单逐项枚举闭合；无抽样、无「未定论」（2-12 已改 A）。
- 每条改动都指向具体 `文件:行` 与可执行契约（§3）；零代码条目给出实读判据（HTTP 读面、调用点、体积、单一事实）。
- **不丢 seq**：45 条全部来自登记账，无新增/删除 seq；P0—P5 与 §4 编号清单一一对应。
- 证据形态：本方案给「文件:行＋改法＋断言」；落码后按 `AGENTS.md` 第一段以 `node --test`／e2e／`文件:行` 实测补证。

### 第 2 项 · 模块化

- **依赖接口不依赖实现**：`createAuthorization`／`createUndo`／`createResultsToasts` 全部经参数注入或静态 mixin；`browser.js` 依赖单向；`undo.js` 不反向 import `review.js`；跨域登记 8 行全为导出符号。
- **单一职责**：5 个新文件各一句话——`authorization.js`＝Pixiv 授权/补捞面；`undo.js`＝审核撤销写入体；`rename-undo.js`＝改名回退体；`browser.js`＝受控浏览器启动器；`useResultsToasts.js`＝成果页提示面。2-5／2-7／2-10／2-12 判 A，不拆出「还…还…」文件。
- **组合优先**：不新增 `extends`；3-1 是存量 `extends Error`，只随拆分移动。
- **状态纪律**：§2.1 登记 14 行覆盖 13 条；新模块内模块级可写状态 0 个，`main.js` 新增的组合根槽 `authorization` 已登记在 S-13；`timers` 是实例级。
- **单文件 ≤20000 B**：所有新文件估算 2.2–4.6 KB；最大改后文件 `WaterfallPage.vue` ≈17.5 KB、`renamer.js` ≈17.1 KB；均 <20 KB。方案阶段已按功能预拆，不做事后补救。

### 第 3 项 · 禁止补丁套补丁

- 无兼容层：`UndoFailure` 不再从 `renamer.js` 导出；`createAccountLogin` 不加第二入口；`createReviewServices` 返回面不变但实现改调 `undo.undoDecision`。
- 无第二实现：2-5 不造 `port-views.js`（读模型已在 query 文件）；2-10 不造 `import-flow` 请求层（fetch 留组件、首参字面量由既有逐文件守卫约束）；1.1-1 不造第二个 store，写点收回既有持有者。
- 无覆写/旁路：测试不再写组件 prop（1.2-9）；主题走真实顶栏按钮（1.2-13）；`$listeners` 保留是明示的实例面，不伪装成 DOM。

### 第 4 项 · 禁止给不存在的东西加判定

- 无调用方的公开面：`setResultsSources` 删除；不新增 `isPanelOpen()`、`data-value`、`port-views.js`、`import-flow.js`、`leave-timer.js`、`ReviewActions.vue`。
- 每个新增 DOM 属性都有消费者：`data-wf-state`×1、`data-wf-version`×9、`data-wf-view`×3、`data-wf-page`×4、`data-wf-pending`×2、`data-resolution`×1（§3.2／§5）。
- 不写不可达分支：4-2 不设淘汰、不加单调计数器；4-12 不用 `?.` 造「未赋值」伪分支；4-5 不写「以后可能」的自动清理，改用已有覆盖/清除出口。
- 不为不存在的读面辩护：4-5 已删除「HTTP 读面」前提，按实读登记。

### 第 5 项 · 必须留下良好的修改空间

- 小改动不牵涉太多：P0 零代码；P1 只动测试；P2 各 ≤15 行；2-7／2-10／2-12 判 A，避免为小行为新增文件与接口。
- 同一事实不多处表示：1.1-1 的 17 个写点收敛为 7 个 setter；`repairExecuted` 只有 `review.js` 一份；`CHROME_CANDIDATES` 只有 `browser.js` 一份；`UndoFailure` 只有 `rename-undo.js` 一份；`dashboardScroll`／`documents` 明确两端各持一份（§2.1 S-13/S-14）。
- 修改面清晰：每个 §3 小节给出「改哪个文件、改成什么、怎么验、字节多少」；P5 每拆 1 文件单独 `node --test`。

**结论**：v2 对 B-01…B-13 与 O-01…O-15 逐条给出改法或经实读的「不改」理由；五项同时成立（v2 已过一审增量 `PASS/8`）。v3 的增量整改见 §8。

---

## 8. 修订史 r3 与差异集（v2 → v3）

**触发**：`ledger/legacy-remediation-plan-review-second-r1.md` §3.2 判 `FAIL/3`（S-01—S-03）；同报告 §5 判「仍挂」的 W-04／W-05／W-06／W-07／W-08、N-01／N-02／N-04 一并顺修。判「已修／可接受」的条目不动（O-01…O-15 全已修；W-01／W-02／W-03／N-03 可接受）。

### 8.1 差异集（只列改动段）

| 项 | 二审所指 | v3 改法（落点） |
|---|---|---|
| **S-01** | 队列元素是 `kpis(value)` 的 KPI 数组，页面消费的是 `overview.{kpis,verifiedAt,scope,caliber,sources}`；`:112` 的观察配置只覆盖 class | §3.2.1：队列元素＝**完整 overview 对象**（`overviewAt(value)` 夹具，KPI 数组只占 `overview.kpis` 一层）；处理器 `const overview = state.overviewQueue.shift() ?? state.overview` 并显式传 `overview`（不再整体 spread `state`）；队列在 `openResults` 之后设置，首屏 GET 不消费；观察配置改 `{ attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true }`，`assign2` 由文本 mutation 取时刻；150ms／窗口不重启／单卡不牵连三条断言保留。§1.2 1.2-9 同步 |
| **S-02** | `{ ...readView(page), strict }` 必带 `viewId/page`，撞 `paging.spec.js:250–254`（3 键）／`:261–265`（4 键）的精确 `toEqual` | §3.2.2 表 #8／#9 改为**显式投影**：`{ version, strict, items }` 与 `{ version, strict, page, items }`；`:255–260`（加载更多 200）与 `:320–324`（45／46 张）断言不动；#4／#12／#13 仍用含 `viewId` 的完整快照（跨文档主断言）。§1.2 1.2-10 同步 |
| **S-03** | `setResultsQuery`／`setResultsPage` 新增默认值、`typeof`、正整数/范围校验与非法回退，而调用方已保证输入 | §3.1：删默认参数、`typeof q`、`Number.isInteger`／`page > 0` 与回退；`setResultsQuery({ q, page })`、`setResultsPage(page)` 直写。新增「入参由调用方保证」段，逐条列 `ResultsSearchBar.vue:12`、`ResultsPage.vue:67/74/342/348` 的真实来源；不新增「非法 setter 输入」测试 |
| **W-04** | 主题 toggle 当置位，真实持久偏好可能是 dark | §3.2.5：`ensureTheme(page, wantDark)` 先读 `aria-pressed`（`TopBarActions.vue:84–88`），不符才点，再 `expect.poll` 等目标态；先例 `tests/e2e/shell/theme.spec.js:92–93`；不直写 `$vuetify.theme.dark` |
| **W-05** | `readView` 未交代 version/page 的数字类型 | §3.2.2 helper：`version: Number(root().dataset.wfVersion)`、`page: Number(root().dataset.wfPage)`、`viewId` 字符串、`items` 计数；说明 DOM 属性落盘为字符串 |
| **W-06** | `src/web/api.js:5` 头注与组件内既有 fetch 不符 | §3.10 的 2-10 增加一句：头注口径差按登记账另案处理，不改产品代码、不推全仓 API 集中化、施工不据此收窄既有调用 |
| **W-07** | `review.js:9–10` 头注在拆出 undo 后过时 | §3.5 增加一条接线改动：`:9–10` 头注改写为新归属（`attribution/undo.js`），与 `:12` import 删除同批 |
| **W-08** | `main.js` 的 `startupRefresh` 接线在 `:199`；`routes.js` 实例化次序 | §3.4 改 `startupRefresh :196–:208`（`authorization` 属性在 `:199`）；§1.2 1.3-17 改 `:34`（gates）／`:40`（priority）／`:39`（ui-prefs） |
| **N-01** | S-13 未列新增 `authorization` 槽；§2.4「新增状态 0 个」未区分新增槽与新模块 | §2.1 S-13 增 `authorization`（声明/赋值时机）与 5 个读方（`repo.onAccountAdded :52`、`login.onBound :132–:134`、`startupRefresh :199`、`portObserver :248`、`listen :317/:321`）；§2.4 标题与第三条改为「新模块 0 个＋组合根槽 1 个已登记」 |
| **N-02** | 拟向已过审的 B05/B03 方案「追加／勘误」，与证据只增不改冲突 | §3.3 开头与 §4「P0 执行口径」改为：本方案即登记增量的唯一新载体，施工由主控记入批次索引，不改写已过审原件 |
| **N-04** | 「`finally` 归零」与 `db.js:39` 的恢复原深度不符 | §1.2 4-8 与 §2.1 S-09 改为「`finally` 恢复入栈前深度 `d`（嵌套时 d>0）」 |

### 8.2 未改动（证明不夹带）

- 45 行逐项表条目、唯一标签（15 A／1 A′／12 B／4 B′／4 C／4 D／5 E）、P0—P5 编号清单与总数、§2.3 三张键集表、§5 测试可读契约表、§3.4—§3.9 的拆分边界／依赖表／字节估算，均与 v2 相同（仅 8.1 点名的段落与 `:199`／`:9–10` 两处引用精度有变）。
- 文件之外零改动：`ledger/legacy-audit.md`、`src/`、`tests/`、`artifacts/`、登记账与代码未写；未跑构建/测试/提交。

### 8.3 五项逐条表态（r3）

- **第 1 项 功能完整**：S-01／S-02 都是「按原契约算不出原断言」的消费面缺口，v3 给出可执行的夹具形状（完整 overview）与精确键集投影，原 seq 441/450（KPI 高亮）与 G118/119/122（版本、严格模式、45 张、加载更多 200）的断言一条未删；45 条归属不变，无 seq 增删。
- **第 2 项 模块化**：v3 只改测试夹具/断言与 store 写入口实现细节，不新增模块、不新增 exports、不新增继承；`root`／`countCards`／`readView`／`strictMode`／`overviewAt`／`ensureTheme` 都是测试内 helper，不进产品面；`authorization` 槽登记进 S-13，新模块内模块级可写状态仍 0 个新增；单文件估算不变（均 <20 KB）。
- **第 3 项 禁止补丁套补丁**：`setOverviewQueue` 只在既有 `_results-payload.js` 的 `installResultsRoutes` 上扩展一个状态与一个 setter，不另起第二套桩；`readView` 仍是同一 helper，不为两处精确键集再造第三套读取路径；`ensureTheme` 复用既有顶栏按钮，不写第二主题通道。
- **第 4 项 禁止给不存在的东西加判定**：S-03 删除的正是无调用方的默认值/类型/范围/回退分支；v3 未新增任何产品校验、公开面或 DOM 属性；`setOverviewQueue`／`overviewAt`／`ensureTheme` 都有明确消费者（本方案点名的两个用例）。
- **第 5 项 必须留下良好的修改空间**：S-01 只把「KPI 数组」纠成「overview 对象」，S-02 只把两处展开换成字段投影，S-03 只删校验不改调用序；差异面限于 §3.1／§3.2.1／§3.2.2／§3.2.5／§3.3／§3.4／§3.5／§3.10／§1.2 四行／§2.1 两行／§2.4／§4 一段，其余逐字不动；同一事实（overview 形状、3/4 键集）各只有一处权威表述。

**r3 结论**：S-01—S-03 三条阻断按二审「最低闭合要求」逐条闭合；§5 判「仍挂」的 8 条观察一并修正；无新增阻断、无夹带。待二审增量。

---

## 9. 修订史 r4 与差异集（v3 → v4）

**触发**：`ledger/legacy-remediation-plan-review-second-r2.md` §2.3 新增阻断 **S-04**（该报告末行 `LCRM_PLAN_SECOND_REVIEW_INC: FAIL/1（S-04）`）。S-01／S-02／S-03 已判闭合，本轮不重开其接口与断言设计；§8 的 11 项差异清单不推翻。**v4 唯一的实质改动是 S-04**。

### 9.1 S-04：δ 取值与推导

**缺陷**：v3 把第二次真实变化改成「首值到达后立刻派发」，而断言只有 `assign2.t - on.t < 150`、`off.t - on.t < 200`。令 δ＝第二次变化距首闪的间隔，则每次变化都重计 150ms 的错误实现 `off−on ≈ δ+150`：δ=20ms 时为 170ms，仍 `<200`，与正确实现（150ms）同样通过——上界失去识别力。

**v4 取值**：第二次派发前 `await page.waitForTimeout(90)`，并以 `δ = assign2.t - on.t` 实测核区间 **δ ∈ [80, 150)**。选 90ms 的原因：

- δ ≥ 80 后，错误实现 `off−on = δ+150 ≥ 230ms`，必然撞破 `<200` 上界；
- δ = 90ms 仍 `＜150`，第二次变化确实落在**首个** 150ms 窗口内（seq 450 的原义务）；
- 90 而非恰好 80，是给 `waitForTimeout` 与渲染留 10ms 余量，使 `δ ≥ 80` 下界在正常快机上稳定成立，同时不逼近 150 上限。

时刻表的唯一权威在 §3.2.1（正确 150ms／重启 240ms／「立刻」155ms 三行）；本节只记选值理由，不重复列同一组数值，避免两处口径。

### 9.2 断言清单（每条挡哪种错误实现）

1. `on` 存在——首次改值必须点亮高亮：挡「根本没触发」；
2. `assign2.t - on.t >= 80`——**δ 下界**：挡「立刻派发」及一切 δ≤50ms、无法区分重启的假绿区；
3. `assign2.t - on.t < 150`——第二次变化仍落在首个窗口内：挡「第二次变化已过窗」；
4. `off.t - on.t < 200`——挡「每次变化重启 150ms 计时」（错误实现 ≥230ms）；
5. `batch-kpi-value` 文本为 `12,347 页`——挡「第二次值未应用」；
6. `:134–138` 单卡不牵连（`routes.setOverview(...)`＋一次刷新）——挡「全卡重绘／牵连」。

以上全部落在既有 `tests/e2e/dashboard/results-kpi.spec.js::441/450` 与既有夹具 `installResultsRoutes` 内；不新建测试文件、不新增产品计时通道、不改 `tokens.json` 的 150ms 常量、不放宽或删除既有断言。

### 9.3 差异集（相对 v3 的改动行区间）

| 位置（v3 行号） | v3 | v4 |
|---|---|---|
| 文首标题／状态行 | `v3`／待二审增量 | `v4`／只修 S-04／增指纹行 |
| `L315`（§3.2.1 第二次派发） | 「立刻派发」、以本地往返「远小于 150ms」作理由 | `await page.waitForTimeout(90)`；δ∈[80,150) 由 `assign2.t - on.t` 核出 |
| `L319`（§3.2.1 断言） | 「三条断言全部保留」，`off−on<200` 注「重启≈230ms」但无 δ 下界 | 三行时刻表＋六条断言清单；`off−on<200` 改注 `δ+150 ≥ 230` |
| 文末 | 止于 §8 | 新增 §9（本节） |

**未改动（尤其点名段落）**：S-01 的 `L299–L314` 与 `L316–L318`（队列形状、处理器 `shift() ?? state.overview`、观察配置 `childList/characterData/subtree`、`overviewAt()` 夹具、`on/assign2/off` 三项记录）逐字未动；S-02 的 `L334–L370`（`readView()`／`strictMode()` 定义、#8／#9 的 3／4 键投影、其余站点保留 `viewId`）逐字未动；S-03 的 `L223–L230`（setter 实现）与 `L257–L262`（入参由调用方保证）逐字未动。45 行判定档位、P0—P5 分批、§2.1 状态登记表、§2.3 键集表、§5 契约表均未动。

### 9.4 不夹带证明

- 本轮只写 `ledger/legacy-remediation-plan.md`；`src/`、`tests/`、`tools/`、`artifacts/`、`_intake/`、`sources/` 与 `ledger/` 其他文件未写。
- 未跑构建、`node --test`、Playwright、四校验器，未提交；本节与 §3.2.1 均为方案文字，不宣称任何代码或测试已通过。
- 新增文字只在 §3.2.1 的两段与本§9；S-04 之外的 29 条观察（含 r3-O2，已并入 S-04）一律未处理、未改判。

### 9.5 五项逐条表态（r4）

- **第 1 项 功能完整**：S-04 直接恢复 seq 450 的反证力——δ 下界 + `off−on<200` 使「重启 timer」的实现必然判红（240ms），而正确实现 150ms 通过；原有首次高亮、第二次值 `12,347 页`、单卡不牵连、150ms 窗口内四条义务全部保留，未删任何断言（§3.2.1 六条清单）。
- **第 2 项 模块化**：改动只在测试侧时序（`results-kpi.spec.js`）与既有夹具 `installResultsRoutes` 的既有用法内；δ 是派生量（`assign2.t − on.t`），不进产品面；不新增文件、不新增 exports、不新增计时通道，`tokens.json` 的 150 与 `BatchKpiCards.vue` 的 `timers` 逻辑均未动。
- **第 3 项 禁止补丁套补丁**：仍走同一条 `visibilitychange`＋同一 `overviewQueue`，未加第二套触发或旁路；90ms 等待是恢复 v2 既有 80ms 分隔意图，不是为兼容旧断言而加层；产品窗口常量与高亮实现保持唯一权威。
- **第 4 项 禁止给不存在的东西加判定**：`δ ≥ 80` 有明确反对者（重启实现 240ms）与消费者（本用例第 4 条断言），不是无调用方校验；未放宽既有断言，也未新增「非法输入」类无需求分支。
- **第 5 项 必须留下良好的修改空间**：差异面仅 §3.2.1 两段＋文首＋§9；δ 的数值推演只在 §3.2.1 时刻表出现一次，§9.1 只给选值理由并指向该表、§9.3 只给区间索引；其余段落逐字不动，改一处不影响 S-01—S-03 的既有契约。

**r4 结论**：S-04 闭合；S-01—S-03 与 §8 清单未重开；无新增阻断、无夹带。待一审增量。
