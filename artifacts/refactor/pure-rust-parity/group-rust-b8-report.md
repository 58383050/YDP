# Group 纯 Rust 门禁事实报告（B8）

2026-12-27 · Group（`group/group`） · HEAD `849396d` 加当前未提交 B8 工作区 · Rust `1.100.1`

## 结论

**FAIL。** 固定隔离目录复用、B8 scope-only 增量同步、20,000 B 文件限制、`native-l0` 158/158、Rust release 编译均通过；Rust 全量测试退出 **101**，结果为 **571 项：568 通过 / 3 失败 / 0 ignored**。3 个失败全部位于 B8 新增的 `contracts::watermark`，因此 B8 新增 62 条契约为 **59/62**；其余 509 条既有 Rust 测试全部通过，`parity` 套件为 **413/416**。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- 按 [scope-b8.txt](scope-b8.txt) 逐文件比较 SHA-256 后增量同步：158 项中复制 14 项、保持不变 144 项。
- runner `native/` 同步前 152 项，同步后 158 项；`extras=0`、`missing=0`。
- 同步后 158 项源工作区与 runner SHA-256 全部一致；门禁后复核仍为 158/158 一致，`mismatches=0`。
- 编译 target 与临时目录继续位于固定 runner：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target` 与 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`。

复制项：

- 产品文件 8 项：`native/src/download/files.rs`、`native/src/filters.rs`、`native/src/gallery.rs`、`native/src/gallery/manage/filters.rs`、`native/src/gallery/replay.rs`、`native/src/sample.rs`、`native/src/sample/boundary.rs`、`native/src/sample/new_site.rs`。
- 测试文件 6 项：`native/tests/contracts/clipboard.rs`、`native/tests/contracts/closure.rs`、`native/tests/contracts/dpy.rs`、`native/tests/contracts/local_image.rs`、`native/tests/contracts/mod.rs`、`native/tests/contracts/watermark.rs`。

证据：[prestate.json](group-rust-b8-20261227/prestate.json)、
[candidate-hashes-before.json](group-rust-b8-20261227/candidate-hashes-before.json)、
[candidate-hashes.json](group-rust-b8-20261227/candidate-hashes.json)、
[sync.json](group-rust-b8-20261227/sync.json)、
[candidate-hashes-after-gate.json](group-rust-b8-20261227/candidate-hashes-after-gate.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 157 项检查，超限 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,635 B |
| 首次 `native-l0` | 退出 0；158/158 行 `OK`；1,082 ms |
| release 编译后最终 `native-l0` | 退出 0；158/158 行 `OK`；1,112 ms |

最终 `native-l0.exe` 为 1,549,824 B，SHA-256
`405D5CB2F83D24D40E356066E442333E01ADFA0750523729A68443F40D987CD6`。

证据：[native-size.json](group-rust-b8-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b8-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b8-20261227/native-l0-final.json)、
[native-l0-final.stdout.log](group-rust-b8-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译与全量测试

工具链为项目既有 Windows x64 GNU Rust `1.100.1`，离线、锁定依赖、4 个构建任务；命令工作目录均为 `D:\tmp\r275-l2-runner`。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；50,449 ms |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **571 项：568 通过 / 3 失败 / 0 ignored**；185,601 ms |
| `cargo test --release --locked --manifest-path native/Cargo.toml --test parity contracts::watermark -- --nocapture` | 101 | 复跑同一模块：3 通过 / 3 失败 |

全量测试包含 26 个测试汇总（含 0 项的 doc-test 汇总）。`parity` 套件为 **416 项：413 通过 / 3 失败**。B8 新增 62 条契约均在全量日志中出现，无漏跑：

| 模块 | 结果 |
| --- | ---: |
| `contracts::clipboard` | 7/7 |
| `contracts::closure` | 15/15 |
| `contracts::dpy` | 21/21 |
| `contracts::local_image` | 13/13 |
| `contracts::watermark` | 3/6 |

失败用例：

- `contracts::watermark::a_third_batch_remains_visible_after_out_of_order_confirmations`
- `contracts::watermark::an_older_reader_finishing_last_cannot_move_the_watermark_backwards`
- `contracts::watermark::concurrent_acknowledgements_of_the_same_snapshot_are_idempotent`

三条均在 `tests\desktop_fixture\mod.rs:12:5` 报 `WouldBlock`，stderr 随后出现 `replay input closed`。单独运行 `contracts::watermark` 模块时三条稳定复现，另外三条通过；原始全量运行仍按失败记录。

`r275-lab.exe` 为 41,701,376 B，SHA-256
`72C46F1769349B992390D1B150BB6216AE00A0A113F0434D2352B04FC96F3317`。

证据：[rust-build.json](group-rust-b8-20261227/rust-build.json)、
[rust-test.json](group-rust-b8-20261227/rust-test.json)、
[rust-test-watermark.json](group-rust-b8-20261227/rust-test-watermark.json)、
[rust-results.json](group-rust-b8-20261227/rust-results.json)、
[rust-build.stderr.log](group-rust-b8-20261227/logs/rust-build.stderr.log)、
[rust-test.stdout.log](group-rust-b8-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b8-20261227/logs/rust-test.stderr.log)、
[rust-test-watermark.stderr.log](group-rust-b8-20261227/logs/rust-test-watermark.stderr.log)、
[binaries.json](group-rust-b8-20261227/binaries.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`；SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B8 scope 中的产品或测试文件；门禁后源工作区与 runner 的 158 项哈希仍全部一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动。

边界证据：[prestate.json](group-rust-b8-20261227/prestate.json)、
[poststate.json](group-rust-b8-20261227/poststate.json)。

## 剩余事项

- **阻塞**：B8 新增 `contracts::watermark` 3 条契约失败，纯 Rust 门禁未通过。
- 下一步应由 Astra Medium 根据原始日志定位并整改该组契约或其夹具；整改后需重新派 Group 执行完整纯 Rust 门禁。
- 未完成产品验收、全量矩阵审计或发布，不得将本报告解释为发布结论。

## 最终判定

**FAIL**。关键数据：固定 runner 增量同步 158 项（复制 14、不变 144），runner 最终 158 项、extras/missing 均为 0、158/158 哈希一致；20,000 B 限制检查 157 项、超限 0、最大 19,635 B；`native-l0` 158/158；Rust release 编译退出 0；Rust 全量测试 571 项中 568 通过、3 失败、0 ignored；`parity` 413/416；B8 新增契约 59/62，失败集中于 `contracts::watermark`；生产库哈希与端口状态前后不变。
