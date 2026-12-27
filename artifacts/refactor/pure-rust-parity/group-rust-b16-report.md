# Group 纯 Rust 门禁事实报告（B16）

2026-12-27 · Group（`group/group`） · HEAD `6858892` 加当前未提交 B16 工作区 · Rust `1.100.1`

## 结论

**FAIL。** 固定隔离目录复用、B16 scope-only 增量同步、20,000 B 文件限制、`native-l0` 195/195、Rust release 编译均通过；Rust 全量测试退出 **101**，共 **964 项：961 通过 / 3 失败 / 0 ignored**。三项失败全部位于 B16 新增的 `parity` 契约，错误均为 `Error: "意外显示 Studio 01"`：

- `contracts::filtered_counts::repeated_all_and_cancel_are_idempotent_with_overlapping_aliases`
- `contracts::filtered_counts::replacing_scope_by_name_does_not_select_the_alias_peer`
- `contracts::live_search::date_sort_keeps_only_matching_owners_and_uses_name_for_ties`

`parity` 套件 **798/801**；B15 原通过 920 项 **920/920** 全部在列（含 B15 修订的 `contracts::startup_switch::failed_sidecar_move_restores_already_moved_files` 已通过）；B16 新增/修订 44 项 **41/44**（`parity` 38/41、`storage` 3/3）。三项失败在全量、模块、单例各三次执行中均确定性复现。

本结论只覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。本轮未运行 Node 测试。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- [scope-b16.txt](scope-b16.txt) 共 195 行、195 个唯一路径，重复 0；SHA-256 为 `3D5570E4629EBC5ED570F73E659977A44C9F92A832F377B25A1B20CC63A65205`。
- 按清单逐文件比较 SHA-256 后增量同步：复制 9 项、保持不变 186 项、源缺失 0。
- 复制的 9 项：`native/src/gallery/manage/artists.rs`、`native/tests/contracts/backup.rs`、`native/tests/contracts/filtered_counts.rs`、`native/tests/contracts/live_search.rs`、`native/tests/contracts/mod.rs`、`native/tests/contracts/portable_snapshots.rs`、`native/tests/contracts/startup_switch.rs`、`native/tests/contracts/switch_wal.rs`、`native/tests/storage.rs`。
- runner 同步前有 191 个 `native` 文件（B15 状态）；同步后为 195 个，`missing=0`、`extras=0`、`hashMismatches=0`。
- 门禁后源工作区与 runner 的 195/195 项 SHA-256 仍一致，runner 仍为 195 项且无多余文件；源工作区 195 项门禁前后哈希变化 0。

证据：[scope-summary.json](group-rust-b16-20261227/scope-summary.json)、
[runner-before.json](group-rust-b16-20261227/runner-before.json)、
[candidate-hashes-before.json](group-rust-b16-20261227/candidate-hashes-before.json)、
[sync.json](group-rust-b16-20261227/sync.json)、
[sync-verification.json](group-rust-b16-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b16-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b16-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b16-20261227/sync-verification-after.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 194 项检查，超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,652 B |
| B16 新增模块（相对 scope-b15） | 4 个，最大 `native/tests/contracts/portable_snapshots.rs`，5,706 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（B15 遗留二进制） | 退出 0；195/195 行 `OK`；1,113 ms |
| release 编译后最终 `native-l0`（本轮重建二进制） | 退出 0；195/195 行 `OK`；1,046 ms |

B16 新增的 4 个模块：`native/tests/contracts/filtered_counts.rs` 4,663 B、`native/tests/contracts/live_search.rs` 3,822 B、`native/tests/contracts/portable_snapshots.rs` 5,706 B、`native/tests/contracts/switch_wal.rs` 4,724 B。

`native/src/bin/native-l0.rs` 本轮未变，编译前后 `native-l0.exe` 均为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。

证据：[native-size.json](group-rust-b16-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b16-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b16-20261227/native-l0-final.json)、
[native-l0-initial.stdout.log](group-rust-b16-20261227/logs/native-l0-initial.stdout.log)、
[native-l0-final.stdout.log](group-rust-b16-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译

使用项目既有 Windows x64 GNU Rust `1.100.1`、离线 Cargo 缓存、Zig C 编译器、`llvm-dlltool`、`rust-lld` 和 4 个构建任务；工作目录为 `D:\tmp\r275-l2-runner`。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；26,320 ms（增量，编译 25.44 s），无 `warning:` 或 `error:` |

工具链版本：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。

`r275-lab.exe` 为 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。

证据：[rust-build.json](group-rust-b16-20261227/rust-build.json)、
[rust-build.stderr.log](group-rust-b16-20261227/logs/rust-build.stderr.log)、
[binaries.json](group-rust-b16-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **964 项：961 通过 / 3 失败 / 0 ignored**；193,954 ms |

全量日志包含 26 个测试汇总（含 0 项 doc-test 汇总），汇总计数与 961 条命名通过行、3 条命名失败行一致。测试与构建日志无 `warning:`；`error:` 5 行与 3 条 panic 均来自三条失败用例。

- 上一批 B15 通过 920 项：**920/920**，B15 全量日志中的 920 个通过名称在当前日志中缺失 0。
- B16 新增/修订 44 项：**41/44**；`parity` 38/41、`storage` 3/3。
- 分模块：`switch_wal` 8/8、`portable_snapshots` 8/8、`live_search` 13/14、`filtered_counts` 8/10、`startup_switch` 8/8（含 B15 修订项）、`storage` 新增 3/3。
- `parity` 套件：**798/801**。
- 实测总数 964、`parity` 801 与 Astra 报告的预计一致。

证据：[rust-test.json](group-rust-b16-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b16-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b16-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b16-20261227/rust-results.json)、
[previous-tests-results.json](group-rust-b16-20261227/previous-tests-results.json)、
[b16-contracts-results.json](group-rust-b16-20261227/b16-contracts-results.json)、
[rust-diagnostics.json](group-rust-b16-20261227/rust-diagnostics.json)。

## 失败事实与复现采样

三条失败全部位于 `--test parity`，均落在 `tests\desktop_fixture\mod.rs:12:5`（`run()` 断言），消息均为 `Error: "意外显示 Studio 01"`：

| 用例 | 位置 | EA |
| --- | --- | --- |
| `contracts::filtered_counts::repeated_all_and_cancel_are_idempotent_with_overlapping_aliases` | `native/tests/contracts/filtered_counts.rs#L112` | EA-510-01 |
| `contracts::filtered_counts::replacing_scope_by_name_does_not_select_the_alias_peer` | `native/tests/contracts/filtered_counts.rs#L163` | EA-510-02 |
| `contracts::live_search::date_sort_keeps_only_matching_owners_and_uses_name_for_ties` | `native/tests/contracts/live_search.rs#L126` | EA-669 |

复跑结果：

- `contracts::filtered_counts::` 模块：退出 101，8 passed / 2 failed（3,166 ms），失败用例相同。
- `contracts::live_search::` 模块：退出 101，13 passed / 1 failed（3,099 ms），失败用例相同。
- 三条单例：各退出 101，0 passed / 1 failed（3,117 ms / 2,086 ms / 2,085 ms）。
- 连同全量，每条失败共 3 次执行，均确定性失败。
- `contracts::startup_switch::` 模块复跑：退出 0，8/8 通过（4,128 ms），确认 B15 修订项 `failed_sidecar_move_restores_already_moved_files` 通过。

隔离目录原始采样（`r275-lab.exe`，`D:\tmp\r275-b16-repro-1cf41c3a`，独立临时目录，`seed` + `artists()`/`shared()` SQL）：

| 步骤 | 事实 |
| --- | --- |
| 默认 seed 状态 | `artist_selection` 仅含画师 1（`Studio 01`） |
| 仅选中画师 1，`artists` → 搜索 `shared` → `visible=Studio 01|Artist 5|Artist 10` | 退出 0；`Studio 01` 位于 `Artist 5`、`Artist 10` 之上（顶栏单画师选中显示），不在按名排序的侧栏列表中 |
| 仅选中画师 1，同一序列加 `absent=Studio 01` | 退出 1；`Error: "意外显示 Studio 01"`（与三条失败一致） |
| 追加选中画师 2（变为两位选中）后同样搜索并 `absent=Studio 01` | 退出 0；`absent=Studio 01` 通过，描述变为 `artist=Studio 01,Artist 10` |

原始采样事实：失败断言 `absent=Studio 01` 与顶栏“仅选中一位画师时显示其名称”的既有显示在 seed 默认选中 `Studio 01` 时冲突；三条失败用例均未注入其他 `artist_selection`。根因与整改归属待 Astra 判断。

证据：[recheck.json](group-rust-b16-20261227/recheck.json)、
[repro-topbar.json](group-rust-b16-20261227/repro-topbar.json)、
[recheck-filtered-counts-module.stdout.log](group-rust-b16-20261227/logs/recheck-filtered-counts-module.stdout.log)、
[recheck-live-search-module.stdout.log](group-rust-b16-20261227/logs/recheck-live-search-module.stdout.log)、
[recheck-startup-switch-module.stdout.log](group-rust-b16-20261227/logs/recheck-startup-switch-module.stdout.log)、
[recheck-failed-1.stdout.log](group-rust-b16-20261227/logs/recheck-failed-1.stdout.log)、
[recheck-failed-2.stdout.log](group-rust-b16-20261227/logs/recheck-failed-2.stdout.log)、
[recheck-failed-3.stdout.log](group-rust-b16-20261227/logs/recheck-failed-3.stdout.log)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`；SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B16 scope 中的产品或测试文件；门禁后源工作区与 runner 的 195/195 项哈希仍全部一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁前后 `git status --short --branch` 一致（458 行）。
- 本轮改动仅新增证据目录 `artifacts/refactor/pure-rust-parity/group-rust-b16-20261227/` 与本报告。

边界证据：[prestate.json](group-rust-b16-20261227/prestate.json)、
[poststate.json](group-rust-b16-20261227/poststate.json)、
[candidate-hashes-before.json](group-rust-b16-20261227/candidate-hashes-before.json)、
[candidate-hashes-after-gate.json](group-rust-b16-20261227/candidate-hashes-after-gate.json)。

## 最终判定

**FAIL**。关键数据：固定 runner 增量同步 195 项（复制 9、不变 186），runner 最终 195 项，`extras/missing=0`、195/195 哈希一致；20,000 B 限制检查 194 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 195/195；Rust release 编译退出 0；Rust 全量测试退出 101，961/964 通过、3 失败、0 ignored；`parity` 798/801；上一批 B15 的 920 项 920/920 在列（含 B15 修订 `contracts::startup_switch::failed_sidecar_move_restores_already_moved_files` 已通过）；B16 新增/修订 44 项 41/44（`switch_wal` 8/8、`portable_snapshots` 8/8、`storage` 3/3、`live_search` 13/14、`filtered_counts` 8/10）；三项失败均为 `absent=Studio 01` 与顶栏单画师选中显示冲突的确定性复现（`Error: "意外显示 Studio 01"`）；生产库哈希与端口状态前后不变。
