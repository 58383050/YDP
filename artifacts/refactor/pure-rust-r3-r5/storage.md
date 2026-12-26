# R3 存储定向交付

2026-12-26，基线 7446f6f。覆盖 seq 773、774、780、784 和 S12 的存储边界。独立小包两轮各 10/10，四个 Rust 路径通过隔离 native-l0。主工程构建、总门禁和整体验收由主控汇总。未提交、未发布，L1 暂停。

## 接线与复用

库导出 `pub mod storage;`，依赖 rusqlite 0.44 的 bundled 和 backup。主入口把 `storage` 后的参数传给 `r275_lab::storage::command(&args[1..])`。本次仅新增以下四个代码文件及本报告。

| 路径 | 字节 | 责任 |
| --- | ---: | --- |
| native/src/storage.rs | 6566 | Writer、队列与屏障、S12、CLI |
| native/src/storage/worker.rs | 3341 | 写线程、事务、回执、低压 checkpoint |
| native/src/storage/snapshot.rs | 5463 | 写者租约、版本、迁移、备份与恢复 |
| native/tests/storage.rs | 12941 | 公开 API、SQLite 实文件和 CLI 契约 |

选择、抓取、矩阵等模块共享一个 `Writer::open(&path)?`，并发调用可借用或共享 Arc。打开既有 065，独占规范路径旁的 .writer.lock 租约，启用 WAL、NORMAL、外键和 4 MiB 页缓存。不要同时启用旧写者，其他引擎不会自动遵守这把协作锁。

- `writer.submit(foreground, job)?` 返回 `Receiver<crate::Result<()>>`。短临界区内入队，不等队列空位或数据库。后台满 1024 个未完成项拒绝，前台与导入可用总容量 1152。接收方在非 UI 线程执行 `receipt.recv()??`，或轮询 try_recv。必须处理入队拒绝和提交失败两层结果。
- 同档 FIFO，独立前台可越过未开始的后台项。有关联的 SQL 合入一个闭包或等前序提交后再投递。闭包只做短 SQL，不自行控制事务，不递归等写者。后台按 32 项、2 ms 或前台到达先到者封批，边界在两项之间。BEGIN IMMEDIATE 内每项单独 SAVEPOINT，提交后回执，外层失败全批拒绝。
- `writer.import(job)?` 排在此前所有回执之后，独占一笔事务，后续前台也不能越过。调用方在该闭包内完成业务重映射。失败回滚，后续队列继续。
- S12 由调用方确认并提交进度，检查其回执后调用 `writer.drain(timeout)`。重入或停接期间提交返回 409，超时 503 后原句柄恢复接单。成功后回收共享引用并 `writer.shutdown()?`，排空、关闭连接并 join。直接 shutdown 也会封口排空。错误码是 crate::Result 内错误文本前缀，未提供 HTTP 层。

## CLI 与数据保护

从隔离样本目录运行。无参数 `storage` 打开 sample.db 后排空退出。`storage check` 在普通连接启用 query_only 并固定快照，执行 integrity_check 与 foreign_key_check。检查不占用启动热路径。

- `storage backup NEW` 对应 `backup(source, destination)`。独立读事务固定已提交版本，按 128 页执行 SQLite 在线备份。释放源读事务后校验副本，在同目录用硬链接原子发布，拒绝覆盖已有文件或遗留边车。调用是同步的，应交维护线程。
- `storage migrate SAFETY` 对应 `migrate(path, safety)`。离线独占 064，先保全快照，再直接复用仓库 065_similarity_matrix.sql，游标上界、表、版本与校验同事务。中途失败保留 064 和 safety。
- `storage restore SOURCE NEW` 对应 `restore(selected, fresh)`。只恢复显式选择的 064 或 065 到新文件，保留版本、原库和安全副本。损坏库不自动选恢复点。恢复 064 后可另行迁移，未自动切换活动路径。

## 实测和复测

独占目录 `D:/tmp/r275-native/astra-r35-1226/storage`，target、TMP、TEMP 均在其下。小包复制以上 Rust 源码、仓库 SQL 迁移和原 native-l0，极简 lib 与 CLI 转发。Rust 1.100.1，运行时 SQLite 3.55.0。未编译 eframe，未使用生产库、服务或凭据。环境脚本首次被 PowerShell 执行策略阻止，变量未赋值导致一次文件名查找误扩至 D 盘目录，已终止，未打开查找结果中的数据库。后续使用脚本内容初始化并启用遇错停止。

| 验证 | 结果 |
| --- | --- |
| cargo test --offline --test storage -- --nocapture | 10/10，5.77 s |
| cargo test --offline --test storage -- --test-threads=1 --nocapture | 10/10，5.16 s |
| rustfmt --edition 2024 --check 与隔离 native-l0 | 通过，四文件 4/4，Queue 声明与 impl 同文件 |

并发和串行各在一项占用写者时接纳 1023 项后台写，满队列仍接纳前台。独立读者观察到同事务最多分别有 8、9 项先行未提交写，全部顺序和回执一致。初次观测在每项新建连接，耗尽 2 ms 封批预算导致合批断言失败。改用同一独立读连接，未调整产品阈值。

实测还覆盖双写者拒绝、前台越序与导入边界、失败导入和单项回滚、延迟外键导致 COMMIT 失败、SQLite max_page_count 触发 SQLITE_FULL 后继续写、S12 超时恢复与成功封口、未 checkpoint WAL 和在途事务隔离、CHECK 违规及坏文件拒绝、迁移 DDL 冲突回滚重试、rowid 91 的游标上界和 064 安全副本往返。主包可在隔离环境复跑 `cargo test --offline --manifest-path native/Cargo.toml --test storage`。

## 未验收项

本次实现导入事务屏障，尚无业务字典重映射、mpkg 与历史文件同步、凭据可解密性验证或管理 UI。矩阵转换执行、块摘要和 mmap 失效由矩阵模块负责。S12 的确认、业务进度、停止监听和整个进程退出仍需集成。未实测物理盘满、断电强杀、持续锁争用、超大库、前台持续饱和时后台进展及全链延迟。硬链接发布要求目标文件系统支持硬链接。未验证完整 2313 项矩阵或运行 L1/L2/L3。
