# B33 纯 Rust 契约测试迁移

基线为 main `c647c2b7`。[Group 的 B32 报告](group-rust-b32-report.md)记录 2,354/2,354 通过。本批只完成静态验证，待 Group 隔离复跑，未验收、未发布。

## 本批范围

按 B32 的部分关联口径，[累计索引](astra-b33/ea-index.csv)新增 131 条，累计 1,726/2,313，未映射 587 条。回读核对了全部 2,313 个唯一 ID 和前 32 批字段。B04 新增 129 条，B02、B05 各 1 条。

|断言范围|独立 EA|测试入口|
|---|---:|---:|
|仅规则交接|104|104|
|规则交接及原生行为|22|44|
|仅原生行为|5|5|
|后续测试和文档的补充入口|不重复计数|2|

**只有 27 条新增 EA 含原生行为断言，尚未达到 100 条产品行为覆盖。** 原先 718 条中仍有 691 条未在本批获得行为断言。没有把静态通过或文件比对当作功能验收。

[契约表](astra-b33/contracts.csv)列出 153 个不同入口、EA、路径行号和断言表行。[完整义务](astra-b33/obligations.csv)保留原始字段、条件、例外、负例及验收计划。[来源](astra-b33/sources.csv)与[逐项缺口](astra-b33/coverage.csv)可按 EA 联查。

## 规则交接与实际行为

- [S04 规则表](../../../native/tests/task_rules/mod.rs)覆盖 seq 260–330 在 B32 后剩余的全部 126 条。每行独立指定 EA 分句、G 编号和预期片段。沿用 [ledger](../../../native/tests/ledger.rs) 对照原件、完整分句导出、前序继承记录、撤销与部分生效规则、123 条禁重问，seq 264 起同时核对 M05 全文和二级索引。静态核对 126 条有效文本与原件分句一致。历史访谈限制按原时点保留。
- [任务详情](../../../native/tests/contracts/inventory/selected_task.rs)新增 16 行。两名画师同轮及同一画师另轮，检查切换、关闭再开、窄宽切换、折叠与重启后的任务身份、失败次数、监控快照和诊断记录。SUP-07、SUP-15 仅触及浏览与任务事实隔离。D014 的重启不恢复任务选择与 G296 的分栏偏好分别记录。
- [失败与恢复](../../../native/tests/contracts/inventory/incident.rs)新增 8 行。核对两任务的原始 HTTP 状态、失败计数、时间顺序、恢复后复发以及只有 HTTP 成功但没有恢复记录的负例。
- [前后台并行](../../../native/tests/contracts/foreground_catalog.rs)新增 3 项。EA-686、820、1032 以动态回环 Y/D 响应、详情切换、重复刷新、页面成员、请求与任务终态为观察点。
- [后续义务](astra-b33/supplemental.csv)对照 tests/ 和 docs/ 四个来源。[仪表盘返回](../../../native/tests/contracts/inventory/dashboard.rs)在双站重扫期间检查两个退出动作、滚动偏移、纹理上传数和各站请求。[跨进程偏好](../../../native/tests/contracts/columns.rs)检查五列在关闭仪表盘及重启后保持，诊断不变。原用例实际写入 waterfall_columns，不能证明任务分栏比例持久化。

## WARNING 和下一步

原生公开界面尚不能完整驱动 S04 四内页、端口卡、分隔线、主次手风琴、可信异常自动展开与不抢焦点、事件原位展开、KPI 布局或历史翻页。相应条件与反例仍按逐项验收计划待测。原生刷新不能证明浏览器 F5、blob 复用或非法 HTTP 写入拒绝。请求终态不能证明调度优先级、WAL 长时压力或时延达标。继承此前未关闭的 WARNING。后续可继续独立抓取成果页，同时补上述行为缺口。

## 静态验证及交接

- [首次成功检查](astra-b33/check-initial.txt)和[最终检查](astra-b33/check.txt)均为 cargo check --tests，离线锁定，4 作业，退出 0，无警告。早期 Zig 链接失败，改用同一 Rust 工具链自带的 MinGW GCC 链接器，构建与缓存隔离在 D:/tmp/r275-astra-b33。没有改仓库工具链。
- [同步清单](scope-b33.txt)与 [native-l0](astra-b33/native-l0.txt)、[仓库 L0](astra-b33/l0/validation.json)逐路径核对 263 项。复用 B31 native-l0 工具，263/263 通过。仓库 L0 PASS，通用尺寸 checked=0。Rust 最大 19,804 字节，本批修改最大 16,341 字节。既有 Cargo.lock、业务台账和完整 CSV 证据按 B32 非代码口径，部分大于 20,000 字节。
- Group 按清单增量同步 1 新增、6 改动。[35 项只读输入](astra-b33/readonly-inputs.txt)与主工作区和固定 runner 哈希一致。预计新增 155 项，合计 2,509 项，其中 parity 2,008、ledger 267、其余 234。请逐项核对新入口及 B32 保留情况。本轮未运行单项行为、全量或 release 测试，未操作生产库或服务，未暂存、未提交。
