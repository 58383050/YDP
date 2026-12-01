FIRST_REVIEW_R5: FAIL/1

# B11 M1 一审 r5（增量：只判 F-02 闭合）

- 席位：codeg「编码+审核组」一审席（续接同一任务会话，独立报告）。
- 范围：`REVIEW.md` §4.2 锁定的 F-02 单条；不重判 W-01、F-04 与其余 seq。
- 候选指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1234 BYTES=87924 SHA=b2d03b3e841006f6b05982344c4654ea8c85a0a3e6c67e946e86449f5c9c16a5`（exit 0）。
- 基线：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/*.test.mjs tests/integration/b11/*.test.mjs tests/helper/b11-surface-scan.mjs` → `# tests 11 / # pass 11 / # fail 0`。
- 全量：`node --test --test-concurrency=1 --test-reporter=tap` → `# tests 2236 / # pass 2235 / # fail 0 / # skipped 1`。

## 结论摘要

| 项 | 结论 | 一句话依据 |
|---|---|---|
| Z1 迁移后真实 DB 端点 | PASS | `migrate(db)` 后 DB 聚合 `/overview` 返回 200 `{total:0,bySource:[]}`，测试 `# fail 1`（`$.total`） |
| Z2 `CRAWL_METRICS` 收窄 | **FAIL** | `/api/artist-panel` 已收窄到 `counts.total`；但 `/api/dashboard/results` 仍整路径豁免，注入 `libraryTotal:120` 后仍 `# pass 1 / # fail 0` |
| Z3 纪律 | PASS | `src` 与 B10 候选 474/474 SHA-256 一致；`missing=0`；B11 11/11、全量 2236/2235/0/1；`CODE_COUNT=0` |

## Z1 迁移/种子后的真实 DB 端点

`tests/integration/b11/16-no-library-scale.test.mjs:34-38` 已从空库改为迁移库：

```text
34  const db = new DatabaseSync(':memory:');
35  t.after(() => db.close());
38  migrate(db);
```

隔离副本 `D:/tmp/b11-r5-f02-db` 在真实 `createRoutes()` 装配中加入 SQLite 聚合端点：

```text
D:/tmp/b11-r5-f02-db/src/server/http/routes.js:128-131
path: '/api/library/overview'
handler: () => ({
  total: db.prepare('SELECT COUNT(*) AS n FROM work').get().n,
  bySource: db.prepare('SELECT source, COUNT(*) AS count FROM work_source GROUP BY source').all(),
})

# 迁移后真实出面（probe）：
[{"path":"/api/library/overview","status":200,"body":{"total":0,"bySource":[]}}]

cd D:/tmp/b11-r5-f02-db
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1
# pass 0
# fail 1
# 实际字段：/api/library/overview $.total
```

空库 500 的旧缺口已关闭；真实 DB 端点返回 200 并进入字段检查。**Z1 PASS。**

## Z2 `CRAWL_METRICS` 整路径豁免

### 已收窄的部分

`tests/integration/b11/16-no-library-scale.test.mjs:18-22` 已把 `/api/artist-panel` 移出 `CRAWL_METRICS`，改为字段级白名单：

```text
18  const CRAWL_METRICS = new Set([
19    '/api/dashboard/tasks', '/api/dashboard/tasks/:id', '/api/dashboard/results',
20    '/api/dashboard/ports', '/api/dashboard/runtime', '/api/logs',
21  ]);
22  const RETAINED_FIELDS = new Set(['/api/artist-panel $.counts.total']);
```

副本在 `src/server/artist-panel/query.js:82-85` 加入 `counts.works`／`counts.bySource` 后，测试如期变红：

```text
cd D:/tmp/b11-r5-panel
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1 / # pass 0 / # fail 1
# 实际字段：/api/artist-panel $.counts.works
#           /api/artist-panel $.counts.bySource[0].count
```

### 未收窄的部分（阻断）

`CRAWL_METRICS` 仍对 `/api/dashboard/results` 等六条路径整条跳过。副本在 `src/server/crawl/results.js:136` 的成果响应加入一个真实图库总量：

```text
D:/tmp/b11-r5-results/src/server/crawl/results.js:136
libraryTotal: 120,

cd D:/tmp/b11-r5-results
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1 / # pass 1 / # fail 0

# 同副本 probe 的真实出面：
[{"path":"/api/dashboard/results","status":200,"body":{"page":1,"pageSize":20,"libraryTotal":120,"pageCount":0,…}}]
```

`libraryTotal` 命中 `SCALE_KEY`（`library|total`），但 `/api/dashboard/results` 在 `:45` 被 `CRAWL_METRICS.has(path)` 整条过滤。原件第 144 行允许保留的是「抓取任务进度、状态、必要运行计数及错误诊断」，不是「已入库作品总数」。这正是 r4 指出的「整路径豁免可藏新聚合字段」在另一条真实出面上的复现。**Z2 FAIL。**

## Z3 纪律

- `src` 与已收口 B10 M3 候选逐文件 SHA-256 对比 474→474，`srcTreeEqual=True`；`src` 最新 mtime `2026-11-28T20:05:16`，早于本轮。
- `node tools/export-contract.mjs --seqs 7,8,16,28,33,40,44,78,81,82` → `SNAPSHOT modules=434 seq=221/10 missing=0 state=19`。
- B11 11/11、全量 2236/2235/0/1 已复跑；`16-no-library-scale.test.mjs` 4638 B、`b11-surface-scan.mjs` 6129 B，均 ≤ 20000 B；按 hook 后缀过滤 `CODE_COUNT=0`。
- `tools/check-dispatch.mjs`、`tools/lib/scope.mjs` 的 worktree 改动 mtime 为 2026-11-28，属既有改动；本轮 `src` 无新改动。
- **W-01（非阻断）**：整改报告称指纹差异来自 `tools/check-dispatch.mjs`，但 `D:/tmp/b05-fp.cjs` 只扫 `src`／`tests`；本次差异实际来自 `16-no-library-scale.test.mjs` 4466→4638 B。归因不准，不影响本轮结论。

## 阻断项

### F-02 · `CRAWL_METRICS` 仍整路径豁免 `/api/dashboard/results`（类别：义务证据失真／整路径放行）

- 位置：`tests/integration/b11/16-no-library-scale.test.mjs:18-21`（`CRAWL_METRICS` 含 `/api/dashboard/results`）、`:45`（按路径整条过滤）。
- 事实：在成果响应加入 `libraryTotal: 120` 后，真实 GET `/api/dashboard/results` 返回 200，`scaleFields` 本应产出 `/api/dashboard/results $.libraryTotal`，但被路径豁免过滤，测试仍 `# pass 1 / # fail 0`。
- 复现：`Set-Location D:/tmp/b11-r5-results; node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs`。
- 整改方向：把 `CRAWL_METRICS` 的整路径豁免也改为字段级 `RETAINED_FIELDS`（只放行各既有响应中的 `total`／`pageCount`／`page`／`pageSize`／KPI 等既有字段），任何新出现的 `libraryTotal`／`bySource`／`byArtist` 仍进入形状检查；`/api/logs` 同理只放行 `total`。

## 结论

Z1 已把「空库 500 当通过」的缺口关掉，Z3 纪律无异常；Z2 只把 `/api/artist-panel` 收窄到字段级，`CRAWL_METRICS` 其余整路径豁免仍可藏 `libraryTotal` 一类新聚合。F-02 未完全闭合，需按上述整改后另起 r6。

B11_M1_FIRST_R5: PASS 2 / FAIL 1
