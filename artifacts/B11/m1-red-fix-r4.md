B11_M1_RED_FIX_R4: PASS

# B11 M1 用例整改 r4（仅 F-02：护守卫要看到真实出面）

- 范围：只写 `tests/**` 与本文件；`src/`、`artifacts/B11/fill.json`、`artifacts/B11/rule-table.md` 未改。
- 开工指纹：`FILE=1234 BYTES=87924 SHA=97e286d064969b12fdf1abd9f6fe78d4778c32c10b7dec0cc7743d931c3e10aa`。
- 收工指纹：`FILE=1234 BYTES=87924 SHA=b2d03b3e841006f6b05982344c4654ea8c85a0a3e6c67e946e86449f5c9c16a5`。差异来自本轮范围外 `tools/check-dispatch.mjs`（`group-review` 生效前未落盘，后经主控补齐）；本轮两个获准文件之外未改。
- 隔离副本：`D:/tmp/b11-m1-f02-r4-db-2`、`D:/tmp/b11-m1-f02-r4-db-api`；只复制 `src/`、`tests/`、`package.json`，`node_modules` 以 junction 指向工作区依赖；工作区无变异残留。
- 根据 `REVIEW.md` §2，本轮不新增「注入即变红」的长期断言；反证只用于证明守卫看到真实出面。

## 交付

| 用例文件:行 | 新判据 | 迁移/种子方式 | 实测末行 |
|---|---|---|---|
| `tests/integration/b11/16-no-library-scale.test.mjs:38` | 扫描真实 GET JSON 前必须先迁移内存库，禁止把 500 响应当作通过 | `new DatabaseSync(':memory:')` 后调用 `migrate(db)`，未造数据、未复制生产逻辑 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs` → `# tests 1 / # pass 1 / # fail 0` |
| `tests/integration/b11/16-no-library-scale.test.mjs:18`、`:22`、`:45`—`:47` | `/api/artist-panel` 不再整路径豁免，只放行既有字段 `$.counts.total`；其他数值字段继续按形状递归检查 | 依赖真实迁移库返回的既有响应，不注入新夹具字段 | 同上绿态；注入 `counts.bySource` 与 `counts.works` 副本 → `# pass 0 / # fail 1`，实际字段 `'/api/artist-panel $.counts.bySource[0].count'`、`'/api/artist-panel $.counts.works'` |
| `tests/integration/b11/16-no-library-scale.test.mjs:38`（DB 出面反证） | 迁移后真实 SQLite 聚合端点进入检查并能被抓到 | 隔离副本真实新增 `GET /api/library/overview`，用已迁移库执行 `SELECT COUNT(*)` | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs` → `# pass 0 / # fail 1`，实际字段 `'/api/library/overview $.total'` |

字段级豁免收敛为一处 `RETAINED_FIELDS` 集合；`CRAWL_METRICS` 继续只列抓取任务/结果/端口/运行/日志等既有诊断路径，没有新增路径名匹配。

## 验证

```text
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1 / # pass 1 / # fail 0

node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/*.test.mjs tests/integration/b11/*.test.mjs tests/helper/b11-surface-scan.mjs
# tests 11 / # pass 11 / # fail 0

node --test --test-concurrency=1 --test-reporter=tap
# tests 2236 / # pass 2235 / # fail 0 / # skipped 1

node tools/export-contract.mjs --seqs 7,8,16,28,33,40,44,78,81,82
SNAPSHOT modules=434 seq=221/10 missing=0 state=19

node tools/verify-batch-plan.mjs → PASS V1–V7
node tools/verify-schedule.mjs → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B11 → PASS BATCH-TABLE B11（已实现 9 / 待依赖 1 / 待填 6）
node tools/verify-readers.mjs → PASS ZERO-READER keys=1743

CODE_COUNT=0
node tools/check-dispatch.mjs artifacts/dispatch/B11-m1-red-fix-r4.md → OK (11 lines)
```

改动文件 `tests/integration/b11/16-no-library-scale.test.mjs` 为 4638 B，≤ 20000 B。

## 最高要求表态

- **2 模块化**：只改用例装配前提与既有字段白名单；没有新增产品模块、公开面、深引用、继承或全局可变状态，不把生产逻辑复制进夹具。
- **3 禁止补丁套补丁**：没有新增覆写层或兼容层；整路径豁免改为字段级豁免，仍由同一处递归形状检查承载。
- **4 禁止给不存在的东西加判定**：没有为不存在的端点或假想字段写断言；迁移调用使用产品既有导出，反证只在隔离副本执行。
- **5 必须留下良好的修改空间**：路径集合与字段集合各自单点表达，后续新增抓取诊断端点或调整面板既有字段只动对应集合，不牵涉扫描器与 prod 代码。

B11_M1_RED_FIX_R4: closed=1/1 missing=0
