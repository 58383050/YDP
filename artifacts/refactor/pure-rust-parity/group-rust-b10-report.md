# Group 纯 Rust 门禁事实报告（B10）

2026-12-27 · Group（`group/group`） · HEAD `849396d` 加当前未提交 B10 工作区 · Rust `1.100.1`

## 结论

**PASS。** 固定隔离目录复用、B10 scope-only 增量同步、20,000 B 文件限制、`native-l0` 164/164、Rust release 编译及全量 Rust 测试均通过。全量测试退出码为 **0**，共 **655 项：655 通过 / 0 失败 / 0 ignored**；`parity` 套件 **500/500**。B10 新增的 40 条契约均出现在实测日志中并通过，B9 的 6 条失败契约全部修复并通过。

本结论仅覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- 按 [scope-b10.txt](scope-b10.txt) 逐文件比较 SHA-256 后增量同步：164 项中复制 5 项、保持不变 159 项。
- runner 同步前 162 项，缺少 `native/tests/contracts/page_input.rs`、`native/tests/contracts/paging.rs`，无额外文件。
- 复制项：`native/tests/contracts/columns.rs`、`native/tests/contracts/layout.rs`、`native/tests/contracts/mod.rs`、`native/tests/contracts/page_input.rs`、`native/tests/contracts/paging.rs`。
- 同步后 runner `native/` 为 164 项；`missing=0`、`extras=0`、`hashMismatches=0`。
- 门禁后再次核对：runner 仍为 164 项，`missing=0`、`extras=0`，源工作区与 runner 的 164/164 项 SHA-256 一致。
- 编译 target 与临时目录继续位于固定 runner：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`、`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`。
- scope SHA-256：`D0B9F04D38709656B7C75291E6F0F872C9AC2ACDB046DEA3FEEBE476492E8C40`。

证据：[prestate.json](group-rust-b10-20261227/prestate.json)、
[runner-before.json](group-rust-b10-20261227/runner-before.json)、
[candidate-hashes-before.json](group-rust-b10-20261227/candidate-hashes-before.json)、
[sync.json](group-rust-b10-20261227/sync.json)、
[candidate-hashes-after-gate.json](group-rust-b10-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b10-20261227/runner-after.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 163 项检查，超限 0 |
| 清单字节数一致性 | 164/164，一致 |
| 最大非豁免文件 | `native/tests/download.rs`，19,635 B |
| 首次 `native-l0` | 退出 0；164/164 行 `OK`；109 ms |
| release 编译后最终 `native-l0` | 退出 0；164/164 行 `OK`；120 ms |

最终 `native-l0.exe` 为 1,549,824 B，SHA-256
`405D5CB2F83D24D40E356066E442333E01ADFA0750523729A68443F40D987CD6`。

证据：[native-size.json](group-rust-b10-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b10-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b10-20261227/native-l0-final.json)、
[native-l0-final.stdout.log](group-rust-b10-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译

使用项目既有 Windows x64 GNU Rust `1.100.1`、离线 Cargo 缓存、Zig C 编译器、`llvm-dlltool`、`rust-lld` 和 4 个构建任务；工作目录为 `D:\tmp\r275-l2-runner`。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；26,238 ms |

工具链版本：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。

`r275-lab.exe` 为 41,700,864 B，SHA-256
`60C0104BE085CC25CDF163CFA5504706A406F2A205E207414E777133B47B401A`。

证据：[rust-build.json](group-rust-b10-20261227/rust-build.json)、
[rust-build.stdout.log](group-rust-b10-20261227/logs/rust-build.stdout.log)、
[rust-build.stderr.log](group-rust-b10-20261227/logs/rust-build.stderr.log)、
[binaries.json](group-rust-b10-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 0 | **655 项：655 通过 / 0 失败 / 0 ignored**；146,312 ms |

全量日志包含 26 个测试汇总（含 0 项 doc-test 汇总），汇总计数与 655 条命名测试完全一致。

- `parity` 套件：**500/500**。
- B10 新增契约：清单 40 条，日志实际出现 40 条，通过 **40/40**。
- B9 失败修正项：清单 6 条，日志实际出现 6 条，通过 **6/6**；其中 `columns` 2 条、`layout` 4 条。
- 相关模块最终结果：`contracts::paging` **15/15**、`contracts::page_input` **15/15**、`contracts::columns` **13/13**、`contracts::layout` **20/20**。

证据：[rust-test.json](group-rust-b10-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b10-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b10-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b10-20261227/rust-results.json)、
[contracts.csv](astra-b10/contracts.csv)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`；SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B10 scope 中的产品或测试文件；门禁后源工作区与 runner 的 164/164 项哈希仍全部一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动。

边界证据：[prestate.json](group-rust-b10-20261227/prestate.json)、
[poststate.json](group-rust-b10-20261227/poststate.json)、
[candidate-hashes-after-gate.json](group-rust-b10-20261227/candidate-hashes-after-gate.json)。

## 剩余事项

- 本轮纯 Rust B10 门禁无失败项。
- 未执行 Node、浏览器、L2/L3、有效矩阵审计或发布验收；这些项目不在本轮授权范围内。

## 最终判定

**PASS**。关键数据：固定 runner 增量同步 164 项（复制 5、不变 159），runner 最终 164 项，`extras/missing=0`、164/164 哈希一致；20,000 B 限制检查 163 项、超限 0、最大 19,635 B；`native-l0` 164/164；Rust release 编译退出 0；Rust 全量测试 655 项中 655 通过、0 失败、0 ignored；`parity` 500/500；B10 新增契约 40/40；B9 修复项 6/6；生产库哈希与端口状态前后不变。
