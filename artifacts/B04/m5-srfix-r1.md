# B04 M5 施工一审 FAIL/3 整改 r1

> 判据 = 项目最高要求（五项原文照抄，缺一不可）：
> 1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
> 2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`pre-commit` `LIMIT=20000`，代码扩展名）。超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
> 3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
> 4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
> 5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
>
> 每项改法须自证不违反第 2—5 项，报告末尾逐条表态。

整改对象：一审 `artifacts/B04/m5-fix-review-r1.md`（FAIL/3）。只做 E01/E02/E03 三条，未做第四条。

## 0. 候选

| 时点 | FILES | TOTAL_BYTES | MANIFEST_SHA256 |
|---|---|---|---|
| 整改前（派单给定，复核一致） | 344 | 2479507 | `f0bccecfd9f486335f746d424b25958528382e33b8547b5518d315a8a5d1cb50` |
| 整改后 | 344 | 2481740 | `33207cbc42199f5772ff54d75253d5663d3af53e39cd39430941edc5ec4d9466` |

文件数不变（无新增/删除文件）；`+2233 B` 全部来自测试与文案改动。复跑命令 `node D:/tmp/hashtree.cjs`。

E02 的红态需要「被禁止的实现」，整改期间对 `BatchKpiCards.vue`、`ResultsPage.vue` 做过临时注入，**已整文件还原**，`cmp` 与注入前备份逐字节一致：

```
BatchKpiCards identical to pre-injection backup
ResultsPage identical to pre-injection backup
```

最终候选里 `BatchKpiCards.vue:76` 仍是 `if (this.timers[card.key] != null) continue;`，`ResultsPage.locate` 失败分支仍不触碰计时器（`grep -n "timers.remove(toast.artistId)" src/web/dashboard/ResultsPage.vue` 无输出）。

---

## 1. E01 · seq 对照表 7 行 loc 指向错误（+ 全表 121 行重扫）

### 1.1 现象（一审 7 行）

334、371、375、405、415、419、427 的代码列指向 class 尾部 / `<script>` 收尾 / props 尾 / `.nat` 尾 / `onScroll` 尾 / 注释行 / `.nat__items`。

### 1.2 改法

按一审给出的真实行逐行打开确认后改写（不是照抄，逐行 `awk` 打印过）：

| seq | 原指向 | 改为 | 该行实际内容 |
|---|---|---|---|
| 334 | `OtherSourcesGroup.vue:10` | `OtherSourcesGroup.vue:9` | `v-if="items.length > 0"` |
| 371 | `ResultsSourceFilter.vue:50-56` | `ResultsSourceFilter.vue:78` | `flex-wrap: wrap; /* 371 */`（`.rsf__chips`） |
| 375 | `ResultsSourceFilter.vue:39` | `ResultsSourceFilter.vue:66` | `flex-wrap: wrap; /* 375 */`（`.rsf__head`） |
| 405 | `NewArtistToasts.vue:206` | `NewArtistToasts.vue:255-258` | `.nat-enter-active` 的 `transition: … ease-out` |
| 415 | `NewArtistToasts.vue:170` | `NewArtistToasts.vue:207-214` | `.nat__list` 块（未声明 `overscroll-behavior`） |
| 419 | `NewArtistToasts.vue:160` | `NewArtistToasts.vue:161` | `Math.min(el.clientHeight, Math.max(toastThumbMinPx, …))` |
| 427 | `NewArtistToasts.vue:220-225` | `NewArtistToasts.vue:271-275` | `.toast-enter-active` / `.toast-enter` |

### 1.3 全表 121 行重扫（不止这 7 行）

重扫方式：逐行打印「表内 `文件:行` → 该行真实文本」，121 行全部过一遍；同时跑一审两支脚本。除 7 行外另修：

| 类别 | 处数 | 修法 |
|---|---|---|
| 区间首行是注释/空行（341、346、347、350、362×2、381、382、406、419、423、439、449、451、453） | 15 | 起点下移到首条代码行（如 `results.js:113-128`→`:114-128`、`useToastTimers.js:31-36`→`:32-36`） |
| `tokens.js` 扩展名笔误（389、404、417、418、419、455） | 6 | 改 `tokens.json` 并补真实行号（`:64`、`:68-69`、`:70`、`:71`、`:60-61`） |
| 指到相邻符号而非本义务符号（346 第二处、350 第二处、359、366、378、403、404、405、428） | 9 | 改指 `artistOrder`(:38)、`artistFacts`(:40-51)、`store.js:48 expanded`、`store.js:45-46 allSources`、`store.js:43-50 resultsUi`、`.nat-enter-active`(:255-269)、`.nat__list` transition(:212) |
| 简写 `:NN` 无文件路径（335、338、340、343、344 等） | 8 | 一律展开为完整 `路径:行` |
| 测试列因本轮加断言而位移（437、444、445、446、448、451） | 6 | 按当前 `test(` 行重算（`:150`、`:123`、`:139`、`:159`） |
| 423 证据从「标题与断言不符的单测」改指新 e2e | 1 | 见 §2.2 |

现在 121 行每行的**每个**代码 loc 都带括号符号注记（154 个 loc 全带注记），且注记里的标识符确实出现在所引区间。

### 1.4 实际输出（`artifacts/B04/evidence/m5-r1-e01.txt`）

```
=== node D:/tmp/m5-check-loc.cjs ===
rows parsed = 121
loc with line numbers = 302
issues = 0
status = {"in":121}
duplicate seq = []

=== node D:/tmp/m5-check-symbol.cjs ===
loc-with-note checked = 154  zero-token-hit = 0
```

`issues = 0`：无文件缺失、无行号越界、无注释/空行起点、测试列 148 处全部落在 `test(` 行。`zero-token-hit = 0`：154 个代码 loc 的符号注记全部命中。

### 1.5 影响文件

- `artifacts/B04/m5-seq-table.md`（121 行全表重生成）
- `artifacts/B04/gen-m5-seq-table.py`（新增 `CODE` 覆盖表 + 测试行号重算，生成器可复跑）

产品代码未因 E01 改动（E01 是证据修正）。

---

## 2. E02 · 450 / 423 断言不可判别

### 2.1 seq 450「窗口内连续更新不重启高亮」

**现象**：旧断言在第二次改值后等 240ms 再断言「已不闪」。不重启结束于 `T1+150`、重启结束于 `T2+150≈T1+210`，检查点 `T2+240` 晚于两者 → 两种实现都通过。

**改法**（`tests/e2e/dashboard/results-kpi.spec.js:78`）：在页面内用 `MutationObserver` 记录首卡 class 翻转时刻，两次赋值间隔 80ms（<150ms），断言：

- `assign2.t - on.t < 150`（第二次赋值确在原窗口内）；
- `off.t - on.t < 200`（窗口未被重启；重启实测 247ms）。

**红态**（`artifacts/B04/evidence/m5-r1-e02-before.txt`）：临时把实现改成「二次改值时 `clearTimeout` 再重设 150ms」——即原文禁止的「重启」：

```
Error: 窗口不得被第二次赋值重启
  expect(received).toBeLessThan(expected)
  Expected: < 200
  Received:   247.0999999642372
  114 |   expect(off.t - on.t, '窗口不得被第二次赋值重启').toBeLessThan(200);
  1 failed
```

**绿态**（`artifacts/B04/evidence/m5-r1-e02-after.txt`）：还原实现（`:76` 的 `continue` 守卫）后同一命令：

```
ok 1 [chromium] › results-kpi.spec.js:78:1 › 441/450 真实值变化触发 150ms 高亮；窗口内连续更新只换值、不重启窗口 (1.3s)
1 passed
```

### 2.2 seq 423「失败态不重置生命期」

**现象**：旧 e2e 用 `timeout: 6000` 等消失，5s 与重置后的 5s 都落在窗口内；配套单测标题写「失败态不重置生命期」，函数体却只做 `pause('hover')/resume`，从未构造失败态。

**改法**：

1. 新增 e2e `tests/e2e/dashboard/results-toasts.spec.js:196`：先自然消耗 2s → 进入真实失败路径（后台刷新使目标画师离列后点击）→ 移开指针续算 → 在「原剩余期未到」断言仍在且文案未恢复，在「原剩余期已过、重置期未到」以 `timeout: 500` 断言已消失。
2. 单测 `tests/unit/web/toast-timers.test.js:132` 标题改为它实际证明的内容（`410 暂停后按剩余时间续算，不重新计满 5 秒（失败态复用同一计时器）`）；seq 423 的证据改指新 e2e，不再引用该单测。

**红态**：临时在失败分支加 `timers.remove + timers.add`（重置为 5s）：

```
Error: expect(locator).toHaveCount(expected) failed
  Locator: getByTestId('new-artist-toast')
  Expected: 0   Received: 1
  Timeout: 500ms
  223 |   await expect(toast).toHaveCount(0, { timeout: 500 });
  1 failed
```

**绿态**：还原后：

```
ok 1 [chromium] › results-toasts.spec.js:196:1 › 423 失败态不重置生命期：剩余期从暂停点继续，不重新计满 5 秒 (6.3s)
1 passed
```

**影响文件**：`tests/e2e/dashboard/results-kpi.spec.js:78-121`、`tests/e2e/dashboard/results-toasts.spec.js:196-224`、`tests/unit/web/toast-timers.test.js:132`、`artifacts/B04/m5-seq-table.md`（450/423 两行证据列）。产品实现未改。

---

## 3. E03 · 8 处零消费者公开面

**现象**：`labels.js` 5 个文案常量、`_results-payload.js` 3 个夹具导出全仓 0 消费者。

**改法**：

- 删除 `src/web/dashboard/labels.js` 的 `RESULTS_BATCH_TITLE`（原 :331）、`RESULTS_GROUP_OPEN/CLOSE/SUMMARY`（原 :345-347）、`NEW_ARTIST_TOAST_HINT`（原 :352）及其注释行。
  义务核对：444 只要求「不额外展示批次标识」（不要求新增标题）；343 的组摘要由 `summaryText()` 生成、开合由 `aria-expanded` 表达；385/386 只要求提示可点击定位，未要求「点击定位」提示文案。故均为无义务支撑的猜测常量，删除而非改私有留灰。
- `tests/e2e/dashboard/_results-payload.js`：`NOW`、`OVERVIEW`、`buildPayload` 去掉 `export`，降为文件内 `const`/`function`；`makeDataset`、`installResultsRoutes` 仍导出（有真实消费者）。

**实际输出**（`artifacts/B04/evidence/m5-r1-e03.txt`）：

```
RESULTS_BATCH_TITLE 0
RESULTS_GROUP_OPEN 0
RESULTS_GROUP_CLOSE 0
RESULTS_GROUP_SUMMARY 0
NEW_ARTIST_TOAST_HINT 0

=== 夹具 3 个导出 0 外部消费者 ===
(above empty = no external consumer)

=== 定义处确认已删 ===
none

=== 夹具内部仍为私有 ===
7:const NOW = 1700000000000;
13:const OVERVIEW = {
24:export function makeDataset(count = 45) {
64:function buildPayload({
88:export async function installResultsRoutes(page, options = {}) {
```

**影响文件**：`src/web/dashboard/labels.js:329-346`、`tests/e2e/dashboard/_results-payload.js:7、13、64`。

---

## 4. gate 实际输出

`node --test`（`artifacts/B04/evidence/m5-r1-node.txt` 末段）：

```
ℹ tests 859
ℹ suites 0
ℹ pass 858
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```

`npx playwright test`（`artifacts/B04/evidence/m5-r1-e2e.txt` 末行）：`209 passed (1.1m)`（较上轮 +1：新增 423 可判别用例）。

`artifacts/B04/evidence/m5-r1-gate.txt`：

```
PASS V1–V7
EXIT=0

PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
EXIT=0

PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 106 / 未实现 205 / 待依赖 4
PASS BATCH-TABLE B04
EXIT=0

PASS ZERO-READER keys=819
EXIT=0

=== size scan: Get-ChildItem src,tests -Recurse -File | Where-Object { Length -gt 20000 -and Extension -in <code ext> } ===
total=344 code_over20000=0
```

---

## 5. 五项逐条表态（每项改法自证）

| 项 | 结论 | 自证 |
|---|---|---|
| 1 功能完整 | **成立** | E01 只改证据不删 seq：121 行仍 `in=121`，`issues=0`、`zero-token-hit=0`；E02 补的两条断言使 450「不重启」、423「不重置」从不可判别变为可判别（红 247ms / 红 count=1 → 绿）；E03 删除的是从未渲染、从未被读的常量，不影响任何 seq 的可见行为。全套 859/858/0 与 209 passed 实跑为证。 |
| 2 模块化 | **成立** | 未新增文件、未跨层调用；删除常量后 `labels.js` 仍只被 web 层引用；`_results-payload.js` 仍是 e2e 夹具、私有函数不被 src 依赖。单文件 ≤20000 B，`code_over20000=0`。 |
| 3 禁止补丁套补丁 | **成立** | 未改产品实现（E02 的实现本来就正确，红态注入已整文件还原，`cmp` 逐字节一致）；E03 是删除而不是加兼容层；E01 是改证据指针，不新增第二套实现。 |
| 4 禁止给不存在的东西加判定 | **成立（本轮修复项）** | E03 删除 8 处零消费者公开面，`grep` 残留 0；没有把死导出改成私有常量继续留灰（`labels.js` 是删除，`_results-payload.js` 的 3 个符号确有文件内消费者，故降私有）。`verify-readers` PASS（keys=819），未新增任何公开面。 |
| 5 良好修改空间 | **成立** | 三条改动都落在既有职责点：证据表 + 生成器、两条既有 spec、`labels.js`/夹具；没有为过审引入新文件或新抽象。测试行号由生成器统一重算，避免下次改测试再手工对表。 |

## 6. 未做与边界

- 未做第四条：一审观察项 O-01…O-10（含 `ResultsPage.vue:97 pageSize` 零读者、`tokens` 多点表示）本轮不动，留待主控裁定或 M6。
- 未改 `artifacts/B04/fill.json`、`artifacts/acceptance/*.csv`、`ledger/`、`AGENTS.md`、`PLAYBOOK.md`、`HANDOFF.md`。
- `src/server/pinyin-table.json` 未动（非代码文件）。

M5 FIX DONE closed=3/3 tests=859/858/0 size=count0
