# 杂图反查按钮与 0.39.2 原件 UI 元素只读调研

- 日期：2026-12-21
- 身份：Group（`group/group`）
- 仓库：`D:\program files\tools\codeg-YDP`
- 调查基线：HEAD `7cf0198`（`docs: record R275 git cleanup and final gate`）；本轮查看时 `src/web` 相对 HEAD 无 diff，工作树其他并行改动未触碰。
- 本轮范围：只读核对当前 `src/web/`、相关测试与台账；只读解析 `sources/Yande.re 瀑布流浏览-0.39.2.user.js` 的 `prepareStyle`、`ydStyle`、`customStyle`，不取 `knStyle`。
- 只读声明：未修改 `src/`、`tests/`、`.data/r275.db`、业务代码或生产服务；仅新增本报告。未启动或重启生产服务，未访问外站。
- 原件校验：`sources/Yande.re 瀑布流浏览-0.39.2.user.js` 存在，SHA-256 为 `38F2EBA1C310761F4782EF963FFFA9F7E1DE0DFE0F7BA917DBEF24483DD4511E`，与 `sources/SOURCE_RECORD.json:105-113` 登记一致；登记明确其用途为现行 UI 参考，且只使用 `prepareStyle`、`ydStyle`、`customStyle`。
- 行号口径：0.39.2 的三个样式变量各自压缩在单行内，分别位于源文件 L128、L129、L131。因此本报告同时给出“源行号 + 该样式函数内规则序号”，例如 `L131/customStyle r92`，避免把压缩单行误写成多行。

## 1. 结论摘要

1. **当前“杂图反查”按钮位于全局顶栏右侧动作区的第一个位置。** 它是 `TopBarActions` 内 `.topbar-actions__strip` 的首个 `<button>`，不是瀑布流卡片、画师侧栏或杂图结果页内的按钮；点击后直接跳到 `#/misc-search`。
2. **当前按钮的可访问名称和测试标识完整，但图标路径缺失。** `ACTIONS[0]` 为 `{ id: 'misc-search', label: '杂图反查', testid: 'misc-search-entry' }`；按钮有 `aria-label`/`title="杂图反查"`，但 `TopBarActions.icons` 没有 `misc-search` 键，模板中的 `<path :d="icons[action.id]">` 因而没有可用路径数据。
3. **0.39.2 的允许样式函数中没有 SVG/图标字形定义。** 只有 `.v-icon`、`.v-btn--icon` 的颜色规则，以及 `.site_icon`、`.detail-thumb-nav`、`.posts-image-play` 等图标容器/颜色规则；不能从这三个函数直接搬出某个图标路径。当前项目已有的 `searchIcon`（`src/web/material-icons.js:9`）是最接近的现成图标资产，但它不是 0.39.2 样式函数中的图标。
4. **0.39.2 中确有一批因当前产品边界而未启用的控件。** 有明确负例或当前实现依据的包括：语言切换、收藏星标、瀑布流多选、视频/动画播放、日期区间、标签导出、站点图标、顶栏标签输入、毛玻璃顶栏等。它们不应作为杂图反查按钮的默认实现素材。
5. **最适合作为杂图反查按钮主题参考的是 `customStyle` 的通用 Vuetify 按钮色板**（L131/customStyle r89-r93），而不是 `#enter-masonry` 的固定定位按钮或已删除功能。该色板已经由 `src/web/shell/actions.css:1-29` 以 `.yd-action` 落地；若要让杂图按钮更醒目，应把这套浅/暗色板作为局部修饰参考，并保持现有顶栏的 40×40 几何、可访问名称和动作语义。

## 2. 当前“杂图反查”按钮的准确位置

### 2.1 组件归属与渲染链

| 事实 | 位置 | 说明 |
| --- | --- | --- |
| 全局顶栏挂载 | `src/web/App.vue:3-4` | 每个内容页上方都渲染 `<TopBar>`；杂图页不是独立窗口。 |
| 杂图动作定义 | `src/web/shell/topbar-model.js:6-16` | `ACTIONS` 冻结数组；第 8 行首项为 `misc-search`，`testid` 为 `misc-search-entry`。 |
| 顶栏结构 | `src/web/shell/TopBar.vue:6-30` | `v-app-bar.topbar` 内依次为 `TopBarInfo`、只读当前画师搜索框、`TopBarActions`。 |
| 动作区结构 | `src/web/shell/TopBarActions.vue:1-30` | `.topbar-actions > .topbar-actions__strip`，按 `ACTIONS` 顺序 `v-for` 渲染按钮。 |
| 按钮模板 | `src/web/shell/TopBarActions.vue:4-16` | 原生 `<button class="topbar-actions__btn">`；第 15 行为 `<svg><path :d="icons[action.id]"/></svg>`。 |
| 点击跳转 | `src/web/shell/TopBar.vue:185-186` | `action === 'misc-search'` 时执行 `location.hash = '#/misc-search'`。 |
| 路由解析 | `src/web/shell/routes.js:20-22` | 仅精确识别 `#/misc-search`，不把批次号写进 hash。 |
| 结果页挂载 | `src/web/App.vue:13-14` | `contentRoute.page === 'misc-search'` 时渲染 `MiscSearchPage`。 |

### 2.2 DOM 层级（按当前模板还原）

```text
div.topbar-root
  v-app-bar.topbar[data-testid="topbar"]
    div.topbar__inner
      TopBarInfo
      div.topbar__search
        svg > path[searchIcon]
        input[type="search"][aria-label="当前勾选画师"][readonly]
      TopBarActions
        div.topbar-actions[data-testid="topbar-actions"]
          div.topbar-actions__strip
            button.topbar-actions__btn
              [data-testid="misc-search-entry"]
              [aria-label="杂图反查"]
              [title="杂图反查"]
              svg[viewBox="0 0 24 24"]
                path[:d="icons['misc-search']"]
            button.topbar-actions__btn[data-testid="panel-toggle"]
            ...
          span.topbar-actions__fade--left / --right
```

因此，按钮的可见位置是**顶栏右侧功能区的首项（最左）**；它在 `TopBarActions` 的滚动条 `.topbar-actions__strip` 内，窄屏时随该条横向滚动，而不是固定在页面内容区。

### 2.3 当前样式类与主题变量

| 类/变量 | 当前定义或作用 | 位置 |
| --- | --- | --- |
| `.topbar-actions` | `display:flex; position:relative; min-width:0; flex:0 1 auto` | `src/web/shell/TopBarActions.vue:141-147` |
| `.topbar-actions__strip` | 横向 flex、`gap:var(--tb-gap)`、隐藏滚动条、允许横向滚动 | `TopBarActions.vue:148-160` |
| `.topbar-actions__btn` | 40×40、grid 居中、`font-size:var(--tb-control-size)`、`color:var(--tb-icon)`、`border-radius:var(--tb-pill)`、透明底 | `TopBarActions.vue:161-173` |
| `.topbar-actions__btn svg` | 24×24、`fill:currentColor` | `TopBarActions.vue:174-177` |
| 悬停/按压态 | 分别使用 `--tb-hover-bg`、`--tb-active-bg` | `TopBarActions.vue:178-183` |
| 边缘渐隐 | 宽度 `--tb-fade-width`，渐变起点 `--tb-bg` | `TopBarActions.vue:184-199` |
| `--tb-height` | 64px（`tokens.layout.appBarHeightPx`） | `TopBar.vue:120-135`；`tokens.json:24-35` |
| `--tb-gap` | 4px（`tokens.topbar.gapPx`） | 同上 |
| `--tb-radius` | 10px（`tokens.layout.radiusPx`） | 同上 |
| `--tb-control-size` | 14px（`tokens.layout.controlFontSizePx`） | 同上 |
| `--tb-bg` | 浅色 `#f6f8fc`；暗色 `#252525` | `TopBar.vue:127`；`tokens.json:1-22` |
| `--tb-icon` | 浅色 `#5f6368`；暗色 `#FFFFFF` | `TopBar.vue:129`；`tokens.json:1-22` |
| `--tb-pill` | 24px（`tokens.layout.pillRadiusPx`） | `TopBar.vue:130`；`tokens.json:24-35` |
| `--tb-border` | 浅色 `#dadada`；暗色 `#363636` | `TopBar.vue:131`；`tokens.json:1-22` |
| `--tb-hover-bg` | 浅色 `#F0F3F8`；暗色 `#2E2E2E` | `TopBar.vue:133`；`tokens.json:132-143` |
| `--tb-active-bg` | 浅色 `#E2E8F2`；暗色 `#3A3A3A` | `TopBar.vue:134`；`tokens.json:132-143` |
| `--tb-fade-width` | 24px（`tokens.topbar.fadeWidthPx`） | `TopBar.vue:132`；`tokens.json:132-143` |

### 2.4 当前按钮的两个直接事实

1. **有可访问名称，但不是可见图标。** `labelOf()` 对 `misc-search` 返回 `action.label`，所以 `aria-label`/`title` 均为“杂图反查”（`TopBarActions.vue:93-97`）；`pressed()` 对非主题/全屏动作返回 `undefined`（同文件 `:98-102`），符合普通动作按钮语义。
2. **`icons` 映射缺少 `misc-search`。** 当前映射只有 `artists`、`downloads`、`s04`、`theme`、`fullscreen`、`settings`、`exit`（`TopBarActions.vue:51-60`），而模板第 15 行直接读取 `icons[action.id]`。因此杂图反查按钮的 `<path>` 没有 `d` 数据；按钮仍有 40×40 点击区域和“杂图反查”名称，但当前没有可见图形。`src/web/material-icons.js:9` 已有 `searchIcon`，可作为后续获准实现时的候选资产；它不属于 0.39.2 的样式函数。

### 2.5 现有测试对位置的约束

- `tests/unit/phase4/phase4-misc-search-entry-and-original.test.mjs:16-27`：断言 `ACTIONS[0].id === 'misc-search'`，并要求 `TopBar.vue` 把该动作跳转到 `#/misc-search`。
- `tests/e2e/shell/topbar.spec.js:28-40`：真实浏览器断言顶栏动作共 8 项，首项 `data-testid` 为 `misc-search-entry`。
- `tests/e2e/shell/654-r13-topbar.spec.js:20`：断言 `topbar-actions` 的第一个按钮可访问名称为“杂图反查”。
- `tests/e2e/shell/topbar.spec.js:41-43`：断言严格/宽松筛选仍在右下角，不搬到顶栏；因此不应把杂图入口扩展为新的顶栏筛选器。

## 3. 0.39.2 允许样式的边界与结构

### 3.1 本次读取范围

只读取以下三个变量及其规则内容：

| 变量 | 源文件位置 | 规则数（顶层） | 主要内容 |
| --- | --- | --- | --- |
| `prepareStyle` | L128 | 5 | 浮动进入瀑布流按钮、语言选择、瀑布流类型选择 |
| `ydStyle` | L129 | 27 | 旧站标签/列表/侧栏布局、比例瀑布流、justified 布局 |
| `customStyle` | L131 | 155 | 加载/详情/卡片/按钮/顶栏/标签/缩略图条/设置等 |

`knStyle`（L130）未作为参考，也未纳入下表。

### 3.2 关于“图标”的边界

这三个样式函数没有 SVG `<path>`、icon font 字符或图标名称定义。可归入“图标相关”的只有：

- `customStyle` L131 r61-r62：`.site_icon`、`.site_icon_fallback`（站点图片/文字回退容器）；
- `customStyle` L131 r64：`.theme--light .sel_menu_btn .v-icon`（图标颜色）；
- `customStyle` L131 r66、r84：`.v-app-bar .v-icon`、`.v-app-bar .v-btn--icon`（图标颜色）；
- `customStyle` L131 r75-r77：`.posts-image-play`、`.posts-image-play--on`、`.posts-image-player`（播放控件外观）；
- `customStyle` L131 r141-r148：`.detail-thumb-nav`、`.detail-thumb-item`（导航/缩略图按钮容器）；
- `customStyle` L131 r128-r129：`.posts-image-count`（数量角标容器）。

因此，0.39.2 能提供的是**按钮/图标容器和主题色规则**，不是可直接复制的图标路径。把当前项目已有的 `searchIcon` 作为杂图按钮图标属于当前项目资产选择，不应写成“从 0.39.2 直接挪用图标”。

## 4. 0.39.2 中因当前功能设计未启用/删除的 UI 元素

### 4.1 有明确负例或明确现行边界的项目

| 0.39.2 元素/规则 | 精确位置 | 0.39.2 功能/外观 | 当前项目状态与依据 | 对杂图反查按钮的判断 |
| --- | --- | --- | --- | --- |
| `#locale-select` | L128 `prepareStyle` r4 | 固定右上角语言选择，粉色渐变、13px、6px 圆角 | 未启用。`tests/e2e/shell/topbar.spec.js:214-221` 明确“无界面语言切换入口”；设置抽屉 `:240-250` 也不含语言。 | 不移植；与当前产品边界冲突。 |
| `#wf-type-select` | L128 `prepareStyle` r5 | 固定右上角瀑布流类型选择，粉色渐变 | 浮动控件未启用；布局选择已迁移到设置抽屉 `src/web/shell/SettingsDrawer.vue:24-63`，右下角另有 `ViewFilterControl`（`src/web/waterfall/ViewFilterControl.vue:1-10`）；顶栏测试 `topbar.spec.js:41-43` 禁止把筛选搬入顶栏。 | 不恢复为顶栏浮动控件；若需要“按钮外观”可借其渐变，但不应借其定位和交互结构。 |
| `#enter-masonry`、`:hover`、`.enter-button-bottom` | L128 `prepareStyle` r1-r3 | 独立的固定定位“进入瀑布流”按钮；30px 高、6px 圆角、白字、`#ff758c→#ff7eb3` 渐变，悬停 `opacity:.8; transform:scale(1.05)` | 当前为原生 SPA，`App.vue:15` 直接渲染 `WaterfallPage`，不存在独立站点入口；顶栏动作表也没有进入按钮。 | 不移植 `position:fixed/z-index:99999/right/top` 或 30px 独立入口；只可把渐变、悬停透明度和圆角当作视觉参考。 |
| `#add-to-favs` | L129 `ydStyle` r3 | 收藏按钮图标放大/间距样式 | 未启用。`tests/e2e/waterfall/waterfall.spec.js:132-135` 断言无收藏/星标/favorite/收藏夹；`tests/unit/waterfall/preview-model.test.js:33-44` 明确 `f/F` 不实现。 | 不移植；不要给杂图按钮增加收藏语义。 |
| `.posts-image-checkbox` 及其选中态 | L131 `customStyle` r70-r72 | 卡片左上角 28×28 半透明勾选框，悬停或已勾选时出现 | 未启用。`src/web/waterfall/WaterfallCard.vue:5-6` 明确瀑布流不接多选；`tests/integration/settings/1079-keep-and-forbidden.test.mjs:33-37` 禁止 checkbox。 | 不移植；杂图结果页的“选择”是打开详情，不是批量勾选。 |
| `.posts-image-play`、`.posts-image-play--on`、`.posts-image-player`、`.dplayer-notice-list`、`.dplayer-bezel-icon` | L131 `customStyle` r75-r77、r50 | 卡片播放按钮、播放中颜色、内嵌视频播放器和播放器提示隐藏 | 未启用。当前预览对动画类返回 `animatable_excluded`（`src/web/waterfall/PreviewDialog.vue:194-197`；`tests/integration/preview/hd-fetch.test.js:108-125`）；`tests/e2e/waterfall/preview.spec.js:244-261` 还断言无自动播放/轮播/复制图像。 | 不移植；不要把播放控件或 DPlayer 作为杂图按钮模板。 |
| `.v-date-picker-table` 星期伪元素本地化 | L131 `customStyle` r35-r42 | 日期选择器星期表头中文 | 当前无日期选择器/时间区间筛选；`tests/e2e/waterfall/waterfall.spec.js:147-153` 断言无“时间区间/日期/起止/区间”。 | 不移植；杂图按钮不应附带日期筛选。 |
| `.export-tags-setting`、`.export-tags-wght-inp` | L131 `customStyle` r112-r115 | 标签导出设置区、权重输入框 | 未启用。`tests/e2e/waterfall/tag-display.spec.js:196-201` 明确详情标签区无导出/复制标签入口；`waterfall.spec.js:123-130` 同样禁止标签文本导出。 | 不移植；不要给杂图结果页新增导出标签控件。 |
| `.site_icon`、`.site_icon_fallback` | L131 `customStyle` r61-r62 | 20×20 站点图片图标；失败时以白字小方块回退 | 当前卡片右上角只显示站点简称：`WaterfallCard.vue:29-35` 使用 `.posts-image-type` 显示 `sourceId`；台账 `pending-user-requirements-20261219.md:187` 明确“卡片右上角仅站点简称”。 | 不移植；站点简称是现行权威表示。 |
| `.app-bar-tag-input` 及按钮左移规则 | L131 `customStyle` r85-r87 | 顶栏标签输入框，48px 高、24px 圆角、隐藏 slot 伪元素 | 当前顶栏搜索框是只读“当前勾选画师”输入（`TopBar.vue:19-22`），没有标签输入；顶栏动作区由 `ACTIONS` 固定顺序渲染。 | 不移植；不要用标签输入替代只读画师搜索。 |
| `.app-bar-glass`、暗色玻璃、自动隐藏 | L131 `customStyle` r125-r127 | 半透明毛玻璃顶栏、暗色变体、向下滚隐藏的 transform | 当前顶栏是实体 `appBar` 色板（`TopBar.vue:12`、`tokens.json:1-22`）；浏览器测试 `654-r13-topbar.spec.js:17` 断言浅色背景为 `rgb(246, 248, 252)`；显隐由独立 `sv-hidden` 处理（`TopBar.vue:242-254`）。 | 不建议为单个杂图按钮改动全站顶栏毛玻璃；会扩大影响面并与现行测试/性能边界冲突。 |
| `.refresh_posts_btn` | L131 `customStyle` r93 | 旧帖子列表刷新按钮，浅蓝底/深色字、无阴影 | 当前没有该旧列表刷新按钮；现有通用按钮色板已在 `actions.css` 覆盖同一组颜色。 | 不新增第二套按钮规则；若需要浅蓝底按钮，复用 `.yd-action`/现有 tokens。 |
| `.szuru-guide-btn`、`@keyframes szuru-guide-pulse` | L131 `customStyle` r123-r124 | 引导按钮三次脉冲阴影 | 当前没有该引导控件/脉冲；`src/web` 无实际使用。 | 不建议为常驻杂图入口加脉冲；若未来用于一次性引导，需另立交互需求。 |

### 4.2 未移植但没有明确“禁止”负例的项目

这些项目不能写成“因产品规则被删除”；更准确的说法是当前没有对应界面契约，是否加入需要新的产品授权。

| 0.39.2 元素 | 位置 | 当前状态 | 复用判断 |
| --- | --- | --- | --- |
| `#loading`、`.loading-object`、`object_one/two/three` | L131 `customStyle` r1-r11 | 当前没有全屏三点加载层；杂图页使用页面内“正在处理…”文字（`MiscSearchPage.vue:35`）。 | 仅在需要阻塞式加载遮罩时可参考紫色加载点；不是按钮主题。 |
| `.img_detail_tag_list .v-slide-group__content` 及自定义滚动条 | L131 `customStyle` r24-r34 | 当前详情使用 `PreviewToolbar` 的 `img-detail-tags`（`PreviewToolbar.vue:55`、`:251-262`）和普通滚动，不使用 slide-group。 | 可借滚动条样式，但当前不是缺失功能。 |
| `.posts-image-count` | L131 `customStyle` r128-r129 | 当前卡片无数量角标；杂图结果页用 `.panel__count`（`MiscGroupPanel.vue:6`、`:92-94`）显示数量。 | 若以后要做图片簇数量角标可借该容器样式；不要为杂图按钮重复造计数。 |
| `.detail-thumb-strip`、`.detail-thumb-row`、`.detail-thumb-nav`、`.detail-thumb-item` | L131 `customStyle` r130-r155 | 当前预览只有上一张/下一张按钮（`PreviewDialog.vue:33-40`），没有底部缩略图条；`src/web` 无 `detail-thumb` 实际使用。 | 若以后要把杂图详情改为缩略图条浏览，这组样式可直接参考；它不解决顶栏按钮图标问题。 |
| `.fancybox__caption` | L131 `customStyle` r97 | 当前使用自有 `PreviewDialog`/Vuetify 对话框，不使用 Fancybox。 | 不移植。 |
| `.wf-no-fit-screen` | L131 `customStyle` r78 | 当前预览使用四档缩放模型（`PreviewDialog.vue:72-73`、`PreviewImage.vue:47-56`），没有该旧包装类。 | 不移植；不要改变现有缩放契约。 |
| `.true-masonry`、`.virtual-waterfall > [data-index]` | L131 `customStyle` r79、r109 | 当前瀑布流使用 `WaterfallMasonry` 的 `.wf-grid`/justified 布局和可见区占位（`WaterfallMasonry.vue:1-5`、`:69-93`）。 | 当前已有等价布局模型；不重复引入旧类名。 |

### 4.3 已移植/已适配、不应误判为“删除”的项目

| 0.39.2 样式组 | 位置 | 当前对应实现 | 说明 |
| --- | --- | --- | --- |
| `.img_detail_loading`、`.img_scale_scroll`、`.img_scale_normal`、`.img_detail_scale`、`.img_detail_sample` | L131 `customStyle` r12-r23 | `src/web/waterfall/PreviewImage.vue:1-28`、`:165-231` | 类名和加载占位/缩放结构已按当前组件保留。 |
| `.img_detail_btn_color`、`.img_detail_tag`、`.img_meta_tag_list .img_detail_tag.tag_type_*` | L131 `customStyle` r89-r91、r105-r108 | `PreviewToolbar.vue:1-70`、`:171-291`；`tokens.json:102-130` | 详情按钮色、标签分类色和标签区已落地；当前标签隐藏/排序按项目裁决执行。 |
| `.posts-image-actions`、`.posts-image-type`、`.posts-image-wh` | L131 `customStyle` r67-r74 | `CardActions.vue:1-21`、`:53-89`；`WaterfallCard.vue:29-40` | 卡片悬停动作层、站点简称、分辨率角标已落地；多选 checkbox 未落地是有意边界。 |
| `.mm-masonry`、`.justified-container` | L129 `ydStyle` r18-r27；L131 `customStyle` r54-r59 | `WaterfallMasonry.vue:1-5`、`:69-93` | 当前用 `.wf-grid`/justified 计算实现同一比例瀑布流语义，不照搬旧选择器。 |
| `.blacklist_combobox` | L131 `customStyle` r47-r48 | `src/web/waterfall/BlacklistEditor.vue:14`、`:179-193` | 黑名单输入已适配为当前表单。 |
| `.preload_num` | L131 `customStyle` r49 | `src/web/shell/SettingsDrawer.vue:58-61` | 预加载张数输入已落地。 |
| `.poa_left_center`、`.poa_right_center` | L131 `customStyle` r43-r45 | `PreviewDialog.vue:33-40`、`:270-296` | 预览左右导航定位已落地。 |
| `.theme--light .v-btn:not(...)`、`.theme--light .refresh_posts_btn`、`.theme--dark .img_detail_btn_color ... .v-btn` | L131 `customStyle` r89-r93 | `src/web/shell/actions.css:1-29`（明确注释“0.39.2 customStyle 的普通操作按钮”） | 通用浅/暗按钮色板已经以 `.yd-action` 落地；这是最可直接参考的按钮主题基础。 |
| `.theme--light .v-app-bar` 的高度/底色/图标色 | L131 `customStyle` r80-r84 | `TopBar.vue:120-135`、`tokens.json:1-22` | 当前顶栏已采用 64px、`#f6f8fc`、浅色图标 `#5f6368` 等取值；`actions.css`/tokens 是当前权威实现。 |

## 5. 对“杂图反查按钮”的可挪用清单与评估

### 5.1 可直接作为主题参考的样式

#### A. `customStyle` 通用 Vuetify 按钮色板（首选）

- 位置：L131 `customStyle` r89-r93。
- 浅色：`background-color:#c2e7ff`、`color:#1a73e8`（详情按钮）或 `#001d35`（通用按钮）、`border-radius:10px`、`box-shadow:none`、`font-weight:500`。
- 暗色：`background-color:#ba68c8b3`、`border-color:#ba68c8b3`。
- 当前落地点：`src/web/shell/actions.css:1-29`；现有 tokens 也已有 `accent:#c2e7ff`、`previewButtonBackgroundDark:rgba(186,104,200,.7)`、`actionButtonText:#1a73e8`。
- 评估：**最适合**作为杂图按钮的浅/暗主题参考。当前顶栏按钮是原生 `<button class="topbar-actions__btn">`，不是 `v-btn`，不能直接套用 `.theme--light .v-btn` 选择器；应把色值转成 `.topbar-actions__btn` 的局部修饰或复用 `.yd-action` 的设计语言。
- 推荐边界：保留 40×40 顶栏几何、`aria-label`/`title`、悬停/按压态和滚动条；仅在需要强调“杂图反查”时增加浅蓝/暗紫填充，避免改动其他 7 个动作。

#### B. `#enter-masonry` 渐变 CTA（仅视觉参考）

- 位置：L128 `prepareStyle` r1-r3。
- 可用部分：`border-radius:6px`、`color:#fff`、`background:linear-gradient(to right,#ff758c 0%,#ff7eb3 100%)`、`transition:opacity,transform .2s`、`:hover{opacity:.8;transform:scale(1.05)}`。
- 不可直接照搬：`position:fixed`、`z-index:99999`、`right:16px;top:10px`、30px 独立入口高度及 `.enter-button-bottom` 定位；这些属于 userscript 页面入口，不属于当前 SPA 顶栏。
- 评估：**只作为“强调色 CTA”备选**。粉红渐变与当前顶栏蓝/紫体系相比更抢眼，若用于常驻按钮会形成全站唯一渐变；采用前需确认视觉风格并增加 `prefers-reduced-motion` 处理，不应默认套用。

#### C. `.sel_menu_btn` 紧凑文字按钮（仅文字按钮备选）

- 位置：L131 `customStyle` r63-r65。
- 取值：`min-height:32px`、`padding:0 16px`、`background-color:#ba68c833`、`border-width:0`、`border-radius:4px`、`font-weight:600`、`color:#8e24aa`、`text-transform:none`、`box-shadow:none`；图标色 `#8e24aa`。
- 当前状态：`src/web` 无实际 `sel_menu_btn` 使用；当前没有左侧主导航抽屉。
- 评估：如果杂图入口以后改成“图标 + 文字”的紧凑按钮，可参考其 32px 高度和紫色强调；当前是纯图标 40×40 顶栏按钮，**不建议**为了套用该样式改变布局。

#### D. `.refresh_posts_btn`（不建议单独立项）

- 位置：L131 `customStyle` r93。
- 取值：浅色 `#c2e7ff` 底/边框、`#001d35` 字、无阴影。
- 评估：与 A 的通用按钮色板重复；不要为杂图按钮复制出第二套浅蓝按钮规则，直接复用现有 `.yd-action`/tokens 即可。

#### E. `.szuru-guide-btn` 脉冲（不建议用于常驻入口）

- 位置：L131 `customStyle` r123-r124。
- 取值：三次 `box-shadow` 脉冲，颜色 `#ff5722` 透明渐变。
- 评估：可作一次性新手引导，不适合常驻杂图入口；会增加无意义的持续/重复动画，且当前项目没有该引导契约。

### 5.2 图标结论

- 0.39.2 三个允许样式函数**没有可直接复制的 SVG 路径或 icon font**；只能参考 `.v-icon`/`.v-btn--icon` 的颜色和容器尺寸。
- 当前项目已有 `searchIcon`（`src/web/material-icons.js:9`），语义上最接近“反查/搜索”。但 `TopBarActions.vue:35` 当前未导入 `searchIcon`，`:51-60` 的 `icons` 映射也没有 `misc-search`；因此当前按钮没有可见图标。
- 若后续获准实现，最小改动边界应是：在 `TopBarActions.vue` 为 `misc-search` 补一个图标映射（选择 `searchIcon` 或单独定义的专用路径），不要复制 0.39.2 的 `v-icon` 全局规则；图标路径属于当前项目资产，不应写成“0.39.2 直接挪用”。

### 5.3 推荐排序

1. **最小且一致**：保留当前 `.topbar-actions__btn` 的 40×40/透明/24px pill 体系，先解决 `misc-search` 图标缺失；图标可从现有 `searchIcon` 评估。
2. **需要更醒目但不改全站顶栏**：以 L131/customStyle r89-r93 的浅蓝/暗紫按钮色板做杂图按钮局部修饰；复用 `actions.css`/tokens，不引入第二套色值。
3. **需要强 CTA 强调**：仅在用户确认视觉方向后参考 `#enter-masonry` 的渐变和悬停缩放，不搬固定定位和独立入口。
4. **不采用**：语言选择、收藏、多选、视频/动画播放、日期区间、标签导出、站点图标、顶栏标签输入、毛玻璃顶栏、脉冲引导等未启用功能控件。

## 6. 证据索引

### 6.1 当前实现

- `src/web/App.vue:3-4,13-15,70-90`
- `src/web/shell/topbar-model.js:6-16`
- `src/web/shell/TopBar.vue:6-30,120-135,185-186,242-302`
- `src/web/shell/TopBarActions.vue:1-30,35,51-60,93-102,140-199`
- `src/web/shell/routes.js:20-22`
- `src/web/shell/actions.css:1-29`
- `src/web/shell/tokens.json:1-35,102-143`
- `src/web/material-icons.js:1-13`
- `src/web/waterfall/WaterfallCard.vue:5-6,29-40,183-311`
- `src/web/waterfall/CardActions.vue:1-21,53-89`
- `src/web/waterfall/WaterfallMasonry.vue:1-5,69-93`
- `src/web/waterfall/PreviewDialog.vue:33-40,194-197,247-296`
- `src/web/waterfall/PreviewImage.vue:1-28,165-231`
- `src/web/waterfall/PreviewToolbar.vue:1-70,171-291`
- `src/web/shell/SettingsDrawer.vue:24-63`
- `src/web/waterfall/ViewFilterControl.vue:1-10`
- `src/web/misc-search/MiscSearchPage.vue:1-83,269-328`
- `src/web/misc-search/MiscImageDetail.vue:1-48`
- `src/web/misc-search/MiscGroupPanel.vue:1-53`

### 6.2 约束/负例

- `artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md:179`：瀑布流右上角功能区新增可见入口，初步顺序最左；UI 对齐 Vue/Vuetify 和新版原件风格。
- `pending-user-requirements-20261219.md:187`：卡片右上角仅站点简称。
- `tests/unit/phase4/phase4-misc-search-entry-and-original.test.mjs:16-27`：入口首项与 `#/misc-search` 路由。
- `tests/e2e/shell/topbar.spec.js:28-43,214-221,240-250`：动作顺序、首项、筛选不搬顶栏、无语言切换。
- `tests/e2e/shell/654-r13-topbar.spec.js:17,20`：顶栏底色和首个动作可访问名称。
- `tests/e2e/waterfall/waterfall.spec.js:118-210`：无多图 URL 导出、无标签文本导出、无收藏、无随机/构图/时间区间/格式/大小/分辨率/评分/EXIF/复制链接/外部程序/路径复制/低资源模式/最近历史。
- `tests/e2e/waterfall/tag-display.spec.js:196-201`：详情无标签导出/复制标签入口。
- `tests/e2e/waterfall/preview.spec.js:235-261`：无多页模式、无自动轮播/自动播放、无图像复制。
- `tests/integration/settings/1079-keep-and-forbidden.test.mjs:33-37`：瀑布流不提供多选，禁止 checkbox。
- `tests/unit/waterfall/preview-model.test.js:33-44`：`f/F` 收藏键不实现。
- `tests/integration/preview/hd-fetch.test.js:108-125`：动画类返回 `animatable_excluded`。

### 6.3 0.39.2 原件

- `sources/SOURCE_RECORD.json:105-113`：0.39.2 登记、字节数、SHA-256 与只读处理规则。
- `sources/Yande.re 瀑布流浏览-0.39.2.user.js:128`：`prepareStyle`（本报告规则 r1-r5）。
- `sources/Yande.re 瀑布流浏览-0.39.2.user.js:129`：`ydStyle`（本报告规则 r1-r27）。
- `sources/Yande.re 瀑布流浏览-0.39.2.user.js:131`：`customStyle`（本报告规则 r1-r155）。

## 7. 本轮限制与剩余事项

- 本报告是静态只读调研，不是产品整改，也不是 UI 验收；未运行浏览器、未启动生产服务、未做真实外站查询。
- 当前按钮“图标为空”是源码事实，未在本报告中修复；修复方式、图标选择（现有 `searchIcon` 还是专用图标）以及是否需要强调色，属于后续实现授权范围。
- 0.39.2 的三个样式函数均为压缩单行，报告中的“规则序号”由只读解析得到；若后续原件版本变更，应重新核 SHA-256 与行号，不能沿用本报告数字。
- 当前工作树存在并行未提交改动；本报告未触碰这些文件。`src/web` 在本轮查看时无 diff，最终是否发生变化以后续 `git status`/`git diff` 为准。
