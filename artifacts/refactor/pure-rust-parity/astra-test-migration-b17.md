# B17 测试迁移与失败修订

2026-12-27 · HEAD 6858892 叠加当前工作树 · 编译及 L0 通过，行为待 Group，未验收、未发布。

## 三条 B16 失败

[Group B16](group-rust-b16-report.md) 实测 961/964。回放的 absent 检查整帧可见文本。初始只勾选画师 1 时，顶栏合法显示 Studio 01，不能据此判定侧栏仍显示该行。本批仅修订测试，保留默认勾选和顶栏。

| 用例 | 修订后的可观察结果 |
| --- | --- |
| filtered_counts::repeated_all_and_cancel_are_idempotent_with_overlapping_aliases | 先查总数 1、命中 0。重复全选后为 3、2，重复取消后为 1、0，落盘仅 ID 1 |
| filtered_counts::replacing_scope_by_name_does_not_select_the_alias_peer | 先查 1、0。点击 Artist 5 后为 1、1，落盘仅 ID 4，重启仍为 Artist 5 |
| live_search::date_sort_keeps_only_matching_owners_and_uses_name_for_ties | Artist 2 在 Artist 5 之前，排除 Artist 10。唯一勾选者在筛选内计 0，顶栏仍为 Studio 01，第二页首项仍为 44 |

共用筛选步骤的其他调用也在操作前检查交集，保留同名、多别名、隐藏项和持久化负例。

## 新增 parity 契约

| 模块 | 数量 | 迁移范围 |
| --- | ---: | --- |
| range_selection | 17 | seq 85、506、510。双向闭区间、锚点变更、日期重排、隐藏中间行、80 名匹配画师跨视口全选及取消、滚动输入保护、窄窗口操作 |
| scope_changes | 12 | seq 510、654、669。实际勾选变更回顶，无变化操作保留第二页，切换已选视图、空结果全局重置、不同查询间保存勾选 |
| post_owners | 16 | seq 654、669、835。P/Y/D 同号作品、UID 与 PID 分流、归档与发布状态、错误域名和路径、按查询结果独占选择与重启 |

[逐例来源及行号](astra-b17/contracts.csv) 包含 3 条修订和 45 条新增。沿用隔离 TempDir、合成 SQLite 输入、公开 headless 回放、帧输出与持久化结果。未依赖原版 JS 内部实现。

[EA 索引](astra-b17/ea-index.csv) 继承 B16 全部 2313 行。本批部分关联 9 行，首次关联 EA-506-02、EA-506-03、EA-510-04、EA-835。累计 322 行有关联，1991 行未映射。835 仅核对本地已知身份及作品查询，不覆盖远端识别、候选确认或导入绑定。滚动与窄窗只断言实际交互结果，未验动画时间或完整布局。未计入 672 后台批次位置锚定。

## 验证与交接

| 门禁 | 结果 |
| --- | --- |
| cargo check --tests --manifest-path native/Cargo.toml --locked --offline -j 4 | [最终通过，无警告](astra-b17/check-final.txt)。[首次检查](astra-b17/check.txt) 在模块写入期间报 E0583，模块齐全后[复查通过](astra-b17/check-complete.txt)，追加三条滚动及窗口用例后再次通过 |
| native-l0 | [198/198 通过](astra-b17/native-l0.txt)。复用 Group 隔离门禁二进制，核对其源码与当前一致。除 Cargo.lock 外最大 19,652 字节，本批变更文件最大 6,521 字节 |
| node tools/validate.mjs l0 | [PASS](astra-b17/l0/report.md) · [198 个输入路径](astra-b17/l0/validation.json)。通用尺寸扫描 checked=0，Rust 尺寸由 native-l0 检查 |

构建目录 D:/tmp/r275-astra-b17-20261227/target。未运行 cargo test、原版行为测试或性能压测，未操作生产服务或生产库。未暂存、未提交。

Group 按[同步清单](scope-b17.txt)隔离执行全量 Rust 门禁，预计 1009 项，其中 parity 846 项。请分列 B16 已通过 961、原失败 3、新增 45。重点复核同名顶栏、视口外选择、滚动后输入焦点、同号作品与账号。沿用相似成员按钮偶发缺失和 Node 并发 WARNING，无新增阻塞或待裁决。
