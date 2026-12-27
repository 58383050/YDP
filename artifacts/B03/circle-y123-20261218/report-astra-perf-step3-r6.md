# B03 Step 3 r6 · 快捷方式、交互等待与峰值内存

2026-12-22，Windows x64，Node 24.21。范围包括 640 启动和图库、631/636 重扫与回执、90/1081 查新、746 封面、P25 启动及 S6 观察成本。按 r275-perf-review 复核。历史基线见 [Group r5](report-group-perf-step4-l2-r5.md)。本轮仅定向验证，未发布。

## 1　从快捷方式目标起算

已通过 Windows Shell 核实仓库和桌面的“启动瀑布流.lnk”都指向根目录“启动R275.bat”。原来只从 Node 进程开始测，漏掉了命令解释器和打包。旧脚本有 mtime 检查，目录时间或文件被触碰就可能重建。没有用户当时的文件快照，无法把每次 21.30 秒唯一归因于某个文件。

- Vite 成功写完后在 dist/desktop-build.json 原子记录输入、实际引用的服务端模块、输出清单摘要。覆盖 src/web、src/shared、Vite 配置、构建助手、包和锁文件、存在的环境文件。仅时间戳变化复用，删改源文件、内容回拨、产物缺损、旧包无清单都重建。构建失败或复核不通过不启动。无需额外常驻服务。测试全部在副本执行，现有未带清单的包第一次仍会建一次。
- 批处理入口和构建完成分别记本地时钟，控制台记录决策，诊断 NDJSON 记录 action、buildMs 和从入口到 desktop.listening、首次成功 /api/waterfall、desktop.frame 的 elapsedMs。frame 由瀑布流 ready 后两次 rAF 上报，表示浏览器帧机会。首图自然宽度和真实可滚动性另由 Playwright 检查。生产时钟精度约 10 ms，外部测试用单调钟。
- [四次真实 BAT 与 Chrome](perf-step3-r6/desktop.ndjson)，同一隔离副本，独立 160 卡缓存和端口，禁外网。计时起点在创建 cmd 之前，测试将系统自动打开浏览器替换为干净 Chrome。P25-01 预算从目标入口到就绪 <3000 ms、解码可见封面 <4000 ms。预算适用于已有有效包，构建轮的真实等待单列。

|情形|判定时刻 ms|开始服务 ms|就绪 ms|卡片 ms|可见封面 ms|
|---|---:|---:|---:|---:|---:|
|无包|271|18640|19700|20779|20938|
|立即重开|331|343|1723|3000|3055|
|改前端内容|321|17524|18609|19801|19869|
|再次重开|317|328|1619|2758|2842|

[Shell 链路](perf-step3-r6/shortcut.log)另用 WScript.Shell 创建隔离 .lnk，经 cmd 调用同一脚本并阻止自动弹窗，Shell 启动至 HTTP 就绪 2189、首卡 3560、封面 3640 ms。真实桌面快捷方式只核对目标，未启动生产。前述四轮与 Shell 轮在后续后台优化前采集，最终代码由门禁复验。

## 2　S2 高缓存首切与低缓存详情

r5 的 [S2 第一轮](perf-step4-r5-gates-final/performance/runs/s2-run-1/evidence/http.jsonl) 中，切换前浏览器有大量旧视图 thumb 请求，单张需要数秒。目标 waterfall 直到 19:23:21.456 才进入 HTTP，处理约 764 ms。服务内计时没有包括等待同源连接的时间。

在 cover-api 统一限制同时读 3 个封面，读完响应体才交还名额。销毁、清理和替换卡片时取消排队与在读的浏览器请求，保留服务端已有下载和缓存政策。为单例 SSE、下一视图和详情预留连接。

[真实 Chrome 同源竞争](perf-step3-r6/browser.mjs) 使用双方实际 cover-api、1 个 EventSource、20 个每张 150 ms 的本地慢体，第 35 ms 同时请求切换和详情。每轮独立浏览器，固定种子打散，5 对同版、10 对交错，按轮 bootstrap 10000 次。服务端测试响应只用于量浏览器等待，非实际画师数据或远站。每轮均收到 20 张。

|中位数 ms|r5|r6|配对比值单侧 95% 上界|
|---|---:|---:|---:|
|新视图|584.3|10.6|0.031|
|详情|584.0|10.2|0.030|
|旧页全部 20 张|629.9|1096.2|1.753|

同版三项漂移 2.06%、2.02%、3.51%。[样本](perf-step3-r6/chrome-ab.ndjson)中的到达顺序从 20 张后提前到 3 张后。旧页全部慢图耗时增加 74%，此处优先保证新交互。切走后浏览器会撤销过期读取，基准保留全部旧请求。需要在实机复核首屏十图与滚动，不能将量级换算成已消除 40 秒。

r5 低缓存两次 30 秒超时对应主线程 49,301 和 49,643 ms 停顿。第二轮图库扫描后，从 19:28:40 到 19:29:29 出现空窗，随后 HD 服务内 9 ms、翻页 1 ms。该相关性不能证明两个超时只有一个原因。没有提高超时或将失败改记成功。


## 3　主线程与后台启动

- 重扫以前同步认领整批。现在先按当前勾选及队列 id 排序，按优先顺序检查当前是否有活跃 incremental，选第一个符合者。认领一次即让行，再读最新勾选和导入状态。失败项在本轮认领结束后才重新排队，保留重试、事件与完成语义。画师发现每 8 位让行，发起每 4 位让行，并在让行前挂好拒绝处理。
- 缺凭据时查新会连续同步写失败记录。保留全部逐账号事实，消耗约 4 ms 后让行。启动历史配对回执每 256 行建立投影，复用既有解析逻辑，事务内继续隔离读取。测试覆盖回滚、较新回执覆盖、重新勾选、撤销未发出封面。[红态](perf-step3-r6/red.log)、[重扫红态](perf-step3-r6/red-rescan.log)、[回执红态](perf-step3-r6/red-receipts.log)。
- [A](perf-step3-r6/top-A.log) 与 [C](perf-step3-r6/top-C.log) 主线程 V8 栈中，claimNextRescan 由 1826 个命中退出前列。热点转到调度器 claimPage、queuedPriorities、updateTask。中间版每四项认领让行，其 10 ms 定时器实测间隔 p99 达 58.557 ms，改为逐项后 28.328 ms。这一轮统计约 108 s，与下述延迟口径不同。
- [同源探针](perf-step2-facts/event-loop-probe.mjs) 按 threadId=0、启动后前 60 秒桶计算。[隔离试跑](perf-step3-r6/cold.json) A/B 各 1，主线程延迟 p99 12.973 → 27.271 ms，最大 7782.822 → 1867.244 ms，超过 100 ms 的样本 3 → 6。后者仍有 1.87 s 停顿。[栈](perf-step3-r6/top-Retry.log)中 completePortObservation 的 SQLite 更新仍显著。两次后台核验结束时间不同，长阻塞还会减少可观测样本，不能用 p99 数字小于历史 34.191 宣告通过。
- 限制包括重定向图库且无真实图库文件、禁出网、与 Group 的真实负载不同。一次重置副本后客户端 ECONNRESET，未获得完整栈，保留为失败；重试额外清空临时事实日志，并捕获 stderr。重试已得到 52 个 HTTP 200 和 V8 栈，PowerShell 将诊断 stderr 记作命令错误，测试进程在回传后由探针终止。这些请求包括就绪、视图及 25 对翻页和详情状态，未覆盖真实 HD 下载。

### 同库复查与写锁修复

把双方临时事实日志都清空、恢复同一份约 3.4 GB 主文件与约 991 MB WAL 后，修复前候选 Final2 在 quick_check 后拉起额外线程。主线程计时中断，[错误摘录](perf-step3-r6/vacuum-error.log)显示抓取、查新和资料写入均报 database is locked，最终下载 retry 抛出 SQLite 5，进程非正常退出，客户端 ECONNRESET。这是实测失败。结合 cache-vacuum.js、线程记录和压缩后空闲页归零，锁竞争定位到在线全库 VACUUM。r5 的两次 49 秒空窗与此机制相符，但没有那两轮完整锁栈，不作唯一归因。

seq 91/1082 允许安全压缩。cache-governor 现在按 (page_count − freelist_count) × page_size 估计要重写的数据。**活跃数据超过 4 MiB 不启动在线 VACUUM**。这是保守的单次重写上限，约一个 1024 页、4 KiB/页的窗口，并非实测最佳交点。大库保留空闲页供后续写入复用，代价是文件不会自动缩小。不删业务数据、不改 SQLite 等待时间。小库有可回收页时仍用 worker 原子压缩。[锁风险负例](perf-step3-r6/red-vacuum.log)先失败，随后连同空闲页复用、完整性和原子压缩 [8/8 通过](perf-step3-r6/green-vacuum.log)。

[同条件最终单对](perf-step3-r6/cold-clean.json) r5 Base2 → r6 Final3，启动前重置副本及事实日志，均禁外网、图库不可用，重新加载原 Step 2 探针。双方各 52 个请求均 200。修复后未见锁错误，测试子进程在回传栈后正常由探针终止。60 秒主线程样本 4277 → 4819，**p99 16.060 → 28.249 ms，回退**，最大 6957.329 → 1462.414 ms，超过 100 ms 的样本 9 → 6。25 次翻页最慢 16.508 → 10.693 ms。主进程峰值 529996 → 398140 KiB。[最终 V8 栈](perf-step3-r6/top-Final3.log)还有 gallery-accounts.js 写入和领取队列查询。单对不能替代实机分布；真实图库扫描、首切 40 秒和 2/30 详情超时仍需复测。

## 4　S6 的三种内存口径

[Group 原始记录](perf-step4-r5-gates-final/performance/runs/s6-512-run-1/evidence/s6-512-run-1.json)明确为 batch、4088 批。[原驱动](perf-step4-r5-gates-final/performance/s6-worker-after.mjs)同时保留所有输入对、计时样本和待写事实；这与恢复时的历史去重、线上每批执行属于不同工作。保持历史文件原样。

1. **标准留存方式**。[standard.mjs](perf-step3-r6/standard.mjs)复刻同一计算和提交，在临时空迁移库 WAL 上执行。固定 512 张、21,346,234 字节。保留原 Rust、算法和单次事务。尝试让指纹命中直接复用已解析值，标准 RSS 增量 147.91 → 150.31 MiB，峰值 236292 → 238888 KiB。没有稳定降峰，已撤回，两文件与 r5 内容相同。
2. **采集器**。[stream.mjs](perf-step3-r6/stream.mjs)按 32 对流式输入，以每对 1 字节和每批 1 个浮点值保留判定和耗时，通过生成器按原序一次提交。可传第三个命令行参数（仓库绝对路径之后的可选输出文件）分块导出原列序 samples。10 对交错，旧留存 → 新采集，墙时 6337 → 6261 ms、CPU 10952 → 10703 ms、进程峰值 240724 → 199904 KiB、RSS 起止增量 148.59 → 112.50 MiB。峰值和增量配对比值单侧 95% 上界 0.846 和 0.761。各次 130816 对、224 命中，SQLite 逐行键和值摘要 f06852d1a24af9c1efac4f073f9597cae17ecaf3b7d2590b86ce5d59aa1fe645 一致。
3. **产品历史配对**。实际 CPU 栈还包含 pendingBatches。仅对当前视图的页身份编索引，按两个页序号的较小者确定行，每 32 列只在有命中时分配一个位字。跳过项仍使用 canonicalPairKey，保留首次完成、跨页、反向、失败、批边界与协作让行语义。新增用例跨 31/32 和 63/64 位，反向重复、非成员、失败与跳过都在内。

   [历史恢复基准](perf-step3-r6/history.mjs)输入 512 页、130816 个位置，每 101 对留 1 个待处理，匹配 1295 个待办、1017 次产出与顺序摘要。5 对 A/A、10 对交错，峰值 77576 → 58244 KiB，RSS 增量 23.25 → 4.85 MiB，单侧 95% 上界 0.753、0.210。A/A 漂移 0.49%、2.14%。墙时 190.0 → 100.6 ms、CPU 250 → 140 ms，但 A/A 分别漂移 32.65%、37.60%，不据此判定速度达标。此测试不解码图片，也不写入 SQLite。[完整统计](perf-step3-r6/summary.json)。

**WARNING**。前两项共用的 5 对 A/A 墙时、CPU、峰值、增量漂移分别达 6.77%、7.55%、28.23%、44.26%，超过 5%。只报告方向，不据此确认标准 169.305 MiB 已达标。峰值来自 process.resourceUsage().maxRSS，增量取同进程图片预载后到提交完成时的 RSS 差。采集器改造不计作原驱动下的产品收益。[配对统计](perf-step3-r6/stats.json)使用下中位数，A/A 漂移取配对相对变化绝对值的 nearest-rank p95。

## 5　验证、复现与交接

改动以 [文件与 SHA-256 清单](perf-step3-r6/manifest.json) 的 changeFromR5 为准。启动涉及 BAT、tools/desktop-build.cjs、vite.config.js、main、诊断与路由、App 和 WaterfallPage。交互涉及 WaterfallCard、cover-api、crawl 的 engine/repository/task-event-repository、identity/startup-discovery、platform/refresh。相似度只改 pairing。P25 与 desktop-chain、640、532、820、r6-startup、r6-history 是测试边界。

- [初次直接定向](perf-step3-r6/target.log) 25/25。[最终定向](perf-step3-r6/target-final.log) 28/28，含 P25 8/8、诊断 2/2、80 桌面入口 3/3、640 8/8、启动负例 4/4、91 压缩 2/2、683 历史 1/1。最终 P25-01 从入口到判定 366、就绪 1810、卡片 3435、首封面 3579 ms。无当前清单时测试先在隔离副本准备有效包，测试总耗时 24.44 s 包括前置构建。缺包和内容变化的实际时间见四轮表。
- 首次 [C](perf-step3-r6-l1-c/validation.json) 374/376。并行三组时首封面 4326 ms 超过 4000，532 对旧调用签名的断言也失败。保持预算，532 逐字检查偏好与取消信号。复跑同组 376/376，首封面 3462 ms。过载风险保留。首次 [B](perf-step3-r6-l1-b/validation.json) 736/738，跳过 1，失败 1。820 的端点清单缺少首帧诊断，审核 handler 仅记录一次 frame，登记精确路径，其他 perf 子路径仍拒绝。分组复跑覆盖原映射。

[L1 映射并集](perf-step3-r6/coverage-final.log) 509/509 文件，未遗漏。各组有交集，不能相加。以下是每组 Node 结果，期望 60 秒，超时目标保留 WARNING。

|组|测试文件|通过 / 总计|Node 秒|结果|
|---|---:|---:|---:|---|
|[A](perf-step3-r6-l1-a/validation.json) 身份与抓取|197|887/887|591.2|PASS，超目标|
|[B2](perf-step3-r6-l1-b2/validation.json) 服务、解码、启动|103|230/230|189.6|PASS，超目标|
|[B3](perf-step3-r6-l1-b3/validation.json) 平台和请求清单|132|508/509|228.1|PASS，超目标，504 真实 X 凭据跳过|
|[C2](perf-step3-r6-l1-c2/validation.json) 前端与桌面|92|376/376|141.3|PASS，超目标|
|[D](perf-step3-r6-l1-d/validation.json) 相似度|63|135/135|21.9|PASS|
|[E](perf-step3-r6-l1-e/validation.json) 写锁修复后平台复验|132|513/514|210.4|PASS，超目标，同一 504 跳过|

复现可在仓库根目录设置 $ev 为当前报告同目录下 perf-step3-r6，$s 为 Group 的 r5 快照绝对路径，$root 为当前仓库绝对路径。series 拒绝覆盖既有同名结果，后续使用新名称。

```powershell
node "$ev/series.mjs" $s $root browser.mjs chrome-repro 10
node "$ev/series.mjs" $s $root 'standard.mjs,stream.mjs' stream-repro 10
node "$ev/series.mjs" $s $root history.mjs history-repro 10
```

依赖本机 Chrome、Node 24、现有固定 corpus 和隔离封面副本。大库探针 server.cjs 只允许指向专用 D:/tmp/r275-r6-1222/data，需先恢复同一份 pristine 副本并重定向图库与备份，使用 42896。不能用生产库顶替。未复跑完整 L2/L3、真实外网 S2 及桌面长时采样。下一轮由 Group 在相同库、相同缓存和任务积压下，从快捷方式计时，分别复核高缓存首次切换、首批十图、低缓存 30 次 HD 成败、60 秒 p99 与最长空窗。S6 须保留历史标准驱动，另报流式及恢复路径。

## 6　生产数据与交付边界

全程未启动、重启或关闭生产服务，未向 .data/r275.db 写入，未提交、推送。测试只使用隔离副本。自建大库、WAL、SHM、密钥与数据日志已经清理。没有覆盖既有 dist/web 或补签旧资产。

[只读文件哈希](perf-step3-r6/integrity.json) 对比的是 Group r5 在 03:57:27 采集的历史基线，三项均不相等。[文件时间线](perf-step3-r6/db-timeline.json) 表明 DB、SHM、WAL 最后写入分别为 07:01:15、07:03:35、07:03:48，均早于 07:10:47 创建本轮证据与隔离目录。核对时 3001 无监听。没有同一轮开工前哈希，不能证明跨历史时段字节一致，也没有将差异归因于特定使用者。

[全量 L0](perf-step3-r6-l0-final/validation.json) PASS，扫描 2072 个文件，覆盖 src、tests、tools、配置、脚本、本轮证据和改动路径，含两项 Git 检查、20 KB、批次、排期、B03 表、读者索引、平台扫描、JXL、gallery 和原件包。保留首次全项静态检查超过 5 秒目标的 WARNING。每组 L1 使用独立数据与构建物。大库冷启动原始计时桶在 perf-step3-r6/loop-Base2-*、loop-Final2-* 和 loop-Final3-*，其中 Final2 为异常退出。
