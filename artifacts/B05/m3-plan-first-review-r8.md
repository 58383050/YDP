M3_PLAN_FIRST_REVIEW: FAIL/1

# B05 M3 施工方案 · 一审 r8（复审 v8）

审核对象：`artifacts/B05/m3-plan.md`（v8，349 行 / 33484 B / SHA256 前 16 位 `45EB637344E50D45`，与本轮给定值一致）
上一轮：`artifacts/B05/m3-plan-first-review-r7.md`（B1 + O-01…O-07）
义务判据：`D:\tmp\b05-m3-obligations.md`（41 条逐句原文）
日期：2026-11-16　判据回原件与现存代码，不以方案自洽代替。

---

## §1 逐项判定

### 1.1 r7 B1（空集合不可跳）是否闭合

| 判定项 | 结论 | 依据 |
|---|---|---|
| 能否区分「空集合」与「末页未知」 | **能** | 判据 `state==='ready' && wf.page===1 && items.length===0`（§5.2 L189）不引用 `pageCount`，与「末页未知」无耦合；后者在本协议下不可达（`snapshot.js:51` 恒 `true`），两者已彻底分家。`pageCountOf(0)=1`（`paging.js:7—9`）导致「0 项」与「1—40 项」在协议层同形，方案改用 `items` 判定，正确绕开了这一同形。 |
| 判定放 `WaterfallPage` 是否成立 | **成立** | `items` 只在 `WaterfallPage.vue:68` 持有（`items: []`），纯模型 `page-input-model.js` 拿不到；放进纯模型就得把 `items` 传下去，属为判定搬状态，反增耦合。判据所需的另两项（`state`、`wf.page`）也都在该组件内，无跨层取数。 |
| 判据是否自洽（`page===1` 会不会误伤） | **自洽** | 40 张/页下「第 1 页 0 项」⇔ 全集为空；`pageCount` 由 `pageCountOf(sortedCards.length)` 现算（`snapshot.js:50`），不存在「第 1 页空、第 2 页有」的形态；锚点页由 `anchorByCurrent` 索引推出、必 ≤ `pageCount`，空集合时锚点为 `null`、首屏页恒 1。 |
| §6 114 断言是否可运行 | **可运行** | L279 已把判据原样写进断言（`state==='ready' && page===1 && items.length===0` → 不发请求、不清已提交页、提示、显示无结果态），可按该谓词直接写组件用例，无需再解释「空」从何而来。 |
| §5.2 不变量／通道契约是否同口径 | **同口径** | L189（通道契约首步）、L200（不变量）、L279（断言）三处谓词逐字一致，均为 `state==='ready' && page===1 && items.length===0`。 |
| 是否留下 `unknown`／`clamp` 残迹 | **无** | `grep -n "unknown\|clamp\|resolveTarget"` 仅命中修订史（历史记录）与「不设 resolveTarget」「服务端夹取」的说明性文字；契约内无被删分支的引用。 |
| **结论** | **闭合** | — |

### 1.2 O-01…O-06 是否落实

| 编号 | 落实点 | 判定 |
|---|---|---|
| O-01 §4.2 重复句 | L126 已删去闭合 `|` 之后的重复片段，行恢复两列，仅保留「含空视图判定、版本校验、排队」一份表述 | **已落实** |
| O-02 `seekRequest` 清理写入点 | §2 L34 已补「`seekRequest` 由 `PageInput` 写、由 `WaterfallPage` 清（唯一清理点，§5.2 三处清空均在此）」 | **已落实** |
| O-03 `lifecycle/routes.js` 消费方 | §4.1 L90 改为 `http/routes.js`（HTTP 调用方为 `exit-flow.js`），与 §3 行 7 一致 | **已落实** |
| O-04 删客户端夹取 | §5.2 L180—182 明写「不设 `resolveTarget`，越界唯一实现在 `paging.js:31—35`」；§4.1 L83 与 L195、L199、L279 均改为「服务端夹取」，客户端不预判 | **已落实** |
| O-05 watch 非 `immediate` + `init()` 清一次 | §4.2 L126 与 §5.2 L188 均写「非 `immediate`」；§5.2 L201 不变量写明前提（`WaterfallPage.vue:94` 只 `created` 调一次 `init()`、新文档 `version` 从 1 起）与「`init()` 成功提交首屏时清一次」 | **已落实** |
| O-06 `pageCount` 初值 0 的哨兵语义 | §4.2 L123 写明「初值沿用 `WaterfallPage.vue:69` 的 `0`，该 0 仅表示首屏尚未提交，`applyView` 后恒为正整数」；§5.2 L166 同注；行号由 68 修正为 69（`pageCount: 0` 实际在 `WaterfallPage.vue:69`） | **已落实** |

### 1.3 全案可交施工性

| 检查项 | 结论 | 依据 |
|---|---|---|
| 41 条断言齐全 | **是** | `sed -n '262,308p' … \| grep -c '^| [0-9]'` = **41**；§1 分组 14＋16＋5＋2＋1＋3 = 41；无漏条、无重复。 |
| 13 新建文件均有消费方 | **否（1 个作用域无调用方）** | 12 个调用方明确；`hotkeys.js` 的 `resolveKey(scope:'list')` 在 M3 内**没有任何文件承接**——§4.1 L85 与 §3 行 10 只写「侧栏」，而 13 新建 + 7 增量里没有 `ArtistPanel.vue`／`PanelList.vue`／`ArtistRow.vue` 任何一个（见 §2 B1）。 |
| 7 增量文件均有消费方 | **是** | `main.js`／`App.vue`／`store.js`／`theme.js`／`tokens.json`／`WaterfallPage.vue`／`SourceButtons.vue` 均有既有调用点。 |
| 4 项 `depends` 覆盖未交付段 | **是** | 456/458→`@B06`；109→`@B06`；85→`@B05/M4`（仅预览键）；461/463→`@B12`。 |
| 全案结论 | **不可交（1 处阻断）** | 见 §2 B1。 |

### 1.4 是否还有同源重复

| 规则 | 现状 | 判定 |
|---|---|---|
| 分页越界夹取 | 仅服务端 `paging.js:31—35`；客户端 `resolveTarget` 已删，`page-input-model` 只剩 `parseDraft`／`canCommit` | **已单一** |
| 空集合判定 | `watch` 首步（L189）与模板 `:27`（`items.length === 0`）各写一次同一谓词 | **同源，两处消费**（观察 O-03） |
| 退出清理 | §5.4 伪代码指向清理清单，无第二份步骤表；`lifecycle/routes.js` 职责已改为「停服务＋前端会话」，不再写「落盘检查点」 | **已单一** |
| 主题入口 | 仅顶栏第四项；`SettingsDialog` 明确不放主题开关（§4.1 注） | **已单一** |

---

## §2 阻断（1）

### B1｜seq 85 的「侧栏三组合键多选」在文件归属里没有承接方，`hotkeys.js` 的 `'list'` 作用域无调用方

**方案原文位置**：§1 L19（G5＝「侧栏三组合键、可配置键位与冲突校验」）、§3 L65（行 10 消费方写「侧栏列表、`PageInput`」）、§4.1 L85（`hotkeys.js` 消费方写「侧栏、`PageInput`、`SettingsDialog`」）、§5.5 L246—258（`DEFAULT_BINDINGS.list` 与 `resolveKey(scope:'list')`）、§6 L270（85 断言「侧栏 Ctrl+A 只选当前可见项、Shift 点击连选、Ctrl 点击切换」）。

**原件义务原文（seq 85 / G-CAND-91）**：「在左、右侧边栏适合并允许多项选取的列表中，Ctrl+A全选当前列表可选条目（已筛选则仅当前筛选结果）；Shift+鼠标左键以锚点到目标项进行连续范围多选；Ctrl+鼠标左键切换单项选中/取消。……后发新增是整体可配置键位、侧栏范围的一致性要求」。

**现存代码事实**：① 全仓 `grep -rn "shiftKey\|ctrlKey\|metaKey" src/web/` 只命中 `SourceManagerModal.vue:135/138` 与 `LogsModal.vue:122/125` 的焦点陷阱，**侧栏没有任何多选实现**；② `ArtistPanel.vue:482—486` 的 `onKeydown` 只处理 `Escape`；③ 行选择是单条 checkbox → `onSelect` 逐条 `POST /api/artists/{id}/selection`（`ArtistPanel.vue:398—407`），没有范围/全选路径。故该能力属 M3 新建，不是「旧能力已在仓内」。

**后果**：① 13 新建 + 7 增量中没有 `ArtistPanel.vue`／`PanelList.vue`／`ArtistRow.vue` 任何一个，§4.3 也只列了 `scroll-visibility.js` 复用与 `AppBar` 删除——seq 85 的侧栏部分**没有文件落点**，§6 L270 的断言不可运行（最高要求 1）；② `hotkeys.js` 的 `resolveKey('list')` 因此没有调用方，属无调用方的公开面（最高要求 4）；③ 若施工时就近写进 `ArtistPanel.vue`，该文件现为 **18700 B**、距 20000 B 仅 1300 B，Ctrl+A／Shift 范围／Ctrl 切换三项逻辑必然超限——而 AGENTS.md 明令「方案阶段就要按功能预拆，施工不得产出超限文件再事后补救，事后拆属后置修缮基线」（最高要求 2）。

**判据**：最高要求 1（义务有原文、有断言、无落点）＋最高要求 2（未预拆，承接文件无余量）＋最高要求 4（`'list'` 作用域无调用方）。

**修法要求**：① 在 §4 文件归属中登记承接方，并按功能预拆——建议新增纯函数 `src/web/artist-panel/panel-selection.js`（锚点、范围、当前筛选结果的可选集合）＋`PanelList.vue`／`ArtistRow.vue` 薄接线；若改 `ArtistPanel.vue`，须写明拆分方案与体积核算；② §3 行 10 与 §4.1 L85 的「侧栏」改成具体文件名；③ §6 85 断言补两点：范围＝「当前筛选结果的全部可选条目」（不是视口内已渲染行），以及批量写入的方式（逐条 `POST /selection` 或批量端点，二者择一写明）；④ 说明 `hotkeys.js` 的 `'list'` 作用域由谁调用。

---

## §3 观察

| 编号 | 观察 | 建议 |
|---|---|---|
| O-01 | §2 L43 写「seq 114/119 的「未知时不估算」」——119 不在本批 41 条内（41 条为 85、106—118、128、130、456—464、521、991—1003、1012、1014），seq 114 对应的裁决号是 `G-CAND-121`；v7 此处写的是「114/121」。 | 改回 `seq 114/121`（或直接写 `G-CAND-121`）。 |
| O-02 | `canCommit(kind) -> boolean`（§5.2 L176）只判「草稿合法」，而 `kind` 本身就是 `parseDraft` 的输出；若无额外语义，该函数是 `kind==='valid'` 的包装，属无独立价值的公开面（最高要求 4 的边界情形）。 | 写明它除 `kind` 之外还判什么；若没有，并入 `PageInput` 的 `kind==='valid'` 判断并删该导出。 |
| O-03 | 空集合谓词 `items.length === 0` 在 `watch` 首步（L189）与模板 `:27` 各写一次；两处当前一致，但后续改一处即漂移。 | 提为一个 `computed isEmptyView`（`state==='ready' && wf.page===1 && items.length===0`），watch 与模板都读它。 |
| O-04 | §6 L270 写「Ctrl+A 只选当前可见项」，原件为「全选当前列表可选条目（已筛选则仅当前筛选结果）」。「可见」易被读成视口内已渲染行（侧栏有 `FastScroll.vue` 虚拟滚动），范围会被悄悄收窄。 | 改为「当前筛选结果的全部可选条目（不限于视口内已渲染行）」。 |
| O-05 | `resolveKey` 的 `'waterfall'` 与 `'other'` 两个作用域在 M3 内无具名调用方：瀑布流的「不得多选」可由「不实现该能力」满足，无需解析器分支。 | 写明调用点（如顶栏全局 keydown 守卫），或把作用域收为 `'list'|'pageInput'`。 |
| O-06 | 正向：r7 B1 已闭合（空集合判定与「末页未知」分家、谓词三处一致、§6 114 可运行）；O-01…O-06 全部落实；41 行断言齐全；`depends` 4 行覆盖；`unknown`／`clamp` 无残迹；退出伪代码与清理清单已合并；`pageCount` 初值哨兵已注明。 | 保持。 |

---

## §4 五项逐条表态

1. **功能完整——不成立。** seq 85 的侧栏三组合键在文件归属中没有承接方（13 新建 + 7 增量均无侧栏列表文件），§6 L270 的对应断言不可运行；其余 40 条断言与原件对得上，41 行无漏条。
2. **模块化——不成立（与 B1 同源）。** 承接该能力的自然落点 `ArtistPanel.vue` 现为 18700 B、距 20000 B 仅 1300 B，方案未给预拆；按 AGENTS.md「方案阶段按功能预拆、不得事后拆」的口径，这一项在方案阶段未完成。其余文件（`http/routes.js` 单装配处、`main.js` 单组合根、`WaterfallPage.vue` 单分页写入）分层正确。
3. **禁止补丁套补丁——未发现。** v8 三处改动（空集合判定、删 `resolveTarget`、`pageCount` 哨兵说明）都是同一契约内的收敛；退出伪代码合并、`unknown` 删除均为减法；未见覆写层、旁路或兼容垫片。
4. **禁止给不存在的东西加判定——违反一处。** `resolveKey('list')` 无调用方（B1）；`'waterfall'`／`'other'` 两个作用域无具名调用方（O-05）。`null`／`unknown` 死分支已删净，`getExecutors`、`preview` 分支两处保持正确。
5. **必须留下良好的修改空间——不成立。** B1 使 seq 85 的能力在施工时只能临时选文件落点，一个小改动会牵动未登记的文件；O-03 的同一谓词两处写法、O-05 的空作用域，都会在后续改动时产生分叉。

**结论**：`FAIL/1`——B1（seq 85 侧栏三组合键无文件归属、`hotkeys.js` 的 `'list'` 作用域无调用方、`ArtistPanel.vue` 余量 1300 B 未预拆）。补齐归属与预拆、把 §6 85 断言的范围与批量写入方式写死后可进 r9；本轮不构成放行，不写「可交施工」。

**审核边界**：只读文档审核，未修改 `src/`、`tests/`、`ledger/` 与方案文件，未提交，未使用 `--no-verify`，未运行 gate（文档轮不要求）；未引用旧工程、旧补丁链或 tag `pre-redo-2026-11-03`；判定均回原件义务与现存代码（`paging.js:7—9/31—35`、`snapshot.js:42/46/50/51`、`WaterfallPage.vue:68/69/94`、`ArtistPanel.vue:398—407/482—486`、`SourceManagerModal.vue:135/138`、`LogsModal.vue:122/125`），未以方案自洽代替核对。
