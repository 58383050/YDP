# B19 测试迁移与 Group 交接

2026-12-27 · 基于 6858892 及当前 B15–B18 工作区。修订 1 项，新增 33 项。编译和两项 L0 通过，行为待 Group 隔离全量验证。未修改产品代码。

## B18 唯一失败

[Group B18](group-rust-b18-report.md) 记录 1060/1061 通过。EA-510-01、EA-510-02 的 [bulk_cancel 用例](../../../native/tests/contracts/fresh_filter.rs#L104) 起始已选 1、2、4，筛选只显示 2。取消当前筛选内勾选后，两次数据库断言都要求保留 1、4。重启时误用了单人样本的 ZERO，导致同一用例同时要求总数为 1 和 2。

取消后和重启后现在共用“已选总数 2 · 当前筛选内已选 0”。保留初始 3/1、两次精确 ID、重启可见 Artist 10 和未读 Y +1 断言。产品的总数来自全部勾选，筛选内计数来自可见集合。本轮未运行该用例，复现关闭以 Group 结果为准。

## 迁移范围

| 模块 | 新增 | 核对内容 |
| --- | ---: | --- |
| parity · dimensions::predicates | 9 | 嵌套与或非、组禁用、上下限、未知尺寸重判、逐版本双轴与跨源择图 |
| parity · dimensions::pages | 8 | 筛后 40 张边界、尾页、补测尺寸、版本去重、跨源排序、标签交集、空页和未发布作品 |
| parity · dimensions::editor | 11 | 单根编辑、增删条件、切换轴与运算符、取非与恢复、草稿取消、保存重开 |
| download · interrupted::recovery | 5 | 短响应自动重试、到期恢复、同长度残片、退避期间静默、仅重取未完成任务 |

复用隔离样本、真实 headless 操作及下载 CLI。分页对照页面 ID，编辑后重新打开并遍历详情。回环 HTTP 检查 GET 路径和 Range、If-Range 缺席，核对文件字节、重启历史及请求数量。EA-730 覆盖受管暂存文件，未授权覆盖冲突的外部文件。EA-731 覆盖模拟短响应与持久化退避，未切换真实网络。

[逐例来源](astra-b19/contracts.csv) 共 34 项。[EA 索引](astra-b19/ea-index.csv) 延续 B18 的 2313 行及历史列，B19 部分关联 11 行，其中 EA-730、EA-731 首次关联。累计 326 行有映射，1987 行未映射。映射不计为验收。分辨率非法输入与保存失败、导入偏好时草稿冲突仍待迁移。

## 实测及交接

- [首次检查](astra-b19/check.txt) 和格式整理后的[最终检查](astra-b19/check-final.txt) 均通过。使用 cargo check --tests --manifest-path native/Cargo.toml --locked --offline -j 4，隔离构建目录 D:/tmp/r275-astra-b19-20261227/target。
- [同步清单](scope-b19.txt) 206 项，较 B18 改动 3 个测试文件，新增 4 个模块。[native-l0](astra-b19/native-l0.txt) 206/206 通过。复用 Group 同源门禁程序，源码哈希一致，程序 SHA-256 与 B18 记录一致。新增模块最大 5919 B，除 Cargo.lock 外包内最大 19652 B。
- [node tools/validate.mjs l0](astra-b19/l0/report.md) 通过，[输入](astra-b19/l0/validation.json) 206 项。通用尺寸扫描 checked=0，Rust 尺寸由 native-l0 核对。

未跑任何行为测试、全量测试或压测。Group 按清单同步固定隔离 runner，预计 Rust 1094 项、parity 899 项。请分列 B18 已通过 1060、修订 1、新增 parity 28 和 download 5。沿用相似成员按钮偶发缺失和 Node 并发 WARNING。无新增待裁决事项。未验收、未暂存、未提交、未发布。
