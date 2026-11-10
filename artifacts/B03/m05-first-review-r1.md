# B03 M5 代码一审 r1 — 画师侧栏展示面（11 组件 + tokens + App 装配 + e2e）

审席：只读，与作者不同会话。判据＝项目最高要求五项原文（AGENTS.md 顶部）。全文行号均实测复核。

---

## §0 送审件哈希复算

25 文件逐个 `sha256sum` + 字节数比对报告 §0：**24/25 一致**。

**1 件不符：`tests/e2e/artist-panel/row-state.spec.js`**
- 报告：`0de592f6da4dbbb3  13285 B`
- 实测：`11670e2aada8ecf8  14226 B`（mtime 2026-11-09 19:26:01，早于报告落盘 19:30:19）
- MANIFEST 复算：实际 `b1cfcb20be4ee738f4645610ea2c02a7f1c7a741cd11eb19cc574a55db277df7` ≠ 报告 `574a7f09ae61dff2…`。差异唯一来源即上述文件。

冻结原件：`c2e1aee9…96cc / 469175 B`，前后一致 ✓。→ 报告 §0 冻结失效，见阻断 1。

## §1 必查项 A—E 逐项结论

### A. 视觉与交互基线

**A1 颜色可追性（逐值实查）**
- 原件实文命中（`grep -c` 于冻结件）：`#e9eef6`(1)、`#dadada`(1)、`#212121`(1)、`#363636`(1)、`500px`(2)、`border-radius:6px`(1)、`border-radius:7px`(1)、`48px`(1)、`18px`(1)、`14px`(1)、`13px`(1)、`40px`(3)、`2px solid`(1)、`#1a73e8`(2)、`#c2e7ff`(2)、`#BA68C8`(1)、`#FF80AB`(1) ✓
- ledger 规则原文命中（RULE_LEDGER.csv）：`#A54438`/`#66509B`（V01=A/V02=B 等 grill 裁定，逐行读过原文，**是用户裁定值，非自造回写**）；`#FCE8E6`/`#E8F0FE`/`#252525`（:426，「已获用户批准」方案样本）；`#D0D9E6`/`#A6B7CD`/`#434B55`/`#697583`（:437，同上）✓
- **0 命中**：`#22314A`（scanningBackgroundDark，本轮新增）；`#3A2320` 作 rowState.exceptionBackgroundDark（值在 HEAD accountButtons.dark 已存在，但作行底色用途无规则原文）；`#2A2438`（HEAD 既有 M3 值，本轮未动）→ 阻断 3。

**A2 Vuetify 默认值残留**：`grep -i "#1976D2|#2196F3" src/web` → **0 命中** ✓（且本轮把 `#1976D2` 替换为原件值 `#1a73e8`，见观察 O2）。

**A3 间距/尺寸**：500px 面板（token `panelWidthPx`，spec `panel-shell 119` 断言 `box.width===500`、`y===48`、`position:fixed`）；8px 间距（`gapPx` 全组件 var 引用）；48px 顶栏；2px 状态边（M3 `stateBorderWidthPx`）；6px 圆角（`radiusPx`）。未发现新间距刻度体系（个别实现性数值见 O3）。

**A4 行为逐项**
- 右键菜单：`SourceButtons.vue:25` `@contextmenu.prevent="openMenu"`（M3 语义未改，行内模式共用）✓
- 悬停/勾选不开浮层：`other-sources.spec.js:82-85` 显式反例断言 ✓
- Esc 关闭：`ArtistPanel.vue:621-625`（`modalOpen` 时让位模态）＋ `source-manager.spec.js:62-66`「Esc 只关模态、侧栏保留」✓
- 滚动与滚动条：列表容器 `scrollbar-width:none` + `::-webkit-scrollbar{width:0}`（与原件全局一致，`ArtistPanel.vue:669-674`）；快速定位 `fast-scroll.spec.js` 4 例（几何 14/8/12/40、拖动/点轨双向同步、浮窗、无溢出 0 渲染）✓
- **composition 输入不误触发提交**：`PanelHeader.vue` 仅有 `composing → protectedFocus`（防头部收起，:94-96）；`submit()`（:99-101）**无任何 isComposing/composing 判定**，IME 组合中回车可误触发提交；6 个 spec 无一覆盖此行为。报告 §1.1「enter 提交＋composition 保护」表述与实现不符 → 阻断 5。

### B. 结构与单一实现

**B5 SourceButtons `mode` 双面**：分支计 `labels`（:143-145）、`label`/`title`（:164/:171）、theme 按钮 `v-if`（:37-44）、wrapper testid（:14）、CSS `[data-mode='row']` 覆写（:257-262）——共约 6 处小分支，核心渲染（故障按钮/紫点/tooltip/右键菜单）全共享，两态互不复用部分**远低于一半**。结论：**复用同一构件成立**（账号故障按钮面的两个显示位），不属坏味道。

**B6 store 唯一会话态**：`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=542`。新增 7 字段生产读者逐一实读确认：`panelPopover`（写 :515-527 / 读 :64,255-258,290,516,529,536,631）、`panelMode`（:11,16,31,205,225,303,350,477,489）、`panelSearch`、`panelDraft`（`setPanelMode` :40-49）、`panelSort`、`panelScroll`（`onScroll` 写 :571 / `mounted` 读 :329）、`viewingArtistId`（:63,511-512,609-611）、`exceptionNotice`（:77-87,245-246,282-287）✓

**B7 双份表示**：`sourceLabels` 唯一（SourceButtons:95 导出，OtherSourcesPopover:47 复用）✓；`openTarget`/`TARGETS` 唯一（routes.js:25-32）✓；`exceptionIds` 唯一（ArtistPanel:189-202，ExceptionFilterBar 只收 prop）✓；筛选态只在 store＋组件查询缓存（语义不同，见 O4）；**发现一处真双份：`ERROR_STATES = ['failed','retry_failed']` 在 `ArtistRow.vue:83` 与 `RowStatus.vue:37` 各一份**（同一「错误类任务状态」事实两处表示，B04 新增错误态须改两处）→ 阻断 6。

**B8 预留面**：`:panel-state`（App→ArtistPanel→EmptyState 三级真实消费）✓；`:modal-open`（Esc/离栏暂停真实消费）✓；`added`（回执渲染消费）✓；`routes.TARGETS` 只登记 `review`、未注册返回 null＋如实提示（无预置成功态）✓；RowStatus 未知 state 原样显示不编造标签 ✓。App.vue 无未接占位骨架（home 槽＝M3 账号按钮面，真实在用）。**未发现无读者预留面** ✓

### C. 网络与端点

**C9**：前端全部 fetch 落点逐一对照服务端路由表：
| 前端调用 | 服务端 | 位置 |
|---|---|---|
| POST /api/identify | ✓ | `src/server/identity/identify.js:117-119`，main.js `...createIdentifyRoutes({ repo })` 装配 |
| POST /api/binding-candidates/:id/confirm | ✓ | `src/server/identity/routes.js:29-30` |
| POST /api/artists/:id/selection | ✓ | `identity/routes.js:24-25` |
| GET /api/review/items?status=open | ✓ | `src/server/attribution/routes.js:18` |
| POST/PATCH/DELETE /api/accounts(/:id) | ✓ | `identity/routes.js:42-60` |
| POST /api/accounts/:id/action | ✓ | `src/server/account-health/routes.js:28-29` |
| GET /api/artist-panel(+/stream) | ✓ | `src/server/artist-panel/routes.js`（M3 既有） |

`tests/unit/platform/egress-whitelist.test.js` 全绿（npm test 内含）→ 无新增出网目标 ✓。`src/server/**` 归因：git 全树未提交、多会话并行，无法用 git status 归因本轮；mtime 证据——`identify.js` 17:35（M5 首段，已登记）、`server/main.js` **19:26:54**（与 B02 并行席位 port-pool 19:26:36 编辑窗口重叠，须主控向 B02 席位核实，见 O5）。

**C10 identify 实现**：单文件唯一实现（identify.js）；强证据口径与 binding.js 同源（`homepage_link`，:56-60 注释明示）；出网唯一经 `platform/http-get.js`；无目标画师不写入、弱证据只入候选队列（:83-98）；返回形状 `{outcome, candidates:[{platform,accountUid,homepageUrl,displayName,strength,evidence,candidateId?}]}` 与 SearchCandidates 渲染逐字段吻合 ✓。前端无第二套识别实现（`uidMatchIds` 是对已入库账号的**等值**检索，seq 66 授权面，非相似度计算）✓。

### D. 测试与守卫

**D11 e2e 真实性**：6 spec 全文实读，36 例计数吻合（9+8+4+5+5+5）。抽查超 8 条，断言均为计算样式/几何/文本/写请求监听，非「元素存在」：
- panel-shell 119：`style.position==='fixed'`、`box.width===500`、`y===48`、开合前后 `#app`/`.v-app-bar` 宽不变、`href===null`（:46-65）
- row-state 120：`backgroundColor` 三态逐行精确 `rgb(252,232,230)`/`rgb(232,240,254)`/透明、状态框与名称/来源组矩形不相交（:75-97）
- row-state 121：`page.on('request')` 断言点击状态 **0 写请求**、hash 不变（:114-131）
- panel-shell 127：焦点保护→真离栏收起→延迟内返回取消→Esc，全时序断言（:86-106）
- exception-filter 143：审核台账快照前后 `JSON` 逐项相等（无副作用）（:62-74）
- exception-filter 186/194：真实 `action:normal` 端点解决待办后 `toBeInViewport` 定位下一位、勾选不变（:146-157）
- fast-scroll 122：`thumbWidth===8`、hover 轮询 `===12`、比例公式 `toBeCloseTo`（:52-59）
- source-manager 505：`confirmCalls` 精确 `toHaveLength(1)`、失败文案 `/确认(未生效|失败)/`（:192-198）
全部真实可观察行为 ✓

**D12 两处既有测试改动**
- `schema-negative.test.js` R2C-04：R2C-04 出处＝B03 早轮整改「撤 `export const uiState`、删 `filterMode/searchDraft/scroll/overlay` 四个旧工程死字段」（`artifacts/B03/code-first-review-r1.md:128`）——守卫对象是**死字段名复活**，不是 DOM 事件名。旧 `\bscroll\b` 会误命中 `@scroll.passive`（正常 DOM 用法）；收窄为 `\.scroll\b|\bscroll\s*:` 后字段形态（`obj.scroll` / `scroll:`）仍拦。而「滚动位置保留」恰是 seq 122/126 规则原文要求（seq 126：「侧栏保留原展开与已勾选/滚动位置」；seq 122：「遵循既有…滚动位置保留规则，不额外创建**持久化**恢复功能」）——store.panelScroll 是会话内恢复的合规实现。**结论：跟随真实语义的收窄，非为过检放宽** ✓
- `m7-negatives.test.js` 820(1)：白名单新增 3 条均逐条注释「非加载期触发、只在用户提交/明确操作时发一次」，且每条对应 C9 表中真实存在的服务端路由；守卫本身仍强制「每个出口必须登记」（:119-125），未通配化。**结论：登记式扩充，非削弱** ✓

**D13 npm test 实跑**：`tests 544 / pass 543 / fail 0 / skipped 1 / duration 10304ms`。**0 失败**——报告 §7.7 登记的 port-pool 回归已被并行席位修复；无需域归因。M5 域（identity/attribution/web/e2e 相关单测）全绿 ✓

**D14 npm run build 实跑**：`✓ 519 modules transformed` / `dist/web/assets/index-Bn5MWUDl.js 212.01 kB`——与报告逐字一致 ✓

### E. 账目边界

**E15**：`git status --porcelain` 中 `artifacts/B03/fill.json`、`ledger/*` 相对 HEAD 有改动，但 mtime 均早于 M5 首件产物（identify.js 17:35）：fill.json 与 acceptance CSV 均 16:43:10、BATCH_PLAN 16:16、SCHEDULE 11-08——落在 HEAD 提交（11-08 08:04）之后的 M4 收口窗口，**无证据指向 M5**。冻结原件哈希前后一致 ✓。结论：不阻断；主控归档时注意这批未提交改动属 M4 尾巴。

**E16** 抽查 12 条，见 §2。

## §2 51 条抽查对照表（12 条）

| seq | 报告落点 | 实核 | 用例实核 | 结论 |
|---|---|---|---|---|
| 3 | SourceButtons.vue:95 | ✓ `sourceLabels` 定义行精确 | panel-shell 119 `href===null` 断言在 | PASS |
| 10 | ArtistPanel.vue:356 | ✗ 实际定义 :364、调用 :357，:356 是 `appliedTerm` 赋值 | source-manager 505×2 在；「POST /api/identify 单次」无用例断言次数（O7） | loc 不符 |
| 26 | ArtistRow.vue:113 | ✓ | row-state 26：title 含「其他名称：旧 名」、不含改名时间、aria=当前名 | PASS |
| 45（否定） | — | — | row-state 480：`/根目录/` 0 命中＋按钮文本无「目录」 | PASS |
| 66 | ArtistPanel.vue:410 | ✗ 实际 `uidMatchIds` :418（UID_QUERY:142 ✓） | panel-shell 66：P:p-100/p-100 各 1、Y:p-100 0、读取面前后一致 | loc 不符 |
| 74 | ArtistRow.vue:75 | ✓ | row-state 74：`26.11.09`/`--`/title 逐字 | PASS |
| 119/1004 | cssVars:260 | ✗ 实际 :262 | panel-shell 119：fixed/500/y=48/宽度不变全断言 | loc 微偏 |
| 122 | FastScroll 59/85/101/124 | ✓ 四处全中 | fast-scroll 4 例：14/8/12/40、双向同步、浮窗、无溢出 | PASS |
| 126 | SourceManagerModal 1-64,122-142 | ✓（onKeydown 122-142 精确） | source-manager 126：中心差≤2px、Esc 只关模态、Tab 圈定、背景拦截 | PASS |
| 127 | ArtistPanel 608-616 / 600-604 | ✗✗ 实际 `scheduleLeave` :629-638、Esc `onKeydown` :621-625；所引区间落在 focusNextException/updateFirstVisibleName | panel-shell 127 行为断言在 | loc 不符 |
| 129（否定） | — | — | panel-shell 129：`.v-navigation-drawer`/`.nav_drawer` 双 0、唯一侧栏 500px | PASS |
| 465（待依赖 B04）/480（否定）/500（待依赖）/505 | ArtistRow:49-57 ✓；toggleOther:507 ✗（实 :515）；popoverRow:287-295（实 :289-296）；SearchCandidates:1-102 ✓ | — | other-sources 465/500/501、row-state 480、source-manager 505 断言均在 | 465/500 loc 偏，余 PASS |

规律：ArtistPanel.vue 侧行号系统性偏移（-2～-21），疑按改前版本计算；行号漂移汇总入阻断 2。

## §3 阻断清单

1. **送审对象冻结失效**｜`tests/e2e/artist-panel/row-state.spec.js`｜报告 §0 `0de592f6…/13285B` vs 实测 `11670e2a…/14226B`，MANIFEST 随之不符｜§3 红线「报告数字/文件与源码不符」；候选字节在冻结后、报告落盘前被改且未补报｜最小改法：执行席补报该 spec 的改动内容并重算 §0 全表＋MANIFEST，主控确认后重送（本轮其余 24 件哈希不变，可增量重冻）。
2. **报告 §2 落点行号漂移**｜`artifacts/B03/m05-build-report.md` §2 之 seq 10（356→364）、66（410→418）、119（cssVars 260→262）、127（608-616/600-604→629-638/621-625）、465（507→515）、500（287-295→289-296）｜行号不落在真实承载代码，收口回填时按 §2 照抄会产生错账｜最小改法：对照重冻候选逐行重算 §2「落点」列。
3. **token 无出处色值未标 [选择]**｜`src/web/shell/tokens.json:36,38`（`#3A2320`、`#22314A`）｜`#22314A` 全仓/ledger/原件 0 命中；`#3A2320` 作行底色无规则原文；规则原文（ledger:426）明写深色底「具体背景色…仍为后续待决」——实施者自定值且未按 AGENTS §4.4 标 [选择]（理由＋替代方案），未标的 [选择] 视为越权；派单 A.1「查不到出处的一律阻断」｜最小改法：补 [选择] 登记（或回 grill 取裁定值）并同步报告 §3。
4. **报告 §3 token 表漏登本轮实际变更值**｜`tokens.json:4-5,9,13-14,18`｜本轮 diff 实际把 `primary #1976D2→#1a73e8`、新增 `accent #c2e7ff/#FF80AB`、dark `primary #BA68C8`、`text #000000→#000000de`，§3 只以「Vuetify 默认值…本批未扩散」一句带过，与 diff 相悖｜最小改法：§3 补 5 行逐值给出处（前 4 者原件 66 行实文已核命中；`#000000de` 为 Vuetify 2 默认文字色，须按缺口登记）。
5. **composition 保护声称与实现不符**｜`src/web/artist-panel/PanelHeader.vue:99-101`｜报告 §1.1 称「enter 提交＋composition 保护」，实际 `composing` 只用于防头部收起（:94-96），`submit()` 无 isComposing 判定，IME 组合中回车可误提交；无任何用例覆盖｜最小改法：主控裁决——规则原文有要求则 `submit()` 加 `if (this.composing) return;`（一行）＋补用例；无要求则改报告表述，不得留虚 claim。
6. **ERROR_STATES 双份表示**｜`src/web/artist-panel/ArtistRow.vue:83` 与 `RowStatus.vue:37`｜同一「错误类任务状态集合」业务事实两处定义，B04 新增错误态须双改，违反第 5 项「同一事实不得在多处重复表示」｜最小改法：单一出处（RowStatus 导出或 shell 常量），两处引用；净减行数。

## §4 观察项（不阻断）

- O1 store.panelScroll（会话恢复）与 ArtistPanel.data.scrollTop（渲染缓存）双处存有滚动位，语义不同且 :328 已有注释；建议保持现状但一审 r2 复核无漂移路径。
- O2 本轮把已登记缺口 `#1976D2` 替换为原件值 `#1a73e8/#c2e7ff/#BA68C8/#FF80AB`——方向正确（收敛缺口），但属「另案修正」性质的视觉变更，报告未申报该动机，主控应确认这正是 AGENTS §0 所指的修正通道。
- O3 实现性数值未入 tokens：PanelHeader `max-height:200px`（收起动画夹持）、FastScroll tooltip `margin:14/24`、`otherSources` 上限 16（已标 [选择]）。
- O4 `appliedTerm`（生效词）与 `panelSearch`（输入词）语义相近，靠 `setPanelSearch/restoreSearch` 维持一致；185/189 用例已覆盖互斥与恢复。
- O5 `src/server/main.js` mtime 19:26:54 落在 M5 窗口内但与 B02 并行席位编辑窗口重叠，无法归因；请主控向 B02 席位核实该时刻改动内容（egress/m7-negatives 全绿，暂无守卫破口证据）。
- O6 `npm test` 计数 544/543/0/1（报告 536/535）——并行席位持续新增平台域用例，非 M5 范围；0 失败。
- O7 seq 10 输出声称「POST /api/identify 单次」无对应次数断言用例（代码层 `.then` 链结构上单次）；行内模式右键菜单以 `.source-buttons` 容器绝对定位，M5 无其视觉位置用例（M3 语义沿用）。
- O8 派单 A.4 提及「双击标题栏」：M5 的 51 条账与 6 spec 均无此行为（实现/用例/规则行三无）；未见规则原文要求，登记为待主控确认项而非缺口。

## §5 五项表态

1. **功能完整**——**有条件成立**：51 条落点除 6 处行号漂移外逐条在源码与用例中可回查，36 例真实断言、`npm test` 0 fail、build 与报告一致；但 §0 冻结失效（阻断 1）使「候选即报告所述对象」不成立，且勾选表未勾（本批不收口，属主控职责）。
2. **模块化**——**成立**：组件经 props/store/routes 单向取用，领域读模型可脱 UI 测试（query.js 单测不依赖 .vue）。
3. **禁止补丁套补丁**——**成立**：`sourceLabels/openTarget/panelPopover/tokens/exceptionIds` 各一处权威实现；两处测试口径改动经查为语义收窄/登记式扩充，非放宽（D12）；无新建补丁文件。
4. **禁止给不存在的东西加判定**——**成立**：未注册目标返回 null＋如实提示；无空浮层、无预置成功态、无未来 props；B04 接缝字段只在真实响应上注入验证渲染侧，不冒充产出。
5. **必须留下良好的修改空间**——**不成立（一处）**：`ERROR_STATES` 双份表示（阻断 6）；其余单一表示核对通过。

---

**FINAL: FAIL / 6**

阻断 1（§0 重冻）＋2（§2 行号）为报告层，整改成本低；3（无出处色值）、5（composition 虚 claim）、6（双份表示）为候选层小改。整改后按同一审核席位续审 r2（候选字节变更不换席）。O5（server main.js 归因）请主控在整改派单前向 B02 席位一并核实。