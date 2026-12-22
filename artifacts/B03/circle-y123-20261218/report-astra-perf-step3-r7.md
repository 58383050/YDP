# B03 Step 3 r7 实测和 Rust 迁移

2026-12-22，Windows x64，Node 24.21，Rust 1.100.1。覆盖 594 回链、628/631 重扫、640 启动、112/114/649/650 视图与分页、473/479/486 归属、683 相似轮、746/747 封面、95/1088 详情和 1006 故障链。所有相对路径均指本仓。本轮状态为未验收、未发布。

**结论**　高缓存十图、翻页、受控低缓存详情过线。满载事件循环和冷启两个预算未过，服务峰值 RSS 增加 13.83%。三组 L1 和 L0 通过，仍不建议作为性能达标版本合并。

## 1. 热点清单和可证边界

[原 r5 快扫](perf-step3-r5/scan-B.json) 只包含合成 4 万行回链任务。按 [采样 share ≥ 5%](perf-step3-r7/hotspots.json) 逐行核对，另计前次独立分页快扫。两次采样分母不同，不存在一张同时覆盖整机 S0/S2 的 5% 排名。S0/S2 依据用户点名和 [A 栈](perf-step3-r7/top-A.log)、[满载栈](perf-step3-r7/cpu-stressRust.log) 补列。

|原证据或指定路径|Rust 生产实现（src/server/native/）|回放场景|
|---|---|---|
|step 32.3865%|kernel.node → links.rs，驱动游标、页批、写入和推进，事务仍在同一 SQLite 连接，沿用 pixivBacklinkOf 可信来源裁决|links，800 行含重复 PID，追加伪域名|
|segmentsOf 7.1349%|links.rs，逐段切分、百分号解码、无效 UTF-8 原段保留|links，含编码斜杠、空段、NUL、坏转义|
|scan.mjs 模块体 6.3241%|采集脚本建库与计数，无产品入口，保留 JS 对照|不计产品迁移|
|bench.mjs 模块体 13.1756%|分页测试驱动本身，无产品入口|不计产品迁移|
|独立分页 pageStarts 27.574%|projection.node → view.rs/pages，按整簇切页，空集保留第一页|0、39、40、41、7486|
|S0 全库归属与候选索引|view.rs/bindings、participants、inventory、candidates，重名歧义、参与去重、主作者和 PID 倒排、社团提升、稳定顺序|ownership，24 与 922 个人和参与两路；另有晋升、回滚负例|
|S0 首屏物化|view.rs/materialize，遍历排好序的卡和来源、生成显示来源并物化卡片，主线程保管冻结文档、版本和锚点|view，首屏、第二页、全量冻结卡片|
|S2 封面缓存与调度|kernel.node → cover.rs/lookup、admit、schedule，缓存索引、增量准入、按站额度和勾选优先稳定分区|cover，96 项、命中、清理、可见项抢先|
|S2 侧栏和通知|kernel.node → panel.rs/group、failures，账号分桶、最后恢复之后的错误链|panel、failures|

两份 Node-API 扩展通过 [构建工具](../../../tools/build-interaction-native.mjs) 用 rust-lld 生成，分域编译、离线加载。[独立重建](perf-step3-r7/rebuilt.json)核对全部源码与两份产物 SHA-256 一致，kernel 14,848 和 projection 17,920 字节。Rust 负责上表循环与判定，JS 通过同步 Node-API 回调提供数据库、Map、文件、网络与对象转换。SQLite 查询、身份可信性规则、排序规则、HTTP 和端口授权仍由原有模块唯一负责。没有把 JS 回调耗时算为 Rust 纯计算收益。两个只读 Worker 各持一个连接，每次请求独立 WAL 快照、发送前释放。每个通道串行，Rust Vec 预分配，所有句柄只在当前调用内使用。没有再加 Tokio、Rayon 或全局无锁队列，避免与 Node、libuv、图像解码线程争核。只支持本项目现行 Windows x64 node.exe。

## 2. 变更、假设和止损

- [回放脚本](perf-step3-r7/replay.mjs)、[输入](perf-step3-r7/cases.jsonl)。D:/program files/tools/rust-anything 的 c2f0a304 启动器与 6.3.0 本机 Windows 发行版启动器 SHA-256 同为 BC46CDCC192467D8C0A8C5255E31B9A2DD737F45F2F09C61C8CEF68E95F7604C。隔离工程按 root.txt 指向 Group r6 快照执行 `app record . --no-traps --inputs cases.jsonl -- node replay.mjs`，切换到合并工作树后 `app replay . --json`。首次 [9/9](perf-step3-r7/replay.json) 的旧端全部 ENOENT，废弃。改为相对脚本定位后 [复录 9/9](perf-step3-r7/replay2.json)。最终增加面板、错误链两项并独立检查每项退出码与 SHA-256，[第三轮](perf-step3-r7/replay3.json)两端同错作废。[第四轮](perf-step3-r7/replay4.json)暴露 SQLite 锁冲突，只读连接及回放增加 5 s 有界等待，复录后 [第五轮](perf-step3-r7/replay5.json) 11/11、跳过 0、fallback=null，[独立摘要](perf-step3-r7/verified-hashes.log)也全部一致且退出码为 0。本回放覆盖明确输入，不代表所有业务义务已认证。
- 冷启动的首次投影在只读线程计算，避免 7,000 多件作品的元数据、来源和归属求值挤占 HTTP。分阶段加载 Node 域，拆出历史回填 Worker。未改变快捷方式的 build 判定、健康响应条件或原探针。恢复重扫按原状态集合一次 UPDATE，保留主键排位。[复测栈](perf-step3-r7/startup-register.log)显示了此前逐项提交的成本。相似轮复用不再提前物化全库，新开轮才取卡，同事务完成判序前后共享一次归属快照。
- S2 初版把侧栏失败链移出主线程，但 [压力栈](perf-step3-r7/cpu-stressRust.log) 显示同一段仍有 3,798 个 toAccount、2,416 个 sendJson 命中。面板改在独立只读线程整体投影，后台 SSE 一次只保留一个在途读取和一个补读，用户主动刷新直达。下载状态按请求 workId 集合投影，保留参与及社团规则。归属索引用 total_changes 和 data_version 识别同连接和外部写，事务内不复用事务外索引。
- 退出规则。出现业务摘要差异、权限隔离错误、低缓存以失败冒充成功立即否决相应结论。首次快照、面板、重扫与相似轮多次归因后仍超预算的指标保留红色，不通过缩短 60 秒、延长超时或关后台再宣称合格。S6 相同输入、提交数和结果是前提，两组峰值重叠或吞吐回退超过 5% 不接受以吞吐换内存。下一轮必须能复现同一栈，不能无条件再加线程。
- 合并工作树 ResolutionFilterEditor.vue 原有 fetch(URL) 无法被静态扫描判定为本地路径。GET/PUT 统一经请求函数使用字面量 /api/ui-prefs/waterfall_resolution_filter，不修改白名单。[原红](perf-step3-r7/red-egress.log)、[绿](perf-step3-r7/green-egress.log)。新增用例验证 200 次读取复用、同连接/外部事务回滚、封面调度、重复详情与坏图、冻结分页和取消、SSE 风暴、相似轮惰性取卡。

## 3. 隔离方法与结果

[Group r6](report-group-perf-step4-l2-r6.md) 为外部参照。A 为 D:/tmp/r275-step4-r6-snapshot-20261222，B 为候选独立构建。每轮复制同一 pristine-db，重定向图库及备份，测试使用专用端口 42897，外网和 Python 禁用，图库不可达。真实 Node --desktop 入口、首个 health、waterfall、Chrome，独立客户端计时。没有对生产快捷方式执行操作。不同轮 quick_check 的结束时点会改变 60 秒内的负载，严禁把未进入后台的样本当同负载结论。

[冷启动](perf-step3-r7/cold.cjs) 使用 Step 2 10 ms 探针、threadId=0、前 60 秒已完成的桶。之后每 100 ms 的 health 探针和画师 922 请求另记。首个 waterfall 的 HTTP 用时与主线程可用性分列。[S2](perf-step3-r7/stress.cjs) 先查 24、922 各 40 件，独立目录复制 79 组高缓存素材。30 次高缓存正式观测，每次之前切回 922，每 10 次再完整观察一次 922，三次保留原 30 s 首图截止时间。记录切换到视图、浏览器可见图、随后 Node 十张 sample 并行墙时、HD、第二页。该压力序列与 Group 交替 20 次不同。以 nearest-rank 报告观察值，30 次不足以推断总体 p95，时间序列不独立。没有完成 5 对 A/A 与 10 对 AB/BA，不宣称统计显著或正式验收。

### S0 主线程和端到端

|离线大库样本|health 就绪 ms|首个 waterfall HTTP ms|前 60 s 主线程 p99 / max ms|>100 ms 次数|
|---|---:|---:|---:|---:|
|[r6 对照](perf-step3-r7/coldA.json)|1035|1417|16.166 / 1411.748|2|
|[r7 阶段](perf-step3-r7/coldRelease.json)|1106|1743|27.116 / 541.752|3|
|[r7 最终](perf-step3-r7/coldVerified.json)|1076|1616|25.553 / 570.967|4|

**两个冷启动目标均未达标。** [阶段序列](perf-step3-r7/delays.ndjson)、[最终 3804 个间隔](perf-step3-r7/delays-final.ndjson)、[分桶原始数据](perf-step3-r7/timing/)。首秒最大间隔 167.313 ms，原 1.4 s 首屏阻塞不再出现在同一位置，但首个 API 变慢 199 ms。最大两个间隔出现在第 53.903 和 59.966 秒结束的桶，分别 557.671 和 570.967 ms。10 s 常驻诊断另报 max 584.057 ms，采样周期不同，未混进 10 ms 序列。r6 对照 60 秒内 health 探测最大往返 15 ms，r7 为 511 ms，不能把峰值改善推断为冷启期间交互全面改善。Group r6 的 25.327 / 1422.729 ms 是不同轮次的外部参照。

### S2 满载交互

阶段采样 [汇总](perf-step3-r7/summary.json) 和 [延迟序列](perf-step3-r7/delays.ndjson) 保留了不利结果。下表前 3 行均为 r7 过程样本。第 1 行额外开 V8 CPU profiler，不能用于计算加速比。末两行用同一份脚本，均在门禁进程结束后运行，先 r7 后 r6。p99 直接使用 Step 2 探针 delaysMs，没有再扣除 10 ms。主线程汇总只含已刷出的桶，测试隔离进程结束时可能漏最后不到一个完整桶。

|版本|满载全窗 p99 ms|高缓存十图墙 p95 ms|高缓存页 2 p95 ms|切换至视图 p95 ms|进程峰值 KiB|
|---|---:|---:|---:|---:|---:|
|Rust 初版带 CPU 采样|212.242|1804|208|4178|1570364|
|独立侧栏读线程|194.802|309|58|1931|1121496|
|相似轮和重扫调整|160.079|487|109|1340|1107808|
|[r7 最终](perf-step3-r7/stressVerified.json)|156.813|297|56|1408|1133076|
|[r6 同脚本](perf-step3-r7/stressReference.json)|2838.811|4564|1184|6515|995384|

**r7 高缓存两项达标，满载主线程未达标。** [最终汇总](perf-step3-r7/stressVerified-stats.ndjson) 30 次十图共 300/300 成功，翻页 30/30 HTTP 200。十图 p50/p95/max 为 180/297/307 ms，翻页 9/56/84 ms。剔除最初 10 次后两项 p95 为 297 / 56 ms。注意十图墙测的是页面已有可见图后再取十张，切换到首张可见图的完整 p95 是 1692 ms。[r6 同脚本](perf-step3-r7/stressReference-stats.ndjson) 十图共 300/300，首张可见图 p95 12217 ms。Group r6 十图 13960.596 ms、翻页 1936.754 ms 受外网、序列和机器负载影响，不用作百分比基线。

主线程 7575 个样本中 192 个 ≥100 ms，前 60 s p99 118.762，60 s 后 165.198，最大 1681.722 ms 在约 61 s。两个阶段均超标。r7 服务进程峰值 RSS 比 r6 高 137692 KiB（+13.83%），含两个只读线程，不能只看主线程 JS heap。相邻两次压力测试都在第 61–63 s 附近出现超过 1.5 s 的停顿，均早于受控组发起。[常驻诊断](perf-step3-r7/timing/stressVerified-diagnostics.json) 第 61 至 71 s 的 heapUsed 从 259 到 418 MiB，同时进程 RSS 从 848 到 1020 MiB。与后台启动和多份投影重叠，不能凭这些数字定性为 GC 或 Rust 内存泄漏。

**受控低缓存详情零超时。** [侧端口](perf-step3-r7/control.cjs) 运行在同一服务主线程，独立测试队列使用产品 createHdFetcher、createPreviewCache、createDetailQueue。第 75 s 先阻住两张图，确认两张都到上游，再由独立客户端串行请求 30 张不同的 PNG，每张上游延迟 50 ms，客户端上限 30 s。r7 30/30 HTTP 200 且逐字节相同，每张一次，上游阻住的两张释放后也成功。p50/p95/max 为 79/448/560 ms。r6 28/30，2 张为 HTTP 502，30 张中客户端超时 0，p50/p95/max 为 4876/24691/27872 ms。独立占位的两张慢图不计入 30 张，r6 中这两张客户端均在 30 s 超时，因此只保证开始时占位，非全程持有。该受控组使用合成授权事实，不覆盖真实端口池、代理、远端账号。两轮均断外网，真实路径中 r7 的 3 次低缓存均未出图，HD 全为 502，30 次高缓存 HD 为 404。这些失败未计为受控成功，也未证明 Group 原 2/30 超时消失。

[同窗对照](perf-step3-r7/same-window.ndjson) 使用从探针启动到 60、150 s 截止的完整桶。这是复查长停顿时增设的描述窗口。r6/r7 在前 60 s 分别记录 512 / 2947 个间隔，p99 为 1548.399 / 118.762 ms。在前 150 s 分别记录 638 / 6325 个间隔，p99 为 4279.018 / 161.123 ms，超过 1 秒的样本从 40 到 1。严重卡顿期间定时器本身也停，p99 的分母不相同。超过 100 ms 的绝对次数反而从 107 到 187，超过 250 ms 从 92 到 21。长停顿大幅减少，短停顿仍密集。同样只看开头十次高缓存，首图中位数 3233 → 915 ms，十图中位数 146 → 42 ms，翻页中位数均为 4 ms，最慢一次翻页 7 → 21 ms。两侧均 100 张成功。不可把前十次当作满载表现。

### S6 内存归因

[真实执行器脚本](perf-step3-r7/memory.mjs) 以同一 512 张真实封面字节供货，使用生产 createCoverConnection、createPairExecutor、Rust 比较器及 SQLite WAL 落库。每次独立库，按 32 对流式执行，130,816 对、4,088 批及提交、224 命中、单对调用 0。四轮输入与落库摘要一致，后者为 4d0ba1d7ad8b159442e05a0443f01ac00c825bfeaa38504d3d055c8e8baf0cba。未模拟全量上游读取和实际大库历史，不能替代 Group 标准采集器。

|ABBA 顺序|墙时 ms|CPU ms|其中同步提交墙时 ms|峰值 KiB|RSS 终点差 MiB|
|---|---:|---:|---:|---:|---:|
|[r6](perf-step3-r7/memory-r6.json)|10278|13234|4101|192128|104.7|
|[r7](perf-step3-r7/memory-r7.json)|11045|13312|4779|177488|90.4|
|[r7](perf-step3-r7/memory-r7b.json)|10726|13609|4305|191516|104.2|
|[r6](perf-step3-r7/memory-r6b.json)|10335|13562|4053|192820|105.3|

以 r7 第一轮为例，ArrayBuffer 从输入后 21.5 MiB 到第 16 批 42.5 MiB，末批 42.4 MiB，约一份额外语料量，符合图像字节快照规模。同期 V8 heapTotal 从 11.8 到 41.3、77.0 MiB，heapUsed 末批只有 34.6 MiB。external 包含 ArrayBuffer，不能重复相加。其余 RSS 混有解码器、SQLite、分配器和映射页，不能直接记为 Rust 泄漏。两轮峰值差异较大，r7 墙时均值约慢 5.6%，其中大部分差额发生在提交，无法证明降峰或性能等价。相似轮读面以外，未调小缓存、降低并发或修改比较与持久化语义。Group 标准路径留有全量 pending、samples、facts，312,480 KiB 不与此路径直接相减。

## 收口判断

**本轮不建议按性能达标合并。** 两个受检快扫中达到 5% 的产品函数，以及指定的归属倒排、物化、缓存索引和封面调度核心已有原生实现和回放。回放等价不说明整条通路已在 Rust 内执行，也不能证明延迟符合预算。满载 p99 从不带 V8 采样的 194.802 到 160.079 再到 156.813 ms，最后一步差异约 2%，负载还多一条受控通道，已不足以支持继续叠加相同优化。冷启原首屏长停顿已移走，晚段峰值仍在。保留原超时与完整工作量，停止继续加线程、缩小缓存或扩展未经证实的 FFI 边界。

下一轮只在能取得同窗归因的条件下继续。记录 quick_check 完成、健康补检、重扫登记、相似轮提交与 worker 反序列化的进出点，按 >100 ms 区间对齐 ETW / V8 主线程栈。若 [相似轮判序](perf-step3-r7/startup-similarity.log) 再次命中，优先把同一事务内的全量归属读取改成带版本校验的批量列投影。只有完成前后的可见序列、归属及回滚摘要一致，原停顿窗口缩短且首页与高缓存交互未退化才保留。继续要求 S0 全窗 max <250、p99 ≤20，S2 p99 <100。另需 Group 在线重测真实低缓存链和标准 S6。

## 验证与变更面

- [首次定向](perf-step3-r7/target.log) 32/33。P25-01 首图 4076 ms 超 4000 ms。只读连接改为与浏览器启动并行后，[隔离定向](perf-step3-r7/target2.log) 33/33。P25 8/8、diagnostics 2/2、80-desktop-entry-jxl 3/3、egress 4/4、r3/r4/r7 共 13/13、747 3/3。实际快捷方式目标脚本到判定 352 ms、开始服务 363 ms、就绪 1905 ms、渲染卡 3257 ms、首图 3336 ms。测试使用已构建的隔离副本，未双击生产快捷方式。
- [合并映射](perf-step3-r7/coverage.json) 由各组 scope 并集重新计算，对照实际 mapped.tests 去重，重叠用例不相加。
- [L1 A](perf-step3-r7-l1-a/validation.json) 299 文件，1166 项中 1165 通过、0 失败，504 真实 X cookie 1 项 SKIP。[L1 B](perf-step3-r7-l1-b/validation.json) 301 文件，1094/1094。[L1 C](perf-step3-r7-l1-c/validation.json) 54 文件，209/209，P25 就绪 1593、卡 2887、首图 3046 ms。三组均 PASS，合并计划 600 文件，实跑 600，缺失 0。Node 分别耗时 581、593、114 s，含隔离准备等的门禁总耗时分别为 615、598、137 s，超 60 s 目标，保留 WARNING。
- [L0 初检](perf-step3-r7-l0-probe/validation.json) 通过。全量 [L0 收口](perf-step3-r7-l0-final/validation.json) 包括 src、tests、tools、启动脚本、验收表、原件、报告及台账，11 项全部通过，2088 个文件无超限，耗时 4567 ms。执行时间警告仅按各次门禁实际结果记录。
- 隔离库、测试密钥和 79 组复制的封面已清理，复跑须从相同模板重新建立本轮隔离输入。未执行 L2/L3、真实外网、生产快捷方式或长时桌面验收，未启动或重启生产服务，未提交、推送。生产库、WAL、SHM [只读哈希对照](perf-step3-r7/db-after.json)。

### r7 变更文件

- 新增 src/server/native/{bridge,kernel,links,cover,panel,projection,view}.rs、{kernel,projection}.node 和 tools/build-interaction-native.mjs。
- src/server 下的 platform/source-url.js、platform/works/backlink-index.js、cover/{generator,cache}.js、artist-panel/{query,routes}.js、crawl/{failure-target,repository,queue}.js、identity/coop-credits.js、waterfall/{domain,paging,repository,routes,view,order}.js、notifications/{routes,cards}.js、similarity/{round-store,runner}.js、wiring/{notification-domain,panel-worker,read-snapshot,view-worker,view-reader,history-worker}.js、http/routes.js、main.js。
- src/web/main.js、src/web/shell/{ResolutionFilterEditor.vue,stream-wiring.js}，tests/unit/perf/r7-interaction.test.mjs。旧 P25 等作为回归入口，未更改预算。[范围哈希](perf-step3-r7/scope.json) 对照 r6 与实测副本，所有列出的 src 文件一致。构建工具另在独立重建目录运行。实测驱动及逐次证据在 [perf-step3-r7](perf-step3-r7/)。
