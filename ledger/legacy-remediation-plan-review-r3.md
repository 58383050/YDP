LCRM_PLAN_FIRST_REVIEW_INC: PASS/5

# B05 存量整改方案 · 一审增量 r3（v3 复核）

判据 = 项目最高要求（五项原文）：
1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据（`文件:行`、测试用例名，或 `命令＋实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**审核对象**：`ledger/legacy-remediation-plan.md`（v3）。**对照**：`ledger/legacy-remediation-plan-review-second-r1.md` §3.2（S-01—S-03）与 §5（O／W／N 观察）。**事实源**：`ledger/legacy-audit.md`（DONE/45）＋当前工作区 `src/`、`tests/` 实读。

**范围与口径**：只审增量（I1 改动完备性／I2 红→绿复现／I3 消费端反证／I4 增量资格）。不重跑全量、不重判 v3 未改段落。阻断只对功能缺漏与结构性缺失；措辞、计数、引用精度降观察。本报告是唯一产出；未改被审方案、登记账与任何 `src/`／`tests/` 字节，未跑构建/测试/提交。

---

## 0. 指纹与环境核对

| 项 | 作者自报 | 实算 | 结论 |
|---|---|---|---|
| 字节 | 93134 B | 93134 B | 一致 |
| SHA-256 | `3bc28f7b373abc22e299b495a548ad7eede0838f4ed1bbd8a997c43bf0bca4b9` | 同值 | 一致 |
| 行数 | 未自报 | 794 行 | 可核（v3 不再自报行数，W-08① 的旧数已删） |

- 指纹相符 → 未触发「先报再停」，按授权继续。
- **方案未落码**：`find src tests -type f -newer ledger/legacy-remediation-plan.md` 计数 = **0**。
- **登记账未动**：`ledger/legacy-audit.md` 33455 B / `69271a1f5000fc009c348edc65f7298025ef37d37e01768f8b754d848b979e5c`，与二审 r1 §6.1 记载同值。
- **报告先不存在**：`ls ledger/legacy-remediation-plan-review-r3.md` → 不存在，本轮为新建，未覆盖既有证据。
- **45 行结构未动**：§1.2 实读 45 行，标签 `A 15／A′ 1／B 12／B′ 4／C 4／D 4／E 5`，与 §1.1 表、§1.3 交叉核对、§4 编号清单四处同数。

---

## 1. I1 · S-01—S-03 逐条落点核对

判定口径：**闭合**＝v3 现文给出可核对落点，且落点与 `src/`／`tests/` 实读一致；**未闭合**＝落点缺失、自相矛盾或与实读不符。

| 阻断 | 判定 | 方案落点（`legacy-remediation-plan.md` 行号，引原文） | 我的实读核对 |
|---|---|---|---|
| **S-01**（1.2-9／overview 队列形状） | **闭合** | `:299`「**队列元素＝完整 overview 对象**（`{ kpis, verifiedAt, scope, caliber, sources }`，与 `buildPayload :74–91` 的 `overview` 参数、`ResultsPage.vue:19–23` 的 `data.overview.*` 消费同形；KPI 数组只在 `overview.kpis` 这一层）」；`:301`「`const overview = state.overviewQueue.shift() ?? state.overview;`」＋`:303` 显式传 `dataset`／`sourceOptions`／`overview`（不再整体 spread `state`）；`:312` `routes.setOverviewQueue([overviewAt(12346), overviewAt(12347)])`，`overviewAt`（`:308–311`）返回含 `kpis` 的完整对象；`:314` 观察配置改 `{ attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true }`；`:317`「`assign2`＝`batch-kpi-value` 文本首次变为 `12,347 页`（由文本 mutation 取时刻）」；`:319` 三条断言保留 | `results-kpi.spec.js:113–117` `kpis(value)` 返回**数组**——v3 不再把它当队列元素；`_results-payload.js:74–94` `buildPayload({ overview })` 原样装入 `overview` 字段、`:120` 现为整体 spread（改后等价）；`ResultsPage.vue:19–23` 读 `data.overview.kpis/verifiedAt/scope/caliber/sources`；`BatchKpiCards.vue:88–104` 的 watch 以「值变化」触发 `kc--flash`、timer 存在则不重启（对应 150ms／不重启两条）；`:112` 现只观察 `class`（v3 已扩到文本）。四段相互对齐 |
| **S-02**（1.2-10／两处精确键集） | **闭合** | `:361`「#8 `:250–254` … **只投影 3 键**，不带 `viewId`／`page`」→ `({ version: v.version, strict: strictMode(), items: v.items })`；`:362`「#9 `:261–265` … **只投影 4 键**」→ `({ version, strict, page: v.page, items: v.items })`；`:368` 专段重申「必须按 #8／#9 投影回原键集。版本、严格模式、卡片数、以及『加载更多 200 且 45 张』（`:255–260`、`:320–324`）的断言一律不动」；`:357`／`:365`／`:366`（#4／#12／#13）保留含 `viewId` 的完整快照 | `paging.spec.js:250–254` 期望恰 `{version, strict, items}` 且用 `toEqual`；`:261–265` 期望恰 `{version, strict, page, items}` 且用 `toEqual`；`:255–260`（200＋45 张）、`:320–324`（200＋46 张）确为独立断言，v3 未动；`:167–171`、`:315–319`、`:339–342` 的期望本就含 `viewId`，与 `readView()` 四键同集。键集逐处对上，无整体展开残留 |
| **S-03**（1.1-1／重复校验与回退） | **闭合** | `:223–227` `setResultsQuery({ q, page }) { r.q = q; r.page = page; }`、`:228–230` `setResultsPage(page) { uiState.resultsUi.page = page; }`——**无默认参数、无 `typeof`、无整数/范围判定、无非法值回退**；`:257` 标题「入参由调用方保证，setter 不做二次校验（S-03，第 4 条）」；`:259–262` 逐条列 `ResultsSearchBar.vue:12` 的原生 `.value`、`ResultsPage.vue:67/74` 的 `v-for` 页、`:342/:348` 常量 `1`、`onSearch`／`clearSearch` 的显式 `page: 1`，并写明「不新增『非法 setter 输入』测试」 | `store.js:53–60` 六键与 7 个 setter 一一对应；`ResultsPage.vue:316–325`（q/page 连写）、`:342/:348`（常量 1）、`:358`（`goPage` 的 `v-for` 页）为全部调用源，`ResultsSearchBar.vue:12` 只发 `$event.target.value`；全仓 `setResults` 生产零命中（本轮新增），`resultsUi` 写点仅 `getResultsUi()` 本体一处读者；`ResultsPage.vue` 无 `watch`（grep `watch:` 为空），`onSearch` 合并写无中间态可观测 |

**I1 小结**：3/3 闭合。三条均按二审「最低闭合要求」逐字落地：S-01 换成完整 overview 对象并把观察配置扩到文本；S-02 换成字段投影且不删原断言；S-03 把不可达校验与回退删净并写明入参来源。

---

## 2. I2／I3／I4

### 2.1 I2 · 红→绿复现（不复述作者整改说明）

| 阻断 | 二审指认的红点（事实层） | v3 复核 | 独立反证（实读） |
|---|---|---|---|
| S-01 | 队列放 `kpis(value)` 数组；`buildPayload` 原样装入 → `data.overview.kpis === undefined`；`:112` 只观察 `class`，取不到第二次文本 | 红点消除：队列元素为 `{kpis, verifiedAt, scope, caliber, sources}`；处理器 `shift() ?? state.overview`；观察配置含 `childList/characterData/subtree` | `results-kpi.spec.js:113–117` 仍是数组（说明改动落在方案侧，不是偷改用例形状）；`_results-payload.js:91` 把 `overview` 原样出料 → 传完整对象即得 `data.overview.kpis`；`ResultsPage.vue:19–23` 五个 prop 逐一对上 `overviewAt` 的五个键 |
| S-02 | `{ ...readView(page), strict }` 必带 `viewId/page`，撞两处 `toEqual` 精确键集 | 红点消除：#8 投影 3 键、#9 投影 4 键，各自在独立 `page.evaluate` 取快照 | `paging.spec.js:254` 三键 `toEqual`、`:265` 四键 `toEqual`；投影后键集与期望完全同集；`:257–259`／`:321–324` 的 200／45／46 断言未删 |
| S-03 | `setResultsQuery` 有空参默认、`typeof`、正整数校验与回退；`setResultsPage` 再校验一次 | 红点消除：两函数只做赋值；另有专段说明入参来源与「不加非法输入测试」 | `ResultsPage.vue:316–325/342/348/358` 是全部调用源，参数均已给齐；`store.js:267` 的既有 `setWaterfallView` 同法直传（同仓先例），v3 与之同构 |

**I2 结论**：3 条红点在当前工作区均可复核为「已消除」，无残留；未发现以改写用例期望来假充闭合（两处 `toEqual` 原文未动、三处 200/45/46 断言未动）。

### 2.2 I3 · 消费端反证

| 改动 | 声称的消费方 | 实读核对 | 结论 |
|---|---|---|---|
| `_results-payload.js` 增 `state.overviewQueue` ＋ `setOverviewQueue`（S-01） | `results-kpi.spec.js` 的 150ms 用例 | 9 个 spec 共用该夹具（kpi／paging／search／session／source-filter／artist-groups／restart／toast-region／toasts）；v3 只增字段与一个 setter，`dataset`／`sourceOptions`／`overview`／`delayMs` 四项入参全部保留（`:100–102`、`:116`）；其余 spec 不传 `overviewQueue`，`shift()` 空则回落 `state.overview` | 新面有唯一真实调用方；无第二套桩、无消费端断裂 |
| `data-wf-version/view/page/pending`＋三处 `readView()`（S-02） | `paging.spec.js` 13 个取值点 | 13 点全表（#1–#13）与实读 13 处 `__vue__`（36/161/166/168/200/204/244/251/262/310/314/316/340）一一对应；根节点现有属性仅 `class`／`:style`／`data-testid`（`WaterfallPage.vue:5`），无命名冲突；`pendingPage` 为组件 data（`:76`）、`page()` computed（`:92–94`）、`wf.version/viewId` 均在 store | 每个属性 ≥1 消费者；`viewId` 只在 #4／#12／#13 保留——正是「跨文档不串数据」的主断言 |
| 7 个 results setter（S-03） | `ResultsPage.vue` 17 个写点 | `getResultsUi` 读者仅 `ResultsPage.vue:96/:134`；`resultsUi` 的写点也仅经该本体（全仓 `resultsUi` 仅 `store.js:53` 定义、`:255` 返回）；新 setter 不引入 fetch，不触碰 `egress-whitelist.test.js` 的逐文件字面量守卫 | 唯一写入口，无第二个写面、无无调用方公开面 |
| 三处未改区域（1.2-11 `data-resolution`／1.2-12 选中类／2-6 mixin） | 见 §8.1「未改动」 | 与 v2 一致：`WaterfallMasonry.vue:12–14` 现有 `data-work-id`／`data-page-key`／`data-testid`；`ViewFilterControl.vue:10/:17` 现有 `wf-filter__mode--active`；`ResultsPage.vue:149–151` 的 `timers` 仍在 `created` | 无回归 |

**I3 结论**：无「新公开面无调用方」、无「同一事实两处持有」、无消费端断裂。

### 2.3 I4 · 增量资格

- **差异集与 §8.1 自述一致**：可核对的改动只有 11 行——S-01（§3.2.1＋§1.2 1.2-9）、S-02（§3.2.2 #8／#9＋§1.2 1.2-10）、S-03（§3.1 两函数＋入参段）、W-04（§3.2.5 `ensureTheme`）、W-05（§3.2.2 helper 的 `Number(...)`）、W-06（§3.10 2-10 末句）、W-07（§3.5 `:9–10` 头注）、W-08（§3.4 `:199`、§1.2 1.3-17 的 `:34/:40/:39`）、N-01（§2.1 S-13＋§2.4）、N-02（§3.3＋§4 P0 口径）、N-04（§1.2 4-8＋§2.1 S-09）。抽查 `:199`（`authorization: pixivAuthorization`）、`:34/:39/:40`（gates／ui-prefs／priority）、`db.js:39`（`depth.set(db, d)`）均与源码逐行相符。
- **条目结构未动**：45 行仍在，编号与标签未增删；P0 仍 16 条（`§4:639`）、合计 16+2+2+2+3+4+1+15=45；新文件仍 5 个、产品改文件 10 个。
- **无范围外重构**：v3 未新增判据、未新增机检工具、未改 §2.3 键集、未改 §5 契约表结构、未改拆分边界与字节估算；未触动 1.2-11／1.2-12／2-6 的实现段。
- **方案未落码**：`src`／`tests` 新于方案的文件数 0；本轮报告新建前不存在同名文件。

**I4 结论**：增量资格成立。

---

## 3. 观察项（不阻断）

### 3.1 二审 §5.1 · O-01—O-15

| 编号 | v3 处置 | 独立核对 | 判定 |
|---|---|---|---|
| O-01 键集未冻结 | 未改 | §2.3 三段键表仍在（panel 11 键／task 6 键／results 6 键，各含类型、读方、写入口、失效路径）；results 段写入口已与 7 个 setter 对齐 | 已修 |
| O-02 行号漂移/错误 census | 未改（v3 无回归） | `scroll-visibility.js:89–95`、`renamer.js` 4 处 `instanceof`、`WaterfallPage.vue` 7 个 `clearIntent` 与现文一致 | 已修 |
| O-03 4-2「改 id 格式」 | 未改 | `:619` 仍为「格式相同，设置淘汰的理由不成立」的否定结论 | 已修 |
| O-04 proxy 余量与在途 | 未改 | `:140`／`:618` 仍写明「当前无 proxy 生产线路」「`+4` 是 [选择]」 | 已修 |
| O-05 离栏定时器造模块 | 未改 | 2-7 仍判 A（`§1.2:98`、`:615`） | 已修 |
| O-06 回退文件命名/再导出 | 未改 | 2-2 仍统一 `rename-undo`、明确不再导出 `UndoFailure` | 已修 |
| O-07 extends 子条 | 未改 | 3-1 仍引第 3 子条（`§1.2:109`） | 已修 |
| O-08 装配边「两行/三行」 | 已修并强化 | 1.3-17 写「补**三行**」且实例化行号改为 `:34`（gates）／`:40`（priority）／`:39`（ui-prefs），与 `routes.js` 实读逐行相符 | 已修 |
| O-09 多余 `data-value` | 未改 | 全仓 `data-value` 0 命中；1.2-12 仍用既有选中类 | 已修 |
| O-10 不存在的 §2.4 指引 | 未改 | §3.2.2 位置指引仍指向 §5（`:370`） | 已修 |
| O-11 4-12/4-13 双标签 | 未改 | 4-12＝B、4-13＝B′，各一标签 | 已修 |
| O-12 results 写点计数 | 未改 | 17 点（16 赋值＋`:369` 别名 push），§1.2／§3.1／§4 同数 | 已修 |
| O-13 `clearIntent` 计数 | 未改 | 7 点（143/220/232/244/249/263/309） | 已修 |
| O-14 toast 方法行号 | 未改 | 255/271/279/286/290/294/298/301/305 与 `ResultsPage.vue` 现文逐行相符 | 已修 |
| O-15 dashboard-shell 路径 | 未改 | 全路径仍在（`:81`），实体 `tests/e2e/dashboard/dashboard-shell.spec.js` 实存 | 已修 |

### 3.2 二审 §5.2 · W-01—W-08

| 编号 | v3 处置 | 独立核对 | 判定 |
|---|---|---|---|
| W-01 P3 顺序/行号 | 未改 | §4 仍写「1.1-1／2-6（先拆后改）」，§3.1 映射表仍用当前行号；施工按方法＋语句锚点可执行 | 可接受 |
| W-02 A/登记边界 | 未改 | `:41` 已区分「全案随附现状登记」与「P0 施工补账」，P0 仍 16 条 | 可接受 |
| W-03 字节两数 | 未改 | `:290` 13.9 KB 为终态、`:556` 14.5 KB 为中间阶段，两处自洽 | 可接受 |
| W-04 主题状态前置 | 已修 | `§3.2.5:396–400` `ensureTheme` 先读 `aria-pressed` 再点、`expect.poll` 等目标态；实读 `TopBarActions.vue:11–12` 绑 `data-testid`／`aria-pressed`、`:84–88` `pressed('theme')` 返 `true/false`；`topbar-model.js:9` 的 testid 为 `topbar-theme`；6 处直写点（`waterfall.spec.js:251/256`、`dashboard-shell.spec.js:179/203`、`review-workbench-failure.spec.js:69/74`）与方案枚举完全一致 | 已修 |
| W-05 `readView` 类型 | 已修 | `§3.2.2:339–344` `version/page` 用 `Number(...)`、`viewId` 字符串、`items` 计数；`:350` 明说 DOM 落盘为字符串 | 已修 |
| W-06 `api.js` 头注/现状 | 已修（登记口径） | `§3.10:616` 末句写明「头注与现状不符（W-06）……按登记账另案处理，不据此收窄既有调用」；`api.js:5` 原文确实仍写「B02 唯一出口」 | 已修 |
| W-07 拆分后头注 | 已修 | `§3.5:501` 要求 `:9–10` 改写为「`attribution/undo.js` → `identity/binding.js#…`；`library/repair.js` 经组合根注入」，与 `:12` 删除同批；`review.js:9–10` 现文确为该两行 | 已修 |
| W-08 行数/定位/简写路径 | 部分已修 | ①904 行的自报已删（v3 不自报行数，实读 794）；②`startupRefresh :196–:208`＋`authorization :199` 与 `main.js:199` 相符；③**简写路径仍挂**：`§1.2:75` 与 `§2.3:167/176/186/187` 仍写 `App.vue`／`PortMonitorPage.vue`／`other-sources-state.js` 裸文件名（实体分别在 `src/web/`、`src/web/dashboard/`）。仅影响定位速度，不改变实体或判定 | 仍挂 |

### 3.3 二审 §5.3 · N-01—N-04

| 编号 | v3 处置 | 独立核对 | 判定 |
|---|---|---|---|
| N-01 authorization 状态汇总 | 已修 | `§2.1 S-13` 增「`authorization`（本方案新增槽）」＋声明/赋值时机＋5 个读方（`repo.onAccountAdded :52`、`login.onBound :132–:134`、`startupRefresh :199`、`portObserver :248`、`listen :317/:321`）；`§2.4` 标题改「新模块 0 个（组合根槽 1 个已登记）」；实读 `main.js` 五处读点逐一存在，`let` 惰性包装与构造序说法与 `:52`／`:154` 相符 | 已修 |
| N-02 登记载体/证据只增不改 | 已修 | `§3.3:409` 与 `§4:648` 改为「本方案即唯一新载体，施工由主控记入批次索引，不改写已过审原件」 | 已修 |
| N-03 不拆理由的准确性 | 未改 | 二审已判可接受；v3 未把「传共享状态必定两处」写成规则 | 可接受 |
| N-04 事务 finally 非归零 | 已修 | `§1.2:123` 与 `§2.1 S-09` 均改「`finally` 恢复入栈前深度 `d`（嵌套时 d>0）」，与 `db.js:39` `depth.set(db, d)` 逐字相符；未要求改产品 | 已修 |

### 3.4 本轮新增观察（5）

- **r3-O1（`strictMode()` 的第三态）**：`§3.2.2:346–347` 只按 `filter-strict` 是否带 `wf-filter__mode--active` 返回 `'strict'`／`'lenient'`；`store.js:69` 的初值是 `''`（未选），此时 helper 会报 `'lenient'`。两处使用点（#8／#9）都在 `paging.spec.js:241` 点击宽松之后，结论正确；但 helper 语义不覆盖初值。建议同时读两个类或返回 `'strict'／'lenient'／''`，避免后续误用。
- **r3-O2（150ms 窗口的时序余量）**：S-01 把两次赋值从「本地 `setTimeout(80)`＋直写 prop」改为「两次串行 `visibilitychange`＋等文本」，`assign2 − on < 150ms` 现在包含第二次桩往返与渲染。`§3.2.1:315` 已要求串行并说明「远小于 150ms」，本地桩可满足；慢机上余量小于原用例。属测试稳健性，不是契约缺口（原三条义务均保留）。
- **r3-O3（helper 在 `waitForFunction` 的注入方式）**：`§3.2.2:350` 声明 `root`／`countCards`／`readView`／`strictMode` 为「浏览器侧 helper，`page.evaluate` 内调用」；#2／#3／#5／#6／#7／#10 的替换文本（如 `Number(root().dataset.wfVersion) === v`）出现在 `waitForFunction` 里，该函数被序列化到页面执行，`root` 必须已在页面上下文（`addInitScript` 或逐处内联）。方案未写注入方式；实现可选其一，不影响键集与断言。
- **r3-O4（简写路径残留）**：见 W-08③，`App.vue`／`PanelList.vue`／`PortMonitorPage.vue`／`other-sources-state.js` 在 §1.2／§2.3 仍是裸文件名，实体均实存。
- **r3-O5（§7 与 §8.3 的口径不对称）**：`§7` 第 4 项的三条枚举里没有「1.1-1 的 setter 不做二次校验」，而 `§8.3` 第 4 项写了；两节结论一致，只是 §7 未回填。建议把 §7 该条并入「不写不可达分支」的例证，避免读者只读 §7 时看不到 S-03 的处置。

**观察合计**：O 15 条＝已修 15；W 8 条＝已修 4（W-04／W-05／W-06／W-07）＋仍挂 1（W-08，仅剩简写路径）＋可接受 3（W-01／W-02／W-03）；N 4 条＝已修 3（N-01／N-02／N-04）＋可接受 1（N-03）；本轮新增 5 条（r3-O1—r3-O5）。观察不进入阻断计数。

---

## 4. 指纹实算与收尾自检

### 4.1 实算

| 文件 | 字节 | 行数 | SHA-256 |
|---|---:|---:|---|
| `ledger/legacy-remediation-plan.md`（v3） | 93134 | 794 | `3bc28f7b373abc22e299b495a548ad7eede0838f4ed1bbd8a997c43bf0bca4b9` |
| `ledger/legacy-audit.md` | 33455 | 174 | `69271a1f5000fc009c348edc65f7298025ef37d37e01768f8b754d848b979e5c` |
| `ledger/legacy-remediation-plan-review-second-r1.md` | 36021 | 226 | `6c0f6ed96323dd62503724ff55aece0cad948f65624db99441192e8e8df833d5` |

- 方案指纹与作者自报同值；审核开始与写报告前各算一次，未变。
- `src`／`tests` 中无新于方案的文件（计数 0）；登记账与二审报告指纹与各自既有记录一致。

### 4.2 收尾自检

1. **唯一产出**：`ledger/legacy-remediation-plan-review-r3.md`。未改被审方案、登记账、上游报告、`src/`、`tests/`；未跑构建/测试/提交；未生成校验脚本或清单文件。
2. **判定口径**：S-01／S-02／S-03 三条按「I1 落点＋I2 红点消除＋I3 消费方」三项均成立判闭合；未发现新的功能缺漏或结构性缺失 → 首行 `PASS/5`（5＝r3-O1…r3-O5，措辞/执行提示/定位类）。
3. **未重复计数**：W／N 的已修项只在 §3 观察表记账，不计入本轮新增 5 条；W-08③ 与 r3-O4 是同一事实，合并为一条，不双列。
4. **不越界**：未重判 v3 未改段落（B-04—B-13 的真闭合沿用二审，本轮只核其未回归：2-5 判 A、`createUndo` 依赖表、`browser.js` 迁移边界、`pending()` 单槽出口与二审引用原文一致）。
5. **下一步**：本报告为 S-01—S-03 的一审增量 PASS（阻断数 3≠1，不适用「全量 FAIL/1 直接再全量」的例外），按链进**二审增量**；若二审判 PASS，按 `AGENTS.md` §5 走终局全量二审。
