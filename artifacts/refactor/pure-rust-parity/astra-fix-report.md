# 纯 Rust 原生端编译修复

2026-12-27 · Astra High · 基线 `ece8050` 及当前 parity 工作树

**两处编译错误均已修复，cargo check 和两道 L0 全部通过。**

针对 [Group L3 编译日志](group-l3-20261227/logs/rust-build.stderr.log) 中的 E0277、E0609，各修改一行 Rust 源码。未改依赖、锁文件、数据库结构或测试。

| 报错位置 | 原因与修复 | 修复后文件大小 |
| --- | --- | ---: |
| [new_site.rs 第 31 行](../../../native/src/sample/new_site.rs#L31) | rusqlite 0.44.0 在当前特性下未为 `usize` 实现 `FromSql`。将第 5 行的 `Summary.count` 改为 SQLite 整数对应的 `i64`，让 `r.get(1)?` 直接读取 `count(*)`。两处界面调用只格式化显示数量，未改首发筛选、分组和确认水位。 | 1,765 B |
| [theme.rs 第 182 行](../../../native/src/theme.rs#L182) | egui 0.31.1 将 `line_scroll_speed` 定义在 `Options`。改为 `o.line_scroll_speed = 100.`，保留每行 100 点的设置。按点上报的触控板事件仍走 egui 原处理路径。 | 7,089 B |

## 验证范围

在仓库根目录执行。Cargo 使用离线缓存、现有锁文件和独立目录 `D:\tmp\r275-parity-astra-check-20261227`，构建缓存、临时文件和数据目录均与生产隔离。两道 L0 共用[修复后清单](astra-fix-20261227/scope.txt)，仅更新两个文件的字节数。后续隔离同步应使用这份清单，原清单与原 L3 证据保留。

| 命令 | 结果与证据 |
| --- | --- |
| `cargo check --manifest-path native/Cargo.toml --locked --offline` | [首次检查](astra-fix-20261227/cargo-check.log)完成，耗时 2 分 06 秒。首次脚本未记下进程退出码，直接[复跑同一命令](astra-fix-20261227/cargo-check-repeat.log)耗时 1.15 秒，[退出 0](astra-fix-20261227/cargo-check-repeat.exit.txt)。 |
| `native-l0.exe artifacts/refactor/pure-rust-parity/astra-fix-20261227/scope.txt` | [110/110 通过](astra-fix-20261227/native-l0.txt)，[退出 0](astra-fix-20261227/native-l0.exit.txt)。复用 Group 隔离目录中的门禁程序，检查当前工作树。 |
| `node tools/validate.mjs l0 --path <清单中以逗号连接的路径> --evidence artifacts/refactor/pure-rust-parity/astra-fix-20261227/l0` | [通过](astra-fix-20261227/l0/report.md)，[退出 0](astra-fix-20261227/l0.exit.txt)。工作树与暂存区差异检查通过。通用尺寸检查 `checked=0`，Rust 文件的 20,000 B 限制由 native-l0 检查。 |

本轮未运行全量测试、压测、Release 构建或实机交互验证。原 L3 失败记录保留，尚未验收或发布。
