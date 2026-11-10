# M5 整改 r1 报告（B03 · 处置一审 r1 的 6 项阻断）

- 执行席：本会话（整改执行 Agent）；日期：2026-11-09。
- 开工 = 收口 HEAD：`dacec4ecf09a6777cf4cf6e50b77fc986984ea5d`（`git rev-parse HEAD` 实测；本轮未提交、未建 tag）。
- 依据：派单 §1 的六项阻断原文（一审报告 `artifacts/B03/m05-first-review-r1.md` **未在工作区落盘**，按派单要求只登记缺口、不代写、不新建该文件——见 §4 未尽事项）。
- 判据 = 项目最高要求五项（`AGENTS.md` 顶部，原文照抄在派单；本报告 §3 逐条表态）。
- 改动面（严格限于派单 §0）：`src/web/artist-panel/{PanelHeader,ArtistRow,RowStatus}.vue`、`tests/e2e/artist-panel/panel-shell.spec.js`、`artifacts/B03/m05-build-report.md`、本文件。**零改动**：`src/server/**`、`tests/{unit,integration}/platform/**`、`tests/integration/identity/**`、`artifacts/B03/fill.json`、`artifacts/acceptance/*.csv`、`ledger/**`、`sources/frozen/**`、`tools/**`、`src/web/shell/tokens.json`（B-3 选 a，见下）。

## §0 改动前后哈希

### 0.1 开工读数（逐个 25 文件；`sha256sum | cut -c1-16` + `stat -c%s`）

开工时与旧报告 §0 的差异只有一行——`row-state.spec.js`：

```
$ for f in <25 files>; do sha256sum "$f" | cut -c1-16; stat -c%s "$f"; done
b39c0e358e42402b     1597  src/web/shell/tokens.json
9f20bce9f52c6279     4153  src/web/shell/store.js
3c893aeec4529fad     1575  src/web/shell/routes.js
a3d38e80851f7018     3542  src/web/App.vue
526fcdcb2d46bff0     2324  src/web/main.js
50db851b787f2304    12431  src/web/artist-panel/SourceButtons.vue
ca45dc31e0998a45     3474  src/web/artist-panel/RowStatus.vue        ← 本轮改
608e9170aee3efbf     7336  src/web/artist-panel/ArtistRow.vue         ← 本轮改
717ac7c72434e9b4     5590  src/web/artist-panel/PanelHeader.vue       ← 本轮改
bb7f58c78d61c38f    26198  src/web/artist-panel/ArtistPanel.vue
ca255a509b4457d7     6112  src/web/artist-panel/FastScroll.vue
c8aec42ceff50abd     3142  src/web/artist-panel/EmptyState.vue
984c50c08b059255     5876  src/web/artist-panel/SearchCandidates.vue
3a5c6f731d0c1ed4     1429  src/web/artist-panel/ExceptionFilterBar.vue
161f5fa24d270cbf     5500  src/web/artist-panel/OtherSourcesPopover.vue
9ce4bf02e5048adb    11819  src/web/artist-panel/SourceManagerModal.vue
6dd36ff21fccb367     3997  tests/e2e/fixtures/m5-env.js
a85166aa5097c43e    13981  tests/e2e/artist-panel/panel-shell.spec.js   ← 本轮改
11670e2aada8ecf8    14226  tests/e2e/artist-panel/row-state.spec.js     ← 开工即此值（旧报告写 0de592f6/13285，见 B-1）
47c2f199887265ba     6961  tests/e2e/artist-panel/fast-scroll.spec.js
2f6c9347fd32f18b    12750  tests/e2e/artist-panel/exception-filter.spec.js
739d7a862f39bb59    12020  tests/e2e/artist-panel/other-sources.spec.js
8af6d83ac193b574    13259  tests/e2e/artist-panel/source-manager.spec.js
2681d39984405a41     7916  tests/unit/platform/m7-negatives.test.js
de53b10bec71ae1c     7248  tests/integration/identity/schema-negative.test.js
```

开工状态的聚合哈希**无法重算**：`row-state.spec.js` 的旧字节已不存在（未跟踪、无 VCS 快照、仓库无副本，见 B-1），其余 24 个开工字节虽可用但缺一项即算不出整串。此处不编造数值，只给逐文件读数。

### 0.2 收口读数（重冻全表，与 `m05-build-report.md` §0 逐字节一致）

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
bb7f58c78d61c38f    26198  src/web/artist-panel/ArtistPanel.vue
ca255a509b4457d7     6112  src/web/artist-panel/FastScroll.vue
c8aec42ceff50abd     3142  src/web/artist-panel/EmptyState.vue
984c50c08b059255     5876  src/web/artist-panel/SearchCandidates.vue
3a5c6f731d0c1ed4     1429  src/web/artist-panel/ExceptionFilterBar.vue
161f5fa24d270cbf     5500  src/web/artist-panel/OtherSourcesPopover.vue
9ce4bf02e5048adb    11819  src/web/artist-panel/SourceManagerModal.vue
6dd36ff21fccb367     3997  tests/e2e/fixtures/m5-env.js
214d8e3cd49d55b2    15179  tests/e2e/artist-panel/panel-shell.spec.js
11670e2aada8ecf8    14226  tests/e2e/artist-panel/row-state.spec.js
47c2f199887265ba     6961  tests/e2e/artist-panel/fast-scroll.spec.js
2f6c9347fd32f18b    12750  tests/e2e/artist-panel/exception-filter.spec.js
739d7a862f39bb59    12020  tests/e2e/artist-panel/other-sources.spec.js
8af6d83ac193b574    13259  tests/e2e/artist-panel/source-manager.spec.js
2681d39984405a41     7916  tests/unit/platform/m7-negatives.test.js
de53b10bec71ae1c     7248  tests/integration/identity/schema-negative.test.js
MANIFEST 423096829fe0bab5299521a316b86e0bca9430de02c0f61f27ac65a348ab837e（25 files）
```

算法（可复算）：25 个文件各取 SHA-256 小写全串，按上列顺序拼 `"<相对路径> <完整hex>\n"`，对整串再取 SHA-256。

### 0.3 改动文件与字节变化（4 个；行数用 `wc -l`）

| 文件 | 前（hex/字节/行） | 后（hex/字节/行） | 变化 |
|---|---|---|---|
| `src/web/artist-panel/PanelHeader.vue` | `717ac7c72434e9b4` / 5590 / 188 | `6690ea1e7c974506` / 5759 / 190 | +169 B、+2 行（B-5） |
| `src/web/artist-panel/ArtistRow.vue` | `608e9170aee3efbf` / 7336 / 222 | `8ade71d6de8d3eef` / 7302 / 220 | −34 B、−2 行（B-6） |
| `src/web/artist-panel/RowStatus.vue` | `ca45dc31e0998a45` / 3474 / 97 | `f546412a3600cfc9` / 3614 / 98 | +140 B、+1 行（B-6 导出＋说明） |
| `tests/e2e/artist-panel/panel-shell.spec.js` | `a85166aa5097c43e` / 13981 / 273 | `214d8e3cd49d55b2` / 15179 / 294 | +1198 B、+21 行（B-5 用例） |

`tests/e2e/artist-panel/row-state.spec.js` 本轮**零改动**（`11670e2aada8ecf8` / 14226 前后一致）；它在报告里的旧读数属 B-1 的送审冻结失效，已在重冻中如实收录。

冻结原件（只读）：前值 = 后值 = `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc`，469175 B（`hashlib.sha256` 实算）。

## §1 六项阻断逐条处置

### B-1 送审对象冻结失效（`row-state.spec.js` 哈希与 MANIFEST 不符）

**一审指出的现状**：报告 §0 写 `0de592f6… 13285B`，实际 `11670e2a… 14226B`，MANIFEST 随之不符。

**改动成因（先行说明，按证据分档）**：

```
$ stat -c "%y  %n" tests/e2e/artist-panel/row-state.spec.js
2026-11-09 19:26:01.845058900 +0800  tests/e2e/artist-panel/row-state.spec.js
$ git ls-files tests/e2e/artist-panel/ | wc -l
0                       # 整目录未跟踪 → 无 VCS 快照
$ find . -name "row-state*.js" -not -path "./node_modules/*"
./tests/e2e/artist-panel/row-state.spec.js   # 全盘仅此一份，无副本可 diff
$ find . -newermt "2026-11-09 19:23" ! -newermt "2026-11-09 19:28" -type f | grep -v screenshots
./artifacts/B02/fill.json
./src/server/main.js
./src/server/platform/port-pool.js
./src/server/platform/port-qualification.js
./tests/e2e/artist-panel/exception-filter.spec.js
./tests/e2e/artist-panel/panel-shell.spec.js
./tests/e2e/artist-panel/row-state.spec.js
./tests/integration/platform/port-qualification.test.js
./tests/unit/platform/port-qualification.test.js
$ ls artifacts/B03/screenshots/row-state/ | wc -l
8
```

- 该文件在初冻之后、19:26:01 又被编辑（13285 → 14226 B，+941 B）。旧字节不可还原，**无法逐行给出 diff，不编造**。
- 用例集合未变：19:26 那次 e2e 落的 8 张截图（序号/标题）与当前 8 个 `test()` 一一对应 → 改动在用例体内。
- 同一窗口 `panel-shell.spec.js`、`exception-filter.spec.js` 也各改过一次（19:24），而这两份字节与旧表**一致** → 旧表是在它们改完之后、`row-state` 再改之前算的。
- 19:23—19:26 正是修 `FastScroll.vue` 双根模板缺陷后反复重跑 e2e 的窗口（施工报告 §7.8），改动性质＝末段用例加固。
- 因类结论：**旧表对该文件的读数是「送审对象未随最后一次编辑重冻」，不是用例被替换**。

**改法**：整表重冻（不是只补一行）。`m05-build-report.md` §0 顶部写「本轮重冻时间点：2026-11-09 19:53」，正文给出 25 行全表、聚合算法与 5 行差异表（4 个本轮改动 + 1 个既有漂移），并显式记录开工状态的 MANIFEST 无法重算的原因。

**实证**：见 §0.2（25 行 + `MANIFEST 4230968…`）；`m05-build-report.md` §0 与本报告 §0.2 逐字节一致（可用 §0.2 的算法复算）。

### B-2 报告 §2 落点行号漂移

**一审指出的现状**：6 处点名（seq 10 `356`、66→`410`、119 `cssVars:260`、127 `608-616/600-604`、465 `507`、500/501 `287-295/296`）。

**改法**：以当前实际代码为准**逐行重算 §2 全部 51 行的落点**（不止 6 行），行号一律落在真实承载代码上；`§2` 增列 `#` 序号，所有「同 119」「同上」改为「同 seq N（本表第 M 行）」。

**实证（六处点名 + 抽样；命令与本机输出原样）**：

```
$ grep -n "identifyByUrl(url) {\|onSubmit(text) {" src/web/artist-panel/ArtistPanel.vue
349:    onSubmit(text) {
364:    identifyByUrl(url) {
$ grep -n "uidMatchIds(text) {\|const UID_QUERY" src/web/artist-panel/ArtistPanel.vue
142:const UID_QUERY = /^([A-Za-z])[:/](.+)$/;
418:    uidMatchIds(text) {
$ grep -n "cssVars() {" src/web/artist-panel/ArtistPanel.vue
262:    cssVars() {
$ awk 'NR>=262 && NR<=279 {last=NR} END{print "cssVars 末行:", last}' src/web/artist-panel/ArtistPanel.vue
cssVars 末行: 279
$ grep -n "scheduleLeave() {\|onKeydown(event) {" src/web/artist-panel/ArtistPanel.vue
621:    onKeydown(event) {
629:    scheduleLeave() {
$ grep -n "toggleOther({ entry, el }) {\|onDocumentDown(event) {" src/web/artist-panel/ArtistPanel.vue
515:    toggleOther({ entry, el }) {
528:    onDocumentDown(event) {
$ grep -n "popoverRow(row) {\|entries() {" src/web/artist-panel/ArtistPanel.vue
223:    entries() {
289:    popoverRow(row) {
$ grep -n "open(task) {" src/web/artist-panel/RowStatus.vue
54:    open(task) {
$ grep -n "fetchOpenItems() {" src/web/artist-panel/ArtistPanel.vue
466:    fetchOpenItems() {
$ grep -n "kind() {\|text() {" src/web/artist-panel/EmptyState.vue
46:    kind() {
53:    text() {
$ grep -n "viewAdded() {" src/web/artist-panel/ArtistPanel.vue
603:    viewAdded() {
```

对照（一审点名 → 重算后）：seq 10 `356`→`349-362`/`364-386`；seq 66 `410`→`418-431`；seq 119 `cssVars:260`→`262-279`；seq 127 `608-616`/`600-604`→`629-638`/`621-625`；seq 465 `507`→`515-523`；seq 500/501 `287-295`/`296`→`289-296`（501 另加 `223-235`）。其余各行同批重算，例：seq 121/123 `RowStatus open` `53-64`→`54-64`（B-6 在常量上方加 1 行说明，模板段→methods 段整体 +1）；seq 143 `fetchOpenItems` `458-467`→`466-475`；seq 509 `EmptyState` `46-65`→`46-66`；seq 513 `viewAdded` `595-598`→`603-606`；seq 465 `ArtistRow` 来源区 `49-57`→`47-65`（行底色 CSS 上移后模板段未动，取整块区间）。`ArtistRow.vue`/`PanelHeader.vue` 因 B-5/B-6 产生 −2/+2 行位移，落点也按新行号写入。

### B-3 token 无出处色值未标 `[选择]`（`tokens.json:36,38`）

**一审指出的现状**：`#22314A` 全仓/ledger/原件 0 命中；`#3A2320` 作行底色无规则原文；账目 426 原文只写深色底「具体背景色…仍为后续待决」。

**复核（先确认一审判断成立）**：

```
$ grep -c -i "3a2320" sources/frozen/Yande.re\ 瀑布流浏览-0.37.5.user.js
0
$ grep -c -i "22314a" sources/frozen/Yande.re\ 瀑布流浏览-0.37.5.user.js
0
$ grep -ril "3a2320" src tests ledger sources _intake
src/web/shell/tokens.json          # 仅此一处（代码面）
$ grep -ril "22314a" src tests ledger sources _intake
src/web/shell/tokens.json          # 仅此一处
$ python -c "print(open('ledger/RULE_LEDGER.csv',encoding='utf-8').read().splitlines()[425])" | grep -o "深色主题使用降低亮度且保持文字对比的同语义红色背景\|低亮度去饱和蓝色背景"
深色主题使用降低亮度且保持文字对比的同语义红色背景
低亮度去饱和蓝色背景
```

**选择：方案 (a)（标 `[选择]`，不换值）**，理由三点：

1. 账目 426 给了**语义与约束**（「降低亮度且保持文字对比的同语义红色背景」「低亮度去饱和蓝色背景」）并明确「颜色不用grill了…深色适配由现有主题变量和对比度验收约束」——即原件与账目都不会再给精确 RGB，这些值按 `AGENTS.md` §4.4 就是「原件没写的选择」；
2. 方案 (b) 的确定性推导**实测到不了现值**，换值等于换掉已在 tokens 单点收敛的深色配色，收益为零：

```
$ python -c "<#FCE8E6 按 R 通道反解透明度叠 #212121>"
exception alpha=0.1142 got (58, 56, 55) target (58, 35, 32) diff (0, 21, 23)
scanning  alpha=0.1855(按 B 通道) got (70, 71, 74) target (34, 49, 74) diff (36, 22, 0)
```

3. 两个键当前**无深色渲染路径**（`theme.js` `dark: false`，`ArtistPanel.cssVars` 只读 light 两值），换值不影响任何已交付画面，只制造无谓风险。

**标注落点**：`tokens.json` 是严格 JSON，**无法内嵌注释**；工程只以 `import tokens from '../shell/tokens.json'` 读取，不引入 JS 版 token 模块（那会新增一种格式、并让同一事实出现两份），也不加 `"_note"` 类旁挂键（会成为无消费方键、违反第 4 项并被 `verify-readers` 计入零读者）。故 `[选择]` 标注落在 `m05-build-report.md` §3.B——**每条都带「理由 / 替代方案 / 替换落点＝键路径」**，不只写三个字；替换时只改该键。

**实证**：`m05-build-report.md` §3.B 两行（`#3A2320`、`#22314A`）＋同类两行（`accountButtons.dark.*`、`autoCloseDelayMs`）。本轮 `tokens.json` 零改动（哈希 `b39c0e358e42402b` 前后一致）。

**r2 更正（N-5）**：本节原先把 `layout.motionMs` 也列入 `[选择]`（写成「原件未锁定过渡秒数」），错误。G-CAND-527 原文「顶部工具区显隐过渡采用G422所规定150ms Ease-out」、G-CAND-422 原文「duration=150ms、easing=ease-out」为锁定值；该键现按「锁定值」登记（`m05-build-report.md` §3.A），不属本节 `[选择]` 清单。

### B-4 报告 §3 token 表漏登本轮实际变更

**一审指出的现状**：实际 diff 含 `primary #1976D2→#1a73e8`、新增 `accent #c2e7ff/#FF80AB`、dark `primary #BA68C8`、`text #000000→#000000de`，报告只写「Vuetify 默认值…本批未扩散」。

**改法**：§3 拆成 A（有出处）/B（`[选择]`）两段，A 段逐值给出处与**行内原文片段**，并标注本批是否变更。/ 5 处实际改动如下（全部追到了原件，**不是缺口**——旧报告把它们笼统写成「未扩散」是错的）：

```
$ git diff src/web/shell/tokens.json        # 色板段原样（light 后接 dark）
-      "primary": "#1976D2",
+      "primary": "#1a73e8",
+      "accent": "#c2e7ff",
-      "surface": "#FFFFFF",
+      "surface": "#e9eef6",
-      "text": "#000000",
+      "text": "#000000de",
-      "border": "rgba(0, 0, 0, 0.2)"
+      "border": "#dadada"
-      "primary": "#1976D2",
+      "primary": "#BA68C8",
+      "accent": "#FF80AB",
-      "background": "#121212",
+      "background": "#212121",
-      "surface": "#1E1E1E",
-      "appBar": "#1E1E1E",
+      "surface": "#252525",
+      "appBar": "#252525",
-      "border": "rgba(255, 255, 255, 0.3)"
+      "border": "#363636"
（后六行属 `colors.dark` 段：`#BA68C8`/`#FF80AB` 是 dark primary/accent）
$ grep -n -i "1a73e8" sources/frozen/Yande.re\ 瀑布流浏览-0.37.5.user.js
66:1a73e8 …（多处）
1358:            primary: "#1a73e8",
$ grep -n -i "c2e7ff" …  → 66、1359:            accent: "#c2e7ff"
$ grep -n -i "ba68c8" …  → 1362（全件唯一一处）:  primary: "#BA68C8",   # r2 更正：原写「66、1362」，原件 66 行无此值
$ grep -n -i "ff80ab" …  → 1363（全件唯一一处）:  accent: "#FF80AB"   # r2 更正：原写「66、1363」，原件 66 行无此值
$ grep -o -i ".\{90\}000000de.\{60\}" …
…,.theme--light .v-app-bar .v-icon,.theme--light .v-app-bar .v-btn--icon{color:#000000de!important}
$ grep -c -i "1976d2" sources/frozen/…js
0                                  # 旧值是 Vuetify 默认，原件无
```

**实证**：`m05-build-report.md` §3.A 的色板 12 条（light 6 / dark 6）逐条带出处行号与片段；`colors.dark.text` 单独注明「原件无覆写，取 Vuetify 2 深色默认白」；`colors.dark.background #212121` 注明它取的是原件 66 行图片容器底、而原件深色**页**底是 `#121212`，属主题总案问题、登记 §7.12 不改代码；`#252525` 追到账目 426/437（旧报告把它当缺口也是错的）。

### B-5 composition 保护声称与实现不符（`PanelHeader.vue`）

**一审指出的现状**：`composing` 只用于防头部收起（`:94-96`），`submit()` 无 `isComposing` 判定，IME 组合中回车会误提交；无用例。

**改法**：`submit()` 首行加 `if (this.composing) return;`——`submit` 是回车与「搜索」按钮的**唯一提交口**，守卫只写一次，不重复守卫；同时补一条用例（组合中回车不提交、`compositionend` 后回车才提交），未加任何其它 IME 分支。

```
$ grep -n "composing\|@keydown.enter" src/web/artist-panel/PanelHeader.vue
42:        @keydown.enter.prevent="submit"
43:        @compositionstart="composing = true"
44:        @compositionend="composing = false"
99:    // 输入法组合中的回车属于「上屏确认」，不是提交检索（seq 506(2)）；组合结束后的回车才提交。
100:    submit() {
101:      if (this.composing) return;
102:      this.$emit('submit', this.term);
103:    },
```

**实证 1（正向）**：新增用例通过。

```
$ npx playwright test tests/e2e/artist-panel/panel-shell.spec.js -g "输入法组合"
  ok 1 [chromium] › … › 506 输入法组合中的回车不提交检索；compositionend 后回车才提交（组合中不吞字符）
  1 passed (3.9s)
```

**实证 2（反向对照，证明用例不是空转）**：临时删掉守卫 → 同一用例在「列表未被检索收窄」处失败；恢复守卫后转绿。

```
# 删除第 101 行守卫后重建、只跑该用例：
$ npm run build → ✓ built
$ npx playwright test … -g "输入法组合"
  ✘ … at tests/e2e/artist-panel/panel-shell.spec.js:169:30     # expect(await rows.count()).toBe(total)
  1 failed
# 恢复守卫后重建、复跑：
$ npm run build
../../dist/web/assets/index-CXlcWd1n.js 212.00 kB
✓ built in 14.27s
$ npx playwright test … -g "输入法组合"
  1 passed (3.9s)
```

（恢复后 dist 的 chunk 名 `index-CXlcWd1n.js` 与删除前一致，说明源文件按字节复原，未留残余改动。）

### B-6 `ERROR_STATES` 双份表示（`ArtistRow.vue:83` 与 `RowStatus.vue:37`）

**一审指出的现状**：同一常量两处各一份，需互相同步。

**改法**：`RowStatus.vue` 定义并导出（它是错误状态语义的归属处），`ArtistRow.vue` 具名引用；本地副本删除。同名 `.vue` 具名导出在本工程已有先例（`OtherSourcesPopover.vue:47` 从 `SourceButtons.vue` 取 `sourceLabels`），构建已验。**净减行数**：`ArtistRow.vue` 222 → 220（−2），`RowStatus.vue` 97 → 98（+1，导出与注释），合计 −1 行且定义只剩 1 处。

```
$ grep -n "ERROR_STATES" src/web/artist-panel/*.vue
src/web/artist-panel/ArtistRow.vue:71:import RowStatus, { ERROR_STATES } from './RowStatus.vue';
src/web/artist-panel/ArtistRow.vue:105:      return this.entry.pendingArchive === true || this.tasks.some((t) => ERROR_STATES.includes(t.state));
src/web/artist-panel/RowStatus.vue:38:export const ERROR_STATES = Object.freeze(['failed', 'retry_failed']);
src/web/artist-panel/RowStatus.vue:55:      const error = ERROR_STATES.includes(task.state);
$ grep -c "^const ERROR_STATES\|^export const ERROR_STATES" src/web/artist-panel/ArtistRow.vue src/web/artist-panel/RowStatus.vue
src/web/artist-panel/ArtistRow.vue:0
src/web/artist-panel/RowStatus.vue:1        # 定义全仓唯一
```

**实证**：`npm run build` 通过（具名导出被 Vite/plugin-vue2 正确解析）；行底色行为未变——`npx playwright test tests/e2e/artist-panel/row-state.spec.js` 8 例全绿（三态底色与「异常优先」断言原样通过，未放宽）。

## §2 复跑（命令原始末行）

```
$ npm run build
  ✓ 519 modules transformed.
  ../../dist/web/assets/index-CXlcWd1n.js  212.00 kB │ gzip: 67.38 kB
  ✓ built in 16.08s
  （同一代码状态连跑两次，chunk 名与字节一致：index-CXlcWd1n.js 212.00 kB；仅耗时不同）

$ npx playwright test tests/e2e/artist-panel
  37 passed (16.8s)

$ node tools/verify-readers.mjs
  PASS ZERO-READER keys=542
```

（`package.json` 的 e2e 入口 `test:e2e` = `playwright test` 全量 11 spec；按派单 §2 本轮只跑 M5 域＝`tests/e2e/artist-panel`，全量 e2e 与 `npm test` 未跑——后者因 B02 域同一工作区在建，派单明确不要跑。其余三条结构校验顺手复跑：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B03`（统计 待依赖 23 / 已实现 61 / 未实现 112，与整改前一致）。）

## §3 五项自证（逐条，先原文后证据）

1. **功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的原始 grill 勾选表行全部勾满（…工作副本逐行填实现位置／实际证据／状态…）**——本轮是整改，不新增/删除 seq 覆盖：§2 仍 51 行，重算后每行落点可 `awk` 回查；M5 e2e 由 36 → 37 例全绿（只增不减）。**勾选表未由本报告勾选**：派单 §3 明令不得提前勾 `fill.json`/勾选表，B03 仍 46/536，收口由主控在 M6 统一回填。
2. **模块化：依赖单向，职责分层，领域可脱离 UI 测试**——B-6 的改法是「`ArtistRow`（行容器）依赖 `RowStatus`（状态叶子）」，方向与既有依赖一致，未反向、未引入循环；B-5 的守卫放在头部组件自身的提交口，未上提为跨组件协议。领域侧零改动，`src/server/artist-panel/query.js` 的测试仍不依赖任何 `.vue`。
3. **禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层…**——B-6 正是消除第二份实现：`ERROR_STATES` 定义从 2 处降为 1 处（`RowStatus.vue:38`），`ArtistRow` 只引用，**不是两边各留一份再同步**；B-5 只加一处守卫、没有在模板上再叠一层 `@keydown` 判定或 `event.isComposing` 二次判断。未新建任何「补丁文件」，两个改法都落回既有组件。
4. **禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支…**——B-5 的 `if (this.composing) return;` 有真实触发点（`@compositionstart/@compositionend` 已在模板上），不是「以后可能」的防御；B-6 的导出有当前读者（`ArtistRow`），非无调用方公开面。B-3 明确拒绝在 `tokens.json` 加 `"_note"` 之类旁挂键，正是为了不新增无消费方的键。
5. **必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示**——B-5 一处 1 行判断＋1 条用例，删掉守卫即回到旧行为（可逆、局部）；B-6 把同一事实从两处收成一处，改「哪些状态算错误」时只动 `RowStatus.vue:38`，`ArtistRow` 的行底色自动跟随。B-3 只改报告标注、不动代码，替换落点写明「只改这一个键」。B-1/B-2/B-4 是报告层修正，不牵涉产品代码。

## §4 未尽事项

1. **一审报告缺席**：`artifacts/B03/m05-first-review-r1.md` 不在工作区（派单已登记该缺口）。本轮按派单 §1 的六项原文执行；**未新建、未代写该文件**。若一审原文有派单未摘录的第 7 项，本轮不会覆盖。
2. **`row-state.spec.js` 旧字节不可还原**（B-1）：只做到「整表重冻 + 因类登记」，未伪造旧内容或 diff。若主控需要逐行归因，只能取当时会话记录。
3. **`npm test` 与全量 e2e 未复跑**（派单 §2 指定）：M5 域读数见 §2；`pass 535 / fail 0` 仍是施工时读数，平台域（`port-pool.js`）在建产物的 1 例失败由主控在其收口后复跑。
4. **深色主题整体取值**（`#212121` vs 原件页底 `#121212`、`#252525`）登记为 `m05-build-report.md` §7.12，本批不改代码（无深色渲染路径）。
5. **截图副作用**：复跑 e2e 会按当前用例重落 `artifacts/B03/screenshots/<spec>/`，属测试设施行为（`proof.js` afterEach），不属产品改动。
