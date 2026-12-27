# B18 测试迁移与滚动契约修订

2026-12-27 · HEAD 6858892 加未提交的 B15–B17 工作区。新增 52 条，修订 1 条。编译检查与 L0 通过，行为待 Group 验证。未改产品代码、生产服务或生产库。

## B17 唯一失败

[Group B17](group-rust-b17-report.md) 全量 1008/1009，parity 845/846。EA-506-03 在下滚后单次上滚仅显示 Batch 009 到 022。根据 Group 的第二次上滚观测，[原用例](../../../native/tests/contracts/range_selection.rs#L206) 在同一视口连续输入两次 scroll=1200。仍要求下滚后首行消失、回顶后 Batch 005 可见、总选中 2 且筛选内 1、取消后仅保留画师 1。没有延时、条件跳过或重试断言。单次滚轮位移与动画时间不在本次证明范围。

## 新增契约

| 套件与模块 | 条数 | 可观察结果 |
| --- | ---: | --- |
| download · archive::site_names | 15 | 12 个一手站逐站核对带账号页号和无页号两种输入，另测 Pixiv、首图与两位数页码 |
| download · archive::tag_names | 12 | Y 站标签清洗、去重、分类、字典序、整标签舍弃及 UTF-8 文件名边界 |
| parity · contracts::issue_counts | 14 | 异常人数和审核条目去重口径、跨会话审核结果、筛选交集、证伪别名与草稿恢复 |
| parity · contracts::fresh_filter | 11 | 首次发布、未发布及部分发布、逐人已读时间、筛选切换、跨会话勾选和徽标打开范围 |

下载沿用隔离样本、回环 HTTP 和真实下载 CLI，比较请求路径、完成记录和文件字节。UI 使用临时样本与 headless 操作，核对可见行、计数、页面、审核 feed 和保存的选择。新增模块最大 6892 字节。

[逐例来源](astra-b18/contracts.csv) 记录 53 项。[EA 索引](astra-b18/ea-index.csv) 保留 B17 全部 2313 行和历史列。本批部分关联 15 行，首次关联 EA-72 与 EA-186，累计 324 行，1989 行未映射。EA-72 只验证已证伪别名的搜索效果，EA-186 只验证审核落库后重开面板的集合变化。实时相邻定位、自动退出和提示时长、证伪写入口、旧文件名解析及改名回环仍未验证。映射不计为验收通过。

## 验证与交接

- cargo check --tests --manifest-path native/Cargo.toml --locked --offline -j 4 [首次通过](astra-b18/check.txt)，补充审核和计数断言后[最终无警告通过](astra-b18/check-final.txt)。隔离构建目录 D:/tmp/r275-astra-b18-20261227/target。
- [native-l0](astra-b18/native-l0.txt) 202/202 通过。复用 Group 固定 runner 的同源门禁程序，源码 SHA-256 一致。除 Cargo.lock 外最大 19652 字节。
- [node tools/validate.mjs l0](astra-b18/l0/report.md) 通过。[输入](astra-b18/l0/validation.json) 来自[同步清单](scope-b18.txt)。通用尺寸扫描 checked=0，Rust 尺寸由 native-l0 核对。

未执行行为测试、全量测试或压测。Group 按清单隔离复测，预计 Rust 1061 项，含 parity 871 项。请分列原通过 1008、滚动修订 1、下载新增 27 和 UI 新增 25。沿用相似成员按钮偶发缺失及 Node 并发 WARNING。无新增阻塞或待裁决，未验收、未暂存、未提交、未发布。
