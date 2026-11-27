LEGACY_REMEDIATION_REVIEW: FAIL/13

# B05 存量整改方案一审 r1（全量，只读）

判据＝项目最高要求（五项原文）：

1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据，不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：`ledger/legacy-remediation-plan.md`（方案，443 行）。登记账：`ledger/legacy-audit.md`（`LEGACY_AUDIT: DONE/45`）。

## 0. 范围、基线与方法

- **只读**：本报告是唯一产出；未改方案、登记账、`src/`、`tests/` 任何字节。
- **45/45 逐项枚举**，非抽样。§3 的逐项表覆盖 18+12+2+13＝45 行，未缺条。
- **基线**：登记账基于冻结快照 `1cf334d5…`；本审核全部按当前工作区实读核对（`main.js` 17579 B、`renamer.js` 19133 B、`ResultsPage.vue` 17667 B 等）。
- **产品代码状态**：方案产出后无 `src/`／`tests/` 文件被改（`find src tests -newermt "2026-11-16 22:49"` 为空）；方案提出的新文件（`authorization.js`／`rename-undo.js`／`browser.js`／`port-views.js`／`useResultsToasts.js`／`leave-timer.js`／`import-flow.js`／`ReviewActions.vue`）均不存在。**方案未落码，第 7 项检查通过。**
- **判定口径**：阻断只对功能缺漏与结构性缺失；行号漂移、计数措辞降为观察。下面 13 个阻断项共涉及 12 条登记条目（B-13 为全局统计项，不重复计条）。

## 1. 阻断项（13）

### B-01　1.1-1 setter 契约自相矛盾，且含无调用方公开面

**方案位置**：§1.2 行 74；§3.1 行 181–221。

**实读事实**：

- 行 74 写「补 setter 面（`setResultsQuery`／`setResultsPage`／`setResultsSources`／`setResultsExpanded`／`setResultsOtherOpen`）」5 个名字；§3.1 行 181 写「7 个，全部有调用方」，但代码块实际导出 8 个函数：`setResultsQuery`、`setResultsPage`、`setResultsSources`、`toggleResultsSource`、`selectAllResultsSources`、`resetResultsExpanded`、`toggleResultsArtist`、`toggleResultsOther`。`setResultsExpanded`／`setResultsOtherOpen` 在全仓不存在，`setResultsSources` 在 §3.1 行 223–227 的四步迁移中**没有任何调用方**。
- `setResultsSources` 因此是无调用方公开面，直接违反第 4 条「不放无调用方的公开面」；§4 第 4 项「不写无调用方的公开面」的自证也被这条反例推翻。
- 行 74 的「直写 22 处」与枚举不符：枚举 18 个写点 + 5 个读点＝23；当前实际赋值点为 17 个（317/318/322/323/329/330/336/338/339/342/346/347/348/358/360/369/373，366 是局部引用而非赋值）。§3.1 行 174 又写「登记账记 16 处，实读 22 处」，三个数字互不一致。
- 读侧仍保留 `getResultsUi()` 本体（§3.1 行 179）。本项写侧收敛成立，但读侧没有接口化；见观察 O-01。

**违反**：第 4 条；第 5 条（同一契约三处不同表述）。

**整改方向**（方案 r2 必须做，不在本报告落码）：冻结一份唯一的导出清单；删掉 `setResultsSources` 或为其写明调用方；把 `setResultsExpanded`／`setResultsOtherOpen` 改成与 §3.1 代码一致的 `resetResultsExpanded`／`toggleResultsOther`；把「直写处数」按实际赋值点重算，并在 §1.1、§3.1、§4 三处同数。

### B-02　1.2-9 的「A 不改」建立在两条错误事实上

**方案位置**：§1.2 行 82。

**实读事实**：

- 方案称 `kpis` 是 `BatchKpiCards.vue:43` 的 prop，`vm.kpis = [...]` 写的是 `:88` 的 computed setter。实际 `:43` 是 prop `kpis`，`:53` 是 `cards()` computed，`:88` 是 `kpis` 的 **watch**（`handler()`），**不存在 computed setter**。Vue 2 对 prop 直接赋值只是实例属性写入（dev 下还会告警），不是「合法输入注入」。
- 方案称「要经公开面换序只能改路由拦截 `/api/dashboard/results` 的响应体，等于把断言变成网络桩」。实际 `tests/e2e/dashboard/_results-payload.js:98–101` 的 `installResultsRoutes(page, options)` 已接受 `options.overview`，`buildPayload` 在 `:74–:91` 用它生成载荷；`results-kpi.spec.js:8` 的 `openResults(page, options)` 已把 options 透传。**测试本来就是路由桩驱动的 e2e**，换序只需传一个重排的 `overview`，不是新增网络桩，也不增判定层。
- 因此「A 不改」的理由不成立，测试继续经 `__vue__` 改写 prop 的旁路没有消除。

**违反**：第 1 条（该条整改未落地）；第 2 条第一子条（测试仍依赖组件内部字段）。

**整改方向**：改为经 `installResultsRoutes` 的 `overview` 注入重排 KPI，删掉 `vm.kpis = [...]`；如坚持不改，须给出与 `_results-payload.js` 实读相符的新理由。

### B-03　1.2-10 的 13 处替换清单不闭合，缺 `viewId`

**方案位置**：§1.2 行 83；§3.2 行 235–246。

**实读事实**：

- `paging.spec.js` 的 13 处 `__vue__` 中，`vm.wf.viewId` 出现在 `:169`（返回对象）、`:171`（与 `fresh.viewId` 比较）、`:317`／`:319`、`:341`／`:348`。方案新增的 4 个属性只有 `data-wf-state`／`data-wf-version`／`data-wf-page`／`data-wf-pending`，**没有 viewId 的 DOM 替身**；这 4 个断言无法按方案改完。
- 方案称 `pendingPage` 3 处，实际只有 `:166`／`:204` 两处；称 `items` 2 处（`:219`、`:251`），实际 `vm.items.length` 在 `:169`／`:252`／`:263`／`:317`／`:341` 共 5 处，`waterfall.spec.js:220` 还按 `c.resolution` 取每卡分辨率。方案说「改数 DOM 卡片」只解决计数，解决不了 `resolution` 的逐卡读取。
- 行 83 仍写「须在方案 §2.4 登记」，本方案没有 §2.4；测试可读契约在 §6（行 426–434）。位置指引错误。

**违反**：第 1 条（改法无法覆盖其声称的 13 处）；第 5 条（同一断言面多处表述不一致）。

**整改方向**：补 `data-wf-view`（或等价只读属性）并逐点列出 13 处的替换；对 `items` 的分辨率读取，明确改从响应载荷或新增只读 DOM 属性取得；把 `pendingPage`／`items` 计数改成实读数；登记节统一指向 §6。

### B-04　1.2-11 把 `$listeners` 面误认成布局模型，替换断言不成立

**方案位置**：§1.2 行 84。

**实读事实**：

- `waterfall.spec.js:266–277` 的 `masonry`／`card` 两个 `__vue__` 读的是 `Object.keys(card.$listeners)` 与 `Object.keys(masonry.$listeners)`；`:278–:280` 断言 `card` 不含 `open`、`masonry` 不含 `open`、`card` 仍保留 `['ctx','reveal']`。这是**事件消费者面**断言，不是「masonry 列数与卡片高度」。
- 方案给出的替代「`.wf-grid` 的 `grid-template-columns` 计算样式 + 卡片 `offsetHeight`」只能描述布局，**无法证明没有 `open` 监听者**，也无法证明 `ctx`／`reveal` 仍存在。两者不是同一事实。
- `:218–:220` 需要逐卡 `resolution` 计算 h/w；DOM 只有 `data-testid`／`data-work-id`，没有 `data-resolution`（全仓 grep 无此属性）。方案说「同 1.2-10 改数 DOM」只解决数量，丢掉了比例断言所需的输入。

**违反**：第 1 条；第 5 条（同一事实被错误替换为另一事实）。

**整改方向**：对 `$listeners` 面要么保留实例读取并给出「无 DOM 等价物」的明确理由，要么新增一个可读的事件面契约（不能伪装成布局断言）；对 `:218` 明确分辨率来源。

### B-05　2-1 的拆出契约缺依赖、缺调用点，且与「私有」自相矛盾

**方案位置**：§1.2 行 97；§3.4 行 270–298。

**实读事实**：

- `createAuthorization({ db, login, journal, fetchRecords, qualifyPorts })` 少了 `platformBackfill`。`onArtistAccountBound` 在 `main.js:188` 调用 `platformBackfill.runBackfill(...)`；`platformBackfill` 在 `:99` 创建。方案行 282 说「import 只有 db 操作（经参数注入）」，但实际还需要 backfill。
- 方案行 278 把 `activePixivAccountUids` 标为「私有」，但 `main.js:248` 的 `isolationAccountUid: () => activePixivAccountUids()[0] ?? null` 仍要读它。私有后组合根无法取到；若改为 `pixivAuthorization()` 第一项，语义从「第一个活动授权账号」变成「授权账号」，不是等价替换。方案没有给公开读面或迁移办法。
- `qualifyPixivPorts` 有 3 个调用点：`:134`（`onBound` 回调）、`:182`（`onArtistAccountBound`）、`:321`（`listen` 回调）。§3.4 行 290–294 的迁移只覆盖 `:182`／`:321`，没有 `:134` 的 `onBound` 改接 `authorization.qualifyPixivPorts`。
- 另：行 97 说「③④⑤⑥ 四函数」，但 ③ 含 `activePixivAccountUids`＋`pixivAuthorization` 两个函数，③④⑤⑥ 共 5 个；方案又保留 ⑥ `publishLoginFact`，实际迁 4 个。编号表述与清单不符。

**违反**：第 1 条（拆法不可执行）；第 2 条（依赖接口没有完整列出）；第 6 条（跨文件契约缺消费方清单与迁移顺序）。

**整改方向**：在 §3.4 写全工厂依赖（含 `backfill`）、`activePixivAccountUids` 的公开读面（或把 `isolationAccountUid` 一并迁入授权面）、`qualifyPixivPorts` 的 3 个调用点及 `onBound` 的改接；把「四函数」改成与清单一致的编号。

### B-06　2-3 的撤销面拆分没有接口契约，`repairExecuted` 归属未定

**方案位置**：§1.2 行 99。

**实读事实**：

- `undoDecision`（`review.js:183`）依赖：`requireItem`（`:44`）、`repairExecuted`（`:193` 调用，定义在 `:248`）、`ownership.restoreOwnershipSnapshot`（`:201`）、`unbindAccount`（`:209`）、`writeBinding`（`:214`）、`attributionRepo`／`identityRepo`／`changed`／`OPERATOR`／`badRequest/notFound/conflict`。
- `repairExecuted` 同时被 `repairApproval` 在 `:266` 使用，不能随 `undoDecision` 一起私有化；若留在 `review.js`，新 `attribution/undo.js` 必须注入它；若迁入 `undo.js`，`repairApproval` 又要反向依赖 `undo.js`。方案只写「拆出撤销面」，没有选边，也没有 `createUndo({...})` 的依赖表。
- `createReviewServices` 返回面不变只说明外部消费方不变，不能替代新文件的工厂契约与迁移顺序。

**违反**：第 1 条；第 3 条（同一判定 `repairExecuted` 可能变成两处）；第 5 条（修改空间不清）。

**整改方向**：二选一并写明：`repairExecuted` 的权威归属、`undo.js` 的工厂参数、`review.js` 的接线与 6 个测试的 import 是否变化。

### B-07　2-4 的 `browser.js` 漏搬 `CHROME_CANDIDATES`

**方案位置**：§1.2 行 100；§3.6 行 323–333。

**实读事实**：

- `CHROME_CANDIDATES` 在 `login.js:79–84`，是 `puppeteerLauncher`（`:86–:115`）唯一使用的常量。方案把 `browser.js` 的范围写成 `:86–:115`，并说「`browser.js` 只导出 `puppeteerLauncher`」。
- 若常量留在 `login.js`，`browser.js` 必须从 `login.js` import，形成 `login → browser → login` 的反向依赖；若复制一份，违反「同一事实不得多处表示」。方案没有给第三种选择（把常量随 launcher 一起搬）。
- 方案还称 `PROTOCOLS` 被「三处」使用，实际在 `:145`／`:190`／`:293`／`:337` 至少 4 处；这不影响「不搬」的结论，但说明位置清点不完整。

**违反**：第 1 条；第 2 条（依赖单向与单一职责）。

**整改方向**：明确 `CHROME_CANDIDATES` 随 `puppeteerLauncher` 一起迁入 `browser.js`，或给出不迁且不反向依赖的具体注入方式；同步修正 `PROTOCOLS` 使用点数。

### B-08　2-5 与既有 `port-observer-query.js` 重复，且「纯读模型」不成立

**方案位置**：§1.2 行 101；§3.7 行 335–348。

**实读事实**：

- `src/server/crawl/port-observer-query.js` 已导出 `buildPortView`（`:268`）与 `buildRuntimeView`（`:310`），并已有 `deriveStates`／`deriveStatus`／`portEvents` 等读模型函数。方案再建 `crawl/port-views.js` 承载 `portsView`／`runtimeView`，会把读模型拆到两个新老文件，违反第 2 条单一职责与第 5 条「同一事实不得多处表示」。
- `port-observer.js:238–275` 的 `portsView` 不是纯函数：它调用 `repository.listPortObservations`／`latestObservationPerPort`／`latestConflictPerPort`／`countActiveCrawlTasks`、`pool.exitSharedWithOtherAccount`、`isolationAccountUid`、`registeredExits`。方案给的签名 `portsView({ rows, now })` 覆盖不了这些输入。
- `mapOutcome`（`:134`）／`errorSummary`（`:144`）在写路径 `record` 的 `:116`／`:126` 被使用，不是「只喂两个 view」的读模型；把它们搬进「纯读模型」文件会让新文件的职责再次混杂。

**违反**：第 2 条（单一职责）；第 3 条（同一读模型两个权威实现）；第 5 条（同一事实两处表示）。

**整改方向**：优先在既有 `port-observer-query.js` 上扩展或把 `portsView` 的取数留在 `port-observer.js`、只把纯计算下沉；若坚持新文件，必须列出全部注入输入、把 `mapOutcome/errorSummary` 留在写面，并删掉重复的 `buildPortView/buildRuntimeView` 路径。

### B-09　2-6 的 mixin 工厂签名损坏，`timers` 生命周期未交代

**方案位置**：§1.2 行 102；§3.1 行 231（字节）与 §5 行 405。

**实读事实**：

- 方案写 `createResultsToasts({ timers, )`，缺少参数收尾与右花括号，是不可执行的伪代码。
- `ResultsPage.vue:95` 从 `./toast/useToastTimers.js` 引入 `createToastTimers`，`:148–:151` 在 `created()` 里创建 `this.timers`（依赖 `tokens.results.toastDurationMs`／`toastScrollIdleMs`）。Vue 2 的静态 mixin 在组件定义时合并，工厂拿不到每个实例 `created()` 才有的 `timers`；若在模块级创建又变成跨实例共享状态，违反状态纪律。
- 方案没有写 `timers` 是留在 `created()` 由 mixin 方法通过 `this.timers` 读取（可行），还是由工厂注入（不可行）；也没有写 `beforeDestroy` 的清理是否随 mixin 迁移。

**违反**：第 1 条；第 2 条（组合/生命周期边界不清）；第 4 条（伪代码不可执行）。

**整改方向**：改成 `createResultsToasts()` 返回静态 mixin，`timers` 仍由 `ResultsPage.created()` 创建并由方法读 `this.timers`；或把 `timers` 的创建/清理一并纳入 mixin 的 `created`/`beforeDestroy`，并给出可运行的最小契约。

### B-10　2-10 的 `createImportFlow({ post, get })` 与出网唯一出口/字面量守卫冲突

**方案位置**：§1.2 行 106。

**实读事实**：

- `src/web/api.js` 头注明确「本文件是 B02 前端唯一的 `/api` 请求出口；组件不做网络逻辑」，每个请求函数直接持 `'/api/…'` 字面量。
- `tests/unit/platform/egress-whitelist.test.js:64–94` 对 `src/web/**/*.{js,vue}` 逐文件断言：`fetch(` 次数必须等于 `fetch('/api/…')` 次数；变量首参或不出现 fetch 都不可作为第二出口。
- 方案只写 `createImportFlow({ post, get })`，没有说 `post`／`get` 绑定到 `api.js` 的哪个具名函数；若把 `fetch` 作为参数注入，fetch 首参不再是字面量，守卫会红；若在 `import-flow.js` 内另建 fetch，则成为第二个网络出口，违反 `api.js` 的唯一出口分工。
- `verifyImport`（`ReviewWorkbench.vue:236`）在 `:239` 调 `this.reload()`，不是简单 `get`；`reload` 还会改 `items`／`notFound`／筛选状态。方案的 `{post,get}` 没有覆盖这个回调。

**违反**：第 2 条（依赖接口/单一出口）；第 3 条（同一请求规则第二个实现）；第 5 条（新增不必要的间接层）。

**整改方向**：明确 `post`／`get` 是 `api.js` 的具名导出（并列出新增的请求函数），或把导入的网络调用留在组件、只把纯文件解析下沉；把 `reload` 作为显式回调/事件而不是泛化 `get`。

### B-11　2-12「E 拆」但「不列为必做」，结论未定；4 个 emit 不足以承载动作输入

**方案位置**：§1.2 行 108；§5 行 407（P5 仍把它列入 8 条）。

**实读事实**：

- 行 108 先判「**E 拆（拆出动作面）**」，末句又说「本方案不把它列为必做，列为随 P5 顺带」。45 条要求每条有「改法或「不改」＋理由」，这是**未定论**，不是结论；同时 §5 P5 把它计入 8 条、§1.1 把它计入 E7，批次与统计按「已承诺施工」处理。
- 四类动作依赖 `ReviewItem.vue` 的表单状态：`buildDecisionPayload(this.entry.item.kind, this.paramGroup, this.params, ...)`（`:186`）、`verdict`／`note`／`params`／`paramGroup`／`say`（`:162–:191`）。子组件只接 `item`＋4 个 emit 无法构造载荷，必须再传表单状态与更新事件，方案没有这条契约。

**违反**：第 1 条（结论不完整）；第 3 条（若拆则动作与表单两处表示）；第 5 条（修改空间未界定）。

**整改方向**：要么把 2-12 改成明确的「A 不改＋理由」（例如字节余量足够、拆分会把表单状态两处表示），要么给出 `ReviewActions` 的完整 props/emits（含 `paramGroup`／`params`／`verdict`／`note`／`say`）并从 P5 统计中一致处理。

### B-12　4-5 的「`pending()` 有 HTTP 读面」不存在，不改理由失效

**方案位置**：§1.2 行 125。

**实读事实**：

- `src/server/library/routes.js:15–24` 的 `createLibraryServices` 返回 `{ repo, pathConfig, scanner, renamer, presence, removal, repairApproval }`；但 `createLibraryRoutes`（`:26–:27`）只解构 `{ repo, pathConfig, scanner, presence, repairApproval }`，**没有解构 `renamer`**，也没有任何 `/api/library/*` 端点调用 `renamer.pending()`。
- 全仓 `pending()` 的调用只在 `tests/integration/library/*`（`removal.test.js`、`renamer-core.test.js`、`renamer-removal.test.js`、`renamer-rollback-*.test.js`），生产零调用。
- 因此「`pending()` 有 HTTP 读面」「`failed` 态是用户可见终态」两个前提都不成立；方案用它们论证「不加自动清理、判 B 仅登记」，等于把一个无出口的永久 `failed` 任务说成设计态。审计账 L114 的「读者＝library/routes.js」本身也与当前代码不符，方案照抄了该表述。

**违反**：第 1 条（泄漏路径未收敛）；第 4 条（以不存在的读面为不存在的功能作辩护）；第 5 条（同一事实的来源错误）。

**整改方向**：先核实 `pending()` 的真实消费面：若确无 HTTP 读面，应给出清理/上限/显式终态出口之一；若计划新增读面，须把端点与消费方写进方案，不能再以「已有」论证。

### B-13　判定分布与批次统计不唯一，P0/P5 范围漏计

**方案位置**：§1.1 行 60–64；§2 行 137–158；§4 行 365；§5 行 402–409。

**实读事实**：

- §1.1 行 63 把 4-5 计入 A（8 条 A 之一），但行 125 的 4-5 明确写「判 **B**（仅登记）」；同一行还以「C 改」开头，形成 A/B/C 三处标签。
- 4-2／4-3／4-7／4-8／4-9／4-10／4-11 的逐项行写「A 不改（登记）」，而 §2 的 S-02／S-03／S-08…S-12 是 P0 的登记交付物；A 被定义为「完全不改」，B 被定义为「只补登记」，两类重叠。P0 行 402 说「只改 §2 表 + §3.3 登记的 **11 条**」，但 §2 有 14 行（S-01…S-14）覆盖 13 条清单 4，P0 验收行 420 又要求「§2 文本存在」，范围与条数不一致。
- §4 行 378 说「**4 个**新文件（authorization／rename-undo／browser／port-views）」，但方案实际新建 8 个：再加 `useResultsToasts.js`、`leave-timer.js`、`import-flow.js`、`ReviewActions.vue`。P5 行 407 说「**5 个**新文件 + 5 个改文件」，而 P5 的 2-1／2-2／2-3／2-4／2-5／2-7／2-10／2-12 对应 8 个新文件、8 个改文件（含 `review.js`、`ArtistPanel.vue`、`ReviewWorkbench.vue`、`ReviewItem.vue`）。
- 2-12 在 §1.1 计 E7、§5 计 P5，但逐项行说「不列为必做」；统计把一个未承诺项当承诺项。

**违反**：第 1 条（45 条结论的唯一归属）；第 5 条（同一事实多处不同数）。

**整改方向**：给每条只留一个 A/B/B′/C/D/E 标签并与 §5 批次一一对应；重算 P0 的登记条数（把 13 条状态登记全部计入或明确排除）；重算 P3/P5 的新文件与改文件数；2-12 要么改为 A，要么从 P5/E7 中剔除。

## 2. 观察项（不阻断，但 r2 应一并修正）

- **O-01（1.1-2…8 读侧）**：7 条都只「登记读面契约＝键名即契约」，代码仍读 `getPanelUi()`／`getTaskUi()` 返回本体的键（如 `ArtistPanel.vue:139` 的 `ui.panelMode`、`ResultsPage.vue:175` 的 `getPanelUi().dashboardScroll`）。§3.1 只给了一句理由，没有在 §2 列出被冻结的键集。若审核口径接受「getter 返回对象的键集即接口」，请在 §2 补键集表；若不接受，这 7 条按第 2 条第一子条仍是深引用，应升为阻断。
- **O-02（基线漂移）**：4-10 引 `:102–:107`，实际 `unbind` 在 `scroll-visibility.js:89–:95`；2-2 引 `:220/:253` 两处 `instanceof UndoFailure`，实际 `:188/:225/:259/:349` 四处；2-9 说 `clearIntent` 五处调用，实际 7 处（143/220/232/244/249/263/309）；1.2-10 说 `pendingPage` 3 处，实际 2 处；§0.1 的 `main.js` diff 计数与「其余 41 条命中的文件与 HEAD 无差异」也不成立（`store.js`／`ArtistPanel.vue`／`danbooru.js` 均有改动，且多数新文件是 untracked）。按任务口径这些是观察，不阻断；但方案「全部取自当前工作区实读」的自述应改。
- **O-03（4-2）**：备选 B 写成 `login-${now()}-${++flowSeq}`，格式与现值 `login-${now()}-${flows.size + 1}` **完全相同**，所以「改 id 格式属可观测行为变更」是错的；真正变化的是尾段语义（map size→单调计数）。若加淘汰，单调计数正好避免复用，方案的否定理由需要重写；结论可以仍是「不改」，但不能用「改格式」作理由。
- **O-04（4-1）**：`K_CAP = LIMITS.PORT_CANDIDATES.length + 4` 的「4 为 proxy 线路余量」没有生产 proxy 调用方（`network-health.js` 只有导出、src 内无调用者），是前瞻性余量；若 `agent` 正在使用时被 LRU 淘汰，`agent.close?.()` 会中断在途请求。作为 [选择] 可接受，但应写明「当前无 proxy 生产线路」与淘汰避免在途的策略。
- **O-05（2-7）**：`scheduleLeave` 的开头守卫依赖 `modalOpen`／`panelPopover`／`document.activeElement`／`$el`，方案说 `ArtistPanel` 只调 `leaveTimer.schedule()`／`.cancel()`，但没有 `shouldLeave` 谓词契约；且 `onKeydown` 不是定时器生命周期。`leave-timer.js` 只包一个 `setTimeout`，收益低。建议降为 A 或补 `shouldLeave` 注入。
- **O-06（2-2）**：行 98 先写「由 `renamer.js` 再导出 UndoFailure 以保持唯一 import 点」，紧接着又自我否定「再导出是兼容层，改法改为不再导出」；同一格内前后矛盾。另「回收站」命名与实际「回退/撤销」语义不一致，建议统一为 `rename-undo`。
- **O-07（3-1）**：方案把 `extends` 归到「最高要求 2 第 4 子条」，实际是第 3 子条（组合优先于继承）；第 4 子条是状态纪律。结论不受影响，引用需改。
- **O-08（1.3-17）**：方案说「补两行」，表里实际有 3 行（gates／priority／ui-prefs），计数与表不符。
- **O-09（1.2-12）**：`ViewFilterControl.vue:10/:17` 已有 `wf-filter__mode--active` 类，测试可直接读选中类；方案又建议「若无 `data-value` 就补一个」，属于给已有可读面再加一个公开面，违第 4 条精神，建议删除该补充。
- **O-10（1.2-10 指引）**：行 83 说「须在方案 §2.4 登记」，本方案无 §2.4，实际在 §6；同一文件内位置指引不一致。
- **O-11（4-12／4-13 标签）**：4-12 行 132 标「C + B」但结论「零代码」；4-13 行 133 标「B + C」但三项全是登记/口径，零代码；§1.1 又把 4-12 计 B、4-13 计 B′。建议按「是否落码」重标。
- **O-12（1.1-1 计数）**：行 74 的「22 处」与 18 写 + 5 读＝23 不符，实际赋值 17；与 B-01 同源，r2 重算即可。
- **O-13（2-9）**：`clearIntent` 实际 7 个调用点（见 O-02），「五处调用」是旧快照计数；结论（不拆）不受影响。
- **O-14（2-6 行号）**：方案列 `syncToasts :256`／`addToast :272`／`removeToast :281`／`onToastHover :289`／`onToastScroll :292`／`onToastDragStart :295`，当前实读分别为 255／271／279／290／294／298，整体偏 1–4 行；属观察。
- **O-15（1.2-13 路径）**：`dashboard-shell.spec.js` 实际在 `tests/e2e/dashboard/`，方案简写未给全路径；实体存在，不阻断。

## 3. 45 条逐项核对

标记：**阻断**＝B-xx；**观察**＝O-xx；**通过**＝方案结论与实读一致且改法可执行。

| # | 方案结论 | 审核 | 依据/备注 |
|---|---|---|---|
| 1.1-1 | D 改（setter 面） | **阻断 B-01** | 5/7/8 个名字三处不一致；`setResultsSources` 无调用方；`setResultsExpanded`/`setResultsOtherOpen` 不存在；读侧仍本体 |
| 1.1-2 | B 登记 | 观察 O-01 | 读侧 `ArtistPanel.vue:121/139` 仍为键读；键集未冻结 |
| 1.1-3 | B 登记 | 观察 O-01 | 同 1.1-2 |
| 1.1-4 | B 登记 | 观察 O-01 | `TasksPage.vue:87` 读本体 |
| 1.1-5 | B 登记 | 观察 O-01 | `TaskGroups.vue:98` 读本体 |
| 1.1-6 | B 登记 | 观察 O-01 | `dashboardScroll` 跨段读，方案只登记 |
| 1.1-7 | C 改（实际零码） | 观察 O-01 | 行 80 先写 C 后写「实际改法＝登记」，标签不一 |
| 1.1-8 | B 登记 | 观察 O-01 | `other-sources-state.js:27/:53` 键读 |
| 1.2-9 | A 不改 | **阻断 B-02** | `kpis` 是 prop（`:43`）；`:88` 是 watch 不是 computed setter；fixture 已支持 `overview` |
| 1.2-10 | D 改 | **阻断 B-03** | 缺 `viewId` 属性；`pendingPage` 2 处非 3；`items.length` 5 处非 2 |
| 1.2-11 | D 改 | **阻断 B-04** | `:266–:277` 是 `$listeners` 面；布局替代不成立；`:218` 缺 resolution |
| 1.2-12 | D 改 | 通过（观察 O-09） | `state` + 选中类可读；`data-value` 非必要 |
| 1.2-13 | C 改 | 通过（观察 O-15） | `TopBar` 主题按钮存在；路径简写 |
| 1.3-14 | B′（A+B） | 通过 | `review.js:12/:209/:214` 实读一致 |
| 1.3-15 | B′（A+B） | 通过 | `confirm.js:8/:169` 实读一致 |
| 1.3-16 | B | 通过 | `repository.js:7/:43` 实读一致 |
| 1.3-17 | B | 通过（观察 O-08） | `routes.js:14/:15/:16`；「两行」实为三行 |
| 1.3-18 | B′（A+B） | 通过 | `danbooru.js:7`／`konachan.js:8`；同族复用理由成立 |
| 2-1 | D 改 | **阻断 B-05** | 缺 `backfill`；`activePixivAccountUids` 私有但 `main.js:248` 在用；`qualify` 漏 `:134`；「四函数」编号不一致 |
| 2-2 | E 拆 | 通过（观察 O-06） | `UndoFailure` 4 处 `instanceof`，import 覆盖；行内前后矛盾 |
| 2-3 | E 拆 | **阻断 B-06** | `repairExecuted` 同时被 `repairApproval:266` 用；无工厂/迁移契约 |
| 2-4 | E 拆 | **阻断 B-07** | `CHROME_CANDIDATES:79–84` 未列入 `browser.js` |
| 2-5 | E 拆 | **阻断 B-08** | `port-observer-query.js:268/:310` 已有读模型；`portsView:238` 非纯；`mapOutcome/errorSummary` 属写路径 |
| 2-6 | D 拆 | **阻断 B-09** | `createResultsToasts({ timers, )` 伪代码；`timers` 在 `created`（`:148–:151`） |
| 2-7 | E 拆 | 观察 O-05 | 守卫留在组件；`shouldLeave` 未定义；`onKeydown` 非定时器 |
| 2-8 | A 不改 | 通过 | `detail` 共享输入的理由与 `TasksPage` 实读一致 |
| 2-9 | A 不改 | 通过（观察 O-13） | `items` 单一事实成立；`clearIntent` 计数旧 |
| 2-10 | E 拆 | **阻断 B-10** | `api.js` 唯一出口；egress 字面量守卫；`verifyImport:239` 用 `reload()` |
| 2-11 | A 不改 | 通过 | R03 边界项；5040 B 无压力 |
| 2-12 | E 拆（不列为必做） | **阻断 B-11** | 结论未定；4 emit 不足以承载 `paramGroup/params/verdict/note/say` |
| 3-1 | A′ 不改 | 通过（观察 O-07） | `extends Error` 存量；引用子条错 |
| 3-2 | A 不改 | 通过 | 测试局部子类；无产品影响 |
| 4-1 | C 改 | 观察 O-04 | LRU 收敛可执行；+4 proxy 余量无生产调用方；在途淘汰风险 |
| 4-2 | A 不改（登记） | 观察 O-03 | 不收敛可辩；「改格式」理由错误 |
| 4-3 | A 不改（登记） | 通过 | `inflightByPlatform` 写删成对 |
| 4-4 | B 登记 | 通过 | `round` 闭包；`no round` 设计 |
| 4-5 | B 登记 | **阻断 B-12** | `routes.js:26–27` 未解构 `renamer`；无 HTTP `pending()`；failed 终态无出口 |
| 4-6 | C 改 | 通过 | `MAX_HISTORY=200`；`gateHistory` 仅测试读 |
| 4-7 | A 不改（登记） | 通过 | `finally` 必减；`lifecycle/routes` 只读 |
| 4-8 | A 不改（登记） | 通过 | `finally` 归零；WeakMap 键 db |
| 4-9 | A 不改（登记） | 通过 | `close` 移除；单事件流实例 |
| 4-10 | A 不改 | 通过（观察 O-02） | `unbind` 已 `cancelAnimationFrame`；行号旧 |
| 4-11 | A 不改（登记） | 通过 | `pagehide` flush；一次性安装门 |
| 4-12 | B（原标 C+B） | 通过（观察 O-11） | 构造序不变量实读成立；标签重 |
| 4-13 | B′（原标 B+C） | 通过（观察 O-11） | `documents` 与前端 `viewId` 两端各持一份；零代码 |

**统计**：45/45 有行；阻断 13 项（B-01…B-12 共 12 条落在具体登记条目，B-13 为全局统计项）；观察 15 条；其余通过。

## 4. 五项逐条表态核对

§4（行 362–393）**存在**，但「逐条有据」不成立：

| 项 | 方案自证 | 审核 |
|---|---|---|
| 1 功能完整 | 45 条逐条有结论；不丢 seq | 45 行确实齐全；但 2-12 未定论，B-02～B-12 的改法不可执行/不成立；「A13／A′1／B11／B′4／C3／D6／E7」与逐项标签冲突（4-5 计 A 但行判 B；4-2 等「A 不改（登记）」实为登记交付）。**不成立** |
| 2 模块化 | 全部改法只经导出符号；5 条 E 类边界写清；不新增 extends；§2 登记 14 行；单文件 <20 KB | 2-5 与既有 `port-observer-query.js` 重复；2-4 反向依赖；2-6 工厂不可执行；2-1 依赖表缺项；读侧 O-01 未接口化。**部分不成立** |
| 3 禁止补丁套补丁 | 4 个新文件都是域内职责，不是装修补 | 新文件实为 8 个（§4 只数 4）；2-5 造第二个读模型；2-10 造第二请求抽象；2-7 为 20 行定时器造模块。**部分不成立** |
| 4 禁止给不存在的东西加判定 | 不放无调用方公开面；不写不可达分支 | `setResultsSources` 无调用方（B-01）；`setResultsExpanded`/`setResultsOtherOpen` 不存在；1.2-12 拟加 `data-value`；4-5 以不存在的 HTTP 读面论证。**不成立** |
| 5 修改空间 | C 类单点；同一事实不多处 | 2-6/2-7/2-10 为小改动新增文件与间接层；2-5 把读模型拆两处；2-12 表单状态未界定。**部分不成立** |

### 对方案「待审问题」的回应

1. **§0.2 用五项重判清单 2 是否越权**：不越权。登记账 §5 自述「面是阅读归纳，非机械可判」，方案在不改登记事实的前提下按最高要求重判，属整改方案职责；但重判结论必须与逐项表、批次统计一致（B-13 目前不一致）。
2. **1.1-1 保留读侧本体是否接受**：本报告不接受「只写一句键名即契约」。要么在 §2 冻结键集（键名、类型、读写方向、失效路径），要么按第 2 条第一子条改成接口；否则 O-01 的 7 条读侧仍未闭合。
3. **2-1／2-2／2-4／2-5／2-7／2-10／2-12 拆法边界**：2-2 基本成立（仅行内表述矛盾）；2-1／2-4／2-5／2-10 有具体阻断（B-05／B-07／B-08／B-10）；2-7 收益不足（O-05）；2-12 结论未定且 emit 契约不足（B-11）。
4. **4-2／4-5 不收敛的判据引用**：4-2 的「改 id 格式」理由不成立（O-03），但「不设淘汰」的结论可保留；4-5 的「有 HTTP 读面」与「failed 用户可见」均不成立（B-12），判据引用不成立。

## 5. 结论

**LEGACY_REMEDIATION_REVIEW: FAIL/13**（13 个阻断项，涉及 12 条登记条目）。

- **第 1 项**：45/45 有结论，但 B-02～B-12 的改法无法按其声称落地；2-12 未定论。
- **第 2 项**：2-5 与既有查询模块重复、2-4 反向依赖、2-6 工厂不可执行、2-1 依赖表缺项；读侧 O-01 未接口化。
- **第 3 项**：多数新文件是域内拆分，但 2-5/2-10 造第二实现，2-7 为小行为造模块。
- **第 4 项**：B-01 的无调用方 setter、4-5 的不存在 HTTP 读面是直接反例。
- **第 5 项**：2-6/2-7/2-10/2-12 的修改空间未定；多处计数/标签不一致。
- **第 7 项**：方案未落码，通过。
- **第 8 项**：§4 存在，但五项自证均有不成立的具体句，见 §4 表。

**下一步**：方案 r2 按 B-01～B-13 修正后，按审核链做**一审增量**（本报告是首轮全量，增量只核改动面与连带面；不改本报告、不改登记账、不改代码）。r2 若保留 O-01 的「键名即契约」，须在 §2 冻结键集表，否则该项升为阻断。
