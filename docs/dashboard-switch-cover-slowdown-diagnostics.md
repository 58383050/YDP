# 切仪表盘回图库封面变慢、WAL 膨胀与长久治理调研记录

- **调研日期**：2026-12-25
- **目标进程**：本地服务 `127.0.0.1:3001`（`pid: 171200`，启动于 `2026/12/24 22:20:10`，运行约 10 小时，内存约 2.01 GB）
- **数据来源**：`127.0.0.1:3001` 只读实测、`.data/perf-diagnostics/runtime.ndjson`（`pid: 171200` 运行遥测）、`.data/r275.db` 只读查询、`.data/r275.db-shm` 头字节解析、`.data/cover` 直读微基准、前后端源码核查
- **关联问题**：同步记录本次排查中确认的 Y 站（Yande.re）目录队列卡死事实，供后续排期统筹

---

## 1. 现象与核心结论

**用户反馈**：相比项目刚启动时，运行一段时间后「切换到仪表盘，再关闭仪表盘回到图库」，封面显示变得特别慢。

**根因一句话**：前端切去仪表盘时**销毁了整个图库并释放全部封面**，关掉仪表盘等于把图库从头冷启动一遍；而服务端有**三个随运行时间与数据量增长而显著变重的瓶颈**叠加触发，导致回图库从刚启动时的秒出退化到十几秒甚至几十秒：

1. **回图库必重跑全量视图构建 `GET /api/waterfall`**：`runtime.ndjson` 实测平均 **11.62 秒**，峰值 **31.53 秒**（现场实测 `7.66–8.19 秒`）。
2. **展开过端口详情的 `GET /api/dashboard/ports` 同步卡死主线程**：展开 4 个端口时单次返回 **6.4 MB JSON**、同步耗时 **6.51 秒**（含 Y/D 端口实测达 **25.04 秒**，`runtime.ndjson` 峰值 **18.08 秒**）。即使立刻关掉仪表盘，前端 `AbortController` 断连也停不掉服务端已在运行的同步计算，后续 `/api/waterfall` 和 `/api/cover` 全部排队等待。
3. **40 张封面全部无缓存重拉，单张平均 565 ms**：后端写死 `Cache-Control: no-store`，前端并发上限仅 3 路；磁盘直读单张封面本身只要 **1.41–1.95 ms**，真正耗时耗在每次请求在主线程同步跑完整的 `previewFacts` 查库与校验。

---

## 2. 实测数据汇总

### 2.1 `runtime.ndjson` 生产遥测（`pid: 171200`）

共记录 **`124` 次 `stall.snapshot` 卡顿告警**；关键接口耗时如下：

| 接口路径 | 请求次数 | 平均耗时 | 单次峰值 | 备注 |
| :--- | ---: | ---: | ---: | :--- |
| `GET /api/waterfall` | 6 | **11,622.6 ms** | **31,526.5 ms** | 回图库重挂载必触发 |
| `GET /api/dashboard/ports` | 30 | **1,134.7 ms** | **18,083.8 ms** | 现场带 `X-Event-Ports` 实测 `6,507 ms`（6.4 MB）/ `25,039 ms` |
| `GET /api/cover/:workId` | 536 | **565.5 ms** | **22,635.8 ms** | 现场单张实测 `349–529 ms`，`localOnly=1` 仍需 `287–315 ms` |
| `GET /api/artist-panel` | 193 | 609.2 ms | 1,551.9 ms | 后台高频轮询 |
| `GET /api/notifications` | 142 | 290.5 ms | 917.2 ms | 后台高频轮询 |
| `GET /api/platform/connection` | 13 | 2.0 ms | 3.1 ms | 轻量对照接口 |

### 2.2 现场分段微基准

| 测量项 | 实测结果 | 说明 |
| :--- | :--- | :--- |
| 磁盘直读 `.data/cover` 单张（`existsSync` + 读 `.meta.json` + 读 `.bin` + `statSync`） | **1.41–1.95 ms** | 3 张实测：`347568_p_p1` 1.60 ms、`347568_p_p2` 1.95 ms、`347762_p_p1` 1.41 ms |
| `GET /api/cover/:workId?localOnly=1`（只读本地缓存） | **287–315 ms** | 与磁盘直读相差 ~300 ms，说明瓶颈不在磁盘读本身 |
| `GET /api/cover/:workId`（常规，连续 5 张） | **3,284 ms**（单张 349–529 ms） | 40 张按前端 3 路并发重拉需 ~5–7 秒 |
| `GET /api/dashboard/ports`（无展开端口） | **583 ms**（41.8 KB） | 仅返回摘要 |
| `GET /api/dashboard/ports`（`X-Event-Ports: 7907,9000,9001,9002`） | **6,507 ms**（6.40 MB） | 同步序列化本次运行全部历史事件 |
| `GET /api/health`（空载间隙 5 次） | `28–277 ms` | 事件循环空载采样 `meanMs ≈ 25 ms`，`p99 ≈ 63–96 ms` |

---

## 3. 逐层根因定位（附代码位置）

### 3.1 前端切页销毁 + 浏览器零缓存
- **`src/web/App.vue:16`**：`<WaterfallPage v-else ... />` 在切到 `DashboardPage` 时被销毁；切回时从 `created() -> init()` 重建。
- **`src/web/waterfall/WaterfallCard.vue:96-102`**：组件销毁时调用 `URL.revokeObjectURL(this.coverUrl)` 释放全部已加载封面。
- **`src/server/cover/routes.js:55`**：响应头写死 `'Cache-Control': 'no-store'` 且无 `ETag`，浏览器无法复用缓存。
- **`src/web/waterfall/cover-api.js:18-22`**：前端模块级并发槽位 `coverReads` 上限为 **3**，40 张封面只能 3 张一组串行排队重拉。

### 3.2 端口历史事件无限累积、同步阻塞主线程
- **`src/server/crawl/port-timeline.js:50, 65, 86`**：每个端口的 `history` 数组只增不减，无上限裁剪；`select()` 暴露 `history: () => history.toReversed()`。
- **`src/server/crawl/port-observer-query.js:260, 320`**：当请求带 `X-Event-Ports` 时，`includeEvents` 为真，把该端口**本次运行以来的全部历史事件**全量倒序映射并 JSON 序列化。
- **随运行时间恶化**：刚启动时历史为空，耗时几毫秒；运行 10 小时后单次响应涨到 **6.4 MB / 6.5–25 秒**，全程同步卡死 Node 主线程。关闭仪表盘触发 `refresh.stop()` 仅取消客户端 `fetch`，无法中止服务端同步执行。

### 3.3 数据库体积、WAL 残留与全量视图投影
- **磁盘体量（`.data/r275.db*`）**：
  - `r275.db`：**7,517.4 MB**（`page_size = 4096`，`page_count = 1,924,442`，`freelist_count = 273,670` 页 ≈ **1.07 GB 空闲页**）
  - `r275.db-wal`：**2,667.0 MB（2.67 GB）**
  - `r275.db-shm`：**5.2 MB**
- **主要大表行数**：
  - `similarity_pair`：**30,754,391**
  - `artist_profile_key`：**5,267,843**
  - `artist_profile_external_link`：**2,020,956**
  - `crawl_task_event`：**1,365,304**
  - `crawl_work`：**788,945**、`artist_profile`：**681,143**、`work_version`：**548,143**、`work_source`：**518,238**、`work`：**369,717**、`local_file`：**24,399**
- **WAL 2.67 GB 核实结论（`.data/r275.db-shm` 实测）**：
  - 实读 SHM 头部：`mxFrame = 943`（当前活跃未回写 WAL 仅 **3.7 MB**），`nBackfill = 0`，`readMarks = [0, 943, 4294967295, 4294967295, 4294967295]`。
  - **关键事实**：当前**并不存在死锁住 WAL 的长读快照**。2.67 GB `-wal` 留在盘上不缩小的原因是：`src/server/db.js` 未设置 `PRAGMA journal_size_limit`，且全仓缺少定期/空闲 `PRAGMA wal_checkpoint(TRUNCATE)`（仅 `src/server/wiring/history-worker.js:10` 启动时执行过一次 `PASSIVE`）。当运行期间发生大事务或长读快照（如 `src/server/backup/daily.js` 备份 7.5 GB 库期间持有只读连接）把 WAL 撑到 2.67 GB 后，即使后续 `wal_autocheckpoint = 1000` 完成了帧复用，SQLite 也不会自动截断物理文件体积。
- **`/api/waterfall` 慢的主因**：每次冷建视图都经 `src/server/wiring/view-worker.js`（`BEGIN` 快照）全量扫描排序投影整库数十万条作品/来源/版本记录，导致平均 **11.6 秒**。

### 3.4 封面接口热路径冗余重查与平铺目录隐患
- **`src/server/cover/routes.js:45`** + **`src/server/http/routes.js:126, 313`**：每张 `/api/cover/:workId` 请求都在主线程同步执行 `publishedPage` → `waterfallDomain.repository.previewFacts(workId, pageKey, { admitted: true })`。
- **`src/server/waterfall/repository.js:135-161`**：`previewFacts` 每次都要查作品准入、查 `work_source`、查 `work_meta` 标签归属（`ownershipOf`）、拉取该画师全部 `local_file`、查 `work_version` 并执行 `selectCardFile`。而磁盘直读缓存文件只要 **1.4–2.0 ms**，大量时间浪费在每张图重复跑完整 SQLite 归属投影上。
- **`.data/cover` 平铺目录隐患**：当前单目录平铺 **333,202 个文件**（`.bin` + `.meta.json`）。目前单文件读取仍 < 2 ms，但继续增长至百万级后 NTFS 目录项查找和备份/遍历开销会显著恶化。

---

## 4. 关联记录：Y 站（Yande.re）目录队列卡死事实（同步存档）

- **现象**：仅 `Y` 站 6 个端口（`8377, 9100–9104`）目录队列持续单调堆积（`q = 544 → 562 → 606`），`lastCat` 全部停留在 `22:42–22:44`（启动后约 22 分钟），之后 8+ 小时无任何目录请求推进，但 `cover`/`detail` 仍偶有通过。
- **已核实证据**：
  - 6 个端口在 `22:42:27–22:44:26` 最后一次 `ajax` 均为 `ok st=200`（合计 748 次目录请求）；`crawl_task_event` 中 `Y` 的 `source_fetched` 最后记录停在 `22:42:44`。
  - 静息时 PID `171200` 到 `8377, 9100–9104` 的 TCP 连接数为 0，且无 `22:44` 残留 `python.exe`。
  - 按 `src/server/platform/site-ports.js:90` 并发上限逻辑推算，6 个 Y 端口的 `route.catalogs` 均已占满 `>= 4`（至少 24 次 `execute()` 未走到 `finally` 释放计数），导致新入队任务永不派发，超时重试（`running_timeout`）继续往 `queues.get('Y').pending` 叠加旧任务。
- **下一步**：需单独排查 `gallery-catalog.js` / `gallery-process.js` / `yandere.js` 中哪条异步路径挂起未 resolve/reject 导致 `site-ports.js` 槽位泄漏。

---

## 5. 长久治理方案（按投入产出与治本顺序）

| 优先级 | 治理项 | 具体改造方案 | 预期效果 |
| :---: | :--- | :--- | :--- |
| **P0** | **端口历史有界化 + 接口拆分** | 1. `port-timeline.js` 内存只保留近期滑动窗口（满足 5 分钟吞吐统计与最近 N 条展示），不再无限 `push` 全量运行历史；<br>2. 把 `/api/dashboard/ports` 的状态轮询与单端口历史明细拆成两个接口，明细按游标分页查 SQLite 已有持久化记录。 | 彻底消除 6–25 秒主线程同步卡死与内存无限增长，无论运行几天仪表盘轮询恒定在毫秒级。 |
| **P0** | **前端图库页切页保活** | 在 `src/web/App.vue` 中把 `WaterfallPage` 从 `v-else` 销毁改为保活（隐藏不卸载，或缓存视图与封面句柄），仅在显式刷新/筛选变更时重建。 | 切仪表盘、审核页再返回图库 **0 秒直出**，不再触发 11 秒 `/api/waterfall` 和 40 张封面重拉。 |
| **P1** | **封面热路径减负 + `ETag` 缓存** | 1. `GET /api/cover/:workId` 命中已有封面缓存时，改用轻量准入/存在性校验（或内存缓存并按画师清理/状态变更失效），不再每张图在主线程跑完整 `previewFacts` + `ownershipOf` + `listFiles`；<br>2. 利用 `cover/cache.js` 已有的 `size + mtime` 生成 `ETag`，响应头由 `no-store` 改为 `private, no-cache` 配合 `304 Not Modified`。 | 单张已缓存封面响应从 **300–565 ms 降至 < 10 ms**，且浏览器免重复传输图片字节。 |
| **P1** | **WAL 体积上限与定期截断** | 1. 在 `src/server/db.js` 打开主库时增加 `PRAGMA journal_size_limit = 67108864`（64 MB）；<br>2. 在后台低负载或日备完成后执行受控 `PRAGMA wal_checkpoint(TRUNCATE)`，防止 2.67 GB `-wal` 长期占盘。 | 物理 `-wal` 长期稳定在 64 MB 以内，释放 2.6 GB 磁盘并降低异常恢复耗时。 |
| **P2** | **`.data/cover` 两级目录分桶** | 封面磁盘路径改为按 `workId` 哈希两级分桶（如 `cover/ab/347568_p_p1.bin`），兼容读旧平铺路径并渐进迁移。 | 避免单目录文件数迈向百万级后的 NTFS 目录性能劣化。 |
| **P2** | **大表瘦身与 `view-worker` 增量投影** | 1. 评估 `similarity_pair`（3,075 万行）与 `crawl_task_event`（136 万行）的保留策略与定期归档/清理；<br>2. 避免每次进入图库都全量重算 37 万作品排序，基于 `PRAGMA data_version` 复用上次冻结投影。 | 首次打开或刷新图库的 `/api/waterfall` 耗时从 11.6 秒级压到亚秒级。 |
