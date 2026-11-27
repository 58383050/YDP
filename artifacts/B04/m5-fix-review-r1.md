# B04 M5「S04 抓取成果内页」121 seq 施工一审（r1）

> 判据 = 项目最高要求（五项原文照抄）：
> 1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
> 2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`pre-commit` `LIMIT=20000`，仅对 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）。超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
> 3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
> 4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
> 5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
>
> 功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

审核对象：`src/` + `tests/` 全量候选；`artifacts/B04/m5-seq-table.md`、`artifacts/B04/m5-build.md` 为被审交付物。
审核方式：只读。未修改 `src/`、`tests/`、`artifacts/B04/fill.json`、`ledger/`；临时脚本只写 `D:/tmp/`。

---

## 1. 候选核对

**审核前（开工第一条命令）**

```
$ node D:/tmp/hashtree.cjs
FILES=344 TOTAL_BYTES=2479507 MANIFEST_SHA256=f0bccecfd9f486335f746d424b25958528382e33b8547b5518d315a8a5d1cb50
```

**审核后（写完本报告前最后一条命令）**

```
$ node D:/tmp/hashtree.cjs
FILES=344 TOTAL_BYTES=2479507 MANIFEST_SHA256=f0bccecfd9f486335f746d424b25958528382e33b8547b5518d315a8a5d1cb50
```

两次完全一致，且与派单给定值逐字一致：**候选有效**。清单文件 `D:/tmp/b04-m5-candidate.txt` 未逐行重读（哈希树已覆盖同一集合，344 文件 / 2479507 B 逐字节一致）。

---

## 2. 必判项

### E01 · seq 对照表真实性

**范围与机检**

`artifacts/B04/m5-seq-table.md` 解析出 **121 行**，seq 集合与 `D:/tmp/b04-m5-seq-original.md` 的 121 个 `### seq` 标题逐一对齐（331—431 共 101、436—455 共 20），**无重复、无缺行**；状态分布 `{in:121}`，与施工报告自报一致。

机检脚本 `D:/tmp/m5-check-loc.cjs`（解析代码列与测试列的全部 `文件:行`）：

```
$ node D:/tmp/m5-check-loc.cjs
rows parsed = 121
loc with line numbers = 291
issues = 15
status = {"in":121}
duplicate seq = []
```

15 条 issue 的分布：**0 条文件缺失**、**0 条行号越界**、**0 条测试行不含 `test(`/`describe(`**；其余为「区间首行是注释/空行」（区间内部仍含实现代码，见下）。

测试列机检（`D:/tmp/m5-check-title.cjs`，比对引用用例标题是否含该 seq）：仅 5 行标题未出现本 seq 号，逐条核为共享机制引用，非错引：

| seq | 引用 | 结论 |
|---|---|---|
| 352 | `results-routes.test.js:55 350/351/353（同函数口径）` | 标题未含 352，且该用例测的是成果页而非画师列表；**但义务另有真实证据** `tests/integration/identity/names.test.js:58`（`searchArtists(repo,'用名')` 命中「曾用名」＝中段包含）。属指针不精确，见观察项 O-01 |
| 358 | `results-source-filter.spec.js:52 374/369/370` | 同一 `.rp__toolbar` 节点，断言 `sv-hidden` 增删即覆盖搜索栏显隐；成立 |
| 363 | `results-source-filter.spec.js:26 367/373` | 该用例第 38 行 `expect(routes.requests.at(-1).sources).toBe('Y,P')` 即多选；成立 |
| 388 | `toast-timers.test.js:47 389` | 388「短暂展示后自动消失」由 389 的 5 秒断言承载；成立 |
| 396 | `results-toasts.spec.js:28 385/387/397` | 该用例 41—45 行断言提示区在筛选之下、分组之上；成立 |

**抽样打开文件核符号（实核 49 行，超过要求的 30 行；KPI 族另在 E02 实核 12 行）**

逐行打开并确认「行号指向该符号的声明/使用行」：331—340（10）、341—347（7）、348—351（4）、353—357（5）、359、362、364—377（15）、378—384（7）。

**发现 7 行指向错误位置（不是声明/使用行）**——这是本轮 E01 的实质结论：

| seq | 表内声称 | 该行实际内容 | 真实实现位置 |
|---|---|---|---|
| 334 | `OtherSourcesGroup.vue:10（v-if items.length > 0）` | `class="osg"` | `:9` `v-if="items.length > 0"` |
| 371 | `ResultsSourceFilter.vue:50-56（flex-wrap: wrap）` | `:50-56` = computed 收尾 / `</script>` / `<style scoped>` / `.rsf {` | `:78` `flex-wrap: wrap`（`.rsf__chips`） |
| 375 | `ResultsSourceFilter.vue:39（head flex-wrap）` | `options: { type: Array, default: () => [] }` | `:66` `flex-wrap: wrap`（`.rsf__head`） |
| 405 | `NewArtistToasts.vue:206（ease-out）` | `}`（`.nat` 收尾） | `:257` `transition: … ease-out`（`.nat-enter-active`）／`:272`（`.toast-enter-active`） |
| 415 | `NewArtistToasts.vue:170（不设 overscroll-behavior 拦截）` | `},`（`onScroll` 收尾） | `:207-214` `.nat__list` 块（未声明 `overscroll-behavior`，规则注释在 `:211`） |
| 419 | `NewArtistToasts.vue:160（min 32 且不超轨道）` | `// 419：最短 32px…`（注释） | `:161` `Math.min(el.clientHeight, Math.max(tokens.results.toastThumbMinPx, …))` |
| 427 | `NewArtistToasts.vue:220-225（toast-enter）` | `.nat__items { display:flex; flex-direction:column; gap:4px }` | `:271-275` `.toast-enter-active` / `.toast-enter` |

复现命令：

```bash
awk 'NR>=50&&NR<=56{printf "%d: %s\n",NR,$0}' src/web/dashboard/ResultsSourceFilter.vue
awk 'NR>=66&&NR<=66{printf "%d: %s\n",NR,$0}' src/web/dashboard/ResultsSourceFilter.vue   # flex-wrap 真实位置
awk 'NR>=203&&NR<=212{printf "%d: %s\n",NR,$0}' src/web/dashboard/NewArtistToasts.vue
awk 'NR>=254&&NR<=258{printf "%d: %s\n",NR,$0}' src/web/dashboard/NewArtistToasts.vue
awk 'NR>=269&&NR<=275{printf "%d: %s\n",NR,$0}' src/web/dashboard/NewArtistToasts.vue
```

施工报告 §6 声称「seq 表首版有 3 处行号漂移…已按实际文件重算并复验（0 越界、71/71 落在 `test(`）」——自检只覆盖了测试列与「是否越界」，未覆盖代码列「该行是否含所声称符号」，因此上述 7 处未被自检拦下。

**E01 结论**：121 行全部有真实实现与真实用例（功能层面无缺漏），但 **7 行代码位置指针为假**。按 E01「行号指向错误位置 → 阻断」，计 1 条阻断（M5R-E01）。

---

### E02 · `in` 判定是否成立

自造证据脚本 `D:/tmp/m5-probe-results.mjs`（直接 import `src/server/crawl/results.js`，假仓储，不写盘）：

```
$ node D:/tmp/m5-probe-results.mjs
p1 { total: 45, pageCount: 3, n: 20, page: 1 }
p3 { n: 5, first: '画师041', last: '画师045', page: 3 }
over { page: 3, n: 5 }
zero { page: 1 }
abc { page: 1 }
unknown summary {"newPages":null,"completeWorks":null,"partialWorks":null} sources [{"key":"Y","checked":null,...,"dupPages":null}]
real zero partial {"newPages":5,"completeWorks":1,"partialWorks":0}
kpi order ["newPages","completeWorks","partialWorks"]
verifiedAt 1700000000000
source order ["Y","P","K","S"]
participated order ["Y","P","S","K"]
```

**强制 10 条分页族（331—340）逐条核**（原文取自 `D:/tmp/b04-m5-seq-original.md`）：

| seq | 原文义务（要点） | 代码落点 | 断言是否测到「该具体值/位置」 | 判 |
|---|---|---|---|---|
| 331 | 兼容未来/低频来源，不硬编码仅 Y/P/D | `results.js:35-38`（`sourceKeys` 合并参与集与统计来源，无来源白名单） | `results-artist-groups.spec.js:72` 用 `OTHER_DATASET` 注入 K/S 并断言组内真实出现 | 成立 |
| 332 | 低频统一进独立「其他来源」组 | `ResultsArtistGroups.vue:113-122`（非 Y/P/D 交 `OtherSourcesGroup`） | 同上用例断言 K/S 落在 `other-sources` 内、主区不含 | 成立 |
| 333 | 有真实低频时总分组默认收起 | `OtherSourcesGroup.vue:12`（`data-open` 取 `open`）、`store.js:49` 初值 false | `:82-84` 断言 `data-open="0"`、body `toBeHidden()`、计数 `'1'` | 成立 |
| 334 | 无真实低频时不渲染空组 | `OtherSourcesGroup.vue:9` | `:77-78` 断言仅主来源组 `other-sources` count=0 | 成立（代码指针错，见 E01） |
| 335 | 组内逐源纵向、每源一行 | `OtherSourcesGroup.vue:85-88`（`flex-direction: column`） | `:96-99` 断言两行同 x（<1px）、后行 y ≥ 前行底 −1 | 成立 |
| 336 | 多个低频详情可同时展开 | `OtherSourcesGroup.vue:36`、`ResultsPage.vue:353-358` | `:108-110` 连点两行 → `other-source-detail` count=2 | 成立 |
| 337 | 再次点击仅收起自身 | `ResultsPage.vue:355-357`（`splice(index,1)`） | `:111-112` 再点第 0 行 → count=1（未全收，证明其余保持） | 成立 |
| 338 | 子详情不跨画师继承 | `ResultsPage.vue:114`（按 artistId 分桶） | `:114-116` 换到另一画师组 → detail count=0 | 成立 |
| 339 | 父组开合跨画师继承 | `ResultsPage.vue:349-351`（单一 `ui.otherOpen`） | `:122-128` 甲组展开后乙组 `data-open=1`，再点乙组甲组变 0 | 成立 |
| 340 | 按登记稳定顺序，不按抓取时间 | `results.js:13-18、:37-38`（rank + 稳定比较） | `:92-95` 断言 K 行先于 S 行 | 成立（探针实测 `["Y","P","K","S"]`） |

**强制 3 条三卡/KPI 族（436—455）逐条核**（实核 12 条，超额）：

| seq | 原文具体值 | 断言 | 判 |
|---|---|---|---|
| 431 | 「三张连续相接、间隔完全不设、相邻两条竖直分隔线」 | `results-kpi.spec.js:33-37` 等宽差 <1.5px、后卡起点＝前卡终点差 <1.5px；`:162-167` 内线 1px `rgb(218,218,218)`；`:153-160` 单元自身无外框 | 成立（只验了 1 条竖线，见 O-05） |
| 436 | 窄屏「每项独占完整一行、三项纵向、间隔 0」 | `:43-49` `data-narrow=1`、三卡 y 递增、x 相同 | 成立（「两条横线」未直接断言，见 O-05） |
| 438 | 宽屏「1:1:1 等宽」 | `:33-34` 两两宽差 <1.5px | 成立 |
| 439 | 「数值与单位同一行紧邻」 | `:65` `toHaveText('12,345 页')`；`:74-75` 行高 <40 | 成立 |
| 443 | `12345→12,345`、`1234567→1,234,567` | `results-format.test.js:7-8` 两个值逐字相等 | 成立 |
| 446 | `YYYY-MM-DD HH:mm` | `results-format.test.js:24` `'2026-11-13 09:05'`；e2e `:104` 正则 | 成立 |
| 447 | 无可靠时间时整行隐藏且不占空间 | `:121-123` 元素 count=0 且容器高减少 >4px | 成立 |
| 449 | 窄屏超长整数优先缩字号、保持完整 | `:51-59` `987,654` 不溢出（`scrollWidth-clientWidth ≤1`）且字号 <22px | 成立 |
| 450 | 「高亮窗口内连续更新只换值、不重启高亮」 | `:87-91` 第二次改值后等 240ms 断言已不闪 | **不成立**：窗口 240ms > 150ms，重启与不重启都会「已不闪」，断言不可判别（见 M5R-E02） |
| 451 | 三卡与辅助行间不新增分隔线 | `:111-112` `borderTopWidth === '0px'` | 成立 |
| 452 | 仅一圈共享外框、卡内不再加框 | `:149` 四边均 1px；`:158-160` 单元 border 0、radius 0 | 成立 |
| 453 | 内部两条线统一 1px 低对比 | `:166-167` 第 2 单元左边框 1px、色 `rgb(218,218,218)` | 成立（第 3 单元未断言，见 O-05） |
| 454 | 四外角沿用既有卡片圆角 | `:151` `borderTopLeftRadius === '6px'`（=`tokens.layout.radiusPx`） | 成立 |
| 455 | 外框比内线略明显 | `:169-170` 外框 R 通道 < 内线 R 通道 | 成立 |

**其余实核项**：341（`results-routes.test.js:39-43` 断言 kpis 键序与 `newPages=2`、`verifiedAt=NOW-50`）、342（`:46-48` 首组 sources=`['Y']`、`newPages=2`）、346（`:36` 组序 `[1,2]`）、347（`:36-37、:51-52` 未参与者不入列、参与零新增保留）、350/351/353（`:68-75` 账号/别名/中段/大小写四路）、354/355（`:90-93` `xiaoming`、`xm`）、361（`:94-97` 跨字段 AND 命中与 `total=0` 反例）、362/364/365（`:119-127` OR 集 `[1,2,3]`、AND 排除、候选仅 Y/P/D）、SUP-04/10（`:141-155` 45→3 页、末页 5 位 `[41..45]`、`page=99→3`、`page=0→1`）。

**E02 结论**：`in=121` 在功能层面成立（除 450 的「不重启」子句外，每条都有测到具体数值/位置的断言）；**450 的子句不可判别**，计 1 条阻断（与 423 合并为 M5R-E02）。

---

### E03 · 空转断言扫描

全仓扫描命令与结果：

```bash
grep -rn "test\.skip\|\.skip(\|todo(" tests --include=*.js
# 仅 tests/unit/platform/port-qualification.test.js:208  t.skip()（M3/M4 既有，非本批）
grep -rn "|| true\|toBeTruthy()" tests --include=*.js
# 无输出
grep -rn -B2 "expect(" tests/e2e/dashboard/results-*.spec.js tests/integration/crawl/results-routes.test.js | grep "if ("
# 无输出（无 if 包裹的 expect）
```

逐类判定：

| 形态 | 命中 | 判定 |
|---|---|---|
| `expect(` 在 `if`/`?:`/`&&` 短路内 | 0 | 无 |
| `if (eventCount > 1)` / `if (items.length)` 守卫使断言不执行 | 0 | 无 |
| `test.skip` / `|| true` / `toBeTruthy()` 顶替具体值 | 0（唯一 skip 属 M3/M4 既有文件） | 无 |
| e2e 只断言可见性不测布局 | 0（M5 九个 spec 均断言 `boundingBox` 数值/`getComputedStyle` 具体值/请求日志） | 无 |
| **断言存在但不可判别（时间窗覆盖两种实现）** | 2 | 见下 |

**不可判别 1 — seq 450**（`tests/e2e/dashboard/results-kpi.spec.js:78-97`）：

```js
routes.setOverview({... newPages: 12346 ...}); await refreshWith(page);
await expect(first).toHaveClass(/kc--flash/);          // t≈T1 起闪
routes.setOverview({... newPages: 12347 ...}); await refreshWith(page);
await page.waitForTimeout(240);                        // 检查点 = 第二次改值 + 240ms
await expect(first).not.toHaveClass(/kc--flash/);
```

- 不重启：结束于 `T1+150`；
- 重启：结束于 `T2+150`（`T2≈T1+60`，即 `T1+210`）；
- 检查点 `T2+240 ≥ T1+300` **晚于两者** → 两种实现均通过。原文「既有高亮窗口内连续更新只换值、不重启高亮」未被测到。实现本身正确（`BatchKpiCards.vue:74-80` `if (this.timers[card.key] != null) continue;`），缺的是可判别断言。

**不可判别 2 — seq 423**（`tests/e2e/dashboard/results-toasts.spec.js:155-181`）：

```js
await toast.click();                                    // 失败态
...
await page.mouse.move(2, 2);
await expect(page.getByTestId('new-artist-toast')).toHaveCount(0, { timeout: 6000 });
```

创建到检查点 <6s，**重置为 5s 也落在 6s 内**，断言不可判别。配套单测 `tests/unit/web/toast-timers.test.js:132-143` 标题写「失败态不重置生命期」，但函数体只做 `pause('hover') → remaining===3000 → resume`，**从未构造失败态**（计时器模块本身也不认识 failed），标题与断言不符。

**E03 结论**：无典型空转/跳过断言；有 2 处「断言不可判别」，计 1 条阻断（M5R-E02，与 450 合并）。另 4 处弱断言降观察项（O-04）。

---

### E04 · 未知不得写成 0

逐层核「未知/待核实 → `null` → 文案」链路：

1. **统计口径**：`src/server/crawl/counters.js:144-150` `unverifiable ? { completeWorks: null, partialWorks: null } : …`、`newPageTotal: unverifiable ? null : pageKeys.size`；`batchMetrics` 透传 `workCounts` / `newPageTotal`（`:239-249`）。
2. **成果载荷**：`results.js:57-61` `?? null`、`:124-126` `batch?.kpis?.x ?? null`、`:43-49` 各来源字段 `?? null`。
3. **渲染**：`format.js:6-11` `value == null → null`；`KpiCard.vue:29` `value == null → RESULTS_UNKNOWN`（`labels.js:349` = `未知/待核实`，且不附单位）；`ResultsArtistGroups.vue:98-100` `formatWithUnit(...) ?? RESULTS_UNKNOWN`。
4. **实跑证据**：探针输出 `unknown summary {"newPages":null,"completeWorks":null,"partialWorks":null}`（不是 0）；`real zero partial {"newPages":5,"completeWorks":1,"partialWorks":0}`（真实零才是 0）；`node --test` 用例 `✔ 321—325/336—339/432 整轮三固定 KPI：缺可信数保留卡位显示未知/待核实，不填 0`。

相关 seq 逐个结论：341（`?? null` + 三卡保位）、343（摘要 `?? null`）、431/436/438（`byKey.has` 缺失即 null → 未知）、445/447（无 `verifiedAt` 即整行不渲染）、449（null 不缩字号、显示未知）、331—340（来源字段 null 显示未知，`OtherSourcesGroup` 计数取 `items.length` 真实条数，空则不渲染）。

**E04 结论**：成立。未知一律 `null`→「未知/待核实」，真实零才显示 0，未发现把未知写成 0 的路径。

---

### E05 · 单一权威实现（第 3 项）

「规则 → 唯一落点」对照（逐条 grep 全仓确认无第二处业务实现）：

| 业务规则 | 唯一落点 | 复核 |
|---|---|---|
| 每页 20 条 / 页号钳制 | `src/server/crawl/results.js:9、:105-111` | 服务端唯一；客户端只发 `page` 并渲染（`ResultsPage.vue:216-218`） |
| KPI 三卡取值与顺序 | `results.js:123-127`（取值）＋ `BatchKpiCards.vue:29`（展示序）＋ `labels.js:238`（文案） | 无第二套口径；`counters.js:246-248` 注释明确「435 三 KPI 由 workCounts/newPageTotal 派生，无第二处 unknown 判空」 |
| 提示计时（5s / 悬停 / 滚动 300ms / 拖动） | `src/web/dashboard/toast/useToastTimers.js` 全量 | `ResultsPage.vue:143-146` 只注入令牌，无第二套计时 |
| 参与表写入 | `src/server/crawl/participation.js:6-15`（`ON CONFLICT DO NOTHING`） | 唯一调用方 `engine.js:98-105`；`repository.js` 以展开合并，无第二写入口 |
| 来源候选（已验收 active） | `results-routes.js:53-60` | 唯一 SQL |
| 来源排序 | `results.js:13-18、:37-38` | 分组明细唯一；`results-routes.js:57` 另有一份 SQL `CASE`（见 O-06） |
| 格式化（千分位/单位/绝对时间） | `src/web/dashboard/format.js` | `KpiCard.vue` 与 `ResultsArtistGroups.vue` 均调用，无本地格式化 |
| 先筛后分页链 | `results.js:67-131` | 路由只解包（`results-routes.js:22-26`），客户端不本地匹配/切片 |

无覆写链、无兼容层、无「后置迁移修基线」。存在 3 处**同一常量/顺序的多点表示**（页大小、KPI 序、来源序），均未造成行为分歧，降观察项 O-06。

**E05 结论**：行为层面单一权威成立；多点表示不阻断。

---

### E06 · 无消费者公开面（第 4 项）

`verify-readers` 只跟踪「返回值流上的对象字面量键」，**不覆盖模块级 `export const` 标量与测试夹具导出**，因此需自扫。

**src（M5 新增文案常量，零读者）**

```bash
for s in RESULTS_BATCH_TITLE RESULTS_GROUP_OPEN RESULTS_GROUP_CLOSE RESULTS_GROUP_SUMMARY NEW_ARTIST_TOAST_HINT; do
  echo "$s readers=$(grep -rn "$s" src tests --include=*.js --include=*.vue | grep -v 'dashboard/labels.js:' | wc -l)"; done
```

```
RESULTS_BATCH_TITLE readers=0
RESULTS_GROUP_OPEN readers=0
RESULTS_GROUP_CLOSE readers=0
RESULTS_GROUP_SUMMARY readers=0
NEW_ARTIST_TOAST_HINT readers=0
```

定义处：`src/web/dashboard/labels.js:331、345、346、347、352`。

**tests（M5 新增夹具导出，零外部消费者）**

```bash
grep -rn "import .*NOW" tests/e2e      # 无输出
grep -rn "\bOVERVIEW\b\|\bbuildPayload\b" tests/e2e/dashboard --include=*.js | grep -v "_results-payload.js:"
# 无输出
```

`tests/e2e/dashboard/_results-payload.js:7`（`NOW`）、`:13`（`OVERVIEW`）、`:64`（`buildPayload`）三个 `export` 均只在本文件内部使用（`buildPayload` 由同文件 `:110` 调用，`OVERVIEW` 由 `:91` 作默认值），**对外零消费者**。

`.vue` 侧：M5 新增 10 个组件全部只有 `export default`，无额外具名导出，无问题。

**E06 结论**：8 处零消费者公开面（5 + 3），违反第 4 项「不放无调用方的公开面」，计 1 条阻断（M5R-E03）。修复只需删导出（`buildPayload`/`OVERVIEW`/`NOW` 改为文件内 `const`/`function`），不影响任何调用点。

---

### E07 · 20 KB 口径

**判定依据**：`pre-commit` 的 `LIMIT=20000` 只作用于 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 八类代码扩展名（AGENTS.md 最高要求 2 原文）；`.json` 不在其列。

**实测**

```powershell
$all = Get-ChildItem src,tests -Recurse -File
total=344
over20000=1
266981  D:\program files\tools\codeg-YDP\src\server\pinyin-table.json
code_count=0
```

**结论**：

1. `src/server/pinyin-table.json`（266981 B）**不属于**「模块化」条款所指的代码文件，钩子不拦、也不应拦；
2. 它是否伤害「良好的修改空间」——**不伤害**：内容是扁平「字 → 空格分隔读音」字典（`search-match.js:10` 一次性 `JSON.parse`），无逻辑、无跨模块耦合、无第二消费者；修改方式是追加数据行，不影响任何代码结构；只在服务端与单测加载，不进入 `dist/web` 包（`src/server/**` 不被 web 构建引用）。
3. **代码扩展名超限 count=0**，本项机检通过。

**E07 结论**：不阻断。附观察 O-07（数据文件位置建议）。

---

### E08 · 五项逐条表态

| 项 | 结论 | 证据 |
|---|---|---|
| 1 功能完整 | **成立** | 121/121 seq 有真实实现与可运行断言；我实跑 `node --test` 859/858/0/1，实跑 4 支校验器全 PASS，实跑探针复核分页/钳制/未知/KPI 序；除 450「不重启」子句外无功能缺漏 |
| 2 模块化 | **成立** | 领域可脱离 UI：`results.js`、`search-match.js`、`participation.js` 由 `node --test` 直调（`results-routes.test.js`、`search-match.test.js`）；依赖单向 web→route→domain→repository（`results-routes.js:4-6、:31-35`）；`code_count=0` |
| 3 禁止补丁套补丁 | **成立** | E05 对照表；无覆写/旁路/兼容层；`participation` 是从 `repository.js` 按表边界拆出的单写入口，非补丁文件套补丁 |
| 4 禁止给不存在的东西加判定 | **不成立** | 8 处零消费者导出（M5R-E03）；另 `ResultsPage.vue:97` `pageSize: 20` 无读者（O-06）。其余「不可达分支/重复校验」未发现 |
| 5 良好修改空间 | **基本成立** | 令牌集中 `tokens.json.results:59-73`、文案集中 `labels.js`、格式化集中 `format.js`；但页大小/KPI 序/来源序三处多点表示（O-06），改一处需同步多处 |

---

### E09 · 自己实跑 gate

全部由本轮独立执行，未引用主控或施工方输出。

**① `node --test`**

```
$ node --test
ℹ tests 859
ℹ suites 0
ℹ pass 858
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 11599.1868
```

**② `node tools/verify-batch-plan.mjs`**

```
PASS V1–V7
```

**③ `node tools/verify-schedule.mjs`**

```
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
```

**④ `node tools/verify-batch-table.mjs B04`**

```
PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 106 / 未实现 205 / 待依赖 4
PASS BATCH-TABLE B04
```

**⑤ `node tools/verify-readers.mjs`**

```
TEST_ONLY  createErrorReport.capture  (src/web/shell/error-report.js:48)  src=0 tests=4
TEST_ONLY  createErrorReport.flush  (src/web/shell/error-report.js:48)  src=0 tests=5
PASS ZERO-READER keys=819
```

**⑥ 代码扩展名体积扫描**

```
total=344 over20000=1 code_count=0
266981  D:\program files\tools\codeg-YDP\src\server\pinyin-table.json   （.json，非代码扩展名）
```

**与派单给定事实比对**：859/858/0/1、四条 PASS 末行、`code_count=0` 全部一致。**E09 通过**。

补充：`artifacts/B04/evidence/m5-e2e.txt` 为 `208 passed (1.1m)`，`grep -c "^\s*ok "` = 208，无 `failed`；54 条为 `results-*` 用例。`dist/web/assets/index-C3CYPRfT.js` mtime 00:20 晚于 e2e（00:12），但 `src/tests` 最新 mtime 为 00:09（`results-toast-region.spec.js`）/00:07（`NewArtistToasts.vue`），且 e2e 中依赖 `::before` 14px 命中区的 418 用例通过——若 dist 早于 00:07 该用例必失败，故 00:12 的 e2e 确实跑在含本批改动的包上。该条为主控证据的旁证，不替代 E09。

---

## 3. 阻断清单

### M5R-E01 · seq 表 7 行代码位置指向错误位置

- **现象**：`artifacts/B04/m5-seq-table.md` 中 seq 334、371、375、405、415、419、427 的「代码位置」列指向与该义务无关的构造（class 属性 / `<script>` 收尾 / props 声明 / `.nat` 收尾 / `onScroll` 收尾 / 注释行 / `.nat__items`），不是所声称符号的声明或使用行。7 行逐条对照见 E01 表格。
- **判据**：
  - 派单 E01 原文：「抽 **≥30 行**打开文件看行号是否指向该符号的声明/使用行（不是空行、不是注释、不是相邻符号）……凡一行只写「已实现」或**行号指向错误位置 → 阻断**。」
  - 对应原件义务与 id（逐条回原件，标题逐字）：334 = G-CAND-348「没有真实低频来源记录时，不显示空"其他来源"内容分组」；371 = G-CAND-385「窄屏下来源筛选按钮自动换行」；375 = G-CAND-389「窄屏下已选来源数量提示自动换行」；405 = G-CAND-422「提示容器Ease-out缓动；用户后发扩展为今后全项目新增动画统一150ms+Ease-out」；415 = G-CAND-432「通知区滚动至顶部/底部仍同向滚动时允许将边界滚动传递给主成果页面」；419 = G-CAND-436「新增画师通知区自定义滑块最短纵向32px」；427 = G-CAND-448「已有其他有效新增画师通知时，新增单条按原排序追加并以150ms Ease-out轻微淡入」。真实实现分别为 `OtherSourcesGroup.vue:9`、`ResultsSourceFilter.vue:78`、`ResultsSourceFilter.vue:66`、`NewArtistToasts.vue:257`、`NewArtistToasts.vue:207-214`、`NewArtistToasts.vue:161`、`NewArtistToasts.vue:271-275`。
  - 施工报告 §6 声称「已按实际文件重算并复验」与该 7 行事实不符。
- **复现命令**：

```bash
node D:/tmp/m5-check-loc.cjs        # 291 个带行号 loc，15 条注释/空行命中
node D:/tmp/m5-check-symbol.cjs     # 代码列注释提示词与所引区间比对，零命中 25 条（含中文散文噪声）
grep -n "^| 371 \|^| 375 \|^| 405 \|^| 415 \|^| 419 \|^| 427 \|^| 334 " artifacts/B04/m5-seq-table.md
awk 'NR>=76&&NR<=80{printf "%d: %s\n",NR,$0}' src/web/dashboard/ResultsSourceFilter.vue
```

- **影响 seq**：334、371、375、405、415、419、427（7 条）。功能均已落地，修复为改正 7 个行号，不需改产品代码。

### M5R-E02 · seq 450 与 423 的唯一引用断言不可判别「重启/重置」

- **现象**：
  - **450**：唯一引用 `results-kpi.spec.js:78-97`，在第二次改值后等 240ms 断言「不再高亮」。150ms 窗口下，「重启计时」结束于 `T2+150`、「不重启」结束于 `T1+150`，检查点 `T2+240` 晚于两者 → 两种实现都通过。原文「既有高亮窗口内连续更新只换值、不重启高亮」未被测到。
  - **423**：唯一 e2e 引用 `results-toasts.spec.js:155-181`，`timeout: 6000` 同时覆盖「5s 后到期」与「重置为 5s 后到期」；配套单测 `toast-timers.test.js:132-143` 标题写「失败态不重置生命期」，函数体只做 `pause('hover')/resume`，从未构造失败态。原文「失败文字维持至原剩余生命期结束，不自动恢复原文」中的「不重置」未被测到。
- **判据**：
  - 派单 E02 原文：「就必须有断言测到**该具体数值/位置**，不能只有「元素存在」」；E03 原文：「空转断言扫描……命中即逐条判阻断」。
  - 原件：seq 450 = G-CAND-471「同一卡片连续可信更新不重启尚未完成的 150ms 高亮……只换值、不重新启动高亮」；seq 423 = G-CAND-440「定位失败文字维持至原通知依既有剩余生命周期合法消失，不自动恢复原文」。
- **复现命令**：

```bash
awk 'NR>=78&&NR<=97{printf "%d: %s\n",NR,$0}' tests/e2e/dashboard/results-kpi.spec.js
awk 'NR>=132&&NR<=143{printf "%d: %s\n",NR,$0}' tests/unit/web/toast-timers.test.js
awk 'NR>=170&&NR<=181{printf "%d: %s\n",NR,$0}' tests/e2e/dashboard/results-toasts.spec.js
awk 'NR>=64&&NR<=85{printf "%d: %s\n",NR,$0}' src/web/dashboard/BatchKpiCards.vue   # 实现本身正确
```

- **影响 seq**：450、423（2 条）。实现本身正确（`BatchKpiCards.vue:74-80` 的 `continue`、`ResultsPage.vue:285-294` 失败路径不触计时器），缺的是可判别断言：450 应在「原窗口已过、重启窗口未过」的时点断言不闪；423 应在「原剩余生命期已过、重置生命期未过」的时点断言已消失（或给计时器加失败态单测）。

### M5R-E03 · 8 处零消费者公开面

- **现象**：
  - `src/web/dashboard/labels.js:331、345、346、347、352`：`RESULTS_BATCH_TITLE`、`RESULTS_GROUP_OPEN`、`RESULTS_GROUP_CLOSE`、`RESULTS_GROUP_SUMMARY`、`NEW_ARTIST_TOAST_HINT` 全仓 0 读者。
  - `tests/e2e/dashboard/_results-payload.js:7、13、64`：`NOW`、`OVERVIEW`、`buildPayload` 对外 0 消费者（仅文件内自用）。
- **判据**：
  - 第 4 项原文：「**不放无调用方的公开面**，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。」
  - 派单 E06 原文：「你自己再扫 `.vue` 与 `tests/` 下新导出的 `FIXTURE`/`__test__` 类，**零消费者即阻断**。」
  - `verify-readers` 只覆盖「返回值流的对象键」，不覆盖模块级标量导出，故 PASS 不代表本项成立。
- **复现命令**：

```bash
for s in RESULTS_BATCH_TITLE RESULTS_GROUP_OPEN RESULTS_GROUP_CLOSE RESULTS_GROUP_SUMMARY NEW_ARTIST_TOAST_HINT; do
  echo "$s $(grep -rn "$s" src tests --include=*.js --include=*.vue | grep -vc 'dashboard/labels.js:')"; done
grep -rn "\bOVERVIEW\b\|\bbuildPayload\b\|import .*NOW" tests/e2e --include=*.js | grep -v "_results-payload.js:"
```

- **影响 seq**：无功能影响；影响第 4 项判据（444/343/386 相关文案与夹具导出）。修复为删除导出或改文件内私有。

---

## 4. 观察项（不阻断、不计数）

- **O-01 · seq 352 引用错位但证据存在**：表内只引 `results-routes.test.js:55（同函数口径）`，该用例测的是成果页；画师列表的中段包含真实证据在 `tests/integration/identity/names.test.js:58`（`searchArtists(repo,'用名')` 命中「曾用名」）。建议改指该行。
- **O-02 · 区间首行为注释/空行的 15 处**：341、346、347、350、362（×2）、381、382、406、439、449、451、453、419、423。其中 14 处区间内部含实现代码，可接受；419（单行）、423（首行空行）已并入 M5R-E01。
- **O-03 · 报告 §4 的数字摘要与用例不符 3 处**（用例本身更强或等价，属报告笔误，不影响功能）：
  1. `m5-build.md:148` 写「620px 下纵排 3 行」，实际 `results-kpi.spec.js:41` 用 `420×900`；
  2. `m5-build.md:144` 写「`scrollTop < 220`」，全文件无 220 这一阈值（`grep -n "220" tests/e2e/dashboard/results-session.spec.js` 无输出）；实际断言是 `:51` `topArtist` 恒等恢复 + `:52` `scrollTop > 100`；
  3. `m5-build.md:142` 写「输入「画师 003」后分组 3 个」，实际 `results-search.spec.js:34` 输入 `'画师00'`，且 3 组来自 `routes.setDataset(makeDataset(3))`（客户端只发 q、不本地匹配）。
- **O-04 · 弱断言 4 处**：① seq 401「1—2 条高度收缩」未在 `results-toast-region.spec.js:69-79` 直接测（由 428 的 40/84/128 覆盖）；② seq 406「仅溢出时可见」只测了溢出态，未测 1—3 条时无轨道；③ seq 358「保留输入」只测 `sv-hidden` 增删，未断言 `input.value` 在隐藏/重现后不变（结构上由 `:value="ui.q"`＋`visibility:hidden` 保证）；④ seq 336/337 只断言详情数 2→1，未断言剩下的是未点击那条。
- **O-05 · 分隔线只验 1/2 条**：seq 431 只验第 2 单元左边框（第 3 单元未验）；seq 436 只验纵向位置，未验窄屏两条横线；seq 453 同。结构上 `+` 选择器必产生 2 条，属证据偏薄。
- **O-06 · 同一事实多点表示（第 5 项）**：
  - `PAGE_SIZE=20`（`results.js:9`）在 `ResultsPage.vue:97` `emptyData().pageSize` 重复一份且**零读者**（`grep -rn "\.pageSize" src/web` 无输出）；`_results-payload.js:9` 为测试替身，属必要复制。
  - KPI 顺序在 `results.js:123-127`（服务端）与 `BatchKpiCards.vue:29`（客户端 `KPI_ORDER`）各表一次；客户端按自己的常量重排，服务端序被丢弃。
  - 来源序在 `results.js:13-18`（JS rank）与 `results-routes.js:57`（SQL `CASE`）各表一次；两处当前一致（探针 `["Y","P","K","S"]`），但新增来源需同步改两处。
- **O-07 · 数据文件位置**：`pinyin-table.json` 放在 `src/server/` 下并以 `fs.readFileSync` 在模块顶层加载；建议后续移到显式 `data/` 目录以与代码分区，但当前不影响功能、体积与构建。
- **O-08 · 会话态双形态**：`store.js:26` `dashboardScroll.results` 初值为数字 `0`，保存后为 `{top, artistId}`；`ResultsPage.vue:166-171` 用 `typeof === 'number'` 分支兼容两种形态。首挂载时该分支可达，非死代码，但同一事实两种表示（第 5 项）。
- **O-09 · 报告/注释的措辞不一致**：`015_crawl_participation.sql:8` 写「唯一写者＝crawl/repository.js」，实际写入口是 `participation.js:7-15`（经 `repository` 展开合并）；`results-search.spec.js:16` 的 `refreshWith(page, overview)` 第二参数未被使用；`results-search.spec.js:39` 注释称「仍是同一载荷的 45 位总量」，紧接断言 `data-total='3'`；`results-artist-groups.spec.js:87` 标题写「D 先于 K/S」但 `OTHER_DATASET` 第 3 组无 D 来源。
- **O-10 · 客户端 `ui.page` 与服务端钳制后的 `data.page` 可短期不一致**：`ResultsPage.vue:218` 始终发送 `ui.page`；SUP-10 场景下服务端把 `page=3` 钳到 1、界面显示 1，但 `ui.page` 仍为 3，下一次后台刷新继续请求 3。当前用例（`results-paging.spec.js:36-53`）只验显示与载荷，未验会话值回写。不属本批 121 seq 明文义务，登记待 M6 或后续裁定。

---

## 5. 结论

- **候选**：FILES=344 / TOTAL_BYTES=2479507 / MANIFEST_SHA256=`f0bccec…d1cb50`，审核前后两次完全一致，与派单一致。
- **gate（自跑）**：`node --test` 859/858 pass/0 fail/1 skip；V1–V7、SCHEDULE、BATCH-TABLE B04（106/205/4）、ZERO-READER 819 全 PASS；代码扩展名 `>20000 B` count=0。
- **功能**：121 seq 全部有实现，未发现「未落地 / 判错 / 崩溃 / 不可达」；`in=121` 在功能层面成立。
- **阻断**：3 条——
  1. **M5R-E01**：seq 表 7 行代码位置指向错误（334/371/375/405/415/419/427）；
  2. **M5R-E02**：seq 450、423 的唯一引用断言不可判别「重启/重置」；
  3. **M5R-E03**：8 处零消费者公开面（`labels.js` 5 + `_results-payload.js` 3）。
- 三条均为「证据/结构」缺陷，**不改产品行为**：E01 改 7 个行号；E02 补可判别断言（实现本身正确）；E03 删 8 个导出。整改后回一审，候选一致方可二审。

FINAL: FAIL/3
