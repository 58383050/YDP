# B04 M5「S04 抓取成果内页」施工一审 r3（整改 r2 后全文重审）

- 审核对象：B04 M5，121 seq（331—431、436—455）＋ SUP-04/08/09/10。
- 判据：项目最高要求五项（原文见派单），五项须同时成立。
- 本轮性质：r2 结论 `FAIL/3`（B01/B02/B03），作者整改后**产新字节**，r2 判定作废；范围与 r1/r2 对等（全文）。
- 只读纪律：本轮未改 `src/`、`tests/`、`artifacts/B04/fill.json`、`ledger/`；临时脚本只写 `D:/tmp/`；未重构建 `dist/`（`src/web` 本轮零改动，e2e 复用 r2 构建产物）。

---

## 0. 候选核对（前后二次）

派单基线：

```
FILES=344 TOTAL_BYTES=2481854 MANIFEST_SHA256=acd3f4cf7ff4ed59045ef6b43d09b8be66683c9b8b12ba576d0908d15e8e729c
```

开工第一次与写报告前第二次，`node D:/tmp/hashtree.cjs` 输出完全一致：

```
$ node D:/tmp/hashtree.cjs
FILES=344 TOTAL_BYTES=2481854 MANIFEST_SHA256=acd3f4cf7ff4ed59045ef6b43d09b8be66683c9b8b12ba576d0908d15e8e729c
```

两次均与派单一致。改动范围核对（`find src tests -newermt "2026-11-14 01:00"`）只有三个文件：

```
src/server/crawl/results.js
src/server/crawl/results-routes.js
tests/integration/crawl/results-routes.test.js
```

`src/web` 无改动（`find src/web -newermt "2026-11-14 01:00"` 无输出），前端产物与 r2 构建一致。

---

## 1. A · r2 三条是否真关闭

### A-1 · M5R2-B01 · `createResultsRoutes` 去 `export` → **关闭**

```
$ grep -rn "createResultsRoutes" src tests
src/server/crawl/results-routes.js:17:function createResultsRoutes({ results }) {
src/server/crawl/results-routes.js:60:  return createResultsRoutes({

$ grep -rn "export function createResultsRoutes" src tests | wc -l
0
```

- 定义已降为文件内 `function`（无 `export`）；
- 同文件 `:60` 调用仍在，装配链 `createResultsServices`（`:33`）→ `createResultsRoutes`（`:60`）未断；
- 外部 import 为 0（全仓仅上述两行）。

**结论**：公开面已消除，调用未丢，B01 关闭。

### A-2 · M5R2-B02 · `PAGE_SIZE` 去 `export` → **关闭**

```
$ grep -rn "\bPAGE_SIZE\b" src tests
src/server/crawl/results.js:9:const PAGE_SIZE = 20;
src/server/crawl/results.js:76:        pageSize: PAGE_SIZE,
src/server/crawl/results.js:108:      const pageCount = Math.ceil(total / PAGE_SIZE);
src/server/crawl/results.js:113:      const slice = ids.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
src/server/crawl/results.js:120:        pageSize: PAGE_SIZE,
tests/e2e/dashboard/_results-payload.js:9:const PAGE_SIZE = 20;
tests/e2e/dashboard/_results-payload.js:71:  const pageCount = Math.ceil(total / PAGE_SIZE);
tests/e2e/dashboard/_results-payload.js:77:    pageSize: PAGE_SIZE,
tests/e2e/dashboard/_results-payload.js:82:    groups: dataset.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map(groupOf),

$ grep -rn "export const PAGE_SIZE" src tests | wc -l
0
```

- 四处使用全在 `results.js` 同文件；
- e2e 夹具的 `PAGE_SIZE` 仍是**自持字面量**，不是 import：

```
$ grep -n "^import\|require(" tests/e2e/dashboard/_results-payload.js
（无输出，exit=1）
```

- 夹具 `export` 只剩 `makeDataset`（`:24`）与 `installResultsRoutes`（`:88`），两者均有 spec 消费者。

**结论**：公开面已消除，20/页口径未变，e2e 未反向依赖 `src`，B02 关闭。

### A-3 · M5R2-B03 · 来源顺序唯一权威 → **关闭**

**唯一权威 grep**：

```
$ grep -rn "WHEN 'Y'" src
（无输出，exit=1）

$ grep -rn "REGISTERED_SOURCE_ORDER" src
src/server/crawl/results.js:13:const REGISTERED_SOURCE_ORDER = ['Y', 'P', 'D'];
src/server/crawl/results.js:16:  const index = REGISTERED_SOURCE_ORDER.indexOf(key);
src/server/crawl/results.js:17:  return index < 0 ? REGISTERED_SOURCE_ORDER.length : index;
src/server/crawl/results.js:70:      const candidates = sourceOptions ? sourceOptions() : REGISTERED_SOURCE_ORDER.map((key) => ({ key }));

$ grep -n "ORDER BY" src/server/crawl/results-routes.js
（无输出，exit=1）
```

`sourceRank` 定义一次（`results.js:15`），三处消费者：`:38`（组内来源）、`:55`（participated）、`:72`（筛选候选）。路由层只做「取哪些」：

```js
// results-routes.js:54-59
const sourceOptions = () => db
  .prepare(`SELECT source FROM source_adapter WHERE state = 'active'`)
  .all()
  .map((row) => ({ key: row.source }));
```

候选排序收敛到 `results.js:70-72`：

```js
const candidates = sourceOptions ? sourceOptions() : REGISTERED_SOURCE_ORDER.map((key) => ({ key }));
// 340：候选顺序的唯一权威＝sourceRank（登记序，未登记按来源键）；路由不再自带排序。
const available = candidates.slice().sort((a, b) => sourceRank(a.key) - sourceRank(b.key) || a.key.localeCompare(b.key));
```

**行为未变（实跑）**：

```
$ node --test tests/integration/crawl/results-routes.test.js
ℹ tests 6
ℹ pass 6
ℹ fail 0
```

现断言 `results-routes.test.js:128` 直接比精确序列：

```js
assert.deepEqual(or.sourceOptions.map((s) => s.key), ['Y', 'P', 'D'], '362/340：候选来源按登记顺序 Y→P→D');
```

该用例覆盖 DB 插入序为 `P/Y/D` 的场景（迁移 `009_platform.sql:67-71`），仍得到 `Y/P/D`，说明顺序只能来自 `sourceRank`。来源筛选区 e2e：

```
$ npx playwright test tests/e2e/dashboard/results-source-filter.spec.js --reporter=line
6 passed (5.3s)
```

**自造反例（本轮新增）**：注入 `sourceOptions` 返回 `S,P,Y,K`，空批次载荷仍为 `Y,P,K,S`：

```
$ node -e "…createResults({sourceOptions:()=>[{key:'S'},{key:'P'},{key:'Y'},{key:'K'}]})…"
empty batch sourceOptions = [{"key":"Y"},{"key":"P"},{"key":"K"},{"key":"S"}]
```

**红态证据**：`artifacts/B04/evidence/m5-r2-b03-red.txt`——去掉 `sourceRank` 排序后：

```
actual: [ 'P', 'Y', 'D' ],
expected: [ 'Y', 'P', 'D' ],
```

`P/Y/D` 正是 DB 无 `ORDER BY` 时的物理行序；还原后 6/6 绿。还原逐字节核对：

```
$ cmp D:/tmp/r2-results.js.bak src/server/crawl/results.js && echo IDENTICAL
IDENTICAL
fb898f03153c01953c9213ae94adc60af6b9943135a94ee99a944c2fbcca17ee  results.js（备份与现文件同哈希）
```

**同字面量但不同事实的三处**（保留，非重复表示）：

| 位置 | 用途 | 判 |
|---|---|---|
| `src/server/crawl/task-view.js:9` `SOURCE_KEYS` | 任务页每源进度行枚举 | 不同事实（任务页布局） |
| `src/web/dashboard/ResultsArtistGroups.vue:69` `MAIN_SOURCES` | 主源/其他源分区判定（342） | 不同事实（分类，非排序） |
| `src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY` | 异常优先展开顺序（292—295） | 不同事实（另一条规则） |

三者都不参与「筛选候选顺序」或「组内来源顺序」，收敛会把两条规则耦成一条。

**结论**：`src` 内 `WHEN 'Y'` 归零、`ORDER BY` 归零、登记顺序只剩 `results.js` 一处；行为未变且有红→绿反证。B03 关闭。

---

## 2. B · 整改是否引入新缺陷 / 是否靠改断言迁就实现

**对照基准说明**：派单指定的 `D:/tmp/b04-m5-review-r2.md` 实为 **r2 派单原文**（71 行，含五项与任务表），不含断言清单；断言对照以 r2 审核报告 `artifacts/B04/m5-fix-review-r2.md`（其中引用了 450/423 的断言原文）与现文件为准。

**改动范围**：只有三个文件（§0 的 `find` 输出），`src/web` 零改动。

**断言强度**：

| 检查 | 结果 | 判 |
|---|---|---|
| 断言数量是否减少 | `results-routes.test.js` 测试数仍 6；唯一改动是 `:128` 一条 `deepEqual` 由「先 `.sort()` 再比」改为「精确序列」，一条换一条 | 未减少 |
| 是否放宽为 `toBeTruthy` 之类 | 新断言是 `deepEqual([...], ['Y','P','D'], '362/340…')`，比旧断言更严（旧断言对顺序不敏感） | 未放宽 |
| 450/423 断言是否被动过 | `results-kpi.spec.js:114` 的 `toBeLessThan(200)`、`results-toasts.spec.js:218-223` 的 `toHaveCount(1, {timeout:500})` / `data-failed=1` / 文案 / `toHaveCount(0, {timeout:500})` 均在 | 未动 |
| 是否新增第二套实现 | 删掉 SQL `ORDER BY CASE`，改由 `sourceRank` 统一排序；无兼容层/覆写 | 无 |
| 是否新增零消费者公开面 | import 扫描：181 exports / **0** zero-importers（r2 为 183/2） | 无 |
| 是否新增不可达分支/回退 | 新代码只有 `candidates → sort`，无回退分支 | 无 |

**回归实跑**：

```
$ node --test
ℹ tests 859  ℹ pass 858  ℹ fail 0  ℹ skipped 1  ℹ duration_ms 11469.276

$ npx playwright test --reporter=line
209 passed (1.1m)
```

**结论**：整改未引入新缺陷，未靠改断言迁就实现；唯一断言改动是加强。B 段无阻断。

---

## 3. C · 全文复判

### C-1 · `in=121` 是否仍成立（自造反例 ≥15，含 331—340、436—455 三卡族）

**seq 表机检**（表已随断言行下移重新生成）：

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

7 个 r1 原错行仍指向真实实现（本轮重新打印）：

| seq | 现指针 | 该行内容 |
|---|---|---|
| 334 | `OtherSourcesGroup.vue:9` | `v-if="items.length > 0"` |
| 371 | `ResultsSourceFilter.vue:78` | `flex-wrap: wrap; /* 371… */` |
| 375 | `ResultsSourceFilter.vue:66` | `flex-wrap: wrap; /* 375… */` |
| 405 | `NewArtistToasts.vue:255-258` | `.nat-enter-active/.nat-leave-active { transition: … ease-out; }` |
| 415 | `NewArtistToasts.vue:207-214` | `.nat__list { … }`（`:211` 注释「不设 overscroll-behavior: contain」） |
| 419 | `NewArtistToasts.vue:161`；`tokens.json:71` | `Math.min(…toastThumbMinPx…)`；`"toastThumbMinPx": 32` |
| 427 | `NewArtistToasts.vue:271-275` | `.toast-enter-active` / `.toast-enter` |

**18 条自造反例**（331—340 全部；436—455 取 431/436/450）：

| seq | 义务要点 | 本轮证据 | 判 |
|---|---|---|---|
| 331 | 不硬编码仅 Y/P/D | 探针 `source order ["Y","P","K","S"]`；artist-groups `:72` 实跑通过 | 成立 |
| 332 | 低频进「其他来源」组 | 同用例断言 K/S 落在 `other-sources` 内 | 成立 |
| 333 | 有低频默认收起 | 同用例断言 `data-open="0"`、body 隐藏 | 成立 |
| 334 | 无低频不渲染空组 | 同用例断言 `other-sources` count=0 | 成立 |
| 335 | 逐源纵向一行一个 | `:87` 断言两行同 x、后行 y≥前行底 | 成立 |
| 336 | 多详情可同时展开 | `:102` 断言 detail count=2 | 成立 |
| 337 | 再点仅收自身 | 同用例再点第 0 行 → count=1 | 成立 |
| 338 | 子详情不跨画师继承 | 同用例换画师 → detail count=0 | 成立 |
| 339 | 父组开合跨画师继承 | `:119` 断言甲开→乙开、点乙→甲关 | 成立 |
| 340 | 登记稳定顺序 | 探针 `["Y","P","K","S"]`；`:87` 断言 D 先于 K/S | 成立 |
| 341 | 批次总览三卡口径 | 探针 `kpi order`；集成 `:39-43`（6/6） | 成立 |
| 347 | 只列真实参与，零新增保留 | 集成 `:36-37、:51-52`（6/6） | 成立 |
| 361 | 多词 AND 跨字段 | 集成 `:94-97`（6/6） | 成立 |
| 362/364/365 | 候选仅已验收；OR；与文本 AND | 集成 `:119-128`（6/6，含精确顺序）；source-filter e2e 6/6 | 成立 |
| 431 | 三卡等宽 1:1:1 零间距 | `results-kpi.spec.js:33-37`，8 passed | 成立 |
| 436 | 窄屏纵向三行 | `:43-49`，8 passed | 成立 |
| 450 | 窗口内连续更新不重启 | `:78-114`；`toBeLessThan(200)` 仍在；8 passed | 成立 |
| SUP-04/10 | 20/页、末页剩余、直达、越界钳制 | 探针 `p3/over/zero/abc`；集成 `SUP-04/SUP-10` 通过 | 成立 |

探针本轮重跑（与 r2 一致）：

```
$ node D:/tmp/m5-probe-results.mjs
p1 { total: 45, pageCount: 3, n: 20, page: 1 }
p3 { n: 5, first: '画师041', last: '画师045', page: 3 }
over { page: 3, n: 5 }
zero { page: 1 }
abc { page: 1 }
unknown summary {"newPages":null,"completeWorks":null,"partialWorks":null} sources [...null]
real zero partial {"newPages":5,"completeWorks":1,"partialWorks":0}
kpi order ["newPages","completeWorks","partialWorks"]
verifiedAt 1700000000000
source order ["Y","P","K","S"]
participated order ["Y","P","S","K"]
```

本轮实跑：

```
$ npx playwright test tests/e2e/dashboard/results-artist-groups.spec.js --reporter=line
10 passed (7.1s)
$ npx playwright test tests/e2e/dashboard/results-kpi.spec.js --reporter=line
8 passed (6.5s)
$ npx playwright test tests/e2e/dashboard/results-source-filter.spec.js --reporter=line
6 passed (5.3s)
$ npx playwright test --reporter=line
209 passed (1.1m)
```

**结论**：121 行全部 `in`，无「未落地 / 实测判错 / 崩溃不可达」；`in=121` 成立。

### C-2 · 空转断言扫描

```
$ grep -rn "test\.skip\|\.skip(\|todo(" tests --include=*.js
tests/unit/platform/port-qualification.test.js:208:    t.skip();

$ grep -rn "|| true" tests --include=*.js
（无输出）

$ grep -rn -B2 "expect(" tests/e2e/dashboard/results-*.spec.js tests/integration/crawl/results-routes.test.js | grep "if ("
（无输出）
```

- 唯一 `skip` 在 M3/M4 既有文件，不在 M5；
- 无 `if`/`?:`/短路包裹的 `expect`；
- 无守卫导致真实数据下不执行的断言；
- 450/423 的断言仍为具体数值/时长（§B）。

**结论**：无空转断言。

### C-3 · 未知不得写成 0

- 服务端：探针 `unknown summary {...null}`、`sources [...null]`；真实 0 保留 `"partialWorks":0`。
- 客户端：`KpiCard.vue:25-26` `if (this.kpi.value == null) return RESULTS_UNKNOWN;`；`format.js:7-13` `value == null → null`，仅 `Number.isFinite` 才输出。
- 结果：未知 →「未知/待核实」且不附单位；真实 0 → `0 个`。**成立**。

### C-4 · 无消费者公开面（模块级 `export` 也扫）

按 import 语句全量扫描（不是按名字文本，避免注释/同名局部量假命中）：

```
$ node D:/tmp/m5-r2-importscan.cjs
targets = 50 exports = 181 zero-importers = 0
test-only = 19
（foldText / matchesTerm / createTaskRoutes 等有测试消费者，非零消费者）
```

- r2 的 2 处（`createResultsRoutes`、`PAGE_SIZE`）已归零；
- 无新增零消费者导出（export 数 183→181，恰好是两条去 `export`）；
- `.vue` 侧仍只有 `export default`；
- `verify-readers` PASS keys=816（r2 为 819）：差额 3 是 `createResultsRoutes` 的返回对象键 `method/path/handler`——该校验器只跟踪 **exported** 函数返回值流，去 `export` 后这 3 个键不再计入，不是覆盖丢失。

### C-5 · 20 KB

```
$ powershell: 12 个代码扩展名（.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）
code_files=327 code_over20000=0
all_over20000=1
266981 D:\program files\tools\codeg-YDP\src\server\pinyin-table.json
```

`pinyin-table.json` 的判定依据：

1. 扩展名 `.json` 不在钩子的 12 个代码扩展名内，`pre-commit` 不会拦；
2. 它是**只读数据字典**（字→空格分隔读音，`search-match.js:10` `JSON.parse(fs.readFileSync(...))`），无逻辑分支；
3. 按功能拆分只会把一张查表拆成多份并增加 I/O 与一致性成本，不改善修改空间；
4. 20 KB 规则的目的是代码可维护性，不适用于数据体量。

**结论**：代码文件 count=0；数据表豁免理由成立。

---

## 4. D · O-06 / O-08 / O-10 最终结论

### O-06 · 最终：**不阻断**（B03 已关闭，剩余两个子项为惰性复制）

1. **`PAGE_SIZE=20` 三处**（`results.js:9`、`ResultsPage.vue:97`、`_results-payload.js:9`）：
   - `results.js:9` 是唯一**计算权威**（pageCount/slice 四处使用）；
   - `ResultsPage.vue:97` 的 `emptyData().pageSize` 零读者、请求不携带、首响应即被 `this.data` 覆盖；
   - `_results-payload.js:9` 是 e2e 拦截替身，按设计零 import 产品代码。
   - **为什么不伤害修改空间**：改每页条数只需改 `results.js:9` 一处；客户端死字段改不改都不产生第二套分页行为；夹具是固定载荷替身，契约变更时随契约改一次，不与产品实现形成双权威。建议顺手删死字段（O-06a），但不阻断。

2. **KPI 顺序三处**（`results.js:125-129`、`BatchKpiCards.vue:29`、`labels.js:238-242`）：
   - 唯一被读取为顺序的是 `BatchKpiCards.vue:29` `KPI_ORDER`（`:45` `KPI_ORDER.map`）；
   - `KPI_LABELS` 是名称/单位映射，键序无人读取（`grep "Object.keys(KPI_LABELS)"` 无输出）；
   - 服务端 `kpis` 数组被客户端按 key 建 Map（`:43-44`）后丢弃顺序。
   - **为什么不伤害修改空间**：改展示顺序只改 `KPI_ORDER` 一行；改名称/单位只改 `KPI_LABELS`；两件事不交叉。注释「KPI_LABELS 唯一表示顺序」与代码不符，属措辞（O-06b），不阻断。

3. **来源登记顺序**：已由 B03 收敛为 `sourceRank` 一处，**阻断解除**。

### O-08 · 最终：**不阻断**

`store.js:26` `dashboardScroll.results` 初值 `0`、保存后 `{top, artistId}`；`ResultsPage.vue:169` 的 `typeof === 'number'` 分支只在**首次保存前**可达（共享默认值），不是历史兼容层，也不是死分支。写入点 `ResultsPage.vue:176` 恒写对象。

**为什么不伤害修改空间**：读取/写入是同一组件的相邻两个方法（`readScrollState`/`saveScroll`），形状变更是一次同文件局部修改；数字形态只是四页共享 map 的初值，不构成第二套滚动规则。可把默认值改 `null` 并删分支（清理项），但不阻断。

### O-10 · 最终：**不阻断**

`ui.page` 是「请求页」，`data.page` 是「生效页」，两个事实；钳制只在服务端 `results.js:110-112` 一处实现，客户端不复制。`results-paging.spec.js:41-46` 显式断言「批次缩小后客户端仍带 page=3、服务端钳到 1、界面显示第 1 页且无页号条」。

**为什么不伤害修改空间**：改钳制规则只改 `results.js` 一处；客户端不持有第二套钳制逻辑，`ui.page` 也不用于渲染（页号高亮用 `data.page`）。本批 121 seq 无「回写会话页」义务，留 M6/后续裁定，不阻断。

---

## 5. E · 五项逐条表态 + 自跑 gate

### 五项

| 项 | 表态 | 依据 |
|---|---|---|
| 1 功能完整 | **成立** | 121 seq 仍 `in=121`；302 loc `issues=0`、154 注记 `zero-token-hit=0`；`node --test` 858/0；e2e 209 passed；来源顺序行为未变（集成 6/6 + 精确序断言 + 红→绿反证） |
| 2 模块化 | **成立** | 代码扩展名 `>20000` count=0；未新增文件/跨层依赖；`createResultsRoutes`/`PAGE_SIZE` 降为文件私有后仍同文件单向调用；e2e 夹具零 import 产品代码 |
| 3 禁止补丁套补丁 | **成立** | B03 删掉 SQL `ORDER BY CASE`，不是加注释/覆盖层；`src` 内 `WHEN 'Y'` 归零，顺序只剩 `sourceRank` 一处；B01/B02 是去 `export`，不是转出别名 |
| 4 禁止给不存在的东西加判定 | **成立** | 零消费者导出 2→0；未新增公开面/校验分支/不可达回退；`verify-readers` PASS（keys=816，差额为去 export 的 3 个路由对象键，非覆盖丢失） |
| 5 良好修改空间 | **成立** | 登记顺序这一事实只剩 `REGISTERED_SOURCE_ORDER` 一处；改顺序一行；三处同字面量分属任务页枚举/主源分类/异常优先，是不同事实，未耦合 |

### 自跑 gate

```
$ node --test
ℹ tests 859
ℹ suites 0
ℹ pass 858
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 11469.276

$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B04
统计：已实现 106 / 未实现 205 / 待依赖 4
PASS BATCH-TABLE B04

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=816

$ node D:/tmp/hashtree.cjs
FILES=344 TOTAL_BYTES=2481854 MANIFEST_SHA256=acd3f4cf7ff4ed59045ef6b43d09b8be66683c9b8b12ba576d0908d15e8e729c
```

体积（派单命令）：

```
code_files=327 code_over20000=0
all_over20000=1
266981 D:\program files\tools\codeg-YDP\src\server\pinyin-table.json
```

---

## 6. 阻断清单

**0 条。**

- M5R2-B01 关闭（`export function createResultsRoutes` 0，`:60` 调用在）；
- M5R2-B02 关闭（`export const PAGE_SIZE` 0，四处使用在，e2e 零 import）；
- M5R2-B03 关闭（`WHEN 'Y'` 0、`ORDER BY` 0、`REGISTERED_SOURCE_ORDER`/`sourceRank` 各一处定义，行为由集成 6/6 与精确序断言钉住，红→绿反证成立）。

---

## 7. 观察项（不阻断、不计数）

- **O-01 · seq 352 指针不精确**（沿用）：表内只引 `results-routes.test.js:55`，真实证据在 `tests/integration/identity/names.test.js:58`。建议改指。
- **O-03 · `m5-build.md` 数字摘要与用例不符 3 处**（沿用，未整改）：620px vs 实际 420×900；`scrollTop < 220` 无此阈值；「画师 003」vs 实际 `'画师00'`。
- **O-04 · 弱断言 4 处**（沿用）：401 高度收缩未直测、406 只测溢出态、358 未断言输入值保留、336/337 未断言剩下的是未点击那条。
- **O-05 · 分隔线只验 1/2 条**（沿用）：431/436/453 的结构性「必有 2 条」未逐条断言。
- **O-06a · `ResultsPage.vue:97` `pageSize: 20` 零读者**（沿用）：`emptyData()` 死字段；建议删字段或在注释说明其为载荷形状占位。
- **O-06b · KPI 顺序注释过强**（沿用）：`BatchKpiCards.vue:28` 称「KPI_LABELS 唯一表示顺序」，实际由 `:29 KPI_ORDER` 驱动；建议改注释或改为从 `Object.keys(KPI_LABELS)` 取序。
- **O-07 · `pinyin-table.json` 位置**（沿用）：数据文件放在 `src/server/`，建议后续移 `data/`；不影响功能/体积/构建。
- **O-08 · 会话态双形态**（沿用）：初值数字、终值对象；数字分支只在首次保存前可达，非死代码。可改默认 `null` 并删分支。
- **O-09 · 措辞不一致**（沿用）：`015_crawl_participation.sql:8` 写者描述、`results-search.spec.js:16` 未用参数、`:39` 注释与断言、`results-artist-groups.spec.js:87` 标题「D 先于 K/S」与实际数据集。
- **O-10 · `ui.page` 不回写钳制值**（沿用）：已被 `results-paging.spec.js:41-46` 显式断言，非遗漏；留 M6/后续裁定。
- **O-11 · 红态证据文件自相矛盾**（沿用）：`m5-r1-e02-before.txt` 第 13 行 242.7ms、第 54 行汇总与整改报告写 247.1ms；均 >200ms，不影响结论。
- **O-12 · 450 新用例的实现耦合**（沿用）：`results-kpi.spec.js:85、101、104` 用 `__vue__` 直接给 `kpis` prop 赋值；窗口段绕过「载荷→父组件→prop」链路，但 `:117-120` 用真实链路补了「只变 completeWorks 的那张卡闪」。建议后续用 fixture 改值触发窗口。
- **O-13 · 旧 423 子句仍在且不可判别**（沿用）：`results-toasts.spec.js:179` 的 `toHaveCount(0, { timeout: 6000 })` 仍覆盖「重置/不重置」两种实现；新用例 `:196` 已可判别，seq 表同时引 `:196` 与 `:155`。建议只引 `:196`。
- **O-14 · 未登记来源的次序在头/体两处不一致**（新）：`results.js:55` 的 `participated` 只按 `sourceRank` 排，缺 `:38/:72` 的字母序 tie-break。自造反例：参与输入 `S,K,P,Y` → `participated ["Y","P","S","K"]`，而 `sources ["Y","P","K","S"]`；画师组头部 `ResultsArtistGroups.vue:26` 显示前者、展开后的来源行显示后者。seq 343 只要求「实际来源提示」、未锁其顺序，故不阻断；建议 `:55` 补同一 tie-break 或抽公共比较器。
- **O-15 · 排序比较器两处内联 + 冗余 `slice()`**（新）：`results.js:38` 与 `:72` 各写一份「`sourceRank` + `localeCompare`」比较器（后者对象键、前者字符串），改 tie-break 需改两行；`:72` 的 `candidates.slice()` 对每次新建的 `candidates` 是冗余防御复制。二者均不构成公开面/第二权威/不可达分支，不阻断；建议抽 `compareSources(a,b)` 并在 `:38/:55/:72` 共用，去掉 `slice()`。另注：`localeCompare` 与旧 SQL 的二进制排序在非 ASCII/大小写混合键上可能不同，当前登记键为 ASCII 大写（Y/P/D），无行为变化。

---

## 8. 结论

- **候选**：`FILES=344 / TOTAL_BYTES=2481854 / MANIFEST_SHA256=acd3f4cf…729c`，审核前后两次一致，与派单一致。
- **A**：B01/B02/B03 均真关闭——两个 `export` 归零且调用/使用未丢；来源顺序只剩 `sourceRank` 一处，路由不再排序，精确序断言 + 红→绿反证 + 集成 6/6 + e2e 6/6 证明行为未变。
- **B**：整改未引入新缺陷，未靠改断言迁就实现；唯一断言改动是加强（顺序不敏感 → 精确序），450/423 断言未动。
- **C**：`in=121` 成立；无空转断言；未知不写 0；零消费者导出 0；代码 20 KB count=0，`pinyin-table.json` 为数据表有明确豁免依据。
- **D**：O-06（PAGE_SIZE/KPI 顺序子项）**不阻断**、O-08 **不阻断**、O-10 **不阻断**，均给出「修改空间不受损」的具体理由；来源顺序子项已由 B03 关闭。
- **E**：五项全部成立；五支 gate 全 PASS（`node --test` 858/0、四校验器 PASS、体积 count=0）。
- **阻断**：0 条。

FINAL: PASS/0
