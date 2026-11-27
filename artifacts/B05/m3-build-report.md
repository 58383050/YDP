# B05 M3 施工报告（方案 v30 · 41 条 seq）

- 施工指令：`artifacts/B05/m3-plan.md`（77083 B，实测 SHA256 `dcf63d4e…93a8fc81` 与派单一致后才动工；施工期间未改该文件）
- 义务对照：`D:/tmp/b05-m3-obligations.md`（逐句原文）
- 范围：85、106—118、128、130、456—464、521、991—1003、1012、1014
- 结论：41 条 seq 全部落地并有可运行证据；gate 全绿（见 §5）。发现 0 处方案缺陷，未改方案。

## 1. 落点

**新建（17）**：`src/server/http/routes.js`、`src/server/lifecycle/routes.js`、`src/web/shell/{topbar-model.js,page-input-model.js,hotkeys.js,theme-state.js,panel-stream.js,exit-flow.js,TopBar.vue,TopBarInfo.vue,TopBarActions.vue,PageInput.vue,SettingsDialog.vue,ExitConfirmDialog.vue}`、`src/web/artist-panel/panel-selection.js`

**增量（14）**：`src/server/http.js`（在途计数）、`src/server/main.js`（装配下沉）、`src/web/main.js`（启动链）、`src/web/App.vue`（换顶栏）、`src/web/shell/{store.js,theme.js,scroll-visibility.js,tokens.json,routes.js}`、`src/web/waterfall/WaterfallPage.vue`、`src/web/artist-panel/{ArtistPanel.vue,ArtistRow.vue,PanelList.vue,SourceButtons.vue,SourceManagerModal.vue}`、`src/web/dashboard/LogsModal.vue`

**删除（1）**：`src/web/shell/AppBar.vue`（旧顶栏被单条顶栏取代，不保留第二套）

## 2. 逐 seq

| seq | 实现位置 | 可运行证据 |
|---|---|---|
| 85 | `shell/hotkeys.js:5-149`（默认表/校验/唯一 `current`/`resolveKey`）、`shell/main.js:38-40`（`await initBindings()` 先于根实例）、`artist-panel/panel-selection.js:6-33`、`PanelList.vue:123-149`、`ArtistRow.vue:129`、`SettingsDialog.vue:93` | `tests/e2e/artist-panel/selection.spec.js` 全 7 例（Ctrl+A 全结果集 31 行逐条回写／Shift 闭区间＋锚点前移 `anchorId`／Ctrl 切换＋Space 只发一次／失败「勾选未保存」＋持久态回退／改键两作用域立即生效＋旧键失效＋重启恢复／启动竞态④扣住首次 GET 时 `#app` 无节点／瀑布流组合键零写入）；`tests/unit/web/hotkeys.test.js` 5 例、`panel-selection.test.js` 3 例 |
| 106 | `TopBar.vue:4-33,89-95`（`v-scroll-visibility`＋`shouldHold`）、`TopBar.vue:202-208`（位移出视口、`:focus-within` 不收起）、`scroll-visibility.js:13-96`、`store.js`（`shell.topbarHidden`） | `tests/e2e/shell/topbar.spec.js`「106/991 滚动显隐…」：下滚 `sv-hidden` 且 `y<0`、上滑恢复 `y≥0`、回顶恢复、聚焦页码框下滚不收起、页码与筛选不变 |
| 107 | `TopBar.vue:146-181`（七项分派/全屏/失败如实）、`theme-state.js:41`（唯一渲染出口）、`theme.js:31-42` | `topbar.spec.js`「107/992 无语言入口；全屏…」＋`theme.spec.js`「128/1012…」「521…」 |
| 108 | `topbar-model.js:4-14`（`ACTIONS` 冻结全序）、`TopBarInfo/TopBarActions/SettingsDialog` 三区 | `topbar.spec.js`「108/110/458/993/995 单条顶栏…」（`header.v-toolbar` 恰 1、七项 testid 全序、无抽屉、严格/宽松仍在右下） |
| 109 | `lifecycle/routes.js:22-70`（`POST /api/exit`：防重入 409／`stream.close()`／在途降 1（50ms 轮询，3000ms 截止）／超时 503 `requests_not_drained`／`server.close()`／finish 后 `process.exit(0)`）、`http.js:88-141`（`handle.inflight()` 只计 `/api`）、`exit-flow.js:34-56`（先 `closeStream()` 再 POST，失败重开并重放） | `topbar.spec.js`「109/994 第七项一次点击进确认…」；`tests/integration/server/lifecycle.test.js` 3 例（finish 后 exit 0／排空超时 503 且 ≥2900ms 与 `/api/health` 仍 200／409）；`tests/unit/web/exit-flow.test.js` 3 例；`panel-stream.test.js` 2 例（构造计数=1、失败重开=2）；`tests/integration/server/http.test.js` inflight 用例 |
| 110 | `TopBar.vue:14-23`（左信息区＋右七项） | 同 108 用例（`topbar-info` 可见、七项集中） |
| 111 | `PageInput.vue:105-118`（只写 `seekRequest`）、`WaterfallPage.vue:205-266`（唯一 `runPage`＋`consumeSeek` 三道判定＋`pendingPage` 排队） | `tests/e2e/shell/page-input.spec.js`「111/996 输入页码提交跳转…」「111/114 加载更多在途…」 |
| 112 | `WaterfallPage.vue:91-104`（`page/pageCount` 取自共享视图）、服务端分页 M2 既有 | `page-input.spec.js`「111/996…」按页成员集合断言＝`workIds[40..79]`、两页不相交；「112/113…」40/40/5 |
| 113 | `WaterfallPage.vue:26-30`（`page < pageCount` 判据＋空态）、`store.js:267-279`（`setWaterfallView`/`clearSeekRequest`） | `page-input.spec.js`「112/113/997/998 每页固定 40…」（末页 5 张、末页无加载更多、页数已知） |
| 114 | `PageInput.vue:105-128`（overflow→`MAX_SAFE_INTEGER`；等待期草稿不改写；`pending` 由 `seekRequest` 派生）、`WaterfallPage.vue:240-256`（空视图→版本→在途） | `page-input.spec.js`「114/999 8 位与 16 位大页码…」（`page-pending` 文案＋草稿保持＋夹到第 3 页）、「114 空结果视图提交…」（零请求、页不清、提示无可跳转页） |
| 115 | 冻结契约由 M2 既有路径承接（本批不改）：`/api/waterfall` 快照、`viewId+version` 原子提交；`WaterfallPage.vue:205-231` 版本换代丢弃旧跳页 | M2 既有：`tests/integration/waterfall/routes.test.js:96`、`tests/integration/waterfall/view.test.js:166`、`tests/e2e/waterfall/waterfall.spec.js:287`（刷新失败保旧页）；**122-b「有内容更新」提示未实现**（用户 2026-11-16 豁免，`m3-plan.md` §5.2/P:L241—243），施工中零新增 count 比对/SSE 提示/文案占位 |
| 116 | `PageInput.vue:91-128`（IME、`event.repeat`、首页不造第 0 页、已知末页不越过） | `page-input.spec.js`「116/1001 方向键翻页…」（含合成 `isComposing`/`repeat` 事件零请求） |
| 117 | `page-input-model.js:10-40`（阶段一整串 ASCII 白名单→empty/invalid；阶段二有界转换→valid/overflow）、`PageInput.vue:110-118` | `page-input.spec.js`「117/1002 非法文本整段拒绝…」（`1e3`/`1,000`/`第12页`/`1 2` 全拒、`000003`→3、17 位→末页无格式错误）；`tests/unit/web/page-input-model.test.js` 5 例 |
| 118 | `PageInput.vue:74-90`（Esc 只丢草稿不 preventDefault 冒泡、失焦丢草稿）、`WaterfallPage.vue:240-256`（无页提示） | `page-input.spec.js`「118/1003 Esc 只丢草稿…」（不弹退出确认、失焦恢复、编辑期滚动不失焦、零请求） |
| 128 | `theme-state.js:15-45`（唯一持有者；失败回亮色）、`theme.js:31-42`（`createVuetify(mode)`＋`bindThemeTarget`）、`ArtistPanel/SourceButtons/SourceManagerModal/LogsModal`（`$vuetify.theme.dark` 取值）、`tokens.json` 暗色调色板 | `tests/e2e/shell/theme.spec.js` 3 例（首次亮色→暗色→顶栏/侧栏/来源管理/日志同色→重载仍暗；暗色侧栏无亮色块）；`tests/unit/web/theme-state.test.js` 4 例；`tests/e2e/account-buttons-visual.spec.js` 180/183（`#A54438`/`#66509B` 深色保持，触发面＝`topbar-theme`） |
| 130 | `TopBar.vue:155-157`（`location.hash='#/dashboard'`，只导航）、`topbar-model.js` 七项内 S04 | `topbar.spec.js`「130/1014 S04 顶栏直达…」（0 任务可进、零抓取请求、四页签仍在内容区） |
| 456 | `topbar-model.js:6-8`（下载紧邻 S04）、`TopBar.vue:148`（下载面 `@B06` 如实提示） | `topbar.spec.js`「456 下载与 S04 相邻…」 |
| 457 | `TopBarActions.vue:126-172`（单行+仅本区横滚+不折「更多」） | `topbar.spec.js`「457/459/460/462 窄屏…」（七项 `offsetTop` 唯一、正文无横滚、无「更多」） |
| 458 | `topbar-model.js:4-14`、`TopBar.vue:146-154`（点击各自只做原动作） | `topbar.spec.js`「108/110/458…」「456…」 |
| 459 | `TopBarActions.vue:16-27,156-171`（按真实位置显隐、`pointer-events:none`、随主题） | `topbar.spec.js`「457/459/460/462…」两端渐隐断言；`tests/unit/web/topbar-model.test.js`「459…」 |
| 460 | `TopBarActions.vue:98-114`（150ms 防抖吸附＋`prefers-reduced-motion`） | 同上用例（吸附落点∈按钮边界∪可滚上限）；`topbar-model.test.js`「460…」 |
| 461 | `SourceButtons.vue:287-292`（仅正常按钮 `:hover` 轻高亮） | `tests/e2e/account-buttons-states.spec.js`「461 正常按钮悬停…」（尺寸/位置/边框不变、不打开主页、离开恢复） |
| 462 | `TopBarActions.vue:56-60,116-121`、`TopBar.vue:111-117`（重进入回首位；普通渲染不重置） | `topbar.spec.js`「457/…/462…」末段（离开→回来 `scrollLeft=0`）；`topbar-model.test.js`「462…」 |
| 463 | `SourceButtons.vue:290-292`（`:active` 再深一档） | `account-buttons-states.spec.js`「463 按住背景…」（亮度更低、布局不位移、松开恢复、无自动确认） |
| 464 | `SourceButtons.vue`（不写 selected 字段/样式；故障/待确认内联底色优先） | `account-buttons-states.spec.js`「464 无持续选中态…」 |
| 521 | `main.js:38-40`（先 `loadTheme()` 再建根实例）、`theme-state.js:15-25` | `theme.spec.js`「521 已有深色不被覆盖…」（冷启动暗色、无首次向导、设置面无主题/语言第二入口） |
| 991—1003、1012、1014 | 索引行，判据回上表对应 seq | 同上对应用例（`m3-plan.md` §6 末段：索引行不单独造断言） |

## 3. 五项表态（逐条）

1. **功能完整**：41 条 seq 逐条有实现位置与可运行证据（§2）；未交付项为 0；`@B06` 仅下载目标面与卡片 `owned` 即时刷新（§7.1 已登记）。
2. **模块化**：新增文件均单一职责（模型纯函数 / 组件只装配）；无新增 `extends`；依赖经 `createRoutes(services,hooks)` 与 `createVuetify(mode)` 注入；跨模块只认导出面（`store.js` 命名导出、`panel-selection`、`resolveKey`）。未登记全局可变状态：`hotkeys.current`、`theme-state.mode/target`、`exit-flow` 可观察对象、`panel-stream` 单例均已在方案 §3 登记；`shell.topbarHidden` 落在既有豁免 `store.js`。单文件 ≤20000 B：`COUNT=0`。
3. **禁止补丁套补丁**：旧 `AppBar.vue` 删除而非并存；主题/SSE/退出各只有一个权威实现（`theme-state`/`panel-stream`/`lifecycle/routes.js`），无兼容层。唯一框架冲突处理是显隐需覆盖 v-app-bar 的行内 `transform`（`!important`），未另建第二套显隐机制。
4. **禁止给不存在的东西加判定**：未新增无调用方公开面；`resolveKey` 只认 `list`/`pageInput` 两个真实作用域（preview 项仅登记不解析）；未写不可达分支与「以后可能」回退；`verify-readers.mjs` `PASS ZERO-READER keys=929`。
5. **留下修改空间**：七项顺序、解析规则、溢出/吸附/重置判定、多选集合均在单一模型文件；新增一处改动不牵动其他模块（如换键位只改 `hotkeys.js` 表与设置面 rows）。

## 4. 施工中自行发现并修正的缺陷（非方案缺陷）

1. `ExitConfirmDialog` 的 `@cancel="cancelExit"` 取不到模块作用域函数（Vue 2 模板 `with(this)`）→ 改为方法 `onCancelExit`（`TopBar.vue:189`）。
2. 弹层放在 `v-app-bar` 内被其行内 `transform` 形成 fixed 包含块裁成 48px（实测对话框 `y=-136.5`、关闭键不可点）→ 弹层提为工具条兄弟节点（`TopBar.vue:6` 根包裹），并保留 `data-testid="topbar"` 在工具条本身。
3. 顶栏显隐类被 v-app-bar 行内 `transform: translateY(0px)` 覆盖 → `.topbar.sv-hidden` 加 `!important`。
4. 溢出上限测量漂移（首帧 `clientWidth=189` → 定稿 192，`maxScroll` 偏大 3px 导致滚到右端仍显示右渐隐）→ `TopBarActions.vue:62-79` 增 `ResizeObserver(strip)` 与 `document.fonts.ready` 复测。

## 5. gate（自跑输出）

```
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 877  ℹ pass 876  ℹ fail 0  ℹ skipped 1

npx playwright test        → 306 passed (1.4m)

Get-ChildItem src,tests -Recurse -File | Where {$_.Length -gt 20000 -and 代码后缀}
COUNT=0

node tools/verify-batch-plan.mjs   → PASS V1–V7
node tools/verify-schedule.mjs     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05 → PASS BATCH-TABLE B05
node tools/verify-readers.mjs      → PASS ZERO-READER keys=929
python -B 核查R275.py --zip …      → PASS_PACKAGE_CHECKS_ONLY（files 102 / G 536）
```

## 6. 既有用例的口径适配（4 处，均因 M3 界面结构变更，判定面不变）

| 用例 | 原口径 | 现口径 | 理由 |
|---|---|---|---|
| `artist-panel/fast-scroll.spec.js` 122 | `window` 上 `bound on*` 计数＝0 | 收窄为 `bound onDrag*` | 顶栏常驻 `pointerup/pointercancel` 守卫后，原过滤器会误数 shell 回调；用例本意（注释原文）只数 FastScroll 拖动回调 |
| `dashboard/dashboard-shell.spec.js` 252/254/258 | 顶栏含「日志」「仪表盘」 | 顶栏七项含「画师/下载/S04/设置」，不含「日志/仪表盘」 | seq 108 单条顶栏七项；日志入口按 seq 85 收进设置面，S04 入口文案为「S04」 |
| `waterfall/waterfall.spec.js` 2 | 全页 `input` 计数＝0 | 限瀑布流内容区 `input/[role=searchbox]`＝0 | 顶栏页码框（seq 111）是页码输入，不是搜索模块 |
| `account-buttons-visual.spec.js` 180/183 | 切主题后直接读按钮 | 切主题后先 `openPanel` 再读 | 按钮居侧栏行内（M2 移交），深色断言需先开面 |

另：`account-buttons-visual.spec.js` 180/183 由 `test.fixme` 恢复为 `test`，触发面＝`topbar-theme`；`dashboard/logs-modal.spec.js` 日志入口改为「设置 → 日志」。

## 7. 未交付与去向

- 下载任务/进度面：`@B06`（seq 456 只验相邻与渲染，`topbar.spec.js` 断言点击如实提示未建）。
- 卡片 `owned` 即时刷新：`@B06`（seq 115 冻结范围按方案 §5.2 只覆盖成员/顺序/页号映射）。
- 预览键实际生效：`@M4`（`DEFAULT_BINDINGS` 已登记，`resolveKey` 不开 preview 分支）。
- 122-b「有内容更新」提示：**不实现**（用户 2026-11-16 豁免，终局勾选判「不涉及」）。

## 8. 负向边界核对

- 未复活 seq 115 提示机制：`grep` 施工新增文件中无 `count` 比对、无 SSE 提示、无文案占位（`stream()` 只登记三类既有事件）。
- 未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链；未连生产实例；未改 `m3-plan.md`／义务表／既有审核报告。
- `_intake/`、`sources/frozen/` 只读。
