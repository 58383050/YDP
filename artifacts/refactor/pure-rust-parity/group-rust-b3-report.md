# Group 纯 Rust 门禁事实报告（B3）

2026-12-27 · Group（`group/group`） · HEAD `ece8050d138dd064947734b706724ebc38dd54c0` + 当前未提交 pure-rust parity B3 工作区 · Rust `1.100.1`

## 结论

**FAIL。** 固定隔离目录增量同步、20,000 B 文件限制、`native-l0` 129/129、Rust release 编译及生产边界检查均通过；Rust 全量测试为 **242/245 通过、3 失败、0 ignored**。3 个失败均为 B3 新增契约，在 `parity` 单线程复跑及各自精确单测中稳定复现，未满足全量 Rust 测试门禁。

B2 的两条审核失败已修复并通过，新增的相近编号回归也通过：

| 用例 | 全量 | 精确单测 |
| --- | --- | --- |
| `contracts::reviews::opening_evidence_and_deferring_preserves_the_exact_issue_until_confirmation` | ok | ok（1/1） |
| `contracts::reviews::rejecting_one_conflict_does_not_decide_a_different_record` | ok | ok（1/1） |
| `contracts::decisions::distinct_subjects_have_separate_evidence_and_expansion_state` | ok | ok（1/1） |

当前阻断项（3 条，全量、`parity` 单线程、精确单测均稳定失败）：

```text
contracts::feed::recovery_cuts_off_earlier_failures_and_finished_tasks_do_not_reopen
contracts::feed::repeated_failures_choose_the_newest_target_per_artist_and_cause
contracts::reader::escape_in_page_editor_discards_draft_without_leaving_fullscreen
```

## 隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- 仅按 [scope-b3.txt](scope-b3.txt) 增量同步 129 项：复制 8 项、保持不变 121 项。
- 复制项为 5 个新增模块（`native/tests/archive/mod.rs`、`contracts/decisions.rs`、`contracts/feed.rs`、`contracts/reader.rs`、`contracts/reminders.rs`）与 3 个更新文件（`native/src/gallery/notices.rs`、`native/tests/contracts/mod.rs`、`native/tests/download.rs`）。
- 同步后 runner `native/` 正好 129 项，`extras=0`、`missing=0`，129 项源/runner SHA-256 全部一致。
- 门禁前后源工作区与 runner 的 129 项哈希均未变化；源/runner 一致项仍为 129/129。
- 编译 target、临时目录均位于固定 runner：
  `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target` 与
  `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`。

证据：[sync.json](group-rust-b3-20261227/sync.json)、
[candidate-hashes-before.json](group-rust-b3-20261227/candidate-hashes-before.json)、
[candidate-hashes.json](group-rust-b3-20261227/candidate-hashes.json)、
[poststate.json](group-rust-b3-20261227/poststate.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，且 `native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 128 项检查，超限 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,621 B |
| `native-l0.exe scope-b3.txt` | 退出 0；129/129 行均为 `OK`；1,048 ms |

证据：[native-size.json](group-rust-b3-20261227/native-size.json)、
[rust-native-l0.stdout.log](group-rust-b3-20261227/logs/rust-native-l0.stdout.log)。

## Rust release 编译与全量测试

工具链为项目既有 Windows x64 GNU Rust `1.100.1`，离线、锁定依赖、4 个构建任务，目标目录为固定 runner 内的隔离 target。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；24,301 ms；`r275-lab.exe` 41,656,320 B |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **245 项：242 通过 / 3 失败 / 0 ignored**；97,854 ms |

全量测试包含 26 个测试汇总（含 0 项的 doc-test 汇总）。`parity` 套件为 **102 项：99 通过 / 3 失败**；其余套件无失败。修复后的两条 review 用例与新增 decisions 用例在 `rust-test.stdout.log` 中均明确记录为 `... ok`。

`r275-lab.exe` SHA-256：
`35BD3B8384AD31C0C9D0EB739C5F2B3F8D037EFE34677AA1887A0003C4D26B3D`。
`native-l0.exe` SHA-256：
`4591BDCDBE639A70B6874C7A472C0D6DB4E58D0CFEDF73D38FC76B1A5D0CC78F`。

证据：[rust-results.json](group-rust-b3-20261227/rust-results.json)、
[rust-build.stderr.log](group-rust-b3-20261227/logs/rust-build.stderr.log)、
[rust-test.stdout.log](group-rust-b3-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b3-20261227/logs/rust-test.stderr.log)。

## 失败稳定性复核

使用同一固定 runner、release target 顺序复跑：

| 复跑 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test ... --test parity -- --test-threads=1 --nocapture` | 101 | 99 通过 / 3 失败；111,067 ms |
| 精确复跑 `contracts::reviews::opening_evidence_...` | 0 | 1/1 通过 |
| 精确复跑 `contracts::reviews::rejecting_one_conflict_...` | 0 | 1/1 通过 |
| 精确复跑 `contracts::decisions::distinct_subjects_...` | 0 | 1/1 通过 |
| 精确复跑 `contracts::feed::recovery_cuts_off_earlier_failures_...` | 101 | 0/1 通过，稳定失败 |
| 精确复跑 `contracts::feed::repeated_failures_choose_the_newest_...` | 101 | 0/1 通过，稳定失败 |
| 精确复跑 `contracts::reader::escape_in_page_editor_...` | 101 | 0/1 通过，稳定失败 |

失败原文：

```text
contracts::feed::recovery_cuts_off_earlier_failures_and_finished_tasks_do_not_reopen
  panicked at tests\contracts\feed.rs:65:5:
  assertion `left == right` failed
    left: Null
   right: "save"

contracts::feed::repeated_failures_choose_the_newest_target_per_artist_and_cause
  panicked at tests\contracts\feed.rs:44:14:
  called `Option::unwrap()` on a `None` value

contracts::reader::escape_in_page_editor_discards_draft_without_leaving_fullscreen
  panicked at tests\contracts\mod.rs:52:9:
  ["fullscreen", "next", "click=162,25", "select-all", "paste=4", "back", "visible=2"]
  expected "panel=None fullscreen=true" in ... panel=None fullscreen=false visible=18 visited=0
```

三个失败均与 B2 的 `source_conflict · 22` 无关，B2 两条失败已转绿。3 个失败用例属于 B3 新增的 feed / reader 契约，不是并行偶发（串行与精确单测一致复现）。

证据：[rust-recheck.json](group-rust-b3-20261227/rust-recheck.json)、
[rust-parity-serial.stdout.log](group-rust-b3-20261227/logs/rust-parity-serial.stdout.log)、
[rust-parity-serial.stderr.log](group-rust-b3-20261227/logs/rust-parity-serial.stderr.log)、
[rust-review-opening-single.stdout.log](group-rust-b3-20261227/logs/rust-review-opening-single.stdout.log)、
[rust-review-rejecting-single.stdout.log](group-rust-b3-20261227/logs/rust-review-rejecting-single.stdout.log)、
[rust-decisions-distinct-single.stdout.log](group-rust-b3-20261227/logs/rust-decisions-distinct-single.stdout.log)、
[rust-feed-recovery-single.stderr.log](group-rust-b3-20261227/logs/rust-feed-recovery-single.stderr.log)、
[rust-feed-repeated-single.stderr.log](group-rust-b3-20261227/logs/rust-feed-repeated-single.stderr.log)、
[rust-reader-escape-single.stderr.log](group-rust-b3-20261227/logs/rust-reader-escape-single.stderr.log)。

## 生产边界

- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- `.data/r275.db` 门禁前后元数据一致：8,773,267,456 B，mtime
  `2026-12-26T08:08:23.138Z`；本轮未打开或写入生产库。
- 本轮未运行 Node 测试，符合 B3 纯 Rust 门禁范围。
- 未清理、暂存或提交并行工作区中的其他改动。

边界证据：[prestate.json](group-rust-b3-20261227/prestate.json)、
[poststate.json](group-rust-b3-20261227/poststate.json)。

## 最终判定

**FAIL**。关键数据：固定 runner 增量同步 129/129（复制 8、不变 121）；20,000 B 限制超限 0，最大 19,621 B；`native-l0` 129/129；Rust release 编译通过；Rust 全量测试 242/245（`parity` 99/102），3 个 B3 新增用例（feed 2、reader 1）在单线程与精确复跑中稳定失败；B2 两条原失败与新增相近编号用例均已通过。
