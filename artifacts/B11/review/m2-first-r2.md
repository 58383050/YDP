FIRST_REVIEW_R2: PASS

# B11 M2 一审 r2（增量：F-01 路由提取漏常量）

- 席位：codeg「编码+审核组」一审席（续接同一任务会话，独立报告）。
- 范围：`REVIEW.md` §4.2 锁定的 F-01 单条（路由提取对常量登记不可见）及其直接联动；不重判 Y1／Y3／Y4 已放行项与 seq16（用户已裁定不阻断）。
- 输入核对：`artifacts/B11/m2-red-fix-r1.md` 首行 `B11_M2_RED_FIX_R1: PASS`，末行 `paths=106 covered_named=2 closed=1/1`。
- 候选指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1240 BYTES=88365 SHA=e75123e411ae98a34ad5eb2d97fae9385b1938489bd8ea997be76244d24b99f6`（与整改报告逐字一致）。

## 结论摘要

| 项 | 结论 | 一句话依据 |
|---|---|---|
| Z1 常量路由覆盖 | PASS | 提取 106 条（修复前 103）；`/api/settings/source-priorities`、`/api/settings/preference-package` 在列；合成用例注入 `path: RESTART` 后 `pathHits('(restart|reboot)')` 命中 |
| Z2 单一实现与回归 | PASS（4 WARNING） | 只新增 `routePathsIn`，`pathHits`／`routePaths` 共用；b11 17/17、全量 2243/2242/0/1；`missing=0` |
| Z3 纪律 | PASS | 12:15 后仅 `tests/helper/b11-surface-scan.mjs`、`tests/unit/b11/1093-…` 两个文件变动；`src/` 最新 mtime 仍为 11-28 20:05；`CODE_COUNT=0` |
| Z4 seq16 影响 | PASS（无影响） | seq16 走 `jsonRouteBodies`（`tests/integration/b11/16-no-library-scale.test.mjs:116`）真实装配，不消费静态路径表；本轮 2/2 pass |

## 1. Z1 常量登记的路由已被覆盖

实现位置：`tests/helper/b11-surface-scan.mjs:38-54`（`routePathsIn`）——先收同文件 `const X = '...'`（`:40-42`），再展开字面量／模板中的 `${X}`（`:44-48`），最后解析裸 `path: X`（`:49-52`）。`pathHits`（`:56-66`）与 `routePaths`（`:105-115`）均改为调用它。

实测（同一仓外探针）：

```text
$ node D:/tmp/b11-r2-probe2.mjs
settingsHits: ["…/routes.js:/api/settings/preference-package/preview",
               "…/routes.js:/api/settings/preference-package/apply",
               "…/routes.js:/api/settings/source-priorities",
               "…/routes.js:/api/settings/source-priorities",
               "…/routes.js:/api/settings/preference-package"]
total: 106
template-residue: []
```

- 总数 106 > 103，且 `source-priorities` 出现两次＝GET／PUT 两条真实登记（`src/server/settings/routes.js:21,30`），`preference-package` 一条＋两条子路径（`:36,41,46`），与源码逐条对应。
- 修复前同一探针输出 `captured 103 / has source-priorities: false / preference captured: (none)`，对照成立。
- 伪路径消失：旧实现把模板原样截成 `${PREFERENCE_PACKAGE}/preview`，现输出完整真实路径，`template-residue: []`。

### 变红验证（合成最小面，不依赖变异反证要求）

```text
$ cat D:/tmp/b11-r2-mut/src/server/x.js
const RESTART = '/api/restart';
const BASE = '/api/settings';
… { method: 'GET', path: RESTART, … }, { method: 'GET', path: `${BASE}/preview`, … }

$ node D:/tmp/b11-r2-mut/probe.mjs
paths ["/api/settings/preview","/api/restart"]
restartHits ["src/server/x.js:/api/restart"]
```

常量登记与常量模板两种形态都能被提取，禁令判空不再对该形态失明。**Z1 PASS。**

## 2. Z2 单一实现与回归

- **一处实现**：`rg -n "matchAll\(/path|path:\\s" tests` 在 helper 内只命中 `:44`、`:49`（同属 `routePathsIn`）与 `:84-85`（`writeRouteNearPath`，按给定路径判 method 邻近，不做提取）；未新建第二扫描器。M2 六份用例与 M1 十份用例均无自有提取逻辑。
- **未过度解析**：仍是文本级常量表，无 AST、无跨文件解析、无模块级可变状态（局部 `Map`，纯函数）。
- **回归**：

```text
$ node --test --test-concurrency=1 --test-reporter=tap "tests/unit/b11/*.test.mjs" "tests/integration/b11/*.test.mjs"
# tests 17 / # pass 17 / # fail 0
$ node --test
ℹ tests 2243 / ℹ pass 2242 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 1
```

  M1 十份（`7/8/28/33/40/44/78/81/82/16`）与 M2 六份均未变红；`16` 的 2 条用例在内。
- **missing**：`node tools/export-contract.mjs --seqs 1039,1074,1080,1093,1106,1107 --out D:/tmp/b11-m2-contract-r2.json` → `SNAPSHOT modules=434 seq=227/6 missing=0 state=19`。
- **R2C-04 联动**：`tests/integration/identity/schema-negative.test.js` 8/8 pass。该测试的 `DEAD_FIELD`（`:200`）对 `tests` 做 `\boverlay\b` 文本扫描并锁死白名单（`:206-213`：仅 `preview.spec.js`、`schema-negative.test.js` 自身）；整改把 1093 的裸 `overlay` 词从判据移除，未改白名单。属正当收窄，不是给特定文件开豁免。

## 3. Z3 纪律

```text
$ Get-ChildItem src,tests -Recurse -File | ? { $_.LastWriteTime -gt '2026-11-29 12:15' }
12:22:48  6761  tests/helper/b11-surface-scan.mjs
12:26:10  1975  tests/unit/b11/1093-no-version-compare.test.mjs
```

- 仅 `tests/**` 两文件变化；`src/` 最新 mtime 仍为 2026-11-28 20:05（早于本轮），与「`src/` 无新改动」一致；文件总数仍 1240（未新增文件）。
- 体积：helper 6761 B、1093 用例 1975 B，均 ≤ 20000 B；`src,tests` 按钩子扩展名集合扫 `>20000 B` 计数 = 0。
- 未提交、未接生产、未用凭据；验证产物全部落 `D:/tmp`。

## 4. Z4 对 seq16 的影响

seq16 不消费静态 `routePaths()`／`pathHits()`：`tests/integration/b11/16-no-library-scale.test.mjs:116` 调 `scan.jsonRouteBodies({...})` 装配真实 `createRoutes()` 并请求真实 GET JSON。本轮静态表 +3 条常量路径不改变其白名单判定；实测该文件 2/2 pass，未新增命中。按用户既有裁定不重判该条，此处只记事实。

## 5. WARNING（不阻断）

- **W-01 判据收窄（1093）**：`tests/unit/b11/1093-no-version-compare.test.mjs:8` 的 `COMPARE_TOOL` 与 `:17` 的路由模式不再含 `overlay`。纯英文 `ImageOverlay`／`/api/overlay` 形态不再被符号面捕获；`叠图`、`并排对比`、`闪烁切换`、`version|image + compare|diff`、`side by side`、`flicker/blink`、`compare + opacity/offset/align/shift` 仍在。实测旧复合词 `image[-_ ]?overlay|overlay[-_ ]?(image|compare|diff)` 在当前 `src` 命中 0 个文件（不会误报），但该写法仍会触发 R2C-04 的 `\boverlay\b`，除非改白名单；移除是当前约束下的诚实选择，记为覆盖权衡。
- **W-02 模板变量被清空**：`src/server/crawl/task-routes.js:80` 的 ``path: `/api/ui-prefs/${key}` `` 中 `key` 非 const，展开后成为 `/api/ui-prefs/`（实测 `routePaths` 同时存在两条字面 `/api/ui-prefs/:key` 与该条）。不影响本轮任何禁令判据，但建议 `routePathsIn` 仅替换已知常量（`constants.has(name) ? value : '${name}'`），保留未知占位。
- **W-03 常量分支依赖尾逗号**：`:49` 的模式要求 `path: NAME` 后紧跟 `,`。当前 3 条常量登记均带尾逗号；若未来写成末属性无逗号、或常量来自跨文件 import，仍会漏。属残余边缘，非本轮缺陷。
- **W-04 同类面未扫**：`tests/unit/notifications/39-no-decision-list-export.test.js:24` 与 `tests/integration/platform/network-health.test.js:74` 各自维护字面量路由正则，同属 F-01 类别；不属本轮范围，登记供批次扫除。

## 6. 结论

F-01 根因闭合：常量登记与常量模板均被提取，路径总数 103→106，两条具名端点可反查，且禁令面对该形态已能变红（合成最小面实测）。单一实现、无过度解析，M1／M2 用例与全量套件均未变红，`missing=0`，纪律成立。本轮增量通过。

B11_M2_FIRST_R2: PASS 4 / FAIL 0
