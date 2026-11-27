# B04 M5 施工一审 r2 FAIL/3 整改 r2

> 判据 = 项目最高要求（五项原文照抄，缺一不可）：
> 1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
> 2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`pre-commit` `LIMIT=20000`，代码扩展名）。超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
> 3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
> 4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
> 5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
>
> 每项改法须自证不违反第 2—5 项，报告末尾逐条表态。

整改对象：一审 `artifacts/B04/m5-fix-review-r2.md`（FAIL/3）。只做 B01/B02/B03 三条；r1 的 E01/E02/E03 已判真关闭，本轮**未触碰**。

## 0. 候选

| 时点 | FILES | TOTAL_BYTES | MANIFEST_SHA256 |
|---|---|---|---|
| 整改前（派单给定，一审两次复核一致） | 344 | 2481740 | `33207cbc42199f5772ff54d75253d5663d3af53e39cd39430941edc5ec4d9466` |
| 整改后 | 344 | 2481854 | `acd3f4cf7ff4ed59045ef6b43d09b8be66683c9b8b12ba576d0908d15e8e729c` |

文件数不变（无新增/删除）；`+114 B` 全部来自下列三个文件的改动，无第四个文件被动到：

| 文件 | 现值 | 本轮改动 |
|---|---|---|
| `src/server/crawl/results.js` | 6559 B | `:9` 去 `export`；`:71-72` 候选排序交给 `sourceRank` |
| `src/server/crawl/results-routes.js` | 2790 B | `:17` 去 `export`；`:54-59` 去掉 `ORDER BY CASE` |
| `tests/integration/crawl/results-routes.test.js` | 9489 B | `:126-128` 顺序断言由「排序后比较」改为「精确顺序」 |

复跑命令 `node D:/tmp/hashtree.cjs`；B03 反证期间对 `results.js` 做过一次临时注入，**已整文件还原**，还原后候选 sha 与注入前一致（`acd3f4cf…729c`，见 §3.5、`evidence/m5-r2-loc.txt`）。

---

## 1. B01 · `createResultsRoutes` 是无外部调用方的 `export`

### 1.1 整改前（`artifacts/B04/evidence/m5-r2-before.txt`）

```
=== BEFORE: createResultsRoutes ===
src/server/crawl/results-routes.js:17:export function createResultsRoutes({ results }) {
src/server/crawl/results-routes.js:61:  return createResultsRoutes({
```

`src`／`tests` 全域只有同文件两处：定义与同文件唯一调用，零外部 import。

### 1.2 改法

`src/server/crawl/results-routes.js:17`

```diff
-export function createResultsRoutes({ results }) {
+function createResultsRoutes({ results }) {
```

只去掉 `export`，函数体与唯一调用点（现 `:60`）不动——不是删除函数、不是新增第二份实现。

### 1.3 整改后（`artifacts/B04/evidence/m5-r2-after.txt`）

```
=== AFTER: createResultsRoutes（export 0，调用仍在）===
src/server/crawl/results-routes.js:17:function createResultsRoutes({ results }) {
src/server/crawl/results-routes.js:60:  return createResultsRoutes({
```

`grep -rn "createResultsRoutes" src tests` 命中 2 处，均在 `results-routes.js` 内；`verify-readers.mjs` 未把它列为公开面（它从未被外部引用）。

### 1.4 回归

`node --test tests/integration/crawl/results-routes.test.js` → 6/6 pass（§3.7）；`createResultsRoutes` 仍在 `createTaskServices` 装配链上被调用，端点行为不变（`tests/integration/crawl/task-routes.test.js` 同批 78/78 全绿）。

---

## 2. B02 · `PAGE_SIZE` 是无外部消费者的 `export`

### 2.1 整改前

```
=== BEFORE: PAGE_SIZE ===
src/server/crawl/results.js:9:export const PAGE_SIZE = 20;
src/server/crawl/results.js:74:        pageSize: PAGE_SIZE,
src/server/crawl/results.js:106:      const pageCount = Math.ceil(total / PAGE_SIZE);
src/server/crawl/results.js:111:      const slice = ids.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
src/server/crawl/results.js:118:        pageSize: PAGE_SIZE,
tests/e2e/dashboard/_results-payload.js:9:const PAGE_SIZE = 20;
```

四个使用点全在同文件；e2e 夹具的 `PAGE_SIZE` 是**同值字面量**、不 import 产品代码。

### 2.2 改法

`src/server/crawl/results.js:9`

```diff
-export const PAGE_SIZE = 20;
+const PAGE_SIZE = 20;
```

**没有**让夹具 import 产品代码（派单明令禁止）：夹具保持自持常量，作为「固定载荷」的独立事实，避免 e2e 夹具依赖 `src` 而把测试耦合进实现。

### 2.3 整改后

```
=== AFTER: PAGE_SIZE（export 0，四处使用仍在）===
src/server/crawl/results.js:9:const PAGE_SIZE = 20;
src/server/crawl/results.js:76:        pageSize: PAGE_SIZE,
src/server/crawl/results.js:108:      const pageCount = Math.ceil(total / PAGE_SIZE);
src/server/crawl/results.js:113:      const slice = ids.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
src/server/crawl/results.js:120:        pageSize: PAGE_SIZE,
tests/e2e/dashboard/_results-payload.js:9:const PAGE_SIZE = 20;
```

`grep -n "^import\|require(" tests/e2e/dashboard/_results-payload.js` 无输出（夹具零 import）；其 `export` 只剩 `makeDataset`（`:24`）与 `installResultsRoutes`（`:88`），两者均有 spec 消费者。

### 2.4 回归

20/页口径的唯一断言组 `SUP-04/SUP-10 先筛后分页` 保持绿（§3.7）；e2e `results-pagination` 相关 209 passed（§5.5）。

---

## 3. B03 · 来源登记顺序存在两处活实现

### 3.1 整改前（两处都实际决定顺序）

- 位置 A：`src/server/crawl/results.js:13-18` `REGISTERED_SOURCE_ORDER = ['Y','P','D']` ＋ `sourceRank`，在 `:38`（组内 sources）与 `:55`（participated）决定界面顺序；
- 位置 B：`src/server/crawl/results-routes.js:57`

```
ORDER BY CASE source WHEN 'Y' THEN 0 WHEN 'P' THEN 1 WHEN 'D' THEN 2 ELSE 3 END, source
```

`sourceOptions` 原样下发，客户端不重排 → 筛选候选列表的先后由 SQL 决定，与 A 并列成为第二套定义。

### 3.2 改法（择派单建议的第一种，收敛到 A）

`src/server/crawl/results.js:70-72`

```js
      const candidates = sourceOptions ? sourceOptions() : REGISTERED_SOURCE_ORDER.map((key) => ({ key }));
      // 340：候选顺序的唯一权威＝sourceRank（登记序，未登记按来源键）；路由不再自带排序。
      const available = candidates.slice().sort((a, b) => sourceRank(a.key) - sourceRank(b.key) || a.key.localeCompare(b.key));
```

`src/server/crawl/results-routes.js:54-59`（`ORDER BY CASE …` 整行删除，SQL 只做「取哪些」不做「按什么排」）

```js
  // 362：候选来源＝正式接入且已验收（source_adapter.state='active'）；未验收来源不入候选。
  const sourceOptions = () => db
    .prepare(
      `SELECT source FROM source_adapter WHERE state = 'active'`,
    )
    .all()
    .map((row) => ({ key: row.source }));
```

### 3.3 唯一权威

**`src/server/crawl/results.js:15` `sourceRank`（配 `:13` `REGISTERED_SOURCE_ORDER`）是「来源登记顺序」的唯一权威**，三处消费者：`:38` 组内来源、`:55` 参与来源、`:72` 筛选候选。路由层不再表达任何顺序。

### 3.4 整改后（`grep -rn "WHEN 'Y'\|'Y','P'\|sourceRank" src`）

```
=== AFTER: 来源先后定义 ===
src/server/crawl/results.js:13:const REGISTERED_SOURCE_ORDER = ['Y', 'P', 'D'];
src/server/crawl/results.js:15:function sourceRank(key) {
src/server/crawl/results.js:38:      .sort((a, b) => sourceRank(a) - sourceRank(b) || String(a).localeCompare(String(b)))
src/server/crawl/results.js:55:      participated: [...participated].sort((a, b) => sourceRank(a) - sourceRank(b)),
src/server/crawl/results.js:71:      // 340：候选顺序的唯一权威＝sourceRank（登记序，未登记按来源键）；路由不再自带排序。
src/server/crawl/results.js:72:      const available = candidates.slice().sort((a, b) => sourceRank(a.key) - sourceRank(b.key) || a.key.localeCompare(b.key));
```

`src` 内 `WHEN 'Y'` 命中 **0**；来源顺序只剩 `results.js` 一处。

派单指定命令的原样输出（`grep -rn "WHEN 'Y'\|'Y','P'\|sourceRank" src`，追加于 `evidence/m5-r2-after.txt` 末段）：

```
src/server/crawl/results.js:15:function sourceRank(key) {
src/server/crawl/results.js:38:      .sort((a, b) => sourceRank(a) - sourceRank(b) || String(a).localeCompare(String(b)))
src/server/crawl/results.js:55:      participated: [...participated].sort((a, b) => sourceRank(a) - sourceRank(b)),
src/server/crawl/results.js:71:      // 340：候选顺序的唯一权威＝sourceRank（登记序，未登记按来源键）；路由不再自带排序。
src/server/crawl/results.js:72:      const available = candidates.slice().sort((a, b) => sourceRank(a.key) - sourceRank(b.key) || a.key.localeCompare(b.key));
```

同字面量但**不是**本规则实现的三处（保留，非重复表示，列明供审核判断）：`src/server/crawl/task-view.js:9` `SOURCE_KEYS`（任务页每源进度行枚举）、`src/web/dashboard/ResultsArtistGroups.vue:69` `MAIN_SOURCES`（主源/其他源分区判定）、`src/web/dashboard/task-state.js:8` `SOURCE_PRIORITY`（Y>P>D 异常优先展开顺序，属 292—295 的另一条规则）。三者都不参与「筛选候选顺序」，且分属 web 层与任务页，收敛会把两条规则耦成一条。

### 3.5 反证：唯一权威被移除时断言必须变红（`evidence/m5-r2-b03-red.txt`）

```
[2] 注入缺陷：const available = candidates;（去掉 sourceRank 排序）
injected
[3] 红态输出
✖ 362/364/365 来源多选 OR × 文本 AND：任一选中来源参与即保留，文本条件仍须满足 (30.3423ms)
ℹ pass 5
ℹ fail 1
    actual: [ 'P', 'Y', 'D' ],
    expected: [ 'Y', 'P', 'D' ],
[4] 还原
restored identical
[5] 绿态输出
ℹ pass 6
ℹ fail 0
```

`actual: ['P','Y','D']` 正是 DB 无 `ORDER BY` 时的物理行序（`node D:/tmp/m5-r2-db-order.mjs` → `db order without ORDER BY = ["P","Y","D"]`），说明现在 API 的 `Y→P→D` **只能**来自 `sourceRank`；把排序删掉即立刻退回 DB 序并被抓红。

### 3.6 回归是**增强**，不是削弱

`tests/integration/crawl/results-routes.test.js:126-128`

```diff
-  assert.deepEqual(or.sourceOptions.map((s) => s.key).sort(), ['D', 'P', 'Y']);
+  // 顺序也由 results.js 的 sourceRank 唯一决定（DB 无 ORDER BY，插入序为 P/Y/D）。
+  assert.deepEqual(or.sourceOptions.map((s) => s.key), ['Y', 'P', 'D'], '362/340：候选来源按登记顺序 Y→P→D');
```

原断言先 `.sort()` 再比，**对顺序不敏感**（旧的两套实现任一生效都通过）；新断言直接比精确序列，才真正钉住唯一权威。旧断言若保留，3.5 的红态根本不会出现。断言强度只升不降，未删除任何其他断言。

### 3.7 相关回归实跑

| 命令 | 结果 |
|---|---|
| `node --test tests/integration/crawl/results-routes.test.js` | 6 pass / 0 fail（含 `362/364/365` 与 `SUP-04/SUP-10 先筛后分页`） |
| `node --test "tests/integration/crawl/*.test.js"` | 78 pass / 0 fail |
| `npx playwright test tests/e2e/dashboard/results-source-filter.spec.js` | 6 passed（366/376、367/373、368、374/369/370、371/375/372、377） |

---

## 4. 证据表指针随动（B03 断言行增加的连带）

`:126` 一条断言变三行，其后用例整体下移 1 行：`m5-seq-table.md` seq 383 的测试指针 `results-routes.test.js:158` → `:159`，生成器 `artifacts/B04/gen-m5-seq-table.py` 同步改后重生成。

```
rows parsed = 121
loc with line numbers = 302
issues = 0
status = {"in":121}
duplicate seq = []
loc-with-note checked = 154  zero-token-hit = 0
```

（`evidence/m5-r2-loc.txt`；脚本 `D:/tmp/m5-check-loc.cjs`、`D:/tmp/m5-check-symbol.cjs`）

---

## 5. gate 实际输出（`artifacts/B04/evidence/m5-r2-gate.txt`）

### 5.1 `node --test`

```
ℹ tests 859
ℹ suites 0
ℹ pass 858
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 11527.0184
```

如实记录一次波动：整改后**首跑**有 1 例失败 `tests/integration/platform/accounts.test.js:28` `waitFor timeout`（`loginAndWait`，3250 ms 超时），与本轮三个改动文件无关（平台账号面）。单文件复跑 6/6 pass，其后两次全量复跑均 858/0。属既有偶发（并行负载下的 `waitFor` 竞速），未改任何测试以迁就。

### 5.2 四支校验器

```
=== verify-batch-plan ===
PASS V1–V7
=== verify-schedule ===
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
=== verify-batch-table B04 ===
统计：已实现 106 / 未实现 205 / 待依赖 4
PASS BATCH-TABLE B04
=== verify-readers ===
PASS ZERO-READER keys=816
```

### 5.3 单文件体积（代码扩展名）

```
=== size scan (code extensions only) ===
code_files=327
code_over20000=0
```

### 5.4 `npm run build`

```
✓ 579 modules transformed.
../../dist/web/index.html                   0.44 kB │ gzip:  0.32 kB
../../dist/web/assets/index-CsnZyZ29.css  752.35 kB │ gzip: 91.16 kB
../../dist/web/assets/index-C3CYPRfT.js   296.64 kB │ gzip: 89.69 kB
✓ built in 13.91s
```

资源哈希与整改前一致（`index-C3CYPRfT.js`）——B01/B02/B03 都是服务端/测试面改动，前端产物字节未变。

### 5.5 `npx playwright test`

```
  209 passed (1.1m)
```

### 5.6 来源筛选专项

```
  ok 1 … 366/376 首次进入默认「全部来源」…
  ok 2 … 367/373 具体来源与「全部」互斥…
  ok 3 … 368 取消最后一个具体来源后自动回到「全部来源」
  ok 4 … 374/369/370 计数在标题右侧…
  ok 5 … 371/375/372 窄屏来源按钮与计数自动换行…
  ok 6 … 377 不显示匹配画师数量或「匹配数/参与总数」提示
  6 passed (5.3s)
```

---

## 6. 五项逐条表态（每项改法自证）

| 项 | 结论 | 自证 |
|---|---|---|
| 1 功能完整 | **成立** | 三条都是「收窄公开面／收敛权威」的等价重构：121 seq 仍 `in=121`，`loc issues=0`、`zero-token-hit=0`；来源顺序行为不变（API 仍 `Y→P→D`，e2e 来源筛选 6/6、集成 78/78、全量 858/0、e2e 209 passed）。B03 还顺带把断言从「顺序不敏感」升级为「精确顺序」，并给出红→绿反证。 |
| 2 模块化 | **成立** | 未新增文件、未新增跨层依赖；`createResultsRoutes`/`PAGE_SIZE` 降为文件私有后，调用关系仍是同文件内单向；e2e 夹具**不** import 产品代码，测试与实现保持解耦。三文件 6559／2790／9489 B，全仓 `code_over20000=0`。 |
| 3 禁止补丁套补丁 | **成立（本轮核心）** | B03 删掉了第二套顺序实现（SQL `ORDER BY CASE`），而不是在两处加注释或加「以 A 为准」的覆盖层；`src` 内 `WHEN 'Y'` 归零，顺序只剩 `sourceRank` 一处。B01/B02 是去 `export`，不是新增兼容别名或 `export {}` 转出。 |
| 4 禁止给不存在的东西加判定 | **成立** | 本轮净**减少** 2 个零消费者公开面、净**减少** 1 处排序实现；未新增任何公开面、未新增校验分支、未写不可达回退。`verify-readers` PASS（keys=816；本轮零新增键，且两处 `export` 已收回）。 |
| 5 良好修改空间 | **成立** | 三个改动都落在既有职责点（路由装配、取数模块、对应集成断言），单点改动、无连锁；「来源顺序」这一事实从此只有一处表示，下次调整登记顺序只改 `REGISTERED_SOURCE_ORDER` 一行。反证注入用整文件备份/还原，`cmp` 逐字节一致，未留残迹。 |

## 7. 未做与边界

- r1 的 E01/E02/E03 未动（已判真关闭）：`labels.js` 五个常量仍删除状态、`_results-payload.js` 三个符号仍私有、450/423 两条断言仍在。
- 一审 r2 的观察项 O-01…O-13（含 `ResultsPage.vue:97 pageSize` 零读者、`__vue__` 直接改 props、`results-toasts.spec.js:179` 旧 `timeout:6000` 从句、seq 352 指针）本轮**不动**，按「只做三条」留待主控裁定或 M6。
- 未改 `artifacts/B04/fill.json`、`artifacts/acceptance/*.csv`、`ledger/`、`AGENTS.md`、`PLAYBOOK.md`、`HANDOFF.md`。
- 未删除、未放宽任何断言；唯一改动的断言是**加强**（§3.6）。
- 未新增公开面「解决」死导出：两条都是去 `export`，函数与常量本体保留在原位供同文件使用。

M5 FIX R2 DONE closed=3/3 tests=859/858/0 size=count0
