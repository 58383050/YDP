# B03 性能调研与下一轮实验协议

2026-12-21 · Astra · 仅调研和方案，未实施产品或测试修改，未验收、未发布。

**先校准 S4/S2，随后定位首屏同步工作。Rust 优先验证 S6 批处理。** 每项独立裁决，保留失败样本。

依据为 [Group r3](report-group-perf-step4-l2-l3-r3.md)、[三版对照](perf-step4-r3-gates/performance/comparison-step2-r2-r3.json) 和 [实测复算](perf-research-methodology-evidence.json)。r3 L2 机械门与 L3 自动阶段通过，人工门待验。

## 一、先校准五个指标

复算 `perf-step4-r3-gates/performance/` 内采集、汇总及 worker 脚本对应的 `runs/*/evidence/`。时间为 ms。

| 场景 | 复核所得 | 对实验的影响 |
| --- | --- | --- |
| S0 | health p50 7,267→4,718。API 1,864→2,434（+30.53%）为驱动在 health、根页后主动请求。浏览器请求另为 1,052、1,014、1,250。 | 分轨防探针预热。冷 loop p99 18.606→39.866。steady p99 314.624→16.283，三轮末桶仅超 60 秒线 9.23、9.25、7.30 秒。 |
| S2 | 每轮开头 24 命中 40/40，922 命中 0/40。922 首切 26/30 无状态，回访 3/270 无状态、47/270 为 404。 | 76/300 失败，空状态约 30 秒。旧十图测首图等待后的额外 GET。24 封面 300/300 成功，详情 30/30 为 502，r2 同样如此。 |
| S4 | 30 成功、7 个 502、3 超时。sleep(50) 后串行查询状态和 leave，实际发起间隔 p50 为 1,846、1,622（相邻 startedMonoMs 差）。预热成功 15/16、14/16。 | 按 index 联接 rapid 与 rapidSettled，27 次 idle 均 200，current=true 13/40 不能判失败。7 次 waiting_current 中 3 超时、2 个 502。末张耗时 21.62、43.52 秒。p95 60,004 受截止限制。 |
| S6 | 512 图 p50 22,959→9,987，32 图 399→490。三轮 512 RSS 起止差 97.57、97.32、162.39 MiB，终身峰值 230.00、229.56、294.91 MiB。 | 132.418→162.395 是最大起止差。驱动预载全部图片，保留 130,816 对 facts 和 samples 一次写库，生产分批。 |
| S7 | 两轮按 snapshots.at 切分，同键、换来源、账号、代理、超时、空闲容量依次 spawn 1/1/1/20/20/1。退出 4 正常、40 SIGTERM。 | 40 个 timeout 集中在代理与超时段，截止 1,000 与 500–519 ms。段间显式 retire，44 不代表正常负载。 |

旧 S2 空状态无确切原因，404 可能合并错误，S4 丢弃 502 响应体。尚不能归因外网或解码。

## 二、两套本地工具的实际试用

取 `D:\program files\tools` 两仓 git archive 到 `D:/tmp/r275-perf-method-1221`。fast-anything 632f1fb 编译本地 TS，配同版 npm worker/profiler。rust-anything c2f0a304 用本地启动器及同版 npm Windows 二进制。

复制 `src/server/waterfall/paging.js` 校验 SHA-256。Node 24.21.0 对 7,486 张合成卡执行 6,500 次 pageStarts。复现用临时 ESM 目录，证据 JSON 中 inspect.fixture 存 bench.mjs、inputs 逐行存 ../inputs.jsonl。下列使用 CLI 简称。

```powershell
fast-anything inspect --json
fast-anything doctor --json
fast-anything scan --quick --json -- node bench.mjs
fast-anything context --json
fast-anything plan --auto --json
rust-anything analyze . --json
rust-anything profile . --lang ts --json -- node bench.mjs
rust-anything app record . --no-traps --inputs ../inputs.jsonl -- node bench.mjs
rust-anything app replay . --json
node --cpu-prof --cpu-prof-dir=.. --cpu-prof-name=paging.cpuprofile bench.mjs
```

- [Fast Anything](https://github.com/EL4CTEO/fast-anything) 3.2.0 会话 `mxxbo036-335f6e73bb`，7 runs，level=replay，profile stdout 一致。pageStarts 自耗时 108.95 ms、占 27.57%，建议先看 JS 算法。quick 缺调用和去重计数。下一轮用可终止的 S0 离线投影、S6 计算命令做完整 scan，保存 session 和 focus。按 replay、profile、workload 区分函数可核验、仅栈归因、仅整体可比。只在获准的隔离副本 prepare→verify→diff。易变的时间、PID 写旁路，禁止过滤业务差异。
- [Rust Anything](https://github.com/erkamyaman/rust-anything) 6.3.0 识别 2 个单元，pageStarts 自耗时 94.49 ms，提出 N-API 移植。Node 原生采样 103 个样本中 51 个命中该函数。三个独立进程的时间分母不同。**人为反复执行的函数自然热，不能据此迁移分页**。0、39、40、41、7,486 五例原命令 replay 5/5；另用只打印错误结果的临时脚本作 `app replay . --build "node <绝对路径>/bad.mjs"`，0/5、退出 1。导出义务仍有 6/6 未被工具认证。这里只证明 CLI 能发现差异，未做新 Rust 端口验收。
- 下一轮隔离副本按 analyze→bridge→record→实现→build→diff→bench→shadow→gate 逐单元验证。覆盖 ABI、空值、偏移、异常、顺序、盲测及回退计数。现有手写 Node-API 先包离线 CLI 回放，不能直接当生成 crate。shadow 禁止重复写库和外发。

## 三、新性能测试和剖析流程

### 1. 锁定可比条件

1. 预登记实验号、seq、假设、证伪条件、主指标、保护指标和停止线。A 固定 r3，B 只改一项。存提交、工作树及资产哈希、运行时与依赖、编译选项、OS、电源、核心、内存、盘型、浏览器及缩放。固定后台负载、端口池、速率和种子，不并跑门禁。
2. 每轮复制同一离线 DB/WAL/SHM、封面和详情，核对行数、画师、页序与权限版本。独立图库、备份、端口及浏览器目录。分进程冷、应用空/热缓存；OS 页缓存未知则标明并交叉顺序，不清系统缓存。固定预热并校验命中。
3. 保留旧协议作历史桥接。新协议分三轨。① 离线确定性回放用本机假上游保留真实 Node、SQLite、队列、解码，按种子脚本返回状态、首包延迟、分块速率和断连。[Playwright HAR](https://playwright.dev/docs/mock) 只替代浏览器边界依赖，不截获受测 API，不指望 HAR 复现时序。② 隔离端到端按快捷方式、切画师、可见区、详情和翻页真实操作。③ 外网站点按相同账号分组、出口、时段交错测，单列限流与上游错误，不能覆盖离线失败。三轨不合并分位数。
4. 借鉴 [Google Benchmark 交错重复](https://google.github.io/benchmark/random_interleaving.html)。每批先做 A/A 至少 5 对筛查漂移，再做随机平衡 AB/BA 至少 10 对，每轮重置，微基准另丢弃预先声明的热身。S0 冷启动保留第一次，0–60 s 冷、60–660 s 稳态分窗，另留 T+0/5/10/15 分钟桌面检查点。S2 每对分开首切与回访，S4 每对至少 20 次，按独立轮次重采样。S3 用同一积压量同时驱动扫描、抓取、DPY、相似度和下载，核对各自有进展。

### 2. 追踪用户真正等待的时间

- 每事件带 run、单调时钟、PID/TID、请求号、视图代次、脱敏作品页和隔离键。双向标记校准时钟。分计划→发起→排队→准入→缓存→SQL/文件→连接/首末字节→解码→响应→正确绘制。并行取关键路径。记录离开、提升、去重、重试、断开和完成。禁录令牌、原始 URL、图片及错误原文。
- 按 [k6 开放负载](https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/) 固定绝对发起时刻，独立进程投递和观测。另保留等上一动作完成的真实用户轨。记录漏发、调度迟到和最大在途；漏发不能从分母消失。逐类输出 n、成功率、超期率、实际和计划起算的 p50/p95/p99/max、最后一次有效动作耗时。截止未完成记右删失和预算失败；单列成功分位数、原协议封顶分位数。按时成功数除以全部计划请求，错误即使很快也不能改善此指标。用 [HdrHistogram](https://github.com/HdrHistogram/HdrHistogramJS) 分阶段聚合，保存原始计数，不对分位数取平均，不对已有计划时间再做遗漏修正。

### 3. 基线采样、复采与资源核算

参照 [Max Woolf 复盘](https://minimaxir.com/2026/11/opus-fable/)。低扰动计时→独立采样→单项修改→同频复采→关闭重探针确认。A/A 量化扰动。列新旧栈自身、含子调用、CPU ms/千成功操作及等待时长。

- JS 用 [Node 24 CPU profile](https://nodejs.org/download/release/latest-v24.x/docs/api/cli.html) 的 `node --cpu-prof --cpu-prof-interval=1000 --cpu-prof-dir=<本轮目录> <隔离入口>`。长驻进程用 Inspector 在目标区段启停并保存，再正常退出。按进程和 Worker 分开读栈。用 [perf_hooks](https://nodejs.org/docs/latest-v24.x/api/perf_hooks.html) 固定 10 ms 分辨率，保存 ELU 差分和延迟直方图，ns 转 ms。旧探针是 10 ms 定时器超期且同步刷桶，单独保留，不能与 monitorEventLoopDelay 拼接。每窗附样本数、>50/100/250 ms 次数和最长停顿，防止冻结时样本变少。
- 原生线程用 [samply](https://github.com/mstange/samply) 分别录 A/B 同一动作窗口。先核对 `samply record --help` 和符号覆盖，示例 `samply record --save-only -o A.json.gz -- node bench.mjs`，用 `samply load A.json.gz` 查主线程、libuv、图像线程和 Rust。诊断构建保留与优化级别匹配的 PDB、模块哈希与地址映射，发布件另做计时。r3 构建有 /debug:none，不能凭地址猜函数。[Windows 版说明](https://github.com/mstange/samply/blob/main/RELEASES.md) 提示 ETW、xperf 和权限要求。本机 PATH 检出 WPR，未检出 samply/xperf，本轮未做系统录制。隔离机可先 `wpr -profiles`、`wpr -status`，确认无别人的会话和相应权限后 `wpr -start GeneralProfile -filemode`，复现后 `wpr -stop A.etl`。在 [WPA](https://learn.microsoft.com/en-us/troubleshoot/windows-server/support-tools/support-tools-xperf-wpa-wpr) 对齐 CPU Sampled、Precise、Ready、磁盘和进程生灭。Python 长任务另用 [py-spy](https://github.com/benfred/py-spy) 采样。短进程以 ETW 生命周期为准。原始栈和 ETL 留本机。
- [Node 资源计数](https://nodejs.org/docs/latest-v24.x/api/process.html) 记录 user+system 微秒差÷1,000 得 CPU ms，再除以 wall ms 得平均占核；除逻辑核数才是全机百分比。分别报 Node、所有 Python、浏览器、启动器和驱动，Worker 已含在进程内。以 PID+出生时间去重，含退出进程。记录 CPU ms/成功卡、每万对、吞吐、失败浪费和后台完成量，另报机器总负载。
- 外部每 50 ms 同时采样 [Working Set、PrivateUsage、PeakWorkingSetSize](https://learn.microsoft.com/en-us/windows/win32/api/psapi/ns-psapi-process_memory_counters_ex)。报起点、起止差、窗口峰值、峰减起点、空闲 60 s 后驻留。树峰值取同一时点求和再取最大，注明共享页重复；另列私有提交量。maxRSS 为进程终身 KiB 高水位，不能重置，短峰用新进程和 ETW 单独复核。拆 heapUsed、external、其中的 arrayBuffers、原生分配与缓存字节，避免重复相加。计时轮只用有界聚合，完整逐对证据另跑。

### 4. 防退化与项目管理

以下数值是下一轮预注册提案，保留原 P25、diagnostics 和既有全量门禁。历史锚点用于复现，跨协议重新建立 A。

| 门 | 放行条件 |
| --- | --- |
| 正确性 | 离线正常样本零漏发、零意外失败、零跨账号或过期图、逐页顺序与结果完全一致。注入故障逐条命中预期错误、截止及资源释放。失败样本、超时、挂起、工具中断一律保留。 |
| 主指标 | 预先指定一个方向。建议时间或资源至少下降 10%，配对按轮 bootstrap 10,000 次，B/A 中位比的 95% 区间上界低于 1，失败率报分子分母和区间。错误修复按可靠性目标裁决。样本不足或 CI 跨边界标不确定，不能写 PASS。 |
| 保护线 | A/A 配对相对差绝对值 p95 超 5% 先定位噪声。对可比时间、CPU/单位和峰值 B/A 的单侧 95% 上界要求 ≤1.05，失败与超期数不得增加。近零指标用绝对故障数。p95 至少 100 个有效观测，p99 至少 1,000 个，按轮聚类，达不到只列观测值和最大值。S0 十对只能做中位数初筛。 |
| 防止转移成本 | 保留 health 4,718 ms、steady p99 16.283 ms、S6 512 总耗时 9,987 ms 等旧口径哨兵。高缓存首图、正常翻页、当前详情及其相似度 p95、S3 满载交互和后台完成率同时检查。停后台、缩短超时、丢任务或只报成功项均不放行。 |

参照 [Criterion 的噪声与置信区间](https://docs.rs/criterion/latest/criterion/struct.Criterion.html) 和 [Google SRE 对照评估](https://sre.google/workbook/canarying-releases/)。Group 固化负载与原始采样，Astra 提交归因、单因子差异和负例，主控登记是否进入下一阶段。每实验一个新目录，存 manifest、环境摘要、事件、直方图、栈索引、A/B 差表、裁决和回退点。功能红态先建，定向 L1 后做交错测，胜出后复采、复验全场景及 L2/L3。候选失败即弃用隔离变体，回到同一 A，不串接补丁。禁止在生产影子发请求。

## 四、可执行实验队列及 Rust 边界

**P0 · E1 详情快速切换（94–100、104、1087–1088）**。A 复放旧的预热 16、连开 20。对照组只改驱动为每 50 ms 发起，另做 150/500 ms 灵敏度组，状态查询独立，leave 按用户动作时点发出。分全热、全冷、16 热 4 冷、两个准入名额被占四组，每个单元对照即时、慢首包、慢正文、502、断连。每次核实 scope、版本、字节预算和实际命中。特别跟踪两轮均预热 200 后 rapid 502 的第 0 项。

- 按请求号连接 open、提升、fetching、leave、状态观测、完成与绘制。断言最新代先获下一可用资格；已完成后 idle 合法；未开始旧项按 LIFO，已开始不中断；重复打开只取一次。最后一张与所有已离开项分别算截止成功率。正常回放 0/40 意外失败为首道复现门，再扩样。
- 若准入等待主导，单测背景预留与当前项提升；若上游失败主导，按 [AWS 截止及重试预算](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) 仅在授权幂等路径试单层有限重试。若队列 CPU 栈显著，再用 Rust 离线重放状态机，输入有序事件，输出准入顺序和状态差分。禁止复制限流规则。远程等待无需换语言。

**P0 · E2 封面与翻页（746–747、112–114）**。每轮还原 24 全热、922 全冷，另做同一画师热冷交叉消除作品差异。先记录首切，再记录九次回访，每次单独审计命中。浏览器以目标 viewId、正确 work/page、解码完成及下一帧计首图和十图。独立轮才发十个 API 探针，翻页分别量 API 与画面提交。记录 404 原因、无状态错误、上游状态、端口占用和同图请求放大率。给 24 配已知可用详情及明确缺失两种夹具。

- 本地正常夹具要求 10/10 内容正确；旧口径恢复目标为低缓存十图 p95 ≤5,019 ms、高缓存翻页 p50 ≤63.7 ms，联查高缓存十图 r3 的 2,210 ms。对照视口外窗口 24/8/0，最后一组只作归因，不可停后台交付。若瓶颈为抢占，试 [Netflix 分级并发](https://github.com/Netflix/concurrency-limits) 对后台限在途、按反馈收缩，前台保留资源且仍服从物理配额。若解码占主导，只把已验证字节的批量变换送入有界原生工作队列，对照现有 sharp，检查色彩、方向、透明、动画和 JXL 失败语义。

**P1 · E3 首屏（614、638、649–651）**。独立比较快捷方式至可滚动首屏与 API 时长。先跑未改动 r3 的有无驱动探针、核验中与核验后四格。对齐冻结视图、发布枚举、归属、来源、标签、排序、序列化和 DOM。r3 旧探针见过 3,851 轮和 7,486 作品，须在当前输入重新计数。取 [SQLite 查询计划](https://www.sqlite.org/eqp.html)、调用数、返回行数、临时排序和锁等待。

- 若逐行查询主导，先在快照试同一读事务内按发布顺序批取、保留首次出现和归属权限，比较[覆盖索引](https://www.sqlite.org/queryplanner.html)成本。若剩余纯投影占主导，Rust Worker 接收紧凑 ID/偏移列，稳定去重、排序后回索引，主线程只接收冻结结果。验证簇不拆分、首末页、刷新锚点、旧视图过期、恢复模式。旧 API p50 目标回到 1,864 ms 附近，浏览器首屏和冷 loop 同时改善。

**P1 · E4 相似度与内存（681、683）**。按 32/128/256/512 固定语料哈希、顺序、缓存预算和有效图数。先对照旧驱动、仅将 samples 改为流式摘要、再将 facts 改为与生产相同分批，单独量输入、解码、指纹、配对、SQLite 提交和 WAL，各阶段记录峰值。每次只改变一个因素。先争取旧口径最大差 ≤132.418 MiB，另按新口径压低峰值，32 图回到约 399 ms，512 吞吐保住。
- Rust 变体复用现有 2,072 字节指纹。按作用域建立只读连续区，每图一次，批传两列索引，预分配 32/128/256 对输出，复用 `Vec::with_capacity(batch)`，不得预分配全量对。遵守 [Rust Performance Book](https://nnethercote.github.io/perf-book/heap-allocations.html) 的分配测量思路。先单线程，再测 [Rayon 限线程池](https://docs.rs/rayon/latest/rayon/struct.ThreadPoolBuilder.html) 1/2/4，计入 libvips 并发。Worker 独占缓冲，禁止跨异步保存 JS 裸指针。按批让行和事务回压。130,816 对的度量、命中、异常、落库与中断恢复逐项一致。
- 已用经 Rust 清单哈希校验的 [LLVM objdump](https://llvm.org/docs/CommandGuide/llvm-objdump.html) 23.1.5 对 `pair.node` 执行 `-d --demangle`，看到两处 psadbw、pcmpeqb 和循环回跳。已有 SIMD。仅在采样指向该循环时才比较块展开、减少数据依赖分支及批调用，保留类型、长度和偏移检查。指令条数不能证明加速。若栈指向字节扫描，另用 [Rust byteseek](https://docs.rs/byteseek/latest/byteseek/) 预编译多模式筛查脱敏日志，与 [memchr](https://github.com/BurntSushi/memchr) 和现有读取器按相同字节数对照，含跨块、非法 UTF-8、无命中。不能用文本搜索替代 URL 信任判定或图像解码。

**P2 · E5 进程生命周期（594）**。每阶段从相同状态开始，测无故障复用、健康代理轮换、明确拒连、可控慢响应、真卡死。分别记录 spawn→Python 就绪→首帧→末帧→回池/强退，分离解释器导入与网络时间。先比较冷 worker 和已就绪 worker 同截止下错误率。正常四段保持 165/165 成功、各段一次启动、最终 retire 后零残留。
- 若超时主要来自 transport，试 Rust 常驻传输单元，按代理、账号、来源及凭据代次隔离连接和取消域，以 [Tokio 有界通道](https://docs.rs/tokio/latest/tokio/sync/mpsc/fn.channel.html) 回压。保留 Python extractor，授权和速率裁决仍在原入口。对照取消单请求与终止卡死进程，不得复用未排空会话。检查串号、旧代理、截止后迟到帧、超时分类、重试放大、空闲 RSS 和退出清理。仅在相同错误语义与成功工作量下判定 44 次是否改善。

**边界**。仅报告、脱敏摘要和台账。未改 src、tests、生产库或历史样本，未启动生产服务，未实施迁移。
