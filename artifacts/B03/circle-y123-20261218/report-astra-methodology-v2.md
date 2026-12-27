# R275 · 性能、Rust 迁移与维护执行规则 v2

B03 · 2026-12-22 · Astra · 研究与评审提案。**下一轮先校准 S2 和 S4 共用的请求计时，再拆 S4 失败，最后裁决 S6 含提交峰值。暂不扩大 Rust 边界。** 本轮没有改产品、测试或验证器，没有启动生产服务、访问生产库或重新跑门禁。

[Group r4](report-group-perf-step4-l2-l3-r4.md) 的 L2 为 4,246 通过、0 失败、1 跳过。L3 首次停滞，重跑自动阶段 508/508，整体仍需人工验收。性能未通过，未发布。以下是从该快照复算的判断，不给后续工作树背书。[复算附录含可执行命令](methodology-v2-evidence.md) · [用户 61 条资料逐项取舍](methodology-v2-sources.md) · [上一版协议](report-astra-perf-research-and-methodology.md)。资料 51 条取得相关原文，5 条改用可核实替代来源，2 条仅有索引摘录，3 条保留为线索。

## 一、先验证测量能回答什么

### 1. 翻页耗时主要落在现有服务端计时区间之外

在 4 版共 280 次翻页中，以轮次、viewId、第 2 页唯一匹配 [客户端](perf-step4-r4-gates/performance/collect-after.mjs) 和 [服务端](perf-step2-facts/http-observe.mjs)，核对状态和字节数。下表是画师 24 的 p50，单位 ms。最后一列先逐次相减，再取中位数。

|版本|次数|客户端请求至读完|服务端 request→finish|两段之差|
|---|---:|---:|---:|---:|
|Step 2|50|63.703|1.070|61.867|
|r2|30|8.144|1.134|6.496|
|r3|30|400.501|0.835|399.742|
|r4|30|427.509|0.869|426.721|

+571.10% 相对 Step 2，较 r3 增加 6.74%。r4 的 30 次中有 27 次客户端超过 100 ms，服务端同段最大 1.903 ms。922 也有 484.798 对 0.764 ms。另有画师 24 每轮前两次切换至视图绑定耗时 38.4–49.0 秒，必须单独追踪。

**可排除的解释**是把数百毫秒都算给本次翻页 handler 内 SQL。已有计时未包含派发 request 之前的主线程积压、客户端排队、连接和接收回调；finish 也不表示浏览器已经显示页面。[Node HTTP 事件定义](https://nodejs.org/docs/latest-v24.x/api/http.html)。其他请求同步工作仍可能挡住本次派发。旧驱动在等首图、额外十次 GET、一次详情后才直接 GET 第 2 页，不测真实点页→绘制。r4 隔离连续翻页 2.20 ms 和 Group 427.509 ms 回答不同问题。

### 2. S4 的 5 ms 只描述 14 个状态快照

[采集器](perf-step4-r4-gates/performance/collect-after.mjs) 每打开一张睡眠 50 ms，然后串行等当前状态、上一张状态及 leave。两轮相邻发起间隔中位数为 1,217 和 1,403 ms。当前状态 API 客户端 p50 在 r2、r3、r4 为 5.858、516.409、388.588 ms，服务端为 1.535、1.038、0.962 ms。它和 S2 同时出现大差值。r4 主线程自定义延迟探针的 S2 三轮观测 p95 为 618–642 ms，S4 两轮 534–545 ms。这支持优先查共同阻塞，不能据此认定某个任务是根因。

- [队列读面](../../../src/server/preview/detail-queue.js) 以查询时刻减入队时间，离开重新排队可重置时间。26 次 idle 均成功且没有该字段。[汇总器](perf-step4-r4-gates/performance/summarize-after.mjs) 忽略缺值。722 → 5 是两版分别 13、14 个有效值的样本最大值，无法描述 40 次完成等待。
- 40 次中 30 成功，8 个 502、2 个客户端 timeout。waiting_current 失败 7/10、starting 失败 3/4。按预热位置另分组，预热 200 后失败 1/28，预热 502 后失败 4/4，未预热失败 5/8。两轮共同失败下标 12、14、16、18。末张均成功但为 18.01、16.15 秒。分组不能相加，也不能用预热状态冒充缓存命中。
- [预览路由](../../../src/server/preview/routes.js) 的失败体可携带 outcome，采集器关闭了正文收集。[高清取图](../../../src/server/preview/hd.js) 中 P 详情和其他来源的调度路径不同。当前证据无法把 502 一概归入端口池、外网或解码。预热成功后失败的第 2 轮 index 0 应单独重放。

### 3. S6 有三个不同的内存问题

[Group 驱动](perf-step4-r4-gates/performance/s6-worker-after.mjs) 用单对入口，留存 samples 和 facts，最后一次提交。163.4 MiB 是旧轨起止差的跨轮最大值。它无法验收新批处理。[r4 计算轨](perf-step3-r4/summary.json) 512 图峰值中位数 192,040 → 181,996 KiB。[真实执行器与临时 SQLite 轨](perf-step3-r4/commit-summary.json) 耗时 13.22 → 10.24 秒，峰值中位数 201,592 → 204,724 KiB，配对比区间 0.923–1.026。**含提交降峰尚未证实。** 后一轨预载图片、空库起步，也没有覆盖线上存量与竞争。

## 二、接下来的三张实验单

以下按顺序执行。主控锁定义务、基线和停止条件，Group 固定输入并留原始证据，Astra 先给可证伪预测，后看结果。所有诊断在独立副本进行。

**E1 · S2/S4 共用链路（94–100、112–114、614、638、649–651、746–747）**

1. 保留原协议作历史桥接。A 固定 r4，另用 r2、r3 快照定位断点。先核对同一库、缓存、账号代次、背景积压和驱动版本。两版交叉使用同一驱动，必要时再跑“产品版本 × 驱动版本”四格，分清采集变更和产品变更。
2. 给请求配 run、序号和不含身份信息的 traceId。客户端记计划、实际发起、分到 socket、连接或复用、发完、响应头、正文结束。服务端记 request、路由、读快照、序列化、finish、close。浏览器另记真实点击、目标 viewId、页码、首张及十张正确图 decode 和后续帧。比较各进程内的单调时差，跨进程单向定位用同机 ETW 时间线或校时误差界，禁止直接减两个 performance.now()。
3. 匹配一轮只改变一项。先对照 [同步写日志的探针](perf-step2-facts/http-observe.mjs) 开关，均由独立进程计时。再分独立客户端与原驱动、复用与新连接、背景任务原样与逐类隔离。保留同负载轻量请求作对照。24/922 同画师交叉冷热、平衡首发顺序、首切与九次回访分列。诊断性暂停不能进入交付版。
4. 若各路由一起慢且 request 前出现长任务，按线程与时间段定位发布枚举、索引、图像或 GC 栈。若只在分 socket 前增长，查客户端池及并发。若服务端已结束而浏览器仍长，查主线程长任务、缓存验证和帧提交。若仅 SQL 段变慢才进入查询实验。首道恢复目标按旧轨 24 翻页 p50 ≤63.703 ms 预登记，并要求真实翻页耗时不退化、前两次切换长尾下降、后台工作守恒。

**E2 · 当前详情和失败（95–100、104、1087–1088）**

- 独立定时进程用绝对时刻发起 20 次，50 ms 主组、150/500 ms 敏感性组。leave 随真实动作发生，观测不在发起链上。另跑无状态轮询组。保留每次迟发、漏发与未完成。分 0/16/20 热、两名额占满、已获授、授权变化。固定 scope/版本、响应字节和物理配额。
- 记录 enqueue、park、resume、grant、首包、正文、校验、缓存写、终态、释放。对错误只留限长白名单字段（阶段、来源类别、HTTP、outcome、重试次数、剩余截止），禁存凭据、URL、图片和原始错误体。分别注入慢头、慢体、断连、429、502、授权撤销。用绝对截止和传输空闲超时两个字段，收到首包不重置总预算。
- 先验旧失败位置，再盲换作品顺序。错误跟作品走查源与版本，跟下标走查容量和逐出，跟负载走查准入。要求最后一张优先取得下一可用资格，已传输任务不中断，离开项仍按 LIFO，所有项一次终结、一次释放已授票。正常离线首验 0/40 意外失败；外网单报。同时看最新项与全体截止、最老等待和完成率，保留 r4 离开项合并 p95 +6.5% 的退化警告。

**E3 · 计算、分配与写入（681、683）**

- 四格独立跑同一语料、顺序与判据。① 旧驱动不动。② 只改逐对样本为流式摘要。③ 单对计算仍在，只把事实改成分批提交。④ 固定同样提交策略，换批量计算。额外用真实 [装配](../../../src/server/wiring/similarity.js) 及 runner、executor、provider、存量隔离库验收。分别量纯计算、写事务、检查点、读回。若后一格同时改变读取次数，再以预载相同输入拆分复验。
- 32/128/256/512 图逐级跑。512 图无历史、全可用用例要求 130,816 对、4,088 个 32 对批、零单对回退。计数取实际调用和提交事件，不靠源码搜索。仅 r4 固定语料要求 224 命中。同样本完整比较每对直接度量、判定、规范键和读回摘要。已有结果、不可用和中断组按实际缺失清单核账，另验恢复与幂等。
- 同进程记录输入基线、首批、计算结束、提交结束、静置后的 RSS、私有提交、堆、external、原生存活字节、SQLite 缓存和 WAL。arrayBuffers 已含于 external。新进程测终身高水位，按 20 ms 采同一时刻进程树，短峰另做分配跟踪。不可累加各进程异时峰值或把共享页当私有。固定工作量重复多轮，活对象增长先查引用，存活量稳定而 RSS 不回落再查碎片和保留页。

## 三、架构决策表

先执行能验证问题的最小实验。表内并发数是实验变量。吞吐改善若来自更多 CPU、牺牲交互或改变正确性，就拒绝该候选。

|边界|可直接采用的做法|进入或退出条件|
|---|---|---|
|Tokio + Rayon|沿用 Node 持有 HTTP、授权、速率和队列。纯 CPU 实验先用限宽 worker。已有 Rust I/O 服务时再用 Tokio 收发，有界通道先取得任务数与字节额度，CPU 池处理后 oneshot 回传。队列满先阻止后台新生产，保留游标，交互仍服从真实配额。|比较串行、1/2/4 路 Rayon 和独立 Tokio 计算运行时。总预算计入 libuv、sharp/libvips、SQLite、Python。先查排队、上下文切换和 CPU ms/成功项。已运行的阻塞工作须在批界协作退出。|
|Thread-per-Core|只有线程迁移、共享锁或跨核缓存失效主导时，试按会话或分区单写者、核内队列、跨核有界消息。|同核数、同功率，测均匀、单热键和突发切换。检查分片失衡、消息拷贝、空转与前台饥饿。桌面默认不绑满核心。[PulseBeam](https://pulsebeam.dev/blog/moving-to-thread-per-core) 的会话局部性要先证实。|
|无锁队列|先用有界通道和单所有者。只有测到锁竞争才对照 SPSC 与确需多生产者的 MPMC。分离频写索引，计 CAS 重试、队列深度和 park 次数。|无锁不承诺公平或每个操作有限步完成。[ABA](https://sofiabelen.github.io/projects/visualizing-the-aba-problem/) 需分开处理逻辑代次和内存回收。验证复用、回绕、满队列、关停、被挂起的生产者。不能证明生命周期则保留安全原语。|
|Arena 与碎片|借鉴 [Gleam PR](https://github.com/gleam-lang/gleam/pull/5824) 仅为同寿命批内临时值建 arena。先移除逐行 String 与 clone，复用有上限的 Vec，异常大批后重置容量。|[bumpalo](https://docs.rs/bumpalo/latest/bumpalo/) 整区回收不保证逐对象析构。文件、账户、JS 引用、事务和可逃逸结果留在区外。对照存活量、保留量及跨轮基线，禁止用 Linux malloc 结果推断 Win64。|
|布局与 64 位表示|依 [Greptime](https://greptime.com/blogs/2026-07-31-prom-read-conversion-optimization) 借用连续列。现每对重复复制两份 2,072 字节指纹，试每批唯一指纹表加两列索引。另测冷热字段拆分、对齐与伪共享。|[紧凑表示](https://pointersgonewild.com/2026-08-25-replacing-a-rust-enum-with-a-64-bit-word/) 只用于已测密度热点。先列位宽、符号、哨兵、端序、溢出和回绕，测 encode/decode 往返。JS 侧用 BigInt 或双 u32。禁压指针。不把至多 512 字节结果 Vec 当作百 MiB 峰值主因。|
|SQLite / SQLx|[TeaQL](https://teaql.io/blog/teaql-2000x-obvious-sqlx-query/) 的关键在约束参与关联的行。锁定语义后比较同快照批读、预编译、索引和临时排序。[查询计划](https://www.sqlite.org/eqp.html) 加调用数、扫描/返回行、busy、事务时长和 [WAL 检查点](https://www.sqlite.org/wal.html) 一起看。|筛选、归属、权限、排序、簇和锚点决定完整根集合前不可 LIMIT 40。只为已定页补无关排序的展示关系。SQLx 是候选客户端，对照时固定连接数、PRAGMA、缓存、库副本和 SQL。禁止多开写者或降低耐久性换成绩。|
|Python 内嵌 Rust|S7 的 44 次启动先分正常复用、代理故障、截止与强退。只有 Python 解析自耗时或 IPC 拷贝占主导才试 [PyO3](https://pyo3.rs/main/parallelism) 批函数。纯 Rust 段 detach，返回后再接触 Python 对象。|比较预热进程、管道、批调用，另量 wheel 冷导入。共享内存仅在拷贝热点成立后试，规定长度、代次、归还确认、崩溃重收。禁止复用未排空会话。网络等待靠截止与隔离治理。|

调度选择直接借鉴 [r/rust 的 Infino 实践](https://www.reddit.com/r/rust/comments/1ulo7pr/tokio_for_io_rayon_for_cpu_how_we_bridge_them_in/)，并用 [InfluxData 的另一条路线](https://www.influxdata.com/blog/using-rustlangs-async-tokio-runtime-for-cpu-bound-tasks/) 作对照。[Rust Users Forum 的双池讨论](https://users.rust-lang.org/t/can-rayon-and-tokio-cooperate/85022) 提醒核算共享线程预算。遵守 [Tokio 阻塞任务](https://docs.rs/tokio/latest/tokio/task/fn.spawn_blocking.html) 和 [有界通道](https://docs.rs/tokio/latest/tokio/sync/mpsc/index.html) 的实际语义。对内存另参考 [长期 RSS 讨论](https://users.rust-lang.org/t/slow-memory-creep-in-long-running-tokio-process/44115) 与 [Murlet 分域测量](https://murlet.com/blog/hunting-rust-memory-leaks/)。

## 四、怎样写测试，怎样维护一次变更

**先写会失败的行为规格。** 例如占满端口后让 A 先获授再打开 C，强制 C 先于未获授的旧 B 取下一空位，A 不得被取消。每行至少有 caseId、seq、前置条件、输入及故障注入点、有序动作、预期响应和副作用、禁止副作用、终态、清理断言。采用[具名表驱动](https://alexwlchan.net/2026/table-driven-rust/)，一行独立运行，名字写出条件与可观察结果。控制时序用手动时钟、显式屏障、可控 Promise 或假上游。sleep 仅用于真实计时轨。看门狗到期要导出未决任务并失败。

[执行附表包含五组测试和变异负例](methodology-v2-evidence.md#test-cases)。属性测试固定种子并缩减反例；JS 用确定性事件回放，Rust 用 Loom 测小交错，真实池、SQLite、子进程与浏览器另验。每条关键义务至少有一条能杀死对应错误实现的负例。禁止用被测函数生成期望、只断言 200 或重试刷绿。FFI 同时验证安全前提和 release 产物。

## 五、从派单到回退

1. **登记**。每个变更单记录 seq、用户动作、受影响调用者与事件、单一假设、反证、基线与驱动哈希、预算、责任人、回退点。先读工作树、台账及影响闭包。先固定证据规范，再做独立产品差异。用户交互最高优先，不能停后台、换缓存、减图、缩截止或降耐久性过关。
2. **证明路径**。借鉴 [This Week in Rust 680](https://this-week-in-rust.org/blog/2026/12/02/this-week-in-rust-680/) 单列调试信息配置改变造成的基准跳变，以及 [682](https://this-week-in-rust.org/blog/2026/12/16/this-week-in-rust-682/) 的版本区间与基准分组。先跑旧版红例、正常对照和错误替身，提交路径计数、断言、消费者与负例清单。驱动变更必须双跑搭桥，旧证据不改写。
3. **实施与独立审查**。参考 [Appwrite](https://appwrite.io/blog/post/appwrite-is-moving-from-php-to-rust) 分单元替换，[Messages API](https://www.anthropic.com/research/migrating-api-to-rust) 做行为差分，[Bun](https://bun.com/blog/bun-in-rust) 让独立审阅者找反例。旧版仅留在隔离对照，生产规则唯一。复核 ABI、事件、下游、可重复构建、旧库升级与回退。源码和原生件同版本；失败回退完整候选，不留双写或补丁链。
4. **性能证据**。同一发布构建配置、机器电源、数据与顺序、积压和外部限速。[随机平衡](https://google.github.io/benchmark/random_interleaving.html) 先 ≥5 对 A/A，最大绝对相对差 >5% 先定位噪声；再 ≥10 对 AB/BA，固定种子。冷启动保留首轮。计时与门禁、采样分开。V8 配对复采同负载和采样间隔，原生用 samply 或 [WPR](https://learn.microsoft.com/en-us/windows-hardware/test/wpt/windows-performance-recorder) 抓 CPU、等待、线程切换和磁盘。留构建符号、采样丢失率、栈占比及绝对 CPU/成功项，缺符号不归因。fast-anything 用于定位，rust-anything 用于隔离回放，禁止自动应用。
5. **裁决提案**。以独立轮为单位做 10,000 次配对重采样。主指标建议下降 ≥10% 且双侧 95% 比值上界 <1，可靠性按预登记错误数判。保护项单侧 95% 上界 ≤1.05，超期、失败不增，近零值看绝对数。p95 至少 100、p99 至少 1,000 个有效观测，报告分母、截止和按轮分布。缺失、路径未命中标无效；样本不足或噪声超线标不确定。S0 快捷方式至可滚动、S3 同积压前后台、当前相似检索和 S7 退出均保留。保护线未过不得用其他改善抵消。
6. **交接**。定向红绿和受影响目录 L1、全量 L0 后由 Group 跑隔离 L2/L3。记录 P25、diagnostics、JXL、跳过、停滞现场、复跑和人工项。每次新证据目录保留清单、原始事件、对比、反例、命令、退出码和裁决，台账只写增量。人工验收和发布另行裁决。

## 六、为什么上一轮遗漏，是否做 Skill

我把可控队列、纯计算的成功过早推广到真实入口。上一版已经要求分轨、负例和 A/A，但没有规定谁核对驱动、分母和分段起止，也没有让“不确定”阻止性能放行。结果是单对驱动漏掉新入口，抓取失败时丢掉错误体，首屏、翻页及内存各自混用了不同窗口。另一个盲点是把实现语言当作主要决策，低估了取消顺序、旧消费者和诊断成本。

**建议试点专用 Skill，暂不安装。** 借鉴 [pgRust](https://malisper.me/how-pgrust-was-built-four-attempts-to-rewrite-postgres-in-rust-with-ai/) 小范围校正再扩大。拟名 `r275-perf-review`，只在性能归因、基准修改、原生迁移和放行复核时触发。入口只问目标路径、工作量守恒、故障、回退与证据；按需加载实验单和用例。确定性校验进入版本化工具，Skill 不复制规则、不自动授权。

用未见材料盲测有无 Skill 两组。必须拦住单对冒充批处理、缺失补零、同值旧代、只报成功、峰值与起止差混用；正确对照应可放行，无关 UI 任务不触发。比较误放、误拦、耗时和证据完整度。漏拦先补负例，再改流程。若脚本即可覆盖且 Skill 没有增益，只保留项目规则。
