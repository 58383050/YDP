M3_PLAN_FIRST_REVIEW: PASS/0

# B05 M3 施工方案 · 一审 r9（复审 v9）

审核对象：`artifacts/B05/m3-plan.md`（v9，368 行 / 37407 B / SHA256 前 16 位 `FD08F3F089913B5D`，与本轮给定值一致）
上一轮：`artifacts/B05/m3-plan-first-review-r8.md`（B1 + O-01…O-06）
义务判据：`D:\tmp\b05-m3-obligations.md`（41 条逐句原文）
日期：2026-11-16　判据回原件与现存代码，不以方案自洽代替。

---

## §1 逐项判定

### 1.1 r8 B1（seq 85 侧栏三组合键）是否闭合

| 子项 | 判定 | 依据 |
|---|---|---|
| ① 承接方是否够用（`entries` 是否＝当前筛选结果；`type==='artist'` 是否覆盖 summary 行） | **够用** | `PanelList` 的 `entries` 来自 `ArtistPanel.vue:156—158` 的 `buildEntries(this.sortedArtists, …)`，而 `sortedArtists = sortRows(filterRows(artists, panelMode, searchIds, exceptionIds), sort)`（`:145—150`）——**就是当前筛选/检索/异常模式后的结果**，与原件「已筛选则仅当前筛选结果」逐字对应。`panel-model.js:83/87` 的条目类型只有 `'artist'` 与 `'society'` 两种：社团行无账号/勾选/状态（`panel-model.js:81` 注释），`selectableIds` 用 `type==='artist'` 过滤后恰好排除社团行；不存在第三类 summary 行，过滤无遗漏。异常模式下 `buildEntries` 直接返回 artists（`panel-model.js:84`），亦无混入。 |
| ② 体积核算是否成立、是否属「事后拆」 | **成立，且属预拆** | `PanelList.vue` 现 7361 B ＋ 2.6 KB ≈ 9961 B；`ArtistPanel.vue` 现 18700 B ＋ ≤400 B ≈ 19100 B；新增 `panel-selection.js` 只含五个小函数＋一个顺序写入循环，远低于 20 KB。三件均 <20000 B。做法是**先把规则抽成纯模块再薄接线**（`panel-selection.js` 承接范围/切换/写入，`PanelList` 只做事件分流与锚点，`ArtistPanel` 只转调），属方案阶段按功能预拆，不是事后拆。`ArtistRow.vue` 不改（`ArtistRow.vue:128` 已透传原生 `event`），避免无谓改动。 |
| ③ §6 85 断言是否可运行（范围／批量写入／失败回退） | **可运行** | L288 已写死三项：范围＝「`entries` 中 `type==='artist'` 全部行，不限于视口内已渲染行」；写入＝「逐条回写既有 `POST /api/artists/{id}/selection`」；失败＝「失败项如实提示「勾选未保存」且不改持久态」。另有「默认键位可改、冲突被拒」与「瀑布流区域未注册任何 list 处理器」两条，均可按谓词直接写用例。 |
| ④ `writeSelection` 是否唯一写面、有无两条写路径 | **唯一，无第二条** | 全仓 `grep -rn "/selection" src/` 只有一处实现：`ArtistPanel.vue:399` 的 `fetch`。v9 把它下沉到 `panel-selection.writeSelection`，`onSelect` 收窄为转调、新增 `onSelectBatch` 同转调（§4.2 L131），两条入口共用同一写入实现；`PanelList` 只 `$emit`、不 fetch。既未新增批量端点，也未在组件里保留第二份 fetch。 |
| **结论** | **闭合** | — |

### 1.2 r8 O-01…O-05 是否落实

| 编号 | 落实点 | 判定 |
|---|---|---|
| O-01 `114/121` 改正 | §2 L43 已改为「seq 114/121」；全文无 `114/119` 残留 | **已落实** |
| O-02 删 `canCommit` | §5.2 L184 明写「不设 canCommit：它只是 `kind==='valid'` 的包装，无独立语义」；函数表已删该导出 | **已落实** |
| O-03 `isEmptyView` 单一谓词 | §4.2 L128 新增 computed；§5.2 L205 写明「watch 与模板 `:27` 同读这一个 computed」；§6 L297 断言也改为 `isEmptyView` 为真 | **已落实** |
| O-04 Ctrl+A 范围写死 | §6 L288「当前筛选结果的全部可选条目……不限于视口内已渲染行」；§5.5 不变量同句 | **已落实** |
| O-05 删 `'waterfall'`/`'other'` 空作用域 | §5.5 `resolveKey(scope:'list'|'pageInput')`，并注明「'list' → PanelList 根 keydown；'pageInput' → PageInput 输入框 keydown」，瀑布流「不注册处理器」结构性满足 | **已落实** |

### 1.3 全案可交施工性

| 检查项 | 结论 | 依据 |
|---|---|---|
| 41 条断言齐全 | **是** | `sed -n '286,332p' … \| grep -c '^| [0-9]'` = **41**；§1 分组 14＋16＋5＋2＋1＋3 = 41；无漏条、无重复 seq。 |
| 14 个新建文件均有消费方 | **是** | `TopBar`←`App.vue`；`TopBarActions`/`TopBarInfo`/`PageInput`←`TopBar`；`topbar-model`←`TopBarActions`＋单测；`page-input-model`←`PageInput`＋单测；`theme-state`←`theme.js`/`TopBar`/`SourceButtons`；`hotkeys`←`PanelList`(`'list'`)/`PageInput`(`'pageInput'`)/`SettingsDialog`(配置面)；`panel-selection`←`PanelList`(可选集合/范围/切换)/`ArtistPanel`(写入)；`exit-flow`←`TopBar`；`lifecycle/routes`←`http/routes`；`http/routes`←`main.js`；`ExitConfirmDialog`/`SettingsDialog`←`TopBar`。无孤件。 |
| 9 个增量文件均有消费方 | **是** | `main.js`（进程入口）、`App.vue`（挂载 `ArtistPanel`/`TopBar`，`App.vue:21/65`）、`store.js`（全局）、`theme.js`（启动读主题）、`tokens.json`（主题/顶栏取值）、`WaterfallPage.vue`（路由）、`SourceButtons.vue`（侧栏行）、`PanelList.vue`←`ArtistPanel.vue:36—50`、`ArtistPanel.vue`←`App.vue`。 |
| 4 项 `depends` 覆盖未交付段 | **是** | 456/458→`@B06`；109→`@B06`；85（仅预览键）→`@B05/M4`；461/463→`@B12`。M3 范围内其余 seq 均为本批交付。 |
| 是否有新建文件在 M3 内无真实调用方 | **无** | 逐件核对见上；`panel-selection` 的五个函数在 `PanelList`/`ArtistPanel` 均有调用点（`selectableIds`/`rangeIds`/`toggleId`/`selectAll` 在 Ctrl+A 与点击分流里，`writeSelection` 在两条入口里）。 |

### 1.4 是否还有同源重复

| 规则 | 现状 | 判定 |
|---|---|---|
| 分页越界 | 仅 `paging.js:31—35`；客户端 `resolveTarget` 已删（§5.2 L180—182） | **单一** |
| 空集合 | 仅 `isEmptyView` 一个 computed，watch 与模板同读（§5.2 L205） | **单一** |
| 选中写回 | 仅 `panel-selection.writeSelection` 一处 fetch；`onSelect`/`onSelectBatch` 转调；`PanelList` 只发事件 | **单一** |
| 退出清理 | §5.4 伪代码指向清理清单，无第二份步骤表；`lifecycle/routes.js` 职责为「停服务＋前端会话」 | **单一** |
| 主题入口 | 仅顶栏第四项；`SettingsDialog` 明确不放主题开关 | **单一** |
| 七项表 | 仅 `topbar-model.ACTIONS`；`TopBarActions` 以 `v-for` 消费，§5.1 未再列一份 | **单一** |

---

## §2 阻断

**无。**

---

## §3 观察

以下五项均不影响本轮判定，不构成放行条件；记录供施工时对照。

| 编号 | 观察 | 建议 |
|---|---|---|
| O-01 | `writeSelection` 只回 `{ok, failed}`，不负责刷新；`onSelectBatch` 写「同转调」，按与 `onSelect` 相同的转调形状应保留其既有 `.then(() => this.refresh())`。若施工时只保留写入、丢掉刷新，Ctrl+A 的勾选态在 `entries` 上不可见（行勾选由服务端数据驱动）。 | 在 §4.2 的 `onSelectBatch` 一句后补「成功后 `refresh()` 一次」，把「同转调」写实。 |
| O-02 | `selectAll(ids) -> string[]` 若只是返回入参，即为恒等函数——与刚删的 `canCommit` 同类（无独立语义）。 | 若确为恒等，删掉并在 Ctrl+A 处直接调 `selectableIds(entries)`；若有额外语义（如过滤已选），写明。 |
| O-03 | `selectableIds -> string[]`，而 `panel-model.js` 的 `artistId` 为数值（`rowKey: a${row.artistId}`）；`rangeIds` 的 `indexOf` 与 `toggleId` 的集合比较对类型敏感。 | 统一为数值（或统一 `String()` 归一），避免锚点与目标跨类型失配后退化为单点。 |
| O-04 | `DEFAULT_BINDINGS.list` 把 `Shift+Click`/`Ctrl+Click` 与键盘绑定并列，但 §4.2 的点击分流读 `ev.shiftKey`/`ev.ctrlKey` 直值，不经 bindings；两者语义不同（前者是数据，后者是固定鼠标语义）。 | 在 `DEFAULT_BINDINGS` 注释里注明这两项为固定鼠标语义、不参与改键，仅 Ctrl+A 可改。 |
| O-05 | §3 行 10 的消费方只写 `ArtistPanel.vue`，而 `panel-selection` 的可选集合/范围/切换由 `PanelList.vue` 调用（§4.1 已写两方）。 | 依赖表补 `PanelList.vue`，与 §4.1 对齐。 |

---

## §4 五项逐条表态

1. **功能完整——成立。** 41 条 seq 逐行在 §6 有可运行断言（`grep -c` = 41，分组 14＋16＋5＋2＋1＋3 = 41）；seq 85 的侧栏三组合键有文件落点（`panel-selection.js`＋`PanelList.vue`＋`ArtistPanel.vue` 转调）、有唯一写入面（`ArtistPanel.vue:399` 的既有端点）、有可运行断言（范围/写入/失败三项写死）；其余各条在 r1—r8 已逐条核过，本轮无新增缺口。
2. **模块化——成立。** 三个承接文件体积：`PanelList.vue` 7361→≈9961 B、`ArtistPanel.vue` 18700→≈19100 B、`panel-selection.js` 新增且远低于上限，全部 <20000 B；且是「纯模块先立、组件薄接线」的预拆，不是事后拆。依赖单向：`panel-selection`（纯规则）←`PanelList`（事件分流）←`ArtistPanel`（写入转调）←`App`；`hotkeys` 只被两个具名作用域消费；`http/routes.js` 仍是装配唯一处、`main.js` 仍是唯一组合根。
3. **禁止补丁套补丁——成立。** 选中写回没有第二份 fetch、没有新增批量端点；分页越界只剩服务端一处；空集合只剩一个 computed；退出伪代码与清理清单已合并为一份；`getExecutors`、`resolveTarget`、`canCommit`、`unknown` 均已删除而非旁路保留。
4. **禁止给不存在的东西加判定——成立。** `resolveKey` 只剩 `'list'`/`'pageInput'` 两个有具名调用方的作用域；瀑布流「不多选」由「不注册处理器」结构性满足，不写判定分支；`pageCount` 非空、无未知态分支；`pageCountKnown` 无读取点。
5. **必须留下良好的修改空间——成立。** 每条规则单点实现（分页越界＝服务端、空集合＝`isEmptyView`、选中写回＝`writeSelection`、退出＝清理清单、主题＝`theme-state`、七项＝`ACTIONS`）；改动面收敛到「一个纯模块 + 两个组件薄接线」，`ArtistRow.vue` 不改。

可交施工：无附加条件。
