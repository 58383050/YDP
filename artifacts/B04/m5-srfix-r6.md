# B04 M5 一审 r6 FAIL/1 整改 r6（单点）

判据 = 项目最高要求（五项原文照抄，缺一不可）：1 功能完整（本批每条规则落地且有可运行证据，不丢 seq）；2 模块化（依赖单向、职责分层、领域可脱离 UI 测试、单文件 ≤20 KB，超限只按功能拆分）；3 禁止补丁套补丁（同一业务规则只有一个权威实现，不用覆写/旁路/兼容层）；4 禁止给不存在的东西加判定、校验（无无调用方公开面、无重复校验、无不可达分支、无「以后可能」回退）；5 必须留下良好的修改空间（小改动不牵涉太多文件、同一事实不在多处重复表示）。

- 审核基线：`FILES=349 TOTAL_BYTES=2522225 MANIFEST_SHA256=64f848a3d6ae799153a942cf9649d0b20a7da9ad74440c69b509d59b929cfb10`
- 本轮候选：`FILES=349 TOTAL_BYTES=2522218 MANIFEST_SHA256=1ae8b33e23d9fbcf30127159f49074a5c4918d9de568c2f17241ed6cf21ec5d0`
- 字节差 `2522225 − 2522218 = 7`，恰为 `export ` 七个字符：只删了这一个导出前缀，没有其他字节变化。
- 只改一处：`src/server/crawl/source-order.js:8`。未动其他文件、未动账目、未动对照表（该表引用 `source-order.js:22-25` 的 `orderSourceKeys`，行号未变）。

---

## R6-B01 · `sourceRank` 已是零消费者导出（最高要求 4）

### 条款依据

最高要求 4 原文：「**禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。」

一审判定（`artifacts/B04/m5-fix-review-r6.md:254-278`）：r5 把 `results.js:31/51/68` 全部改调 `orderSourceKeys` 后，`sourceRank` 只剩同文件内部调用，`export` 成为无调用方公开面；同类判例（`artifacts/B04/m5-fix-review-r3.md:39-84`，`createResultsRoutes`、`PAGE_SIZE`）的收口方式是「去 `export`、保留内部调用」，不是转出别名。

### 现象（改前实测）

```text
$ grep -rn "sourceRank" src tests
src/server/crawl/source-order.js:8:export function sourceRank(key) {
src/server/crawl/source-order.js:24:    (a, b) => sourceRank(a) - sourceRank(b) || String(a).localeCompare(String(b)),

$ grep -rn "from './source-order.js'" src
src/server/crawl/results.js:7:import { orderSourceKeys, isMainSource } from './source-order.js';
src/server/crawl/task-view.js:5:import { MAIN_SOURCE_KEYS, isMainSource, orderSourceKeys } from './source-order.js';
```

两处 import 均不含 `sourceRank`；除定义行外只有 `:24` 的同文件内部调用。

### 改法（唯一改动，一个 token）

```diff
-export function sourceRank(key) {
+function sourceRank(key) {
```

- `:24` 的内部调用保留，`orderSourceKeys` 仍是唯一对外入口；
- 未转出别名、未加 `// eslint-disable`、未改其他文件、未改注释。

### 改后证据

```text
$ grep -rn "sourceRank" src tests
src/server/crawl/source-order.js:8:function sourceRank(key) {
src/server/crawl/source-order.js:24:    (a, b) => sourceRank(a) - sourceRank(b) || String(a).localeCompare(String(b)),

$ grep -rn "from './source-order.js'" src
src/server/crawl/results.js:7:import { orderSourceKeys, isMainSource } from './source-order.js';
src/server/crawl/task-view.js:5:import { MAIN_SOURCE_KEYS, isMainSource, orderSourceKeys } from './source-order.js';

$ grep -rn "orderSourceKeys" src
src/server/crawl/results.js:7:import { orderSourceKeys, isMainSource } from './source-order.js';
src/server/crawl/results.js:31:    const sources = orderSourceKeys([...sourceKeys])
src/server/crawl/results.js:51:      participated: orderSourceKeys(participated),
src/server/crawl/results.js:68:      const available = orderSourceKeys([...optionByKey.keys()]).map((key) => optionByKey.get(key));
src/server/crawl/source-order.js:22:export function orderSourceKeys(keys) {
src/server/crawl/task-view.js:5:import { MAIN_SOURCE_KEYS, isMainSource, orderSourceKeys } from './source-order.js';
src/server/crawl/task-view.js:101:      const sourceKeys = orderSourceKeys([
src/server/crawl/task-view.js:196:            sources: orderSourceKeys(Object.keys(artistSnapshot.sources ?? {})).map((key) => ({
```

- `sourceRank` 现在只有「定义 + 同文件内部调用」，全仓无外部读者；
- `orderSourceKeys` 仍被 `results.js`（组明细 / participated 摘要 / 筛选候选）与 `task-view.js`（当前进度投影、旧历史快照投影）使用，唯一对外入口不变；
- 证据文件：`artifacts/B04/evidence/m5-r6-b01-before.txt`、`artifacts/B04/evidence/m5-r6-b01-after.txt`。

### 影响文件:行

- `src/server/crawl/source-order.js:8`（`export function` → `function`；`:24` 调用不变）

---

## gate 实际输出

完整记录：`artifacts/B04/evidence/m5-r6-gate.txt`。

```text
== node --test ==
ℹ tests 871
ℹ pass 870
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0

== node tools/verify-batch-plan.mjs ==
PASS V1–V7

== node tools/verify-schedule.mjs ==
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

== node tools/verify-batch-table.mjs B04 ==
统计：已实现 106 / 未实现 205 / 待依赖 4
PASS BATCH-TABLE B04

== node tools/verify-readers.mjs ==
  TEST_ONLY  createErrorReport.capture  (src/web/shell/error-report.js:48)  src=0 tests=4
  TEST_ONLY  createErrorReport.flush  (src/web/shell/error-report.js:48)  src=0 tests=5
PASS ZERO-READER keys=827

== 代码扩展名体积扫描（Get-ChildItem src,tests）==
over20000=0

== npm run build (vite build) ==
../../dist/web/index.html                   0.44 kB │ gzip:  0.32 kB
../../dist/web/assets/index-CtKug0nR.css  752.35 kB │ gzip: 91.16 kB
../../dist/web/assets/index-CuT9_g5X.js   299.34 kB │ gzip: 90.18 kB
✓ built in 14.17s

== npx playwright test ==
  217 passed (1.1m)
```

---

## 五项逐条表态

| 最高要求 | 表态 | 依据 |
|---|---|---|
| 1 功能完整 | 成立 | 本轮不新增/不改变任何业务义务；871 例 0 fail、217 e2e passed，121 行对照表证据点全部仍可解析（`orderSourceKeys` 行号未变） |
| 2 模块化 | 成立 | 只删一个导出前缀，无新文件、无新层；代码扩展名 `over20000=0` |
| 3 禁止补丁套补丁 | 成立 | 未转出别名、未加旁路；来源序唯一入口仍是 `orderSourceKeys` |
| 4 不给不存在的东西加判定 | 成立 | 本条即该项整改：`sourceRank` 失去全部外部读者后不再是公开面，定义与内部调用保留 |
| 5 修改空间、同事实单一表示 | 成立 | 改动限于 1 文件 1 行 7 字节；`sourceRank` 只在本模块内表示登记序，不外泄 |

M5 FIX R6 DONE closed=1/1 tests=871/870/0 size=count0
