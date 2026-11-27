# B04 M5 施工一审 r10（续同一审核会话，复核 r9 两条阻断的修正）

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现，不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**本轮结论：`FINAL: FAIL/1`。**

- **R9-E01 → 关闭**：10 行按 §5.1 改正；另用不设长度上限的正则全表复扫，**又揪出 2 行同类错指针（416-13／416-26）并一并改正**；全表 15 个 `tokens.json` 锚点 `BAD=0`。
- **R9-E02 → 未完全关闭**：30 个 `ResultsPage.vue` 锚点全部改正、全部成立；但 11 处额外修正里 **seq 454 仍指错一行**（`BatchKpiCards.vue:117（border-radius）`，圆角在 `:118`）→ **R10-E01（阻断｜记账，非产品缺陷）**。
- 188 个锚点：**187 成立 / 1 不成立**。产品侧 0 缺陷；`src/`、`tests/` 零改动；gate 全绿。

---

## 一、候选哈希（开工前／收工后，须相等）

```
开工前：FILES=351  TOTAL_BYTES=2537908  MANIFEST_SHA256=9d78971452751a81276d86ee4c648de96899c4430d637afdb4b72688d1bf278a
收工后：FILES=351  TOTAL_BYTES=2537908  MANIFEST_SHA256=9d78971452751a81276d86ee4c648de96899c4430d637afdb4b72688d1bf278a
```

- 脚本 `D:/tmp/r8-hastree.cjs`（每文件 sha256 前 16 hex + 字节 + 路径，再对拼接结果取 sha256）。
- 与 r9 基线**逐字节相同**（同 351 文件 / 2537908 B / 同一 sha256），即本轮 `src/`、`tests/` 零改动。
- `find src tests -newermt "2026-11-14 14:00"` → 仍是 r9 那 4 个文件（`results-toasts.spec.js` 15:07；`ResultsPage.vue`／`BatchKpiCards.vue`／`results-kpi.spec.js` 15:20），无新增。
- 本轮只有两个记账文件变动：`m5-seq-table.md`（主控 15:48）、`m5-obligation-verdict-r8.md`（我 15:49 起）。

---

## 二、必判 1 — seq 表 188 锚点（独立重算，不引用主控数字）

### 2.1 全表结构＋语义机检

`D:/tmp/r10-anchors.cjs`（判据：文件存在 / 行号 ≤ 文件行数 / 区间非空 / **括号标识符出现在区间文本中**）：

```
ROWS=121 UNIQ=121 ANCHORS=188 BAD=0 SEMFAIL=1
SEM 454 src/web/dashboard/BatchKpiCards.vue:117-117 ids(border-radius) first:border: var(--kpi-line) solid var(--kpi-outer);
```

- 结构面 `BAD=0`：121 行、seq 唯一 121、188 个 `src/...:line(-line)` 锚点全部可解析、全部在文件行数内、无空区间——与主控自报 `BAD=0` 一致（我是独立复算，未引用其脚本或输出）。
- 语义面 **187/188**：只有 seq 454 一条括号标识符不在区间内。
- 锚点按文件分布（`D:/tmp/r10-count.cjs`）：`ResultsPage.vue` 45、`NewArtistToasts.vue` 25、`results.js` 16、`BatchKpiCards.vue` 15、`store.js` 10、`OtherSourcesGroup.vue` 9、`search-match.js` 7、`ResultsSourceFilter.vue` 7、`TaskSourceProgress.vue` 6、`useToastTimers.js` 6、其余 14 个文件共 42。

### 2.2 不成立的那一条 —— R10-E01（阻断｜记账，非产品缺陷）

| seq | 现锚点 | 括号声称 | 该行实际内容 | 正确值 |
|---|---|---|---|---|
| 454 | `src/web/dashboard/BatchKpiCards.vue:117` | `border-radius` | `border: var(--kpi-line) solid var(--kpi-outer);`（这是 **452** 的实现） | `src/web/dashboard/BatchKpiCards.vue:118` |

文件实证（`BatchKpiCards.vue:116-122`）：

```css
116 .bkc__cards {
117   border: var(--kpi-line) solid var(--kpi-outer);
118   border-radius: var(--dash-radius);
119   overflow: hidden;
120   display: flex;
121   gap: 0;
122 }
```

**为何阻断**：按 `:117` 核查读到的是「外框宽度 1px」（452 的义务），不是「四角沿用既有卡片圆角」（454 的义务）。这与 r9 判 E02 的失效模式同类——「行号可解析，但指向的是别的实现」。对应运行证据本身没问题：`results-kpi.spec.js:177` 的 `expect(style.radius).toBe('6px')`（`:194`）覆盖 454，缺的只是指针。

**处置**：按本轮边界**未改该表**（主控已改，审核只报正确值），请把 `:117` 改为 `:118` 后重送。这是本轮唯一阻断。

### 2.3 抽 20 处打开文件读上下文（seq → 区间 → 读到的代码）

| # | seq | 锚点区间 | 读到的代码（原文摘录） | 判 |
|---|---|---|---|---|
| 1 | 336 | `ResultsPage.vue:356-363` | `:357 toggleOtherItem({ artistId, key }) {`；`:358 const list = this.otherExpanded[artistId] ?? [];`；`:359-361` indexOf/splice/push；`:362 this.$set(this.otherExpanded, artistId, list);` | 成立 |
| 2 | 338 | `ResultsPage.vue:113` | `otherExpanded: {}, // 338：画师内低频源子详情不跨画师继承（本页按 artistId 各自持有）` | 成立 |
| 3 | 341 | `ResultsPage.vue:17-18` | `:17 <div ref="scroller" class="rp__scroll" data-testid="results-scroll">`；`:18 <BatchKpiCards :kpis="data.overview.kpis" :verified-at="data.overview.verifiedAt" />` | 成立 |
| 4 | 349 | `ResultsPage.vue:299-304` | `:299 // 349：键入即时筛选（无回车）；清空即时恢复…`；`:300 onSearch(value) {`；`:301-303 this.ui.q = value; this.ui.page = 1; this.load();` | 成立 |
| 5 | 357 | `ResultsPage.vue:21-30` | `:21 <div class="rp__toolbar" v-scroll-visibility="getScrollContainer" …>`；`:22 <ResultsSearchBar …>`；`:23-29 <ResultsSourceFilter …>`；`:30 </div>` | 成立 |
| 6 | 363 | `ResultsPage.vue:311-329` | `:311 toggleSource(key) {`；`:312-325` 「全部来源 ↔ 具体来源」互斥分支；`:327 this.load();` | 成立 |
| 7 | 368 | `ResultsPage.vue:318-321` | `:318 if (index >= 0) list.splice(index, 1);`；`:321 if (list.length === 0) {`（回「全部来源」） | 成立 |
| 8 | 379 | `ResultsPage.vue:171-200` | `:171 saveScroll() {`；`:174 setDashboardScroll('results', { top: el.scrollTop, artistId: this.currentAnchor() });`；`:188 applyRestore()`；`:197 el.scrollTop = node != null ? node.offsetTop : (pending.top ?? 0);` | 成立 |
| 9 | 383 | `ResultsPage.vue:201-208` | `:201 keepAnchor(artistId) {`；`:205 const node = el.querySelector(\`.rag__group[data-artist-id="${artistId}"]\`);`；`:206 if (node != null) el.scrollTop = node.offsetTop;` | 成立 |
| 10 | 387 | `ResultsPage.vue:250-253` | `:250 if (this.knownArtists.has(group.artistId)) continue;`；`:251 this.addToast(group);` | 成立 |
| 11 | 411 | `ResultsPage.vue:154-161` | `:154 beforeDestroy() {`；`:156 this.clearToasts();`；`:157-158` 退订 + 移除 `visibilitychange` | 成立 |
| 12 | 421 | `ResultsPage.vue:290-299` | `:290 const node = this.$el.querySelector(…)`；`:291-294 if (node == null) { … target.failed = true; return; }`；`:296-297 scrollIntoView + removeToast` | 成立 |
| 13 | 430 | `ResultsPage.vue:17` | `<div ref="scroller" class="rp__scroll" data-testid="results-scroll">`（总览是它的第一个子节点，随它滚走） | 成立 |
| 14 | 452 | `BatchKpiCards.vue:116-120` | `:116 .bkc__cards {`；`:117 border: var(--kpi-line) solid var(--kpi-outer);` | 成立 |
| 15 | 453 | `BatchKpiCards.vue:127-130` | `:128 .bkc__cell + .bkc__cell {`；`:129 border-left: var(--kpi-line) solid var(--dash-border);` | 成立 |
| 16 | **454** | `BatchKpiCards.vue:117` | 读到 `border: …`（452 的宽度）；`border-radius` 在 `:118` | **不成立** |
| 17 | 455 | `tokens.json:60-61` ＋ `BatchKpiCards.vue:116-120` | `:60 "kpiOuterBorderLight": "#c4c4c4",`；`:61 "kpiOuterBorderDark": "#4a4a4a",`；`:117 … solid var(--kpi-outer);` | 成立 |
| 18 | 417 | `NewArtistToasts.vue:230-242` | `:231 .nat__thumb {`；`:235 width: var(--toast-thumb);`；`:240-243 .nat__thumb:hover { width: var(--toast-thumb-hover); }` | 成立 |
| 19 | 418 | `NewArtistToasts.vue:243-253` | `:245 .nat__thumb::before {`；`:251 width: var(--toast-thumb-hit);` | 成立 |
| 20 | 429 | `NewArtistToasts.vue:209` | `:209 padding-right: var(--toast-track);`（注释 `:208` 写明「非空时右侧始终预留 14px」） | 成立 |

另读上下文覆盖（未单列，均已打开文件核对）：`OtherSourcesGroup.vue:9/12-22/24-40/27/37/62/99-102/119`、`other-sources-state.js:16/22-41/48-61/65-85/74-78/80-82`、`store.js:40/45/48/53-60/56/58/213-215/219-221/224-226`、`TaskSourceProgress.vue:42-49/46/114-118/122-131/150-154/155-158`、`KpiCard.vue:10-11/28-31/37-44/59-61`、`ToastItem.vue:5-17/28-31/51-56`、`tokens.json:60-71`。

### 2.4 41 处改动逐处复核

**(a) 30 处 `ResultsPage.vue` 锚点：30/30 成立。**

| seq | 现锚点 | 区间内的实现 | 判 |
|---|---|---|---|
| 336 | `:356-363` | `toggleOtherItem`（`:357`）＋ splice/push（`:359-361`） | 成立 |
| 337 | `:358-363` | 同上，`splice` 在 `:360` | 成立 |
| 339 | `:353-355` | `toggleOther()`／`this.ui.otherOpen = !this.ui.otherOpen` | 成立 |
| 344 | `:347-352` | `const list = this.ui.expanded` ＋ push（多开） | 成立 |
| 345 | `:347-352` | `splice`（`:349`）再点只收自身 | 成立 |
| 349 | `:299-304` | `onSearch(value)` 全量（含 `:299` 注释） | 成立 |
| 359 | `:345-351` | `toggleArtist`（`:346`）全量 | 成立 |
| 363 | `:311-329` | `toggleSource` 全量 | 成立 |
| 367 | `:312-329` | `allSources` 互斥分支 | 成立 |
| 368 | `:318-321` | 取消最后一个来源回「全部」 | 成立 |
| 378 | `:311-329` | `toggleSource`（来源选择写回会话态） | 成立 |
| 379 | `:171-200` | `saveScroll` ＋ `applyRestore`（恢复滚动位置） | 成立 |
| 380 | `:180-199` | `currentAnchor`（稳定画师身份） | 成立 |
| 381 | `:195-198` | `el.scrollTop = node != null ? node.offsetTop : (pending.top ?? 0)` | 成立 |
| 383 | `:201-208` | `keepAnchor` | 成立 |
| 384 | `:225-231` | `$nextTick` 内 `if (background) this.keepAnchor(anchor)` | 成立 |
| 385 | `:239-263` | `syncToasts`（`:239-254`） | 成立 |
| 386 | `:289-299` | `locate` 全量 | 成立 |
| 387 | `:250-253` | 新画师循环 `addToast`（`:251`） | 成立 |
| 390 | `:274-277` | `onToastHover` → `timers.pause/resume` | 成立 |
| 391 | `:290-299` | 定位成功后 `removeToast`（`:297`） | 成立 |
| 392 | `:240-255` | `const visible = new Set(data.groups…)` ＋ 新增判定 | 成立 |
| 393 | `:255-263` | `addToast` ＋ `$nextTick` 内 `timers.add` | 成立 |
| 394 | `:242-248` | `knownArtists = visible`（不补发历史） | 成立 |
| 395 | `:245-247` | `if (!visible.has(…)) this.removeToast(…)` | 成立 |
| 397 | `:257` | `this.toasts.push({…})` | 成立 |
| 412 | `:242-248` | `knownArtists` 重置分支 | 成立 |
| 421 | `:290-299` | `target.failed = true`（`:293`） | 成立 |
| 423 | `:290-299` | 失败文案由 `failed` 驱动、不改计时 | 成立 |
| 424 | `:289-299` | `locate` 可重复进入（失败后仍可点） | 成立 |

说明：主控实际取的值与 r9 §5.1 建议值在 3 处略有差异（`349` 取 `299-304` 而非 `300-305`；`359` 取 `345-351` 而非 `346-352`；`336` 取 `356-363` 而非 `357-357`），差异均为「多吃一行方法前注释 / 覆盖整个方法体」，标识符与语义都在区间内，判**成立**，不另计缺陷。

**(b) 11 处额外修正：按文件全覆盖复核（不依赖主控自述的具体条目）。**

| 文件 | 该表内锚点数 | 复核结果 |
|---|---|---|
| `BatchKpiCards.vue` | 15 | 14 成立 / **1 不成立（454）** |
| `OtherSourcesGroup.vue` | 9 | 9 成立（`:9` v-if、`:12` data-open、`:24-40` osg__item、`:27` 指令、`:37` osg__detail、`:62` headScrollGetter、`:99-102` column、`:119` sv-hidden） |
| `other-sources-state.js` | 5 | 5 成立（`:16` otherDetailsAfterSwitch、`:22-41` createOtherGroupOpen、`:48-61` createMainSourceOpen、`:65-85` createOtherSourcesState、`:74-78` toggleOtherItem、`:80-82` applyOtherSourcesSwitch） |
| `store.js` | 10 | 10 成立（`:40` otherOpen、`:45` mainSourceOpen、`:48` historyOtherOpen、`:53-59` resultsUi、`:56` allSources、`:58` expanded、`:213-215`/`:219-221`/`:224-226` 三个 setter） |
| `TaskSourceProgress.vue` | 6 | 6 成立（`:42-49` OtherSourcesGroup、`:46` head-scroll-getter、`:114-118` otherExpanded、`:122-131` created、`:150-154` headScrollGetter、`:155-158` toggle） |

（上表锚点数之和 45，覆盖 11 处额外修正所在全部文件；比「逐条核对主控自述的 11 处」更严。）

### 2.5 结论

```
ANCHORS 187/188 成立（1 条不成立：seq 454 → 应为 BatchKpiCards.vue:118）
```

按「若还有错，给正确行号并阻断」的口径，**不能**写 `ANCHORS PASS 188/188`；记 **R10-E01**。

---

## 三、必判 2 — 10 行指针改正 ＋ 全表 `tokens.json` 复扫

### 3.1 改前／改后对照（10 行，只改证据列行号，判定与义务句未动）

| itemId | 改前指针 | 改后指针 | 该行实际（`tokens.json`） |
|---|---|---|---|
| 417-01 | `:32-33` | `:68-69（toastThumbPx=5 / toastThumbHoverPx=8）` | `:68 "toastThumbPx": 5,`；`:69 "toastThumbHoverPx": 8,` |
| 417-07 | `:35` | `:71（toastThumbMinPx=32）` | `:71 "toastThumbMinPx": 32,` |
| 418-01 | `:35` | `:70（toastThumbHitPx=14）` | `:70 "toastThumbHitPx": 14,` |
| 419-09 | `:36` | `:71（toastThumbMinPx=32）` | 同上 |
| 419-15 | `:36` | `:71（toastThumbMinPx=32）` | 同上 |
| 429-02 | `:30` ＋ `:31-36` | `:67（toastTrackPx=14）` ＋ `:67-71（5/8/14/32 几何）` | `:67 "toastTrackPx": 14,`；`:67-71` 含 14/5/8/14/32 |
| 429-09 | 同上 | 同上 | 同上 |
| 429-10 | 同上 | 同上 | 同上 |
| 429-11 | 同上 | 同上 | 同上 |
| 441-04 | `:34` | `:63（kpiHighlightMs=150）` | `:63 "kpiHighlightMs": 150,` |

### 3.2 加严全表复扫（本轮新发现 2 行并已改正）

`D:/tmp/r10-tokens2.cjs`：正则括号**不设长度上限**，括号内**每个**标识符都必须出现在区间文本中。

```
TOKEN_ANCHORS=15 BAD=0
```

- 全表共 **15** 个 `tokens.json` 锚点（405-05/06/16、416-13/26、417-01/07、418-01、419-09/15、429-02/09/10/11、441-04），逐个与令牌名比对后 **0 不符**。
- **新发现（本轮改正）**：`416-13`、`416-26` 原写 `tokens.json:30-36（toastTrackPx 14 / toastThumbPx 5 / toastThumbHoverPx 8 / toastThumbHitPx 14 / toastThumbMinPx 32）`，而 `:30-36` 是 `layout` 的 `titleFontSizePx/controlFontSizePx/bodyFontSizePx` 与 `rowState` 两个异常底色——五个令牌一个都不在区间内。已改为 `:67-71`（五个令牌逐行对齐：67 track / 68 thumb / 69 hover / 70 hit / 71 min）。
- **r9 为何漏掉**：r9 与 40-seq 脚本的括号正则限长 `{0,90}`，该括号实长 **98** 字符 → 整条指针被正则静默跳过（实测：`LEN=98 CAP90=false CAP400=true`）。r9 §4 对 seq 416 只核了 `NewArtistToasts.vue:213/:28`，没核这条 `tokens.json` 指针。本轮改用无上限正则后暴露，属「同类错指针」，已按必判 2(c)「新发现的，本轮一并改正并列出」处理。
- 另：`405-05/06/16` 的 `tokens.json:29（motionMs=150）` 实测 `:29 "motionMs": 150,`，成立。

### 3.3 令牌真实存在且真实被消费（读点复核）

| 令牌 | 定义行 | 消费点 |
|---|---|---|
| `toastTrackPx=14` | `tokens.json:67` | `NewArtistToasts.vue:79` 下发 `--toast-track` → `:209 padding-right`、`:229 width` |
| `toastThumbPx=5` | `:68` | `:80` 下发 `--toast-thumb` → `:235 width` |
| `toastThumbHoverPx=8` | `:69` | `:81` 下发 `--toast-thumb-hover` → `:241 .nat__thumb:hover width` |
| `toastThumbHitPx=14` | `:70` | `:82` 下发 `--toast-thumb-hit` → `:251 .nat__thumb::before width` |
| `toastThumbMinPx=32` | `:71` | `:83` 下发 `--toast-thumb-min`；`:161` `Math.max(tokens.results.toastThumbMinPx, ratio * el.clientHeight)` 参与最短长度钳制 |
| `kpiHighlightMs=150` | `:63` | `BatchKpiCards.vue:79 setTimeout(…, tokens.results.kpiHighlightMs)` |
| `toastMaxVisible=3` | `:66` | `NewArtistToasts.vue:50 MAX_VISIBLE` |

- `useToastTimers.js` 不直接读 `tokens.json`：时长／空闲阈值由调用方传入——`ResultsPage.vue:142-145 createToastTimers({ durationMs: tokens.results.toastDurationMs, scrollIdleMs: tokens.results.toastScrollIdleMs })`。故 10 行所改的几何令牌（track/thumb/hover/hit/min）与该模块无关，不存在「改了行号但读点断掉」的情况。

### 3.4 结论

**R9-E01 关闭**：10 行改正成立；另 2 行同类改正；全表 15 个 `tokens.json` 锚点 `BAD=0`；判定列与义务句未动（见 §5 的分布复算）。

---

## 四、必判 3 — r9 的 40 seq 抽查重做

同一清单、同一脚本（`D:/tmp/r10-40.cjs`；`r10-40c.cjs` 为括号不限长版本，结果相同）：

```
SEQS=40  OK=33  FAIL=7  [343,354,355,361,365,418,425]
```

**按 r9 判据（文件存在 ＋ 行号在文件内 ＋ 区间非空 ＋ 能读到所声称的证据）→ 40/40 成立。** r9 失效的 4 组（417、418、419、429）已全部转为可核：

| seq | r9 | r10 | 依据 |
|---|---|---|---|
| 417 | 不成立（`:32-33`） | 成立 | `:68-69` = toastThumbPx / toastThumbHoverPx |
| 418 | 不成立（`:35`） | 成立 | `:70` = toastThumbHitPx |
| 419 | 不成立（`:36`） | 成立 | `:71` = toastThumbMinPx |
| 429 | 不成立（`:30`） | 成立 | `:67` = toastTrackPx（＋`:67-71` 几何） |

**7 个 SEM 标记逐条裁决**（本轮脚本对每个 seq 的**每条**指针做标识符比对，比 r9「每 seq 抽一条代表指针」更严，故多出这些标记）：

| 标记 | 指针 | 括号 | 裁决 |
|---|---|---|---|
| 343-01/03/07/10 | `store.js:53（expanded 默认空数组）` | 状态字段名 | `:53` 是 `resultsUi: {`，字段在 `:58 expanded: [],`——同一字面量内可见，属**容器级指针**。判成立，列观察项 **O-01**（正确值 `:58`，本轮无权改这四行） |
| 354-09 / 355-08 / 361-12 | `identify.js:47（UID/URL 路径独立）` | 路径名（概念） | `:47 async function identify(repo, input = {}) {`；`:48` 走 url 分支、`:64-66` 走 platform+accountUid 分支，`:45-46` 注释即写明该分工 → 成立 |
| 365-03 | `search-match.js:90-92（AND）` | 概念词 | `:90 export function matchesTerms(fields, terms) {`（`every` 即 AND） → 成立 |
| 365-10 | `results-routes.js:53-59（K403 不入候选）` | 规则键 ＋ 否定断言 | `:53` 注释「候选来源＝正式接入且已验收」；`:54-59` `SELECT source FROM source_adapter WHERE state = 'active'` → 成立 |
| 418-15…20 | `NewArtistToasts.vue:28-40（G423 溢出才渲染）` | 规则号 | `:29 v-if="overflow"` → 成立 |
| 425-17 | `ToastItem.vue:5-15（无 tabindex/keydown，键盘适配未实施）` | 否定断言（属性名） | `:5-15` 的 `<button>` 上确无 `tabindex`／`keydown`（`:12-14` 只有 click/mouseenter/mouseleave） → 成立 |

结论：**40/40**；7 个标记中 6 项为非标识符括号或函数入口锚点（不成立的是扫描器的语义误报，不是表错），1 项（343）为可核但不精确的容器级指针，列观察项。

---

## 五、必判 4 — 零新增改动

- **候选哈希**：开工前 = 收工后 = `9d789714…`（§1），与 r9 基线同一值。
- **改动面**：`src/`、`tests/` 14:00 后无新文件、无 mtime 变化；本轮只写了两处**记账**内容：
  1. `artifacts/B04/m5-obligation-verdict-r8.md`：10 行（r9 §5.1 指定）＋ 2 行（416-13／416-26，本轮新发现），**只改证据列行号**；
  2. 本报告。
- **未改**：`m5-seq-table.md`（主控已改；454 只报正确值，不自己动）、`src/`、`tests/`、`fill.json`、`rule-table.md`、`ledger/`、`AGENTS.md`、`HANDOFF.md`、`PLAYBOOK.md`、`evidence/`、既有报告。
- **判定分布复算**（`D:/tmp/r10-dist.cjs`）：

```
ROWS=2052  {"非义务":994, "in":1055, "out":3}
```

  三行 `out` 是 `411-01`、`452-09`、`454-08`——即 r9 已判 `in` 的三条，但**文件里仍是 r8 的 `out`**（r9 §3.2 的新判只写进了 r9 报告，未回写文件）。本轮授权只含那 10 行 ＋ tokens 类新发现，未动这三行，列观察项 **O-02**。除这 3 行外，判定分布与 r9 报告 `1058/0/994` 的差额恰好等于这 3 行，说明**我改的 12 处没有任何判定变更**。

---

## 六、gate 汇总（自己跑，未引用主控数字）

```
node --test                                   : tests 871 / pass 870 / fail 0 / skipped 1   （13.16s）
node tools/verify-readers.mjs                 : PASS ZERO-READER keys=823
node tools/verify-batch-table.mjs B04         : 已实现 106 / 未实现 205 / 待依赖 4 / PASS BATCH-TABLE B04
单文件 >20000 B（钩子扩展名 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html，src+tests）: GT20000_CODE_COUNT=0
npx playwright test results-toasts.spec.js results-kpi.spec.js（合并跑）: 21 passed (36.5s)   exit 0
```

- 体积检查补充：不过滤扩展名的原始命令会得 **count=1**，唯一命中是 `src/server/pinyin-table.json`（266,981 B，拼音数据表，非代码、不在钩子扩展名内），见观察项 O-04。
- gate 全绿不改变结论：本轮唯一阻断在 gate 覆盖不到的地方（证据索引行号）。

---

## 七、观察项（非阻断）

- **O-01**｜`m5-obligation-verdict-r8.md` 中 `343-01/03/07/10` 的 `src/web/shell/store.js:53（expanded 默认空数组）`：`:53` 是 `resultsUi: {`，`expanded: []` 在 **`:58`**。属容器级指针（同一字面量内可核），建议下轮回填时改为 `:58`。本轮边界只允许改那 10 行（＋tokens 类新发现），故未动。
- **O-02**｜判定表三行仍为 `out`（`411-01`、`452-09`、`454-08`）。r9 已判 `in` 并给出新证据（r9 §3.2 表），但文件未回写；文件分布 `1055/3/994` ≠ r9 报告 `1058/0/994`。建议主控把 r9 §3.5 的 387 行重判结果整体回填时一并处理（这是「回填」动作，不是新判）。
- **O-03**｜`419-09` 的义务句写「5px／8px／14px」，其行证据指向 `toastThumbMinPx=32` ＋ 测试行（覆盖 14/32）；5/8 的证据在同 seq 的 `417-01` 行与 `NewArtistToasts.vue:235/241`。seq 419 的整段义务是「最短 32px、轨道不足不溢出」，故不阻断；若下轮要做「句—证」逐句对齐，可把 5/8 补进该行。
- **O-04**｜`src/server/pinyin-table.json` 266,981 B 是 `src`＋`tests` 内唯一 >20 KB 文件，属数据表（`.json` 不在 pre-commit 钩子的扩展名清单内，不触发拒绝）。AGENTS.md §6 给出的原始命令不过滤扩展名，会得 count=1；建议命令按钩子扩展名过滤后再判 count=0（历史即如此，非本轮引入）。
- **O-05**｜扫描器口径：40-seq 脚本的括号正则限长 `{0,90}` 会**静默跳过**超长括号（实测 98 字符 → 不匹配），这正是 r9 漏掉 `416-13/26` 的原因。后续复扫请用无上限 `[^）]*`，否则长括号行会成为盲区。

---

## 八、结论

| 项 | 表态 | 依据 |
|---|---|---|
| 1 功能完整 | **产品侧成立，记账侧 1 处不成立** | 三条 `out` 已关闭且各有可运行 e2e（`results-toasts.spec.js:226`、`results-kpi.spec.js:216`）；40 seq 抽查 40/40；`node --test` 871/870/0/1。缺口：seq 454 的代码位置锚点指错一行（R10-E01） |
| 2 模块化 | 成立 | 本轮零代码改动；`GT20000_CODE_COUNT=0`；无新文件、无新层 |
| 3 禁止补丁套补丁 | 成立 | 本轮零代码改动；r9 已核的「清除只一处、外框只一处」未被破坏 |
| 4 禁止给不存在的东西加判定 | 成立 | 零代码改动；`verify-readers` `keys=823`（与 r9 同值，未增键） |
| 5 必须留下良好的修改空间 | 成立 | 只改证据列行号，不动结构与判定；`tokens.json` 行号与令牌一一对应后，后续改动只需动一处定义 |

- **R9-E01：关闭**（10 行改正 ＋ 2 行新发现改正，全表 `BAD=0`）。
- **R9-E02：未完全关闭** → 30 处 `ResultsPage.vue` 锚点 30/30 成立，11 处额外修正中 seq 454 仍错一行 → **R10-E01（阻断｜记账）**。
- 产品代码缺陷：**0**。
- 修正只需把 `BatchKpiCards.vue:117` 改为 `:118`（一处、一行），不需改产品代码。

按 PASS 条件「188 锚点全成立」，本轮不通过。

FINAL: FAIL/1
