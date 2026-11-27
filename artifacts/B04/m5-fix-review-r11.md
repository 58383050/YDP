# B04 M5 施工一审 r11（续同一审核会话，复核 R10-E01 单点修正）

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现，不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**本轮结论：`FINAL: PASS/0`。**

- `R10-E01`（seq 454 锚点）**关闭**：`BatchKpiCards.vue:118（border-radius）` 与 `:118 border-radius: var(--dash-radius);` 逐字相符。
- 188 个锚点 **188/188 成立**（含 28 个 CSS 属性／选择器类括注，按**整串**匹配，0 失配）。
- `src/`、`tests/` 自 r10 起零改动；`m5-obligation-verdict-r8.md` 自 r10 交付后未被再改（15 个 `tokens.json` 指针 `BAD=0`）。
- gate 全绿。

---

## 一、候选哈希（开工前／收工后，须相等）

```
开工前：FILES=351  TOTAL_BYTES=2537908  MANIFEST_SHA256=9d78971452751a81276d86ee4c648de96899c4430d637afdb4b72688d1bf278a
收工后：FILES=351  TOTAL_BYTES=2537908  MANIFEST_SHA256=9d78971452751a81276d86ee4c648de96899c4430d637afdb4b72688d1bf278a
```

- 脚本 `D:/tmp/r8-hastree.cjs`（每文件 sha256 前 16 hex + 字节 + 路径，再对拼接结果取 sha256）。
- 与 r9、r10 两轮基线**同一值**：`src/`、`tests/` 从 r10 起零字节改动。
- `find src tests -newermt "2026-11-14 15:56"` → **0 个文件**（r10 报告落盘于 15:57:47，此后源树无任何写入）。
- 本轮唯一变动是主控改 `artifacts/B04/m5-seq-table.md`（mtime 15:57:55），加本报告。

---

## 二、seq 454 复核（读到的两行原文）

`src/web/dashboard/BatchKpiCards.vue:114-122`：

```css
114 <style scoped>
115 /* 452-09/454-08：共享外框只包围三 KPI 卡，不包围下方「最近核实」辅助行。 */
116 .bkc__cards {
117   border: var(--kpi-line) solid var(--kpi-outer);
118   border-radius: var(--dash-radius);
119   overflow: hidden;
120   display: flex;
121   gap: 0;
122 }
```

| 核查点 | 结果 |
|---|---|
| `:118` 确为 `border-radius` | 成立（`border-radius: var(--dash-radius);`） |
| `:117` 确为 `border` | 成立（`border: var(--kpi-line) solid var(--kpi-outer);`，属 452 的外框宽度） |
| seq 454 语义（「共享外边框仅四个外角沿用既有卡片圆角」）与该行相符 | 成立：`--dash-radius` 即 `tokens.layout.radiusPx=6`（`tokens.json:26`），只作用于 `.bkc__cards` 这一圈外框；`.bkc__cell` 无圆角（`results-kpi.spec.js:203 expect(cellStyle.radius).toBe('0px')`） |
| 表内现文 | `\| 454 \| 共享外边框仅四个外角沿用既有卡片圆角 \| \`src/web/dashboard/BatchKpiCards.vue:118（border-radius）\` \| \`tests/e2e/dashboard/results-kpi.spec.js:177 452/453/454/455\` \| in \|` |
| 运行证据仍在 | `results-kpi.spec.js:194 expect(style.radius).toBe('6px')`；`style.radius` 取自 `frame = …locator('.bkc__cards')`（`:180`、`:188`） |

**R10-E01 关闭。**

---

## 三、188 锚点审计（CSS 属性类按整串匹配）

### 3.1 机检

`D:/tmp/r11-anchors.cjs`。判据：文件存在 / 行号在文件行数内 / 区间非空；**CSS 属性或选择器类括注**（只含小写字母、数字与 `_ . : # -`，且含 `-` 或 `:`）要求**每个片段整串出现在区间文本内**；其余括注（含中文说明、规则号）要求至少一个标识符出现。

```
ROWS=121 UNIQ=121 ANCHORS=188 BAD=0 CSS_ANCHORS=28 CSS_FAIL=0 SEM_FAIL=0
```

- **188/188 成立**，0 失配。
- **CSS 属性／选择器类锚点 28 个，通过 28/28**（逐条清单见 3.2）。

### 3.2 CSS 类锚点逐条（28 个，全部整串命中）

| seq | 锚点 | 括注 | 判 |
|---|---|---|---|
| 333 | `OtherSourcesGroup.vue:12-22` | `data-open` | OK |
| 335 | `OtherSourcesGroup.vue:99-102` | `flex-direction: column` | OK（`:101`） |
| 342 | `ResultsArtistGroups.vue:9-53` | `artist-group` | OK |
| 348 | `ResultsSearchBar.vue:4-20` | `results-search` | OK |
| 356 | `ResultsPage.vue:42-45` | `results-search-empty` | OK（`:42`） |
| 358 | `ResultsPage.vue:21-22` | `v-scroll-visibility` | OK（`:21`） |
| 370 | `ResultsPage.vue:21` | `v-scroll-visibility` | OK |
| 371 | `ResultsSourceFilter.vue:78` | `flex-wrap: wrap` | OK |
| 375 | `ResultsSourceFilter.vue:66` | `flex-wrap: wrap` | OK |
| 385 | `NewArtistToasts.vue:10` | `new-artist-toasts` | OK |
| 403 | `NewArtistToasts.vue:255-269` | `nat-enter-active` | OK（`:255`） |
| 404 | `NewArtistToasts.vue:255-258` | `dash-motion` | OK（`var(--dash-motion)`） |
| 405 | `NewArtistToasts.vue:255-258` | `ease-out` | OK |
| 416 | `NewArtistToasts.vue:213-218` | `scrollbar-width` | OK（`:213`） |
| 418 | `NewArtistToasts.vue:243-253` | `nat__thumb::before` | OK（`:245`） |
| 420 | `ToastItem.vue:5-16` | `new-artist-toast` | OK（`:8`） |
| 424 | `ToastItem.vue:11-12` | `data-failed` | OK（`:11`） |
| 425 | `ToastItem.vue:51-56` | `ti:hover` | OK（`:55`） |
| 426 | `NewArtistToasts.vue:277-279` | `toast-move` | OK |
| 427 | `NewArtistToasts.vue:271-275` | `toast-enter` | OK |
| 429 | `NewArtistToasts.vue:209` | `padding-right` | OK |
| 436 | `BatchKpiCards.vue:134-140` | `border-top` | OK（`:137`） |
| 438 | `BatchKpiCards.vue:123-126` | `flex: 1 1 0` | OK（`:124`） |
| 440 | `KpiCard.vue:37-44` | `align-items: center` | OK（`:38`） |
| 448 | `BatchKpiCards.vue:140-145` | `text-align: right` | OK（`:141`） |
| 453 | `BatchKpiCards.vue:127-130` | `border-left` | OK（`:129`） |
| **454** | **`BatchKpiCards.vue:118`** | **`border-radius`** | **OK（`:118`）** |
| 455 | `BatchKpiCards.vue:116-120` ＋ `tokens.json:60-61` | `kpi-outer` | OK（`:117 var(--kpi-outer)`） |

说明：单字 CSS 属性（如 452 的 `border`、449 的 `clamp`、337/345/368 的 `splice`、397 的 `push`）不含 `-` 或 `:`，按上表口径不计入「CSS 属性类」，但它们只有一个标识符，`some()` 与整串匹配等价——同样按整串核对，全部命中。

### 3.3 反例对照（证明检查器不会「首词匹配放行」）

把当前表复制到 `D:/tmp/m5-seq-table-negctl.md`，**只**把 454 改回 `:117`（`D:/tmp/r11-negctl.cjs` 实测 `diff_lines=1`），同一脚本重跑：

```
---NEGCTL(454 退回 :117)---
CSSFAIL 454 src/web/dashboard/BatchKpiCards.vue:117-117（border-radius） miss=border-radius first=border: var(--kpi-line) solid var(--kpi-outer);
ROWS=121 UNIQ=121 ANCHORS=188 BAD=0 CSS_ANCHORS=28 CSS_FAIL=1 SEM_FAIL=0
---REAL(454 = :118)---
ROWS=121 UNIQ=121 ANCHORS=188 BAD=0 CSS_ANCHORS=28 CSS_FAIL=0 SEM_FAIL=0
```

即：`border` 不能替 `border-radius`；检查器对 r10 那一处错位是**真红**，不是放行。

### 3.4 其余 187 个锚点与状态列未动

| 核查 | 结果 |
|---|---|
| 行数 / 唯一 seq | 121 / 121 |
| 状态列分布 | `{"in":121}`（`partial` 0、`out` 0） |
| 锚点清单按文件计数（24 个文件） | 与 r10 记录**逐项相等**（`PER_FILE_COUNTS_SAME_AS_R10=yes`）：`ResultsPage.vue` 45、`NewArtistToasts.vue` 25、`results.js` 16、`BatchKpiCards.vue` 15、`store.js` 10、`OtherSourcesGroup.vue` 9、`search-match.js` 7、`ResultsSourceFilter.vue` 7、`TaskSourceProgress.vue` 6、`useToastTimers.js` 6、其余 14 个文件 42 |
| 文件字节数 | 33,068 B（与 r10 记录相同；`:117`→`:118` 是同长度替换，不改变体积） |

---

## 四、verdict 表 15 个 `tokens.json` 指针复核

`D:/tmp/r10-tokens2.cjs`（括号不设长度上限，括号内每个标识符都必须出现在区间文本中）：

```
TOKEN_ANCHORS=15 BAD=0
```

- 15 个指针：`405-05/06/16`（`:29 motionMs`）、`416-13/26`（`:67-71` 五个几何令牌）、`417-01`（`:68-69`）、`417-07`（`:71`）、`418-01`（`:70`）、`419-09/15`（`:71`）、`429-02/09/10/11`（`:67` ＋ `:67-71`）、`441-04`（`:63 kpiHighlightMs`）。
- `artifacts/B04/m5-obligation-verdict-r8.md` mtime **15:55:02**（早于 r10 报告 15:57:47）、字节 584,362——**r10 交付后未被再改**；本轮我未写该文件。

---

## 五、gate 汇总（自己跑，未引用主控数字）

```
node --test                                   : tests 871 / pass 870 / fail 0 / skipped 1   （13.87s）
node tools/verify-readers.mjs                 : PASS ZERO-READER keys=823
node tools/verify-batch-table.mjs B04         : 已实现 106 / 未实现 205 / 待依赖 4 / PASS BATCH-TABLE B04
单文件 >20000 B（钩子扩展名 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html，src+tests）: GT20000_CODE_COUNT=0
```

（本轮零代码改动，未重跑 Playwright 全量；r10 已跑 `results-toasts` + `results-kpi` 合并 21 passed，源树此后无改动。）

---

## 六、结论

| 项 | 表态 | 依据 |
|---|---|---|
| 1 功能完整 | **成立** | 121 行全 `in`；188 个代码位置锚点 188/188 可核（含 28 个 CSS 类整串匹配）；`node --test` 871/870/0/1；`verify-batch-table B04` PASS |
| 2 模块化 | 成立 | 本轮零代码改动；`GT20000_CODE_COUNT=0`；无新文件、无新层 |
| 3 禁止补丁套补丁 | 成立 | 只改一行记账指针，未动实现；r9 已核「清除只一处、外框只一处」仍成立 |
| 4 禁止给不存在的东西加判定 | 成立 | 零代码改动；`verify-readers` `keys=823`（未增键） |
| 5 必须留下良好的修改空间 | 成立 | 一处一行修正，不牵涉其它行；锚点与实现一一对应，后续改动只动一处 |

- `R10-E01`：**关闭**（`:118` 与 `border-radius` 整串相符，反例对照证明检查器不放行首词匹配）。
- 遗留阻断：**0**。观察项沿用 r10 §七（O-01 343 容器级指针、O-02 判定表三行未回写、O-03 419-09 句证粒度、O-04 pinyin 数据表体积、O-05 扫描器括号限长），均非阻断，不影响本轮判定。

FINAL: PASS/0
