B11_M1_RED_REDESIGN: PASS

# B11 M1 熔断式重设计（seq16）

- 范围：只写 `tests/**` 与本报告；`src/`、`artifacts/B11/fill.json`、`artifacts/B11/rule-table.md` 未改。
- 熔断依据：`REVIEW.md` §4.1；r1/r3/r4/r5 同一根因家族为「用路径级豁免挡住新聚合字段」。
- 开工指纹：`FILE=1234 BYTES=87924 SHA=b2d03b3e841006f6b05982344c4654ea8c85a0a3e6c67e946e86449f5c9c16a5`。
- 收工指纹：`FILE=1234 BYTES=87924 SHA=4271c85c4db9ac57028f1c5cc326d4530a41eefbefc41863cd9a91c540c29d36`。差异来自本轮唯一授权用例文件的改动。
- 离线副本：`D:/tmp/b11-redesign-results-r6`、`D:/tmp/b11-redesign-library-r6`；只复制 `src/`、`tests/`、`package.json`，`node_modules` 用 junction 指向工作区依赖；工作区无注入残留。

## 重设计后的判断结构

1. 删除 `CRAWL_METRICS` 全部路径级豁免；扫描 `createRoutes()` 真实登记并实际返回的 GET JSON 响应，不再跳过任何响应路径。
2. 扫描前 `new DatabaseSync(':memory:')` 后 `migrate(db)`，确保库表存在；`/api/library` 域端点若返回 500 直接判红，空库错误不作为通过。
3. 所有数值字段逐项匹配唯一一张 `(path, field)` 白名单；白名单外的数值字段直接判红。命中 `library|gallery|图库|作品|画师|图源|artist|source|works?|count|total|规模|数量|总量|总数` 或 `by(source|artist|work…)` 的字段同时进入规模命名检查。
4. `/api/library/*` 只允许现存路由集合；`GET /api/library/status` 只允许现存 `status` 字段，禁止新增「总数／按图源／按画师」独立汇总字段或入口。
5. 正向保留：抓取任务、成果、端口/运行、日志、审核计数等既有字段均在白名单逐项登记；`checkedStat`/`retainedCount` 的正向断言保留。

## 唯一白名单表

| path | field | 保留理由 |
|---|---|---|
| `/api/logs` | `$.total` | 错误诊断分页总数，属于运行诊断而非图库规模 |
| `/api/dashboard/tasks` | `$.windowMs` | 默认任务清单的 24h 时间窗常量，属于任务进度口径 |
| `/api/dashboard/tasks/:id` | `$.tasks[*].failCount` | 任务卡真实失败次数，属于抓取任务进度 |
| `/api/dashboard/tasks/:id` | `$.tasks[*].cardCount` | 本轮该画师真实在册卡片数，属于抓取进度 |
| `/api/dashboard/tasks/:id` | `$.tasks[*].progress.count` | 任务进度 JSON 的当前步计数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.tasks[*].progress.total` | 任务进度 JSON 的总步数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.allTasks[*].failCount` | 全量任务卡真实失败次数，属于抓取任务进度 |
| `/api/dashboard/tasks/:id` | `$.allTasks[*].cardCount` | 全量任务卡本轮卡片数，属于抓取进度 |
| `/api/dashboard/tasks/:id` | `$.allTasks[*].progress.count` | 全量任务进度 JSON 的当前步计数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.allTasks[*].progress.total` | 全量任务进度 JSON 的总步数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.sourceProgress[*].checked` | 各来源已核对数，属于抓取来源进度 |
| `/api/dashboard/tasks/:id` | `$.detail.sourceProgress[*].retained` | 各来源可信新增，属于抓取来源进度 |
| `/api/dashboard/tasks/:id` | `$.detail.lastRound.sources[*].newCount` | 最近一轮各来源可信新增，属于本轮抓取计数 |
| `/api/dashboard/tasks/:id` | `$.detail.lastRound.sources[*].checked` | 最近一轮各来源已核对数，属于本轮抓取计数 |
| `/api/dashboard/tasks/:id` | `$.detail.lastRound.sources[*].newPages` | 最近一轮各来源新增页数，属于本轮抓取计数 |
| `/api/dashboard/tasks/:id` | `$.detail.lastRound.sources[*].dupPages` | 最近一轮各来源重复页数，属于本轮抓取计数 |
| `/api/dashboard/tasks/:id` | `$.detail.lastRound.sources[*].completeWorks` | 最近一轮各来源完整作品数，属于本轮抓取计数 |
| `/api/dashboard/tasks/:id` | `$.detail.lastRound.sources[*].partialWorks` | 最近一轮各来源部分作品数，属于本轮抓取计数 |
| `/api/dashboard/tasks/:id` | `$.detail.lastRound.sources[*].pendingPages` | 最近一轮各来源待确认页数，属于本轮抓取计数 |
| `/api/dashboard/tasks/:id` | `$.detail.lastRound.summary.kpis[*].value` | 整轮三固定重点 KPI 值，属于本轮抓取计数 |
| `/api/dashboard/tasks/:id` | `$.detail.lastRound.summary.rows[*].value` | 整轮核对、保留、待确认与未知数，属于本轮抓取计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].snapshot.sources[*].checked` | 历史轮各来源已核对数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].snapshot.sources[*].retained` | 历史轮各来源可信新增，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].snapshot.sources[*].newPages` | 历史轮各来源新增页数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].snapshot.sources[*].dupPages` | 历史轮各来源重复页数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].snapshot.sources[*].completeWorks` | 历史轮各来源完整作品数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].snapshot.sources[*].partialWorks` | 历史轮各来源部分作品数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].snapshot.sources[*].pendingPages` | 历史轮各来源待确认页数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].artistSnapshot.sources[*].checked` | 历史轮本画师已核对数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].artistSnapshot.sources[*].retained` | 历史轮本画师可信新增，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].artistSnapshot.sources[*].newPages` | 历史轮本画师新增页数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].artistSnapshot.sources[*].dupPages` | 历史轮本画师重复页数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].artistSnapshot.sources[*].completeWorks` | 历史轮本画师完整作品数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].artistSnapshot.sources[*].partialWorks` | 历史轮本画师部分作品数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].artistSnapshot.sources[*].pendingPages` | 历史轮本画师待确认页数，属于抓取运行计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].snapshot.kpis[*].value` | 历史轮总览 KPI 值，属于本轮抓取计数 |
| `/api/dashboard/tasks/:id` | `$.detail.historyRounds[*].artistSnapshot.kpis[*].value` | 历史轮本画师 KPI 值，属于本轮抓取计数 |
| `/api/dashboard/ports` | `$.ports[*].checked` | 端口观察记录已核对数，属于端口运行状态 |
| `/api/dashboard/ports` | `$.ports[*].retained` | 端口观察记录可信新增，属于端口运行状态 |
| `/api/dashboard/runtime` | `$.ports[*].checked` | 运行面板端口已核对数，属于端口运行状态 |
| `/api/dashboard/runtime` | `$.ports[*].retained` | 运行面板端口可信新增，属于端口运行状态 |
| `/api/dashboard/results` | `$.page` | 当前成果页页码，属于抓取成果分页 |
| `/api/dashboard/results` | `$.pageSize` | 当前成果页大小，属于抓取成果分页 |
| `/api/dashboard/results` | `$.pageCount` | 当前成果集合页数，属于抓取成果分页 |
| `/api/dashboard/results` | `$.total` | 当前批次画师参与记录数，属于抓取成果分页 |
| `/api/dashboard/results` | `$.overview.scope.taskScopes` | 当前批次真实参与记录数，属于抓取范围事实 |
| `/api/dashboard/results` | `$.overview.kpis[*].value` | 当前批次三固定重点 KPI 值，属于本轮抓取计数 |
| `/api/review/items` | `$.counts.total` | 待核条目总数，属于审核工作台队列 |
| `/api/review/items` | `$.counts.open` | 待核未处理数，属于审核工作台队列 |
| `/api/artist-panel` | `$.counts.total` | 侧栏已载入画师行数，属于当前列表长度 |
| `/api/settings/preference-package` | `$.formatVersion` | 偏好包格式版本，属于导出文件格式 |
| `/api/notifications` | `$.runId` | 通知卡运行标识，不属于图库规模 |

## 两次注入实测

1. `/api/dashboard/results`：隔离副本 `src/server/crawl/results.js:137` 增加 `libraryTotal: 120`。

```text
cd D:/tmp/b11-redesign-results-r6
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1 / # pass 0 / # fail 1
# 每个数值字段必须逐项登记在 (path, field) 白名单，禁止路径级放行
# ['/api/dashboard/results $.libraryTotal']
```

2. `/api/library/status`：隔离副本 `src/server/library/routes.js:52` 增加 `byArtist: 120`。

```text
cd D:/tmp/b11-redesign-library-r6
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1 / # pass 0 / # fail 1
# /api/library/status 只允许现存状态字段
# ['byArtist']
```

## 验收输出

```text
node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/*.test.mjs tests/integration/b11/*.test.mjs tests/helper/b11-surface-scan.mjs
# tests 11 / # pass 11 / # fail 0

node --test --test-concurrency=1 --test-reporter=tap
# tests 2236 / # pass 2235 / # fail 0 / # skipped 1

node tools/export-contract.mjs --seqs 7,8,16,28,33,40,44,78,81,82
SNAPSHOT modules=434 seq=221/10 missing=0 state=19

node tools/verify-batch-plan.mjs -> PASS V1–V7
node tools/verify-schedule.mjs -> PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B11 -> PASS BATCH-TABLE B11（已实现 9 / 待依赖 1 / 待填 6）
node tools/verify-readers.mjs -> PASS ZERO-READER keys=1743
CODE_COUNT=0
tests/integration/b11/16-no-library-scale.test.mjs = 13152 B（≤ 20000 B）
```

## 最高要求表态

- **2 模块化**：仅改一个用例文件；扫描、白名单、字段路径匹配都是纯函数，未新增产品模块、深引用、继承或模块级可变状态；单文件 12404 B。
- **3 禁止补丁套补丁**：删除路径级豁免后只保留一套字段级白名单机制；没有覆写、兼容层或迁移修缮；同一事实不在多处表示。
- **4 禁止给不存在的东西加判定**：所有白名单字段均来自真实 `createRoutes()` 出面与既有生产语义；注入只在隔离副本验证守卫可见性。
- **5 必须留下良好的修改空间**：以后新增抓取诊断字段只动一张白名单表；新增汇总字段无需新增路径豁免；库域路径与字段封禁各自单点表达。

B11_M1_RED_REDESIGN: allow=52 paths=0 missing=0
