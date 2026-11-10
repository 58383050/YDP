# M5 整改 r2 报告（B03 · 处置二审 5 项阻断 N-1…N-5）

- 执行席：本会话（整改执行 Agent）；日期：2026-11-09。
- 开工状态：HEAD `dacec4ecf09a6777cf4cf6e50b77fc986984ea5d`（`git rev-parse HEAD` 实测；本轮未提交、未建 tag）。
- 依据：派单 §1 的五项阻断原文。二审报告未在工作区落盘，按派单要求以 §1 原文为准，**未代写、未新建**审核报告。
- 判据 = 项目最高要求五项（`AGENTS.md` 顶部；§3 逐条表态）。
- 改动面（严格限于派单 §0）：`src/web/artist-panel/{ArtistPanel,FastScroll}.vue`、`tests/e2e/artist-panel/{fast-scroll,other-sources}.spec.js`、`artifacts/B03/m05-build-report.md`、`artifacts/B03/m05-fix-report-r1.md`（仅二审点名的说明错误，留 r2 更正标记）、本文件。**零改动**：`src/server/**`、`tests/{unit,integration}/**`、`src/web/shell/tokens.json`（N-4 所需 `motionMs=150` 已存在，不新增键）、`artifacts/B03/fill.json`、`artifacts/acceptance/*.csv`、`ledger/**`、`sources/frozen/**`、`tools/**`、`src/web/App.vue`。

## §0 哈希（本轮收口冻结）

**重冻时间点：2026-11-09 20:49**（与 `m05-build-report.md` §0 同一时刻、同一算法、逐字节一致）。25 个文件各取 SHA-256 全串，按下列顺序拼 `"<相对路径> <完整hex>\n"`，对整串再取 SHA-256：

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

### 0.1 改动文件与字节变化（4 个；行数 `wc -l`）

| 文件 | 前（hex / 字节） | 后（hex / 字节 / 行） | 变化 |
|---|---|---|---|
| `src/web/artist-panel/ArtistPanel.vue` | `bb7f58c78d61c38f` / 26198 | `2b02d8318474cfac` / 26590 / 709 | +392 B（N-1） |
| `src/web/artist-panel/FastScroll.vue` | `ca255a509b4457d7` / 6112 | `ccbc508a553a05bf` / 6781 / 180 | +669 B（N-2/N-3/N-4） |
| `tests/e2e/artist-panel/fast-scroll.spec.js` | `47c2f199887265ba` / 6961 | `d21a47d1815c28d5` / 10407 / 195 | +3446 B（N-2/N-4） |
| `tests/e2e/artist-panel/other-sources.spec.js` | `739d7a862f39bb59` / 12020 | `3bd64ef176e07c8d` / 16490 / 312 | +4470 B（N-1） |

其余 21 个文件零改动（`tokens.json` 哈希 `b39c0e358e42402b` 前后一致）。

冻结原件（只读）：前值 = 后值 = `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc`，**469175 B**（`hashlib.sha256` 实算；轮末复验）。

## §1 N-1…N-5 逐条处置与实证

### N-1 seq 501 / G-CAND-522：浮层生命周期只跟随可见结果集

**二审现状**：`popoverRow` 从全量 `artists` 查找；过滤后 `entries=0` 而 `popoverArtist` 仍为 1，浮层悬空。

**改法（单一权威）**：`popoverRow`（`ArtistPanel.vue:257-260`）改为在 `entries`（＝筛选＋排序后的真实可见结果集）内按真实画师身份取锚定行；取不到即 `null`。既有 `popoverRow` watcher（`:292-301`）因此天然覆盖"被筛掉"与"被排走"两种变化：行不可见 → 走 `closePopover()`（`:295`），与外部点击、关闭按钮**同一条关闭路径**（`closePopover` 是唯一收口，`setPanelPopover(null)` 不再在 watcher 里另写一份）；行仍可见 → `$nextTick(this.reanchor)` 按入口最新矩形重新定位，`reanchor`（`:538-552`）仍按"入口失联/行出视口即关闭"判。

```
$ grep -n "popoverRow() {\|return this.entries.find\|this.closePopover();" src/web/artist-panel/ArtistPanel.vue
257:    popoverRow() {
259:      return this.entries.find((entry) => entry.type === 'artist' && entry.artistId === this.ui.panelPopover) ?? null;
295:        this.closePopover();
527:    closePopover() {
536:      this.closePopover();
541:        this.closePopover();
548:        this.closePopover();
```

**新增用例（2 条，`other-sources.spec.js:234`、`:268`）**：

- **过滤**：锚定行在首屏（点击不滚动，`scrollTop` 实测 0）→ 键盘输入不存在的画师并回车 → 断言行消失、`entries=0`、浮层 `toHaveCount(0)`；同时断言全程 `document` 上 **0 次 mousedown**、列表 **0 次 scroll**，排除"外点关闭"与"滚动重定位"两条旁路。
- **排序**：名称序→默认序（甲 由第 3 行回到首行，仍在视口）→ 断言浮层 `count=1` 且 `y` 随入口下移、与入口底边差 ≤2px；默认序→名称倒序（甲 被排到视口外）→ 断言浮层关闭且行几何确实在列表视口外；全程 0 次 mousedown。

**反向对照（证明用例不是空转）**：把 `popoverRow` 临时改回查 `artists` 后重建，同一过滤用例失败于最后一处断言：

```
$ npm run build && npx playwright test tests/e2e/artist-panel -g "过滤掉锚定画师"
  x  1 [chromium] › … 501/522 过滤掉锚定画师后浮层随结果集关闭（不经外部点击），不转指相邻行
    Error: expect(locator).toHaveCount(expected) failed
    Expected: 0
    Received: 1
  1 failed
```

恢复后 40 例全绿（§2）。

### N-2 seq 122 / G-CAND-129：拖动取消、失焦与销毁清理

**二审现状**：只监听 `pointermove`/`pointerup`，无 `pointercancel`、无失焦处理、无销毁注销。

**改法（单一结束路径）**：`onThumbDown`（`FastScroll.vue:104-114`）在既有拖动职责内一次注册四个 window 监听（`pointermove`、`pointerup`、`pointercancel`、`blur`）；`onDragEnd`（`:124-130`）是**唯一结束函数**，四者共用，统一置 `dragging=false` 并注销四类监听；`beforeDestroy`（`:140-142`）调用同一 `onDragEnd`。未新增第二个结束分支、未在模板上另加判定。

```
$ grep -n "pointercancel\|'blur'\|onDragEnd() {\|beforeDestroy() {" src/web/artist-panel/FastScroll.vue
112:      window.addEventListener('pointercancel', this.onDragEnd);
113:      window.addEventListener('blur', this.onDragEnd);
123:    // 拖动结束的唯一出口（pointerup / pointercancel / 窗口失焦 / 组件销毁共用）。
124:    onDragEnd() {
128:      window.removeEventListener('pointercancel', this.onDragEnd);
129:      window.removeEventListener('blur', this.onDragEnd);
140:  beforeDestroy() {
```

**新增用例（`fast-scroll.spec.js:146`）**：`addInitScript` 包裹 `window.addEventListener/removeEventListener`，按 `bound onDragMove/onDragEnd` 只统计本组件的回调；断言（a）未拖动时 0；（b）按下后四类各 1；（c）派发 `pointercancel` 后浮窗消失且四类归 0，继续移动指针列表 `scrollTop` 不再变化；（d）再次拖起后 `Esc` 关闭侧栏（销毁）→ 四类归 0。

**反向对照**：临时删掉 `beforeDestroy` 后重建，同一用例失败（拖动阶段计数为 1/1/1/1，销毁后仍非 0），恢复后通过。

### N-3 无读者状态与不可达分支

**改法**：删 `data.hover` 与 `onThumbDown` 里的 `this.hover = true`（`hover` 无任何读取，悬停原本就由 CSS 驱动）；删 `onDragMove` 里 `span <= 0` 已提前返回后的 `span === 0 ? 0 : …` 死三元。`--fs-thumb-hover-w` / `--fs-thumb-hover-bg` 仍只由 `.fast-track:hover .fast-track__thumb`（`:165-169`）消费，行为不变（几何用例的 12px 悬停断言仍通过）。

保留的 `span === 0` 只有 `onTrackDown`（`:137`）一处：轨道长度＝列表 `clientHeight`，当可视高度小于 40px 时 `thumbHeight = min(trackHeight, max(40, ratio)) = trackHeight`，`span=0` 可达；该守卫防 `0/0`，不是死分支。

```
$ grep -n "hover\b\|span === 0" src/web/artist-panel/FastScroll.vue
75:        '--fs-thumb-hover-w': `${FS.hoverWidthPx}px`,
77:        '--fs-thumb-hover-bg': FS.thumb.lightHover,
137:      this.scrollToTop(span === 0 ? 0 : (top / span) * this.maxScroll);
165:.fast-track:hover .fast-track__thumb {
…（其余均为 CSS 变量名/`:hover` 选择器，无 JS 状态）
```

### N-4 快滑过渡 100ms 违反锁定 150ms

**改法**：`FastScroll.vue:36` 取 `tokens.layout.motionMs`（`tokens.json` 已有该键，值 150，不新增第二表示）；`trackStyle` 只输出一个 CSS 变量 `--fs-motion`（`:80`）；`transition`（`:163`）三处时长全部用该变量，`0.1s` 已删。`tokens.json` 本轮零改动。

```
$ grep -n "motionMs\|fs-motion\|0.1s" src/web/artist-panel/FastScroll.vue
36:const MOTION_MS = tokens.layout.motionMs;
79:        // 过渡时长唯一表示：tokens.layout.motionMs（G-CAND-527/422 锁定 150ms ease-out）。
80:        '--fs-motion': `${MOTION_MS}ms`,
163:  transition: width var(--fs-motion) ease-out, margin-left var(--fs-motion) ease-out, background var(--fs-motion) ease-out;
（0.1s 零命中）
```

**实证**：几何用例新增断言读计算样式 `transitionDuration`，要求每一项都是 `0.15s`（`fast-scroll.spec.js:54-55`），当前通过。

### N-5 报告出处与「选择」说明错误

**三处点名修正**（`m05-build-report.md` §3）：

1. `layout.motionMs=150` → **锁定值**：G-CAND-527 原文「本次新增的顶部工具区显隐过渡采用G422所规定150ms Ease-out（开始较快、结束变慢）」；G-CAND-422 原文「duration=150ms、easing=ease-out」为全项目新增过渡默认标准。撤销原文中「原件未锁定过渡秒数、只影响显隐过渡、不作判据」的错误说明。
2. `otherSources.maxHeightMarginPx=16` → **工程选择 `[选择]`**：G-CAND-488 原文只要求「合理上限应受实际视口与必要可点击安全边距约束，不能凭空指定固定px高度」，未给 16；§3.B 补理由（上下各留一个可点击安全边距；不遮屏幕上下界、不挤压最后一条来源）与替代（8/24），替换落点＝该键（消费方 `OtherSourcesPopover.vue:49`）。
3. `#FF80AB` 出处由「66、1363」改为 **1363**（全件唯一一处）；同类的 `#BA68C8` 一并改为 **1362**（全件唯一一处）。

**§3 全表三类标注**：`§3.A` 改为逐键表，每行标「锁定值 / 工程选择 / 缺口登记」并给实测行号/账目行号；`§3.B` 只保留 `[选择]` 项的理由、替代方案与替换落点。本轮同时更正了 r1 表里同类的 4 处误引（均在 §3.A 行内注明「已更正」）：

| 值 | r1 表写法 | 实测 |
|---|---|---|
| `layout.panelWidthPx=500` | 原件 66 `.drawer` 500px | 原件无该值（`500px` 仅 66 行媒体查询）；锁定值来自账目 118/1004（G-CAND-126 原文） |
| `layout.appBarHeightPx=48` | 原件 66 的 48px 顶栏 | 原件 66 顶栏为 `height:64px!important`；48 是 Vuetify `dense` app bar 高度 → 缺口登记 |
| `title/control/bodyFontSizePx=18/13/14` | 原件 66 的 18/14/13px | 原件 66 的 18px 属 `#loading-center`、14px 属 `.posts-image-wh`、13px 属 63 行语言选择器 → 工程选择 |
| `layout.statusBorderWidthPx=2` | 原件 64 ydStyle 的 2px 状态边框 | 原件 64 的 2px 是 `.thumb{border-bottom:2px solid}`；状态边框 2px 由账目 645 锁定 |

出处实测命令（摘）：

```
$ grep -c "FF80AB" sources/frozen/Yande.re\ 瀑布流浏览-0.37.5.user.js   → 1（1363）
$ grep -c "BA68C8" …                                                   → 1（1362）
$ grep -n -o ".\{0,60\}height:64px!important.\{0,40\}" …               → 66（顶栏 64px）
$ grep -c "500px" …                                                    → 媒体查询，非侧栏宽度
$ python -c "…splitlines()[505]/[404]/[466]…"                          → G-CAND-527 / G-CAND-422 / G-CAND-488
```

**`m05-fix-report-r1.md` 的修正（只限点名处，留标记）**：§B-3 实证行把 `motionMs` 从 `[选择]` 同类清单移除并加「r2 更正（N-5）」段；§B-4 的 `ff80ab`/`ba68c8` 行号改为 1363/1362 并标「r2 更正」。其余内容未动。

## §2 复跑（命令原始末行）

```
$ npm run build
  ../../dist/web/assets/index-CgbbhNLn.css  728.47 kB │ gzip: 87.91 kB
  ../../dist/web/assets/index-PMYtpaxe.js   212.29 kB │ gzip: 67.44 kB
  ✓ built in 14.98s
（同字节状态连跑两次，chunk 名与字节一致）

$ npx playwright test tests/e2e/artist-panel
  40 passed (18.3s)

$ node tools/verify-readers.mjs
  PASS ZERO-READER keys=542
```

派单 §2 指定本轮必跑的全量 `npm test`：

```
$ npm test
ℹ tests 544
ℹ suites 0
ℹ pass 543
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 9252.9367
（与基线 544 / 543 / 0 / 1 一致）
```

其余三条结构校验顺手复跑：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B03`（统计 待依赖 23 / 已实现 61 / 未实现 112，与整改前一致）。

## §3 五项自证（逐条，先原文后证据）

1. **功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的原始 grill 勾选表行全部勾满（…逐行填实现位置／实际证据／状态…）**——本轮是整改，不增删 seq 覆盖：§2 仍 51 行，重算后每行落点可 `awk` 回查；M5 e2e 由 37 → 40 例全绿（只增不减），N-1/N-2 都带反向对照。**勾选表未由本报告勾选**：派单 §3 明令不得提前勾 `fill.json`/勾选表，B03 仍 46/536，收口由主控在 M6 统一回填。
2. **模块化：依赖单向，职责分层，领域可脱离 UI 测试**——N-1 的可见性判定放在宿主 `ArtistPanel`（它才知道筛选/排序后的 `entries`），浮层组件仍只接收 `sources`＋`anchor`，依赖方向不变；N-2/N-4 都收在 `FastScroll` 自身，未把拖动状态上提成跨组件协议。领域侧零改动，`src/server/artist-panel/query.js` 的测试仍不依赖任何 `.vue`。
3. **禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层…**——N-1 没有新增第二个关闭分支：`closePopover()` 仍是唯一关闭收口，watcher 只是调用它；`popoverRow` 也没有"先查 artists、再补判 entries"的双源，直接以 `entries` 为唯一可见性来源。N-2 只有一个 `onDragEnd`，四条触发路径共用。N-4 只有一个 `motionMs` 键＋一个 `--fs-motion` 变量。N-3 是删除第二表示（`hover` 状态）而非新增。
4. **禁止给不存在的东西加判定、校验：不放无调用方的公开面…不写不可达分支…**——N-3 删除的正是无读者状态与不可达三元；`hover` 删后无公开面变化。N-2 的 `blur`/`pointercancel` 有真实触发源（浏览器事件），不是"以后可能"的防御；`beforeDestroy` 的注销只对已注册监听生效（`removeEventListener` 幂等）。N-4 不新增 token 键。
5. **必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示**——N-1 一处 computed＋一处 watcher 调用即覆盖筛选与排序两种变化，后续加筛选条件不需要动浮层；N-2 加一种结束原因只改 `onDragEnd` 的注册/注销清单；N-4 改时长只改 `tokens.layout.motionMs` 一个键；N-5 只改报告标注，不改代码。同一事实仍各只有一处：关闭路径、结束函数、过渡值、可见性来源。

## §4 未尽事项

1. **二审报告缺席**：`artifacts/B03/m05-second-review-r2.md` 一类文件不在工作区；本轮按派单 §1 五项原文执行，未新建、未代写。
2. **`other-sources` 用例顺序依赖**：`500/501` 用例会改写模块级 `extras`，其后两条新用例锚定甲/乙且只依赖"入口存在"；若将来重排用例，需保持 `extras` 的恢复语句在 `500/501` 末尾（现已在 `:217` 恢复）。
3. **全量 e2e 未复跑**：派单只要求 M5 域＋全量 `npm test`；全量 e2e 的旧读数（79）保留在 `m05-build-report.md` §4 的历史段，M5 域以 `40 passed` 为准。
4. **`test-results/` 与截图副作用**：复跑会按当前用例重落 `artifacts/B03/screenshots/<spec>/`（`proof.js` afterEach），属测试设施行为，不属产品改动。
