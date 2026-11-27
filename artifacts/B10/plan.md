# B10 施工方案（薄规格）· 首稿（设置与界面，19 seq）

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）。单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不在多处重复表示。

对象与指针：义务表＝`D:/tmp/b10-obligations.md`（机检生成，EXPECTED=19 EXTRACTED=19 MISSING=0，原文逐字禁改写）；规则对照表＝`artifacts/B10/rule-table.md`（导出器生成，原文列不手改）；批次定义＝`ledger/BATCH_PLAN.md` §2（B10＝设置与界面，19 条＝M06 17＋DOMAIN 1＋S 1，前置 B05）。前置状态：B05 在途（M1—M4 已收口、M5 在审）；设置项凡落到瀑布流/抓取行为上的契约以 B05 交付面为准；视觉基线＝冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` L63/L64/L66 样式块与 L8789 原生 settings_drawer 构件（`right/temporary/width:400`）；`tokens.json` 现值已与原件 L66 同源（light `#1a73e8`／dark `#BA68C8`，无 Vuetify 默认值残留），本批不新增该系令牌。

## §1 范围与 seq 归属表

| seq | 规则ID | 归属 | 落点文件／依赖点 |
|---:|---|---|---|
| 52 | G-CAND-57 | 本批实现（缺席断言＋保留引用） | 断言 `tests/e2e/settings/account-tab.spec.js`；保留面引用 `src/web/platform/AccountPanel.vue:60`、`src/server/platform/accounts/login.js:1`、`src/server/account-health/faults.js:1`（B02/B04 已收口） |
| 84 | G-CAND-90 | 本批实现 | `src/server/settings/package.js`、`src/server/settings/routes.js`、`src/web/shell/SettingsPackageSection.vue`、`tests/integration/settings/package.test.js`；键集动态取自 `src/server/waterfall/prefs.js:14` 键表，容量上限键交付依赖 @B06（`artifacts/B06/plan.md` §2.4） |
| 86 | G-CAND-92 | 本批实现（缺席断言） | 断言并入 `tests/integration/settings/package.test.js`＋路由枚举缺席扫描；逐项更改面＝既有 `src/server/crawl/task-routes.js:54` 不动 |
| 502 | G-CAND-523 | 本批实现（入口与分区）；业务面待依赖 @B07 | `src/web/shell/settings-extension/DataSection.vue`、`tests/e2e/settings/data-entry.spec.js`；业务承接＝`ledger/BATCH_PLAN.md` §2 B07 行（未开工，操作面只呈待接入态） |
| 504 | G-CAND-525 | 本批实现 | `src/web/shell/settings-extension/AccountSection.vue`、`src/web/platform/AccountPanel.vue:60`（分组改造）、`src/web/shell/routes.js:11`（入口统一）、`tests/e2e/settings/account-tab.spec.js`；动作面引用 `tests/integration/platform/accounts.test.js`（B02 已收口） |
| 514 | G-CAND-535 | 本批实现 | `src/web/shell/settings-extension/SourcePrioritySection.vue`、`tests/e2e/settings/source-priority.spec.js`；数据面引用 `src/server/platform/priority.js:15`（orderFor）、`src/server/platform/priority.js:23`（availableSources，B02 已收口） |
| 515 | G-CAND-536 | 本批实现 | `src/web/shell/settings-extension/source-priority-model.js`、`SourcePrioritySection.vue`；原子生效＝`src/server/platform/priority.js` 新增 `reorderAll`（校验复用 `:49`，不复制判定），integration 断言 `tests/integration/settings/source-priorities.test.js` |
| 516 | G-CAND-537 | 本批实现 | `SourcePrioritySection.vue`（拖拽＋键盘替代）、`source-priority-model.js`（非法位移拦截纯函数）；服务端反证引用 `src/server/platform/priority.js:49` 400 语义 |
| 527 | G-CAND-548 | 本批实现 | `src/web/shell/SettingsDrawer.vue`（替换 `SettingsDialog.vue`，同 M 删除）、`src/web/shell/TopBar.vue:29`（挂载改造）；构件锚点＝冻结原件 `:8789`（right/temporary/width:400）；断言 `tests/e2e/settings/settings-drawer.spec.js` |
| 528 | G-CAND-549 | 本批实现（设置面负向段）；正向段待依赖 @B06 | 缺席断言并入 `tests/e2e/settings/settings-drawer.spec.js`；单图下载正式链＝B06 方案 §2.1／§5.1（`artifacts/B06/plan.md`，未施工） |
| 529 | G-CAND-550 | 本批实现 | `src/web/shell/settings-extension/ExtensionOverlay.vue`＋`src/web/shell/TopBar.vue`（抽屉状态保持）；断言 `tests/e2e/settings/extension-overlay.spec.js` |
| 530 | G-CAND-551 | 本批实现 | `ExtensionOverlay.vue`（最上层覆盖＋背景阻断）；断言同上 spec |
| 531 | G-CAND-552 | 本批实现（缺席断言）；兼容承载引用 B02 | 断言并入 `tests/e2e/settings/settings-drawer.spec.js`；兼容承载引用 `src/server/platform/adapters/registry.js:2`、`src/server/platform/http-get.js:1` |
| 532 | G-CAND-553 | 本批实现；isThumbSampleUrl 运行期消费待依赖 @B06 | 键与校验 `src/server/waterfall/prefs.js:14/:34`；消费 `src/web/waterfall/WaterfallMasonry.vue`、`WaterfallCard.vue`、`layout-model.js:13`；断言 `tests/integration/settings/display-prefs.test.js`＋`tests/e2e/settings/display-prefs.spec.js` |
| 533 | G-CAND-554 | 本批实现 | `ExtensionOverlay.vue`（顶部三标签）；断言 `tests/e2e/settings/extension-overlay.spec.js` |
| 534 | G-CAND-555 | 本批实现 | `SettingsDrawer.vue`（入口→标签定位）＋`TopBar.vue`；断言同上 spec |
| 535 | G-CAND-556 | 本批实现 | `SettingsDrawer.vue` 底部扩展分组三入口；断言同上 spec |
| 1079 | RUN-13 | 本批实现（汇总断言） | `tests/e2e/settings/settings-drawer.spec.js`（G90/G92 面＋缺席扫描）；G91 既有证据引用 `tests/e2e/artist-panel/selection.spec.js`、`src/web/shell/hotkeys.js:5` |
| 1105 | S12 | 依赖 @B05 已有（M3 施工承接） | `src/web/shell/exit-flow.js:18/:34`、`src/server/lifecycle/routes.js:27`、`src/web/shell/TopBar.vue:153`；证据 `tests/unit/web/exit-flow.test.js:30`、`tests/integration/server/lifecycle.test.js`；B05 报告承接清单未逐条列 1105，本批收口时按实际交付证据引用并在收口报告补登记 |

## §2 接口契约

### 2.1 偏好键（扩展现有端点，不新建端点）

端点仍为 `GET/PUT /api/ui-prefs/:key`（`src/server/crawl/task-routes.js:46/:54`）；键白名单与按键值校验唯一权威仍是 `src/server/waterfall/prefs.js:14/:34`，本批只增键行与对应校验分支。新增键（ui_pref，只增不改既有）：

| ui_pref 键 | 原件字段（冻结原件行） | 类型 | 缺省 | 校验语义 | 消费方 |
|---|---|---|---|---|---|
| `waterfall_masonry_layout` | masonryLayout（L96，值域见 §7-1） | string ∈ {`masonry`,`justified`} | `masonry` | 枚举外 400 | `WaterfallMasonry.vue` 渲染分支 |
| `waterfall_justified_base_width` | justifiedBaseWidth（L109 桌面缺省 340） | int 100—1200 | 340 | 区间外 400 | justified 模式 `--jstf-w` |
| `waterfall_thumb_sample` | isThumbSampleUrl（L99） | bool | false | 非布尔 400 | @B06 封面取图变体（待依赖） |
| `waterfall_show_reso` | showListPostReso（L104） | bool | false | 非布尔 400 | `WaterfallCard.vue` 尺寸徽标 |
| `waterfall_full_img_preload` | isFullImgPreload（L94） | bool | false | 非布尔 400 | `PreviewDialog.vue:194` 预取门控 |
| `waterfall_preload_num` | imgPreloadNum（L95，原件上限 5） | int 0—5 | 1 | 区间外 400 | 同上，预取张数 |

`selectedColumn`＝既有 `waterfall_columns` 不动；列数控件仅 masonry 模式显示、基准宽控件仅 justified 模式显示（原件 L8831/L8837 条件渲染同型）。显示偏好保存成功后经 `store.js` 修订号信号重读（同既有 `bumpColumnsRevision:348` 口径，新增一个修订号键，见 §3）。

### 2.2 来源优先级端点（消费既有解析器，不新增存储）

- `GET /api/settings/source-priorities` → `{image:[…],name:[…],tag:[…],available:[…]}`；读 `priority.js:15 orderFor`／`:23 availableSources`。
- `PUT /api/settings/source-priorities` body `{image,name,tag}` → 三维先全部过 `priority.js:49` 次序校验与同源集校验，再单事务统一写入（`priority.js` 新增 `reorderAll`，校验函数复用不复制）；任一维非法 → `400` 且三维都不写；响应回生效后三维序列。
- 端点工厂落 `src/server/settings/routes.js`（形参 `{ db, priority }`）；装配唯一在 `src/server/http/routes.js#createRoutes` 内 spread 挂载（同既有 `...createXxxRoutes` 口径），`src/server/main.js` 不新增装配行、不新增传参：db 取装配段既有 services 字段，priority 复用装配段 :66 已构造的 `createPriorityResolver(db)` 实例（提取为局部量两处共用），ui-prefs 读写器由工厂内 `createUiPrefs(db)` 自建（同 `task-routes.js:77` 口径）。

### 2.3 偏好包端点（G90 导出／导入）

- `GET /api/settings/package` → `{format:"grill-me-preferences", prefs:{<已注册键>:<包值>}, sourcePriorities:{image,name,tag}}`；键集动态取自 `prefs.js:14` 键表（@B06 增键后自动纳入，不二次硬编码）；包值＝该键 `prefs.js:34` 校验输入域的原始类型（theme/strict/anchor 原样字符串；columns＝整数、hotkeys＝对象、blacklist＝数组，§2.1 新键随其校验分支同处声明），由 `prefs.js` 同文件「落库串→包值」还原分支产出——落库串即 `validatePrefValue` 规范化产物，还原不做第二种解释，导出值可原样回灌。
- `POST /api/settings/package/import` body `{package, apply}`：
  - 校验：format 标记存在性＋prefs 逐键过 `prefs.js:34` 校验（包值即校验输入域值，不做二次字符串化／解析）＋优先级逐维过 `priority.js:49` 校验；只判支持项与值合法性，不做任何应用版本比较，不触发版本检查／更新提醒／升级面。
  - `apply:false` → 仅回报告 `{accepted,unknown,invalid}`，零写入；`unknown`＝键不在 `prefs.js:14` 键表的偏好键，`invalid`＝键在表但 `prefs.js:34` 校验 400 或优先级维缺失／非法（`priority.js:49` 400）——无 `conflicts` 桶（G90 不做应用版本比较，无生产者）；`apply:true` → 仅写 accepted 键（ui_pref 经既有唯一写者 `crawl/ui-prefs.js#createUiPrefs`；优先级经 `reorderAll` 单事务）；`unknown`/`invalid` 永不写入；响应逐键回执。
  - 包内容仅偏好与三套优先级；不含作品／画师／DPY 历史、原图字节、管理数据库、凭据／密钥／令牌（§6 缺席断言）；导出不取消既有整库备份恢复与安全防护（均不动）。

### 2.4 快捷键契约（引用既有，不改）

注册／校验／持久化唯一实现＝`src/web/shell/hotkeys.js:5`（DEFAULT_BINDINGS）、`:111`（saveBindings）、`:141`（resolveKey）＋ `/api/ui-prefs/waterfall_hotkeys`；B10 仅把键位配置面从对话框迁入抽屉，契约不变。

### 2.5 抽屉与扩展层组件契约

- 顶栏第六项（`topbar-model.js:4` ACTIONS）打开 `SettingsDrawer.vue`：右侧 temporary 抽屉、宽 400（构件锚点冻结原件 `:8789`）；字段面＝§2.1 显示偏好控件＋既有列数／键位面＋黑名单入口（复用 `BlacklistModal.vue`，不造第二实现）＋日志入口（迁自 `SettingsDialog.vue`：testid `logs-toggle` 不变，点击先关抽屉再 `setLogsOpen(true)`，同既有 SettingsDialog :126—129 语义平移；`store.js:96` 与 `App.vue:36` LogsModal 不动）＋偏好导出／导入节＋底部「扩展设置」三入口组。
- 三入口 emit `open-extension(tab)` → `TopBar.vue` 打开 `settings-extension/ExtensionOverlay.vue` 并把顶部标签定位到对应页（明确入口始终优先于上次停留标签；无目标的泛入口不存在）。
- `ExtensionOverlay.vue`：z 层高于抽屉与内容槽；尺寸适配窄屏（宽度不超过视口，窄屏取全宽，超界内容区滚动）；底部常驻明确「关闭」控件（开启期间始终可到达，与遮罩点击同效，不存在无法关闭的遮罩）；开启期间底层不可指针／键盘触达（背景阻断）；关闭时恢复抽屉开合、滚动、未提交草稿与瀑布流筛选／页码／锚点（恢复不隐式提交、不隐式丢弃、不隐式关抽屉）。
- 顶部标签固定三组：平台账号管理｜来源优先级｜数据管理；平台账号组＝AccountPanel 分组视图：组头＝真实平台名，行内身份三字段与动作面不动（S08 已锁），行内另呈静态「可信登录状态」徽标（行在 `/api/platform/accounts` 列表内即凭据经登录流程核实保存——B02 仅 active 账号在列、停用即出列，`platform/routes.js:33` 语义；不新增端点、不改恰三字段载荷）；数据管理内部分区＝备份管理、导入与恢复、备份检查、备份比较四分区入口（业务面待 @B07，呈现待接入态，不假报成功；路径迁移界面结构本批不决定）。

## §3 状态持有者登记表

| 持有者 | 状态内容 | 读写方 |
|---|---|---|
| `src/web/shell/store.js`（既有豁免持有者） | 新增修订号键 `displayPrefsRevision`（显示偏好保存成功自增，不携值；列数沿用既有 `columnsRevision:344` 不动） | 写：`SettingsDrawer.vue`；读：`WaterfallPage.vue` |
| `src/web/shell/exit-flow.js`（B05 M3 已登记） | 退出流程状态，本批不改只引用 | — |
| 服务端 | 无新增模块级可变状态：`source_priority` 表唯一写者仍 `platform/priority.js`（reorder／reorderAll），`ui_pref` 唯一写者仍 `crawl/ui-prefs.js#createUiPrefs`；优先级三维校验-写入为纯 db 操作，无内存排队态 | — |
| 组件内局部状态（非模块级，不入登记） | `SettingsDrawer` 草稿、`SourcePrioritySection` 三组草稿、`TopBar` 抽屉／覆盖层开关与当前标签 | 各组件自持，销毁即灭 |

除上表外本批不新增任何全局／模块级可变状态；新逻辑优先纯函数（§4 的 `package.js`、`source-priority-model.js`）。

## §4 每文件一句职责

新增：

- `src/server/settings/routes.js` — 来源优先级与偏好包的 HTTP 端点（只做参数装卸与状态码，不持业务判定）。
- `src/server/settings/package.js` — 偏好包组装（包值经 `prefs.js` 还原分支取值）、校验报告与应用计划（注入读面／写面的纯函数）。
- `src/web/shell/SettingsDrawer.vue` — 右侧 400px 设置抽屉：原件合法字段控件＋列数／键位面＋黑名单入口＋日志入口（`logs-toggle` 迁入，`setLogsOpen(true)` 开启调用点随迁）＋偏好包节＋底部扩展入口组（替换 `SettingsDialog.vue`，同 M 删除旧文件）。
- `src/web/shell/SettingsPackageSection.vue` — 偏好导出／导入交互节（调 §2.3 端点，呈现报告与逐键回执）。
- `src/web/shell/settings-extension/ExtensionOverlay.vue` — 最上层扩展设置容器：顶部三标签切换与背景阻断。
- `src/web/shell/settings-extension/AccountSection.vue` — 账号管理 tab 薄壳（分组展示挂 `AccountPanel`）。
- `src/web/shell/settings-extension/SourcePrioritySection.vue` — 三套来源优先级的草稿编辑、拖拽／键盘重排与显式保存。
- `src/web/shell/settings-extension/source-priority-model.js` — 三组草稿的合法性判定与位移计算（纯函数，可脱离 UI 测试）。
- `src/web/shell/settings-extension/DataSection.vue` — 数据管理 tab：四分区入口结构（业务面待 @B07）。

修改：

- `src/server/waterfall/prefs.js` — 键表与按键值校验扩至 §2.1 六个新键，同分支声明「落库串→包值」还原（值域唯一权威，包端点只消费）。
- `src/server/platform/priority.js` — 新增 `reorderAll`（三维先验后单事务统一写；既有校验不复制）。
- `src/server/http/routes.js` — 挂载 settings 路由工厂并把 :66 的 priority 解析器提取为共用局部量（装配唯一处；main.js 不动）。
- `src/web/shell/TopBar.vue` — 挂载抽屉／覆盖层并承接入口→标签定位。
- `src/web/shell/store.js` — 新增 `displayPrefsRevision` 修订号键。
- `src/web/shell/routes.js` — 删除 `/platform` 页面分支（入口统一进设置）。
- `src/web/App.vue` — 移除内容槽 `AccountPanel` 分支。
- `src/web/waterfall/WaterfallMasonry.vue` — 消费布局偏好：justified 模式渲染分支（冻结原件 L66 `.justified-container` 构件同型）。
- `src/web/waterfall/WaterfallCard.vue` — `showListPostReso` 尺寸徽标（冻结原件 L66 `.posts-image-wh` 构件同型）。
- `src/web/waterfall/WaterfallPage.vue` — 读显示偏好并下发布局参数（经修订号重读）。
- `src/web/waterfall/PreviewDialog.vue` — 邻页预取按预加载偏好门控数量。
- `src/web/platform/AccountPanel.vue` — 列表按平台分组渲染并在行内呈可信登录状态徽标（身份三字段与动作面不动，徽标由行存在派生、唯一派生点在此）。

删除：

- `src/web/shell/SettingsDialog.vue` — 被抽屉替换，同 M 移除（不并存两套设置面）。

测试：

- 新增 `tests/e2e/settings/`：`settings-drawer.spec.js`、`extension-overlay.spec.js`、`display-prefs.spec.js`、`account-tab.spec.js`、`source-priority.spec.js`、`data-entry.spec.js`、`settings-package.spec.js`。
- 新增 `tests/integration/settings/`：`display-prefs.test.js`、`source-priorities.test.js`、`package.test.js`。
- 新增 `tests/unit/web/source-priority-model.test.js`。
- 修改 `tests/e2e/platform-accounts.spec.js`、`tests/e2e/platform-connection.spec.js`（导航改经设置入口）及受抽屉替换影响的既有设置面用例（testid 迁移，断言不放宽）：`topbar.spec.js:214`、`theme.spec.js:61` 容器链随抽屉容器 testid 迁移；`logs-modal.spec.js` 页面级 `logs-toggle` 定位不变（删旧对话框后全站唯一）。

## §5 依赖顺序表

### 5.1 本批消费（缺提供方者不得排在前）

| 本批消费 | 提供方 | 状态与依赖点 |
|---|---|---|
| 账号列表、受控浏览器登录、停用二次确认 | B02：`src/web/platform/AccountPanel.vue:60`、`src/server/platform/accounts/login.js:1`、`tests/integration/platform/accounts.test.js` | 已收口 |
| 三序存储、次序校验、可用源枚举 | B02：`src/server/platform/priority.js:15/:23/:49` | 已收口 |
| 偏好端点与键值校验 | B04/B05：`src/server/crawl/task-routes.js:22/:46/:54`、`src/server/waterfall/prefs.js:14/:34` | 已收口 |
| 键位注册／校验／持久化 | B05：`src/web/shell/hotkeys.js:5/:111/:141` | 已收口 |
| 退出链（S12 语义） | B05 M3 施工承接：`src/web/shell/exit-flow.js:18/:34`、`src/server/lifecycle/routes.js:27`、`tests/unit/web/exit-flow.test.js` | 已收口 |
| 预览预取通道 | B05 M4：`src/server/preview/routes.js:52`、`src/server/preview/cache.js:57`、`src/web/waterfall/PreviewDialog.vue:194` | 已收口 |
| 瀑布流快照／锚点恢复 | B05：`src/server/waterfall/snapshot.js`、`tests/e2e/waterfall/restart-strict.spec.js` | 已收口 |
| HD 缓存容量键 | @B06（`artifacts/B06/plan.md` §2.4） | 方案在审未施工——包导出经键表自动覆盖，容量运行期消费随 B06；seq 84 该例不重定义 |
| 封面取图变体（isThumbSampleUrl 运行期） | @B06 封面生成（§2.2） | 未施工——本批落键与控件，消费待依赖 |
| 单图下载正式链 | @B06（§2.1／§5.1） | 未施工——seq 528 正向段待依赖 |
| 数据管理业务四分区 | @B07（`ledger/BATCH_PLAN.md` §2 B07 行） | 未开工——seq 502 入口结构本批交付，操作面待依赖 |

### 5.2 施工 M 切分建议（按功能边界，共 19 seq）

| M | 主题 | seq | 关键产出 |
|---|---|---|---|
| M1 | 抽屉与显示偏好 | 527,528,531,532 | `SettingsDrawer.vue`（替换对话框）、`prefs.js` 六新键、`WaterfallMasonry/WaterfallCard/PreviewDialog/WaterfallPage` 消费、负向缺席面 |
| M2 | 扩展容器与三业务页 | 529,530,533,534,535,504,52,514,515,516 | `ExtensionOverlay.vue`＋三 Section＋`settings/source-priorities` 端点＋`priority.js#reorderAll`＋`AccountPanel` 迁移分组 |
| M3 | 数据入口与偏好包 | 502,84,86,1079,1105 | `settings/routes.js`＋`settings/package.js`＋`DataSection.vue`＋`SettingsPackageSection.vue`＋汇总／引用断言 |

切分依据：M2 的覆盖层入口挂在 M1 抽屉底部组上（先有抽屉再有入口）；M3 的偏好包复用 M1/M2 已落键表与优先级写面，排最后收口；M3 不含新业务实现（502 业务面、1105 引用），故 M3 体量最小。

## §6 验收断言

逐 seq 至少一条可运行断言；负向义务用缺席断言。e2e 断言跑 Playwright（`tests/e2e/settings/`），integration 断言跑 `node --test`（`tests/integration/settings/`）。

| seq | 断言 |
|---:|---|
| 52 | e2e `account-tab.spec.js`：账号 tab 内不存在默认首选账号类控件（testid 枚举缺席断言）；P/D 登录与停用二次确认动作在 tab 内可达（`platform-accounts.spec.js` 断言迁移后通过）；账号身份列不含画师来源 UID 字段 |
| 84 | integration `package.test.js`：GET 包含 `waterfall_hotkeys`/`waterfall_columns` 与三套优先级；import `apply:false` 对未知键报 `unknown` 且 ui_pref/source_priority 零变化；`apply:true` 后键值与三维次序生效；columns/hotkeys/blacklist 三键导出包值为整数／对象／数组且回灌后落库串与导出前逐一相同（往返断言）；包 JSON 结构断言不含凭据／令牌类字段 |
| 86 | integration＋路由枚举：`src/` 路由注册（`http/routes.js`、`crawl/task-routes.js`）与组件清单无「恢复全部默认」端点与控件（缺席断言，扫描面限 `src/`）；逐项 `PUT /api/ui-prefs/:key` 与 §2.3 导入面均仍可用 |
| 502 | e2e `data-entry.spec.js`：数据管理 tab 恰四分区入口；各分区操作呈待接入态（无成功提示、无状态写入的网络请求缺席断言）；@B07 交付后按其断言续验 |
| 504 | e2e `account-tab.spec.js`：同页按平台分组渲染（行聚合于平台组、组头＝真实平台名）；每行身份三字段＋可信登录状态徽标在场（platform/UID/用户名/登录状态四项必要信息齐备）；`#/platform` hash 回 home；分组不改变每行身份三字段与既有动作集 |
| 514 | e2e `source-priority.spec.js`：三组纵向同页渲染（image/name/tag 三区齐全）；一组的编辑不联动触发另一组提交 |
| 515 | e2e：修改后导航离开有未保存提醒；「取消更改」恢复上次保存值；保存接口 500 时三套都不生效且可继续编辑；integration：`reorderAll` 任一维非法时三维零写入（事务原子性） |
| 516 | e2e：P/Y/D 互拖被拒（UI 回退到上一合法草稿位＋服务端 400）；已验收新源拖到合法位可预览新序；键盘替代能把新源定位到每个合法插入位；拖动过程中无写后端请求（网络监听缺席断言） |
| 527 | e2e `settings-drawer.spec.js`：顶栏第六项打开右侧 400px 抽屉（right/temporary/宽度断言）；布局／列数（masonry 时）／基准宽（justified 时）／样本图／尺寸标记／预加载／黑名单入口／键位面在场；语言、下载方式、子目录、站点兼容三项控件清单式缺席断言 |
| 528 | 缺席断言并入 527 spec（无 downloadBy/isDLSubpath 控件与等价复活入口）；单图下载按钮与正式链断言随 @B06 续验 |
| 529 | e2e `extension-overlay.spec.js`：打开扩展层→关闭后抽屉开合／滚动／未提交草稿与瀑布流筛选／页码／锚点逐项恢复（不隐式提交、不隐式丢弃、抽屉不隐式关闭） |
| 530 | e2e：扩展层开启时点击底层卡片／抽屉无动作（背景阻断断言）；窄屏（视口宽 ≤400）扩展层宽度取全视口且内容区可滚动；关闭控件在开启期间始终可到达，点击后遮罩无残留、焦点回到合法控件 |
| 531 | 缺席断言并入 527 spec（credentialQuery/isYandereFetchByHtml/isHoldsFalse 无控件、无等价隐藏入口）；兼容逻辑消费面仅在 adapters／网络模块（引用 B02 `tests/integration/platform/adapters.test.js`） |
| 532 | integration `display-prefs.test.js`：六个新键非法值 400 且不落库；e2e `display-prefs.spec.js`：justified 模式卡片按 `--jstf-w` 排版、尺寸徽标随开关显隐；切换画师／来源后偏好值不变（全局单值断言）；在已存在筛选／页码／滚动锚点的画廊视图内切换布局／列数／图像大小偏好后，筛选、页码与锚点保持（偏好切换即效，不依赖扩展层关闭时机）；isThumbSampleUrl 键与控件在场、运行期消费随 @B06 续验 |
| 533 | e2e：扩展层顶部恰三标签；切换只改可见分区，备份／导入／保存类请求网络监听缺席断言 |
| 534 | e2e：点抽屉「来源优先级」入口 → 顶部标签定位于来源优先级（上次停留标签不优先）；存在未保存草稿时先经 G536 离开确认（复用 r515 提醒机制，一次表示），确认成功后才完成目标标签切换 |
| 535 | e2e：抽屉底部「扩展设置」独立分组恰三入口，位置在其余合法设置项之后 |
| 1079 | 汇总断言：引用 84/86 断言＋既有 `tests/e2e/artist-panel/selection.spec.js`（G91）；缺席扫描（面限 `src/` 路由注册与组件清单）：壁纸文件夹复制、图片导入／同步／版本检查无路由无控件 |
| 1105 | 引用断言：`tests/unit/web/exit-flow.test.js:30` 与 `tests/integration/server/lifecycle.test.js` 既有用例通过；顶栏退出入口→确认框→`/api/exit` 链路 e2e 冒烟；无后台守护定时器／进程注册（缺席断言，扫描面限 `src/`） |

## §7 `[选择]` 清单

1. **`waterfall_masonry_layout` 值域＝{`masonry`,`justified`}**。理由：seq 532 点名的字段为 masonryLayout 与 justifiedBaseWidth；grid/virtual/masonry2 未被点名，且 B05 P2（已两审）裁定不重建原件四套布局。替代＝重建四套（B05 P2 判未授权，不取）。
2. **新键名用 `waterfall_` 前缀蛇形**（对齐 `prefs.js:14` 既有键表惯例），原件驼峰字段名只留在 §2.1 映射列。替代＝直接用原驼峰键名（键表出现两套命名惯例，不取）。
3. **包格式标记 `format:"grill-me-preferences"`**。理由：seq 84 允许包内含格式识别信息；导入需先识别文件类别再逐键校验。替代＝无标记（拒收面退化为逐键猜测，不取）。
4. **偏好包不含图源启用状态**。理由：图源启停是 B02 `source_adapter.state`（`registry.js:2`）且受验收门控，导入写回会绕过门控；启用面由来源管理既有链承接，无独立偏好键可导出。替代＝导入写 state（绕开验收门控，不取）。
5. **三维统一生效＝`priority.js` 新增 `reorderAll`（先三维校验后单事务写）**。理由：seq 515 要求三套一次统一生效，路由层循环调三次 `reorder` 在中间失败时会部分生效。替代＝路由层循环（违反原子性，不取）。
6. **`#/platform` 页面随入口统一移除**。理由：seq 504 把账号管理入口统一放「设置 → 平台账号管理」；保留第二个入口与统一语义冲突。替代＝保留双入口（不取）。
7. **图片详情类原字段（useFancybox／detailButtonsBottom／closePopupOnImgClick／isListenWheelEvent／isListenKeyupEvent）不设抽屉控件**。理由：预览行为已由 B05 M3/M4 交付锁定（seq 107—118、690—707），控件无独立消费方。替代＝设控件（形成第二套预览行为权威，不取）。
8. **showNSFWContents／autoWaterfall 不呈现**。理由：现行有效规则未点名，消费行为无承接 seq；按 seq 527「未明确字段只能保留候选」登记候选。替代＝呈现无消费控件（违反第 4 项，不取）。
9. **抽屉黑名单入口与既有筛选区入口并存**。理由：seq 527 点名抽屉含黑名单控件，B05 P6 的筛选区入口是已收口面；两入口共用同一 `BlacklistModal.vue`，不造第二实现。替代＝迁移并删除筛选区入口（翻动 B05 已收口面，不取）。
10. **预加载消费点＝`PreviewDialog.vue:194` 邻页预取按偏好门控数量**。理由：预取通道 B05 M4 已交付，seq 527 点名预加载控件；只门控数量、不改预览行为语义。替代＝新建预取队列（第二套预取实现，不取）。
11. **可信登录状态呈现＝行内静态徽标（行存在即已核实登录）**。理由：B02 载荷恰三字段已锁（1096 (2)，`platform/routes.js:16`），无每账号持久登录态独立读取面；徽标不新增输入控件、不翻动锁定面，语义由列表收录规则承载。替代＝扩展载荷或新建登录态端点（翻动 B02 已锁面，不取）。

## §8 五项要求逐条表态与自检指纹

1. **功能完整**：§1 十九行逐 seq 给归属与落点、§6 逐 seq 断言；未随本批交付的段（isThumbSampleUrl 运行期消费、seq 528 正向段、seq 502 业务面、HD 容量键运行期）逐条标注待依赖 @B06/@B07，归属不丢。
2. **模块化**：消费只经 §2 契约面（端点／键／事件），不深引用他方内部；§4 逐文件一句职责；新代码零 `extends`；§3 登记表外无全局可变状态；薄规格不写逐文件字节预算，20 KB 红线由施工出口机检。
3. **禁止补丁套补丁**：设置面单实现（`SettingsDialog.vue` 同 M 删除）；校验权威仍是 `prefs.js`／`priority.js`／`hotkeys.js`，本批只加键行与消费，不复制判定；无覆写／旁路／兼容层。
4. **禁止给不存在的东西加判定**：无消费方字段不呈现（§7-7/8）；@B06/@B07 未交付面只呈待接入态，不预置成功分支；偏好逐键校验、未知键不落库不预置成功态。
5. **必须留下良好的修改空间**：偏好扩容只在 `prefs.js` 键表加行；端点集中 `settings/routes.js` 一处；包键集动态取键表（@B06 增键免改本批代码）；路由删除单分支、组件替换单文件、账号迁移动作面不动。

自检指纹口径：`bytes`／`lines`／`sha256` 三值均为正文实测＝整文件去掉末行指纹行后的 UTF-8 字节数／LF 行数／SHA-256（单一口径；指纹行含自身哈希不可自指）。

PLAN_B10: DONE bytes=31013 lines=207 sha256=8d59d924f80e75f81fe887384a0a7b2dcbb9102448d93b98a16de5b0f6be5151
