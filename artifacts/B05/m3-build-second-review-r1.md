M3_BUILD_SECOND_REVIEW: PASS/17

# B05 M3 施工二审 r1（全量，只读）

## 1. 审核对象与材料

- 方案：`artifacts/B05/m3-plan.md`，实测 77083 B，SHA256 `DCF63D4EB5CD047D6D77BCBD3AEF6E480ABDF4D018FBF5BF6BA8EA9693A8FC81`，与派单前缀 `DCF63D4EB5CD047D` 一致，开审。
- 义务表：`D:/tmp/b05-m3-obligations.md`，41 条 seq 逐句原文；逐条回读，不以一审结论替代原件判定。
- 施工报告：`artifacts/B05/m3-build-report.md`。
- 整改报告：`artifacts/B05/m3-build-remediation-r1.md`。
- 一审材料：`artifacts/B05/m3-build-first-review-r1.md`、`artifacts/B05/m3-build-first-review-r2.md`。
- 本轮未改产品代码、方案或既有报告；唯一新增产物为本报告。

## 2. 结论摘要

41 条 seq 全量复核：无阻断，B-01 已闭合；17 个观察保留，不影响本批第一段收口。方案 SHA、源码位置、测试用例、B-01 红→绿证据和 gate 均可对上当前工作区。

本轮 Playwright 不重复启动：`tests/e2e/fixtures/proof.js` 的自动 fixture 会向 `artifacts/B03/screenshots/` 写文件，和本轮“只读运行、不改文件”边界冲突。二审采用整改 r2 已记录的改后实跑 `page-input.spec.js` 8 passed，并重新核对当前 `PageInput.vue`/spec 哈希及 `dist/web` 构建时序；源码与测试字节均与 r2 声明一致，当前 `dist/web/index.html`（21:30:45）晚于改后源码（21:30:29），不存在以陈旧 bundle 代替当前源码的证据。

## 3. 41 条 seq 全量逐条结论

状态列只使用“通过 / 带观察 / 阻断”；“通过（依赖子段）”表示本批施工子段已有证据，未交付子段由方案 §7.1 的 `depends` 归属，不把依赖段冒报为已实现。

| seq | 状态 | 当前实现位置与可运行证据 | 独立核对结论 |
|---:|---|---|---|
| 85 | 通过（依赖子段） | `src/web/shell/hotkeys.js:5-149`、`src/web/main.js:38-42`、`src/web/artist-panel/panel-selection.js:6-33`、`PanelList.vue:123-149`、`ArtistRow.vue:129`；`tests/e2e/artist-panel/selection.spec.js` 7 例，`tests/unit/web/hotkeys.test.js` 5 例，`panel-selection.test.js` 3 例 | 侧栏 Ctrl+A/Shift/Ctrl/Space、改键、启动竞态、瀑布流不多选均有真实用例；预览键仅登记，实际消费归 `@B05/M4`，未伪报。 |
| 106 | 通过（带 O-06） | `src/web/shell/TopBar.vue:4-33,89-95,202-208`、`scroll-visibility.js:13-96`、`store.js:shell.topbarHidden`；`tests/e2e/shell/topbar.spec.js`「106/991 滚动显隐…」 | 下滚收起、上滑/回顶恢复、聚焦页码框不收起、页码保持；结构上只改显隐位，未改路由/视图写面。 |
| 107 | 通过 | `TopBar.vue:146-178`、`theme-state.js:15-45`、`theme.js:31-42`；`topbar.spec.js`「107/992…」、`theme.spec.js`「128/1012…」「521…」 | 七项中保留主题/整页全屏、无语言入口；fullscreenchange/fullscreenerror 与实际 `document.fullscreenElement` 同源，拒绝路径如实提示。 |
| 108 | 通过（依赖子段） | `src/web/shell/topbar-model.js:4-14`、`TopBarInfo.vue`、`TopBarActions.vue`、`SettingsDialog.vue`；`topbar.spec.js`「108/110/458/993/995…」 | 右侧七项全序、单条顶栏、严格/宽松仍在右下角；下载目标面按方案登记归 `@B06`，本批只验入口渲染与不误动作。 |
| 109 | 通过（依赖子段，带 O-08） | `src/server/lifecycle/routes.js:22-57`、`src/server/http.js:88-141`、`src/web/shell/exit-flow.js:34-56`、`panel-stream.js`；`tests/integration/server/lifecycle.test.js` 3 例、`exit-flow.test.js` 3 例、`panel-stream.test.js` 2 例、`http.test.js` inflight | 防重入、关 SSE、排空、超时 503、成功后 finish 退出、失败重开均成立；下载任务检查点归 `@B06`，不虚报。 |
| 110 | 通过 | `src/web/shell/TopBar.vue:14-23`、`TopBarInfo.vue:3-7`；同 seq 108/110/458 用例 | 左页面信息、右七项集中于单条顶栏，无独立左主导航。 |
| 111 | 通过 | `src/web/shell/PageInput.vue:105-118`、`src/web/waterfall/WaterfallPage.vue:205-266`；`tests/e2e/shell/page-input.spec.js`「111/996…」「111/114…」 | 只写 `seekRequest`；加载更多在途时保留最新意图，2→3 连发的迟到响应不提交。 |
| 112 | 通过 | `WaterfallPage.vue:91-104`、服务端分页既有实现；`page-input.spec.js`「112/113/997/998…」 | 当前筛选稳定序列按逻辑页映射，页 2 为 `workIds[40..79]`，与页 1 不相交。 |
| 113 | 通过 | `WaterfallPage.vue:26-30,91-104`、`store.js:267-279`；同「112/113/997/998…」 | 40/40/5、末页不足正常显示、末页无加载更多；`applyView` 后 `pageCount` 使用协议确证值。 |
| 114 | 通过 | `PageInput.vue:48-53,105-128`、`WaterfallPage.vue:240-265`；`page-input.spec.js`「114/999…」与「114 空结果…」 | B-01 已闭合：同值夹取也在 seek 槽清空时回写真实页；等待期保持草稿、pending 文案、空视图零请求均成立。详见 §4。 |
| 115 | 通过（依赖子段；提示豁免） | `WaterfallPage.vue:205-231` 的版本隔离/原子提交；`tests/integration/waterfall/routes.test.js:96`、`view.test.js:166`、`tests/e2e/waterfall/waterfall.spec.js:287` | 122-a 冻结/刷新/失败保旧页/旧跳页失效由当前路径与 M2 用例承接；下载态/封面即时刷新归 `@B06`。122-b“有内容更新”提示按用户 2026-11-16 裁决豁免，施工中零实现正确，不判缺陷。 |
| 116 | 通过（带 O-10） | `PageInput.vue:91-128`、`hotkeys.js:135-149`；`page-input.spec.js`「116/1001…」 | 聚焦 ↑↓ 翻页、←→光标、首页不造第 0 页、IME/repeat 不发请求均成立；空视图 ↑ 的反馈弱，列观察，不足以阻断。 |
| 117 | 通过 | `src/web/shell/page-input-model.js:10-23`、`PageInput.vue:110-118`；`page-input.spec.js`「117/1002…」、`page-input-model.test.js` 5 例 | ASCII 数字白名单、非法整段拒绝、空串临时态、长前导零、overflow→安全整数夹末页均对上。 |
| 118 | 通过（带 O-09） | `PageInput.vue:74-90`、`WaterfallPage.vue:240-256`；`page-input.spec.js`「118/1003…」 | Esc/失焦恢复真实页、零请求、不触发 S12、滚动不造失焦成立；事件按方案选择不阻断既有全局关闭链，存在侧栏同时响应的边界观察。 |
| 128 | 通过（带 O-07） | `theme-state.js:15-45`、`theme.js:31-42`、`ArtistPanel.vue`、`SourceManagerModal.vue`、`LogsModal.vue`、`SourceButtons.vue`；`theme.spec.js` 3 例、`theme-state.test.js` 4 例、`account-buttons-visual.spec.js` 180/183 | 唯一主题持有者、冷启动/切换/重载暗色、侧栏/来源管理/日志同色及账号红紫主色均有证据；F13 宿主属于后续面，列观察。 |
| 130 | 通过 | `TopBar.vue:155-157`、`topbar-model.js:8`；`topbar.spec.js`「130/1014…」 | S04 顶栏直达、0 任务可进、点击只导航不触发抓取，四页签留在内容区。 |
| 456 | 通过（依赖子段） | `topbar-model.js:6-8`、`TopBar.vue:148`；`topbar.spec.js`「456…」 | 下载与 S04 相邻且中间无项；下载目标面依方案归 `@B06`，当前未建面时如实提示。 |
| 457 | 通过 | `TopBarActions.vue:126-180`；`topbar.spec.js`「457/459/460/462…」 | 窄屏单行、仅右操作区横滚、正文不横滚、无“更多”。 |
| 458 | 通过（依赖子段） | `topbar-model.js:4-14`、`TopBar.vue:146-154`；`topbar.spec.js`「108/110/458…」「456…」 | 七项顺序和各自动作入口成立；下载目标面按 `@B06` 处理，S04 四页签不上顶栏。 |
| 459 | 通过 | `TopBarActions.vue:16-27,156-171`、`topbar-model.js:17-27`；同「457/459/460/462…」、`topbar-model.test.js`「459…」 | 渐隐仅在真实溢出边缘出现，到端消失，不占位/不挡点击，随主题取值。 |
| 460 | 通过 | `TopBarActions.vue:98-114`、`topbar-model.js:30-47`；同 e2e、`topbar-model.test.js`「460…」 | 用户结束滚动后吸附按钮边界，两端可达，150ms/减动态路径与业务等待分离。 |
| 461 | 通过（依赖子段） | `SourceButtons.vue:287-292`；`tests/e2e/account-buttons-states.spec.js`「461…」 | 正常来源按钮悬停轻高亮、尺寸/位置/边框不变、不打开主页均成立；真实主页链接子段按方案归 `@B12`。 |
| 462 | 通过（带 O-04/O-05） | `TopBarActions.vue:56-60,116-121`、`TopBar.vue:111-117`、`topbar-model.js:42-55`；`topbar.spec.js`「457/…/462…」、`topbar-model.test.js`「462…」 | `reveal`/路由回首位与普通渲染不重置的纯谓词成立；现有 e2e 的“回来”以整页 reload 证明力较弱，列观察。 |
| 463 | 通过（依赖子段） | `SourceButtons.vue:290-292`；`account-buttons-states.spec.js`「463…」 | 按住背景再深一档、松开恢复、不位移/不自动确认成立；主页链接子段按方案归 `@B12`。 |
| 464 | 通过 | `SourceButtons.vue`（无 `selected` 字段/样式，故障/待确认底色优先）；`account-buttons-states.spec.js`「464…」 | 不产生来源主页按钮持续选中态，故障红/紫状态保留。 |
| 521 | 通过 | `src/web/main.js:38-42`、`theme-state.js:15-25`；`theme.spec.js`「521…」、`theme-state.test.js`「521」 | 无偏好亮色、已有深色不覆盖、无首启向导/语言入口；暗色面无亮色块。 |
| 991 | 通过 | 归 `seq 106`；`TopBar.vue:4-33,89-95`、`scroll-visibility.js:13-96`；`topbar.spec.js`「106/991…」 | `decision_ref=G-CAND-113`，不另造实现/断言。 |
| 992 | 通过 | 归 `seq 107`；`TopBar.vue:146-181`、`theme-state.js:15-45`；`topbar.spec.js`「107/992…」 | `decision_ref=G-CAND-114`，不另造实现/断言。 |
| 993 | 通过 | 归 `seq 108/458`；`topbar-model.js:4-14`、`TopBarActions.vue`；`topbar.spec.js`「108/110/458/993/995…」 | `decision_ref=G-CAND-115`，六项有效功能由七项全序承接。 |
| 994 | 通过 | 归 `seq 109`；`lifecycle/routes.js:22-57`、`exit-flow.js:34-56`；`topbar.spec.js`「109/994…」 | `decision_ref=G-CAND-116`，安全退出链不另实现。 |
| 995 | 通过 | 归 `seq 110`；`TopBarInfo.vue:3-7`、`TopBarActions.vue`；`topbar.spec.js`「108/110/458/993/995…」 | `decision_ref=G-CAND-117`，左信息/右七项结构已核。 |
| 996 | 通过 | 归 `seq 111`；`PageInput.vue:105-118`、`WaterfallPage.vue:205-266`；`page-input.spec.js`「111/996…」 | `decision_ref=G-CAND-118`，输入与跳转能力由主 seq 承接。 |
| 997 | 通过 | 归 `seq 112`；`WaterfallPage.vue:91-104`；`page-input.spec.js`「112/113/997/998…」 | `decision_ref=G-CAND-119`，当前筛选逻辑分页由主 seq 承接。 |
| 998 | 通过 | 归 `seq 113`；`WaterfallPage.vue:26-30`、`store.js:267-279`；`page-input.spec.js`「112/113/997/998…」 | `decision_ref=G-CAND-120`，固定 40/末页语义由主 seq 承接。 |
| 999 | 通过 | 归 `seq 114`；`PageInput.vue:48-53,105-128`、`WaterfallPage.vue:240-265`；`page-input.spec.js`「114/999…」 | `decision_ref=G-CAND-121`，B-01 修复后同值夹取也回写。 |
| 1000 | 通过（提示豁免） | 归 `seq 115`；M2 冻结/刷新用例与 `WaterfallPage.vue:205-231` | `decision_ref=G-CAND-122`；122-b 提示机制按裁决不适用。 |
| 1001 | 通过 | 归 `seq 116`；`PageInput.vue:91-128`；`page-input.spec.js`「116/1001…」 | `decision_ref=G-CAND-123`，方向键作用域由主 seq 承接。 |
| 1002 | 通过 | 归 `seq 117`；`page-input-model.js:10-23`；`page-input.spec.js`「117/1002…」 | `decision_ref=G-CAND-124`，输入边界由主 seq 承接。 |
| 1003 | 通过 | 归 `seq 118`；`PageInput.vue:74-90`；`page-input.spec.js`「118/1003…」 | `decision_ref=G-CAND-125`，Esc/失焦由主 seq 承接。 |
| 1012 | 通过 | 归 `seq 128/521`；`theme-state.js:15-45`、`web/main.js:38-42`；`theme.spec.js`「128/1012…」「521…」 | `decision_ref=G-CAND-135`，主题恢复不另造入口。 |
| 1014 | 通过 | 归 `seq 130`；`TopBar.vue:155-157`、`topbar-model.js:8`；`topbar.spec.js`「130/1014…」 | `decision_ref=G-CAND-137`，S04 顶栏入口由主 seq 承接。 |

### 3.1 未交付子段与归属核对

- `seq 85` 预览键实际生效：`@B05/M4`。
- `seq 108/456/458` 下载目标面：`@B06`；`seq 109` 下载任务检查点：`@B06`。
- `seq 115` 卡片 `owned/present` 即时刷新、封面占位→就绪：`@B06`；122-b 提示机制是用户豁免，不是欠账。
- `seq 461/463` 来源主页真实链接：`@B12`。
- 这些指针均在 `artifacts/B05/m3-plan.md:425-436` §7.1 有登记；施工报告 §7 对部分指针未逐项复列属于记账表述观察，不构成功能阻断。其余 41 条没有未归属 seq。

## 4. B-01 专项复核：seq 114

### 4.1 当前代码

- `src/web/shell/PageInput.vue:48-53` 只有 `'wf.seekRequest'(req)` watcher：`req !== null` 时不改草稿；清槽且 `mine` 为真时把 `draft` 写为 `String(this.wf.page)`，随后 `mine=false`。
- 旧的 `'wf.page'` watcher 已不存在；当前 `watch:` 块只有上述一个回写点。不是旧逻辑与新逻辑并存。
- 成功链在 `src/web/waterfall/WaterfallPage.vue:258-265`：`commit(seq,payload)` 先校验当前 seq，再 `applyView(payload)`，最后 `clearIntent(seq)`；`src/web/shell/store.js:267-278` 的 `clearSeekRequest()` 清槽。因此同值夹取也会触发清槽 watcher，回写服务端返回的真实 `wf.page`。
- 失败、空视图、版本失效路径也会清当前意图而保留已提交页；`PageInput.vue:74-90` 的失焦/Esc 只丢未提交草稿，不写/不清已提交跳页意图。没有发现 seq 114 所要求的失败/取消路径把大数或估算页留在输入框中的分支。

### 4.2 证据与红→绿

- 改后断言在 `tests/e2e/shell/page-input.spec.js:107-129`：先验证等待期仍显示 `99999999`，完成后显示 `3`；再次在已是第 3 页时提交 `9007199254740991`，不失焦直接断言输入框仍为 `3`。
- 当前源码尺寸 5557 B，当前 spec 11787 B；SHA256 前缀分别为 `0A2C65238A7B0DF8`、`0070B845DDF3C84B`，与 `m3-build-first-review-r2.md:14-16` 一致。
- `m3-build-first-review-r2.md:54-71` 记录了改后 8 passed，以及恢复旧 watcher 后同一 `114/999` 用例实际收到大数的红证；当前工作区已恢复改后哈希，未见红证残留。

**独立判定：B-01 闭合。**

## 5. Gate 复核（本轮实跑）

```text
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 877
ℹ pass 876
ℹ fail 0
ℹ skipped 1
NODE_EXIT=0

单文件体积（src/tests，代码后缀，>20000 B）
COUNT=0

node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05

node tools/verify-readers.mjs
PASS ZERO-READER keys=929
```

Gate 全绿。`verify-readers` 的 `TEST_ONLY` 条目不等于 ZERO-READER；本轮没有把测试夹具读点误判为产品公开面。

## 6. 五项逐条表态

| 最高要求 | 对实际代码的二审结论 |
|---|---|
| 1. 功能完整 | 成立（以 M3 施工边界计）：41 条均有位置与可运行证据；B-01 已闭合；未交付子段有 `@B05/M4`、`@B06`、`@B12` 归属；122-b 按用户裁决豁免。终局 536+19 行勾选尚未执行，不把本批 PASS 误报为终局验收。 |
| 2. 模块化 | 成立，保留 O-03/O-04/O-11 观察：新产品代码未新增 `extends`；`hotkeys.current`、`theme-state`、`panel-stream`、`exit-flow` 等持有者有登记；跨模块以导出面/事件/注入连接；本轮体积 `COUNT=0`。 |
| 3. 禁止补丁套补丁 | 成立：`AppBar.vue` 删除而非并存；主题、SSE、退出、跳页意图各有单一权威实现；B-01 删除旧 `wf.page` watcher，没有双写回退或兼容层。 |
| 4. 禁止给不存在的东西加判定、校验 | 成立，保留 O-04 观察：`verify-readers` 为 `ZERO-READER keys=929`；`resolveKey` 只开放有真实消费方的 `list/pageInput`，preview 只登记不解析；没有发现新增无调用方产品公开面导致的功能闸断。 |
| 5. 必须留下良好的修改空间 | 成立，保留 O-01/O-02/O-04/O-I1—I3 等观察：页码解析、七项顺序、选择集合、主题持有、退出链和跳页意图均集中；B-01 净收敛到一个回写 watcher；单个行为变更无需旁路多模块。 |

## 7. 观察清单（17，均不阻断）

以下观察逐条复核后一律维持观察，不升为功能阻断：

| 编号 | 独立判级与依据 |
|---|---|
| O-01 | `m3-build-report.md:11-14` 的“新建 17/增量 14”与实列数量不符；报告表述瑕疵，不改变实现。 |
| O-02 | 报告若干位置区间越过文件末行（如 `lifecycle/routes.js:22-70`、`page-input-model.js:10-40`、`TopBar.vue:146-181`），但指向函数实际存在；属锚点精度，不是位置虚假。 |
| O-03 | `src/web/shell/store.js:285-287` 有真实调用方 `TopBar.vue:87` 的 `getShell()`，但与方案“不设 getShell”不一致；是方案/报告一致性观察，不是无读者公开面或功能缺漏。 |
| O-04 | `topbar-model.js:51-55` 的 `enter/render` 分支只有单测调用，产品当前仅消费 `reveal`；纯函数契约仍有测试，未造成错误路径或 gate 红。 |
| O-05 | `topbar.spec.js:154` 的“离开→回来”使用整页 `goto`，不能单独证明组件内重进入；代码 `TopBar.vue:111-117` 与模型测试已覆盖判定，故降观察。 |
| O-06 | seq 106 e2e 明确断言页码保持，但未逐项断言路由、筛选、勾选、作品位置、后台状态；显隐实现只写 class/store 位，属于证据覆盖不足。 |
| O-07 | seq 128 的 F13 提醒宿主归 `@B08`，M3 没有该宿主，方案 §7.1 未单列此子句；不影响本批主题持有/渲染证据，记归属观察。 |
| O-08 | `ExitConfirmDialog.vue` 没有独立 Esc 关闭监听；现有路径不会因 Esc 结束应用，取消按钮/遮罩关闭与 S12 不成功链成立，故不升功能阻断。 |
| O-09 | `PageInput.vue:84-89` 不 stopPropagation，侧栏打开时 Esc 还可到 `ArtistPanel.vue:490-492`；这是方案明确保留既有全局关闭优先级的取舍，且没有传播成 S12，保留边界观察。 |
| O-10 | 空结果视图按 ArrowUp 会直接落在页码下界，不额外显示提示；空态本身已可见，ArrowDown/Enter 路径有“无可跳转页”提示，故为弱证据/交互观察。 |
| O-11 | `tests/unit/web/exit-flow.test.js:51` 有测试夹具 `CountingSource extends FakeEventSource`；产品新增代码未见 `extends`，按项目“新代码不得新增 extends”保留测试卫生观察。 |
| O-12 | `tests/e2e/artist-panel/selection.spec.js:147,150` 仍有 `PROBE-` 调试日志；不改变断言结果，属测试卫生。 |
| O-13 | 日志相关用例标题仍使用旧“顶栏日志按钮”措辞，实际入口为“设置→日志”；属用例命名，不是错误入口。 |
| O-14 | 施工报告 §1 把已有/B04 的 `src/web/shell/routes.js` 列入 M3 增量，但代码为 seq 130 所需既有路由承接；属归属表述。 |
| O-I1 | 整改报告没有把“e2e 静态托管 dist，红绿证前先 build”写成前置；本轮用当前源码/测试哈希和 dist mtime 复核，既有 r2 红→绿记录可用。 |
| O-I2 | `dist/web` 是未跟踪构建产物，不能作为源码差异集；本轮只以 `src/tests` 及当前构建时序判定。 |
| O-I3 | 等待期重新键入草稿时，seek 清槽回写会覆盖新草稿；这是既有收口优先级且非本次新增，未破坏 seq 114 的“成功后显示真实页”。 |

## 8. 终局结论

`M3_BUILD_SECOND_REVIEW: PASS/17`。

M3 施工满足批次收口第一段：

1. 41 条 seq 均有当前文件位置与可运行证据；依赖子段和用户豁免已单独标明。
2. `node --test` 0 fail、代码体积 COUNT=0、四个校验器均 PASS。
3. 未交付子段有 `@B05/M4`、`@B06`、`@B12` 归属；无未归属 seq。

因此 **B05 M3 施工可交批次收口**。本结论不执行也不替代 B00—B12 完工后的 536 G 行＋19 后发需求终局勾选、脚本扫缺口、一审和二审终局验收。
