# Group 纯 Rust 门禁事实报告（B18）

2026-12-27 · Group（`group/group`） · HEAD `6858892` 加当前未提交 B18 工作区 · Rust `1.100.1`

## 结论

**FAIL。** 固定隔离目录复用、B18 scope-only 增量同步、20,000 B 文件限制、`native-l0` 202/202、Rust release 编译均通过；Rust 全量测试退出 **101**，共 **1,061 项：1,060 通过 / 1 失败 / 0 ignored**。唯一失败为 B18 新增契约 `contracts::fresh_filter::bulk_cancel_preserves_hidden_checks_and_unread_state_across_restart`，错误为 `Error: "没有可见控件 已选总数 1 · 当前筛选内已选 0"`。

`parity` 套件 **870/871**；B17 已通过的 1,008 项 **1,008/1,008** 全部在列，B17 原唯一失败 `range_selection` 回顶契约已通过。B18 映射的 53 项为 **52/53**：新增 52 项 51/52，修订 1 项 1/1。

本结论只覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。本轮未运行 Node 测试。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- [scope-b18.txt](scope-b18.txt) 共 202 行、202 个唯一路径，重复 0；SHA-256 为 `E2B71678F3CBB6149AD3B2F6E818541D99E35F5123C187BF3FEAE1AEE1350718`。
- 按清单逐文件比较 SHA-256 后增量同步：复制 7 项、保持不变 195 项、源缺失 0。
- 复制的 7 项：`native/tests/archive/mod.rs`、`native/tests/archive/site_names.rs`、`native/tests/archive/tag_names.rs`、`native/tests/contracts/fresh_filter.rs`、`native/tests/contracts/issue_counts.rs`、`native/tests/contracts/mod.rs`、`native/tests/contracts/range_selection.rs`。
- runner 同步前有 198 个 `native` 文件（B17 状态）；同步后为 202 个，`missing=0`、`extras=0`、`hashMismatches=0`。
- 门禁后源工作区与 runner 的 202/202 项 SHA-256 仍一致，runner 仍为 202 项且无多余文件；源工作区 202 项门禁前后哈希变化 0。

证据：[scope-summary.json](group-rust-b18-20261227/scope-summary.json)、
[runner-before.json](group-rust-b18-20261227/runner-before.json)、
[candidate-hashes-before.json](group-rust-b18-20261227/candidate-hashes-before.json)、
[sync.json](group-rust-b18-20261227/sync.json)、
[sync-verification.json](group-rust-b18-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b18-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b18-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b18-20261227/sync-verification-after.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 201 项检查，超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,652 B |
| B18 新增模块（相对 scope-b17） | 4 个，最大 `native/tests/contracts/issue_counts.rs`，6,892 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（B17 遗留二进制） | 退出 0；202/202 行 `OK`；1,118 ms |
| release 编译后最终 `native-l0` | 退出 0；202/202 行 `OK`；1,054 ms |

B18 新增的 4 个模块：`native/tests/archive/site_names.rs` 2,400 B、`native/tests/archive/tag_names.rs` 2,432 B、`native/tests/contracts/fresh_filter.rs` 4,951 B、`native/tests/contracts/issue_counts.rs` 6,892 B。

证据：[native-size.json](group-rust-b18-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b18-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b18-20261227/native-l0-final.json)、
[native-l0-initial.stdout.log](group-rust-b18-20261227/logs/native-l0-initial.stdout.log)、
[native-l0-final.stdout.log](group-rust-b18-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译

使用项目既有 Windows x64 GNU Rust `1.100.1`、离线 Cargo 缓存、Zig C 编译器、`llvm-dlltool`、`rust-lld` 和 4 个构建任务；工作目录为 `D:\tmp\r275-l2-runner`。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；1,094 ms，无 `warning:` 或 `error:` |

工具链版本：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。

本轮只变更测试目标，两个 release 二进制与 B17 字节一致：`r275-lab.exe` 为 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。

证据：[rust-build.json](group-rust-b18-20261227/rust-build.json)、
[rust-build.stderr.log](group-rust-b18-20261227/logs/rust-build.stderr.log)、
[binaries.json](group-rust-b18-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **1,061 项：1,060 通过 / 1 失败 / 0 ignored**；214,308 ms |

全量日志包含 26 个测试汇总（含 3 个 0 项汇总），汇总计数与 1,060 条命名通过行、1 条命名失败行一致。测试日志无 `warning:`；`error:` 3 行与 1 条 panic 均来自唯一失败用例。

- B17 已通过 1,008 项：**1,008/1,008** 在当前通过名单中，缺失 0。
- B17 原唯一失败 `contracts::range_selection::returning_to_the_top_restores_counts_including_a_distant_owner`：**已通过**。
- B18 新增/修订 53 项：**52/53**；修订 1/1，新增 51/52。
- 分套件：`download` 27/27；B18 映射的 `parity` 26 项中 25/26。
- `parity` 全套件：**870/871**。
- 实测总数 1,061、`parity` 871，与 Astra 报告预期一致。

证据：[rust-test.json](group-rust-b18-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b18-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b18-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b18-20261227/rust-results.json)、
[previous-tests-results.json](group-rust-b18-20261227/previous-tests-results.json)、
[b18-contracts-results.json](group-rust-b18-20261227/b18-contracts-results.json)、
[rust-diagnostics.json](group-rust-b18-20261227/rust-diagnostics.json)。

## 失败事实与确定性复跑

唯一失败位于 `--test parity`：

| 用例 | 位置 | EA |
| --- | --- | --- |
| `contracts::fresh_filter::bulk_cancel_preserves_hidden_checks_and_unread_state_across_restart` | `native/tests/contracts/fresh_filter.rs#L104` | EA-510-01、EA-510-02 |

失败消息为 `Error: "没有可见控件 已选总数 1 · 当前筛选内已选 0"`，对应同文件 `ZERO` 常量（`#L6`）；该常量只用于重启后的第二段检查（`#L116`）。复跑结果：

- `contracts::fresh_filter::` 模块：退出 101，**10 passed / 1 failed**（3,155 ms），失败用例相同。
- 失败单例连续 2 次：均退出 101（0 passed / 1 failed，3,111 ms / 3,099 ms），失败消息相同。
- 连同全量，该失败共执行 3 次并全部确定性复现。

证据：[recheck.json](group-rust-b18-20261227/recheck.json)、
[recheck-fresh-filter-module.stdout.log](group-rust-b18-20261227/logs/recheck-fresh-filter-module.stdout.log)、
[recheck-failed-1.stdout.log](group-rust-b18-20261227/logs/recheck-failed-1.stdout.log)、
[recheck-failed-2.stdout.log](group-rust-b18-20261227/logs/recheck-failed-2.stdout.log)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B18 scope 中的产品或测试文件；门禁后源工作区与 runner 的 202/202 项哈希仍全部一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 一致（476 行，差异 0）。
- 本轮改动仅新增证据目录 `artifacts/refactor/pure-rust-parity/group-rust-b18-20261227/`、本报告，并在当前台账 B18 下追加 Group 结果。

边界证据：[prestate.json](group-rust-b18-20261227/prestate.json)、
[poststate.json](group-rust-b18-20261227/poststate.json)、
[candidate-hashes-before.json](group-rust-b18-20261227/candidate-hashes-before.json)、
[candidate-hashes-after-gate.json](group-rust-b18-20261227/candidate-hashes-after-gate.json)。

## 最终判定

**FAIL。** 关键数据：固定 runner 增量同步 202 项（复制 7、不变 195），runner 最终 202 项，`extras/missing=0`、202/202 哈希一致；20,000 B 限制检查 201 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 202/202；Rust release 编译退出 0；Rust 全量测试退出 101，**1,060/1,061 通过，1 失败，0 ignored**；`parity` 870/871；B17 的 1,008 项 1,008/1,008 在列且原唯一失败已修复；B18 映射 53 项 52/53（修订 1/1、新增 51/52）；唯一失败为 `contracts::fresh_filter::bulk_cancel_preserves_hidden_checks_and_unread_state_across_restart`，模块 10/11，单例连续两次确定性复现，错误为 `没有可见控件 已选总数 1 · 当前筛选内已选 0`；生产库哈希与端口状态前后不变。
