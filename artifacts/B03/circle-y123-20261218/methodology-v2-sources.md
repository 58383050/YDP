# B03 方法论 v2 · 资料核对与采纳表

2026-12-22。按用户给定 61 条 URL 的原顺序编号。每条都做了打开或抓取核对。右栏是 R275 的取舍，包含类比和反例，不代表作者给本项目作过验证。[主报告](report-astra-methodology-v2.md) 另列社区检索与权威文档。

- **原文** 51 条，取得原始页面的相关正文、代码库说明或 PR 内容。部分为节选，不表示全文审计或独立复现。03、13、15、46、50、56、57 使用直接访问补读。
- **索引** 2 条，读取到原站搜索摘录，未获取完整正文。**替代** 5 条，原地址受限或要求脚本，改用同帖、关联 PR、库文档或作者说明。**线索** 3 条，未核实正文，只保留可检验问题，不引用其结论和倍数。
- 优先采用可检验的行为与实验设计。新闻、个人案例和论坛讨论用于提出假设，语言与库契约查相应手册。性能数值一律取项目原始记录。

|号|用户资料|核对|采用方式或排除理由|
|---|---|---|---|
|01|[无分支二分](https://pythonspeed.com/articles/branchless-binary-search/)|线索|只在查找占热点时交叉测随机、有序、偏斜与超缓存输入，结合分支失误和缓存缺失。[独立分析](https://johnnysswlab.com/unexpected-ways-memory-subsystem-interacts-with-branch-prediction/)|
|02|[Appwrite 迁移](https://appwrite.io/blog/post/appwrite-is-moving-from-php-to-rust)|原文|先把可验证函数嵌入旧进程，再按服务边界迁移。每步独立验证和撤回。|
|03|[ttrpc 丢帧](https://notes.shvbsle.in/ttrpc-data-loss/)|原文|并发分发让 close 越过数据帧。用单流有序写者与终止屏障测试数据先到、消费后到。|
|04|[具名参数化测试](https://alexwlchan.net/2026/table-driven-rust/)|原文|用具名输入、预期和独立用例 ID，失败能定位一行。|
|05|[TeaQL 与 SQLx](https://teaql.io/blog/teaql-2000x-obvious-sqlx-query/)|原文|先缩小根集合再读关系，比较结果基数与摘要。原例涉及 PostgreSQL，禁止把倍率贴给 SQLite。|
|06|[编译器并行前端](https://blog.rust-lang.org/2026/11/16/enabling-parallel-frontend-on-nightly/)|原文|仿效分阶段试用和回归追踪。编译耗时与服务运行时分开。|
|07|[泛型常量](https://blog.rust-lang.org/inside-rust/2026/10/02/generic-const-args-and-you/)|原文|固定宽度和批容量在 ABI 两端断言，拒绝依赖实验性特性。|
|08|[模型优化实验](https://minimaxir.com/2026/11/opus-fable/)|原文|模型提议变体，外部基准与盲测做取舍，保留失败方案。|
|09|[Messages API](https://www.anthropic.com/research/migrating-api-to-rust)|原文|用老系统作行为参照，本项目只离线重放，规范化易变字段并逐项归因差异。|
|10|[Loom 与 ABA](https://sofiabelen.github.io/projects/using-loom-to-catch-an-aba-bug/)|原文|抽小状态机，用被模型跟踪的同步原语。明确未建模的分配器与地址复用。|
|11|[ABA 可视化](https://sofiabelen.github.io/projects/visualizing-the-aba-problem/)|原文|A→B→A 同值未必同一对象。任务代次与内存回收各测各的。|
|12|[Murlet](https://murlet.com/blog/hunting-rust-memory-leaks/)|原文|按分配域跟踪 live bytes、对象数和释放曲线。Mac malloc zone 思路移植为 Windows 分域计数。|
|13|[Verus](https://www.amazon.science/blog/developing-provably-correct-rust-code-with-verus)|原文|先写输入范围、初始化及别名条件，选可隔离的 unsafe 内核验证，证明不越界并不证明业务顺序。|
|14|[Ubuntu coreutils](https://serokell.io/blog/ubuntu-rust-coreutils-jon-seager)|原文|旧工具兼容套件、下游消费和独立复核同跑，保留偏差清单。|
|15|[Clippy 优化](https://blog.goose.love/posts/making-a-clippy-lint-faster-by-3133x/)|原文|构造放大重复工作的基准，再放回常规语料，不能拿单条 lint 倍率承诺总收益。|
|16|[Rust 错误变体](https://blog.sebastiansastre.co/posts/ban-from-on-your-rust-error-variants/)|原文|跨语义层显式映射失败，区分准入、上游和解码。无歧义转换不必全禁。|
|17|[Python 内嵌 Rust](https://belderbos.dev/blog/how-libraries-run-rust-inside-python/)|原文|PyO3 暴露粗粒度函数，分开量导入、拷贝、转换和计算。|
|18|[Arc 降型](https://ashdnazg.github.io/articles/26/Downcasting-Arcs-in-Rust)|原文|共享不等于唯一所有权，优先具体类型，记录最后引用释放点。|
|19|[GADT 风格枚举](https://inferara.com/blog/rust-tagless-final-gadt/)|原文|窄枚举描述成功、延后、不可用，类型技巧要有汇编和实测价值。|
|20|[尾调用](https://lordgoati.us/blog/tail-call/)|原文|深遍历优先显式循环，验证发布构建的栈深和生成代码。|
|21|[Rust React 编译器](https://blog.master.dev/react-now-rusted-all-the-way-out/)|原文|对真实项目验构建产物和行为，构建加速不能替代 UI 交互证据。|
|22|[Tyr 内存](https://www.collabora.com/news-and-blog/blog/2026/08/26/building-tyr-in-rust-part-3-managing-gpu-memory/)|原文|记清缓冲生命周期、所有者、映射和释放时点，不能因 JS 对象消失就判原生分配已还。|
|23|[Tyr CSF](https://www.collabora.com/news-and-blog/blog/2026/05/14/building-tyr-in-rust-csf-architecture-and-booting-the-mcu/)|原文|区分提交、获授物理槽、执行与完成，监控每段等待。|
|24|[GPU 驱动分层](https://www.collabora.com/news-and-blog/blog/2025/08/06/writing-a-rust-gpu-kernel-driver-a-brief-introduction-on-how-gpu-drivers-work/)|原文|画出客户端、服务端和原生层数据流及唯一责任，暂不引入 GPU。|
|25|[musl malloc](https://raniz.se/blog/2025/rust-musl-malloc/)|线索|平台与分配器作为单独变量，Linux 结果不外推到 Win64。|
|26|[Incredibuild 对照](https://www.incredibuild.com/blog/the-fun-part-was-free-proving-it-worked-cost-1-96)|原文|隔离跑旧新两版，诊断轮逐步追踪首个差异，计时轮只留流式摘要。|
|27|[64 位表示](https://pointersgonewild.com/2026-08-25-replacing-a-rust-enum-with-a-64-bit-word/)|原文|先量 stride 与缓存密度，再做标签、边界与往返负例，不把指针塞入 JS Number。|
|28|[标准库破坏性变更](https://predr.ag/blog/protecting-the-rust-stdlib-from-breakage/)|原文|对 crate 跑 cargo-semver-checks，另测 Node-API 数据布局与真实消费者。|
|29|[Greptime 读转换](https://greptime.com/blogs/2026-07-31-prom-read-conversion-optimization)|原文|公开入口基准、借用列、移动分配到批次层，再比较峰值与吞吐。|
|30|[JetBrains 重写复盘](https://blog.jetbrains.com/rust/2026/08/10/rewriting-in-rust/)|原文|先写不迁移方案与撤回条件，计算长期维护、发布平台与诊断成本。|
|31|[原位初始化](https://blog.yoshuawuyts.com/four-levels-of-in-place-initialization/)|原文|优先安全构造，只有测到搬移成本才使用未初始化槽并验证失败路径。|
|32|[循环 trait](https://smallcultfollowing.com/babysteps/blog/2026/08/10/cyclic-trait-solving/)|原文|限制类型层递归，把结构不变量与运行期容量、时序约束分开。|
|33|[Allocator PR](https://github.com/rust-lang/rust/pull/156882)|原文|追踪 API 设计，是否可用由固定工具链实际编译判定，PR 不能替代稳定性保证。|
|34|[Rust 后端服务](https://kerkour.com/rust-scalable-backend-services)|线索|原站仅返回脚本壳。并发容量直接依照 Tokio 文档与本机测量，不照搬 PostgreSQL 池参数。|
|35|[Hotpath](https://hotpath.rs/blog/rust-performance-profiling)|原文|对齐调用次数、自耗时、分配、等待和锁，采样与打点分轮。|
|36|[Rust 生产加固](https://corrode.dev/blog/hardening-rust/)|原文|Debug 和 release 都测溢出、panic、坏输入与资源释放。|
|37|[Tokio 进度和顺序](https://pranitha.dev/posts/tokio-gives-progress-not-ordering/)|原文|调度器不负责用户优先级，显式表达代次、准入、完成顺序。|
|38|[任务局部状态](https://wolfgirl.dev/blog/2026-06-16-async-task-locals-from-scratch/)|原文|请求上下文随任务传播，跨线程与外部回调显式传递，不用线程号作请求 ID。|
|39|[穷尽解构](https://antoine.vandecreme.net/blog/exhaustive-destructuring-praise/)|原文|关键协议新增字段时迫使所有消费者审视，避免通配分支掩盖变化。|
|40|[值多态](https://remy.wang/blog/value-polymorphism.html)|原文|只在消除真实列类型歧义时使用类型标记，不为短热点引入新框架。|
|41|[捕获与副作用](https://blog.yoshuawuyts.com/capture-clauses-as-effects/)|原文|审查闭包持有的缓存、句柄和取消令牌，避免任务延长资源寿命。|
|42|[航天布尔值](https://w4g1.dev/blog/making-my-rust-program-space-flight-ready)|原文|作为故障模型反例，明确预防的失效和冗余开销，不给桌面业务复制多数投票。|
|43|[SQLite editions](https://mort.coffee/home/sqlite-editions/)|原文|这是兼容性提议。固定 SQLite 版本、编译选项、PRAGMA，升级用旧库副本回放。|
|44|[Gleam Arena](https://giacomocavalieri.me/writing/gleam-rust-arenas)|替代|[实际合并请求](https://github.com/gleam-lang/gleam/pull/5824) 从格式化器局部引入。借用局限单批，整批释放，检查高水位。|
|45|[Roc 从 Rust 到 Zig](https://rtfeldman.com/rust-to-zig)|原文|迁移也能反向进行。比较复杂度、工具支持、调试和交付成本。|
|46|[raw_sync 共享内存](https://shiqifeng2000.github.io/2026-06-28-rawsync-sharedmemory/)|原文|同字节量对照管道与共享内存，加入同步、异常退出、迟到帧和代次隔离。|
|47|[PulseBeam 每核线程](https://pulsebeam.dev/blog/moving-to-thread-per-core)|原文|按所有者分片和固定线程做同负载对照，检查热点分区与跨核流量，禁止照搬 WebRTC 分位数。|
|48|[有界等待 MPMC](https://nahla.dev/blog/waitfree_queue/)|索引|作者更正了 wait-free 称呼。分开声明系统进度、单操作等待上界和内存回收。|
|49|[html-escape](https://crates.io/crates/html-escape)|替代|[库 API](https://docs.rs/html-escape/latest/html_escape/) 展示写入已有缓冲区或 writer 的接口，借鉴其结果输出方式。|
|50|[ast-grep 重写](https://astgrep.com/blog/tree-sitter-rust-rewrite)|原文|一次直连拿到正文，另一次跳转到首页。借鉴应用级测试驱动分派与索引优化，保留差异样本。|
|51|[数据布局](https://debasishg.github.io/blog/part1-cache-conscious-data-layout-in-rust/)|原文|分离读多字段和频繁写入的索引，比较伪共享与尺寸成本，绝不盲填 128 字节。|
|52|[Infino 桥接](https://old.reddit.com/r/rust/comments/1ulo7pr/tokio_for_io_rayon_for_cpu_how_we_bridge_them_in/)|替代|[同一 r/rust 帖](https://www.reddit.com/r/rust/comments/1ulo7pr/tokio_for_io_rayon_for_cpu_how_we_bridge_them_in/) 以 oneshot 接回结果，公平准入放在池外。|
|53|[内存碎片](https://kerkour.com/rust-high-performance-memory-fragmentation-allocations)|索引|原页仅脚本壳。区分分配频率、存活字节与保留页，先降分配再换分配器。|
|54|[Pinning](https://vrong.me/blog/what-is-pinning-in-rust/)|替代|[标准库 Pin](https://doc.rust-lang.org/std/pin/) 约束移动，无法延长任意 JS 视图寿命。|
|55|[pgRust 四次尝试](https://malisper.me/how-pgrust-was-built-four-attempts-to-rewrite-postgres-in-rust-with-ai/)|原文|拆可验证单元，按依赖顺序迁移，先用少量任务校正技能，再扩大覆盖。|
|56|[错误收集](https://jtjlehi.github.io/2026/06/25/novel-rust-error-handling.html)|原文|独立错误逐项收集，依赖失败的检查记 blocked，不能伪装成独立失败或通过。|
|57|[类型级互斥](https://corentin-core.github.io/posts/ruxe-type-level-disjointness/)|原文|可证明的访问冲突变成类型约束，动态账号、过期与取消仍要实测。|
|58|[爬虫日志](https://raydroplet.dev/log/crawler/)|替代|[作者自述](https://www.reddit.com/r/rust/comments/1udi99b/i_built_an_asynchronous_web_crawler_in_rust_using/) 明确为学习项目，适合观察任务关系，不作生产吞吐承诺。|
|59|[crawler-rs](https://github.com/raydroplet/crawler-rs)|原文|借用抓取图可视化观察并发、重复展开和取消，不能另造第二套抓取资格规则。|
|60|[Bun 重写](https://bun.com/blog/bun-in-rust)|原文|语言无关回归、独立反向审查、发现缺陷即补测试和修订流程。|
|61|[Rust 逻辑竞争](https://corrode.dev/blog/rust-prevents-data-races-not-race-conditions/)|原文|类型安全仍可能丢更新、死锁或乱序。测业务状态机及完整故障序列。|
