# R275 极限性能优化 Step 2 实机参数采集事实报告

- 批次：B03
- 席位：Group `group/group`
- 基线提交：`7cf0198`
- 采集日期：2026-12-21
- 当前状态：**采集完成 / 待 Astra 分析 / 未验收 / 未发布**
- 执行依据：`artifacts/B03/circle-y123-20261218/perf-step1-astra-collection-plan.md`
- 聚合结果：`artifacts/B03/circle-y123-20261218/perf-step2-facts/summary/aggregate.json`
- 原始证据：`artifacts/B03/circle-y123-20261218/perf-step2-facts/runs/`
- 证据清单：`artifacts/B03/circle-y123-20261218/perf-step2-facts/evidence-manifest.json`、`evidence-manifest.csv`

本报告只记录实测事实、原始采样入口、失败/缺测样本和 WARNING，不包含根因判断或优化方案。除特别注明外，耗时单位为 ms，百分位为最近秩法；进程 CPU `%` 为单核百分比，可超过 100%。

## 1. 环境、隔离与完整性

环境事实见 `perf-step2-facts/environment.json`：

| 项目 | 实测值 |
| --- | --- |
| OS | Windows 10，版本 10.0.19045 |
| CPU | AMD Ryzen 7 4800H，7 核 / 14 逻辑处理器，报告 MaxClockSpeed 2900 MHz |
| 内存 | 34,222,706,688 bytes（约 31.87 GiB） |
| Node.js | v24.21.0 |
| Python | 3.10.3 |
| gallery-dl | 1.32.22 |
| 浏览器 | Chrome 158.0.8127.108；Edge 159.4402.55 |
| 显示 | 1920×1080；AppliedDPI=119，换算 1.2396 |
| 电源计划 | 平衡 |
| WSearch | Status=4（运行），StartType=2（自动） |
| Defender 当前状态 | 缺测；`Get-MpComputerStatus` 返回 HRESULT `0x800106ba` |
| 生产端口 3001 | 采集结束时无监听记录 |

源库完整性：

- `.data/r275.db`：3,375,947,776 bytes，SHA-256 `9875F3E2C4C0BA2179FE95B0BCDF583DD01D9D9DE6751996B0BE4BE0D59E1C44`
- `.data/r275.db-wal`：991,045,432 bytes，SHA-256 `54DEFE1C34A7087E7C31B9D66D3EE590F121F129E6BBDA2E3BE4EB9273CE5C47`
- `.data/r275.db-shm`：1,933,312 bytes，SHA-256 `104E76CE9E3328C6AAF0B491C93F61F3A30C441F19B5251A6C00CC6BE22F8DE2`
- 采集前后三个文件的字节数、mtime 和 SHA-256 一致；见 `source-db-hashes-before.json`、`source-db-hashes-after.json`。
- `.data` 目录共 213,461 个文件、9,711,921,105 bytes。
- 未修改 `src/`、`tests/` 或 `.data/r275.db`；未启动生产服务。
- 82 个临时 run 目录归档后已无隔离 `data` 目录；只保留日志、摘要和采样证据。临时根为 `D:\tmp\r275-perf-step2-20261221`。
- 原始证据归档共 990 个文件、1,339,746,478 bytes，排除 `browser-profile` 和 `data` 目录。

## 2. 双击启动与 S0 持续观测

S0 通过 `启动瀑布流.lnk` 触发，5 次正式运行使用隔离端口 3331–3335；前 4 次观测 60 秒，第 5 次观测 600 秒。

### 2.1 双击到服务和首屏

- 快捷方式触发到 Node 服务 PID 被观察到：1,754–1,834 ms（5 次）。
- 快捷方式触发到首个 `/api/health` 200：min 7,108.234 / p50 7,266.797 / p95 7,639.002 / max 7,639.002 ms。
- 首个 `/` 请求：p50 20.726 ms。
- 首个 `/api/waterfall` 请求：min 1,599.290 / p50 1,864.433 / p95 2,428.150 ms。
- 浏览器 UA 发出的 `/` 请求服务端耗时：p50 1,783.566 / p95 5,301.562 ms。
- 浏览器 UA 发出的 `/api/waterfall` 请求服务端耗时：p50 1,025.747 / p95 1,308.006 ms。
- 浏览器 UA 发出的首个 `/api/cover/:workId` 请求服务端耗时：p50 746.566 / p95 811.748 ms。

### 2.2 事件循环延迟

探针每 10 ms 采样，`threadId=0` 为 Node 主线程事件循环探针。

| 区间 | 样本数 | p50 | p95 | p99 | max | >50 ms | >100 ms | >250 ms | >500 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 冷启动 0–60 秒（5 轮合并） | 31,340 | 15.655 | 16.118 | 18.606 | 4,833.416 | 118 | 103 | 70 | 43 |
| 稳态（5 轮合并，第 5 轮持续 600 秒） | 45,286 | 15.558 | 26.941 | 314.624 | 9,790.487 | 1,466 | 980 | 731 | 113 |

### 2.3 进程 CPU、线程、内存、磁盘

Node 进程采样见各 `s0-run-*/evidence/process.jsonl`、`threads.jsonl`、`counters.jsonl`。

| run | 观测时长 | Node 进程 CPU p95 / max | 机器 CPU p50 / max | 最大 Working Set | 最大线程 / 句柄 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 60 s | 199.225% / 210.682% | 25.108% / 70.560% | 520,245,248 bytes | 52 / 362 |
| 2 | 60 s | 200.003% / 220.135% | 26.437% / 67.379% | 453,681,152 bytes | 87 / 386 |
| 3 | 60 s | 200.406% / 213.674% | 25.081% / 74.217% | 429,228,032 bytes | 54 / 360 |
| 4 | 60 s | 203.466% / 209.112% | 27.904% / 65.702% | 503,848,960 bytes | 51 / 360 |
| 5 | 600 s | 196.070% / 232.451% | 37.779% / 100.000% | 1,308,844,032 bytes | 79 / 644 |

- 第 5 轮线程 CPU 累计增量前两位：线程 123596 为 502,015.625 ms（峰值 100%），线程 133964 为 22,031.250 ms（峰值 100%）。
- 线程采样不包含线程名称，WPR/ETW 也未成功；因此无法仅凭本批数据把某个 OS 线程确定为 V8 主线程。上表“Node 进程 CPU”是进程级实测。
- 磁盘队列长度 p50：各轮 1.524–1.909，第 5 轮为 0.066；全批最大 4.885。
- 第 5 轮检查点：T+60 health 0.914 ms、artist waterfall 1,129.728 ms；T+300 health 415.077 ms、artist waterfall 2,245.942 ms。
- T+60 到 T+300，隔离库 `r275.db` 从 3,375,947,776 增至 3,376,529,408 bytes（+581,632），WAL 保持 991,045,432 bytes，SHM 从 32,768 增至 262,144 bytes。

## 3. S1 启动后立即浏览与 60 秒后浏览

5 次正式运行，端口 3341–3345；每轮立即阶段 5 个样本、60 秒后阶段 5 个样本，共各 25 个样本。

| 指标 | 立即阶段 p50 / p95 | 60 秒后 p50 / p95 | 失败/缺测 |
| --- | ---: | ---: | --- |
| `/api/waterfall` | 1,820.864 / 6,338.083 | 2,982.790 / 4,455.302；max 10,596.282 | 0 / 0 |
| `/api/waterfall/page` | 8.766 / 68.884 | 117.300 / 1,168.088 | 0 / 0 |
| cover schedule | 8.361 / 445.161 | 28.548 / 335.674；max 8,535.069 | 0 / 1（status=null） |
| 首张封面 | 1,530.101 / 1,726.616 | 1,975.367 / 3,393.941 | 0 / 0 |
| 10 张封面 wall | 1,627.072 / 2,129.134 | 1,978.823 / 3,399.848 | 0 / 0 |
| 浏览器 ready | 2,636.929 / 3,185.567 | 4,749.577 / 5,624.815 | 0 / 0 |
| 浏览器首卡 | 3,607.339 / 4,190.145 | 6,242.316 / 7,081.685 | 0 / 0 |
| 浏览器 10 张封面 | 4,592.999 / 5,264.269 | 7,329.765 / 8,417.151 | 未达 10 张：0 / 0 |

60 秒后唯一 schedule 异常为 `s1-run-1`：status=null、耗时 8,535.069 ms、bytes=0。

## 4. S2 有缓存画师切换

5 次正式运行，端口 3361–3365；高缓存画师 24、低缓存画师 922。每轮切换前审计 40 项：画师 24 为 40/40=100%，画师 922 为 0/40=0%（5 轮均一致）。

切换使用产品 hash 路由 `#/artist/:id`，摘要记录 `navigationMethod: "hash-route"`；不是点击画师面板行的交互路径。

| 指标 | 高缓存（50 次） | 低缓存（50 次） |
| --- | ---: | ---: |
| 选择到可交互 p50 / p95 / max | 8,117.305 / 106,523.197 / 117,329.283 | 6,393.640 / 8,919.187 / 11,263.472 |
| 首个可交互封面 p50 / p95 | 9,062.536 / 40,719.156 | 9,964.380 / 13,523.171 |
| 首个封面缺测 | 6 | 9 |
| 10 张封面 wall p50 / p95 | 1,612.766 / 4,328.124 | 2,324.765 / 5,019.426 |
| 10 张封面状态 | 490×200，10×null | 432×200，2×404，66×null |
| 详情完成耗时 p50 / p95 | 583.954 / 967.160 | 422.728 / 862.065 |
| 详情状态 | 50×502 | 48×200，2×null |
| 翻页 p50 / p95 | 63.703 / 529.826 | 174.833 / 506.626 |

封面和详情单请求超时为 5 秒；超时/未达样本保留为 null，没有从统计中剔除。

## 5. S3 后台任务状态下的前台切换

5 次正式运行，端口 3381–3385。每轮开始时数据库任务状态均为：

- crawl_task：done 491、failed_retryable 1,461、queued 1,023、running 574。
- rescan_queue：done 1、queued 483、running 431。
- similarity_round：completed 920、running 15。
- download_task：completed 8、failed 1。
- crawl_task_event：977,298 行。

初始页面加载：p50 3,067.006 / p95 6,274.277 ms。20 次切换全部为 completed。

| 指标 | 20 次汇总 |
| --- | ---: |
| 可交互 p50 / p95 / max | 3,505.055 / 30,114.043 / 105,154.297 |
| 画师 922（高缓存）可交互 p50 / p95 | 6,048.086 / 105,154.297 |
| 画师 490（低缓存）可交互 p50 / p95 | 2,669.327 / 6,837.465 |
| 首封面 p50 / p95 | 4,371.470 / 31,387.597 |
| 首封面缺测 | 1（封面状态记录共 200 个，均为 200） |
| 详情完成 p50 / p95 | 197.082 / 10,001.739 |
| 详情状态 | 18×200，2×null |
| 翻页 p50 / p95 | 32.789 / 156.014 |

`s3-run-1` 结束时 crawl_task 已从初始状态变为 done 491、failed_retryable 651、queued 2,046、running 364；其余 4 轮结束时任务状态与开始状态相同。该差异原样保留。

## 6. S4 详情快速连续切换

5 次正式运行，端口 3401–3405。每轮清空隔离 preview cache；观测到缓存容量上限 16，因此预热 16 项，再以 50 ms 间隔连续发起 20 个详情请求。

- 预热 80 次：77×200；1×502（54,094.836 ms）；2×timeout（60,012.447、60,013.304 ms）。
- 预热耗时 p50 4,861.129 / p95 54,094.836 / max 60,013.304 ms。
- 快速切换 100/100 返回 200，耗时 p50 118.277 / p95 25,530.475 / max 53,114.041 ms。
- 100 次 current 状态：running 10、idle 71、waiting_current 19；`current=true` 29 次。
- 前一个详情状态共 95 条：running 10、idle 71、waiting_background 14；`current=true` 0 次。
- current `queuedForMs` 有值 29 条：p50 206 / p95 548 / max 632 ms；其余 71 条为 null。
- `run-1` 额外执行 20 次顺序详情加载，20/20 返回 200；`run-2` 至 `run-5` 未执行该补充项。
- 每轮结束后 preview 缓存文件数为 32。

## 7. S5 翻页与封面调度

有效轮次为 1、2、4、5、6，共 100 页 cached 与 100 页 uncached。有效轮缓存审计：cached 每轮 40 项中至少 39 项命中；uncached 每轮 0/40。第 3 轮 cached 审计为 0/40，作为前提失败保留，不进入 100 页统计。

| 指标 | cached（100 页） | uncached（100 页） |
| --- | ---: | ---: |
| 翻页耗时 p50 / p95 / max | 56.020 / 2,736.778 / 11,123.819 | 5.064 / 6,489.694 / 94,553.809 |
| 翻页失败 | 1（status=null，8,046.805 ms） | 0 |
| schedule 失败 | 0 | 0 |
| 首封面 p50 / p95 | 4,003.068 / 4,018.377 | 4,007.584 / 4,016.963 |
| 第 10 张封面 p50 / p95 | 4,012.128 / 5,045.372 | 5,023.270 / 5,041.966 |
| 全部封面 p50 / p95 | 4,042.312 / 5,056.470 | 5,028.206 / 5,047.132 |
| 封面状态 | 1,908×200，1,992×null | 76×200，3,864×null |
| 重复 key | 0 | 0 |

有效页绝大多数 schedule 返回 `visible=10, imminent=10, rest=20`、itemCount=40；另有 itemCount=39（各 20 页）、itemCount=32（各 5 页），cached 失败页 itemCount=0。封面单请求超时为 5 秒。

## 8. S6 相似度规模测试

每个规模 32/128/256/512 在隔离库上执行 5 个独立 worker，共 20 个 worker，全部退出码 0。输入是画师 922 的真实缓存图片字节，调用生产 `metricsOfPair`、`comparePair` 和 `savePairFacts`；pair 使用负值合成 workId、pageKey=null、roundId=null，每个 worker 使用唯一合成 ID。

| 图片数 | pair 数 | compute p50 / p95 | write p50 / p95 | total p50 / p95 | 单 pair p95：worker p50 / 最大 | CPU 平均核数范围 | RSS 增量最大 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 32 | 496 | 388.752 / 826.077 | 12.265 / 18.392 | 398.947 / 844.469 | 0.269 / 3.013 | 0.925–1.558 | 11,112,448 bytes |
| 128 | 8,128 | 1,993.333 / 2,141.258 | 81.334 / 99.837 | 2,074.340 / 2,241.095 | 0.167 / 0.233 | 1.221–1.422 | 24,621,056 bytes |
| 256 | 32,640 | 6,764.031 / 6,966.281 | 364.701 / 438.690 | 7,084.520 / 7,347.672 | 0.209 / 0.214 | 1.446–1.528 | 68,104,192 bytes |
| 512 | 130,816 | 21,287.004 / 25,274.208 | 1,671.910 / 2,115.032 | 22,958.914 / 27,389.240 | 0.211 / 0.259 | 1.557–1.617 | 138,850,304 bytes |

- 所有 worker 记录的 WAL 写入前后差均为 0 bytes；实际 `writeMs` 和写入 pair 数见上表。
- 并发前台探针：health p95 分别为 576.776 / 367.206 / 363.743 / 417.192 ms；waterfall p95 分别为 3,298.873 / 2,964.254 / 3,848.281 / 4,304.673 ms。
- 每 worker 原始逐 pair 耗时在 `runs/s6-*/evidence/s6-*-run-*-pairs.json`。

## 9. S7 Python 子进程 churn

5 次正式运行，使用本机临时 HTTP fixture 端口（`listen(0)` 分配）。每次约 80 秒，生命周期事件记录为 spawn 87 / exit 87；5 次合计 435 spawn / 435 exit，观测频率约 1.09 spawn/s。

每轮阶段：

| 阶段 | 请求数 | 无错误数 |
| --- | ---: | ---: |
| sameKey | 100 | 100 |
| differentOrigin | 20 | 20 |
| differentAccount | 20 | 20 |
| differentProxy | 20 | 0 |
| differentTimeout | 20 | 0 |
| idleCapacity | 25 | 25 |

- idleCapacity 后存活 Python 进程：23 / 22 / 23 / 23 / 24；最终 retire 后 5 轮均为 0。
- 每轮 205 个请求，40 个按构造产生 proxy/timeout 错误；请求耗时 p50 3.353–4.475，p95 1,014.012–1,015.801，max 1,019.726–1,112.081 ms。
- 快照中 225 个去重 Python PID 的累计 CPU：min 0.75 s / p50 0.84375 s / p95 0.96875 s / max 1.125 s；峰值 Working Set 38,068,224–38,195,200 bytes，最大线程数 5。
- 快照只覆盖阶段边界的 225 个 PID；其余 spawn 的逐进程生命周期 CPU 没有连续记录。

## 10. S8 启动/恢复/稳态对比

3 种构造状态各 5 次，端口 3441–3445、3451–3455、3461–3465。每轮启动后探测 20 秒：约每 200 ms 请求 health，每 5 秒请求一次画师 922 waterfall，每 2 秒记录 DB 状态。

状态构造事实：

- `just-started`：不额外写状态，保持隔离库原始状态：crawl done 491 / failed_retryable 1,461 / queued 1,023 / running 574；rescan done 1 / queued 483 / running 431；similarity completed 920 / running 15。
- `static-background`：将任务置为完成：crawl done 3,549；rescan done 915；similarity completed 935。
- `unfinished-round`：将前 300 个 crawl task、前 100 个 rescan queue 置为 queued，前 3 个 similarity round 置为 running；构造后 crawl done 370 / failed_retryable 1,365 / queued 1,297 / running 517；rescan done 1 / queued 528 / running 386；similarity completed 917 / running 18。

| 模式 | 首次 health p50 / max | health 样本 | health p50 / p95 / max | 非 200 health | waterfall p50 / p95 / max |
| --- | ---: | ---: | ---: | ---: | ---: |
| just-started | 131.530 / 191.488 | 339 | 1.004 / 1.690 / 11.443 | 0 | 1,071.256 / 1,691.612 / 1,727.976 |
| static-background | 18.684 / 4,216.537 | 275 | 0.938 / 1.583 / 4,014.690 | 2 timeout | 1,070.395 / 2,828.014 / 3,340.088 |
| unfinished-round | 163.249 / 248.277 | 314 | 0.968 / 1.694 / 4,016.783 | 1 timeout | 1,044.613 / 1,698.606 / 2,800.647 |

3 个非 200 health 均为 `request_error`、`error="timeout"`、耗时约 4,014–4,017 ms，原始记录保留。

## 11. SQLite 库存、重放与锁错误

### 11.1 库存

见 `perf-step2-facts/sqlite/sqlite-inventory.json`、`schema.sql`。

- `page_count=824207`、`page_size=4096`、`freelist_count=0`、`journal_mode=wal`、`cache_size=-2000`、`wal_autocheckpoint=1000`、`schema_version=1443`、`user_version=51`。
- 库存连接读取 `busy_timeout=0`；这是该库存连接的 PRAGMA，不等同于服务运行连接配置。
- 核心行数：`similarity_pair` 11,367,992；`artist_profile_key` 5,600,519；`crawl_task_event` 977,298；`work` 349,635；`crawl_work` 265,275；`local_file` 24,360；`crawl_round` 3,851；`crawl_task` 3,549；`similarity_round` 935；`download_task` 9。
- `sqlite_stat1` 不存在。

### 11.2 只读查询重放

以下均为隔离原始副本上的只读重放耗时，`replayOnly=true`，不是服务真实 HTTP/事务延迟。

| 查询 | 行数 | p50 | p95 | max |
| --- | ---: | ---: | ---: | ---: |
| waterfall first view released input | 0 | 0.012 | 0.025 | 0.066 |
| page seek released input | 0 | 0.010 | 0.012 | 0.015 |
| artist selection | 1 | 0.006 | 0.006 | 0.008 |
| crawl claim | 0 | 0.020 | 0.026 | 0.097 |
| crawl task event | 801 | 0.995 | 1.250 | 1.763 |
| cover local file facts | 7 | 0.014 | 0.019 | 0.034 |
| similarity completed pair | 1 | 0.008 | 0.023 | 0.025 |
| preview detail local file facts | 140 | 0.165 | 0.177 | 0.210 |

全轮次 released loop：3,851 个 round、画师 922 共 1,016 行；5 次重放 p50 41.048 / p95 88.039 / max 88.039 ms。

### 11.3 锁/忙错误

- 在 69 个服务 `server-console.log` 中检索 `SQLITE_BUSY|database is locked|SQLITE_LOCKED|SQLITE_IOERR|busy_timeout|SQLITE_FULL|SQLITE_CORRUPT`，匹配数为 0。
- 本批没有对真实运行中的单次 SQLite 读、写或锁等待做逐事务计时；真实写耗时只有 S6 的合成 pair 批量写入，读耗时只有上述只读重放。

## 12. WPR/ETW、Node trace 与 CPU 线程采样

- `wpr.exe -start CPU -filemode` 失败，退出状态 `3310899217`，错误码 `0xc5585011`；系统返回“Failed to enable the policy to profile system performance”。
- 未生成 `.etl`，没有 ETW/WPR CPU 栈样本；失败原始日志见 `runs/wpr-observation/evidence/raw-command-log.txt`。
- `s0-run-1/evidence/node-trace-%pid.json` 存在，大小 1,369,707 bytes。
- 可用的 CPU 数据为：Node 进程级 CPU、Windows 线程 CPU 累计差值、进程 Working Set/Private Bytes/线程/句柄、系统计数器、S7 Python 快照 CPU。

## 13. 失败样本、缺测与 WARNING

1. **S0 检查点缺失**：4 个 60 秒轮没有 T+300/T+600；600 秒轮只有 T+60、T+300 检查点，T+600 检查点缺失。第 5 轮事件循环探针日志持续到启动后约 601.4 秒。
2. **S0 端口占用失败样本**：`s0-run-5-failed-port3325` 因端口 3325 已占用保留，不计入 5 次正式启动统计。
3. **Node 主线程 CPU 归属限制**：事件循环延迟明确来自 `threadId=0`；但线程快照没有线程名称，WPR/ETW 又失败，无法从现有数据确定哪个 OS 线程是 Node 主线程。报告提供的是 Node 进程 CPU 和原始线程 CPU 排名。
4. **WPR/ETW 缺测**：无 `.etl`、无 CPU 栈、无 native/libuv/sharp 线程栈归属。
5. **S1 失败样本**：60 秒后阶段 1 个 cover schedule 为 status=null、耗时 8,535.069 ms。
6. **S2 交互口径**：使用 `#/artist/:id` hash 路由，不是点击画师面板行。高缓存详情 50/50 为 502；封面/详情超时保留为 null。
7. **S2 前提失败样本**：`s2-490-run-*`、`s2-922-residual-run-*`、`s2-in-server-purge-run-*` 等预试样本因低缓存命中率未低于 20% 而未计入正式统计；原始摘要保留在 `runs/`。
8. **S3 首次尝试失败**：`s3-run-1-failed-timeout` 保留，不计入 5 次正式轮次。
9. **S4 预热项数**：观测到 preview 缓存容量上限为 16，因此预热 16 项而非 20 项；快速切换仍为 20 项。预热有 1 个 502、2 个 timeout。20 项顺序加载补充只执行了 `run-1`。
10. **S4 中断样本**：`s4-run-2-interrupted` 保留，不计入正式 5 轮。
11. **S5 前提失败**：`run-3-cached` 审计 0/40，已排除正式统计；`s5-run-4-cached-interrupted` 保留为中断样本。
12. **S5 null 计数**：封面单请求超时 5 秒；正式 100 页 cached 记录 1,992 个 null、uncached 记录 3,864 个 null，均原样计入失败数。
13. **S6 合成数据限制**：图片字节和比较/存储实现来自生产模块，但 pair 为负值合成 workId、pageKey=null、roundId=null；不代表真实 UI 调度或真实相似度 round 生命周期。
14. **S7 differentOrigin 覆盖限制**：脚本使用 `moebooru:http://...` URL；`new URL(...).origin` 对该字符串为 `null`。阶段记录了 20/20 无错误，但未记录每阶段 spawn 数，不能由本批数据证明 differentOrigin 阶段形成了不同 session key。
15. **S7 Python CPU 覆盖限制**：CPU 只记录阶段边界快照中的 225 个 PID，不是 435 个 spawn 的全生命周期连续 CPU。
16. **S7 初始脚本失败**：`s7-run-1-failed-module-path` 保留，不计入正式 5 轮。
17. **S8 首次脚本失败**：首次执行在构造 `unfinished-round` 时因证据脚本给无参数 SQL 传参而中止，记录在 `_driver-logs/s8-driver.log`；修正脚本后重新完整采集 5 轮，最终 15 轮均有摘要。
18. **S8 超时样本**：static-background 2 个 health timeout、unfinished-round 1 个 health timeout；均保留。
19. **SQLite 重放口径**：所有查询耗时均为 `replayOnly=true`，不能当作真实 HTTP/事务延迟；没有真实运行态锁等待计时。69 个服务日志中未检索到锁/忙错误字符串，但日志检索不等于全量锁监控。
20. **环境缺测**：`Get-MpComputerStatus` 当前失败，Defender 状态无法确认；WSearch 已确认运行。

## 14. 原始证据索引

- `perf-step2-facts/summary/aggregate.json`：S0–S8、SQLite 重放、WPR 汇总。
- `perf-step2-facts/runs/`：82 个 run 目录的摘要、JSONL、服务日志、进程/线程/计数器/HTTP/事件循环采样和 driver 日志。
- `perf-step2-facts/evidence-manifest.json` / `.csv`：归档文件大小、mtime、SHA-256。
- `perf-step2-facts/sqlite/sqlite-inventory.json`、`schema.sql`、`sqlite-replay.json`：库存、schema、查询计划和只读重放。
- `perf-step2-facts/environment.json`、`source-db-hashes-before.json`、`source-db-hashes-after.json`：环境与源库完整性。
- `perf-step2-facts/runs/wpr-observation/evidence/`：WPR 失败命令日志。
