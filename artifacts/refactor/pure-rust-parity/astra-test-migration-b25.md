# B25 纯 Rust 契约测试迁移

2026-12-27 · main 0115bd2 · Astra · 仅编译和 L0 通过，行为待 Group。未验收、未发布。

## 范围和计数

基线见 [B24 Group 复跑](group-rust-b24-report.md)，1,468/1,468 通过。B25 只改 native/tests 和迁移证据，不动产品、生产库、冻结件或服务。所有新增用例在 parity 下，通过桌面 headless、CLI JSON、文件字节和回环 HTTP 观察结果。SQL 只构造输入。测试使用各自的临时目录和动态回环端口。

| 模块 | 测试 | 独立 EA | 已写入的断言 |
| --- | ---: | ---: | --- |
| inventory::separation | 72 | 72 | G216/R58。Y/P/D × 未请求、429、空结果、七条结果 × 下载失败退避、上次完成、本地回环实取多页图 × 初开、重开。比较下载前后同批次任务、请求及结果，核对下载历史、当前面板和抓取摘要 |
| inventory::inspection | 22 | 22 | F13 任务定位、收起、重开和滚动。核对三次 HTTP 事件顺序、失败次数、任务归属，检查手动重试、主动探活、清理和全局历史等禁项 |
| catalog::observation | 11 | 19 | 六个带活动回环监听的只读场景，另测 Pixiv 候选去重、错误详情恢复、Y 损坏分页、目录不取原图、空重扫保护原图 |

共 100 个表驱动用例和 5 个独立函数，114 对唯一测试关联，涉及 113 条 EA。112 条首次部分映射，另补 EA-135。累计 782/2313 条至少有一项映射，1531 条仍无映射。按需求模块分为 B04 108 条、B02 2 条、B12 3 条。**113 条均为部分映射**。72 条复用同一隔离规则，不能按 72 种成果页功能计数。

## 追溯和后发要求

- [累计 EA 索引](astra-b25/ea-index.csv) 保留 B1–B24 所有列，追加 B25 状态和测试全名。[逐条原文](astra-b25/obligations.csv) 原样保留有效矩阵的 13 列，包括裁决、条件、例外、禁项、负例和历史证据。[原件核对](astra-b25/sources.csv) 按原件一基序号比对全部 113 个规则 ID，G 108、GM 2、PF 3。
- [测试关联](astra-b25/contracts.csv) 指向独立表行或具体断言，宏将 EA 字面量传给断言。已核对路径、行号、EA 字面量及索引双向集合。[覆盖边界](astra-b25/coverage.csv) 只描述本批观测。未被列为观测的原文条件继续待测，历史状态不转为本轮通过。
- tests/integration/crawl/135-y-resume-boundary.test.mjs 的第二页非法 ID 不得结束遍历，增加同一任务恢复及下一空页结束。tests/unit/download/739-session-history.test.js 的上次完成不混入当前面板且持久记录保留，融入 Prior 和 Page 两组，不另增 EA 数。tests/unit/crawl/counters.test.js 的不同作品计数与最终保留数仍需独立统计出口，任务请求数不能替代。
- docs/site-throughput-and-y-cover-diagnostics-20261225.md 第 5 节仍标为待确认。目录样本给出 JPEG/PNG 原图和显示图地址，监测目录阶段不得请求原图。尚未验证封面解码链、Range 前缀或服务器不支持 Range 的情况。没有把优化建议升格为产品裁决。

## 验证与交接

- [cargo check --tests](astra-b25/check-verified.txt) 通过，无警告。使用 native/Cargo.toml、Rust 1.100.1、offline、locked、4 作业，独立构建目录 D:/tmp/r275-astra-b25-20261227/target。静态复核发现 monitor 按 native/ 批次读取，已改成独立 observation 轮次并重新编译。
- [同步清单](scope-b25.txt) 231 项。[native-l0](astra-b25/native-l0.txt) 231/231 通过，核对既有工具哈希。新增源码最大 9,502 B，全部代码最大 19,652 B。Cargo.lock 沿用门禁豁免。累计索引、原文、关联 CSV 按既有证据格式保留，超过 20,000 B。
- [仓库 L0](astra-b25/l0/validation.json) 通过。node tools/validate.mjs l0 逐项传入 231 个 --path，路径集合与清单一致。通用代码尺寸 checked=0，Rust 由 native-l0 检查。
- Astra 未运行任何行为测试、全量测试或 release 测试。Group 按清单隔离复跑，预期 1,573 项，其中 parity 1,360 项。上述数量是预计值，尚无 B25 行为结论。

## WARNING 和剩余

当前可观测界面是目录任务摘要和通知定位的详情。没有实测独立成果页的搜索、来源多选、整批三卡、历史展开、滚动恢复、动画及可访问性。已植入的七条和零条只用于隔离对照，不证明真实统计算法、跨源去重或未知值显示。无指定标签只说明当前可见区。回环请求只覆盖指定端点，未验公网、真实代理或全部探活。未穷尽 tests/、docs/ 后发义务。沿用 B24 其他 WARNING。无新增阻塞或待裁决，未暂存、未提交。
