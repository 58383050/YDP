# B03 · Step 3 r5 · 交互优先、详情可靠性与含库批处理

2026-12-22 · Astra · **定向整改已实施，整机性能仍未验收，未发布。**

最有把握的发现是翻页和状态查询都被回链预热挡在 HTTP 回调之前。新计划取消了每批对剩余数据的排序。详情准入修正了 Y/D 慢请求占着两个名额的问题。512 图提交轨峰值中位数下降 6.0%，未达到 v2 建议的 10%。隔离主服务在预热完成后出现新的后台长任务，**首视图和整进程峰值仍有风险**。外网失败率须独立重测。

## 1. 交付、证据和边界

- 已安装用户级 [r275-perf-review](file:///D:/data/codex/skills/r275-perf-review/SKILL.md)。入口含触发范围、红态、隔离、统计与回滚。references/native.md 管迁移和 ABI，scripts/check.mjs 验证路径、工作量、摘要、失败、队列覆盖和内存口径。把维护、测试和 Rust 边界合并在同一评审流程，避免多个 Skill 维护不同阈值。
- 官方 quick_validate.py 通过。自测接受 1 个有效对照、拒绝 9 个变异。[验证与三个文件哈希](perf-step3-r5/skill.log)。[audit.mjs](perf-step3-r5/audit.mjs) 按 r4 留存的输入和落库摘要逐对复核十份 S6 记录，全部通过。这里的零代次错误限无切号、空历史的单轮隔离库。脚本不裁决性能。当前会话已直接按 Skill 文件执行，未实测新会话自动触发。
- 依据 [v2](report-astra-methodology-v2.md) 和 [Group r4](report-group-perf-step4-l2-l3-r4.md)。A 固定 Group 快照 r275-step4-r4-snapshot-20261221-223227，B 为本轮增量。Win64，Node 24.21.0。新证据均在 [perf-step3-r5/](perf-step3-r5/)。独立临时库 r275-r5-1222，图库和备份重定向，主服务探针端口 42879，禁用外网及 Python。未启停生产服务。
- [series.mjs](perf-step3-r5/series.mjs) 每臂独立进程，5 对 A/A，10 对随机平衡 AB/BA，种子 1222。以轮为单位、下中位数、10,000 次配对 bootstrap。[统计脚本](perf-step3-r5/stats.mjs) 与 [原始统计](perf-step3-r5/stats.json) 的 ci 按 2.5%、95%、97.5% 排列。采样和计时分开，未与 L1 并跑。部分计时期间有小规模开发命令，未固定电源或测温。小样本不估计生产 p95/p99。

## 2. S2 与 S4 的共同等待（594、614、638、649–651、94）

r4 画师 24 的高缓存翻页客户端 427.509 ms，服务端 request→finish 0.869 ms。在隔离主服务复现一例 516.286 对 0.967 ms，分配 socket 只用 0.693 ms。V8 中回链 step 占 40,964/63,060 个采样点。SQLite 选 source 索引后临时排序，每 256 条重做。改为 work_source NOT INDEXED，按整数主键向前 seek，保持 Y/D、可信链接、最早来源和同事务游标。EXPLAIN 负例禁止临时排序，原回滚用例保留。

[window.mjs](perf-step3-r5/window.mjs) 建真实冻结视图，与独立 HTTP 客户端在四次 256 行预热时并发打第二页和状态。每轮 8 次响应，游标 1,024，126 个去重回链，索引与翻页摘要跨臂相同。下表为轮中位数再取中位数，时间单位 ms。

|指标|r4|r5|配对比双侧 95% 区间|
|---|---:|---:|---:|
|翻页客户端|637.435|3.328|0.00485–0.00553|
|详情状态客户端|638.904|4.245|0.00616–0.00684|
|两路服务段|0.382|0.357|0.690–1.063|
|四次 SQL 累计|2549.815|1.299|0.00045–0.00054|
|窗口 CPU|2579|16|0.00575–0.01822|

**噪声警告**。A/A 翻页最大漂移 16.8%，主要伴随 SQL 段漂移 16.4%。另五对复查最慢 2,968 ms、最快 2,554 ms，配对偏差仍超过 5%。可确认计划与阻塞机制，绝对收益未过稳定性门。旧驱动 ≤63.703 ms 的正式恢复线仍待 Group 同轨验证。

[fast-anything 快扫](perf-step3-r5/scan.mjs) 仅复制 5 个解析/索引模块，固定 4 万合成行，输出行数 40,000、work_id 和 800,020,000。[A](perf-step3-r5/scan-A.json) → [B](perf-step3-r5/scan-B.json) 的 step 自耗时 1.261 → 0.224 秒，占比 73.2% → 32.4%。剩余 segmentsOf 占 7.1%，整机 C 栈仅 230/49,215。没有可通用的“剩余 5%”清单，未复制可信 URL 语义到第二套解析器。

[server.cjs](perf-step3-r5/server.cjs) 在 health 后等 75 秒，独立客户端发 50 组。A 为 r4，B 已改游标，C 再改账号探活。按同一隔离副本顺序推进，后台进度和总运行时间不同。只用于定位。原始数据为 jobs-A/B/C.json 与对应 -top.log。

|探针|翻页中位 ms|状态中位 ms|首次选画师请求 ms|10 ms 探针最大间隔 ms|进程 maxRSS KiB|
|---|---:|---:|---:|---:|---:|
|A|520.287|521.856|755.578|1307.5|228752|
|B|1.696|2.631|1377.222|7399.8|542360|
|C|1.871|3.712|3352.212|3394.3|642104|

索引走完后暴露账号探活按 5,583 个账号各查归档事件的问题。现只在一次同步枚举内共享归档集合，结算及下一轮重读，避免归档后误探活（145/150/151）。C 栈转至 queuedPriorities 2,977、claimPage 2,252 个样本。下一步按相同未消费积压重放任务领取，逐段量化选中画师优先和 claim 游标、发布、账户映射的分配。禁止暂停后台或减少任务冒充优化。C 的长停顿及 RSS 尚无同工作量结论。

## 3. S4 完整准入与传输（94–100、104、693–706、1087–1088）

r4 两轮 20 位置都来自 Y/D。10/40 失败包括 8 次 HTTP 502、2 次客户端超时。8 次错误响应长度与 timeout 的 JSON 长度 52 一致，但驱动没有保留正文，未把长度当错误分类。原 14/40 个排队快照无法代表完整等待。

1. Y/D 以前拿到站点资格后仍占两项预准入预算直至正文结束。现在真实授予才上报 fetching，释放预准入名额。物理端口、800 ms 起步间隔、账号、速率、429 冷却照旧。未授票通过原 pending 集合移出并恢复，同一任务、同一 promise。已授予删除失败就不能停，已离开工作按详情队列恢复。预取提升传递当前阶段，避免重复下载。
2. 保留第一次排队时刻。finish 记录首授等待、全程、尝试次数、最后授予来源、是否当前和白名单结果。缓存等无授予时等待为 null。park 单独记录。此口径从任务登记至结果，不包括浏览器、HTTP 分派前和绘制，复开同一任务沿用首次时刻。没有逐块落日志。
3. 原 20 秒截断仍持续收包的大图。Y/D 改为 20 秒无有效字节即停止，另设自本次高清取图开始共享的 50 秒图像预算，跨 Y/D 候选扣减。取 50 秒是在实测 60 秒客户端截止内预留 10 秒给其他阶段的工程选择。未改变 P 站策略。此预算不能中断队列、元数据解析、解码或站点限流，因此不承诺端到端硬截止。HTTP 读取沿用现有分块路径，避免拼接后再整图复制。失败保持原分类与回退许可。
4. [rapid.mjs](perf-step3-r5/rapid.mjs) 真实 SQLite、site-ports、HD、缓存、详情队列，模拟直连、虚拟时钟、合成 PNG，每 9 秒一块共 27 秒，绝对时点投递，正序和反序各 20 项。独立于状态轮询，未使用浏览器。20 热格显式设容量 20，只作对照。首轮留存于 [A](perf-step3-r5/rapid-A.ndjson)、[B](perf-step3-r5/rapid-B.ndjson)。计成功要求字节相符且 60 秒内完成。虚拟时钟用于验证顺序与截止，不能用于墙时性能推断。

|预热与间隔|A 成功|B 成功|每轮真实授予/释放|
|---|---:|---:|---:|
|0，50 ms|0/40|40/40|20/20|
|16，50 ms|32/40|40/40|4/4|
|20，50 ms|40/40|40/40|0/0|
|16，150 和 500 ms 各一组|64/80|80/80|每轮 4/4|

这些是故意复现边界的慢体样本，未重现 Group 的全部真实工作量与网络条件。没有把已离开的请求从分母剔除。仍须带错误体白名单、首包、传输和帧提交时刻重跑真实 922，核对旧失败位置 12/14/16/18、末张、最老等待及离开项。

## 4. S6 原生批处理与提交（681、683）

- Win64 Node-API 将每批最多 64 个唯一输入的 2,072 字节指纹写入同一表，Uint16 索引指定最多 32 对。32 对共享左图时从 64 次复制降至 33 次。Rust 栈上 512 字节结果区替代每调用一次的 Vec 和自定义 Win32 堆分配器。读取全部完成才发布，维度或末项越界不写一字，保留单对与双列调用。JS 在所有 await 之后同步填充和消费，不跨调用保留视图。阈值与判定仍在唯一比较器。
- 热批会持续串接微任务。32 项完成后在事务、通知均完成时交还事件循环。小批没有额外尾部等待。未动事务数、持久化等级和 WAL 策略。[重建核验](perf-step3-r5/rebuild.log) 用 rustc 1.100.1 独立目录二次构建，二进制 SHA-256 一致。更新和回滚均需同步 comparator.js、pair.rs 和 pair.node。
- [commit.mjs](perf-step3-r5/commit.mjs) 固定 r4 512 张实图，预载相同字节，真实 provider → executor → comparator → SQLite WAL 空库，分块读回。每轮 135,214 次封面读取、130,816 对、224 命中、4,088 批及 4,088 次提交、0 次单对回退。摘要 4d0ba1d7…af0cba 与 r4 一致。[计算轨](perf-step3-r5/trajectory.ndjson) 另跑 32/128/256/512 图，496/8,128/32,640/130,816 对，19/60/122/224 命中，逐对五指标与判定摘要各自一致。
- 预试 [memory.log](perf-step3-r5/memory.log) 到后半段 external 约 45 MiB 持平，堆容量仍增长。[按批让行](perf-step3-r5/trial-turn.log) 单次峰值 177,692 KiB。已撤回多行 SQL（事务 6.25 秒）、每次重算 SHA（CPU 15.52 秒）、关闭 sharp 缓存（峰值 211,608 KiB）方案。单次探针只作筛选。正式对照比较组合改动，不能把全部收益归给 Rust。

|提交轨每轮指标|r4 中位|r5 中位|配对比双侧 95%|单侧上界|
|---|---:|---:|---:|---:|
|maxRSS KiB|205428|193096|0.873–0.952|0.948|
|结束减起始 RSS bytes|122687488|110415872|0.784–0.912|0.911|
|墙时 ms|10205.38|10280.29|0.967–1.023|1.021|
|CPU ms|13359|13484|0.979–1.034|1.021|
|事务累计 ms|4075.55|4088.51|0.924–1.027|1.011|
|单轮最长批 ms|312.00|317.17|0.968–1.057|1.053|

每千对 CPU 102.12 → 103.08 ms。峰值方向可信，按轮配对比中位 0.927，仍未通过 ≥10% 目标。墙时与 CPU 满足 1.05 保护线，没有证明提速。最长批单侧上界略超线。A/A 峰值 3.0%、墙时 2.6%、CPU 4.2%、RSS 差 4.99%；事务 7.3%、最长批 14.6% 超线，后两项不确定。采样热点仍在 SQLite 事务和逐行写入（[A](perf-step3-r5/commit-A-top.log)、[B](perf-step3-r5/commit-B-top.log)）。Rust 同步工作有界，未在已有 Node、sharp 和 SQLite 之外增加 Tokio、Rayon 或无锁队列。没有证据证明这些线程能减少提交等待。

## 5. 修改、验证与交接

以 r4 快照为基准，以下路径相对 src/server。回滚按行分组保留 r4 前置工作，禁止用整个工作树覆盖。

|边界|文件|
|---|---|
|回链和账号|platform/works/backlink-index.js、account-health/routes.js、wiring/account-health.js|
|站点和详情|platform/site-ports.js、wiring/site-network.js、platform/http-get.js、preview/hd.js、preview/detail-queue.js、preview/cache.js|
|原生和提交|similarity/native/pair.rs、similarity/native/pair.node、similarity/comparator.js、similarity/executor.js|

[新增 r5 测试](../../../tests/unit/perf/r5-priority.test.mjs) 9 项。保留 red-index、red-site-native、red-account、red-turn、red-body、red-prefetch 等红态日志。停滞在原版也能正确失败，作为正控。索引排序、授予与恢复、错误结果、预取共用、慢体与滴流硬截止、越界不发布、归档重读和提交后让行均有断言。开发中隔离服务占用旧 pair.node 导致一次构建发布失败，探针自行退出后重建并复跑。

[直接定向](perf-step3-r5/target-final.log) 35/35 通过，含 P25 8/8、diagnostics 2/2、80-desktop-entry-jxl 3/3、r5 9/9，另含旧原生、准入与比较器回归。

另改 tests/integration/b03/perf-step25-red.test.js 的 P25-04 测试监听。首次 [L1 C](perf-step3-r5-l1-c/validation.json) 195/196，唯一失败为 undici 在请求前报 bad port。本机系统动态端口段 1024–15000 与 Fetch 禁用口重叠，改用既有 tests/integration/_listen.js 的 listenFree。原 20 次 fetch、直方图、计时与阈值不变。A、B 组运行时是原夹具，修订的 P25 已在最终定向及 C 整组覆盖。

[最终详情回放](perf-step3-r5/rapid-final.ndjson) 在预取提升修正后重跑 10 格共 200/200 正确。另将慢头、断连、429、502、401 各注入两次，[faults.mjs](perf-step3-r5/faults.mjs) 经真实 handler 检查外层 502、内部 outcome、失败不入缓存、每次授予释放及日志无原始错误体，[10/10 符合预期](perf-step3-r5/faults.log)。没有把预期故障混入成功率。

|门禁|实测|说明|
|---|---|---|
|[L1 A](perf-step3-r5-l1-a/validation.json)|611 通过、1 跳过、0 失败|148 文件，292.96 s，seq 504 真实 X cookie 用例跳过|
|[L1 B](perf-step3-r5-l1-b/validation.json)|416/416|101 文件，228.37 s|
|[L1 C 复验](perf-step3-r5-l1-c-final/validation.json)|196/196|76 文件，171.37 s|
|[最终 L0](perf-step3-r5-l0-final/validation.json)|PASS|diff、cached、20,000 字节、B03 表、reader、无详情壳扫描|

[L1 去重核对](perf-step3-r5/coverage.log) 命中 308/308 个文件，无映射问题。各组有重叠，不能直接加总。三组均超过 60 秒目标，保留 WARNING。构建有大块提示，桌面入口原有 DEP0190 警告仍在。

### 复验入口与剩余门

[变更清单、字节数和 SHA](perf-step3-r5/manifest.json)。在仓库根目录，$ev 指向本轮证据目录，$s 是只读 r4 快照，$root 是当前仓库绝对路径。复跑 series 需用新名称，保留历史样本。窗口实验另需从前轮 pristine 副本建立隔离数据和重定向图库，禁止指向生产库。

```powershell
node tools/build-similarity-native.mjs
node --test --test-concurrency=1 tests/integration/b03/perf-step25-red.test.js tests/unit/perf/diagnostics.test.mjs tests/integration/image/80-desktop-entry-jxl.test.mjs tests/unit/perf/r5-priority.test.mjs
node "$ev/rapid.mjs" $root
node "$ev/faults.mjs"
node "$ev/series.mjs" $s $s commit.mjs repeat-aa 5 512
node "$ev/series.mjs" $s $root commit.mjs repeat-ab 10 512
node "$ev/stats.mjs"
```

stats.mjs 默认复算本轮原始 win-aa、win-ab、commit-aa、commit-ab。二进制构建需前轮本地 Win64 rustc 和 rust-lld。独立实测时不要并跑测试门禁。

**未验收项**。未跑全量 L2/L3、快捷方式到可滚动、外网 S2/S4、生产凭据、S7 和真实桌面长时。未做原驱动与新驱动全因子、旧单对四格全套、存量大库 runner 写竞争、ETW/samply 及进程树私有提交。V8 栈只能定位 JS 调用现场。下一轮先固定等量启动任务，追查 C 的长停顿和峰值，再做外网与真实浏览器分层。若真实新失败、错误内容、授权串用、后台饥饿或保护线退化，按上表对应边界整体回退并复跑。不得仅以机械门通过宣布发布。

[生产库保护](perf-step3-r5/integrity.json) DB、WAL、SHM 与 Group r4 留存 SHA-256 一致。本轮临时服务已退出，自建数据库副本、临时密钥与数据日志已清理。未提交、未推送。
