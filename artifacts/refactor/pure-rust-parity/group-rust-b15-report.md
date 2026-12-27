# Group 纯 Rust 门禁事实报告（B15）

2026-12-27 · Group（`group/group`） · HEAD `6858892` 加当前未提交 B15 工作区 · Rust `1.100.1`

## 结论

**FAIL。** 固定隔离目录复用、B15 scope-only 增量同步、20,000 B 文件限制、`native-l0` 191/191、Rust release 编译均通过；Rust 全量测试退出 **101**，共 **921 项：920 通过 / 1 失败 / 0 ignored**。唯一失败为 B15 新增契约 `contracts::startup_switch::failed_sidecar_move_restores_already_moved_files`（EA-773），全量、单例与模块三种执行均确定性复现。`parity` 套件 **760/761**；上一批 868 项 **868/868** 无缺失；B15 新增 53 项 **52/53**（parity 47/48、download 5/5）。

本结论只覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。本轮未运行 Node 测试。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- [scope-b15.txt](scope-b15.txt) 共 191 行、191 个唯一路径，重复 0；SHA-256 为 `C227DBDE831A59A50D1FCD24010F8C6C4DCB30A570F102CA3DC11D9264125160`。
- 按清单逐文件比较 SHA-256 后增量同步：复制 22 项、保持不变 169 项、源缺失 0。
- runner 同步前有 184 个 `native` 文件（B14 状态）；同步后为 191 个，`missing=0`、`extras=0`、`hashMismatches=0`。
- 门禁后源工作区与 runner 的 191/191 项 SHA-256 仍一致，runner 仍为 191 项且无多余文件；源工作区 191 项门禁前后哈希变化 0。

证据：[scope-summary.json](group-rust-b15-20261227/scope-summary.json)、
[runner-before.json](group-rust-b15-20261227/runner-before.json)、
[candidate-hashes-before.json](group-rust-b15-20261227/candidate-hashes-before.json)、
[sync.json](group-rust-b15-20261227/sync.json)、
[sync-verification.json](group-rust-b15-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b15-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b15-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b15-20261227/sync-verification-after.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 190 项检查，超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,652 B |
| B15 新增模块（相对 scope-b14） | 7 个，最大 `native/tests/contracts/catalog_restart.rs`，7,102 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（B14 遗留二进制） | 退出 0；191/191 行 `OK`；148 ms |
| release 编译后最终 `native-l0`（本轮重建二进制） | 退出 0；191/191 行 `OK`；676 ms |

B15 新增的 7 个模块：`native/tests/contracts/catalog_restart.rs` 7,102 B、`native/tests/contracts/foreground_catalog.rs` 4,483 B、`native/tests/contracts/remote_boundary.rs` 6,056 B、`native/tests/contracts/scheduler_hold.rs` 4,243 B、`native/tests/contracts/stale_grants.rs` 3,536 B、`native/tests/contracts/startup_switch.rs` 3,946 B、`native/tests/interrupted/mod.rs` 4,373 B。

首次 `native-l0.exe` 为 B14 遗留二进制（SHA-256 `F02974AD76A85199E75C1A69888DFCE0DFC6B0275FE49E7020DFDDF65CFA50E7`）；release 编译后本轮重建的 `native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。`native/src/bin/native-l0.rs` 本轮未变。

证据：[native-size.json](group-rust-b15-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b15-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b15-20261227/native-l0-final.json)、
[native-l0-initial.stdout.log](group-rust-b15-20261227/logs/native-l0-initial.stdout.log)、
[native-l0-final.stdout.log](group-rust-b15-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译

使用项目既有 Windows x64 GNU Rust `1.100.1`、离线 Cargo 缓存、Zig C 编译器、`llvm-dlltool`、`rust-lld` 和 4 个构建任务；工作目录为 `D:\tmp\r275-l2-runner`。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；53,268 ms，无 `warning:` 或 `error:` |

工具链版本：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。

`r275-lab.exe` 为 41,812,992 B，SHA-256 `1727A08EF3940D88A2B724508F9ECA9599F4B459248C546CD5C9DCAA1C2884B6`；`native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。

证据：[rust-build.json](group-rust-b15-20261227/rust-build.json)、
[rust-build.stderr.log](group-rust-b15-20261227/logs/rust-build.stderr.log)、
[binaries.json](group-rust-b15-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **921 项：920 通过 / 1 失败 / 0 ignored**；234,625 ms |

全量日志包含 26 个测试汇总（含 0 项 doc-test 汇总），汇总计数与 920 条命名通过行、1 条命名失败行一致。测试日志无 `warning:`；`error:` 3 行与 1 条 panic 均来自同一条失败用例。

- 上一批 868 项：**868/868**，B14 全量日志中的 868 个通过名称在当前日志中缺失 0。
- B15 新增 53 项：**52/53**；`catalog_restart` 10/10、`foreground_catalog` 6/6、`remote_boundary` 14/14、`scheduler_hold` 4/4、`stale_grants` 6/6、`startup_switch` 7/8、`interrupted` 5/5。
- `parity` 套件：**760/761**。
- 实测总数 921、`parity` 761 与 Astra 报告的预计一致。

证据：[rust-test.json](group-rust-b15-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b15-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b15-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b15-20261227/rust-results.json)、
[previous-tests-results.json](group-rust-b15-20261227/previous-tests-results.json)、
[b15-contracts-results.json](group-rust-b15-20261227/b15-contracts-results.json)、
[rust-diagnostics.json](group-rust-b15-20261227/rust-diagnostics.json)。

## 失败事实与复现采样

唯一失败：`contracts::startup_switch::failed_sidecar_move_restores_already_moved_files`（`native/tests/contracts/startup_switch.rs#L107`，EA-773，参考 `tests/integration/backup/773-corrupt-recovery-mode.test.js`）。

- 失败位置：`tests\desktop_fixture\mod.rs:12:5`（`run()` 断言）。
- 失败消息：`Error: SqliteFailure(Error { code: ReadOnly, extended_code: 776 }, Some("attempt to write a readonly database"))`。
- 复跑结果：单例 `--test parity <name>` 退出 101（2,464 ms，0 passed / 1 failed）；`contracts::startup_switch::` 模块退出 101（3,488 ms，7 passed / 1 failed），失败用例相同。连同全量共 3 次执行，均为确定性失败。

隔离目录原始采样（`r275-lab.exe` 同版本，独立临时目录）：

| 步骤 | 事实 |
| --- | --- |
| 准备（seed → backup chosen.db → backup latest.db → 写 7 B `sample.db-journal`） | 目录内 `sample.db` 684,032 B、`sample.db-journal` 7 B、`sample.db-shm` 32,768 B、`sample.db-wal` 0 B（`-shm/-wal` 由 seed/backup 生成） |
| 以 `share_mode=0` 独占打开 `sample.db` 后执行 `headless --restore chosen.db safety` | 退出 1；stderr `Error: Os { code: 32, kind: Uncategorized, message: "另一个程序正在使用此文件，进程无法访问。" }` |
| 失败后目录状态 | `sample.db`、`sample.db-journal`、`sample.db-shm`、`sample.db-wal` 均已回到原位；`safety/selected.db` 684,032 B 残留于 safety 目录 |
| 释放锁后执行 `headless` | 退出 1；stderr 同 776 `attempt to write a readonly database` |
| 释放锁后执行 `storage check` | 退出 0；`storage ok sqlite=3.55.0` |
| 变体：仅删除 `sample.db-journal` | `headless` 退出 0（`peak=5898240 ... artist=Studio 01 ...`） |
| 变体：仅删除 `sample.db-shm` 与 `sample.db-wal` | `headless` 退出 1（776） |
| 变体：删除 `sample.db-journal`、`-shm`、`-wal` | `headless` 退出 0 |
| 变体：三者都不删 | `headless` 退出 1（776） |

原始采样事实：失败切换后旁文件均已回滚，随后 `headless` 的 776 失败由恢复回来的 7 B 伪造 `sample.db-journal` 直接触发，`-shm/-wal` 不是直接触发条件。根因与整改归属待 Astra 判断。

证据：[recheck.json](group-rust-b15-20261227/recheck.json)、
[recheck-single.stdout.log](group-rust-b15-20261227/logs/recheck-single.stdout.log)、
[recheck-module.stdout.log](group-rust-b15-20261227/logs/recheck-module.stdout.log)、
[repro-sidecar.json](group-rust-b15-20261227/repro-sidecar.json)、
[repro-variants.json](group-rust-b15-20261227/repro-variants.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`；SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B15 scope 中的产品或测试文件；门禁后源工作区与 runner 的 191/191 项哈希仍全部一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁前后 `git status --short --branch` 一致。
- 本轮改动仅新增证据目录 `artifacts/refactor/pure-rust-parity/group-rust-b15-20261227/` 与本报告。

边界证据：[prestate.json](group-rust-b15-20261227/prestate.json)、
[poststate.json](group-rust-b15-20261227/poststate.json)、
[candidate-hashes-before.json](group-rust-b15-20261227/candidate-hashes-before.json)、
[candidate-hashes-after-gate.json](group-rust-b15-20261227/candidate-hashes-after-gate.json)。

## 最终判定

**FAIL**。关键数据：固定 runner 增量同步 191 项（复制 22、不变 169），runner 最终 191 项，`extras/missing=0`、191/191 哈希一致；20,000 B 限制检查 190 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 191/191；Rust release 编译退出 0；Rust 全量测试退出 101，920/921 通过、1 失败、0 ignored；`parity` 760/761；上一批 868/868；B15 新增契约 52/53；唯一失败为 `contracts::startup_switch::failed_sidecar_move_restores_already_moved_files`（确定性复现，随后 `headless` 报 776，直接触发条件为恢复的 7 B `sample.db-journal`）；生产库哈希与端口状态前后不变。
