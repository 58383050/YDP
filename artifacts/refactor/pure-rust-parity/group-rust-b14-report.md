# Group 纯 Rust 门禁事实报告（B14）

2026-12-27 · Group（`group/group`） · HEAD `3724197` 加当前未提交 B14 工作区 · Rust `1.100.1`

## 结论

**PASS。** 固定隔离目录复用、B14 scope-only 增量同步、20,000 B 文件限制、`native-l0` 184/184、Rust release 编译与 Rust 全量测试均通过。全量测试共 **868 项：868 通过 / 0 失败 / 0 ignored**；其中 `parity` 套件 **713/713**，上一批 808 项 **808/808** 无缺失，B14 新增 60 项 **60/60**。修订后的 R34 独立端口限流用例通过。

本结论只覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- [scope-b14.txt](scope-b14.txt) 共 184 行、184 个唯一路径，重复 0；SHA-256 为 `ACD9D0B1C44B9994538BF23E6471A029A7A4A5B744950B81011D12649867DEFC`。
- 按清单逐文件比较 SHA-256 后增量同步：复制 20 项、保持不变 164 项。
- runner 同步前有 177 个 `native` 文件；同步后为 184 个，`missing=0`、`extras=0`、`hashMismatches=0`。
- 门禁后源工作区与 runner 的 184/184 项 SHA-256 仍一致，runner 仍为 184 项且无多余文件；源工作区 184 项门禁前后哈希变化 0。

证据：[scope-summary.json](group-rust-b14-20261227/scope-summary.json)、
[runner-before.json](group-rust-b14-20261227/runner-before.json)、
[candidate-hashes-before.json](group-rust-b14-20261227/candidate-hashes-before.json)、
[sync.json](group-rust-b14-20261227/sync.json)、
[sync-verification.json](group-rust-b14-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b14-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b14-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b14-20261227/sync-verification-after.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 183 项检查，超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,635 B |
| B14 新增模块最大 | `native/tests/contracts/marker_actions.rs`，10,240 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（B13 遗留二进制） | 退出 0；184/184 行 `OK`；117 ms |
| release 编译后最终 `native-l0`（本轮重建二进制） | 退出 0；184/184 行 `OK`；168 ms |

首次 `native-l0.exe` 为 B13 遗留二进制（SHA-256 `E619A991C4884CEEE2BE7551BD1B3BCF8B21EC2C37B33AE179A1B7735A15C45B`）；release 编译后本轮重建的 `native-l0.exe` 为 1,549,824 B，SHA-256 `F02974AD76A85199E75C1A69888DFCE0DFC6B0275FE49E7020DFDDF65CFA50E7`。

证据：[native-size.json](group-rust-b14-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b14-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b14-20261227/native-l0-final.json)、
[native-l0-initial.stdout.log](group-rust-b14-20261227/logs/native-l0-initial.stdout.log)、
[native-l0-final.stdout.log](group-rust-b14-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译

使用项目既有 Windows x64 GNU Rust `1.100.1`、离线 Cargo 缓存、Zig C 编译器、`llvm-dlltool`、`rust-lld` 和 4 个构建任务；工作目录为 `D:\tmp\r275-l2-runner`。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；最终证据命令为增量确认，1,108 ms，无 `warning:` 或 `error:` |

工具链版本：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。

`r275-lab.exe` 为 41,718,784 B，SHA-256 `730E3440BA709834D897CDB027031B6E258E646CFEDFE8602904AEBEC4A57107`；`native-l0.exe` 为 1,549,824 B，SHA-256 `F02974AD76A85199E75C1A69888DFCE0DFC6B0275FE49E7020DFDDF65CFA50E7`。

证据：[rust-build.json](group-rust-b14-20261227/rust-build.json)、
[rust-build.stderr.log](group-rust-b14-20261227/logs/rust-build.stderr.log)、
[binaries.json](group-rust-b14-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 0 | **868 项：868 通过 / 0 失败 / 0 ignored**；217,949 ms |

全量日志包含 26 个测试汇总（含 0 项 doc-test 汇总），汇总计数与 868 条命名通过行一致。测试日志中无失败、panic、`warning:` 或 `error:` 诊断。

- 上一批 808 项：**808/808**，B13 全量日志中的 808 个通过名称在当前日志中缺失 0。
- B14 新增 60 项：**60/60**；其中 `marker_actions` 23/23、`route_limits` 13/13、`recovery` 10/10、`grant_scope` 10/10、`revoke` 4/4。
- `parity` 套件：**713/713**。
- 修订后的 R34 用例 `clock_scope_transport_threshold_and_server_date` 通过。

证据：[rust-test.json](group-rust-b14-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b14-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b14-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b14-20261227/rust-results.json)、
[previous-tests-results.json](group-rust-b14-20261227/previous-tests-results.json)、
[b14-contracts-results.json](group-rust-b14-20261227/b14-contracts-results.json)、
[rust-diagnostics.json](group-rust-b14-20261227/rust-diagnostics.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`；SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B14 scope 中的产品或测试文件；门禁后源工作区与 runner 的 184/184 项哈希仍全部一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动；写入本报告前，门禁前后 `git status --short --branch` 一致。
- 本轮改动仅新增证据目录 `artifacts/refactor/pure-rust-parity/group-rust-b14-20261227/` 与本报告。

边界证据：[prestate.json](group-rust-b14-20261227/prestate.json)、
[poststate.json](group-rust-b14-20261227/poststate.json)、
[candidate-hashes-before.json](group-rust-b14-20261227/candidate-hashes-before.json)、
[candidate-hashes-after-gate.json](group-rust-b14-20261227/candidate-hashes-after-gate.json)。

## 最终判定

**PASS**。关键数据：固定 runner 增量同步 184 项（复制 20、不变 164），runner 最终 184 项，`extras/missing=0`、184/184 哈希一致；20,000 B 限制检查 183 个非豁免文件、超限 0、最大 19,635 B；`native-l0` 初检与终检均为 184/184；Rust release 编译退出 0；Rust 全量测试退出 0，868/868 通过、0 失败、0 ignored；`parity` 713/713；上一批 808/808；B14 新增契约 60/60；生产库哈希与端口状态前后不变。
