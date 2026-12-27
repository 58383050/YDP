# B34 纯 Rust 契约迁移

基线 main `1b4311b3`。[B33 Group 复验](group-rust-b33-report.md)为 2,509/2,509。B34 仅静态通过，等待 Group 复跑，未验收、未发布。

## 关联范围

[累计索引](astra-b34/ea-index.csv)新增 B04 的 174 条部分关联。2,313 个 EA 均唯一，B01–B33 列逐字段保留，累计 1,900 条有入口，413 条未映射。**35 条有部分原生行为断言，139 条仅有规则交接断言。没有达到 100 条产品行为覆盖。**

|范围|首次关联|核对对象|
|---|---:|---|
|seq 331–384|116|其他来源、画师分组、搜索、来源组合筛选、同次运行返回与阅读位置|
|seq 431–455|54|批次、整轮、来源、端口卡的层级、统计可信性、排版、时间及高亮|
|SUP-08/09/10|3|D020-1 至 D020-3 的跨页收起、重启首页、批次缩小钳位|
|SUP-12|1|D007-5 任务与轮次身份、开合前后监控及诊断的部分约束|

[逐项义务](astra-b34/obligations.csv)保留有效原文、后发裁决和验收计划。[来源核对](astra-b34/sources.csv)、[测试入口](astra-b34/contracts.csv)与[断言及缺口](astra-b34/coverage.csv)给出每条 EA 的独立 ID、文件行、输入和边界。回读验证 208 个 EA 入口均能定位到含相应编号的断言行。另有一个后续行为入口。

## 断言与限制

- [规则表](../../../native/tests/result_rules/mod.rs)按 EA 分句位置、G 编号和锚点核对完整原件、前序规则、失效条目与禁重问。共享检查对 seq 264–455 的 S04 分句按导出顺序与原件整组比较，并核对 M05 JSON 和 CSV。静态比对覆盖这 192 个记录。保留 G391–393 撤销和 G394 不显示匹配人数。45 条含 LAT-NO-KONA 依据，其中 [6 条正文有改写](astra-b34/overrides.csv)，分别关联来源负例。历史示例不授权恢复 K。
- [后发分页表](../../../native/tests/result_rules/paging.rs)独立检查裁决编号、所属范围、原文、验收场景和保留限制。未在产品上执行翻页、重启或钳位。
- 20 个 [参与者入口](../../../native/tests/contracts/catalog/participants.rs)以回环响应区分零新增、未请求及未管理画师，核对任务、来源、请求次数和 K 排除。9 个 [候选与诊断入口](../../../native/tests/contracts/catalog/batch_evidence.rs)区分列表、坏详情和重试成功，核对候选页数、缺失值与不伪造核实时间。6 个 [任务入口](../../../native/tests/contracts/inventory/selected_task.rs)核对跨画师与轮次、详情关闭、重开和诊断。SUP-12 尚缺真实历史翻页、下载和网络探测副作用验证。
- [tests 与 docs 对照](astra-b34/supplemental.csv)关联仪表盘退出、封面保活和变慢调研。[新场景](../../../native/tests/contracts/inventory/dashboard.rs)同进程滚动后六次交替通过图标和返回退出，逐次核页码、偏移和纹理上传，最终核诊断。浏览器 Esc、blob、HTTP 请求、长期 WAL 和时延仍未验证。没有对 tests/、docs/ 全库做穷尽验收。
- **WARNING** 原生界面未提供独立成果页所需操作。搜索拼音与多词 AND、来源 OR、组合过滤、分组与阅读锚点、卡片布局和交互、真实 KPI 计算及时间、高亮动画仍待行为验证。保留 B33 未关闭项。后续建议处理 seq 385–430 的新增画师提示并补齐上述行为缺口。

## 静态验证与交接

- [初检](astra-b34/check-initial.txt)和[最终检查](astra-b34/check.txt)均为 cargo check --tests --locked --offline -j 4，退出 0，无警告。独立构建目录 D:/tmp/r275-astra-b34/target。未执行行为、全量或 release 测试，未操作生产服务或数据库。
- [同步清单](scope-b34.txt)共 265 项，较 B33 新增 2 项，改动 5 项。[native-l0](astra-b34/native-l0.txt)复用 B31 工具，逐行 265/265 OK。[仓库 L0](astra-b34/l0/validation.json)按同一组路径运行，PASS，通用尺寸 checked=0。Rust 最大 19,804 字节，本次改动最大 16,576 字节。既有 Cargo.lock、台账和完整 CSV 证据按此前非代码口径，部分超过 20,000 字节。
- [36 项只读输入](astra-b34/readonly-inputs.txt)已与主工作区及固定 runner 核对 SHA-256，新增 ledger/DECISION_LEDGER.md。Group 需核对旧用例保留、208 个独立 EA 入口和 1 个补充入口，预计共 2,718 项，其中 parity 2,044、ledger 440、其余 234。无新增待裁决项，未暂存或提交。
