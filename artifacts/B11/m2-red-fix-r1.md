B11_M2_RED_FIX_R1: PASS

# B11 M2 用例整改 r1（路由提取漏常量登记）

- 席位：codeg「编码+审核组」执行席；派单头经 `node tools/check-dispatch.mjs artifacts/dispatch/B11-m2-red-fix-r1.md` → `OK ... (11 lines)`。
- 范围：仅修 F-01（测试 helper 路由提取对常量登记不可见）及由路径面扩展暴露的 TestFiles 守卫联动；`src/`、`fill.json`、`rule-table.md` 未改。
- 开工指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1240 BYTES=88365 SHA=0b59615ec123363ea8e0012adf5ad141ee7c3a4d44b9ac5451fc3261593d4b5e`。
- 修复点：`tests/helper/b11-surface-scan.mjs:38` 新增 `routePathsIn(text)`，先在同文件收集 `const X = '...'`，再展开字面量模板中的 `${X}` 与裸 `path: X`；`:56` 的 `pathHits` 与 `:105` 的 `routePaths` 共用这一处提取，不再各写一条字面量正则。未引入 AST 全量解析、未新建第二扫描器。
- 联动点：`tests/unit/b11/1093-no-version-compare.test.mjs:8` 的禁止符号正则不再含历史守卫占用的裸 `overlay` 符号；叠图语义继续由中文词与 `compare/diff/flicker` 等表达覆盖，`:17` 路由模式同步去掉该符号。未用拼词绕检查、未改原始需求语义。

## 1 修复前后路径命中

同一探针 `node D:/tmp/b11-route-probe.mjs`（仓外只读，不属交付文件）：

| 项 | 修复前 | 修复后 |
|---|---:|---:|
| `routePaths()` 捕获总数 | 103 | 106 |
| 含 `/api/settings/source-priorities` | false | true |
| 含 `/api/settings/preference-package` | 无 | `/api/settings/preference-package`、`/preview`、`/apply` |
| `pathHits('(source-priorities|preference-package)')` | 仅 `${PREFERENCE_PACKAGE}/preview`、`/apply` 两条伪路径 | `source-priorities` 两条、`preference-package` 一条及两条子路径 |

修复后末次实测：

```text
$ node D:/tmp/b11-route-probe.mjs
captured 106
has source-priorities: true
preference captured: /api/settings/preference-package/preview,/api/settings/preference-package/apply,/api/settings/preference-package
pathHits settings: ["src/server/settings/routes.js:/api/settings/preference-package/preview","src/server/settings/routes.js:/api/settings/preference-package/apply","src/server/settings/routes.js:/api/settings/source-priorities","src/server/settings/routes.js:/api/settings/source-priorities","src/server/settings/routes.js:/api/settings/preference-package"]

$ node -e "...createSurfaceScan(...).routePaths()..."
paths=106
/api/settings/source-priorities: true
/api/settings/preference-package: true
```

总数 106 > 103，两条具名端点均由真实源码常量解析得到；`src/server/settings/routes.js:21,30,36` 的三条常量登记不再漏检。

## 2 M1 seq16 守卫复核

- M1 的 seq16（`tests/integration/b11/16-no-library-scale.test.mjs`）不使用静态 `routePaths()`/`pathHits()`，而是经 helper 的 `jsonRouteBodies` 调用真实 `createRoutes()` 并请求真实 GET JSON；因此修复后的静态路径表新增命中不改变 seq16 的白名单结论。
- 本轮全量中 `tests/integration/b11/16-no-library-scale.test.mjs` 的两条用例（含 `B11-seq16 无图库规模统计入口且保留抓取计数`）实测 pass，未新增命中、未改变判定。
- 用户此前对该条“不阻断”的裁定保持原状，本轮没有借修复重判该条。

## 3 实测回归与 gate

```text
$ node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/1039-... 1107-... 六份
# tests 6 / # pass 6 / # fail 0 / # skipped 0 / # todo 0   exit=0

$ node --test --test-concurrency=1 --test-reporter=tap tests/integration/download/738-deleted-redownload.test.js
# tests 2 / # pass 2 / # fail 0 / # skipped 0 / # todo 0   exit=0

$ node --test --test-concurrency=1 --test-reporter=tap 'tests/unit/b11/*.test.mjs' 'tests/integration/b11/*.test.mjs'
# tests 17 / # pass 17 / # fail 0 / # skipped 0 / # todo 0   exit=0

$ node --test
ℹ tests 2243 / ℹ pass 2242 / ℹ fail 0 / ℹ skipped 1 / ℹ todo 0   exit=0

$ node tools/verify-batch-plan.mjs                # PASS V1–V7
$ node tools/verify-schedule.mjs                 # PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B11          # PASS BATCH-TABLE B11
$ node tools/verify-readers.mjs                 # PASS ZERO-READER keys=1743
$ Get-ChildItem src,tests -Recurse -File | ... $_.Length -gt 20000
CODE_COUNT=0
```

归属快照复跑：

```text
$ node tools/export-contract.mjs --seqs 1039,1074,1080,1093,1106,1107 --out D:/tmp/b11-m2-contract-fix-r1.json
SNAPSHOT modules=434 seq=227/6 missing=0 state=19

$ node tools/export-contract.mjs --seqs 8,28,33,40,44,78,82,81,16 --out D:/tmp/b11-m1-contract-after-fix.json
SNAPSHOT modules=434 seq=227/9 missing=0 state=19
```

六条 M2 用例、M1 十份用例及全量套件均未因本轮变红；`missing=0` 保持。修复中一度出现的 `schema-negative.test.js` R2C-04 联动红，根因是 1093 用例的禁止符号正则含裸 `overlay`（该测试文件白名单未登记），已按上述联动点收紧，复跑 9/9 pass；最终全量 0 fail。

## 4 最高要求逐条表态

- **2 模块化**：依赖方向仍是测试 → helper → 只读源码；`pathHits` 与 `routePaths` 共用同一提取函数，单一职责为“从文本提取路由路径”，移走该问题两处输出一起失效；无新增 `extends`；`routePathsIn` 是纯函数（局部 `Map`，无模块级可变状态）；helper 6761 B、1093 用例 1975 B，均 ≤ 20000 B，`CODE_COUNT=0`。
- **3 禁止补丁套补丁**：F-01 修在既有 helper 的提取职责内，不新增旁路、兼容层或第二条权威扫描器；1093 只收紧自身的测试模式，不改产品、不给特例留口。
- **4 禁止给不存在的东西加判定、校验**：未新增生产公开面、不可达分支或为“以后可能”写回退；常量解析只处理本仓真实存在的两种登记形态（字面量、`const` 引用及同文件模板展开）。
- **5 良好修改空间**：同仓新出现一种路由登记形式时只改 `routePathsIn` 一处，所有消费方同步生效；1093 的禁止词表仍留在该 seq 用例内，未复制到 helper 或生产代码；同一事实（路由提取）只在一处表示。

收工指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1240 BYTES=88365 SHA=e75123e411ae98a34ad5eb2d97fae9385b1938489bd8ea997be76244d24b99f6`（连跑两次一致）。未提交、未接生产、未改 `src/`、`fill.json`、`rule-table.md`。

B11_M2_RED_FIX_R1: paths=106 covered_named=2 closed=1/1
