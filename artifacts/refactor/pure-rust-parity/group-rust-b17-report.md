# Group 纯 Rust 门禁事实报告（B17）

2026-12-27 · Group（`group/group`） · HEAD `6858892` 加当前未提交 B17 工作区 · Rust `1.100.1`

## 结论

**FAIL。** 固定隔离目录复用、B17 scope-only 增量同步、20,000 B 文件限制、`native-l0` 198/198、Rust release 编译均通过；Rust 全量测试退出 **101**，共 **1,009 项：1,008 通过 / 1 失败 / 0 ignored**。唯一失败为 B17 新增契约 `contracts::range_selection::returning_to_the_top_restores_counts_including_a_distant_owner`（EA-506-03），全量、模块、单例（2 次）均确定性复现，错误为 `Error: "没有可见控件 Batch 005"`。

`parity` 套件 **845/846**；上一批 B16 通过 961 项 **961/961** 全部在列（0 缺失），B16 原失败 3 项 **3/3 已通过**；B17 新增/修订 48 项 **47/48**（修订 3 项 3/3，新增 45 项 44/45）。

本结论只覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。本轮未运行 Node 测试。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- [scope-b17.txt](scope-b17.txt) 共 198 行、198 个唯一路径，重复 0；SHA-256 为 `57AD90086456AC414AE0E39DDA7694F141F72C585A761DE126BC33D6C7C136E2`。
- 按清单逐文件比较 SHA-256 后增量同步：复制 6 项、保持不变 192 项、源缺失 0。
- 复制的 6 项：`native/tests/contracts/filtered_counts.rs`、`native/tests/contracts/live_search.rs`、`native/tests/contracts/mod.rs`、`native/tests/contracts/post_owners.rs`、`native/tests/contracts/range_selection.rs`、`native/tests/contracts/scope_changes.rs`。
- runner 同步前有 195 个 `native` 文件（B16 状态）；同步后为 198 个，`missing=0`、`extras=0`、`hashMismatches=0`。
- 门禁后源工作区与 runner 的 198/198 项 SHA-256 仍一致，runner 仍为 198 项且无多余文件；源工作区 198 项门禁前后哈希变化 0。

证据：[scope-summary.json](group-rust-b17-20261227/scope-summary.json)、
[runner-before.json](group-rust-b17-20261227/runner-before.json)、
[candidate-hashes-before.json](group-rust-b17-20261227/candidate-hashes-before.json)、
[sync.json](group-rust-b17-20261227/sync.json)、
[sync-verification.json](group-rust-b17-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b17-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b17-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b17-20261227/sync-verification-after.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 197 项检查，超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,652 B |
| B17 新增模块（相对 scope-b16） | 3 个，最大 `native/tests/contracts/range_selection.rs`，6,521 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（B16 遗留二进制） | 退出 0；198/198 行 `OK`；1,114 ms |
| release 编译后最终 `native-l0` | 退出 0；198/198 行 `OK`；1,053 ms |

B17 新增的 3 个模块：`native/tests/contracts/range_selection.rs` 6,521 B、`native/tests/contracts/scope_changes.rs` 5,991 B、`native/tests/contracts/post_owners.rs` 5,102 B。本轮修订的 `native/tests/contracts/filtered_counts.rs` 5,339 B、`native/tests/contracts/live_search.rs` 3,855 B、`native/tests/contracts/mod.rs` 2,215 B 均在限内。

`native-l0.exe` 本轮未重建：首次与终检均为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`，与 B16 一致。

证据：[native-size.json](group-rust-b17-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b17-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b17-20261227/native-l0-final.json)、
[native-l0-initial.stdout.log](group-rust-b17-20261227/logs/native-l0-initial.stdout.log)、
[native-l0-final.stdout.log](group-rust-b17-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译

使用项目既有 Windows x64 GNU Rust `1.100.1`、离线 Cargo 缓存、Zig C 编译器、`llvm-dlltool`、`rust-lld` 和 4 个构建任务；工作目录为 `D:\tmp\r275-l2-runner`。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；1,083 ms（增量，`Finished release profile in 0.88s`），无 `warning:` 或 `error:` |

工具链版本：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。

本轮只变更测试目标，两个 release 二进制与 B16 字节一致：`r275-lab.exe` 为 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。

证据：[rust-build.json](group-rust-b17-20261227/rust-build.json)、
[rust-build.stderr.log](group-rust-b17-20261227/logs/rust-build.stderr.log)、
[binaries.json](group-rust-b17-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **1,009 项：1,008 通过 / 1 失败 / 0 ignored**；188,752 ms |

全量日志包含 26 个测试汇总（含 3 个 0 项汇总），汇总计数与 1,008 条命名通过行、1 条命名失败行一致。测试编译阶段 `Compiling r275-lab v0.1.0` + `Finished release profile in 16.23s`，日志无 `warning:`；`error:` 3 行与 1 条 panic 均来自唯一失败用例。

- 上一批 B16 通过 961 项：**961/961** 在当前通过名单中，缺失 0。
- B16 原失败 3 项：**3/3 已通过**（`filtered_counts` 2 项、`live_search` 1 项）。
- B17 新增/修订 48 项：**47/48**；修订 3/3，新增 44/45。
- 分模块：`range_selection` 16/17、`scope_changes` 12/12、`post_owners` 16/16、`filtered_counts` 10/10、`live_search` 14/14。
- `parity` 套件：**845/846**。
- 实测总数 1,009、`parity` 846，与 Astra 报告预期一致。

证据：[rust-test.json](group-rust-b17-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b17-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b17-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b17-20261227/rust-results.json)、
[previous-tests-results.json](group-rust-b17-20261227/previous-tests-results.json)、
[b17-contracts-results.json](group-rust-b17-20261227/b17-contracts-results.json)、
[rust-diagnostics.json](group-rust-b17-20261227/rust-diagnostics.json)。

## 失败事实与复现采样

唯一失败位于 `--test parity`，落在 `tests\desktop_fixture\mod.rs:12:5`（`run()` 断言），消息为 `Error: "没有可见控件 Batch 005"`：

| 用例 | 位置 | EA |
| --- | --- | --- |
| `contracts::range_selection::returning_to_the_top_restores_counts_including_a_distant_owner` | `native/tests/contracts/range_selection.rs#L206` | EA-506-03 |

复跑结果：

- `contracts::range_selection::` 模块：退出 101，**16 passed / 1 failed**（2.19 s），失败用例相同。
- 失败单例连续 2 次：均退出 101（0 passed / 1 failed），失败相同。
- 同轮复跑通过：`contracts::filtered_counts::` 10/10、`contracts::live_search::` 14/14、`contracts::scope_changes::` 12/12、`contracts::post_owners::` 16/16。

用例在 `label=用户名` 后依次执行 `hover=200,450`、`scroll=-850`、`absent=Batch 005`（通过）、`scroll=1200`、`visible=Batch 005`（失败）。隔离目录原始采样（`r275-lab.exe headless`，独立临时目录 `D:\tmp\r275-b17-repro-3`，`seed` + 与用例一致的 SQL 注入）逐行探测可见画师行：

| 状态 | 可见行区间 |
| --- | --- |
| 基线（`paste=Batch`、`label=用户名` 后） | Batch 005 .. Batch 017 |
| `scroll=-850` 后 | Batch 011 .. Batch 023（Batch 005 不可见，`absent=` 成立） |
| 再 `scroll=1200` 后 | Batch 009 .. Batch 022（**Batch 005 仍不可见**） |
| 再追加一次 `scroll=1200` 后 | Batch 005 .. Batch 017（回到顶部） |

代码观察（事实，不代作归因）：`native/src/gallery/replay.rs:304` 以 `ctx.input(|i| i.smooth_scroll_delta.y == 0.)` 作为帧收敛条件，而 egui 0.31.1 的 `ScrollArea` 在消费当帧 `smooth_scroll_delta` 后将其清零（`scroll_area.rs` 约 971-981 行），超过 8 点的滚轮增量仍留在 `unprocessed_scroll_delta` 中跨帧继续平滑；因此单次 `scroll=1200` 未把列表送回顶部，残余增量还延续到后续动作。参考 JS 测试 `tests/e2e/artist-panel/panel-shell.spec.js` 使用绝对 `el.scrollTop = 0`，而 Rust 回放的 `scroll=` 是相对滚轮增量。根因归属与整改方式留 Astra 判断。

证据：[recheck.json](group-rust-b17-20261227/recheck.json)、
[recheck-range-selection-module.stdout.log](group-rust-b17-20261227/logs/recheck-range-selection-module.stdout.log)、
[recheck-failed-1.stdout.log](group-rust-b17-20261227/logs/recheck-failed-1.stdout.log)、
[recheck-failed-2.stdout.log](group-rust-b17-20261227/logs/recheck-failed-2.stdout.log)、
[repro-scroll.json](group-rust-b17-20261227/repro-scroll.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`；SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B17 scope 中的产品或测试文件；门禁后源工作区与 runner 的 198/198 项哈希仍全部一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁前后 `git status --short --branch` 一致（466 行，差异 0）。
- 本轮改动仅新增证据目录 `artifacts/refactor/pure-rust-parity/group-rust-b17-20261227/` 与本报告。

边界证据：[prestate.json](group-rust-b17-20261227/prestate.json)、
[poststate.json](group-rust-b17-20261227/poststate.json)、
[candidate-hashes-before.json](group-rust-b17-20261227/candidate-hashes-before.json)、
[candidate-hashes-after-gate.json](group-rust-b17-20261227/candidate-hashes-after-gate.json)。

## 最终判定

**FAIL。** 关键数据：固定 runner 增量同步 198 项（复制 6、不变 192），runner 最终 198 项，`extras/missing=0`、198/198 哈希一致；20,000 B 限制检查 197 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 198/198；Rust release 编译退出 0；Rust 全量测试退出 101，**1,008/1,009 通过，1 失败，0 ignored**；`parity` 845/846；B16 的 961 项 961/961 在列且原 3 项失败已全部通过；B17 新增/修订 48 项 47/48（`range_selection` 16/17、`scope_changes` 12/12、`post_owners` 16/16、修订 3/3）；唯一失败为 `contracts::range_selection::returning_to_the_top_restores_counts_including_a_distant_owner`，`scroll=-850` 后单次 `scroll=1200` 仅回到 Batch 009..022，未回到顶部（Batch 005 不可见），需第二次 `scroll=1200`；生产库哈希与端口状态前后不变。
