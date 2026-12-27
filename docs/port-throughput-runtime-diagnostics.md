# 端口吞吐偏低与运行时卡顿检查事实记录

- **检查日期**：2026-12-24
- **目标进程**：本地服务 `127.0.0.1:3001`（`pid: 79216`）
- **数据来源**：`.data/r275.db`（只读查询）、`.data/perf-diagnostics/runtime.ndjson`、`src/server/platform/request-interval.js`、`src/server/platform/limits.js`、HTTP 接口实测探活
- **检查范围**：排除外部网络因素，聚焦代码调度、主线程事件循环、SQLite 查询与队列运行时状态

## 1. 核心结论

全站各端口 5 分钟实际请求量仅达到理论上限（`300,000 ms / requestInterval`）的 **18%–56%**，未达到 90%，且全端口 `HTTP 429` 计数均为 **0**。排除网络问题后，实测确认的非网络瓶颈主要有四点：

1. **Node.js 主线程事件循环严重卡顿**：5 分钟内全站所有端口同时停摆（`>= 2 秒`无任何请求）**24 次**，累计冻住 **100 秒**（占总时长 1/3）；17.6 分钟内主线程平均延迟 **623 ms**、p99 **3,006 ms**、峰值 **8,502 ms**。
2. **前端高频轮询的重接口持续阻塞主线程与 SQLite**：`/api/artist-panel` 均耗时 **2.90 秒**，`/api/notifications` 均耗时 **2.14 秒**，`/api/dashboard/runtime` 出现单次 **18.3 分钟**卡死与 10 秒探活超时。
3. **后台活跃任务持续堆积未释放**：`activeTaskCount` 在 17.6 分钟内从 **1,104** 单调涨到 **2,026**（净增 922 个），`crawl.run_tasks` 与 `crawl.rescan_pump` 存在多实例长期挂起，进程内存升至 **2.27 GB**。
4. **个别端口存在任务供给断档与任务类型偏移**：`R34:8500` 出现 37–70 秒空档；`Y:9100` 近 5 分钟全在拉封面/详情（0 次目录翻页）。

## 2. 端口配置间隔与 5 分钟实测吞吐

| 平台 / 端口 | 配置间隔 (`request-interval.js` / `limits.js`) | 5 分钟实测占理论值比例 | 429 次数 | 实测异常说明 |
| :--- | :--- | :--- | :--- | :--- |
| P | 1,600 ms（慢批）/ 1,000 ms（大批量二进制） | 52%–56% | 0 | 受主线程全局停摆拖累 |
| SKEB | 1,500 ms（`firstPartySources` 默认） | 54% | 0 | 受主线程全局停摆拖累 |
| BLUESKY | 1,500 ms（`firstPartySources` 默认） | 53% | 0 | 受主线程全局停摆拖累 |
| R34 | 1,000 ms | 38%–40%（`8500` 端口后续跌至 12%） | 0 | `R34:8500` 出现 37–70 秒完全无任务空档 |
| D | 800 ms | 32%–37% | 0 | 间隔较短，对主线程卡顿更敏感 |
| G (`7897`) | 400 ms | 25%–29% | 0 | 400 ms 高频间隔在 623 ms 均延迟下严重漏拍 |
| Y | 800 ms | 18%–27% | 0 | `Y:9100` 近 5 分钟 0 次目录翻页，全为封面/详情 |
| TWITTER | 3,000 ms | 12%–30% | 0 | 吞吐偏低 |

其他已核对配置间隔：`S` 800 ms、`DEVIANTART` 3,000 ms、`TUMBLR` 2,000 ms、`WEIBO` 2,000 ms。

## 3. 主线程卡顿与全站同时停摆证据

### 3.1 `port_observation` 300 秒全局同时停摆统计
- 全站所有端口合并计算，出现 `gap >= 2,000 ms`（任意端口均无观测记录）共 **24 次**，累计 **100 秒**（占 300 秒窗口的 33%）。
- 单次全局停摆时长 Top 10：`6,875 ms`、`6,786 ms`、`6,258 ms`、`5,383 ms`、`5,192 ms`、`5,072 ms`、`4,338 ms`、`3,976 ms`、`3,961 ms`、`3,885 ms`。

### 3.2 `runtime.ndjson` 事件循环指标（`pid: 79216`）
- 统计区间：时间戳 `1798100315598` 至 `1798101371570`（约 **17.6 分钟**），共记录 **94 条** `event-loop.sample`、**266 条** `stall.snapshot`（平均每分钟约 15 次卡顿告警）。
- 17.6 分钟聚合值：
  - `event-loop` 平均延迟（`elMeanAvg`）：**623 ms**
  - `event-loop` p99 均值（`elP99Avg`）：**3,006 ms**
  - `event-loop` 单次峰值（`elMaxPeak`）：**8,502 ms**
- 尾段单次采样实测值曾达到：`meanMs: 1,047.6 ms`、`p99Ms: 2,772.4 ms`、`maxMs: 2,772.4 ms`。

## 4. 高频 HTTP 接口耗时统计（17.6 分钟窗口）

| 接口路径 | 请求次数 | 累计耗时 | 平均耗时 | 单次峰值 | 备注 |
| :--- | ---: | ---: | ---: | ---: | :--- |
| `GET /api/dashboard/runtime` | 3 | 2,259.2 s | 753.1 s | 1,099.7 s（18.3 分钟） | 实测探活 10,002 ms 超时 |
| `GET /api/artist-panel` | 167 | 484.7 s | 2.90 s | 10.01 s | 前端高频轮询 |
| `GET /api/notifications` | 168 | 359.6 s | 2.14 s | 8.17 s | 前端高频轮询 |
| `GET /api/platform/connection` | 2 | 3.29 ms | 1.65 ms | 1.84 ms | 轻量对照接口，正常极快 |

补充轻量探活结果（卡顿间隙测得）：`GET /` 为 **330 ms**，`GET /api/platform/ports` 为 **239 ms**。

## 5. 后台活跃任务堆积、队列与内存快照

### 5.1 活跃任务趋势与挂起分布
- `activeTaskCount` 在 17.6 分钟窗口内从 **1,104** 单调增长至 **2,026**（净增 **+922**，约 **52 个/分钟**）。
- 最新 `stall.snapshot` 中列出的最早未退出任务分布：
  - `crawl.run_tasks`：**11 个**（多实例在约 1 小时前相隔 ~50 ms 连续启动并持续挂起）
  - `crawl.rescan_pump`：**10 个**
  - `startup.profile_refresh`：**1 个**
  - `startup.library_verify`：**1 个**
  - `startup.dedup_backfill`：**1 个**

### 5.2 队列与内存状态（最新 `stall.snapshot`）
- **队列**：
  - `rescanQueue`：`queued: 704`、`running: 179`、`failedRetryable: 0`、`total: 883`
  - `crawlTasks`：`queued: 294`、`running: 179`、`yielding: 0`
  - `coverQueue`：`queued: 0`、`running: 68`、`retrying: 183`
  - `detailQueue`：`running: 0`、`waiting: 0`
  - `download`：`running: 0`、`queued: 0`
  - `crawlEngine.hasPortWaiters`：`false`
  - `gates`：`importPending: false`、`saveHeld: false`
- **内存**（尾段快照）：
  - `rss`：**2.27 GB**（`2,268,315,648` bytes）
  - `heapUsed`：**552 MB**
  - `external`：**444 MB**
  - `arrayBuffers`：**425 MB**

## 6. 已排除项与历史去重补扫状态核查

- **排除 `dedup-backfill.js` SQL 扫表阻塞**：对 `pairChunkStmt`（`WHERE artist_id = ? AND rowid > ? ORDER BY rowid LIMIT 512`）执行 `EXPLAIN QUERY PLAN`，确认走索引 `idx_similarity_pair_artist (artist_id=? AND rowid>?)`；在 `similarity_pair` 行数最多的画师 `artist_id 582`（**10,786,253 行**）上实测单次查询仅 **2 ms**。
- **历史去重补扫进展（`.data/r275.db` 只读快照）**：
  - `md5_backfill`：`done`（`cursor_id: 24356`，`processed: 1`，`2026-12-24 15:29:50`）
  - `backlink_backfill`：`done`（`cursor_id: 504936`，`processed: 400113`，`2026-12-24 16:07:59`）
  - `strong_dup_backfill`：正处于 `selected` 画师扫描阶段（`persistCursor: false`，尚未写入状态表），`work_dedup_pair` 中 `strong_visual_v1` 已增长至 `190 strong_dup + 60 not_dup`；`backlink_backfill` 为 `4,038 strong_dup`；`md5_backfill` 为 `1 md5_equal`。
  - `work_version` 级同平台误判检查：`page_leaked = 0`。
- 注：尽管 `dedup-backfill.js` 单次 SQL 很快，但 `startup.dedup_backfill` 与 `startup.profile_refresh`、`startup.library_verify` 当前在后台并行运行，仍会与抓取流程共享主线程与内存。

## 7. 全面代码根因定位（已查清）

1. **主线程 12.4 秒级 C++ 同步阻塞（最核心原因）**：
   - Watchdog 捕获到多次高达 **12,425 ms** 的阻塞，且 `stackCapture: { status: "timeout", totalHits: 0 }`，证明阻塞发生在 V8 之外的同步原生调用（SQLite C 层 + Windows NTFS 刷盘）。
   - `src/server/db.js` 开启了 WAL 模式，但未设 `PRAGMA synchronous = NORMAL` 和 `cache_size`，实际沿用 SQLite 默认值 **`synchronous = FULL (2)`** 与 **`cache_size = -2000`（仅 2 MB）**。面对 **6.8 GB** 的 `.data/r275.db`（WAL 80.1 MB），每一次小事务提交都要触发 Windows NTFS `FlushFileBuffers` 同步刷盘。
   - 同时，`src/server/crawl/engine.js` 的作品处理循环里，每处理完 1 个作品在末尾已 `persist()` 一次，下一轮循环开头又无条件再 `persist()` 一次，导致双倍同步事务提交。
2. **`onCoverReady` 与 `afterTask` 每次结算全扫 23 轮 103,386 条 `gate_pending` 与 150,731 条回执**：
   - 紧接在 12.4 秒阻塞前，日志连续记录了 4 条 `crawl.cover_ready` 事件。每次封面就绪回调都会触发 `record-pairs.js` → `publishing.settle()`（即便该作品重配对失败 `similarityOk = false` 也照样全扫）。
   - 生产库中 `listPublishableRounds()` 返回 23 轮共 **103,386** 条 `gate_pending`（其中仅 1 个大轮就有 **101,398** 条），`listLatestPairReceipts()` 返回 **150,731** 条回执。旧版 `gates.js` 不仅全量查询所有轮次和所有画师，还在 JS 里对 150,731 条回执逐轮遍历、即便 0 条可释放也空跑 SQLite 写事务。
3. **`activeTaskCount` 单调泄漏（1,104 → 3,223）**：
   - `src/server/wiring/crawl-engine.js` 中，每次 `runTasks()` / `rescanQueue.submit()` 唤醒都会外包一层 `perfDiagnostics.trackTask(...)`；而底层 `engine.runTasks()` / `engine.enqueueRescan()` 返回的是同一个长期运行中的单例 Promise，导致每唤醒一次就多挂一条重复活跃记录，长期挂起不释放。
4. **`GET /api/dashboard/runtime` 单次耗时高达 18.3 分钟**：
   - `src/server/platform/cache-governor.js` 的 `scan()` 用 `for ... of` 串行逐个 `await fs.promises.readFile()` 读 `.data/cache/responses` 的 **587** 个小文件。主线程每次被 SQLite 卡住 1–2 秒，串行等待就被放大成 `587 × ~1.8 s ≈ 18.3 分钟`。
5. **项目既有红态核查**：
   - 改动前运行项目既有性能回归与卡顿红绿测试（`tests/unit/perf/*.test.mjs`、`tests/integration/crawl/rescan-sweep-perf.test.mjs`）共 **38/38 全绿**；既有测试数据量较小，未覆盖 6.8 GB 真库、10 万级 `gate_pending`、WAL `synchronous = FULL` 刷盘叠加场景。

## 8. 已落地优化、回归验证与实测对比

以下 8 处修改均已落盘（未重启生产服务 `127.0.0.1:3001`，未写生产库，未提交 Git；所有修改文件均严格 `<= 20,000 B`）：

| 文件 | 优化内容 | 实测效果 |
| :--- | :--- | :--- |
| `src/server/db.js` | 非内存 WAL 库显式配置 `synchronous = NORMAL`、`cache_size = -65536`（64 MiB）、`temp_store = MEMORY` | 独立临时库 300 次小事务提交：**157.8 ms → 12.4 ms**（**12.73x**） |
| `src/server/crawl/engine.js` | 仅在循环首项（`r === start`）做前置 `persist()`，消除每作品双倍重复提交 | 作品循环同步 SQLite 提交次数减半 |
| `src/server/crawl/repository.js`<br>`src/server/crawl/publishing.js`<br>`src/server/crawl/record-pairs.js`<br>`src/server/crawl/gates.js` | `onCoverReady` 仅在确实有 `similarityOk === true` 时触发按 `workIds` 精确落到 `(round_id, artist_id)` 的结算；`afterTask` 按当前画师 `artistIds` 范围结算；`applySimilarity` 利用已有覆盖索引 `idx_crawl_work_release(round_id, release_state, artist_id)` 只查受影响画师，并用 `okOrder` Map 替代 O(15 万) 回执遍历、0 释放跳过写事务 | 6.8 GB 真库只读实测：<br>- `onCoverReady` 失败项：**854.2 ms → 0 ms**<br>- `onCoverReady` 成功项（命中 10 万行大轮）：**854.2 ms → 4.03 ms**（**211.9x**）<br>- `afterTask` 结算查询：**854.2 ms → 88.16 ms**（**9.7x**） |
| `src/server/wiring/crawl-engine.js` | 新增 `trackSingleton` 对复用同一运行中 Promise 的 `crawl.run_tasks` / `crawl.rescan_pump` 去重登记 | 消除重复唤醒导致的 `activeTaskCount` 单调泄漏 |
| `src/server/platform/cache-governor.js` | `scan()` 改为 16 并发分批读取 | 真缓存目录 587 文件全扫仅 **127.7 ms**，避免卡顿下 587 轮串行放大 |

### 回归测试结果
- `tests/unit/perf/*.test.mjs` + `tests/unit/crawl/*.test.*` + 核心抓取集成测试：**189 / 189 通过**
- `tests/integration/crawl/*.test.*` + `tests/unit/similarity/*.test.*`：**345 / 345 通过**
- `tests/unit/platform/cache-governor.test.js` + `91-cache-maintenance.test.mjs` + `egress-whitelist.test.js`：**12 / 12 通过**
- `tests/unit/waterfall/state-holder-registry.test.js`：**3 / 3 通过**
- 8 个改动文件 `git diff --check`：**0 警告**，文件体积均 `< 20,000 B`（最大 `engine.js` 19,586 B、`repository.js` 19,261 B）。
- 注：生产进程 `127.0.0.1:3001` 保持原样未重启，待你手动重启后上述优化即生效。

## 9. 重启后线上稳态实测（`pid: 143804`）与第二轮收口修复

### 9.1 第一轮优化重启后的 5 分钟稳态实测（~18:29–18:34 +09:00）
- **事件循环（`runtime.ndjson`，29 组样本）**：
  - 平均延迟：**623 ms → 42.9 ms**（下降 **14.5x**）
  - p99 延迟：**3,006 ms → 133.6 ms**（下降 **22.5x**）
  - 峰值延迟：**8,502 ms → 987.2 ms**（下降 **8.6x**）
- **全库请求停顿（`port_observation`，300 s）**：
  - 5 分钟总请求：**6,101 次**（36 个活跃 站点×端口），`429: 0`
  - `>= 1s` 停顿：**0 次**；`>= 2s` 停顿：**0 次**（原 24 次 / 100 s）；最大停顿：**959 ms**（原 6,875 ms）
- **主力端口 5 分钟满速率（对比 `300,000 / interval`）**：
  - `BLUESKY:7897`：`196 / 200`（**98.0%**）
  - `ARTSTATION:7897`：`195 / 200`（**97.5%**）
  - `R34:7897 / 8500`：`290 / 291`（**96.7%–97.0%**）
  - `D:7907 / 9000 / 9001 / 9002`：`358–361 / 375`（**95.5%–96.3%**）
  - `G:7897`：`691 / 750`（**92.1%**）
  - `TWITTER:7897 / 9201 / 9202 / 9204`：`87–92 / 100`（**87%–92%**）
  - `Y:8377 / 9100–9103`：`192–240 / 375`（**51%–64%**）

### 9.2 稳态巡检发现的残留泄漏与第二轮修复（待下次重启生效）
线上稳态巡检发现 `activeTaskCount` 仍有 **1,606** 条挂起任务（RSS **1,647 MB**），查清为两处残留问题并已修复：

1. **`crawl.cover_ready` 跨画师排队堆积（1,606 条、最长挂起 612 s）**：
   - 根因：`src/server/crawl/record-pairs.js` 的 `onCoverReady({ workId })` 遍历了全部在途 `processing`（约 45 个无关画师任务），并对每个 key 调用 `serializePair(key)` 串行排队，只要任意无关画师的配对慢，就会引发 O(N×M) 链式堆积。
   - 修复：`src/server/crawl/repository.js` 新增 `workArtistId(workId)`（走 `idx_crawl_work_owner` 索引），`record-pairs.js` 在 `processing` 上记录 `artistId`，`onCoverReady` 仅等待同画师的在途任务（无归属时才退化检查全部）。
2. **`crawl.rescan_pump` 仍有 5 条重复记录**：
   - 根因：`enqueueRescan()` 是 `async` 函数，每次调用都会返回新的外层 Promise，绕过了 `promise === getActive()` 去重判断。
   - 修复：`src/server/wiring/crawl-engine.js` 的 `trackSingleton` 在调用 `start()` 前先检查 `getActive()`，已有活跃循环时直接触发唤醒并复用原登记项。

### 9.3 行为级通用回归测试与全量验收
- `tests/unit/crawl/615-independent-queues.test.mjs`：新增行为契约测试，验证画师 1 卡在相似度计算时，画师 2 的 `onCoverReady` 立即完成并释放，不被无关画师阻塞。
- `tests/unit/perf/diagnostics.test.mjs`：新增行为契约测试，验证重复触发 `rescanQueue.submit()` / `runTasks()` 时，活跃任务快照中 `crawl.rescan_pump` 与 `crawl.run_tasks` 各自最多只保留 1 条，结束后归零。
- 全量验证：`tests/unit/perf/*.test.mjs`、`tests/unit/crawl/*.test.*`、`tests/unit/platform/*.test.*`、`tests/unit/state-holder-registry.test.js`、`tests/integration/crawl/*.test.*`、`tests/integration/similarity/*.test.*` 共 **665 / 665 通过**（含 `new-site-gate-stall.test.mjs` 单独复核 4/4）；所有修改文件均 `<= 20,000 B` 且 `git diff --check` 0 警告。
