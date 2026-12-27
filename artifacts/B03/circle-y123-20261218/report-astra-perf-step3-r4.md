# B03 Step 3 r4 性能整改与实验记录

2026-12-21 · Astra · [协议](report-astra-perf-research-and-methodology.md) · [Group r3](report-group-perf-step4-l2-l3-r3.md) · [运行清单及逐文件哈希](perf-step3-r4/manifest.json)

**受控实验中当前详情优先拿到空位，D 站可用样图的原图流量减少，首屏查询和大批配对加快。全局性能仍待验收。** 离开项尾延迟上升，部分 A/A 波动越过 5%。保留失败和不确定项，不能据此注销 Group 的外网失败。

## P0 详情与封面

**S4，seq 94–100、104、1087–1088**。两个请求还在等端口就能占满两项准入预算。已离开的任务可以挡住新详情，池内再高的优先级也帮不到尚未进池的请求。现在只撤回尚未获准的旧票，保留原 Promise、账号、版本、去重与离开栈。恢复时重新申请，获准和传输中的任务继续完成。退出时释放暂停项。真实池竞争负例先红后绿。

- [独立发起与观测](perf-step3-r4/interactive.mjs) 按单调时钟计划每 50 ms 打开一张，独立发状态查询，同步离开上一张。真实队列、缓存和通道，合成单口等到第 20 张计划时点后 30 ms 放行，每张模拟 22 ms。旧实机驱动串行状态查询，实际间隔约 1.6–1.8 秒，不能直接对比。
- [全冷 10 对](perf-step3-r4/i-ab.ndjson) 每侧 200/200 内容正确，实际发起相对计划的最大滞后 16.2 / 15.7 ms。最后一张最先取件 0/10 → 10/10，末张中位耗时 93.28 → 62.77 ms，配对比 95% 区间 0.647–0.686。两边均无异常，零失败样本不能证明实际 502、断连或超时已消失。
- **代价**。包含离开项的 200 次耗时 p95 为 1,434.23 → 1,527.16 ms（+6.5%，超 5% 保护线）。原先 0 号先取件，1 号也提前取件，现按 19 至 0 取件。物理单口总工作量没变，最早离开的项排到最后。用户优先规则保留，整组不标无退化。应在真实多口核对所有离开项截止完成率和最老等待时间。

**S2，seq 746–747、1098**。D 站显示图可用后仍要读原图判动画。沿用 Y 的 JPEG 前 64 KiB 检查，确认静态才放行。模糊 206 与拒绝 Range 的 416 回到完整取件，动画保持拒绝，未请求 Range 的 416 不触发重试。无可用样图、非 JPEG 和 P 站保留原规则。没有扩大端口或放宽超时。

- 同一 [全冷回放](perf-step3-r4/summary.json) 的合成 D 站十图每侧共 100/100 正确。每轮 20 次图片 GET，响应字节 10,521,880 → 673,420，十图耗时 94.65 → 32.92 ms，配对比区间 0.343–0.353。模拟速率固定，显示图由 sharp 生成，原图附 1 MiB 填充。该量级取决于站点支持 Range 和样图可用。首次实验之后仅细化 416 条件，以下补测针对最终代码。

## P1 首屏与相似度

**S0，seq 614、638、649–651**。[A](perf-step3-r4/view-A.log) 和 [B](perf-step3-r4/view-B.log) 的 SQL 计数显示首页逐轮枚举从 3,851 次减到 1 次。沿用 gates 发布资格，SQLite 先按轮次再按作品记录排序，按 work_id 保留首次出现。按轮驱动的 CROSS JOIN 可用已有 round_id、release_state 索引。组装作品来源及归属用同一延迟读快照，finally 释放，元数据仅读消费列。没有改库表或预热首请求。

- [真实隔离库只读视图](perf-step3-r4/view.mjs)，单独快照变体 3 对仅作筛查。完整 10 对首页 700.05 → 595.62 ms，画师 922 为 566.22 → 442.99 ms，双视图 CPU 1,515 → 1,406 ms，至第二个视图的峰值 200,732 → 199,276 KiB。两视图及 20 详情、10 封面事实的稳定字段摘要一致。此轨省略相似读面。
- [V8 复采](perf-step3-r4/cpu-profile-top.log) 共 974 → 836 个样本。statements.all 113 → 60，parseTags 139 → 124，listByWork 130 → 103，仍有 7,486 次来源和元数据查询。后续应量标签解析与来源批读，避免在未定位前重写分页。

**S6，seq 681、683**。沿用 fast-anything 的离线命令与热点复采思路、rust-anything 的输入回放与输出差分。Win64 Node-API 手写 ABI 直接重建，在临时副本二次编译产物 SHA-256 相同。未让工具自动改写业务代码。

- 实际组合根注入批比较器。生产按现有 32 对节流，每批以页键共享封面、按字节对象去重指纹，最多两路异步取指纹。异步步骤结束后才同步装入两列 2,072 字节记录，复用定长缓冲。Rust 每次按实际 1–32 对预留 Vec，最多 512 字节结果区，读完再写，可处理输出与输入重叠。不跨 await 保留原生指针，不持有全部页对。保留单对和批量共用判据、缺封面跳过、已完成前缀入库和事件通知。批内解码异常会中止本批计算，不写伪完成。
- [固定语料](perf-step3-r4/pairs.mjs) 预载输入，每 32 对流式计算五项直接度量与 verdict 的摘要，256 对让行。512 图每轮 130,816 对、224 命中，两侧每轮 SHA-256 均为 `3226cb0bef4edfcff90fd3ca9e660637956ad3986ec876debb3020870b76c41e`。终身峰值与计算窗口 RSS 起止差分列，不能拿 Group 保留全部 samples 和 facts 的 162.4 MiB 直接相减。
- 单路批量探索为 7,877 ms / 180,268 KiB 一轮。两路后 V8 总样本 4,771 → 3,088，idle 3,547 → 2,105，digestOf 107 → 46。idle 不能推断 libvips 的 CPU 时间。收益包括去重、批处理和异步重叠，不能全部归给 Rust。原生只算整数度量，未叠加 Rayon 线程池。

## 方法、误差与补测

- 机器为 Win10、Ryzen 7 4800H（系统可见 7 核 14 线程）、Node 24.21.0、sharp 0.34.0、Rust 1.100.1，平衡电源。A 为 Group r3 快照，B 为当前工作树。相同离线资产，独立进程及只读隔离大库，回环端口随机分配，未清 OS 页缓存。采样和门禁分时，计时轮不开 CPU profiler。主对照以场景为单位，部分发布查询、投影和异步改变组合测量，无法逐项分摊收益。
- 首轮 5 对 A/A、10 对 A/B 严格交替 AB/BA，未随机；[补测](perf-step3-r4/series.mjs) 固定种子 1221，在每批内打乱平衡次序，10 对各 5 次 A 先、B 先，先作同负载 A/A 筛查。补测分组顺序见下。每轮进程 CPU 为 user+system，峰值为终身 maxRSS（KiB），起止差为 RSS 字节差。两者不相加。无上游子进程资源计入。计时到服务结果或客户端读完 JSON，未计浏览器绘制。
- [统计脚本](perf-step3-r4/summary.mjs) 用 nearest-rank 下中位数，按独立轮的 B/A 比率重采样 10,000 次，ci 依次为 2.5%、95%、97.5%。表内两侧独立中位数之比不等于配对比中位数。单侧 95% 上界超过 1.05 标不确定或退化。A/A 样本仅 5 对，漂移记录取最大绝对相对差。单组不足 100 次不估 p95。
- [视图 A/A](perf-step3-r4/summary.json) 首页漂移 5.6%，画师 9.9%，CPU 10.4%。S6 512 墙时 3.5%、峰值 0.7%、CPU 7.1%。[HTTP A/A](perf-step3-r4/v-http-aa.ndjson) 首对首页 1,327 / 804 ms，之后各次 736–829 ms，未删首对。页缓存、进程冷启动和调度影响未完全分离。50 ms 切换的计时滞后可到约 16 ms；短 CPU 样本有约 16 ms 台阶。高噪声指标保留方向，禁止用小差值判定达标。
- [S4 补测](perf-step3-r4/rapid-summary.json) 16 热 4 冷，200/200 → 200/200，最新优先 0/10 → 10/10，末张 93.80 → 62.23 ms，全项 p95 217.77 → 237.18 ms。全热 200/200 → 200/200，均零上游，p95 0.457 → 0.538 ms。混合末张 A/A 最大差 23.3%，以顺序和故障数为主要依据。
- [S2 回访](perf-step3-r4/revisit.mjs) 为同一组十张不同图。两侧首切各 100/100 字节正确，首个完成 90.91 → 27.63 ms，十图 91.28 → 28.00 ms。九次回访各侧 900/900 命中，无额外 GET，九次累计 9.66 → 10.07 ms，单侧上界 1.094，A/A 最大差 20.4%，热态耗时不确定。首切 A/A 最大差 10.2%。内存缓存和合成上游无法复现真实磁盘、代理与外站失败率。
- [HTTP 独立轨](perf-step3-r4/api.mjs) 使用真实 createHandler、waterfall routes、相似读面及只读库，独立回环端口，不挂后台 drive、桌面或浏览器。[10 对结果](perf-step3-r4/http-summary.json) 首页 755.71 → 618.73 ms（配对区间 0.764–0.836），画师 624.02 → 567.72 ms，双请求 CPU 1,672 → 1,484 ms，至画师请求的峰值 210,848 → 203,880 KiB。首页、画师和第二页去除随机 viewId 后摘要一致。首次翻页 3.44 → 4.73 ms，单侧上界 2.248，A/A 最大差 113.1%，不能判为通过。

- [连续翻页复验](perf-step3-r4/pages-summary.json) 独立进程各 10 轮，每轮按冻结 viewId、version 在第一页与第二页之间往返 20 次，逐页断言 40 张卡内容和次序。200/200 → 200/200。首次翻页中位数 3.90 → 3.92 ms，上界 1.074。连续翻页 p50 2.20 → 2.20 ms，p95 4.92 → 3.57 ms。每轮平均的中位数 2.45 → 2.45 ms，单侧上界 1.019，A/A 最大差 18.8%。两次首屏改善方向一致，尚无稳定的翻页提速证据。
- [故障脚本](perf-step3-r4/fault.mjs) 对 [A](perf-step3-r4/fault-A.json)、[B](perf-step3-r4/fault-B.json) 各做 3 种热度 × 5 种通道结果，包括正常、首包或正文让行、模拟 502 和抛出断连异常。每侧 300 次打开，4 个预期错误全部暴露，重新打开成功，不缓存失败，不复用异账号或异版本结果，授予和释放数一致。在有冷项的 10 格里 B 均先取最后一张。此为通道级故障注入，不含真实网络超时。
- 灵敏度抽查每格仅一对，16 热 4 冷。[串行观测](perf-step3-r4/bridge.ndjson) 时端口提前空出，两侧均依次取 16、17、18、19。[150 ms](perf-step3-r4/gap150.ndjson) 与 [500 ms](perf-step3-r4/gap500.ndjson) 独立观测时，两格均从 16 首取变为 19 首取。只作顺序核验，未扩成完整多速率计时矩阵。

### S6 分规模对照

墙时、CPU 单位 ms，峰值单位 KiB。每档 10 对。配对区间只针对墙时，其余指标及双侧区间见 [32、128](perf-step3-r4/small-summary.json)、[256](perf-step3-r4/medium-summary.json)、[512](perf-step3-r4/summary.json)。

|图数|对数|墙时 A→B|比值 95% 区间|CPU A→B|峰值 A→B|
|---|---:|---:|---:|---:|---:|
|32|496|345 → 258|0.690–0.784|485 → 452|70,420 → 70,376|
|128|8,128|1,371 → 1,038|0.724–0.777|1,781 → 1,797|89,440 → 89,964|
|256|32,640|3,502 → 2,314|0.650–0.665|4,484 → 4,328|120,356 → 119,192|
|512|130,816|8,332 → 5,270|0.629–0.645|10,155 → 9,827|192,040 → 181,996|

512 图计算窗口 RSS 起止差 106.79 → 96.99 MiB，批耗时最大值的跨轮中位数 500.86 → 301.52 ms（含异步等待）。主任务墙时降 36.7%，峰值降 5.2%，CPU 时间降 3.2%，不能推出瞬时占用下降。32 图首轮 315.79 → 237.68 ms，CPU 422 → 422，单侧上界 1.076。表中随机复测 32 图 A/A 墙时最大差 11.7%、CPU 15.1%。128 图 CPU、起止差单侧上界分别为 1.097、1.057，均超保护线，峰值上界 1.008。256 图三项 A/A 均在 5% 内。

**含落库的独立轨**。[commit.mjs](perf-step3-r4/commit.mjs) 使用真实 executor、cover connection、pair store 和每进程新建的临时 SQLite WAL 库。取图端返回同一预载图片。与生产相同每 32 对提交，计时从配对开始到最后一次提交，事后分 128 行读回验算。包含查重、提交和同步检查点，不包含建库、外站或读回验算。不同于 Group 全量保留结果驱动。

- [10 对结果](perf-step3-r4/commit-summary.json) 每轮 4,088 次提交、130,816 条、224 命中，行序及内容摘要 `4d0ba1d7ad8b159442e05a0443f01ac00c825bfeaa38504d3d055c8e8baf0cba` 完全一致，终点 WAL 均为 4,255,992 字节。封面提供器调用 261,632 → 135,214，不能等同物理读盘。墙时 13,222.91 → 10,241.85 ms（−22.5%，配对比区间 0.761–0.794），其中事务 4,141.70 → 4,085.66 ms。CPU 13,312 → 13,079 ms，单侧上界 1.008。
- **内存结论有边界**。含提交终身峰值的跨轮最大值 219,496 → 213,272 KiB，跨轮中位数 201,592 → 204,724 KiB（+1.6%）。起止差中位数 119,029,760 → 122,068,992 字节。峰值与差值单侧上界 1.020、1.042，均在 1.05 内，但未证实完整流程降峰。该轨 A/A 墙时漂移 8.5%、峰值 7.0%、事务 20.3%。下一轮需分离 SQLite 页缓存、WAL 检查点、libvips 与 V8 堆的驻留量。

### 复现入口

从仓库根目录运行，以下命令先把本轮探针复制到空白证据目录。保留脚本要求的独立实验路径，恢复来源相同、重定向后的隔离库及只读输入，核对清单哈希。严禁指向生产库。原始图、数据库、账号与临时配置不随证据交付。每次 series 新起进程，已有输出拒绝覆盖。

```powershell
$a = 'artifacts/B03/circle-y123-20261218'
$out = Join-Path $env:TEMP ('r4-replay-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $out | Out-Null
Copy-Item "$a/perf-step3-r4/*.mjs" $out
$base = (Get-Content "$a/perf-step4-r3-gates/snapshot-path.txt" -Raw).Trim()
$lab = 'D:/tmp/r275-r4-1221'
node "$out/series.mjs" $base $lab revisit-aa revisit v-http-aa v-http i-mixed-aa i-mixed i-hot
node "$out/series.mjs" $base $lab s6-32-aa s6-32 s6-128-aa s6-128 s6-256-aa s6-256
node "$out/series.mjs" $base $lab s6-commit-aa s6-commit
node "$out/series.mjs" $base $lab v-repeat-aa v-repeat
node "$out/fault.mjs" $base
node "$out/fault.mjs" (Get-Location).Path
node "$out/summary.mjs" v-repeat-aa v-repeat
```

首轮按奇数 AB、偶数 BA 独立执行 interactive.mjs ROOT 50 0、view.mjs ROOT LAB、pairs.mjs ROOT SIZE，A/A 两次均用 A。每行存 i、k、v 三个字段（轮号、A 或 B、JSON 输出），同名 .ndjson 交 summary.mjs 复算。计数另用 view.mjs 的 sql 参数，认 view-A.log 和 view-B.log；sql-a.log、sql-b.log 为早期 stderr 格式化记录，不作依据。

## 验证及可追溯范围

- [两条先红记录](perf-step3-r4/red.log) 和 [最终定向](perf-step3-r4/target-final.log) 均保留。Node 串行 41/41，其中 P25 8/8、diagnostics 2/2、80-desktop-entry-jxl 3/3，另含实池竞争、D 的模糊前缀和 416、跨轮首条去重、候选排除、ABI 长度及重叠、32 对一致性、失败通知和跨批重取。入口测试输出已有 DEP0190 警告。
- [L1 覆盖复算](perf-step3-r4/coverage.json) 按全部受影响路径映射 459 个测试文件，三组去重后覆盖 459，缺项 0。测试有交集，不累加用例数。三组均超 60 s 目标，保留 WARNING。
- [抓取及平台](perf-step3-r4-l1-a/validation.json) 257 文件，992 通过、0 失败、1 跳过（504 真实 X 凭据），371.8 秒。[瀑布流、相似与装配](perf-step3-r4-l1-b/validation.json) 177 文件，559/559，237.2 秒。[预览、封面、图像及启动](perf-step3-r4-l1-c-build/validation.json) 62 文件，214/214，188.4 秒。
- [首次 C 组](perf-step3-r4-l1-c/validation.json) 205/206。门禁静态识别不到子进程间接使用 dist/web，跳过构建，80 正常入口根页返回 404。加入同属影响范围且显式依赖构建物的 640-fast-start 后整组通过，未改原断言、未用共享 dist 填充隔离副本。构建有大块体积提醒。
- [最终全量 L0](perf-step3-r4-l0-final/validation.json) 包括 Git 双差异检查、20,000 字节上限、B03 表、读者验证和 no-detail-shell。
- [清单](perf-step3-r4/manifest.json) 记录 18 个变更文件、基线和候选 SHA-256。产品边界为 preview/detail-channel、detail-queue，cover/fetcher、similarity-provider，crawl/repository，platform/works/metadata，waterfall/domain、released-facts、repository，similarity/comparator、executor、native/pair.rs、pair.node，wiring/similarity 及 tools/build-similarity-native.mjs。测试为 94-detail-admission-observable、1098-y-cover-original-body-timeout、r4-stream。
- 仅运行隔离测试与回环探针，未启动或重启生产服务，未改生产库。DB、WAL、SHM 只读哈希与 Group r3 一致。未提交、未推送。未重跑 L2/L3、真实外网、快捷方式到绘制、满载 S3、长时桌面与 ETW/samply，S7 本轮未改。下一步由 Group 复核实机首屏、24/922 同画师冷热交叉、502 和无状态响应的分段原因、S4 每项截止与后台完成率、S6 旧驱动峰值及稳态 CPU。未验收，未发布。
