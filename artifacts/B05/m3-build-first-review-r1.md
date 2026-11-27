M3_BUILD_FIRST_REVIEW: FAIL/1

# B05 M3 施工一审 r1（全量，只读）

- 审核对象：`artifacts/B05/m3-build-report.md`（14725 B）
- 施工指令：`artifacts/B05/m3-plan.md`（77083 B，SHA256 `dcf63d4eb5cd047d6d77bcbd3aef6e480abdf4d018fbf5bf6ba8ea9693a8fc81`）
- 判据来源：`D:\tmp\b05-m3-obligations.md`（41 条逐句原文）
- 审核方式：41 条 seq 逐条开文件核位置、逐条核证据、逐条对义务原文；gate 实跑；关键行为实测复现（不改任何产品代码/方案/报告）

## 1. 材料与 gate 核验

| 项 | 实测 | 与报告一致性 |
|---|---|---|
| 方案 SHA256 | `dcf63d4eb5cd047d6d77bcbd3aef6e480abdf4d018fbf5bf6ba8ea9693a8fc81` | 与报告首段 `dcf63d4e…93a8fc81` 一致，可开审 |
| 方案字节 | 77083 B | 一致 |
| `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | `tests 877 / pass 876 / fail 0 / skipped 1` | 与报告 §5 逐字一致 |
| `npx playwright test tests/e2e/shell/page-input.spec.js` | 8 passed (11.0s) | 一致 |
| `npx playwright test tests/e2e/shell/topbar.spec.js tests/e2e/shell/theme.spec.js` | 11 passed (9.6s) | 一致 |
| `npx playwright test tests/e2e/artist-panel/selection.spec.js tests/e2e/account-buttons-states.spec.js` | 10 passed (13.0s) | 一致 |
| 单文件 >20000 B（`src`+`tests`，代码后缀） | `COUNT=0` | 一致 |
| `verify-batch-plan` / `verify-schedule` / `verify-batch-table B05` / `verify-readers` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B05` / `PASS ZERO-READER keys=929`（`ZERO_READER 0 / TEST_ONLY 88`） | 一致 |

> 全量 `npx playwright test`（报告称 306 passed）本轮未整包复跑，只复跑与本批判定直接相关的三个子集（29 例，全绿）。

## 2. 阻断项（1）

### B-01 · seq 114「页码框同步显示真实最后页页码」在「夹取后仍等于当前页」时不成立

- **义务原文（seq 114）**：「输入的正整数页码若大于当前视图实际已确认的最终页数，应自动将最终目标解析为最后一页，并在最后一页准备好时自动跳转过去，页码框同步显示真实最后页页码；不弹出要求手动重输的页码错误。」
- **实现位置**：`src/web/shell/PageInput.vue:43-49`（草稿回写只挂在 `wf.page` 变化上）、`src/web/shell/PageInput.vue:60-62`（聚焦时 `display` 恒取 `draft`）。
- **成因**：`commit` 成功后若服务端夹取结果与当前页相同，`setWaterfallView` 写入同值，`wf.page` watcher 不触发（Vue 对同值不回调），`mine` 由 `wf.seekRequest` watcher 置 false 但 `draft` 不回写；此时 `seekRequest` 已清空（无「正在准备」标记），输入框却仍显示用户提交的大数。
- **实测复现（只读脚本，未改任何文件）**：

```
jump 1->2 (page changed)                                | page: 第 2 页 | input: "2"        | pending: 0
at page 2 submit 99999999 (clamped to 3, page changed)  | page: 第 3 页 | input: "3"        | pending: 0
at page 3 submit 99999999 (clamped to same page)        | page: 第 3 页 | input: "99999999" | pending: 0
```

  失焦后才恢复为 `"3"`（`PageInput.vue:75-79`）。
- **证据缺口**：`tests/e2e/shell/page-input.spec.js:123-126` 对该场景只断言「无格式错误 + 仍停第 3 页」，未断言输入框取值，故现有证据不能覆盖该义务句。
- **判据**：最高要求 1（本批负责的规则须落地且有可运行证据）。同一条 seq 的其余子句（等待期草稿不改写、pending 文案、8/16 位不判非法、空视图不请求）均已落地并有证据。
- **修复方向（不代写）**：把草稿回写条件从「页码变化」改为「本次意图提交成功」——例如在 `seekRequest` 清空且 `mine === true` 时把 `draft` 回写为 `wf.page`；并在 seq 114 用例补「夹取到当前页」的输入框取值断言。

## 3. 逐 seq 判定（41 条，无抽样）

| seq | 报告位置核对（实际文件:行） | 证据核对（实跑/实读） | 判定 |
|---|---|---|---|
| 85 | `shell/hotkeys.js:5-149` ✓、`shell/main.js:38-40` ✓（`await initBindings()` 在根实例前）、`artist-panel/panel-selection.js:6-33` ✓、`PanelList.vue:123-149` ✓、`ArtistRow.vue:129` ✓、`SettingsDialog.vue:93` ✓ | `selection.spec.js` 7 例全绿（实跑）；`hotkeys.test.js` 5 例、`panel-selection.test.js` 3 例覆盖默认表/作用域/载入/保存/冲突/范围/批量写 | 通过 |
| 106 | `TopBar.vue:4-33,89-95` ✓、`:202-208` ✓、`scroll-visibility.js:13-96` ✓、`store.js` `shell.topbarHidden` ✓ | `topbar.spec.js`「106/991」实跑通过：下滚 `sv-hidden` 且 `y<0`、上滑恢复、回顶恢复、聚焦页码框不收起、页码不变 | 通过（O-06） |
| 107 | `TopBar.vue:146-178`（报告 146-181，尾部越界 3 行）、`theme-state.js:41` ✓、`theme.js:31-42` ✓ | 「107/992」实跑通过：无语言入口、全屏失败/退出如实跟随 `document.fullscreenElement` | 通过 |
| 108 | `topbar-model.js:4-14` ✓、三区组件 ✓ | 「108/110/458/993/995」实跑通过：`header.v-toolbar` 恰 1、七项 testid 全序、无抽屉、严格/宽松仍在右下 | 通过 |
| 109 | `lifecycle/routes.js:22-57`（报告 22-70，越界 13 行）、`http.js:88-141` ✓、`exit-flow.js:34-56` ✓ | `lifecycle.test.js` 3 例（finish 后 exit 0／503 且 ≥2900ms、health 仍 200／409）、`exit-flow.test.js` 3 例、`panel-stream.test.js` 2 例、`http.test.js` inflight 用例均随 gate 通过 | 通过（O-08） |
| 110 | `TopBar.vue:17-26`（报告 14-23）、`TopBarInfo.vue:3-7` ✓ | 同 108 用例（`topbar-info` 可见、七项集中） | 通过 |
| 111 | `PageInput.vue:105-118` ✓、`WaterfallPage.vue:205-265` ✓ | 「111/996」「111/114」实跑通过：不改筛选、两页不相交、在途提交不丢、连发只落最新 | 通过 |
| 112 | `WaterfallPage.vue:92-102`（报告 91-104）✓ | 「112/113/997/998」实跑通过：页 2 集合＝`workIds[40..79]`、两页不相交 | 通过 |
| 113 | `WaterfallPage.vue:26-33`（报告 26-30）✓、`store.js:267-278`（报告 267-279）✓ | 同上：末页 5 张、末页无加载更多、`/ 3 页` | 通过 |
| **114** | `PageInput.vue:105-128` ✓、`WaterfallPage.vue:240-255` ✓ | 「114/999」「114 空结果」实跑通过，但「夹取到当前页」时页码框不回写（见 **B-01**） | **阻断 B-01** |
| 115 | 冻结契约由 M2 路径承接；本批零新增提示代码（`grep 有内容更新` 0 命中、`grep setInterval src/web` 仅既有 `ConnectionBanner`） | 承接用例 `tests/integration/waterfall/routes.test.js:96`、`view.test.js:166`、`tests/e2e/waterfall/waterfall.spec.js:287` 均存在且为真实断言（stale 409／version+1／刷新失败保旧页） | 通过（见 §7） |
| 116 | `PageInput.vue:91-128` ✓ | 「116/1001」实跑通过：↑/↓、←/→ 只移光标、首页不造第 0 页、IME/repeat 零请求 | 通过（O-10） |
| 117 | `page-input-model.js:10-23`（报告 10-40，文件仅 23 行）、`PageInput.vue:110-118` ✓ | 「117/1002」实跑通过（`1e3`/`1,000`/`第12页`/`1 2` 全拒、`000003`→3、17 位不报格式错误）；`page-input-model.test.js` 5 例覆盖白名单/前导零/安全整数边界 | 通过 |
| 118 | `PageInput.vue:75-90`（报告 74-90）✓、`WaterfallPage.vue:240-255` ✓ | 「118/1003」实跑通过：Esc 只丢草稿、不弹退出确认、失焦恢复、编辑期滚动不失焦、零请求 | 通过（O-09） |
| 128 | `theme-state.js:15-45` ✓、`theme.js:31-42` ✓、`ArtistPanel.vue:184-198`、`SourceManagerModal.vue:96`、`LogsModal.vue:47`、`SourceButtons.vue:121-138` 均读 `$vuetify.theme.dark`；`tokens.json` 明暗色板 ✓ | `theme.spec.js` 3 例实跑通过（顶栏/侧栏/来源管理/日志同色、重载仍暗、暗色无亮色块）；`theme-state.test.js` 4 例；`account-buttons-visual.spec.js:163,223` 已由 fixme 恢复为 test 且实跑通过 | 通过（O-07） |
| 130 | `TopBar.vue:155-157` ✓、`topbar-model.js:8` ✓ | 「130/1014」实跑通过：`#/dashboard`、零抓取请求、四页签仍在内容区 | 通过 |
| 456 | `topbar-model.js:7-8` ✓、`TopBar.vue:148` ✓ | 「456」实跑通过：下载与 S04 相邻（index 差 1）、点击如实提示 `@B06`、hash 不变 | 通过 |
| 457 | `TopBarActions.vue:126-180`（报告 126-172）✓ | 「457/459/460/462」实跑通过：七项 `offsetTop` 唯一、仅快捷区横滚、整页不横滚、无「更多」 | 通过 |
| 458 | `topbar-model.js:4-14` ✓、`TopBar.vue:146-154` ✓ | 「108/110/458」「456」实跑通过 | 通过 |
| 459 | `TopBarActions.vue:16-27,156-171` ✓（`pointer-events:none`、取 `--tb-bg`） | 同 457 用例：两端渐隐按真实位置出现/消失；单测「459」 | 通过 |
| 460 | `TopBarActions.vue:98-115` ✓（150ms 防抖 + `prefers-reduced-motion`） | 同 457 用例：吸附落点 ∈ 按钮边界 ∪ 可滚上限；单测「460」 | 通过 |
| 461 | `SourceButtons.vue:287-289`（仅 `--normal:hover`）✓ | `account-buttons-states.spec.js`「461」实跑通过：尺寸/位置/边框不变、不打开主页、离开恢复 | 通过 |
| 462 | `TopBarActions.vue:56-61,116-121` ✓、`TopBar.vue:115-122` ✓ | 单测「462」覆盖 `reveal`；e2e 的「离开→回来」用整页 `goto`（`topbar.spec.js:154`），重载后必为 0，不能证明组件内重进入（O-05） | 通过（O-04/O-05） |
| 463 | `SourceButtons.vue:290-292` ✓ | 「463」实跑通过：亮度更低、布局不位移、松开恢复、无自动确认 | 通过 |
| 464 | `SourceButtons.vue` 无 selected 字段/样式；故障/待确认走内联底色 ✓ | 「464」实跑通过：无持续选中态、故障色不被悬停覆盖 | 通过 |
| 521 | `shell/main.js:38-40` ✓（先 `loadTheme()` 再建根实例）、`theme-state.js:15-25` ✓ | `theme.spec.js`「521」实跑通过：已有深色冷启动、无向导、设置面无主题/语言第二入口；`theme-state.test.js`「521」 | 通过 |
| 991—1003、1012、1014（15 行索引） | 判据回对应主 seq（方案 §6 末段） | 对应主 seq 均已核（991→106、992→107、993→108/458、994→109、995→110、996→111、997→112、998→113、999→114、1000→115、1001→116、1002→117、1003→118、1012→128、1014→130） | 通过（999 随 B-01 阻断） |

统计：41 条＝**1 阻断（114）**、40 通过（其中 9 条带观察项）。

## 4. 五项表态（对实际代码）

1. **功能完整：不成立**。40 条有可运行证据且本轮复核通过；seq 114 的「页码框同步显示真实最后页页码」在夹取到当前页时不成立（B-01），且该场景无用例覆盖。
2. **模块化：成立**。产品代码零新增 `extends`（全仓仅存量 `src/server/library/renamer.js:37`）；依赖经 `createRoutes(services, hooks)`、`createVuetify(mode)`、`panel-stream.stream(handlers)` 注入；跨模块只认导出面；新增模块级可变状态 `hotkeys.current`、`theme-state.mode/target`、`panel-stream.source/handlers`、`exit-flow.state` 均在方案 §2 状态表登记，`shell.topbarHidden` 落在既有豁免 `store.js`；单文件 `COUNT=0`。
3. **禁止补丁套补丁：成立**。`src/web/shell/AppBar.vue` 已删除，`grep -rn "shell/AppBar\|AppBar.vue" src tests tools` 0 命中；主题（`theme-state`）、SSE（`panel-stream`）、退出（`lifecycle/routes.js`）、跳页意图（`seekRequest` 单槽）各只有一个权威实现；`!important` 仅用于覆盖 v-app-bar 行内 `transform`，报告 §3 已声明，未另建第二套显隐。
4. **禁止给不存在的东西加判定：基本成立，留观察**。`verify-readers` `ZERO_READER 0`；`resolveKey` 只认 `list`/`pageInput`，preview 不解析；`selectAll`/`toggleId`/`getTheme` 未出现。`topbar-model.js:51-55` 的 `enter`/`render` 分支无产品调用方（仅单测），列 O-04，不单独阻断（纯函数契约由方案 §5.1 定义）。
5. **留下修改空间：成立**。七项顺序、解析规则、溢出/吸附/重置判定、选择集合分别集中在 `topbar-model.js`、`page-input-model.js`、`panel-selection.js`；换键位只动 `hotkeys.js` 表与 `SettingsDialog` 的 `ROWS`。

## 5. 观察项（不阻断，共 14）

| 编号 | 观察 | 判据出处 |
|---|---|---|
| O-01 | 报告 §1 计数与自身清单不符：标「新建（17）」实列 15 个；标「增量（14）」实列 16 个。§3 称状态「已在方案 §3 登记」，实际登记在 §2 状态表 | 报告表述瑕疵 |
| O-02 | 报告行号区间多处越界：`lifecycle/routes.js:22-70`（文件 57 行）、`page-input-model.js:10-40`（23 行）、`TopBar.vue:146-181`（178 行）。指向的函数/区块均真实存在，仅区间不准 | 位置声明精度 |
| O-03 | `store.js:285-287` 新增 `getShell()`，与方案 §2「不设 getShell()」相反；现有 1 个调用方（`TopBar.vue:87`），报告未声明该偏差 | 方案一致性 |
| O-04 | `topbar-model.js:51-55` 的 `enter`/`render` 分支无产品调用方；seq 462 的「路由重进入」由 `TopBar.vue:117-121` 直接调 `resetScrollToStart()`，与模型 `enter` 构成同一事实两处表示 | 最高要求 4/5（新代码） |
| O-05 | seq 462 e2e「离开→回来」用 `page.goto(env.baseUrl)`（`topbar.spec.js:154`）＝整页重载，`scrollLeft=0` 必然而非重置逻辑所致；「同界面普通渲染不重置」无断言 | 证据强度 |
| O-06 | seq 106 的「显隐不改路由/筛选/勾选/位置/后台任务」只断言了页码（`topbar.spec.js:94`）；其余项靠「只写 class＋`shell.topbarHidden`」结构性成立，未逐项断言（方案 §6 要求逐项各一条） | 证据覆盖 |
| O-07 | seq 128 义务句含「F13 提醒」面，M3 无该宿主（F13 归 `@B08`），方案 §7.1 `depends` 表未登记该子句 | 归属登记 |
| O-08 | `ExitConfirmDialog.vue` 未接 Esc 关闭；义务句把「Esc/关闭确认框」列为关闭路径之一（「不应结束应用」本身成立） | 功能完整（弱） |
| O-09 | 侧栏开启时在页码框按 Esc 会同时关闭侧栏（`ArtistPanel.vue:248` 的 window `keydown` + `PageInput.vue:85` 不 `stopPropagation`）；方案 §5.2 明令不得 `stopPropagation`，属方案取舍，建议终局评估 | 最高要求 5 |
| O-10 | seq 116「零结果没有可跳页时明确不可操作」：空视图按 ↑/↓ 静默无反馈（`PageInput.vue:120-128`），仅 Enter 路径有「当前筛选无结果」提示 | 功能完整（弱） |
| O-11 | `tests/unit/web/exit-flow.test.js:51` 新增 `class CountingSource extends FakeEventSource`（测试夹具，非产品路径）；按「新代码不得新增 extends」字面属新代码，二审可决定是否升级 | 最高要求 2（字面） |
| O-12 | `tests/e2e/artist-panel/selection.spec.js:147,150` 遗留 `console.log('PROBE-…')` 调试输出（实跑可见） | 测试卫生 |
| O-13 | `tests/e2e/dashboard/logs-modal.spec.js:31` 用例名仍为「顶栏『日志』按钮打开…」，实际入口已迁「设置 → 日志」 | 措辞 |
| O-14 | 报告 §1 增量清单含 `src/web/shell/routes.js`，其工作区差异为 B04 的 `#/dashboard`/任务深链路由（供 seq 130 依赖），非本批新增改动 | 归属表述 |

## 6. 报告 §6「4 处既有用例口径适配」逐条判定

| 用例 | 判定面是否不变 | 结论 |
|---|---|---|
| `artist-panel/fast-scroll.spec.js:145-193` | 不变。`FastScroll.vue:109-113` 的四个 window 监听正是 `onDragMove/onDragEnd`，`bound onDrag*` 过滤器恰好覆盖原判定对象；收窄只因 `TopBar.vue:124-126` 新增常驻 `pointerup/pointercancel` | 接受 |
| `dashboard/dashboard-shell.spec.js:126-154` | seq 254 判定面（四内页签不进顶栏）保留：`端口监控/抓取任务/运行状态` 仍断言缺席。「日志/仪表盘」由「含」改「不含」属入口迁移，存在性由 `topbar.spec.js:216`（设置面 `logs-toggle`）与 `dashboard-toggle` 用例承接 | 接受 |
| `waterfall/waterfall.spec.js:50-51` | 不变。原口径「全页无 input」在页码框落地后必假；收窄到 `[data-testid="waterfall-page"]` 内仍精确表达「瀑布流本体无搜索输入」 | 接受 |
| `account-buttons-visual.spec.js:163-177,223-240` | 不变。断言（两主色、2px 边框、暗底亮度）逐条保留，仅触发面由退役的 `theme-toggle` 改为 `topbar-theme` 并补 `openPanel`（按钮居侧栏行内） | 接受 |

## 7. 负向边界核对

- **seq 115/122-b**：`grep -rn "有内容更新\|内容更新" src tests` 0 命中；`grep -rn "setInterval" src/web` 仅既有 `platform/ConnectionBanner.vue:21`。施工确实未实现提示机制，属用户 2026-11-16 豁免（方案 §5.2 `P:L241—243`），**不作为缺陷**。
- **SSE 唯一性**：`grep -rn "new EventSource" src` 仅 `panel-stream.js:15`（另一命中为注释）。
- **AppBar**：文件不存在，`src tests tools` 0 引用。
- **未读禁用源**：本轮只读 `src/`、`tests/`、`artifacts/B05/`、`tools/` 校验器与 `D:\tmp` 义务表；未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链；未连生产实例。

## 8. 结论与复验建议

- **M3_BUILD_FIRST_REVIEW: FAIL/1**。唯一阻断为 **B-01（seq 114 夹取到当前页时页码框不回写）**，属可复现的功能缺漏；其余 40 条 seq 的位置、语义与可运行证据经逐条核对成立，gate 全绿。
- 复验建议：修复后补一条「已在末页提交超大页码 → 输入框显示真实末页」的断言（`page-input.spec.js` seq 114 用例内），并按 §5 增量链复跑；O-01—O-14 可在 M4 前批量处理，不阻断本轮。
