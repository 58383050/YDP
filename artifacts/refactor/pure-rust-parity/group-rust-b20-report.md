# Group 纯 Rust 门禁事实报告（B20）

2026-12-27 · Group（`group/group`） · HEAD `c6f2074` 加当前未提交 B20 工作区 · Rust `1.100.1`

## 结论

**PASS。** 固定隔离目录复用、B20 scope-only 增量同步、20,000 B 文件限制、`native-l0` 209/209、Rust release 编译、Rust 全量测试均通过。Rust 全量测试退出 **0**，共 **1,126 项：1,126 通过 / 0 失败 / 0 ignored**，`parity` 套件 **931/931**，与 Astra 预期（1,126 项、parity 931）一致。

B19 已通过的 1,094 项 **1,094/1,094** 全部在列（缺失 0）。B20 映射的 32 项为 **32/32**（`contracts::hotkeys` 9、`contracts::hotkeys::preview` 10、`contracts::hotkeys::persisted` 13）。实测总数 1,126 = B19 的 1,094 + B20 新增 32，无额外或缺失用例。

本结论只覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。本轮未运行 Node 测试。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制，未清空任何 `target/` 缓存。既有编译缓存 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`（约 2,949 MB）复用未清理，`cargo build` 仅 0.88 s 增量完成。
- [scope-b20.txt](scope-b20.txt) 共 209 行、209 个唯一路径，重复 0；SHA-256 为 `EDD9CE798F8A66D2C9079617DBCF2B1AD7B9836E7AB1B04330C381DCAB4D970B`。相对 scope-b19 新增 3 个测试文件（`hotkeys.rs`、`hotkeys/persisted.rs`、`hotkeys/preview.rs`），移除 0，`contracts/mod.rs` 仅新增 `mod hotkeys;` 注册。
- 按清单逐文件比较 SHA-256 后增量同步：复制 4 项、保持不变 205 项、源缺失 0。
- 复制的 4 项：`native/tests/contracts/hotkeys.rs`、`native/tests/contracts/hotkeys/persisted.rs`、`native/tests/contracts/hotkeys/preview.rs`、`native/tests/contracts/mod.rs`。
- runner 同步前 `native/` 为 206 个文件（与 B19 终态一致，无 `native/target` 残留，本轮无需迁移）；同步后为 209 个文件，其中 209 项清单文件 `missing=0`、`hashMismatches=0`、`extras=0`。
- 门禁后源工作区与 runner 的 209/209 项 SHA-256 仍一致，源工作区 209 项门禁前后哈希变化 0。

证据：[scope-summary.json](group-rust-b20-20261227/scope-summary.json)、
[prestate.json](group-rust-b20-20261227/prestate.json)、
[candidate-hashes-before.json](group-rust-b20-20261227/candidate-hashes-before.json)、
[runner-before.json](group-rust-b20-20261227/runner-before.json)、
[sync.json](group-rust-b20-20261227/sync.json)、
[sync-verification.json](group-rust-b20-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b20-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b20-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b20-20261227/sync-verification-after.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 208 项检查，超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,652 B |
| B20 新增模块（相对 scope-b19） | 3 个，最大 `native/tests/contracts/hotkeys/persisted.rs`，5,256 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（B19 遗留二进制，同步后） | 退出 0；209/209 行 `OK`；1,118 ms |
| release 编译后最终 `native-l0` | 退出 0；209/209 行 `OK`；1,045 ms |

B20 新增的 3 个模块：`native/tests/contracts/hotkeys.rs` 3,607 B、`native/tests/contracts/hotkeys/preview.rs` 3,774 B、`native/tests/contracts/hotkeys/persisted.rs` 5,256 B。

证据：[native-size.json](group-rust-b20-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b20-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b20-20261227/native-l0-final.json)、
[native-l0-initial.stdout.log](group-rust-b20-20261227/logs/native-l0-initial.stdout.log)、
[native-l0-final.stdout.log](group-rust-b20-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 增量 1,074 ms，无 warning / error |

工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。`r275-lab.exe` 为 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`（与 B19 一致）。

证据：[rust-build.json](group-rust-b20-20261227/rust-build.json)、
[rust-build.stderr.log](group-rust-b20-20261227/logs/rust-build.stderr.log)、
[binaries.json](group-rust-b20-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 0 | **1,126 项：1,126 通过 / 0 失败 / 0 ignored**；204,992 ms |

全量日志包含 26 个测试汇总（含 3 个 0 项单元测试汇总与 1 个 0 项 doc-test 汇总），汇总计数与 1,126 条命名通过行、0 条命名失败行一致。测试日志无 `warning:`、无 `error:`、无 panic。

分套件通过数：`tests/parity.rs` 931（全部 `contracts::*`）、`tests/download.rs` 75、`tests/gallery.rs` 15、`tests/storage.rs` 13、`tests/review_misc.rs` 11、`tests/crawl.rs` 10、`tests/matrix.rs` 9、`tests/storage_package.rs` 9、`tests/pairs_round.rs` 8、`tests/crawl_catalog.rs` 6、`tests/desktop.rs` 6、`tests/review.rs` 6、`tests/storage_full.rs` 5、`tests/combined.rs` 4、`tests/projection.rs` 4、`tests/authorization.rs` 3、`tests/login.rs` 3、`tests/pairs_pixels.rs` 3、`tests/static_formats.rs` 2、`tests/gate.rs` 1、`tests/latency.rs` 1、`tests/scale.rs` 1、`src/lib.rs` 0、`src/bin/native-l0.rs` 0、`src/main.rs` 0、`doc-tests/r275_lab` 0。

- B19 已通过 1,094 项：**1,094/1,094** 在当前通过名单中，缺失 0。
- B20 映射 32 项：**32/32**（`contracts::hotkeys` 9/9、`contracts::hotkeys::preview` 10/10、`contracts::hotkeys::persisted` 13/13）。
- `parity` 全套件：**931/931**（B19 的 899 + B20 新增 32）。
- 实测总数 1,126、`parity` 931，与 Astra 报告预期一致；当前通过名单较 B19 恰好多出 B20 的 32 项。

证据：[rust-test.json](group-rust-b20-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b20-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b20-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b20-20261227/rust-results.json)、
[previous-tests-results.json](group-rust-b20-20261227/previous-tests-results.json)、
[b20-contracts-results.json](group-rust-b20-20261227/b20-contracts-results.json)、
[rust-diagnostics.json](group-rust-b20-20261227/rust-diagnostics.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B20 scope 中的产品或测试文件；门禁后源工作区与 runner 的 209/209 项哈希仍全部一致，源工作区 209 项哈希变化 0。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 一致（427 行，差异 0）。
- 隔离目录仅做一项变更：按清单增量同步 4 个测试文件（3 个新增 + `contracts/mod.rs` 注册）；未删除或迁移 runner 内任何缓存目录。
- 本轮改动仅新增证据目录 `artifacts/refactor/pure-rust-parity/group-rust-b20-20261227/`、本报告，并在当前台账 B20 下追加 Group 结果。

边界证据：[prestate.json](group-rust-b20-20261227/prestate.json)、
[poststate.json](group-rust-b20-20261227/poststate.json)、
[candidate-hashes-before.json](group-rust-b20-20261227/candidate-hashes-before.json)、
[candidate-hashes-after-gate.json](group-rust-b20-20261227/candidate-hashes-after-gate.json)。

## 最终判定

**PASS。** 关键数据：固定 runner 按 scope-b20 增量同步 209 项（复制 4、不变 205），runner `native/` 最终 209 项，`extras/missing=0`、209/209 哈希一致；20,000 B 限制检查 208 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 209/209；Rust release 编译退出 0；Rust 全量测试退出 0，**1,126/1,126 通过，0 失败，0 ignored**；`parity` 931/931；B19 的 1,094 项 1,094/1,094 在列；B20 映射 32 项 32/32（hotkeys 9、preview 10、persisted 13）；生产库哈希与端口状态前后不变；未跑 Node 测试、未提交未发布。

**PASS**：Rust 1,126/1,126 通过（parity 931/931），B20 契约 32/32，native-l0 209/209，20,000 B 超限 0，失败项 0。
