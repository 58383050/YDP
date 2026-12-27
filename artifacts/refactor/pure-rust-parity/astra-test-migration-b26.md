# B26 纯 Rust 契约测试迁移

2026-12-27 · Astra · main 7c3ae0f · [B25 Group 基线](group-rust-b25-report.md) 1,573/1,573。

新增 105 个 parity 用例，对应 105 条首次部分映射（B04 102 条、B03 3 条）。[累计索引](astra-b26/ea-index.csv) 保留 B1–B25 原列，追加 B26 与 B26TestIds。2,313 条中 887 条有测试关联，1,426 条仍无关联。**没有把任何一条标为完整验收。** 同一公共能力在多条规则里复用，测试数不能代表独立功能数。

## 可执行范围

| 测试模块 | 条数 | 实际断言及边界 |
| --- | ---: | --- |
| inventory::incident | 40 | 两画师同因失败、1 至 4 次重试、仅 HTTP 成功、显式恢复、复发。比对 diagnostics 原始倒序、时间和任务归属，feed 待办及 monitor 请求数。输入为按时间写入的事件，不证明乱序重排。按任务关联，未证明同任务不同故障链的合并。 |
| inventory::targeting | 31 | 两个失败任务和异批对照，经通知从 #73 到 #74。核对画师、状态、次数、来源汇总、收起重开、可见禁项和第二页，查看前后请求不变。 |
| inventory::directory | 31 | F17 实时包含、别名与曾用名、证伪排除、跨站同号及前后缀负例、日期与自然排序、异常筛选草稿、退出与重开。只核原列表一侧。 |
| foreground_catalog | 3 | GM-048/091/232。回环 Y/D 查新或重扫期间刷新、查看详情、两次开关仪表盘。比对第二页卡片 ID 序列、绘制状态、完成记录及请求日志。 |

测试各用独立临时库。SQL 只写入输入，读取走公开 CLI、桌面回放及动态回环端口。未改产品、冻结件或生产数据。未启动服务。

## 逐条核对

- [原件核对](astra-b26/sources.csv) 按一基序号、规则 ID 和子项比对 G_CURRENT_EFFECTIVE_CLEAN.json 102 条、GM_F04.json 3 条。101 条原文一致。EA-361-06、364-04、365-04、498-03 依 LAT-NO-KONA 使用排除 K 的有效文本。
- [义务原文](astra-b26/obligations.csv) 保留有效矩阵全部 13 列、后发裁决及历史状态。[关联表](astra-b26/contracts.csv) 指向宏表行或传入 EA 的函数调用，EA 随场景进入断言。已核对 105 个唯一 EA、105 个唯一测试名、引用行及索引双向集合。[观察范围](astra-b26/coverage.csv) 逐项列明输入与未测边界。原文中未列为观察的条件、例外、禁项和负例均继续待测。
- tests/e2e/artist-panel/669-search-sort.spec.js 的实时筛选、用户名自然序、目录日期序和同日顺序，以及 sup-13-restart-search-empty.spec.js 的重启清空搜索和保留选择，纳入 directory。未覆盖原页全部布局及五类持久数据。
- docs/dashboard-switch-cover-slowdown-diagnostics.md 的切回图库场景纳入 foreground_catalog。只断言功能结果，未测长时延迟、瞬时卡顿、WAL 体积或真实生产负载。未穷尽 tests/、docs/ 的后发要求。

## 验证与交接

- [最终 cargo check --tests](astra-b26/check-verified.txt) 通过，无警告。Rust 1.100.1，native/Cargo.toml，离线锁定依赖，4 作业。隔离构建目录 D:/tmp/r275-astra-b26-20261227/target。
- [同步清单](scope-b26.txt) 234 项。[最终 native-l0](astra-b26/native-l0-final.txt) 234/234，逐行核对路径和字节数。沿用 B25 工具哈希。修改的代码最大 7,732 B，全部代码最大 19,652 B。Cargo.lock 沿用门禁豁免，累计索引及 CSV 证据沿用既有格式，部分超过 20,000 B。
- [最终仓库 L0](astra-b26/l0-final/validation.json) 通过。node tools/validate.mjs l0 逐项传入 234 个 --path，集合与清单一致。通用尺寸 checked=0，Rust 尺寸由 native-l0 核查。早期 check、native-l0、l0 留作过程记录。
- Astra 未执行行为测试、全量测试或 release 测试。待 Group 按清单隔离复跑，预计 1,678 项，其中 parity 1,465 项。未验收、未暂存、未提交、未发布。

## WARNING

部分索引只关联独立功能所依赖的数据或原页面的不变条件。例如 EA-301-03 仅核事件分离，未核外层单开。EA-288-01 仅核换画师后的目标，未核分组继承。EA-346-01 仅核原列表顺序，未核成果页复用。S04 独立分栏、自动展开优先级、事件合并及耗时显示、滚动锚点、成果页搜索与通知、拼音和滑块仍待补。继续保留 B25 其他 WARNING。无新增阻塞或待裁决。
