# B12 · Rust 测试迁移与 live_view 整改

2026-12-27，基线 982680e 加工作树既有 B11。**编译及 L0 通过，行为待 Group 复验，未验收、未发布。** 本轮只修改 native/tests/contracts 下的测试与测试辅助函数，保留既有产品和并行改动。

## 16 项共同前置失败

[Group B11](group-rust-b11-report.md) 699/715，parity 544/560。[原始帧](group-rust-b11-20261227/logs/rust-test.stderr.log) 中 next 与 hover 后仍是第 2 页，滚动到 600 后才变为第 3 页。page 和 first 描述已载入的末页，追加后前页仍在几何序列中。默认 1200×800、6 列、40 张占 7 行，内容高度 1736。滚动后剩余距离进入 640 像素的追加区，触发自动加载。

live_view 改用 1200×440，指针移到 (500,300)。滚动 600 后即使忽略顶栏，余距也有 696。保留第 2/4 页、40 张、首项 41、偏移大于 500 及全部后置条件。未改产品阈值。append 用同一输入对照短窗和默认窗，分别要求 41–80 与 41–120，默认窗还核对 24 张可见卡片。上述为源码与既有日志归因，16 项后置结果仍未知。

## 本批范围

| 模块 | 新增 | 主要契约 |
| --- | ---: | --- |
| append | 13 | 自动追加、反向滚动、连续加载、末页、键盘换页、尺寸变化与可见范围 |
| frozen_views | 10 | 同一隔离库中暂停旧窗口，提交数据并打开第二窗口，验证各自页数、内容、刷新和已读隔离 |
| block_pages | 12 | 筛选后整簇在页边界的归属、合格新图定位、详情遍历、整轮替换 |
| album_blocks | 10 | 多页作品独立聚类、数字页序、已下载过滤、同页多版本与新轮恢复 |

[逐项清单](astra-b12/contracts.csv) 含 45 条新增及 16 条重验，列出 Rust 定位和原版 tests/ 依据。按 [B11 索引](astra-b11/ea-index.csv) 延续 [2313 条索引](astra-b12/ea-index.csv)，本轮部分关联 19 条，首次关联 EA-744、EA-908，累计 297 条，余 2016 条未映射。关联仅表示覆盖部分行为。多图与跨页组合沿用现有整簇不拆页契约，单独验证普通分页的 40 张边界。未模拟 HTTP 乱序与超时、真实网络加载、实机渲染或后台长任务。

## 允许的验证与交接

- cargo check --manifest-path native/Cargo.toml --tests --offline --locked [最终无警告，退出 0](astra-b12/check-final.log)。[首次缺少 gcc](astra-b12/check.log)，指定仓库现有 Zig CC/AR 后[编译通过](astra-b12/cargo-check.log)，随后去掉两个未用导入并复核。复用 D:/tmp/r275-parity-astra-check-20261227/target，TEMP 位于 D:/tmp/r275-parity-astra-b12-20261227。
- [native-l0](astra-b12/native-l0.log) 退出 0，172/172，除 Cargo.lock 外最大 19,635 B。使用 Group 既有 release/native-l0.exe 与 [scope-b12.txt](scope-b12.txt)。
- node tools/validate.mjs l0 --path 清单路径逗号连接 --evidence artifacts/refactor/pure-rust-parity/astra-b12/l0 [PASS](astra-b12/l0/report.md) · [日志](astra-b12/validate.log)。通用尺寸 checked=0，Rust 尺寸由 native-l0 覆盖。

Group 请按清单隔离同步 172 项，相对 B11 新增上述四个模块，更新 albums、layout、live_view、mod、paging、seeking 六个测试文件。预计 Rust 760、parity 605。请分列既有 699 项、live_view 16 项及新增 45 项，尤其核对保位 ±248、跨页重定位、重复完成信号与双窗口恢复。未运行任何行为测试或压测，未触碰生产库及服务，未暂存、未提交。保留既有相似成员按钮偶发缺失及 Node 并发 WARNING，无新增待裁决。
