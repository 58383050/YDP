# B03 M5 一审 r3（复核整改 r2 对二审 5 项阻断 N-1…N-5 的处置）

- 审席：一审固定会话（r1 FAIL → 整改 r1 → r2 PASS → 二审 r1 FAIL → 整改 r2 → 本轮 r3）；只读。
- 判据 = 项目最高要求五项（`AGENTS.md` 顶部原文）。全部结论独立实测（哈希/源码/账目/机检复跑），不引执行席自报。
- 送审对象：`artifacts/B03/m05-fix-report-r2.md`、更新后的 `m05-build-report.md`、4 个改动文件、其余 21 文件零改动声明。

## §0 送审件哈希复算

25 文件逐个 `sha256sum`+字节数实测，与整改报告 r2 §0 **逐行一致（25/25）**；4 个改动件（`ArtistPanel.vue 2b02d831…/26590`、`FastScroll.vue ccbc508a…/6781`、`fast-scroll.spec.js d21a47d1…/10407`、`other-sources.spec.js 3bd64ef1…/16490`）与 §0.1 前后对照吻合，其余 21 件与 r2 审核时点（MANIFEST `42309682…`）零变化。

**MANIFEST 复算**（同算法：`"<相对路径> <完整hex>\n"` 拼串再 SHA-256）：

```
MANIFEST(actual) = c0974bf4eaf2224530b44d0b479e202c795c6e45bc43fc52616b621f484a737a
MANIFEST(report) = c0974bf4eaf2224530b44d0b479e202c795c6e45bc43fc52616b621f484a737a   ✓
```

冻结原件 `c2e1aee9…96cc / 469175 B` 未变 ✓。

**送审路径勘误**：派单写 `src/web/components/artist/`，该目录不存在；实际为 `src/web/artist-panel/`（与全部前轮一致）。按实际路径审核。

## §1 二审阻断闭合判定（逐条对源码实测）

### N-4 `0.1s` 违反锁定 150ms — 闭合 ✓
- `grep -rn "0\.1s" src/web tests/e2e` → **0 命中**（全仓）。
- `MOTION_MS` 单一表示：`FastScroll.vue:36` `const MOTION_MS = tokens.layout.motionMs`；`trackStyle` 只输出一个 CSS 变量 `--fs-motion`（:80）；`transition`（:163）三处时长全用该变量。`tokens.json:29` `"motionMs": 150`，本轮零改动（哈希 `b39c0e35…` 前后一致）。
- 锁定值出处实测：账目 seq 506 G-CAND-527（RULE_LEDGER.csv :2864）「本次新增的顶部工具区显隐过渡采用G422所规定**150ms Ease-out**（开始较快、结束变慢）」；seq 405 G-CAND-422（:2120、:2123）「今后所有…新增一段有始有终的UI过渡动画，默认采用 **duration=150ms、easing=ease-out**」为全项目新增过渡统一标准。FastScroll 滑块过渡属「新增过渡」，150ms 合规。
- e2e 实证：`fast-scroll.spec.js:54-55` 读计算样式 `transitionDuration`，断言每一项 `=== '0.15s'`，实测通过（40 例全绿内含）。

### N-2 拖动取消/失焦/销毁 — 闭合 ✓
自读 `FastScroll.vue`：
- `onThumbDown`（:104-114）一次注册四类 window 监听：`pointermove`/`pointerup`/`pointercancel`/`blur`（:109-113）；
- `onDragEnd`（:124-130）是**唯一结束函数**：置 `dragging=false` 并 `removeEventListener` 全部四类；四条触发路径（pointerup / pointercancel / blur / `beforeDestroy` :140-142 调用同一函数）共用，无第二结束分支；
- e2e（`fast-scroll.spec.js:146`）用 `addInitScript` 包裹 add/removeEventListener，按 `bound on*` 只数本组件回调，实测序列：未拖 `[0,0,0,0]` → 按下 `[1,1,1,1]` → `pointercancel` 后 `[0,0,0,0]` 且浮窗消失、继续移动指针 `scrollTop` 不再变化 → 再拖起后 Esc 销毁侧栏 → `[0,0,0,0]`。真断言（监听计数 + 几何 + 滚动冻结），非元素存在。

### N-3 无读者状态与不可达分支 — 闭合 ✓
- `grep "this\.hover\|hover:"` 于 FastScroll.vue → **0 命中**（`data` 只剩 `dragging/pointer`；悬停宽/色由 `.fast-track:hover .fast-track__thumb`（:165-169）纯 CSS 驱动，`--fs-thumb-hover-*` 仍有读者）；
- `onDragMove` 死三元已删：`span <= 0` 提前返回后直接计算（:118-121）；
- 保留的 `span === 0` 仅 `onTrackDown`（:137）一处：可视高度 < 40px 时 `thumbHeight = trackHeight` → `span = 0` 可达，守卫防 `0/0`，非死分支。

### N-1 浮层生命周期跟随可见结果集 — 闭合 ✓
自读 `ArtistPanel.vue`，关闭路径全图：
- `popoverRow` computed（:257-259）改在 **`entries`（筛选＋排序后的真实可见结果集）** 内取锚定行，取不到即 `null`——无「先查 artists 再补判」双源；
- watcher（:292-298）：行被筛掉/排走或来源清空 → `this.closePopover()`（:295），与关闭按钮（:98 `@close`）、外点（`onDocumentDown` :536）、`reanchor` 失联/出视口（:541、:548）**同一条关闭路径**；`reanchor`（:538-552）仍按真实列表视口与行矩形判定；
- `closePopover`（:527-529）是唯一业务关闭收口。全文件直接调 `setPanelPopover(null)` 仅剩两处：`toggleOther` :520（同一入口再点关闭的 toggle 臂，r1 既有代码，非本轮新增）与 `beforeDestroy` :344（销毁清理，非业务分支）。**本轮未引入第二关闭分支**，且把原 watcher 里的直调收进了 `closePopover`（修复了旧写法漏清 `popoverTrigger` 的问题）；
- e2e 两条新用例（`other-sources.spec.js` :234、:268）均真断言：过滤用例——锚定行首屏（`scrollTop===0`）、纯键盘输入，断言行消失/浮层 `toHaveCount(0)` 且全程 `__mousedowns===0`、`__scrolls===0`（排除外点与滚动两条旁路）；排序用例——名称序→默认序浮层随入口下移且 `|Δy|≤2px` 贴新入口下方，→名称倒序行出视口即关闭（行几何在列表视口外实测），全程 0 mousedown。整改报告附反向对照（改回查 `artists` 后过滤用例失败于 `toHaveCount`），用例非空转。

### N-5 报告出处与「选择」说明错误 — 闭合 ✓
五处更正逐项对冻结原件与账目实测：
1. `motionMs=150` → 锁定值：G-CAND-527/422 原文见 N-4，属实；
2. `otherSources.maxHeightMarginPx=16` → `[选择]`：G-CAND-488（RULE_LEDGER.csv :2609）原文只要求「合理上限应受实际**视口与必要可点击安全边距约束，不能凭空指定固定px高度**」；§3.B 有理由/替代（8/24）/替换落点（`OtherSourcesPopover.vue:49` MARGIN）；
3. `#FF80AB` → 原件 **1363**（`grep -c` 全件 1 命中，:1363 `accent: "#FF80AB"`）；`#BA68C8` → **1362**（1 命中）✓；
4. `panelWidthPx=500`：原件 `500px` 仅 :66 媒体查询与 :10008 无关片段，无侧栏宽度 → 锁定值改记 G-CAND-126（账目 :419 `ARTIST_OVERLAY_500PX`）✓；`appBarHeightPx=48`：原件 :66 顶栏实测 `height:64px!important` → 改**缺口登记** ✓；
5. 字号 18/13/14 → 工程选择（原件 :66 的 18px 属 `#loading-center` 等误引已更正）；`statusBorderWidthPx=2` → 账目 :645「边框厚度定为2px（非1.5px或3px）…此2px只锁定按钮状态边框」（G-CAND-187），原件 :64 的 2px 是缩略图下边框，误引已更正 ✓。
`m05-build-report.md` §3 现为逐键三类标注（锁定值/工程选择/缺口登记），抽读 26 行与实测一致；`m05-fix-report-r1.md` 的两处点名修正带「r2 更正」标记。

## §2 补丁套补丁检查

- N-1 无新增关闭分支（见 §1 N-1 路径全图）；watcher 收进 `closePopover` 是消除旧直调，不是新装修；
- N-2 单一 `onDragEnd`，四路共用；`beforeDestroy` 不另写注销清单，调同一函数；
- N-4 单一 token 键＋单一 CSS 变量，无第二表示；
- N-3 是删除第二表示/死分支，方向正确；
- 无新建补丁文件，全部改法落回既有组件职责。

## §3 回归与禁改面（独立复跑）

```
$ npm run build
  dist/web/assets/index-PMYtpaxe.js  212.29 kB │ gzip: 67.44 kB
  ✓ built in 14.75s                        （与整改报告 §2 chunk 名逐字一致）

$ npx playwright test tests/e2e/artist-panel
  40 passed (18.2s)

$ node tools/verify-readers.mjs
  PASS ZERO-READER keys=542

$ npm test   （派单指定抽验）
  pass 543 / fail 0 / skipped 1            （与整改报告 §2 一致）
```

禁改面（mtime 归因，整改窗 = 20:36—20:52）：`src/server/**`（全域 20:00 后 0 文件）、`tools/**`（0）、`ledger/**`（0）、`artifacts/B03/fill.json`（16:43:10，M4 窗）——四域全部无新改动 ✓。`tokens.json`/`App.vue`/`store.js` 等 21 件哈希与 r2 时点一致 ✓。

## §4 抽查表（§2 落点 × 改动文件）

| seq | 报告落点 | 实测 | 结论 |
|---|---|---|---|
| 122 | FastScroll 60-65 / 88-91 / 104-114 / 132-138 | :60/:88/:104/:132 全中（104 区间含 pointercancel/blur 注册） | PASS |
| 500 | ArtistPanel watch popoverRow 292-301 | :292 命中 | PASS |
| 127 | scheduleLeave 632-641 / onKeydown 624-628 | :632/:624 命中 | PASS |
| 501 | popoverRow computed 257-259（entries 锚定） | :257 命中 | PASS |

e2e 断言原文 4 条（本轮新增/改动用例）：`expect(durations.split(',').map(...).every((s) => s === '0.15s')).toBe(true)`；`expect(await counts()).toEqual([1,1,1,1])` → `toEqual([0,0,0,0])`（监听计数）；`expect(await page.evaluate(() => window.__mousedowns)).toBe(0)`；`expect(Math.abs(popAfter.y - (after.y + after.height))).toBeLessThanOrEqual(2)`。用例 37→40（只增），既有断言未放宽（row-state/panel-shell/exception-filter 哈希与 r2 一致）。

## §5 阻断清单

无。

## §6 观察项（不阻断）

- **O1**：`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（未跟踪）mtime 20:29:03，落在二审结束与本轮开工（20:36）之间，非整改窗内、非四域禁改面；无法从文件证据归因（无 VCS 基线）。请主控确认是否本人回填动作并留痕；若非，需查并行席位。
- **O2**：`toggleOther` :520 的 toggle 关闭臂直调 `setPanelPopover(null)`，不复用 `closePopover()`（留下过期 `popoverTrigger`，下一次开浮层覆写、无功能影响）。r1 既有代码、两轮审核均未点名、非本轮新增分支；收口前可顺手统一（一行），或登记不动。
- **O3**：`m05-second-review-r1.md` 仍未在工作区落盘（整改报告 §4.1 同样登记）；主控归档时补齐，避免下一轮无阻断原文可查。
- **O4**：全量 e2e（11 spec）本轮未复跑，M5 域以 40 passed 为准；主控收口前跑一次全量 e2e + `npm test` 取最终末行归档（与 r2 审核 O2 同）。
- **O5**（流程确认）：整改报告 §0 重冻时间点 20:49 晚于最后代码编辑（20:47:27），本轮冻结顺序正确——r2 审核 O6 的流程教训已在本轮落实。

## §7 五项表态

1. **功能完整**——成立：N-1…N-5 全部闭合；51 条落点在改动文件上重新抽查全命中；M5 e2e 40 例全绿（只增）、`npm test` 543/0、build/机检末行与报告一致；勾选表未提前勾（主控 M6 职责）。
2. **模块化**——成立：可见性判定在宿主 `ArtistPanel`（唯一知道 `entries` 的层），浮层组件仍只收 `sources`＋anchor；拖动状态收在 `FastScroll` 自身；领域侧零改动。
3. **禁止补丁套补丁**——成立：关闭路径、结束函数、过渡时长、可见性来源各只有一处权威实现；N-3 删除的正是第二表示；无新建补丁文件。
4. **禁止给不存在的东西加判定**——成立：删无读者 `hover` 状态与死三元；`blur`/`pointercancel` 有真实浏览器触发源；`beforeDestroy` 只注销已注册监听。
5. **必须留下良好的修改空间**——成立：本轮 4 文件、+392B/+669B/+3446B/+4470B，无一处改动牵涉第三文件；新增结束原因只需改 `onDragEnd` 注册/注销清单；改时长只动 `tokens.layout.motionMs` 一键。

---

**FINAL: PASS / 0**

二审 r1 五项阻断（N-1…N-5）全部闭合，候选（MANIFEST `c0974bf4…`，25 文件）即为通过对象。移交主控：O1 验收矩阵 20:29 改动归因；O3 补落盘二审报告；O4 收口前全量 e2e＋`npm test` 末行归档。按协作细则，后续候选字节变更由同一审核席位 `--resume` 续审。
