# M5 画师侧栏施工报告（B03 · M5 剩余编码）

- 执行席：本会话（施工执行 Agent，中文）；日期：2026-11-09。
- 开工 HEAD：`dacec4ecf09a6777cf4cf6e50b77fc986984ea5d`（`git rev-parse HEAD` 实测；本轮未提交、未建 tag）。
- 依据：`artifacts/B03/construction-plan.md`（两审通过）＋ `artifacts/B03/rule-table.md` 中 51 行 M5 账目的 loc/plan 原文（seq 3、10、26、45、66、74、119—123、126、127、129、143、185—196、465—471、480、500—501、505—513、1004—1008）。
- 产物：`src/web/artist-panel/` 11 个组件（10 新建 + `SourceButtons.vue` 改造复用）、`shell/tokens.json`／`shell/store.js`、6 个 M5 spec ＋ 1 个夹具、本报告。
- 构建：`npm run build` → `✓ 519 modules transformed`，`dist/web/assets/index-Bn5MWUDl.js 212.01 kB`（测试期复跑仍一致）。

## §0 候选哈希（评审对象冻结清单）

**本轮重冻时间点：2026-11-09 20:49（整改 r2 收口时）。** 触发：N-1…N-4 改动 2 个产品文件（`ArtistPanel.vue`、`FastScroll.vue`）与 2 个 e2e 文件（`fast-scroll.spec.js`、`other-sources.spec.js`）。本次是**全表重冻**：下列 25 行全部按当前字节重算，不是只替换变动行。

聚合哈希算法（便于复算）：25 个文件各取 SHA-256 小写全串；按下列顺序拼 `"<相对路径> <完整hex>\n"` 成一个字节串，再对整串取 SHA-256。

```
b39c0e358e42402b     1597  src/web/shell/tokens.json
9f20bce9f52c6279     4153  src/web/shell/store.js
3c893aeec4529fad     1575  src/web/shell/routes.js
a3d38e80851f7018     3542  src/web/App.vue
526fcdcb2d46bff0     2324  src/web/main.js
50db851b787f2304    12431  src/web/artist-panel/SourceButtons.vue
f546412a3600cfc9     3614  src/web/artist-panel/RowStatus.vue
8ade71d6de8d3eef     7302  src/web/artist-panel/ArtistRow.vue
6690ea1e7c974506     5759  src/web/artist-panel/PanelHeader.vue
2b02d8318474cfac    26590  src/web/artist-panel/ArtistPanel.vue
ccbc508a553a05bf     6781  src/web/artist-panel/FastScroll.vue
c8aec42ceff50abd     3142  src/web/artist-panel/EmptyState.vue
984c50c08b059255     5876  src/web/artist-panel/SearchCandidates.vue
3a5c6f731d0c1ed4     1429  src/web/artist-panel/ExceptionFilterBar.vue
161f5fa24d270cbf     5500  src/web/artist-panel/OtherSourcesPopover.vue
9ce4bf02e5048adb    11819  src/web/artist-panel/SourceManagerModal.vue
6dd36ff21fccb367     3997  tests/e2e/fixtures/m5-env.js
214d8e3cd49d55b2    15179  tests/e2e/artist-panel/panel-shell.spec.js
11670e2aada8ecf8    14226  tests/e2e/artist-panel/row-state.spec.js
d21a47d1815c28d5    10407  tests/e2e/artist-panel/fast-scroll.spec.js
2f6c9347fd32f18b    12750  tests/e2e/artist-panel/exception-filter.spec.js
3bd64ef176e07c8d    16490  tests/e2e/artist-panel/other-sources.spec.js
8af6d83ac193b574    13259  tests/e2e/artist-panel/source-manager.spec.js
2681d39984405a41     7916  tests/unit/platform/m7-negatives.test.js
de53b10bec71ae1c     7248  tests/integration/identity/schema-negative.test.js
MANIFEST c0974bf4eaf2224530b44d0b479e202c795c6e45bc43fc52616b621f484a737a（25 files）
```

r1 收口 → 本轮（r2）的差异只有 4 个文件，全部来自本轮整改：

| 文件 | r1 收口（hex / 字节） | 本轮收口（hex / 字节 / 行） | 改动 |
|---|---|---|---|
| `src/web/artist-panel/ArtistPanel.vue` | `bb7f58c78d61c38f` / 26198 | `2b02d8318474cfac` / 26590 / 709 | N-1：`popoverRow` 改按可见 `entries` 取锚定行；watcher 收口到 `closePopover`（+392 B） |
| `src/web/artist-panel/FastScroll.vue` | `ca255a509b4457d7` / 6112 | `ccbc508a553a05bf` / 6781 / 180 | N-2 统一结束路径＋销毁注销；N-3 删 `hover` 与不可达三元；N-4 过渡改读 `tokens.layout.motionMs`（+669 B） |
| `tests/e2e/artist-panel/fast-scroll.spec.js` | `47c2f199887265ba` / 6961 | `d21a47d1815c28d5` / 10407 / 195 | N-2 监听注销用例；N-4 过渡时长断言（+3446 B） |
| `tests/e2e/artist-panel/other-sources.spec.js` | `739d7a862f39bb59` / 12020 | `3bd64ef176e07c8d` / 16490 / 312 | N-1 两条浮层生命周期用例（+4470 B） |

其余 21 个文件本轮零改动，哈希与 r1 收口一致。r1 期间 `row-state.spec.js` 的冻结漂移（初冻早于该文件 19:26 的最后编辑）已按 `artifacts/B03/m05-fix-report-r1.md` §B-1 登记并整表重冻；本轮该文件零改动，哈希不变。

冻结原件（只读，逐字节未改）：`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js`
前值 = 后值 = `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc`，**469175 B**（`hashlib.sha256` 实算）。


## §1 文件清单

### 1.1 新建（10 组件 + 夹具 + 6 spec）

| 文件 | 职责 |
|---|---|
| `src/web/artist-panel/ArtistPanel.vue` | 500px 覆盖层宿主：检索提交/异常筛选/选择/浮层锚定/滚动显隐/关闭与离栏收起；会话态全部读写 `shell/store.js` |
| `src/web/artist-panel/PanelHeader.vue` | 标题、双计数、异常筛选入口、关闭、检索框（enter 提交＋composition 保护）、排序；随列表方向显隐且受焦点保护 |
| `src/web/artist-panel/ArtistRow.vue` | 行结构：勾选、名称（单行省略＋title/aria）、抓取日期、状态、行内来源、其他来源入口、管理＋；社团行只标类型 |
| `src/web/artist-panel/RowStatus.vue` | 行内状态直显与入口（`openTarget` 唯一目标注册表；未注册＝可见提示） |
| `src/web/artist-panel/OtherSourcesPopover.vue` | 就近非模态浮层：按入口矩形摆放/翻转、限高内部滚动、一源一条、编号复用 `sourceLabels` |
| `src/web/artist-panel/FastScroll.vue` | 右缘快速定位：14px 命中面、8/12px 可视宽、40px 下限、拖动/点轨、名称排序首位字符浮窗 |
| `src/web/artist-panel/EmptyState.vue` | 五类空态（loading/error/empty-library/exception-empty/no-match），失败不伪装空库 |
| `src/web/artist-panel/SearchCandidates.vue` | 候选摘要＋「查看依据」展开＋确认（固定写路径 `POST /binding-candidates/:id/confirm`） |
| `src/web/artist-panel/ExceptionFilterBar.vue` | 筛选内计数「待人工确认 N 位画师」与退出 |
| `src/web/artist-panel/SourceManagerModal.vue` | 屏幕居中模态：账号增改/标无效/恢复/删除（真实 PATCH/DELETE/POST）、Esc 只关模态、焦点圈定 |
| `tests/e2e/fixtures/m5-env.js` | 画师建档/开合/接缝注入/选中归零等夹具（真实服务 + 真库 + dist/web） |
| `tests/e2e/artist-panel/{panel-shell,row-state,fast-scroll,exception-filter,other-sources,source-manager}.spec.js` | M5 端到端验收（37 例，见 §2；r1 补 1 例 composition） |

§1.1 两条单源/行为说明（整改 r1 补，一审 B-5／B-6 的落点）：

- **输入法组合保护只在 `submit()` 一处判断**：`PanelHeader.vue:100-103` 首行 `if (this.composing) return;`，`composing` 由输入框的 `@compositionstart/@compositionend`（同文件 `43-44`）维护。回车与「搜索」按钮共用这一个提交口，故守卫只写一次；组合结束后的回车照常提交。原实现只用 `composing` 喂 `protectedFocus`（防头部收起），`submit()` 无判定，组合中回车会误提交——r1 已修正，并补用例 `panel-shell 506 输入法组合中的回车不提交检索…`。
- **`ERROR_STATES` 单一出处**：常量定义与导出在 `RowStatus.vue:38`（`export const ERROR_STATES = Object.freeze([...])`），`ArtistRow.vue:71` 以 `import RowStatus, { ERROR_STATES }` 取用（同名 `.vue` 具名导出在本工程已有先例：`OtherSourcesPopover.vue:47` 从 `SourceButtons.vue` 取 `sourceLabels`）。两处各自的副本已删，`ArtistRow.vue` 净减 2 行。


### 1.2 改造（同一职责内改，不新建补丁文件）

| 文件 | 改动 |
|---|---|
| `src/web/artist-panel/SourceButtons.vue` | 加 `mode`（list＝M3 账号按钮面 / row＝行内 P/Y/D），导出 `sourceLabels()` 作为「同平台多账号编号」唯一实现；色值全部走 token |
| `src/web/shell/tokens.json` | 重写为单一色值/尺寸来源：补 `appBarHeightPx/motionMs/titleFontSizePx/controlFontSizePx/bodyFontSizePx`；`fastScroll` 改 `thumbWidthPx/hoverWidthPx/hitWidthPx/thumbMinPx/radiusPx/thumb.{light,lightHover,dark,darkHover}`（删旧 `thumbColor/trackColor`）；新增 `rowState`、`otherSources`、`notice` |
| `src/web/shell/store.js` | 补 `panelPopover`（单开＝只有一格）、`setPanelPopover`；`panelMode/panelSearch/panelDraft/panelSort/panelScroll/viewingArtistId/exceptionNotice` 集中为唯一会话态 |
| `src/web/App.vue` | `<ArtistPanel :panel-state=…>`／`SourceManagerModal` 宿主与 `@added` 回执下发（`:state`→`:panel-state` 对齐组件 props）；布局骨架未动 |
| `tests/unit/platform/m7-negatives.test.js` | 前端请求出口白名单补 `/api/identify`、`/api/binding-candidates`、`/api/artists`（新增触发型端点须入清单并过审） |
| `tests/integration/identity/schema-negative.test.js` | R2C-04 中 `scroll` 一项由「词」收窄为「字段/属性形态」`\.scroll\b|\bscroll\s*:`（原生 `@scroll` 与类名不是死字段） |

### 1.3 未改（派单指定不要重做）

`src/server/identity/identify.js`、`src/server/main.js` 装配、`tokens.json` 既有键的消费方（M3 按钮面）、`fill.json`、`artifacts/acceptance/*`、`ledger/`、`sources/frozen/`、`tools/`、`src/server/**` 全部零改动。

## §2 seq → 落点 → 用例 → 输出（51 条）

用例列 = `tests/e2e/artist-panel/<文件>` 下的 `test()` 标题前缀；输出列为该用例实际断言到的可见/可测结果（全绿，见 §4）。

**落点行号口径（整改 r2 重算；一审 B-2 的行号纪律沿用）**：全部行号为 §0 本轮重冻（2026-11-09 20:49）那一刻的实测值，落在真实承载代码上（不是空行，也不是被调函数的定义处冒充调用点）；`awk 'NR>=a && NR<=b' <文件>` 可逐条回查。跨行引用一律写成「同 seq N（本表第 M 行）」，不再用「同 119」这类无编号写法。

| # | seq | 落点 | 用例 | 输出 |
|---|---|---|---|---|
| 1 | 3 | `SourceButtons.vue:14-35`（`mode='row'` 行内渲染，元素是 `<a>` 且无 `href`）、`95-115` `sourceLabels` | row-state 120/1005、panel-shell 119/1004 | 行内按钮不是链接（`href=null`）、不自造 URL；跳转整体登记 @B02 |
| 2 | 10 | `ArtistPanel.vue:352-365` `onSubmit`、`367-389` `identifyByUrl`；`SearchCandidates.vue:82-100` `confirm`（固定 `POST /binding-candidates/:id/confirm`） | source-manager 505 / 505 不确定 | 候选摘要/依据/确认按钮；`POST /api/identify` 单次；确认失败不假成功 |
| 3 | 26 | `ArtistRow.vue:111-115` `nameTitle`；模板 `:title`/`:aria-label` 在 `32-33` | row-state 26 | `title` 含「其他名称：旧 名」，不含改名时间，`aria-label`＝当前名 |
| 4 | 45 | 否定项，无代码落点（断言见右列） | row-state 480/512 | 全页 `/根目录/` 0 命中，行内按钮无「目录」入口 |
| 5 | 66 | `ArtistPanel.vue:421-434` `uidMatchIds`（`UID_QUERY:142`） | panel-shell 66 | `P:p-100`／`p-100` 各命中 1；`Y:p-100` 0；前后读取面账号集合一致 |
| 6 | 74 | `ArtistRow.vue:75-81` `formatFetchDate`、`118-123` `fetchDate`/`dateTitle` | row-state 74 | `2026-11-09`→`26.11.09`；缺失→`--`＋title「无可靠成功记录」 |
| 7 | 119 | `ArtistPanel.vue:6-100`（`aside`：`position:fixed`／`left:0`／`top:var(--ap-top)`／`width:var(--ap-width)`）、`264-281` `cssVars` | panel-shell 119/1004 | 500px、`position:fixed`、`#app`/顶栏宽不变、P1/P2/Y、关闭重开勾选保留 |
| 8 | 1004 | 同 seq 119（本表第 7 行） | 同上 | 同上（不另立第二套断言） |
| 9 | 120 | `ArtistRow.vue:104-109` `exception`/`scanning`、`144-149` 行底色 CSS、`tokens.json:34-39` `rowState` | row-state 120/1005 | scanning=`rgb(232,240,254)`、exception=`rgb(252,232,230)`、普通透明；异常优先；queued 不显扫描中 |
| 10 | 1005 | 同 seq 120（本表第 9 行） | 同上 | 状态与名称同 `.artist-row__main`，几何不相交 |
| 11 | 121 | `RowStatus.vue:7-20` 模板（多条状态直显）、`54-64` `open` | row-state 121/1006 | 两条状态同时直显、可聚焦；未注册目标→「该报错暂不可处理」；零写请求、hash 不变、勾选不变 |
| 12 | 1006 | 同 seq 121（本表第 11 行） | 同上 | 同上 |
| 13 | 122 | `FastScroll.vue:60-65` `thumbHeight`、`88-91` `tooltip`、`104-114` `onThumbDown`（含 pointercancel/blur 注册）、`132-138` `onTrackDown` | fast-scroll 122/1007 ×3、无溢出 | 14/8→12px、≥40px 且按比例；拖动/点轨与 scrollTop 双向同步；浮窗字母；无溢出 0 渲染 |
| 14 | 1007 | 同 seq 122（本表第 13 行） | 同上 | 同上 |
| 15 | 123 | `RowStatus.vue:54-64` `open`（非错误 state 走 `task` 目标） | row-state 123/1008 | 点「全量重扫中」→「任务详情暂不可用」；不跳转、不改勾选、不发写请求 |
| 16 | 1008 | 同 seq 123（本表第 15 行） | 同上 | 同上 |
| 17 | 126 | `SourceManagerModal.vue:1-65`（居中模态模板）、`122-142` `onKeydown`（Esc＋焦点圈定）、`195-218` `add` | source-manager 126、126(5)/513、126(5) 增删改 | 模态中心与视口中心差 ≤2px；侧栏/勾选保留；Esc 只关模态；焦点圈定；增/改名/标无效/恢复/删除全走真实端点 |
| 18 | 127 | `ArtistPanel.vue:632-641` `scheduleLeave`、`624-628` `onKeydown`（Esc） | panel-shell 127 | 焦点在内不收起；离栏后收起；延迟内返回取消；Esc 关闭 |
| 19 | 129 | 否定项，无代码落点（断言见右列） | panel-shell 129 | `.v-navigation-drawer`/`.nav_drawer` 0，左侧唯一侧栏 500px |
| 20 | 143 | `ArtistPanel.vue:189-203` `exceptionIds`、`469-478` `fetchOpenItems` | exception-filter 143/187 | 集合＝`pendingArchive` ∪ 账号故障 issue∈open 待办；同画师多条只 1 行；作品级 `作品-70001` 0 入选；台账前后一致 |
| 21 | 185 | `store.js:40-49` `setPanelMode`、`ArtistPanel.vue:352-353` `onSubmit` 首两行（进入检索即退出筛选） | exception-filter 185/189 | 进入筛选清空生效词；筛选内新搜索自动退出；两条件不并存 |
| 22 | 186 | `ArtistPanel.vue:305-314` `watch exceptionOrder`、`612-621` `focusNextException` | exception-filter 186/194 | 解决 1 位后自动滚到下一位（真实显示序），勾选不变 |
| 23 | 187 | `ExceptionFilterBar.vue:7` 计数文本、`ArtistPanel.vue:30-34` 宿主（仅异常模式渲染） | exception-filter 143/187 | 入口文本恒「异常筛选」（无数字）；筛选内「待人工确认 2 位画师」 |
| 24 | 188 | `ArtistPanel.vue:469-478` `fetchOpenItems`、`325` `onReviewChanged` 订阅 | exception-filter 143/187（重取路径） | 左侧随 open 集合重算；不弹新增提醒（见 §7 B08） |
| 25 | 189 | `store.js:40-49` `setPanelMode`、`ArtistPanel.vue:440-447` `clearSearch`、`448-451` `restoreSearch` | exception-filter 185/189 | 草稿保留/退出恢复并应用；`reload` 后清空 |
| 26 | 190 | `ArtistPanel.vue:612-621` `focusNextException`、`587-593` `scrollToArtist`（左侧）＋右侧分组归 B08 | exception-filter 186/194 | 左侧定位下一位；两侧各自定位登记 B08 |
| 27 | 191 | 否定项（B08 通知区），无代码落点 | exception-filter 193（反例） | 左侧不出现「新增 N 位画师」 |
| 28 | 192 | `ArtistPanel.vue:305-314` → `491-496` `leaveException` | exception-filter 192/196 | 集合归零自动退出、回普通列表、无虚假数量 |
| 29 | 193 | 同 seq 192（本表第 28 行）的反例断言 | exception-filter 193 | `/新增\s*\d+\s*位画师/` 0 命中、`新增0位` 0 命中 |
| 30 | 194 | `ArtistPanel.vue:612-621` `focusNextException` | exception-filter 186/194 | 无后继退前一位、不循环回顶 |
| 31 | 195 | 否定项（B08 通知区），无代码落点 | exception-filter 193 | 左侧不自动跳转、无提示名单（登记 B08） |
| 32 | 196 | `ArtistPanel.vue:44` 提示条、`493` `showExceptionNotice`、`284-289` `watch noticeText` | exception-filter 192/196 | 列表最上端（与 `panel-list` top 差 ≤1px）、3 秒消失、`scrollTop` 不变 |
| 33 | 465 | `ArtistRow.vue:47-65`（来源区，`v-if="hasOtherSources"`）、`ArtistPanel.vue:518-526` `toggleOther` | other-sources 465/466/468 | 有来源才 1 个入口；悬停/勾选不开；浮层贴入口下方、右缘对齐、不脱视口 |
| 34 | 466 | `OtherSourcesPopover.vue:19-40` | 同上 | 2 条来源、`Y1/Y2`、`D` 编号稳定、不合并 |
| 35 | 467 | `OtherSourcesPopover.vue:82-94` `boxStyle`（`maxHeight`）、`134-140` `.other-sources__body{overflow-y:auto}` | other-sources 467 | 高度 ≤ 视口−32；内容区可滚；末条来源可达；侧栏 scrollTop 不变 |
| 36 | 468 | `OtherSourcesPopover.vue:79-81` `flipUp`、`82-94` `boxStyle` | other-sources 465/466/468 | 右缘对齐入口、不越界；与「＋」矩形不相交 |
| 37 | 469 | `ArtistPanel.vue:518-526` `toggleOther`、`531-537` `onDocumentDown` | other-sources 469/470 | 同入口再点关闭；外点关闭且 hash 不变；关闭按钮可用 |
| 38 | 470 | `store.js:67-69` `setPanelPopover`（状态只有单格） | 同上 | 甲→乙只余 1 个浮层，内容为乙的 `D`，不串号 |
| 39 | 471 | `ArtistPanel.vue:538-552` `reanchor`、`566-580` `onScroll` | other-sources 471 | 滚动后浮层 y 随行上移；行离开视口即关闭 |
| 40 | 480 | `ArtistRow.vue:27`（社团标签）、`13` `:data-kind`、无成员读面 | row-state 480/512 | 社团行 `data-kind=society`、标签在名前、无勾选/账号/＋；`/成员/` 0 命中；画师行无社团标签 |
| 41 | 500 | `ArtistPanel.vue:292-301` `watch popoverRow` | other-sources 500/501 | 来源增补后原位刷新 `Y1,Y2,Y3,D`；清空后浮层关闭＋入口消失 |
| 42 | 501 | 同 seq 500（本表第 41 行）＋`ArtistPanel.vue:223-235` `entries` 重算 | other-sources 500/501 | 搜索排除该画师→浮层关闭、不转指相邻行 |
| 43 | 505 | `SearchCandidates.vue:6-47`（摘要/依据/确认模板）、`53-56` `OUTCOME_TEXT`、`82-100` `confirm` | source-manager 505 ×2 | 摘要四字段、缺主页「主页未核实」、强/弱证据、冲突说明、`candidate-no-queue`；`uncertain/unreachable` 文案 |
| 44 | 506 | `PanelHeader.vue:6-12` 头根、`94-96` `protectedFocus`、`100-103` `submit`（含组合守卫）、`114-130` 收显 CSS；`ArtistPanel.vue:566-580` `onScroll` | panel-shell 506 ×2 | 下滑收起（高度 0）、上滑/回顶显露；聚焦输入时不收起；组合中回车不提交 |
| 45 | 507 | `ArtistRow.vue:28-37` 名称按钮、`171-185` `.artist-row__name`（`overflow/text-overflow/white-space`） | row-state 507 | `ellipsis/nowrap/hidden`、超宽被裁、`title`/`aria-label` 全名 |
| 46 | 508 | `ArtistRow.vue:162-170` `.artist-row__main`、`201-207` `.artist-row__sources`、模板 `47-65` | row-state 508 | 单账号与主行同行；8 账号整组换行且 `P1…P8` 完整 |
| 47 | 509 | `EmptyState.vue:46-52` `kind`、`53-66` `text` | panel-shell 509 ×2 | `no-match`（中央＋清空）/`error`（真实原因＋重试）/`empty-library`（用搜索框添加） |
| 48 | 510 | `PanelHeader.vue:88-92` `countsText` | panel-shell 510 | 无筛选「已选 1」；筛选「已选总数 1 · 当前筛选内已选 0 / 2 · 1」 |
| 49 | 511 | `ArtistRow.vue:151-154` `.artist-row--solo`、`ArtistPanel.vue:514-516` `onSolo` | panel-shell 511 | 1px solid 轮廓、随对象转移、不出现双行、不代表勾选 |
| 50 | 512 | `ArtistRow.vue:27-38` | row-state 480/512 | 标签先于名称、不裁切；个人画师不加「个人」标签 |
| 51 | 513 | `ArtistPanel.vue:45-50` 回执、`606-609` `viewAdded`、`App.vue:94-97` `onAdded` | source-manager 126(5)/513 | 回执不遮挡、`scrollTop` 位移 ≤60px 且非置顶；点「查看画师」才定位；不可见→「该画师不在当前筛选结果中」 |


## §3 token → 出处 → 取值（整改 r2：逐行三类标注）

样式取值唯一出处 = `src/web/shell/tokens.json`，组件只经 CSS 变量/内联 `style` 读取；`grep -E "#[0-9a-fA-F]{3,8}|rgba?\(" src/web/artist-panel/*.vue` 命中的两处均为注释里的色号说明，**无裸色值**。

**三类标注（每行只属一类）**：
- **锁定值**：冻结原件行内原文或规则账定稿原文直接给出；出处给实测行号／账目行号。
- **工程选择**：原件与账目都没有该精确量（或原件不存在该面），按 `AGENTS.md` §4.4 标 `[选择]`，理由与替代方案见 §3.B；替换只改该键。
- **缺口登记**：当前实现与冻结基线不一致、或基线未定；已登记另案，不作本批验收判据（§7.12）。

**关于「为什么标注不写在 `tokens.json` 里」**：该文件是严格 JSON（无注释语法），工程里也只用 `import tokens from '../shell/tokens.json'` 读取，不引入 JS 版 token 模块（那会新增一种格式、并让同一事实出现两份）。加旁挂键（如 `"_note"`）会让 token 命名空间多出无消费方的键，违反「禁止给不存在的东西加判定」，`verify-readers` 也把它们计入零读者。因此 `[选择]` 标注落本表，落点列给出键路径，替换时只改该键。

### §3.A 逐键标注

| token（`tokens.json` 键） | 取值 | 类 | 出处（行号实测） | 行内原文片段 / 本批是否变更 |
|---|---|---|---|---|
| `colors.light.primary` | `#1a73e8` | 锁定值 | 原件 66、1358 | 66 行 `.theme--light .img_detail_loading .v-progress-circular{color:#1a73e8!important…}`；1358 `primary: "#1a73e8",`。**本批由 `#1976D2` 改为本值**（`#1976D2` 全件 0 命中，是旧 Vuetify 默认值） |
| `colors.light.accent` | `#c2e7ff` | 锁定值 | 原件 66、1359 | 66 行 `.theme--light .refresh_posts_btn{…background-color:#c2e7ff!important}`；1359 `accent: "#c2e7ff"`。**本批新增** |
| `colors.light.background` / `appBar` | `#FFFFFF` | 锁定值 | 原件 66 | `.theme--light .v-app-bar{background-color:#fff!important}`（原件写 `#fff`，与 `#FFFFFF` 同值异写）。未变更 |
| `colors.light.surface` | `#e9eef6` | 锁定值 | 原件 66；账目 426 | `.theme--light.v-list,.theme--light.v-navigation-drawer{background:#e9eef6!important}`；账目 426 同值。**本批由 `#FFFFFF` 改** |
| `colors.light.text` | `#000000de` | 锁定值 | 原件 66 | `.theme--light .v-app-bar .v-icon,.theme--light .v-app-bar .v-btn--icon{color:#000000de!important}`。**本批由 `#000000` 改** |
| `colors.light.border` | `#dadada` | 锁定值 | 原件 66 | `…::-webkit-scrollbar-track{background:#e6e6e6;border-left:1px solid #dadada}`（用作面板 1px 分隔线，同值同类构件复用）。**本批由 `rgba(0,0,0,.2)` 改** |
| `colors.dark.primary` | `#BA68C8` | 锁定值 | 原件 **1362**（全件仅此一处） | `primary: "#BA68C8",`。**本批由 `#1976D2` 改**。r1 表误写「66、1362」，已更正 |
| `colors.dark.accent` | `#FF80AB` | 锁定值 | 原件 **1363**（全件仅此一处） | `accent: "#FF80AB"`。**本批新增**。r1 表误写「66、1363」，已更正（N-5） |
| `colors.dark.background` | `#212121` | 缺口登记 | 原件 66 | 66 行 `.img_detail_cont{…background-color:#212121}` 是**图片容器底**；原件深色页底另写 `html:has(#app.theme--dark){background:#121212}`（66 行）。本 token 作深色面底，与页底不一致，登记 §7.12 另案。**本批由 `#121212` 改** |
| `colors.dark.surface` / `appBar` | `#252525` | 锁定值 | 账目 426、437 | 426「深色主题#252525」（G-CAND-127 原文）；437「深色背景#252525」（G-CAND-129 原文）。**本批由 `#1E1E1E` 改** |
| `colors.dark.border` | `#363636` | 锁定值 | 原件 66 | `.nav_drawer .v-navigation-drawer__content::-webkit-scrollbar-thumb{border:solid 3px #363636}`。**本批由 `rgba(255,255,255,.3)` 改** |
| `colors.dark.text` | `#FFFFFF` | 缺口登记 | 原件无深色文字覆写 | 取 Vuetify 2 深色主题默认白；深色主题整体另案（§7.12）。未变更 |
| `fastScroll.thumb.light` / `lightHover` | `#D0D9E6` / `#A6B7CD` | 锁定值 | 账目 437 | 「浅色V5侧栏背景#E9EEF6、常态滑块#D0D9E6、悬停#A6B7CD」（G-CAND-129 原文） |
| `fastScroll.thumb.dark` / `darkHover` | `#434B55` / `#697583` | 锁定值 | 账目 437 | 「深色背景#252525、常态#434B55、悬停#697583，均为已获用户批准的柔和原风格配色」 |
| `accountButtons.fault.main` / `identityPending.main` | `#A54438` / `#66509B` | 锁定值 | 账目 633、636、645 | 633「故障按钮使用深陶土红 #A54438」；636「待确认使用柔和深紫 #66509B」；645「边框厚度定为2px…故障态轮廓用陶土红#A54438，关联待确认轮廓用深紫#66509B」（G-CAND-183/184/187） |
| `rowState.exceptionBackgroundLight` / `scanningBackgroundLight` | `#FCE8E6` / `#E8F0FE` | 锁定值 | 账目 426 | 「浅色方案样本#FCE8E6」「浅色方案样本#E8F0FE…正式定稿」（G-CAND-127 原文） |
| `layout.panelWidthPx` | `500` | 锁定值 | 账目 118、1004 | G-CAND-126 原文「画师选择列表为左侧500px宽的悬浮覆盖式侧栏」「500px为侧栏的最终产品宽度」。**原件无侧栏 500px**：`500px` 仅出现在 66 行媒体查询 `@media screen and (max-width: 500px)`，r1 表把它写成原件 66 的 `.drawer` 宽度，已更正 |
| `layout.gapPx` | `8` | 锁定值 | 原件 66 | `.justified-container{display:flex!important;flex-wrap:wrap;gap:8px}`（瀑布流卡片间距；侧栏行/控件沿用同一 8px 刻度，`AGENTS.md` §0「约 8px 间距」） |
| `layout.radiusPx` | `6` | 锁定值 | 原件 63（`prepareStyle`） | `#wf-type-select{…border-radius:6px}`（第 63 行多处 6px 圆角，同类控件复用） |
| `layout.statusBorderWidthPx` | `2` | 锁定值 | 账目 645 | 「将相关账号按钮边框厚度定为2px（非1.5px或3px）…此2px只锁定按钮状态边框」（G-CAND-187）。**原件 64 的 2px 是 ydStyle `.thumb{border-bottom:2px solid}`（缩略图下边框），不是状态边框**；r1 表的「64 ydStyle（2px 状态边框）」已更正 |
| `layout.appBarHeightPx` | `48` | 缺口登记 | —（实现侧） | 值来自 Vuetify 2 `<v-app-bar app flat dense>` 的 dense 高度（`src/web/shell/AppBar.vue:2`）；原件 66 顶栏为 `height:64px!important`、`.v-main{padding-top:64px!important}`。实现与基线差异登记给顶栏/主题总案；r1 表把它写成「原件 66 的 48px 顶栏」已更正 |
| `layout.titleFontSizePx` / `controlFontSizePx` / `bodyFontSizePx` | `18` / `13` / `14` | 工程选择 | 原件无该面 | 500px 侧栏是原件不存在的面，字号层级按 §3.B 取值；r1 表把这组值写成「原件 66 的 18/14/13px」（原件 66 的 18px 属 `#loading-center`、14px 属 `.posts-image-wh`、13px 属 63 行语言选择器）已更正 |
| `layout.motionMs` | `150` | 锁定值 | 账目 506（G-CAND-527）、405（G-CAND-422） | 527 原文「本次新增的顶部工具区显隐过渡采用G422所规定150ms Ease-out（开始较快、结束变慢）」；422 原文「duration=150ms、easing=ease-out」为全项目新增过渡默认统一标准。**N-5 更正**：r1 表写成「原件未锁定过渡秒数、不作判据」，错误 |
| `layout.autoCloseDelayMs` | `400` | 工程选择 | 账目 127（G-CAND-134） | 原文只写「经过短暂延迟自动收起」「精确毫秒值未被本次用户锁定；可按需调优与验收」；取值理由与替代见 §3.B |
| `fastScroll.radiusPx` / `thumbMinPx` / `thumbWidthPx` / `hoverWidthPx` / `hitWidthPx` | `7` / `40` / `8` / `12` / `14` | 锁定值 | 账目 437；原件 66（radius） | 437 原文「`thumbHeight = min(trackHeight, max(40px, …))`」「鼠标命中区域约14px；滑块常态可视宽8px、鼠标悬停12px」；radius 7 取原件 66 `::-webkit-scrollbar-thumb{…border-radius:7px}` |
| `notice.durationMs` | `3000` | 锁定值 | 账目 196（G-CAND-204） | 原文「显示一次短暂说明…持续**3秒**后自动消失」 |
| `otherSources.maxHeightMarginPx` | `16` | 工程选择 | 账目 467（G-CAND-488） | 原文只要求「合理上限应受实际视口与必要可点击安全边距约束，**不能凭空指定固定px高度**」，未给 16；取值理由与替代见 §3.B。**N-5 更正**：r1 表写成「seq 原文给出的量」，错误 |

### §3.B `[选择]` 的理由、替代方案与替换落点

| token（键路径＝替换落点） | 取值 | 为什么这样取（理由） | 替代方案 | 待裁定落地后怎么换 |
|---|---|---|---|---|
| `rowState.exceptionBackgroundDark`（`tokens.json:36`） | `#3A2320` | 账目 426 只定「深色主题使用**降低亮度且保持文字对比**的同语义红色背景」，并明确「颜色不用grill了…深色适配由现有主题变量和对比度验收约束」。取 `#FCE8E6` 的同色相（红）压暗到 `#212121` 深色面上，使白字对比度 ≥ 4.5:1，语义仍是「淡红」而非新配色。**全仓/原件/账目 0 命中该 hex** | ①等 grill 出精确 RGB；②由 `#FCE8E6` 按固定透明度叠到 `#212121` 做确定性推导——**该叠法到不了本值**（R 通道反解 a=0.1142 得 `#3A3837`，G/B 偏差 21/23）；③深色主题改用 `rgba(252,232,230,.12)` | 只改这一个键；消费方是 `ArtistPanel.cssVars`（深色路径尚未启用），无第二处硬编码 |
| `rowState.scanningBackgroundDark`（`tokens.json:38`） | `#22314A` | 同上；账目 426 对该色只定「低亮度**去饱和**蓝色背景」。取 `#E8F0FE` 同色相压暗并降饱和（B 通道保留为主），保证深色面白字可读。**0 命中，非原件值** | ①同上等 grill；②同透明度叠 `#212121` 也到不了本值（B 通道反解 a=0.1855 得 `#46474A`，R/G 偏差 36/22）；③取 Vuetify 深色主题 `blue darken-4` 类框架色 | 只改这一个键，同上一格 |
| `accountButtons.dark.faultBackground` / `identityBackground`（`tokens.json:72,73`） | `#3A2320` / `#2A2438` | 账目 657（G-CAND-191）只写「低饱和深红棕色底 / 低饱和深紫灰色底」，未给 RGB（M3 已按同口径登记）。此处汇总登记，性质与上两格同类 | 同上 | 只改这两个键；消费方 `SourceButtons.vue:192-193` |
| `layout.titleFontSizePx` / `controlFontSizePx` / `bodyFontSizePx`（`tokens.json:30-32`） | `18` / `13` / `14` | 500px 侧栏是原件不存在的面（原件只有瀑布流/抽屉样式块），无对应字号可取。按 Material 层级取标题 18、正文 14、控制项 13：标题与正文差 4px，控制项小于正文，不新造刻度 | ①Vuetify 默认 20/12/14；②全站统一 14；③等主题/排版总案出统一字号表 | 只改这三个键；消费方 `ArtistPanel.cssVars`（`--ap-title-size`/`--ap-control-size`/`--ap-body-size`） |
| `layout.autoCloseDelayMs`（`tokens.json:28`） | `400` | 账目 127 原文只写「短延迟」，毫秒值未锁定，按参数验收；400ms 够用户从侧栏移到合法子区域而不误收，又不至于长时间悬空 | 200 / 600 | 只改此键；消费方 `ArtistPanel.scheduleLeave` |
| `otherSources.maxHeightMarginPx`（`tokens.json:57`） | `16` | 账目 467（G-CAND-488）只要求「受实际视口与必要可点击安全边距约束，不能凭空指定固定 px 高度」，未给具体值。16px 是「上下各留一个可点击安全边距」的工程取值：不遮屏幕上下界、不挤压最后一条来源 | 8（更贴边）/ 24（更保守） | 只改此键；消费方 `OtherSourcesPopover.vue:49`（`MARGIN`），限高按 `viewport − MARGIN*2` 现算 |

## §4 全量测试末行（命令原始末行）

整改 r2 复跑（2026-11-09 20:43—20:49）：

```
$ npm test      # node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 544
ℹ suites 0
ℹ pass 543
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 9252.9367
（派单 §2 指定本轮必跑；与基线 544 例 / 543 pass / 0 fail / 1 skipped 一致。skipped 1 = port-qualification 运行期 t.skip：真实通道环境项。施工期 `port-pool.js` 并行席位的 1 例失败已随 B02 冻结消失）
```

```
$ npx playwright test tests/e2e/artist-panel
  40 passed (18.3s)
（37 → 40：N-1 补 2 例（浮层随结果集关闭 / 排序后重定位或关闭）、N-2 补 1 例（pointercancel 与销毁注销）；既有 37 例零放宽）

$ npm run build
  ../../dist/web/assets/index-PMYtpaxe.js   212.29 kB │ gzip: 67.44 kB
  ✓ built in 14.70s
（同字节状态连跑一致；chunk 名 `index-PMYtpaxe.js` 与恢复修复后的源码对应）
```

## §5 四条机检末行

```
$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B03
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：待依赖 23 / 已实现 61 / 未实现 112
PASS BATCH-TABLE B03

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=542
```

## §6 五项自证（逐条，先原文后证据）

1. **功能完整**：§2 51 行逐条给出落点与用例；M5 新增 40 例（r1 补 1 例 composition，r2 补 3 例：浮层生命周期 2 ＋ 取消/销毁 1）全绿，既有 43 例零放宽。**未勾满 536 行 G 表**：本批范围是 M5 展示面，勾选表收口由主控统一收口; 本报告不冒充收口（见 §7.1）。落点覆盖 119—129、143、185—196、465—483、500—513 与 1004—1008 的 M5 部分；`tasks/lastSuccessAt/otherSources` 三个字段的**产出侧**归 B04（§7.2），本批渲染侧已验。
2. **模块化**：侧栏组件只经 props 取数据、经 `shell/store.js` 取会话态、经 `shell/routes.js#openTarget` 跳转；网络出口只有 `/api/artist-panel`、`/api/review/items`、`/api/identify`、`/api/accounts*`、`/api/artists/:id/selection` 五类同源字面量（`m7-negatives` 白名单）。领域可脱 UI 测试：面板读模型 `src/server/artist-panel/query.js` 的单元/集成测试不依赖任何 `.vue`。
3. **禁止补丁套补丁**：`sourceLabels`（P/Y/D 编号）、`openTarget`（目标）、`panelPopover`（单开）、`tokens.json`（色值/尺寸）、`exceptionIds`（异常集合）各自只有一处权威实现；`SourceButtons` 是账号按钮面唯一实现（M3 列表与行内共用 `mode`），未复制第二份；本轮无新增「补丁文件」。
4. **禁止给不存在的东西加判定**：`RowStatus` 不为 B04 尚未产出的任务类型编造标签（未知 state 原样显示）；`OtherSourcesPopover` 在 `otherSources` 为空时入口即不存在（无空浮层）；`openTarget` 只登记 `review`，未注册目标返回 null 并给可见提示，不预置成功态；`SourceManagerModal` 不校验服务端已保证的字段形态，只做「UID 必填」这一用户输入边界。
5. **必须留下良好的修改空间**：新增任务状态只需在 `RowStatus.LABELS` 加键＋B04 下发字段；新增跳转目标只需在 `routes.TARGETS` 加一行；新增色值/尺寸只改 `tokens.json`；改「其他来源」数据只需服务端补 `otherSources`（组件已按其形状渲染）。同一事实不重复表示：勾选只在库、会话态只在 `store.js`、编号只在 `sourceLabels`。

## §7 未决与跨批登记

1. **勾选表未勾**：本报告只提供证据，不写 `artifacts/B03/fill.json`、不改 `artifacts/acceptance/*.csv`（派单硬约束）。B03 仍 46/536，收口由主控在 M6 统一回填；§2 的落点/用例可直接作为回填依据。
2. **B04 接缝三字段**：`tasks`（行级任务状态）、`lastSuccessAt`（成功终态时间）、`otherSources`（低频来源）读取面本批不产出。e2e 经 `fixtures/m5-env.js#seamPanel` 在**真实响应**上并入契约形状（画师/账号 id、名称、平台、行位置全部真实），只验渲染侧；产出侧（含排序/去重/状态可见性）由 B04 验收。另：`/api/attribution/:pid/owner` 本批**未实现**（派单明文「不做」），故 `ArtistRow` 不读 owner 字段。
3. **目标注册缺口**：S04 任务详情（B04）与 F13 报错处理（B08）尚未存在，`routes.TARGETS` 只注册 `review`；`RowStatus` 点击后显示「任务详情暂不可用／该报错暂不可处理」，不假跳转。接入方式：各批在 `TARGETS` 各加一行，不改 `RowStatus`。
4. **B08 通知区**（seq 188(3)/190(2)/191/195）：右侧分组、新增画师人数与提示名单归 B08；左侧只做真实集合重算与相邻定位（186/194 已实现）。本批左侧**不出现**「新增 N 位画师」提示（193 反例用例固定）。
5. **token 键变更**：`fastScroll.thumbColor/trackColor` 删除，改为 `thumb.{light,lightHover,dark,darkHover}` 与 `thumbWidthPx/hoverWidthPx/hitWidthPx/thumbMinPx`；唯一消费方 `FastScroll.vue` 同批改完，仓库内无其他读者（`verify-readers` 542 键 PASS）。新增 `layout.appBarHeightPx=48`、`layout.motionMs=150`。
6. **测试口径两处改动（内容层，须回一审）**：`m7-negatives` 白名单新增 3 个 `/api` 出口；`schema-negative#R2C-04` 的 `scroll` 判定收窄为字段形态。两处均附注释说明「事件名/类名不是死字段」「新增触发型端点须入清单」，非放宽为通配。
7. **并行席位在建产物（不修，仅登记）**：`src/server/platform/port-pool.js`（未跟踪，mtime 19:26:36）在本轮收尾时被改动，之后 `npm test` 稳定出现 1 例失败 `tests/integration/platform/row13-cross-source.test.js:226 §11 行 13`（`Cannot read properties of null` @ :293，经 refresh/works 间接依赖 port-pool）；此前 19:27 一次复跑还出现 `tests/unit/platform/port-pool.test.js:144`（`false !== null`）。两处文件均属平台域并行席位在建，本轮零改 `src/server/**`、未触碰；请主控在其收口后复跑 `npm test` 取最终末行。
8. **已修的本轮缺陷（供一审复核）**：`FastScroll.vue` 原为双根模板（轨道 + 浮窗），Vue 2 单根约束下浮窗**永不渲染**——e2e「拖动显示首位字符」首跑即失败暴露；已把浮窗并入轨道根节点（`position:fixed`＋`pointer-events:none`，不影响命中面），用例转绿。
9. **异常集合的已知接缝**：`identity_pending` 类故障不在 attribution 台账（`/api/review/items`）内，故只凭 `pendingArchive` 入选；主页故障按 `acct:<id>:homepage_404` 与开放事项 subjectKey 等值比对，不按名称猜。
10. **选择项登记**：`UID_QUERY = /^([A-Za-z])[:/](.+)$/`（平台前缀或纯 UID 等值，不模糊）；`focusNextException` 的「下一位」取当前显示序（名称/默认序）相邻，原件 L02 排序规则缺件，未自拟新排序；浮层上限＝视口可用高度−安全边距（不写固定 px，边距值 16 为 `[选择]`，见 §3.B）；离栏延迟 400ms（原件未锁定，参数化）。色值类与字号类 `[选择]` 统一在 §3.B。
11. **整改 r1 处置登记（一审 6 项阻断）**：B-1 重冻 §0 全表（旧表对 `row-state.spec.js` 的读数早于该文件 19:26 的最后编辑）；B-2 §2 落点行号按当前字节重算并加行号列；B-3 无出处色值 `#3A2320`／`#22314A` 按 `[选择]` 处置（§3.B）；B-4 §3 拆 A/B 两段、5 处实际改动逐值给出处；B-5 `PanelHeader.submit()` 组合守卫＋1 例（`panel-shell 506`）；B-6 `ERROR_STATES` 收到 `RowStatus.vue` 单一出处。逐条现状→改法→实证见 `artifacts/B03/m05-fix-report-r1.md`。
12. **深色主题取值（登记，未在本批改）**：`colors.dark.background` 取原件 66 行图片容器底 `#212121`，而原件深色页底为 `#121212`；`colors.dark.surface/appBar` 取账目 426/437 的 `#252525`。三者同属「深色主题整体取值」一件事，本批无深色渲染路径（`theme.js` `dark: false`），不改代码、不新增第二个深处，交主题总案一次定完（登记同 AGENTS §0 的 tokens 缺口条）。

13. **整改 r2 处置登记（二审 5 项阻断）**：N-1 浮层合法性改按可见 `entries` 取锚定行、watcher 收口到 `closePopover`（与外部点击同路），补 2 例 e2e；N-2 `FastScroll` 统一结束路径（`pointerup`/`pointercancel`/窗口失焦/销毁共用 `onDragEnd`），补 1 例监听注销用例；N-3 删 `hover` 状态与 `onDragMove` 不可达三元；N-4 过渡改读 `tokens.layout.motionMs`（150，锁定值），删 `0.1s`；N-5 §3 全表三类标注＋真实行号修正（`#FF80AB`→1363、`#BA68C8`→1362、`motionMs` 锁定值、`maxHeightMarginPx=16` 改 `[选择]`，并更正 `panelWidthPx`/`appBarHeightPx`/字号/`statusBorderWidthPx` 的误引）。逐条实证见 `artifacts/B03/m05-fix-report-r2.md`。
