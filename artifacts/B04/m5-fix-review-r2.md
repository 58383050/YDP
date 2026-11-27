# B04 M5「S04 抓取成果内页」施工一审 r2（整改后全文重审）

- 审核对象：B04 M5，121 seq（331—431、436—455）＋ SUP-04/08/09/10。
- 判据：项目最高要求五项（原文见派单），五项须同时成立。
- 本轮性质：r1 结论 `FAIL/3`，作者整改后**产新字节**，旧 PASS 作废；范围与 r1 对等（全文），A 段只判三条阻断是否真关闭，D 段重跑全部必判项。
- 只读纪律：本轮未改 `src/`、`tests/`、`artifacts/B04/fill.json`、`ledger/`；临时脚本与探针只写 `D:/tmp/`；`npm run build` 只写 `dist/`（候选范围 `src/`+`tests/`，哈希前后不变）。

---

## 0. 候选核对（前后二次）

派单基线：

```
FILES=344 TOTAL_BYTES=2481740 MANIFEST_SHA256=33207cbc42199f5772ff54d75253d5663d3af53e39cd39430941edc5ec4d9466
```

开工第一次与写报告前第二次，`node D:/tmp/hashtree.cjs` 输出完全一致：

```
$ node D:/tmp/hashtree.cjs
FILES=344 TOTAL_BYTES=2481740 MANIFEST_SHA256=33207cbc42199f5772ff54d75253d5663d3af53e39cd39430941edc5ec4d9466
```

两次均与派单一致。期间执行过 `npm run build`（为独立复跑 e2e），只写 `dist/`，`src/`+`tests/` 复扫仍为 344 文件。

---

## 1. A · r1 三条阻断是否真关闭

判据是磁盘与实跑，不是 `artifacts/B04/m5-srfix-r1.md` 的自述。

### A-1 · M5R-E01（seq 表 7 行代码指针为假）→ **关闭**

**7 行逐条重核**（本轮重新打印被指行内容，不是只看整改报告）：

| seq | 现表内指针 | 该行/区间实际内容 | 判 |
|---|---|---|---|
| 334 | `OtherSourcesGroup.vue:9（v-if items.length > 0）` | `v-if="items.length > 0"` | 正确 |
| 371 | `ResultsSourceFilter.vue:78（flex-wrap: wrap）` | `flex-wrap: wrap; /* 371：随可用宽度换行… */` | 正确 |
| 375 | `ResultsSourceFilter.vue:66（flex-wrap: wrap）` | `flex-wrap: wrap; /* 375：宽度不足时数量提示自动换行… */` | 正确 |
| 405 | `NewArtistToasts.vue:255-258（ease-out）` | `.nat-enter-active/.nat-leave-active { transition: … ease-out; }` | 正确 |
| 415 | `NewArtistToasts.vue:207-214（nat__list）` | `.nat__list { … }`（`:211` 注释明确「不设 overscroll-behavior: contain」） | 正确 |
| 419 | `NewArtistToasts.vue:161（toastThumbMinPx）；tokens.json:71` | `Math.min(el.clientHeight, Math.max(tokens.results.toastThumbMinPx, …))`；`"toastThumbMinPx": 32` | 正确 |
| 427 | `NewArtistToasts.vue:271-275（toast-enter）` | `.toast-enter-active` / `.toast-enter` | 正确 |

复现命令（节选）：

```bash
awk 'NR>=64&&NR<=80{printf "%d: %s\n",NR,$0}' src/web/dashboard/ResultsSourceFilter.vue
awk 'NR>=203&&NR<=216{printf "%d: %s\n",NR,$0}' src/web/dashboard/NewArtistToasts.vue
awk 'NR>=253&&NR<=276{printf "%d: %s\n",NR,$0}' src/web/dashboard/NewArtistToasts.vue
awk 'NR>=158&&NR<=163{printf "%d: %s\n",NR,$0}' src/web/dashboard/NewArtistToasts.vue
awk 'NR>=69&&NR<=73{printf "%d: %s\n",NR,$0}' src/web/shell/tokens.json
```

**121 行全量重扫（不是抽样 30 行）**：

```
$ node D:/tmp/m5-check-loc.cjs
rows parsed = 121
loc with line numbers = 302
issues = 0
status = {"in":121}
duplicate seq = []

$ node D:/tmp/m5-check-symbol.cjs
loc-with-note checked = 154  zero-token-hit = 0

$ node D:/tmp/m5-r2-symbol-strict.cjs
loc with line = 154  loc without note = 1  note-without-ascii = 0  bad = 0
NO_NOTE {"seq":"354","loc":"src/server/pinyin-table.json"}
```

- 302 个 `文件:行`（代码列＋测试列）全部文件存在、行号不越界；首行无空行/注释行（r1 的 15 处首行注释/空行本轮已全部消除）；
- 代码列 154 个带行号落点均带括号注记，注记里的标识符/中文词至少有一个出现在所引行区间（0 失配）；
- 唯一「无注记」落点是 `src/server/pinyin-table.json`（数据文件，无行号，合理）。

**测试列**：`m5-check-loc.cjs` 对全部测试落点校验「行内含 `test(`/`describe(`」，0 失配；本轮改动的两份 spec 关键行 `results-kpi.spec.js:20/40/62/78/123/139/150/159`、`results-toasts.spec.js:196` 均落在 `test(` 行。

**残留（不阻断，O-01）**：5 行所引测试标题不含该 seq——352/358/363/388/396，与 r1 相同。逐条复核仍为「共享机制引用、义务另有真实证据」：352 的真实证据在 `tests/integration/identity/names.test.js:58`（`searchArtists(repo,'用名')` 命中「曾用名」），本轮已重读确认仍在。

**结论**：7 行指针已改为真实实现行，121 行无假指针，E01 关闭。

### A-2 · M5R-E02（450「不重启窗口」、423「失败态不重置生命期」）→ **关闭**

#### 450

现断言（`tests/e2e/dashboard/results-kpi.spec.js:78-121`）：

```js
const on = trace.find((e) => e.kind === 'mutate' && e.flash);
const off = trace.find((e) => e.kind === 'mutate' && !e.flash && e.t > on.t);
const assign2 = trace.find((e) => e.kind === 'assign2');
expect(on, '首次改值必须点亮高亮').toBeTruthy();
expect(assign2.t - on.t, '第二次赋值须落在原 150ms 窗口内').toBeLessThan(150);
// 不重启：熄灭发生在首闪后 ~150ms；若重启则为 80+150≈230ms。
expect(off.t - on.t, '窗口不得被第二次赋值重启').toBeLessThan(200);
```

判别力（双向有界）：

- 不重启：首闪 → 熄灭 ≈150ms；
- 重启：首闪 → 熄灭 ≈80+150≈230ms；
- 阈值 200ms 落在两者之间。若实现「永不熄灭」，`off` 不存在 → 取 `.t` 抛错；若「从不点亮」，`on` 不存在 → 首条断言失败。两个方向都能失败，不是单向通过。

红态证据 `artifacts/B04/evidence/m5-r1-e02-before.txt`：`Expected: < 200 / Received: 242.69999998807907`，失败行正是现文件 `:114`，用例标识 `results-kpi.spec.js:78:1`。绿态 `m5-r1-e02-after.txt`：同用例名 `78:1` 通过。

#### 423

现断言（`tests/e2e/dashboard/results-toasts.spec.js:196-224`）：

```js
const remaining = 5000 - (tA - t0);
await page.waitForTimeout(Math.max(0, remaining - (tB - tA) - 600));
await expect(toast).toHaveCount(1, { timeout: 500 });
await expect(toast).toHaveAttribute('data-failed', '1');
await expect(toast).toContainText('该画师暂不可定位');
await page.waitForTimeout(1300);
await expect(toast).toHaveCount(0, { timeout: 500 });
```

判别力（按测试自己的时钟复算）：

- 不重置：到期 ≈ `t0+5000+悬停暂停`；第一次检查 ≈`t0+4400`（仍在），第二次 ≈`t0+5700`（已消失）；
- 重置为 5s：到期 ≈`tB+5000≈t0+7000`；第二次检查 `t0+5700` 仍在 → `toHaveCount(0)` 超时失败；
- 同时断言失败文案在剩余期内未被恢复成原文（`data-failed=1` + 文案）。

红态证据：失败在现文件 `:223` `toHaveCount(0)`，`Received: 1 / Timeout: 500ms`，用例标识 `results-toasts.spec.js:196:1`；绿态同标识通过。

#### 红/绿是否同一用例

红态失败行 `:114`/`:223` 与现文件断言行一致；红/绿用例标识分别为 `results-kpi.spec.js:78:1`、`results-toasts.spec.js:196:1`，与现文件 `test(` 行一致。是同一用例，不是换了一套断言。

#### 产品实现未被整改改动

整改期间为造红态对两个 `.vue` 做过临时注入，声称已整文件还原。本轮用整改者留在 `D:/tmp/` 的备份逐字节核对：

```
$ cmp D:/tmp/r1-BatchKpiCards.vue.bak src/web/dashboard/BatchKpiCards.vue && echo IDENTICAL
IDENTICAL
$ cmp D:/tmp/r1-ResultsPage.vue.bak src/web/dashboard/ResultsPage.vue && echo IDENTICAL
IDENTICAL
427048115fbdfc8ac57997eddea80ed97a0f4d5add7bd82e0f73e01f8422f993  BatchKpiCards.vue(.bak 与现文件同哈希)
e1fa186562bf8dd528fcf274e572ae15da7ac1218785bdd47dbeb48a4d00c92f  ResultsPage.vue(.bak 与现文件同哈希)
```

当前实现仍是：`BatchKpiCards.vue:76` `if (this.timers[card.key] != null) continue;`；`ResultsPage.vue:285-294` 失败分支只 `target.failed = true`，不触碰计时器（`grep -n "timers.remove(toast.artistId)" src/web/dashboard/ResultsPage.vue` 无输出）。

#### 本轮独立实跑（不是只读证据文件）

```
$ npx playwright test tests/e2e/dashboard/results-kpi.spec.js --grep "441/450" --reporter=line
1 passed (3.3s)

$ npx playwright test tests/e2e/dashboard/results-toasts.spec.js --grep "423 失败态不重置生命期" --reporter=line
1 passed (8.2s)
```

另跑整份两份 spec：KPI 8 passed、提示区 10 passed（输出见 §5）。

**结论**：两条断言都能在「被禁止的实现」上失败、在现实现上通过，且红/绿为同一用例；E02 关闭。

**观察（O-11）**：证据文件 `m5-r1-e02-before.txt` 第 13 行捕获值 `242.7ms`，第 54 行汇总与整改报告写 `247.1ms`；同一红态两份数字不一致（两次运行或笔误），均 >200ms，不影响结论。

### A-3 · M5R-E03（8 处零消费者公开面）→ **关闭**

- **5 个 labels 常量**：`RESULTS_BATCH_TITLE / RESULTS_GROUP_OPEN / RESULTS_GROUP_CLOSE / RESULTS_GROUP_SUMMARY / NEW_ARTIST_TOAST_HINT`，`grep -rn` 全仓 0 命中 → 已**真删**，不是改成私有常量留灰。
- **3 个夹具导出**：`tests/e2e/dashboard/_results-payload.js` 的 `NOW`（`:7`）、`OVERVIEW`（`:13`）、`buildPayload`（`:64`）已改为普通 `const`/`function`。三者均有**真实文件内消费者**：`NOW` 用于 `:19`，`OVERVIEW` 用于 `:67`/`:91`，`buildPayload` 用于 `:110`。因此这是「删除公开面、保留活代码」，不是 r1 所禁的「死文件私有常量继续留灰」。

**结论**：8 处公开面已消除，E03 关闭。

**但**：按 D/E06 对 M5 生产模块做**全量 import 扫描**，另发现 2 处 r1 未列出的零消费者导出（r1 的 E06 只扫了本轮新增常量与夹具，未扫生产模块全部 `export`）。二者在 r1 候选里已存在，**不是整改引入**，本轮按全文重审判为阻断 B01/B02（见 §4 E06、§6）。

---

## 2. B · 整改是否引入新缺陷

**产品代码**：两个 `.vue` 与整改前备份逐字节一致（§A-2 的 `cmp`/`sha256`），整改没有改产品实现；`labels.js` 只删常量，`_results-payload.js` 只去 `export`，均未引入第二套实现。

**测试代码**：新增/改动只涉及 `results-kpi.spec.js`、`results-toasts.spec.js`、`toast-timers.test.js`。逐项检查：

| 检查 | 结果 | 判 |
|---|---|---|
| 断言是否为了迁就实现而放宽 | 450 阈值 `<200` 比旧版「等 240ms 再断言不闪」更严；423 新增「剩余期内仍在 + 到期消失」两端断言，比旧版 `timeout:6000` 更严 | 未放宽 |
| 是否新增同一事实的第二处表示 | 测试只新增请求日志/时钟断言，未新增产品常量或第二套规则 | 无 |
| 是否产生新的不可判别断言 | 两条新断言均双向可失败（§A-2） | 无 |
| 是否留下与实现耦合的测试手段 | 450 用 `__vue__` 直接给 prop 赋值（见 O-12） | 观察 |
| 旧弱断言是否仍在 | `results-toasts.spec.js:179` 旧 423 子句 `timeout:6000` 仍不可判别（见 O-13） | 观察 |

**结论**：整改未引入新的阻断级缺陷；新增 3 条观察项（O-11/O-12/O-13），不计阻断。

---

## 3. C · r1 观察项里属第 5 项（单一表示）的逐条表态

### O-06 · **阻断（仅「来源登记顺序」子项）**

1. **`PAGE_SIZE=20` 三处（`results.js:9`、`ResultsPage.vue:97`、`_results-payload.js:9`）→ 不阻断。**
   - `ResultsPage.vue:97` 的 `pageSize: 20` 在 `emptyData()` 里，`grep -n "pageSize" src/web/dashboard/ResultsPage.vue` 只有这一行，**无读者**、不参与请求（`load()` 只发 `sources/q/page`）、不参与本地切页；
   - `_results-payload.js:9` 是 e2e 拦截替身，按设计不能 import 产品代码（该文件 `:1-6` 已声明只镜像 `results.js:105-111` 的语义），属测试替身的必要复制；
   - 因此三处**不构成同一规则的两个活实现**，不会产生行为分叉。第 5 项不因这一子项阻断。`ResultsPage.vue:97` 的死字段本身记 O-06a（清理项）。

2. **KPI 顺序（`results.js:123-127` / `BatchKpiCards.vue:29` / `labels.js:238-242`）→ 不阻断。**
   - 真正**被读取为顺序**的只有 `BatchKpiCards.vue:29` 的 `KPI_ORDER`（`:45` `KPI_ORDER.map`）；
   - `KPI_LABELS` 是名称/单位映射，其键序无人读取；`results.js` 的 `kpis` 数组被客户端按 key 建 Map（`BatchKpiCards.vue:43-44`）后丢弃顺序；
   - 即：顺序规则只有一个活实现，另两处是惰性数据排列，改它们不会改变界面，也不会造成两套行为。记 O-06b（注释「KPI_LABELS 唯一表示顺序」与代码不符，属措辞）。

3. **来源登记顺序（`results.js:13-18` vs `results-routes.js:57`）→ 阻断（B03）。**
   - `results.js:13-18` 的 `REGISTERED_SOURCE_ORDER=['Y','P','D']` 经 `sourceRank`（`:15-18`）在 `:38`（组内 sources 排序）与 `:55`（participated 排序）**实际决定界面顺序**；
   - `results-routes.js:57` 的 SQL `CASE source WHEN 'Y' THEN 0 WHEN 'P' THEN 1 WHEN 'D' THEN 2 ELSE 3 END` **同样实际决定**筛选候选列表顺序（`sourceOptions` 直接下发，客户端不重排）；
   - 两处都是活实现、都产生用户可见顺序；改一处另一处不跟随，新增来源需同步改两处。这正是第 5 项「同一事实不得在多处重复表示」与第 3 项「同一业务规则只有一个权威实现」。详见 B03。

### O-08 · **不阻断**

`store.js:26` `dashboardScroll.results` 初值 `0`，保存后为 `{top, artistId}`；`ResultsPage.vue:166-171` 的 `typeof === 'number'` 分支只在**首次保存前**可达（默认值），不是历史兼容层，也不是死分支。`setDashboardScroll('results', …)` 的唯一调用点 `ResultsPage.vue:176` 恒写对象，数字形态只来自共享默认值。两种形态是「同一字段的初值与终值」，不是两条规则；无行为分叉。可清理（把默认值改 `null` 并删分支），但不阻断。

### O-10 · **不阻断**

`ui.page` 不回写服务端钳制值，是**已被用例显式固化**的行为，不是遗漏：`tests/e2e/dashboard/results-paging.spec.js:36-53` 在批次缩到 5 位后断言 `data-page='1'`、`pageCount='1'`、无页号条，同时断言 `routes.requests.at(-1).page === 3`——即「客户端继续带 page=3、服务端每次钳到 1」。界面显示与载荷一致，无空白页/假画师；`ui.page` 是「请求页」、`data.page` 是「生效页」，是两个事实，不是同一事实的两种表示。本批 121 seq 无「回写会话页」义务，记 O-10（留 M6/后续裁定），不阻断。

---

## 4. D · 其余必判项

### E02 · `in=121` 是否成立（自造反例 ≥15，含 331—340 全部与 436—455 三条）

自造探针 `D:/tmp/m5-probe-results.mjs`（直接 import `src/server/crawl/results.js`，假仓储，不写盘）本轮重跑：

```
$ node D:/tmp/m5-probe-results.mjs
p1 { total: 45, pageCount: 3, n: 20, page: 1 }
p3 { n: 5, first: '画师041', last: '画师045', page: 3 }
over { page: 3, n: 5 }
zero { page: 1 }
abc { page: 1 }
unknown summary {"newPages":null,"completeWorks":null,"partialWorks":null} sources [{"key":"Y","checked":null,...}]
real zero partial {"newPages":5,"completeWorks":1,"partialWorks":0}
kpi order ["newPages","completeWorks","partialWorks"]
verifiedAt 1700000000000
source order ["Y","P","K","S"]
participated order ["Y","P","S","K"]
```

**18 条逐条核**（331—340 全部；436—455 取 431/436/450）：

| seq | 义务要点 | 本轮证据（实跑/实读） | 判 |
|---|---|---|---|
| 331 | 不硬编码仅 Y/P/D，低频来源可入组 | 探针 `source order ["Y","P","K","S"]`；`results-artist-groups.spec.js:72` 实跑通过 | 成立 |
| 332 | 低频统一进「其他来源」组 | 同用例断言 K/S 落在 `other-sources` 内 | 成立 |
| 333 | 有真实低频时默认收起 | 同用例断言 `data-open="0"`、body 隐藏 | 成立 |
| 334 | 无真实低频时不渲染空组 | 同用例断言 `other-sources` count=0 | 成立（指针已修，A-1） |
| 335 | 组内逐源纵向一行一个 | `:87` 用例断言两行同 x、后行 y≥前行底 | 成立 |
| 336 | 多条低频详情可同时展开 | `:102` 用例断言 detail count=2 | 成立 |
| 337 | 再点仅收自身 | 同用例再点第 0 行 → count=1 | 成立 |
| 338 | 子详情不跨画师继承 | 同用例换画师 → detail count=0 | 成立 |
| 339 | 父组开合跨画师继承 | `:119` 用例断言甲开→乙开、点乙→甲关 | 成立 |
| 340 | 按登记稳定顺序，不按抓取时间 | 探针 `["Y","P","K","S"]`；`:87` 用例断言 D 先于 K/S | 成立 |
| 341 | 整批次可信总览（三卡口径） | 探针 `kpi order`；`results-routes.test.js:39-43`（`node --test` 通过） | 成立 |
| 347 | 只列真实参与画师，零新增也保留 | `results-routes.test.js:36-37、:51-52`（`node --test` 通过） | 成立 |
| 361 | 文本多词 AND（跨字段） | `results-routes.test.js:94-97`（`node --test` 通过） | 成立 |
| 362/364/365 | 候选仅已验收来源；多选 OR；与文本 AND | `results-routes.test.js:119-127`（`node --test` 通过）；探针 `zero` 场景 | 成立 |
| 431 | 三卡等宽 1:1:1、零间距 | `results-kpi.spec.js:33-37`，整份 8 passed | 成立 |
| 436 | 窄屏固定顺序纵向三行 | `results-kpi.spec.js:43-49`，整份 8 passed | 成立 |
| 450 | 窗口内连续更新只换值、不重启 | `results-kpi.spec.js:78-114`；红 242.7ms 失败、绿通过、本轮独立复跑通过 | 成立（A-2） |
| SUP-04/10 | 45→3 页、末页 5 位、page=99→3、page=0→1 | 探针 `p3/over/zero/abc`；`results-paging.spec.js` 3 passed | 成立 |

本轮实跑：

```
$ npx playwright test tests/e2e/dashboard/results-artist-groups.spec.js --reporter=line
10 passed (7.0s)
$ npx playwright test tests/e2e/dashboard/results-paging.spec.js --reporter=line
3 passed (4.0s)
$ npx playwright test tests/e2e/dashboard/results-kpi.spec.js --reporter=line
8 passed (6.4s)
$ npx playwright test tests/e2e/dashboard/results-toasts.spec.js --reporter=line
10 passed (35.5s)
```

**结论**：121 行在功能层面均成立，未发现「未落地 / 实测判错 / 崩溃不可达」；`in=121` 成立。

### E03 · 空转断言扫描

```
$ grep -rn "test\.skip\|\.skip(\|todo(" tests --include=*.js
tests/unit/platform/port-qualification.test.js:208:    t.skip();
$ grep -rn "|| true" tests --include=*.js
（无输出）
$ grep -rn -B2 "expect(" tests/e2e/dashboard/results-*.spec.js tests/integration/crawl/results-routes.test.js | grep "if ("
（无输出）
```

- 无 `if`/短路包裹的 `expect`；
- 无 `|| true` 顶替具体值；
- 唯一 `skip` 在 `tests/unit/platform/port-qualification.test.js`（M3/M4 既有文件），不在 M5；
- 新加两条断言均有具体数值/时长（§A-2），非可见性空转。

**结论**：无空转断言。

### E04 · 未知不得写成 0

- 服务端：探针 `unknown summary {...null}`、`sources [...null]`；真实 0 保留 `"partialWorks":0`。
- 客户端：`KpiCard.vue:25-26` `if (this.kpi.value == null) return RESULTS_UNKNOWN;`，`format.js:7-13` `value == null → null`、`Number.isFinite` 才输出；真实 0 → `'0'`。
- 结果：未知 →「未知/待核实」且不附单位；真实 0 → `0 个`。**成立**。

### E05 · 单一权威实现

- 先筛后分页链只在 `src/server/crawl/results.js`：参与集 `:85-88` → 来源 OR `:96-99` → 文本 AND `:102-103` → 稳定序 `:91-93` → 钳制/切片 `:105-111` → 组内统计 `:34`（`counters.batchMetrics` 单一口径）。
- 客户端不本地筛选/切页：`grep -n "\.slice(\|\.filter(\|toLowerCase" ResultsPage/ResultsArtistGroups/ResultsSearchBar/ResultsSourceFilter` 只命中「主/其他来源分区」与 UI 选中态，无按 q/sources 的本地过滤，无本地切片；请求参数只发 `sources/q/page`（`ResultsPage.vue:215-219`）。
- 拼音匹配只在 `src/server/search-match.js`。
- **例外**：来源登记顺序有两处活实现（B03）。

### E06 · 零消费者公开面（自扫 `src/` + `tests/`）

`verify-readers` 只跟踪返回值流上的对象键（keys=819），不覆盖模块级 `export` 标量/函数，故另做**按 import 语句**的全量扫描（不是按名字文本匹配，避免注释/同名局部量假命中）：

```
$ node D:/tmp/m5-r2-importscan.cjs
targets = 50 exports = 183 zero-importers = 2
DEAD src\server\crawl\results-routes.js createResultsRoutes
DEAD src\server\crawl\results.js PAGE_SIZE
test-only = 19
（foldText / matchesTerm / createTaskRoutes 等为测试消费者，非零消费者）
```

两处均经 `grep` 复核：

```
$ grep -rn "createResultsRoutes" src tests
src/server/crawl/results-routes.js:17:export function createResultsRoutes({ results }) {
src/server/crawl/results-routes.js:61:  return createResultsRoutes({

$ grep -rn "\bPAGE_SIZE\b" src tests
src/server/crawl/results.js:9:export const PAGE_SIZE = 20;
src/server/crawl/results.js:74:        pageSize: PAGE_SIZE,
src/server/crawl/results.js:106:      const pageCount = Math.ceil(total / PAGE_SIZE);
src/server/crawl/results.js:111:      const slice = ids.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
src/server/crawl/results.js:118:        pageSize: PAGE_SIZE,
tests/e2e/dashboard/_results-payload.js:9:const PAGE_SIZE = 20;   # 同名局部常量，无 import
```

即：两个 `export` 的对外消费者为 0。判阻断 B01/B02（§6）。`.vue` 侧仍只有 `export default`，无具名导出问题。

### E07 · 20 KB 口径

```powershell
$ext = @('*.js','*.mjs','*.cjs','*.jsx','*.ts','*.tsx','*.vue','*.css','*.scss','*.sass','*.less','*.html')
$f = Get-ChildItem src,tests -Recurse -File -Include $ext
"code_total=$($f.Count) code_over20000=$(($f | Where-Object { $_.Length -gt 20000 }).Count)"
$a = Get-ChildItem src,tests -Recurse -File
"all_total=$($a.Count) all_over20000=$(($a | Where-Object { $_.Length -gt 20000 }).Count)"
$a | Where-Object { $_.Length -gt 20000 } | ForEach-Object { "$($_.Length) $($_.FullName)" }
```

```
code_total=327 code_over20000=0
all_total=344 all_over20000=1
266981 D:\program files\tools\codeg-YDP\src\server\pinyin-table.json
```

- 12 个代码扩展名：`>20000` **count=0**；
- 全文件唯一超限是 `pinyin-table.json`（266981 B），属数据表，不在钩子扩展名内，r1 已登记（O-07）。

**成立**。

### E08 · 五项表态

| 项 | 表态 | 依据 |
|---|---|---|
| 1 功能完整 | **成立** | 121 seq 有可运行证据；450/423 已可判别（§A-2、§4 E02） |
| 2 模块化 | **成立** | 代码扩展名 `>20000` count=0；`node --test` 858 pass/0 fail；领域测试可脱离 UI |
| 3 禁止补丁套补丁 | **成立** | 整改是删常量、去 `export`、改证据指针，未加兼容层/覆写链；450/423 的产品实现与整改前逐字节一致 |
| 4 禁止给不存在的东西加判定 | **不成立** | B01/B02：两个 `export` 无任何消费者 |
| 5 必须留下良好的修改空间 | **不成立** | B03：一条来源登记顺序规则需同步改 JS 常量与 SQL `CASE` 两处 |

五项须同时成立；4、5 不成立，故本批不能 PASS。

---

## 5. E · 自跑 gate 输出

```
$ node --test
ℹ tests 859
ℹ pass 858
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ duration_ms 11433.0239

$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B04
统计：已实现 106 / 未实现 205 / 待依赖 4
PASS BATCH-TABLE B04

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=819

$ node D:/tmp/hashtree.cjs
FILES=344 TOTAL_BYTES=2481740 MANIFEST_SHA256=33207cbc42199f5772ff54d75253d5663d3af53e39cd39430941edc5ec4d9466
```

补充实跑（用于 A/D，不属 gate）：

```
npx playwright test tests/e2e/dashboard/results-artist-groups.spec.js   → 10 passed (7.0s)
npx playwright test tests/e2e/dashboard/results-paging.spec.js          →  3 passed (4.0s)
npx playwright test tests/e2e/dashboard/results-kpi.spec.js             →  8 passed (6.4s)
npx playwright test tests/e2e/dashboard/results-toasts.spec.js          → 10 passed (35.5s)
```

---

## 6. 阻断清单（3 条）

### M5R2-B01 · `createResultsRoutes` 零消费者公开面（第 4 项）

- 位置：`src/server/crawl/results-routes.js:17` `export function createResultsRoutes({ results }) {`
- 事实：唯一调用点在同文件 `:61`；`grep -rn "createResultsRoutes" src tests` 只有这两行；import 扫描 zero-importers。
- 违反：第 4 项「不放无调用方的公开面」——该 `export` 无任何外部消费者。
- 修法（择一）：删 `export`（函数保留为同文件私有，`:61` 仍可调用）；或由组合根真正 import 使用。
- 与 r1 关系：r1 的 E06 只扫了新增常量与夹具导出，未扫生产模块全部 `export`，故 r1 未列出；缺陷在 r1 候选中已存在，非整改引入。

### M5R2-B02 · `PAGE_SIZE` 零消费者公开面（第 4 项）

- 位置：`src/server/crawl/results.js:9` `export const PAGE_SIZE = 20;`
- 事实：使用点全在同文件 `:74/:106/:111/:118`；`tests/e2e/dashboard/_results-payload.js:9` 是**同名局部常量**，不 import 该模块；import 扫描 zero-importers。
- 违反：第 4 项「不放无调用方的公开面」——该 `export` 无任何消费者。
- 修法：删 `export`（常量保留为同文件私有）。注意不要把它「接」给 e2e 替身——替身按设计不 import 产品代码。

### M5R2-B03 · 来源登记顺序两处独立实现（第 5 项 / 第 3 项）

- 位置 A：`src/server/crawl/results.js:13-18` `REGISTERED_SOURCE_ORDER = ['Y','P','D']`，经 `sourceRank`（`:15-18`）在 `:38`、`:55` 决定组内来源顺序；
- 位置 B：`src/server/crawl/results-routes.js:57` SQL `ORDER BY CASE source WHEN 'Y' THEN 0 WHEN 'P' THEN 1 WHEN 'D' THEN 2 ELSE 3 END, source`，决定筛选候选列表顺序（`sourceOptions` 原样下发，客户端不重排）。
- 事实：两处都是活实现、都产生用户可见顺序；当前一致（探针 `["Y","P","K","S"]`），但改一处另一处不跟随，新增来源需同步改两处。
- 违反：第 5 项「同一事实不得在多处重复表示」；第 3 项「同一业务规则只有一个权威实现」。
- 修法（择一，保持单一权威）：让 `createResults` 在返回前用 `sourceRank` 对 `available` 排序，`results-routes.js` 去掉 `ORDER BY CASE`；或把登记顺序收敛到 `source_adapter` 的显式排序字段，两处都从该字段取。不得只在一处加注释说明「另一处也要改」。

---

## 7. 观察项（不阻断、不计数）

- **O-01 · seq 352 指针不精确**（沿用）：表内只引 `results-routes.test.js:55`，真实证据在 `tests/integration/identity/names.test.js:58`（本轮重读仍在）。建议改指。
- **O-02 · 区间首行为注释/空行**（已消除）：r1 所列 15 处本轮已全部改为代码行（`m5-check-loc.cjs` 的 `BLANK_LINE`/`COMMENT_LINE` 计数为 0），不再挂账。
- **O-03 · `m5-build.md` 数字摘要与用例不符 3 处**（沿用，未整改）：620px vs 实际 420×900；`scrollTop < 220` 无此阈值；「画师 003」vs 实际 `'画师00'`。
- **O-04 · 弱断言 4 处**（沿用）：401 高度收缩未直测、406 只测溢出态、358 未断言输入值保留、336/337 未断言剩下的是未点击那条。
- **O-05 · 分隔线只验 1/2 条**（沿用）：431/436/453 的结构性「必有 2 条」未逐条断言。
- **O-06a · `ResultsPage.vue:97` `pageSize: 20` 零读者**（沿用）：`emptyData()` 的死字段；不参与请求/切页。建议删字段或在 `emptyData()` 注释说明其为载荷形状占位。
- **O-06b · KPI 顺序注释过强**（沿用）：`BatchKpiCards.vue:28` 称「KPI_LABELS 唯一表示顺序」，实际顺序由 `:29 KPI_ORDER` 驱动；建议改注释或改为从 `Object.keys(KPI_LABELS)` 取序（二者择一，保持单一权威）。
- **O-07 · `pinyin-table.json` 位置**（沿用）：数据文件放在 `src/server/`，建议后续移 `data/`；不影响功能/体积/构建。
- **O-08 · 会话态双形态**（沿用）：`dashboardScroll.results` 初值数字、终值对象；数字分支只在首次保存前可达，非死代码。可改默认 `null` 并删分支。
- **O-09 · 措辞不一致**（沿用）：`015_crawl_participation.sql:8` 写者描述、`results-search.spec.js:16` 未用参数、`:39` 注释与断言、`results-artist-groups.spec.js:87` 标题「D 先于 K/S」与实际数据集。
- **O-10 · `ui.page` 不回写钳制值**（沿用）：已被 `results-paging.spec.js:41-46` 显式断言为「客户端继续带 page=3、服务端钳到 1」，非遗漏；留 M6/后续裁定。
- **O-11 · 红态证据文件自相矛盾**（新）：`artifacts/B04/evidence/m5-r1-e02-before.txt` 第 13 行捕获值为 `242.69999998807907`，第 54 行汇总与整改报告 §2.1（`:103`、`:111`）写 `247.1ms`；同一红态两份数字不一致（两次运行或笔误）。两者都 >200ms，不影响「可判别」结论。
- **O-12 · 450 新用例的实现耦合**（新）：`results-kpi.spec.js:85、101、104` 用 `__vue__` 直接给 `kpis` prop 赋值（Vue 2 会告警「Avoid mutating a prop directly」）；窗口段因此绕过「载荷 → 父组件 → prop」真实链路。同一用例 `:117-120` 用 `routes.setOverview + refreshWith` 补了真实链路（只变 completeWorks 的那张卡闪、newPages 不闪），义务仍被覆盖；但标题「真实值变化」对窗口段略强。建议后续用 fixture 改值触发窗口，去掉 prop 直赋。
- **O-13 · 旧 423 子句仍在且不可判别**（新）：`results-toasts.spec.js:179` 的 `toHaveCount(0, { timeout: 6000 })` 仍覆盖「重置/不重置」两种实现；新用例 `:196` 已提供可判别断言，seq 表同时引 `:196` 与 `:155`。建议 seq 表只引 `:196`，或把旧子句改成与新用例同口径。

---

## 8. 结论

- **候选**：`FILES=344 / TOTAL_BYTES=2481740 / MANIFEST_SHA256=33207cbc…9466`，审核前后两次一致，与派单一致。
- **A（r1 三条）**：E01、E02、E03 均**真关闭**——7 行指针已改到真实实现行（302 loc 机检 0 issue）；450/423 断言双向可判别且红/绿为同一用例，产品实现与整改前逐字节一致；5 个死常量已删、3 个夹具导出已去公开面且保留活代码。
- **B（整改新缺陷）**：未引入阻断级缺陷；新增 3 条观察项（O-11/O-12/O-13）。
- **C（第 5 项表态）**：O-06 **阻断**（仅来源登记顺序子项；PAGE_SIZE/KPI 顺序子项不阻断）；O-08 **不阻断**；O-10 **不阻断**。
- **D/E**：`in=121` 成立；无空转断言；未知不写 0；先筛后分页单一权威（来源序除外）；20 KB 代码 count=0；五条 gate 全 PASS。
- **阻断 3 条**：B01 `createResultsRoutes` 零消费者导出、B02 `PAGE_SIZE` 零消费者导出、B03 来源登记顺序两处独立实现。三条都是小改（去两个 `export` + 收敛一处排序），改完须回一审；因属内容层，一审 PASS 且候选一致后才可二审。

FINAL: FAIL/3
