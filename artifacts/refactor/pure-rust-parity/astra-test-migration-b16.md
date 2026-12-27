# B16 测试迁移与产品整改

2026-12-27 · 以 6858892 及工作区 B15 为基础。新增 43 条，修订 1 条。编译检查与 L0 通过，行为结果待 Group。未验收、未提交、未发布。

## B15 唯一失败

[Group B15 报告](group-rust-b15-report.md) 记录 Rust 920/921、parity 760/761。原 868 条全部通过，B15 新增 52/53。失败用例为 `contracts::startup_switch::failed_sidecar_move_restores_already_moved_files`。

原测试确认回滚恢复 7 字节伪日志后，保留它执行 headless，SQLite 报 776。现让 Windows 文件句柄允许读写但拒绝重命名，检查候选库已暂存、安全目录未留下原日志、原位日志逐字节相等。随后只移除测试写入的无效标记，再验证原画师可读。产品换库逻辑未改，应用不会删除恢复的日志。

另用真实 SQLite 连接产生已提交、未 checkpoint 的 WAL，在连接关闭前复制静止的主库与 WAL。主库改名失败时要求 WAL 原字节恢复，并直接重启读取该笔提交，不清理任何真实附属文件。此项与原失败都需 Group 实跑。

## 本批范围

| 模块 | 新增 | 原版要求与断言 |
| --- | ---: | --- |
| parity / switch_wal | 8 | 773、774，主库或 WAL 被占用、选库失败重试、旧库独立恢复、候选自带 WAL、快照独立可读 |
| parity / portable_snapshots | 8 | 780、781，每日与手动包的差异和摘要、独立恢复、事务提交与回滚、旧读者、篡改和拒绝覆盖 |
| parity / live_search | 14 | 353、669，逐名称匹配、大小写、证伪别名、精确账号、跨站重号、日期并列，保持瀑布流第二页 |
| parity / filtered_counts | 10 | 510，同人多别名去重、筛选内外双计数、输入焦点、全选、取消、重置与落盘 |
| storage | 3 | 774，迁移前 WAL 快照及稀疏 rowid、附属文件占位、完整性失败与重试 |

画师侧栏原先把名称用 ` / ` 拼接后检索，分隔符也会命中。现在索引保留独立名称，逐项匹配，仅在展示历史时拼接。保留真实别名内的斜杠。未变更数据表、依赖或来源优先级。

[逐例来源与位置](astra-b16/contracts.csv) · [EA 索引](astra-b16/ea-index.csv) · [完整同步清单](scope-b16.txt)

从 B15 索引继承 2313 行，本批部分关联 9 行，其中首次关联 EA-353-02、EA-774、EA-781。累计 318 行有关联，1995 行未映射。关联不代表验收。侧栏用例未计入独立抓取成果页 350、351。原版大库场景仅迁移一致性断言，未测吞吐、在线响应或强杀恢复。

## 验证与移交

| 检查 | 最终结果 |
| --- | --- |
| cargo check --tests --manifest-path native/Cargo.toml --locked --offline | [通过，无警告](astra-b16/check-final.txt) |
| native-l0 | [195/195 通过](astra-b16/native-l0-scope.txt)，除 Cargo.lock 外最大 19,652 字节 |
| node tools/validate.mjs l0 | [通过](astra-b16/l0-final/report.md)，[输入 195 路径](astra-b16/l0-final/validation.json)，通用尺寸扫描 checked=0，Rust 尺寸由 native-l0 检查 |

隔离构建目录为 D:/tmp/r275-parity-astra-b16-20261227。早期链接及 SQLite 编译参数失败日志保留于本批目录。最终采用离线工具链、rust-lld、自带链接库和 Zig CC，未修改仓库构建配置。测试使用 TempDir 与合成数据。未运行 cargo test、原版测试、压测或生产服务，未操作生产库。

Group 请按清单隔离同步并执行全量 Rust 门禁，预计 964 条，其中 parity 801 条。分列旧基线 868、B15 原通过 52、B15 修订 1、B16 新增 parity 40 与 storage 3。重点核查 776、真实 WAL 回滚、独立恢复与搜索双计数。沿用相似成员按钮偶发缺失及 Node 并发 WARNING。无新增待裁决。
