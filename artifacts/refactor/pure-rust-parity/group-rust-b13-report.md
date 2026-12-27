# Group 纯 Rust 门禁事实报告（B13）

2026-12-27 · Group（`group/group`） · HEAD `52d9bb5` 加当前未提交 B13 工作区 · Rust `1.100.1`

## 结论

**PASS。** 固定隔离目录复用、B13 scope-only 增量同步、20,000 B 文件限制、`native-l0` 177/177、Rust release 编译与 Rust 全量测试均通过。全量测试共 **808 项：808 通过 / 0 失败 / 0 ignored**；其中 `parity` 套件 **653/653**，既有 760 项 **760/760**，B13 新增 48 项 **48/48**。两项客户端超时用例与 A15 通知回归三种情形均通过。

本结论仅覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- [scope-b13.txt](scope-b13.txt) 共 177 行、177 个唯一路径，重复 0；SHA-256 为 `179EBCB43907FEAC5BCE2846911032024C3EB13FB5FBEF740CEE2A020EE8D297`。
- 按清单逐文件比较 SHA-256 后增量同步：复制 9 项、保持不变 168 项。
- 复制项：`native/src/review/feed.rs`、`native/tests/contracts/artists.rs`、`native/tests/contracts/clipboard.rs`、`native/tests/contracts/mod.rs`、`native/tests/contracts/inflight.rs`、`native/tests/contracts/marker_events.rs`、`native/tests/contracts/panel_reset.rs`、`native/tests/contracts/shell_state.rs`、`native/tests/contracts/transfer.rs`。
- runner 同步前有 172 个 `native` 文件；同步后为 177 个，`missing=0`、`extras=0`、`hashMismatches=0`。
- 门禁后源工作区与 runner 的 177/177 项 SHA-256 仍一致，runner 仍为 177 项且无多余文件。
- 编译 target 与临时目录继续位于固定 runner：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`、`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`。

证据：[scope-summary.json](group-rust-b13-20261227/scope-summary.json)、
[runner-before.json](group-rust-b13-20261227/runner-before.json)、
[candidate-hashes-before.json](group-rust-b13-20261227/candidate-hashes-before.json)、
[sync.json](group-rust-b13-20261227/sync.json)、
[sync-verification.json](group-rust-b13-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b13-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b13-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b13-20261227/sync-verification-after.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 176 项检查，超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,635 B |
| B13 新增模块最大 | `native/tests/contracts/inflight.rs`，6,707 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（B12 二进制） | 退出 0；177/177 行 `OK`；1,088 ms |
| release 编译后最终 `native-l0`（本轮重建二进制） | 退出 0；177/177 行 `OK`；1,536 ms |

首次 `native-l0.exe` 为 B12 遗留二进制（SHA-256 `522B9FCA...`）；release 编译后本轮重建的 `native-l0.exe` 为 1,549,824 B，SHA-256 `E619A991C4884CEEE2BE7551BD1B3BCF8B21EC2C37B33AE179A1B7735A15C45B`。

证据：[native-size.json](group-rust-b13-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b13-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b13-20261227/native-l0-final.json)、
[native-l0-initial.stdout.log](group-rust-b13-20261227/logs/native-l0-initial.stdout.log)、
[native-l0-final.stdout.log](group-rust-b13-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译

使用项目既有 Windows x64 GNU Rust `1.100.1`、离线 Cargo 缓存、Zig C 编译器、`llvm-dlltool`、`rust-lld` 和 4 个构建任务；工作目录为 `D:\tmp\r275-l2-runner`。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；50,539 ms |

工具链版本：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。构建 stderr 中无 `warning:` 或 `error:` 诊断。

`r275-lab.exe` 为 41,744,384 B，SHA-256 `C1283A95A4300CFD21876F0A2B46CF915AAA790BAC02DDE0ED93AB9B8F3CD807`；`native-l0.exe` 为 1,549,824 B，SHA-256 `E619A991C4884CEEE2BE7551BD1B3BCF8B21EC2C37B33AE179A1B7735A15C45B`。

证据：[rust-build.json](group-rust-b13-20261227/rust-build.json)、
[rust-build.stderr.log](group-rust-b13-20261227/logs/rust-build.stderr.log)、
[binaries.json](group-rust-b13-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 0 | **808 项：808 通过 / 0 失败 / 0 ignored**；215,066 ms |

全量日志包含 26 个测试汇总（含 0 项 doc-test 汇总），汇总计数与 808 条命名通过行一致。测试日志中无 `warning:`、`error:` 或 panic。

- 既有 760 项：**760/760**（跨全部 13 个批次 `contracts.csv` 的 TestId 全部出现在通过行中，缺失 0）。
- B13 新增 48 项：**48/48**；其中 `inflight` 8/8、`marker_events` 11/11、`panel_reset` 11/11、`shell_state` 10/10、`transfer` 8/8。
- `parity` 套件：**653/653**。
- 两项客户端超时用例通过：`contracts::inflight::missing_headers_expire_without_blocking_the_other_account`、`contracts::inflight::partial_body_expires_without_accepting_unfinished_json`。
- A15 通知回归三种情形通过：同序成功清除 `contracts::marker_events::successful_retry_clears_the_failure_without_a_new_decision`；旧决定晚到 `contracts::marker_events::later_success_from_an_obsolete_decision_cannot_erase_a_new_failure`；已移除画师 `contracts::marker_events::removing_one_artist_retires_only_their_failure_prompt`。
- B13 清单 [contracts.csv](astra-b13/contracts.csv) 的 48 个 `TestId` 全部出现在通过行中，缺失 0。

证据：[rust-test.json](group-rust-b13-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b13-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b13-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b13-20261227/rust-results.json)、
[b13-contracts-results.json](group-rust-b13-20261227/b13-contracts-results.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`；SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B13 scope 中的产品或测试文件；门禁后源工作区与 runner 的 177/177 项哈希仍全部一致，源工作区 177 项门禁前后哈希变化 0。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁前后 `git status --short --branch` 一致。
- 本轮改动仅新增证据目录 `artifacts/refactor/pure-rust-parity/group-rust-b13-20261227/` 与本报告。

边界证据：[prestate.json](group-rust-b13-20261227/prestate.json)、
[poststate.json](group-rust-b13-20261227/poststate.json)、
[candidate-hashes-before.json](group-rust-b13-20261227/candidate-hashes-before.json)、
[candidate-hashes-after-gate.json](group-rust-b13-20261227/candidate-hashes-after-gate.json)。

## 最终判定

**PASS**。关键数据：固定 runner 增量同步 177 项（复制 9、不变 168），runner 最终 177 项，`extras/missing=0`、177/177 哈希一致；20,000 B 限制检查 176 个非豁免文件、超限 0、最大 19,635 B；`native-l0` 初检与终检均为 177/177；Rust release 编译退出 0；Rust 全量测试退出 0，808/808 通过、0 失败、0 ignored；`parity` 653/653；既有 760/760；B13 新增契约 48/48；生产库哈希与端口状态前后不变。
