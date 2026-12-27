# 纯 Rust 契约迁移 B7

2026-12-27 · Astra Medium · 基线 `ee9a834` 加当前未提交的 B5/B6 工作树

**编译检查和两项 L0 已通过。B6 原失败已修改，行为结果待 Group 复跑。** 本批只写原生测试、对应产品实现、证据与台账。未运行任何行为测试、全量套件或压测，未启动生产服务、操作生产库、暂存、提交或发布。

## Studio 01 的显示范围

[Group B6](group-rust-b6-report.md) 报告 458/459，唯一失败为 `contracts::arrivals::unread_artist_filter_does_not_select_the_matching_row_or_change_the_page`。按代码追踪，[导航栏](../../../native/src/gallery/navigation.rs#L272)绘制唯一选中的画师，[抽屉](../../../native/src/gallery/manage/artists.rs#L183)按未读集合筛选行。[回放](../../../native/src/gallery/replay.rs#L38)在整帧从后向前查找同名文本。原断言要求全屏没有 Studio 01，因而连应保留的导航栏名称也会报错。

[修订后的原例](../../../native/tests/contracts/arrivals.rs#L194)检查纵向顺序为 Studio 01、已选总数 1 且筛选内已选 0、Second。如果列表仍绘制 Studio 01，后绘制的同名行会落在计数下方，顺序检查失败。另保留 Y +1、当前画师 Studio 01、第 2/4 页、40 张和首项 41。没有隐藏导航栏或放宽全局回放行为。

## 迁移和产品改动

| 新增 parity 契约 | 数量 | 主要输入与可观察结果 |
| --- | ---: | --- |
| [selection](../../../native/tests/contracts/selection.rs) | 13 | 异常筛选人数、名称草稿互斥、筛选内勾选与取消、跨重启保留、未读切换 |
| [lookup](../../../native/tests/contracts/lookup.rs) | 13 | 曾用名与别名、大小写、UID 精确匹配、归档、跨站同号、已发布作品与无效链接 |
| [blocklist](../../../native/tests/contracts/blocklist.rs) | 12 | 默认不屏蔽、两种标签结构、整词与多项匹配、恢复原站链接、空集、先过滤后分页 |
| [groups](../../../native/tests/contracts/groups.rs) | 12 | 未读锚点与成员、多种子去重、未发布项、黑名单、尺寸门槛、本地原图、返回与后续水位 |

测试从隔离样本库构造输入，经桌面公开 headless 回放检查可见标签、链接、页序和重启结果。沿用 artists 样本与 placement 的详情顺序断言。原版参考逐例列在 [contracts.csv](astra-b7/contracts.csv)。其中识别搜索只覆盖已入库定位，未覆盖线上添加账号流程。

- [画师抽屉](../../../native/src/gallery/manage/artists.rs#L199)仅在异常模式显示待人工确认人数，以筛后画师行计数。同人多待办只计一次，独立于已选总数和筛选内已选数。对应原版 [exception-filter](../../../tests/e2e/artist-panel/exception-filter.spec.js)。
- [快照](../../../native/src/sample.rs#L164)按作品页聚合版本尺寸和下载状态。[新站子集](../../../native/src/sample/new_site.rs#L19)先从未读且符合尺寸与下载条件的页确定相似簇，再带入同一已完成轮的已发布成员。黑名单先过滤，尺寸不足的同簇页仅在有自有且在盘的原图记录时放行。普通列表仍按下载及尺寸条件排除。参考[原版集成契约](../../../tests/integration/waterfall/new-site-release.test.mjs)和[单元契约](../../../tests/unit/waterfall/new-site-release.test.mjs)。

[七批索引](astra-b7/ea-index.csv)保留 B1–B6 字段并追加 B7。50 个新增项部分关联 18 条 EA，首次关联 EA-185、187、189、353-01、510-03、550。累计部分关联 276/2313，剩余 2037 条未映射。无直接对应义务的测试保留空 EA。关联不代表验收通过。

## 本轮实测与交接

| 入口 | 结果 | 证据 |
| --- | --- | --- |
| `cargo check --manifest-path native/Cargo.toml --tests --offline --locked` | 两次退出 0，最终 1.88 秒 | [首次](astra-b7/cargo-check.log) · [最终](astra-b7/cargo-check-final.log) |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope-b7.txt` | 152/152，退出 0。Cargo.lock 依原规则豁免，最大非豁免文件 download.rs 为 19,635 B | [日志](astra-b7/native-l0.log) |
| `node tools/validate.mjs l0 --path <清单路径逗号连接> --evidence artifacts/refactor/pure-rust-parity/astra-b7/l0` | PASS，退出 0。工作树与暂存差异检查通过，通用尺寸 checked=0，Rust 尺寸由 native-l0 检查 | [报告](astra-b7/l0/report.md) |

隔离数据与临时目录为 `D:/tmp/r275-parity-b7-20261227/`，复用 Astra 隔离检查缓存 `D:/tmp/r275-parity-astra-check-20261227/target` 及 Group 现有 native-l0。请 Group 按 [scope-b7.txt](scope-b7.txt) 同步 152 项。相对 B6 有 7 项修改、4 项新增。预计 509 项，其中 parity 354 项，以实际发现为准。请单列 B6 原失败、B7 新增 50 项和其余基线，尤其留意快照查询对普通列表、来源选择、排序和分页的影响。

**进行中**　新站运行中轮与本地重复组跨组闭包、真实原图内容读取、并发已读水位、DPY 边界、黑名单剪贴板交互、实时补封面、下载长期重试及实机视觉仍未由本批证明。未测性能。**WARNING**　保留历史相似成员按钮偶发缺失及 Node 并发记录。无新增待裁决。未验收、未发布。
