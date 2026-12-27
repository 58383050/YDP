# Group 纯 Rust 门禁事实报告（B2）

2026-12-27 · Group（`group/group`） · HEAD `ece8050d138dd064947734b706724ebc38dd54c0` + 当前未提交 pure-rust parity B2 工作区 · Rust `1.100.1`

## 结论

**FAIL。** 固定隔离目录增量同步、20,000 B 文件限制、`native-l0` 124/124、Rust release 编译及生产边界检查均通过；Rust 全量测试为 **193/195 通过、2 失败、0 ignored**。两个失败用例在 `parity` 单线程复跑及各自精确单测中均稳定复现，未满足全量 Rust 测试门禁。

用户点名的
`contracts::notices::active_similarity_is_important_and_unchecking_does_not_cancel_the_round`
已包含在本次 195 项中，并在全量运行中通过。当前阻断项是另外两个 review 契约：

```text
contracts::reviews::opening_evidence_and_deferring_preserves_the_exact_issue_until_confirmation
contracts::reviews::rejecting_one_conflict_does_not_decide_a_different_record
Error: "没有可见控件 source_conflict · 22"
```

## 隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- 仅按 [scope-b2.txt](scope-b2.txt) 增量同步 124 项：复制 16 项、保持不变 108 项。
- 同步后 runner `native/` 正好 124 项，`extras=0`、`missing=0`，124 项源/runner SHA-256 全部一致。
- 门禁前后源工作区与 runner 的 124 项哈希均未变化；源/runner 一致项仍为 124/124。
- 编译 target、临时目录均位于固定 runner：
  `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target` 与
  `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`。

证据：[sync.json](group-rust-b2-20261227/sync.json)、
[candidate-hashes-before.json](group-rust-b2-20261227/candidate-hashes-before.json)、
[candidate-hashes.json](group-rust-b2-20261227/candidate-hashes.json)、
[poststate.json](group-rust-b2-20261227/poststate.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，且 `native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 123 项检查，超限 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,608 B |
| `native-l0.exe scope-b2.txt` | 退出 0；124/124 行均为 `OK`；1,052 ms |

证据：[native-size.json](group-rust-b2-20261227/native-size.json)、
[rust-native-l0.stdout.log](group-rust-b2-20261227/logs/rust-native-l0.stdout.log)。

## Rust release 编译与全量测试

工具链为项目既有 Windows x64 GNU Rust `1.100.1`，离线、锁定依赖、4 个构建任务，目标目录为固定 runner 内的隔离 target。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；26,295 ms；`r275-lab.exe` 41,657,856 B |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **195 项：193 通过 / 2 失败 / 0 ignored**；118,143 ms |

全量测试包含 26 个测试汇总（含 0 项的 doc-test 汇总）。`parity` 套件为 **63 项：61 通过 / 2 失败**；其余套件无失败。用户点名的相似度通知用例在 `rust-test.stdout.log` 中明确记录为 `... ok`。

`r275-lab.exe` SHA-256：
`1AB2A1B5327D887E62553488614B5C90087CF65F33A044B1191EE605BFA1C23B`。
`native-l0.exe` SHA-256：
`4591BDCDBE639A70B6874C7A472C0D6DB4E58D0CFEDF73D38FC76B1A5D0CC78F`。

证据：[rust-results.json](group-rust-b2-20261227/rust-results.json)、
[rust-build.stderr.log](group-rust-b2-20261227/logs/rust-build.stderr.log)、
[rust-test.stdout.log](group-rust-b2-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b2-20261227/logs/rust-test.stderr.log)。

## 失败稳定性复核

两个失败用例均使用同一固定 runner、release target 顺序复跑：

| 复跑 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test ... --test parity -- --test-threads=1 --nocapture` | 101 | 61 通过 / 2 失败；78.59 s |
| 精确复跑 `opening_evidence_and_deferring_preserves_the_exact_issue_until_confirmation` | 101 | 稳定失败 |
| 精确复跑 `rejecting_one_conflict_does_not_decide_a_different_record` | 101 | 稳定失败 |

三个失败日志均报同一可见性错误：
`Error: "没有可见控件 source_conflict · 22"`。因此这两项不是默认并发造成的偶发冲突。

证据：[rust-recheck.json](group-rust-b2-20261227/rust-recheck.json)、
[rust-parity-serial.stdout.log](group-rust-b2-20261227/logs/rust-parity-serial.stdout.log)、
[rust-parity-serial.stderr.log](group-rust-b2-20261227/logs/rust-parity-serial.stderr.log)、
[rust-review-opening-single.stderr.log](group-rust-b2-20261227/logs/rust-review-opening-single.stderr.log)、
[rust-review-rejecting-single.stderr.log](group-rust-b2-20261227/logs/rust-review-rejecting-single.stderr.log)。

## 生产边界

- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- `.data/r275.db` 门禁前后元数据一致：8,773,267,456 B，mtime
  `2026-12-26T08:08:23.138Z`；本轮未打开或写入生产库。
- 本轮未运行 Node 全量测试，符合 B2 纯 Rust 门禁范围。
- 未清理、暂存或提交并行工作区中的其他改动。

边界证据：[prestate.json](group-rust-b2-20261227/prestate.json)、
[poststate.json](group-rust-b2-20261227/poststate.json)。

## 最终判定

**FAIL**。关键数据：固定 runner 增量同步 124/124；20,000 B 限制超限 0，最大 19,608 B；`native-l0` 124/124；Rust release 编译通过；Rust 全量测试 193/195，两个 review 用例在单线程与精确复跑中稳定失败。
