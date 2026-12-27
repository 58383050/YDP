# R3 · 065 相似度矩阵

2026-12-26，基线 `7446f6f`。矩阵分工定向验证 **9/9 通过**，零跳过。整包构建、L0、native-l0 和 GUI 联调由主控统一执行。L1 暂停，未验收、未发布、未提交。只处理隔离合成库，未使用生产库、凭证、服务。

## 同步与接线

| 路径 | 字节 | 用途 |
| --- | ---: | --- |
| native/src/matrix.rs | 4456 | CLI、按作品查相似详情 |
| native/src/matrix/tile.rs | 4671 | 三角地址、2-bit 来源、SHA-256 和历史流 |
| native/src/matrix/view.rs | 8133 | 读事务、不可变 mmap、批量投影 |
| native/src/matrix/write.rs | 9885 | 无序页对、合并点查、写入和迁移 |
| native/tests/matrix.rs | 12165 | Rust 公开接口、真实 CLI、SQLite 和文件输出契约 |

- 库导出 `pub mod matrix;`，二进制分派 `"matrix" => r275_lab::matrix::command(&args[1..])?`。已在并行工作树读到这两处接线，本分工未修改。依赖为已约定的 rusqlite 0.44、sha2 0.11、memmap2 0.9，测试沿用 tempfile。
- **升级**。在 storage 的 064→065 升级事务中，执行 065 SQL 之后、提交之前调用 `crate::matrix::migrate_slice(&tx)?;`，最多扫描 128 行。复核时并行的 storage 尚未调用。启动或恢复时在后台线程调用 `matrix::migrate(&writer)?`，复用现有单写者，每片等待提交回执再投下一片。此函数同步等待，不在 UI 线程或写者闭包内调用。无待迁行可重复运行。
- **详情**。`matrix::related(db: &rusqlite::Connection, artist_id: i64, work_id: i64) -> crate::Result<Vec<i64>>`。传实际作品 ID，按最近完成轮的簇和同画师已完成 match 双向遍历，保留中间页身份，返回去重升序、排除本作的实际 ID。调用方按已发布可见范围展示。此查询不加载全量负例。
- **批量负例**。后台读连接调用 `matrix::Snapshot::open(&db, artist_id)?`。在自有事务内读完即释放，外部已有事务则沿用。用 `origin(work, page, peer, peer_page)` 或 `project(&left, &right)?`，页为 `(i64, Option<&str>)`，输出按行每 32 位一字。只覆盖已压实负例。迁移期需合并稀疏事实，单对 CLI get 已在同一读事务内合并。空位不能推断为匹配。

## 复测

工作目录只放隔离的 `sample.db`。以下命令均从该目录启动。页键和轮次为空时传 `-`。

```text
r275-lab matrix
r275-lab matrix verify 8
r275-lab matrix migrate
r275-lab matrix put 8 101 - 202 p1 new 3 100
r275-lab matrix get 8 202 p1 101 -
r275-lab matrix related 8 101
```

隔离包位于 `D:/tmp/r275-native/astra-r35-1226/matrix`。加载同级上层 env.ps1 后将 CARGO_TARGET_DIR 指向该包的 target，TMP/TEMP 指向该包的 tmp。小包复制本轮源码、当时的真实 storage 和 017/065 SQL，使用最小库入口、CLI 分派和 manifest，未编译 eframe。最终运行 `cargo test --offline --manifest-path D:/tmp/r275-native/astra-r35-1226/matrix/native/Cargo.toml --test matrix -- --nocapture`，退出 0，9 passed / 0 failed / 0 ignored，测试耗时 3.00 s。五文件 SHA-256 与副本相同，`rustfmt --check --edition 2024 native/src/matrix.rs native/tests/matrix.rs` 通过。整包复测使用 `cargo test --offline --manifest-path native/Cargo.toml --test matrix`，保留独立 target、TMP/TEMP 和 017/065 SQL 相对路径。

## 证据与边界

对照 `src/server/similarity/{matrix.js,matrix-view.js,native/matrix.rs,pairing.js,pair-store.js,read.js}` 及 065 SQL。覆盖 GM-302 页级无序对和 R3 的存储子项。固定向量首字节 0x39、余下 1023 字节为零，历史 00C80108021307040002，含时间与轮次负增量。测试经独立固定输入读入和真实命令写出比对。

1. 三种来源、同作品不同页、反向查询、重复完成保留、自配对和非法来源拒绝。
2. 空、短、等长错误、超长缓存重建。旧读者和新映射同时存活，旧视图不变。
3. 缓存路径不可发布时仍返回 WAL 已提交数据，无遗留临时文件。
4. 有效缓存不能掩盖 SQLite 块摘要、内容、块号、页字典、历史截断、重复、遗漏、非规范编码或末值错误。
5. 游标更新触发失败整体回滚，128 行后停止并恢复。保留 match、失败、有原因例外及上界外行。失败转负例沿用原时间、轮次。
6. 详情覆盖实际 ID、旧轮与未完成轮排除、跨页不串联、准入边传递和跨画师隔离。
7. 4095/4096 格边界、稀疏块 0/1/4 只映射 3072 字节、投影第 31/32 位、未知页及空列。
8. 固定读事务不提前看到并发提交，外部写事务的私有内容不发布到共享映射。
9. 负数、倒置和多行游标拒绝，未清空迁移状态。

**缺口**。数据库为唯一事实源。缓存按块逐字节比对，失配从该快照重建后同目录原子替换。SQLite 权威数据校验失败保留原样并报错。065 仅对 bits 存摘要，无法凭该格式证明整行消失、合法身份被替换或时间增量被等价篡改。未用原 JS 进程作双向实跑，未演练物理磁盘满、断电、整库备份恢复和千万页对满载。完整校验仍需遍历该画师历史，重建暂存一份已用区段，未验证热窗、后台预触或 GUI 性能预算。未接管 R6 配对规划、稀疏匹配写入、归档导出和导入重映射。
