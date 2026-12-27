# B31 纯 Rust 契约测试迁移

基线为 main `44046a3`。[Group B30 复跑](group-rust-b30-report.md)已通过 2,053/2,053，首轮 11 项失败均已转绿。B31 仅完成静态验证，未执行行为测试、未验收、未发布。

本批新增 **110 个 parity 测试入口**。其中 109 个表驱动入口首次部分关联 104 条 B04 义务，另 1 个入口覆盖 tests 和 docs 的后续要求。累计关联 **1,419/2,313**，尚有 **894** 条未映射。关联数包含部分覆盖，不能用于计算业务验收通过率。

## 覆盖与复核

|测试模块|新增入口|核对内容|
|---|---:|---|
|[dashboard](../../../native/tests/contracts/inventory/dashboard.rs)|19|顶部入口、目录任务与其他信息分离、两种退出、封面复用|
|[selected_task](../../../native/tests/contracts/inventory/selected_task.rs)|31|两位画师、两轮三任务，按任务号核对来源、失败数、窗口变化、收起、重开及新进程状态|
|[batch_evidence](../../../native/tests/contracts/catalog/batch_evidence.rs)|22|跨列表重复 PID、作者不符或非法标签整包拒绝、相同请求重试、未知页数和大整数回读|
|[ownership](../../../native/tests/contracts/catalog/ownership.rs)|19|逐批参与记录、真实空结果、补充来源归属、非法来源混入后的回滚和零请求|
|[checkpoints](../../../native/tests/contracts/catalog/checkpoints.rs)|12|三轮共用作品，先失败后补抓，比较新候选与已检查记录、事件顺序及原轮数据|
|[endpoints](../../../native/tests/contracts/catalog/endpoints.rs)|6|八个逻辑端口的独立许可、冷却与 HTTP 错误回执，面板重开不得虚报恢复或注销|
|[admissions](../../../native/tests/contracts/catalog/admissions.rs)|1|同号跨来源与作品、图片页口径，复用既有持久结果读取函数|

新增五个文件，另在两个父模块登记测试，并扩展两个既有测试表。所有测试使用合成数据与独立 TempDir，HTTP 夹具只用动态回环端口。7911–7918 仅为调度时间线输入。未修改产品、JS、冻结件、生产实例或并行截图。

[累计索引](astra-b31/ea-index.csv)回读确认前 30 批所有单元格未变。[断言表](astra-b31/contracts.csv)逐条记录测试全名、表行、输入和边界。EA-343-04、344-05、345-05、346-05 和 436-03 各有两个入口，各计一次。[义务原文](astra-b31/obligations.csv)保留有效矩阵全部字段。[覆盖与缺口](astra-b31/coverage.csv)逐项列出实测目标和剩余条件。

[原始出处](astra-b31/sources.csv)中 98 条一致。EA-333-02、335-03、338-02、348-05、350-02、368-04 共 6 条按 LAT-NO-KONA 排除 K。仅在隔离数据中构造非法输入并验证拒绝，无新增适配器或入口。

## 后续契约与 WARNING

- [补充对照表](astra-b31/supplemental.csv)单列[仪表盘退出](../../../tests/e2e/dashboard/654-dashboard-exit.spec.js)、[封面存活](../../../tests/e2e/waterfall/dashboard-switch-cover-keepalive.spec.js)、[性能契约](../../../tests/integration/cover/dashboard-switch-cover-perf.test.mjs)和[诊断记录](../../../docs/dashboard-switch-cover-slowdown-diagnostics.md)。同进程滚至第二页，分别点击原图标、按 Esc，要求仍有封面绘制、偏移差小于 80 且上传计数不增加。未测 Web 请求次数、资源地址、WAL、解码次数或真机时延。文件名中的 654 不作为 EA-654 的依据。
- [速率文档](../../../docs/site-rate-limits.md)及[启动间隔测试](../../../tests/unit/platform/821-start-rate.test.mjs)对照 endpoints 的每口 Ajax 1,600 ms、图片 1,000 ms 与冷却边界。未验证真实 Cookie、代理、网络节点切换及完整五分钟事件窗口。[轮次契约](../../../tests/integration/crawl/rounds.test.js)只补同库重新进入、重复提交及历史隔离，未覆盖自动启动恢复全链路。
- Rust 当前只呈现目录任务和所选任务摘要。四独立内页、端口卡交互、左右分栏拖动和滚动、按来源展开、历史分页、成果筛选、KPI 汇总公式与可信时间正例、动画仍待实现或验证。空值落库、负向标签检查和回执不能证明这些界面已经履约。原有 WARNING 继续保留。

## 最终静态验证与交接

- [cargo check --tests](astra-b31/check-handoff.txt)离线锁定依赖，4 作业，独立目录 D:/tmp/r275-astra-b31/target，退出 0，无警告。
- [同步清单](scope-b31.txt)共 258 项，与 [native-l0](astra-b31/native-l0-handoff.txt) 逐路径、字节数和结果一致。复用 B30 的工具副本。最大 Rust 文件 19,804 字节，改动文件中最大 11,322 字节。既有 Cargo.lock、累计索引、原文证据 CSV 和台账沿用非代码记录格式，部分大于 20,000 字节。
- [仓库 L0](astra-b31/l0-handoff/validation.json)逐项传入清单的 258 个路径，结果 PASS。通用尺寸检查 checked=0，Rust 上限由 native-l0 检查。以 handoff 文件为最终结果，目录中保留先前静态检查。
- 待 Group 按清单隔离同步并全量复跑。预计 2,163 项，其中 parity 1,929 项。Astra 未运行单项、全量或 release 测试，无新增环境阻塞或待裁决事项。未暂存、未提交、未发布。
