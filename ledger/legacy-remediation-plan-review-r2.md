LCRM_PLAN_FIRST_REVIEW_INC: PASS/8

# B05 存量整改方案 · 一审增量 r2（v2 复核）

判据 = 项目最高要求（五项原文）：
1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据（`文件:行`、测试用例名，或 `命令＋实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**审核对象**：`ledger/legacy-remediation-plan.md`（v2）。**对照**：`ledger/legacy-remediation-plan-review-r1.md`（B-01…B-13／O-01…O-15）。**事实源**：`ledger/legacy-audit.md`（DONE/45）＋当前工作区 `src/`、`tests/` 实读。

**范围与口径**：只审增量（I1 改动完备性／I2 红→绿复现／I3 消费端反证／I4 增量资格）。不重跑全量、不重判 v1 无争议段落。阻断只对功能缺漏与结构性缺失；措辞、计数、引用精度降观察。本报告是唯一产出；未改被审方案、登记账与任何 `src/`／`tests/` 字节，未跑构建/测试/提交。

---

## 0. 指纹与环境核对（先做的事）

| 项 | 作者自报 | 实算 | 结论 |
|---|---|---|---|
| 字节 | 78794 B | 78794 B | 一致 |
| SHA-256 | `7864f0971088e50fb242e0b8a6f8cd5bbf4ee1420d2f2ebb379727178c5e6dbd` | 同值 | 一致 |
| 行数 | 904 行 | `wc -l` = 703 行 | **不一致**（见 W-08；字节与指纹一致，不阻断） |

- 字节与指纹相符 → 按授权继续，未触发「先报再停」。
- **方案未落码**：`find src tests -type f -newer ledger/legacy-remediation-plan.md` 计数 = 0；`ledger/legacy-audit.md` mtime `2026-11-16 20:39` 早于 v2（`2026-11-17 00:29`），登记账本轮未被改。
- **引用基线为当前工作区**：`main.js` 17579 B／`review.js` 16514 B／`renamer.js` 19133 B／`login.js` 15567 B／`port-observer.js` 14184 B／`store.js` 13412 B／`ResultsPage.vue` 17667 B／`WaterfallPage.vue` 17265 B／`WaterfallMasonry.vue` 4877 B／`ArtistPanel.vue` 18840 B／`ReviewWorkbench.vue` 15981 B／`ReviewItem.vue` 18545 B／`TasksPage.vue` 12798 B——与 §0 表逐个相符。
- **45 行结构**：§1.2 逐项表实读 45 行，标签分布 `A 15／A′ 1／B 12／B′ 4／C 4／D 4／E 5`，与 §1.1 表、§4 编号清单、§4 合计行四处同数。

---

## 1. I1 · B-01—B-13 逐条落点核对

判定口径：**闭合**＝v2 现文给出了可核对的落点，且该落点与我实读的 `src/`／`tests/` 事实相符；**未闭合**＝落点缺失、自相矛盾或与实读不符。逐条只引一段现文。

| 阻断 | 判定 | 方案落点（`legacy-remediation-plan.md` 行号） | 实读依据（我的核对） |
|---|---|---|---|
| B-01 | **闭合** | `:69`「为 results 段补 **7 个 setter**（`setResultsQuery`／`setResultsPage`／`toggleResultsSource`／`selectAllResultsSources`／`resetResultsExpanded`／`toggleResultsArtist`／`toggleResultsOther`），17 个赋值点全部改经 setter；**删 `setResultsSources`**」；`:218`「store 新增导出（7 个，全部有调用方）」；`:256–276` 17 行映射表 | `ResultsPage.vue` 实读 16 处 `this.ui.X =`（317/318/322/323/329/330/336/338/339/342/346/347/348/358/360/373）＋`:369` 的 `list.push/splice`（`list = this.ui.expanded`）＝**17**；`store.js` 现无任何 `setResults*`（`:254` 只有 `getResultsUi`）；7 个 setter 在映射表内各有调用点（无无调用方面）；`setResultsSources`／`setResultsExpanded`／`setResultsOtherOpen` 全仓 0 命中 |
| B-02 | **闭合** | `:77`「改为**经路由桩 `overview` 注入**……页面侧只派发 `visibilitychange`，不再写组件 prop」；`:296` 自陈 v1 两条事实错误；`:637`「删除 **3 处** `vm.kpis` 赋值（`:46/:119/:122`）」 | `results-kpi.spec.js` 实读 `vm.kpis` 恰 3 处（46/119/122）；`_results-payload.js:98–103` 已收 `options.overview`、`:74–94` `buildPayload` 已用它出料、`:129–131` 已有 `setOverview`；`ResultsPage.vue:389` 可见时确实 `load({background:true})`，`:16–18` 的 `refreshWith` 就是派发 `visibilitychange`；`BatchKpiCards.vue:43` 是 prop、`:88` 是 watch（无 computed setter）——方案改写与实读一致 |
| B-03 | **闭合** | `:78`「根节点新增 **5 个只读属性**：`data-wf-state`／`data-wf-version`／`data-wf-view`／`data-wf-page`／`data-wf-pending`；13 处逐点替换见 §3.2.2」；`:328`「计数改实读：`pendingPage` 2 处……`items.length` 5 处＋`items.map` 1 处」 | `paging.spec.js` 实读 13 处 `__vue__`（36/161/166/168/200/204/244/251/262/310/314/316/340）与方案清单逐一对应；字段计数复核：`version` 9、`page` 4（169/263/317/341）、`viewId` 3、`pendingPage` 2、`items.length` 5＋`items.map` 1、`refreshError` 1；`WaterfallPage.vue:92–94` `page()` 即 `wf.page`；`WaterfallMasonry.vue:12–13` 已有 `data-work-id`／`data-page-key` |
| B-04 | **闭合** | `:79`「`:218` 的比例断言改从**新增只读 DOM 属性 `data-resolution`** 取得……`:266–277` 的 `$listeners` 面**保留实例读取**并写明「无 DOM 等价物」理由」；`:341` 给出完整理由段 | `waterfall.spec.js:218–226` 实读靠 `vm.items` 的逐卡 `resolution`；`resolution` 在库内形态为 `${w}x${h}`（`works/backfill.js:60/:122`、`versions.js:34`），`split('x').map(Number)` 成立；`:266–277` 确为 `Object.keys(card.$listeners)`／`masonry.$listeners`，`:278–280` 三条断言——方案不再把它伪装成布局断言 |
| B-05 | **闭合** | `:92`「`createAuthorization` 依赖写全（含缺的 `backfill`）：`{ db, login, journal, records, backfill, ports }`」；`:386` 返回面 4 项；`:402–406`「`qualifyPixivPorts` 的 3 个调用点全部改接」；`:416` 编号改为 ③(2)＋④＋⑤＝4 | `main.js` 实读：`qualifyPixivPorts :117`、调用点 `:134`／`:182`／`:321`（3 处全列）；`activePixivAccountUids :159`、`pixivAuthorization :166`、`onArtistAccountBound :177`（内部 `:188` 用 `platformBackfill.runBackfill`）；依赖 6 项均在 `:41`／`:124`／`:47`／`:144`／`:99`／`:148`；`:248` 确为 `isolationAccountUid: () => activePixivAccountUids()[0] ?? null`，移入后由 `authorization.isolationAccountUid` 提供，语义等价；构造序（`portQualifier :154` 之后实例化）成立 |
| B-06 | **闭合** | `:94`「**`repairExecuted` 权威归属＝`review.js`**（……不随 undo 迁出、不复制），经参数注入 `createUndo`」；`:431` 给出 `createUndo({ attributionRepo, identityRepo, requireItem, repairExecuted, changed, operator })`；`:453`「测试 import 变化：**0 处**」 | `review.js` 实读：`undoDecision :183–245` 用到的 repo 方法（`getDecision`／`hasAppliedSuccessor`／`transaction`／`markDecisionUndone`／`addDecision`／`getItem`／`deleteProposal`／`setItemNote`／`setItemStatus`）、`requireItem :44`、`repairExecuted :193`（定义 `:248`）、`ownership.restoreOwnershipSnapshot`、`unbindAccount :209`／`writeBinding :214`、`OPERATOR :33`、`changed :243`——与 §3.5 依赖表逐项对上；`repairExecuted` 另一使用点 `:266`（`repairApproval`）与「留 `review.js`」一致；`review.js` 的 `:12` import 仅被 `:209/:214` 使用，删除安全；7 个 tests/ 导入方实读 7 个 |
| B-07 | **闭合** | `:95`「`CHROME_CANDIDATES` **随 `puppeteerLauncher` 一起迁入** `platform/accounts/browser.js`」；`:493`「`PROTOCOLS` ……**4 处**使用（`:145/:190/:293/:337`）」 | `login.js:79–84` 常量、`:86–114` launcher；全文件 `CHROME_CANDIDATES` 仅 `:87` 使用；`fs` 亦仅 `:87` 使用（可随迁）；`PROTOCOLS` 代码使用点实读 4 处（145/190/293/337），`:333` 是注释 |
| B-08 | **闭合** | `:96`「**不改**：纯读模型**已经**在既有 `crawl/port-observer-query.js`（`buildPortView :268`、`buildRuntimeView :310`）」；`:510`「不新建 `port-views.js`。2-5 判 **A**」 | `port-observer.js:19–22` 确已 import 两个 build；`portsView :238–276` 实读调 `repository.*`／`pool.exitSharedWithOtherAccount`／`isolationAccountUid`／`registeredExits`／`candidates`（非纯函数，`{rows,now}` 签名不足）；`mapOutcome :134`／`errorSummary :144` 在 `:116/:126` 写路径使用；`src/server/crawl/port-views.js` **不存在** |
| B-09 | **闭合** | `:97`「导出 **`createResultsToasts()` 返回静态 mixin**（不是工厂参数注入）；`timers` 的创建与清理一并纳入 mixin 的 `created()`／`beforeDestroy()`」；`:522–548` 给出可执行代码骨架 | `ResultsPage.vue:149–151` 在 `created()` 建 `this.timers`；`:255–314` 的 9 个方法行号与方案一致（255/271/279/286/290/294/298/301/305）；`data` 三键在 `:121/:123/:124`；模板 `:39` 只读 `toasts`；`toast/useToastTimers.js` 存在且导出 `createToastTimers`（`:95` import）——mixin 静态合并＋实例级 `timers` 可行 |
| B-10 | **闭合** | `:101`「**不改**：`api.js` 是 B02 平台账号面的请求封装，不是全仓唯一 fetch 点——组件内已有大量 `fetch('/api/…')` 直写（`ReviewWorkbench.vue:121/:175/:209` 等）」；`:563` 同述 | `ReviewWorkbench.vue` 实读 3 处 `fetch('/api/...')` 直写（121/175/209），`verifyImport :236` 在 `:239` 调 `reload()`；`egress-whitelist.test.js:64–94` 的约束确为「逐文件 `fetch(` 计数＝`fetch('/api/…')` 计数」；方案不再造 `import-flow` 第二请求层 |
| B-11 | **闭合** | `:103`「**不改**：四类动作依赖同一张卡的表单状态（5 个字段）……从 P5 与 E 类清单移除」；`:564` 重申；`:592` 不改清单含 2-12 | `ReviewItem.vue` 实读动作载荷依赖 `paramGroup`／`params`／`verdict`／`note`／`say`（模板 `:17–91`、方法区 `:126–129`），拆出需 5 props＋5 emits；`18545 B` 未超限；§1.2／§1.1／§4 三处已一致判 A（无「未定论」残留） |
| B-12 | **闭合** | `:120`「`library/routes.js:26–27` 未解构 `renamer`，无 `/api/library/*` 端点调用 `pending()`……**结构上限＝1**……显式出口＝下一次 `doRename` 成功清空（`:221`）或新失败覆盖（`:227`）、画师移除 `clearForArtist`（`:375`）」 | `createLibraryRoutes({services})` 实读 `:27` 只解构 `{ repo, pathConfig, scanner, presence, repairApproval }`；`renamer.pending()` 生产零调用；测试读者实读 5 文件 15 处（`removal` 1／`renamer-core` 2／`renamer-removal` 6／`renamer-rollback-terminal` 5／`renamer-rollback-undo` 1）；`pendingRename` 清空点 `:221/:255/:261/:375`、建立 `:227`——「单槽＋覆盖/清除出口」与代码一致 |
| B-13 | **闭合** | `:41` A/B 边界定义；`:45–52` 分布表（15/1/12/4/4/4/5，合计 45）；`:586` P0 16 条清单；`:593`「16+2+2+2+3+4+1+15 = **45**」；`:648` 自陈 v1 的数 | 逐项表实读 45 行、标签分布 `D4／B12／C4／B′4／E5／A15／A′1`，与 §1.1 表**完全一致**；P0 清单 16 条逐一可数（1.1-2…8 七条＋1.3-14/15/16/17/18 五条＋4-4/4-5/4-12/4-13 四条）；§4 新文件 5 个＝P3 1（`useResultsToasts.js`）＋P5 4（`authorization`／`rename-undo`／`undo`／`browser`），与 §3 各节自述一致；2-12 已归 A 并从 P5 移除 |

**I1 小结**：13/13 闭合，无「未闭合」条目。B-01／B-03／B-13 的计数类缺陷已按实读重算并四处同数，属机检可复核；其余为事实与契约层面的改写，落点均可回落到 `src/`／`tests/` 现存符号。

---

## 2. I2 · 红→绿复现（每条阻断的原始红点是否被消除）

不复述方案自述，只列「r1 判红的那条事实 → 我在当前工作区复读到的状态」。

| 阻断 | r1 的红点（事实层） | v2 复核结果 | 复读证据 |
|---|---|---|---|
| B-01 | 5/7/8 三处名单、`setResultsSources` 无调用方、两个 `setResults*` 名字不存在、直写数 16/22/23 | 红点全部消失：名单冻结为 7 且逐个有调用方；直写数＝17（16 赋值＋`:369` 别名 push）；读侧 6＋5 处与实读同数 | `ResultsPage.vue:310–382`；`store.js:250–256`；grep 三个旧名 0 命中 |
| B-02 | `kpis` 被当成 computed setter；称「只能改网络响应」；`vm.kpis` 旁路仍在 | 红点消失：改为路由桩 `overview`；3 处 `vm.kpis` 在 §6 明确列删；`vm.$el` 保留但只取 DOM 节点 | `BatchKpiCards.vue:43/53/88`；`_results-payload.js:74–94/98–103/129–131`；`results-kpi.spec.js:46/119/122` |
| B-03 | 13 处清单缺 viewId 替身；`pendingPage` 记 3 实 2；`items` 记 2 实 5；指向不存在的 §2.4 | 红点消失：5 个属性含 `data-wf-view`；13 行逐点表覆盖 13 个 `__vue__` 点；计数改实读；指引指向 §5（`:328`） | `paging.spec.js` 13 点全表；`WaterfallPage.vue:92–94` |
| B-04 | 把 `$listeners` 当布局；`:218` 无分辨率来源 | 红点消失：分辨率改 `data-resolution`（值形态成立）；`$listeners` 明确保留并说明「无 DOM 等价物」，不替换成另一事实 | `waterfall.spec.js:218–226/266–280`；`backfill.js:60` 分辨率拼装 |
| B-05 | 缺 `backfill`；私有 `activePixivAccountUids` 仍被 `:248` 读；`qualify` 漏 `:134`；编号与清单不符 | 红点消失：6 项依赖写全；`isolationAccountUid` 迁入授权面（并保留原表达式语义）；3 个调用点全列；编号改 4 | `main.js:117/134/159/166/177/182/248/321` |
| B-06 | `repairExecuted` 归属未定；无 `createUndo` 契约与迁移顺序 | 红点消失：归属写死 `review.js` 并注入；`createUndo` 参数表与 `review.js` 接线、`repairExecuted` 提升调用均写明；7 个测试 import 不变可核 | `review.js:183–245/248/266/309/12`；7 个导入文件实读 |
| B-07 | `CHROME_CANDIDATES` 未列迁出；`PROTOCOLS` 记 3 实 4 | 红点消失：常量与 `fs` 随 launcher 迁入；`PROTOCOLS` 改 4 处 | `login.js:14/79–84/86–114/145/190/293/337` |
| B-08 | 新建 `port-views.js` 造成第二条读模型；`portsView` 非纯 | 红点消失：2-5 判 A，明写不新建；读模型留在 query 文件、装配留 `port-observer.js` | `port-observer.js:19–22/238/279`；`ls src/server/crawl/port-views.js` → 不存在 |
| B-09 | `createResultsToasts({ timers, )` 伪代码；`timers` 生命周期未定 | 红点消失：改为无参工厂返回静态 mixin，`timers` 在 mixin `created`/`beforeDestroy` 持有；骨架代码括号完整、import 路径正确（`../../shell/tokens.json`） | `ResultsPage.vue:149–151/255–314`；`toast/useToastTimers.js` 存在 |
| B-10 | `createImportFlow({post,get})` 与唯一出口/字面量守卫冲突；`reload` 未覆盖 | 红点消失：判 A，不再造抽象；约束改写为逐文件字面量守卫（与测试逐字相符） | `ReviewWorkbench.vue:121/175/209/236–239`；`egress-whitelist.test.js:64–94` |
| B-11 | 「E 拆」又「不列为必做」；4 emit 不足 | 红点消失：判 A 并说明 5 字段同卡；统计三处一致 | `ReviewItem.vue:17–91/126–129`；`legacy-remediation-plan.md:45/103/592` |
| B-12 | 「`pending()` 有 HTTP 读面」「failed 用户可见终态」两条前提均假 | 红点消失：两前提删除，改为单槽上限 1＋覆盖/清除出口；`pending()` 定性为测试读面 | `library/routes.js:26–27`；5 文件 15 处断言 |
| B-13 | A/B/C 三重标签、P0/P5 计数错、2-12 未定 | 红点消失：单标签、四处同数、新文件 5 个、2-12 归 A | 45 行标签机检；§4 清单逐条可数 |

**I2 结论**：13 条红点均在当前工作区找到「已被消除」的实物证据；无一残留。

---

## 3. I3 · 消费端反证（下游是否仍成立）

| 改动 | 消费方（方案声称） | 实读核对 | 反证结论 |
|---|---|---|---|
| `store.js` +7 setter（1.1-1） | `ResultsPage.vue` 的 17 个写点 | `getResultsUi` 全仓读者仅 `ResultsPage.vue:96/:134`；新 setter 不在别处出现；不新增 `fetch`，egress 逐文件守卫不受影响 | 无第二个写入口、无无调用方公开面 |
| `data-wf-state/version/view/page/pending`（1.2-10） | `paging.spec.js` 13 处、`restart-strict.spec.js:72` | 13 处 `__vue__` 与被替换字段一一对应；`data-wf-state` 的唯一消费者是 `restart-strict`（1.2-12），跨条目但不跨版本；根节点现有属性只有 `class`／`:style`／`data-testid`，无同名冲突 | 每个属性至少 1 个消费者 |
| `data-resolution`（1.2-11） | `waterfall.spec.js:218–226` | 挂点 `.wf-grid__item` 正是 `[data-testid^="waterfall-item-"]` 命中的元素；`entry.card.resolution` 与 `vm.items[].resolution` 同源（`applyView` 直接落 `payload.items`） | 不引入第二份分辨率事实 |
| `platform/authorization.js`（2-1） | `main.js` 4 个使用点（`:52`／`:199`／`:248`／`:317/:321`） | 无测试 import `main.js` 符号（`grep "from '.*main.js'" tests` 为空）；`m3-env` 仅注释提及；依赖图测试对 auth 域无新增边 | 拆分不破坏外部契约 |
| `attribution/undo.js`（2-3） | `review.js:309` 返回面 | 7 个 tests/ 导入方只取 `createReviewServices`／`KINDS`／`VERDICTS`；`dependency-direction.test.js:42–55` 的跨域白名单是**通用集合**（`errors`／域内／`identity/binding`），`undo.js` 的三条 import 全在允许集内；`:73–77` 的 kind 唯一性断言不涉及 undo | 无「同事实两处」、无环 |
| `library/rename-undo.js`（2-2） | `renamer.js` 内部 import 3 符号 | 现 `UndoFailure` 未从 `renamer.js` 导出，测试仅按名字断言（`renamer-rollback-undo.test.js:58–59`）；`undoMoves` 在 `:73`（内部）／`:192`／`:353` 使用，`moveAll` 在 `:170`／`:330` 使用；`removal.test.js:141–147` 的目录扫描只查预览关闭字样 | 无第二定义点、无测试改动 |
| `platform/accounts/browser.js`（2-4） | `login.js:132` 默认参数 | 注入 `browserLauncher` 的测试 6 个文件（`_fixture`／`_refresh-helpers`／`refresh`／`port-qualification`／`row13-cross-source`／`platform-env`）全部显式传参，默认值改动不影响；`fs` 迁走后 `login.js` 无残留使用 | 依赖单向 `login → browser` |
| `toast/useResultsToasts.js`（2-6） | `ResultsPage.vue` 模板 + 9 方法 | `NewArtistToasts` 的 props/events 未变（`:55–56`、`:23–24`）；`toasts` 由 mixin data 提供，模板 `:39` 仍可取；`onVisibility :386` 调 `this.clearToasts` 仍成立 | 组合（mixins）而非继承，`timers` 实例级 |

**I3 结论**：无「新公开面无调用方」、无「同一事实两处表示」、无「消费端断裂」。

---

## 4. I4 · 增量资格

- **改动边界**：v2 相对 r1 可核对的变化全部落在 B-01…B-13 与 O-01…O-15 的整改面上：①7 个 setter 与 17 点映射（B-01）；②1.2-9 改 C 走路由桩（B-02）；③5 个 `data-wf-*`（B-03）；④`data-resolution`＋`$listeners` 保留（B-04）；⑤授权面依赖表/调用点/构造序（B-05）；⑥`createUndo` 契约（B-06）；⑦`browser.js` 边界（B-07）；⑧2-5 判 A（B-08）；⑨mixin 静态工厂（B-09）；⑩2-10 判 A（B-10）；⑪2-12 判 A（B-11）；⑫4-5 读面更正（B-12）；⑬单标签与四处同数（B-13）；⑭§2.3 键集冻结（O-01）。
- **条目结构未动**：45 行仍在，编号未增删；登记账 mtime 早于 v2、本轮零改动；无新 seq。
- **范围为收窄而非扩张**：2-5／2-7／2-10／2-12 由 E/D 退回 A，均为 r1 阻断或观察的直接结论，不构成「范围外重构」。
- **新增文本的类型**：§2.3（键集表）、§6（修订史）、§7（五项表态）——前两者是本轮整改的可核载体，后者是既有格式要求，均非新判据。
- **方案未落码**：`src/`／`tests/` 无新于 v2 的文件（计数 0）。

**I4 结论**：增量资格成立。

---

## 5. 观察项（不阻断）

### 5.1 O-01—O-15 处置

| O | 内容 | v2 处置 | 判定 |
|---|---|---|---|
| O-01 | 键集未冻结 | §2.3 三段键表（键／类型／读方／写入口／失效路径）＋未列键禁深读 | 已修 |
| O-02 | 行号漂移与错误 census | §0 改实读并删「41 文件无差异」；抽核 `main.js`／`review.js`／`renamer.js`／`login.js`／`port-observer.js`／`clearIntent`／`pendingPage`／`items` 的引用行号均与实读一致 | 已修（残留见 W-08） |
| O-03 | 4-2「改 id 格式」理由错 | `:117`／`:566` 改「保留查询面＋人工上界」，并点明格式相同、变的是尾段语义 | 已修 |
| O-04 | `+4` 无生产线路未写明 | `:116`／S-01 写明「当前无 proxy 生产线路」「`close()` 等在途」 | 已修 |
| O-05 | 2-7 为 20 行定时器造模块 | 判 A，并给出守卫/`onKeydown` 理由（实读 `ArtistPanel.vue:489–506` 相符） | 已修 |
| O-06 | 2-2 行内自相矛盾/命名 | 只留否定结论；统一 `rename-undo` | 已修 |
| O-07 | 3-1 引错子条 | 改引第三子条（`:109`） | 已修 |
| O-08 | 1.3-17「两行」实三行 | 改「补**三行**」（`:85`），§3.3 表确实 3 行 | 已修 |
| O-09 | 拟加 `data-value` | 删除，改用既有 `wf-filter__mode--active`（`:80`／`:347`；`ViewFilterControl.vue:10/17` 实读有该类） | 已修 |
| O-10 | 指向 §2.4 | 改指 §5（`:328`） | 已修 |
| O-11 | 4-12/4-13 双标签 | 4-12＝B、4-13＝B′，各一标签 | 已修 |
| O-12 | 1.1-1 计数 | 17（与实读一致） | 已修 |
| O-13 | 2-9 `clearIntent` 计数 | 7 处，行号与实读一致（143/220/232/244/249/263/309） | 已修 |
| O-14 | 2-6 方法行号偏 1–4 | 255/271/279/286/290/294/298/301/305，与实读逐行相符 | 已修 |
| O-15 | `dashboard-shell.spec.js` 路径 | 全路径（`:81`），文件实存于 `tests/e2e/dashboard/` | 已修 |

### 5.2 本轮新增观察（8）

- **W-01（P3 顺序与行号）**：§4 把 P3 写成「1.1-1（17 个写点→7 个 setter）／2-6（先拆后改）」，而 §3.1 的映射表以**当前行号** `:317…:373` 计。若 2-6 先落地（把 `:255–314` 的 9 个方法移出），这些行号整体上移，映射表失效。建议改「先 1.1-1、后 2-6」，或映射表改用「方法名＋语句锚点」。属执行顺序提示，不影响结论。
- **W-02（A 定义与 §2.1 的口径张力，非计数问题）**：`:41` 定义 A＝「零代码且**不新增登记条目**」，但 §2.1 为 A 类的 4-3／4-7…4-11 新增了 S-03／S-08…S-12 五行。P0 计数已正确排除（16 条），故不是 B-13 的复现；建议把 A 定义改为「零代码」，并注明「登记行随 §2.1 全案附列，不计入 P0」。
- **W-03（字节两处不一致）**：§3.1 `:282` 写 `ResultsPage.vue` 终态 ≈13.9 KB（17667−3.2−0.6），§3.9 `:556` 写 ≈14.5 KB（只减 3.2）。同一终态两个数；均 <20 KB，不影响判定，建议统一为 13.9 KB。
- **W-04（1.2-13 主题切换的状态前置）**：`topbar-theme` 的点击是**切换**而非置位，主题值经 `/api/ui-prefs/waterfall_theme` 服务端持久（`theme-state.js:15–25/29–38`）。若前序用例遗留 `dark`，单次 `click()` 会切到亮色而使「切暗」断言反转。`theme.spec.js:92` 已有 `if (!(await isDark(page))) click()` 先例，建议 3 个 spec 同法先归一到亮色。
- **W-05（`readView` 类型转换未写死）**：方案 `:307` 把 `data-wf-page` 绑成字符串，而 `paging.spec.js:171`／`:265`／`:319` 的断言 `page: 1/2` 是数字；方案 `:315` 只对 `version` 写了 `Number(...)`，`page`／`viewId` 未写。`viewId` 实际是 `wf-<n>-<ts>` 字符串（`snapshot.js:42`），无需转换；`page` 需 `Number(...)`，建议在 helper 契约里点名。
- **W-06（2-10 与既有裁定表述的冲突未登记）**：`src/web/api.js:5` 仍写「本文件是 B02 前端唯一的 /api 请求出口；组件不做网络逻辑（裁定三）」，而 `ReviewWorkbench.vue:121/175/209`、`ResultsPage.vue:227`、`WaterfallPage.vue:125–133`、`theme-state.js:17` 均直写 fetch。方案判 A（不改代码）在 2-10 范围内成立，但未把这处「文件头注与现状不符」登记为偏差。属范围外记账建议，不作阻断。
- **W-07（拆分后注释残留）**：§3.5 只写删 `review.js:12` 的 import；同文件 `:9–10` 头注仍声明「跨域调用：identity/binding.js#writeBinding·unbindAccount」，拆后该文件不再有这条边，注释会与 §3.3 登记（改挂 `undo.js`）重复表示同一事实。建议同批删/改注。
- **W-08（引用精度三处）**：①v2 自报 904 行，实读 703 行（字节与 SHA 一致，疑为按其他口径计数）；②§3.4 写「`startupRefresh :196` 的 `authorization: pixivAuthorization`」，实际属性在 `:199`（`:196` 是 `createStartupRefresh({` 起始行）；③§1.2／§2.3 把 `PortMonitorPage.vue`／`App.vue` 简写为裸文件名，实体分别在 `src/web/dashboard/`、`src/web/`（`PortMonitorPage.vue:64` 确为 `getPanelUi().portExpanded`）。

---

## 6. 收尾自检

1. **唯一产出**：`ledger/legacy-remediation-plan-review-r2.md`。未改 `ledger/legacy-remediation-plan.md`、`ledger/legacy-audit.md`、`src/`、`tests/`；未跑构建/测试/提交；未建其他文件。
2. **指纹复核**：审核开始时与写报告前各算一次方案指纹，均为 `78794 B` / `7864f097…6dbd`，未被本会话改动。
3. **判定口径复核**：13 条阻断全部闭合，未发现新的功能缺漏或结构性缺失 → 首行 `PASS/8`（8＝W-01…W-08，措辞/计数/执行提示类）。
4. **未触发的情况**：没有「同事实两处表示」的新增（新文件各自单一事实源已逐条核）；没有「无调用方公开面」（7 个 setter、6 个 DOM 属性、4 个新模块导出均有消费者）；没有「范围外重构」（45 行结构未动）。
5. **下一步**：v2 可进二审全量；施工时按 W-01（P3 内部顺序）与 W-04（主题态前置）调整执行细节，其余观察可在同一批顺带改正，不必再回一审——除非施工中改动 §3.1/§3.2 的替换清单本身（那属内容层，须回一审增量）。
