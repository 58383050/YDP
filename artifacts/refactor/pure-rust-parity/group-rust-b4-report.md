# Group 纯 Rust 门禁事实报告（B4）

2026-12-27 · Group（`group/group`） · HEAD `ece8050d138dd064947734b706724ebc38dd54c0` + 当前未提交 pure-rust parity B4 工作区 · Rust `1.100.1`

## 结论

**PASS。** 固定隔离目录复用、B4 scope-only 增量同步、20,000 B 文件限制、`native-l0` 134/134、Rust release 编译及 Rust 全量测试均通过。Rust 全量测试为 **305/305 通过、0 失败、0 ignored**；`parity` 套件为 **162/162 通过**，B3 的 3 条原失败用例均已转绿。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- 仅按 [scope-b4.txt](scope-b4.txt) 增量同步 134 项：复制 12 项、保持不变 122 项。
- 复制项为 5 个 B4 新增契约文件（`diagnostics.rs`、`focus.rs`、`links.rs`、`similarity.rs`、`sources.rs`）、2 个更新的契约文件（`feed.rs`、`mod.rs`）及 5 个更新的产品文件（`gallery.rs`、`gallery/navigation.rs`、`gallery/replay.rs`、`review/feed.rs`、`sample.rs`）。
- 同步后 runner `native/` 正好 134 项，`extras=0`、`missing=0`；134 项源/runner SHA-256 全部一致。
- 门禁后源工作区与 runner 的 134 项哈希均未变化，源/runner 一致项仍为 134/134，`mismatches=0`。
- 编译 target 与临时目录位于固定 runner：
  `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target` 与
  `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`。

证据：[sync.json](group-rust-b4-20261227/sync.json)、
[sync.log](group-rust-b4-20261227/sync.log)、
[candidate-hashes-before.json](group-rust-b4-20261227/candidate-hashes-before.json)、
[candidate-hashes.json](group-rust-b4-20261227/candidate-hashes.json)、
[poststate.json](group-rust-b4-20261227/poststate.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 133 项检查，超限 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,621 B |
| `native-l0.exe scope-b4.txt` | 退出 0；134/134 行均为 `OK`；1,047 ms |

证据：[native-size.json](group-rust-b4-20261227/native-size.json)、
[rust-native-l0.stdout.log](group-rust-b4-20261227/logs/rust-native-l0.stdout.log)。

## Rust release 编译与全量测试

工具链为项目既有 Windows x64 GNU Rust `1.100.1`，离线、锁定依赖、4 个构建任务，目标目录为固定 runner 内的隔离 target。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；50,563 ms；`r275-lab.exe` 41,660,416 B |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 0 | **305 项：305 通过 / 0 失败 / 0 ignored**；158,356 ms |

全量测试包含 26 个测试汇总（含 0 项的 doc-test 汇总）。`parity` 套件为 **162 项：162 通过 / 0 失败**；其余套件无失败。B4 新增的 5 个契约模块合计 **60/60 通过**：

| 模块 | 结果 |
| --- | ---: |
| `contracts::diagnostics` | 8/8 |
| `contracts::focus` | 15/15 |
| `contracts::links` | 9/9 |
| `contracts::similarity` | 13/13 |
| `contracts::sources` | 15/15 |

B3 的 3 条原失败用例在本次全量运行中均明确记录为 `... ok`：

| 用例 | 全量结果 |
| --- | --- |
| `contracts::feed::recovery_cuts_off_earlier_failures_and_finished_tasks_do_not_reopen` | ok |
| `contracts::feed::repeated_failures_choose_the_newest_target_per_artist_and_cause` | ok |
| `contracts::reader::escape_in_page_editor_discards_draft_without_leaving_fullscreen` | ok |

`r275-lab.exe` SHA-256：
`EC602D17F933FE65C47F623BC06891EAC224260FE65C0CEEB587630B08615FA1`。
`native-l0.exe` SHA-256：
`382A9A04C482A5AF34D7AA53AC65EBF9F247D69AC712C49519C4F92E6A42DA1A`。

证据：[rust-results.json](group-rust-b4-20261227/rust-results.json)、
[rust-build.stderr.log](group-rust-b4-20261227/logs/rust-build.stderr.log)、
[rust-test.stdout.log](group-rust-b4-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b4-20261227/logs/rust-test.stderr.log)、
[gate.log](group-rust-b4-20261227/gate.log)。

## 生产边界与工作区保护

- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- `.data/r275.db` 门禁前后元数据一致：8,773,267,456 B，mtime
  `2026-12-26T08:08:23.138Z`；本轮未打开或写入生产库。
- 本轮未运行 Node 测试；仅使用 Node 机械脚本完成 scope-only 同步和哈希/边界复核。
- 未清理、暂存或提交并行工作区中的其他改动。

边界证据：[prestate.json](group-rust-b4-20261227/prestate.json)、
[poststate.json](group-rust-b4-20261227/poststate.json)、
[post-verify.log](group-rust-b4-20261227/post-verify.log)。

## 最终判定

**PASS**。关键数据：固定 runner 增量同步 134/134（复制 12、不变 122，extras/missing 均为 0）；20,000 B 限制超限 0（最大 19,621 B）；`native-l0` 134/134；Rust release 编译通过；Rust 全量测试 305/305（`parity` 162/162），B3 三条原失败用例与 B4 新增 60 条契约全部通过。
