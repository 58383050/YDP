# Group 纯 Rust 门禁事实报告（B21）

2026-12-27 · Group（`group/group`） · HEAD `8a9840f` 加当前未提交 B21 工作区 · Rust `1.100.1`

## 结论

**PASS。** 固定隔离目录复用、B21 scope-only 增量同步、20,000 B 文件限制、`native-l0` 212/212、Rust release 编译、Rust 全量测试均通过。Rust 全量测试退出 **0**，共 **1,147 项：1,147 通过 / 0 失败 / 0 ignored**，`parity` 套件 **952/952**，与 Astra 预期（1,147 项、parity 952）一致。

B20 已通过的 1,126 项 **1,126/1,126** 全部在列（缺失 0）。B21 映射的 21 项为 **21/21**（`contracts::dimensions::measurements` 9、`contracts::dimensions::combined` 8、`contracts::dimensions::reflow` 4）。实测总数 1,147 = B20 的 1,126 + B21 新增 21，无额外或缺失用例。

本结论只覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。本轮未运行 Node 测试。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制，未清空任何 `target/` 缓存。既有编译缓存 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`（6,225 文件、约 2,949.3 MB）复用未清理；`D:\tmp\r275-l2-runner\target`（2,115 文件、约 605.5 MB）门禁前后文件数与字节数一致，未删除或迁移。
- [scope-b21.txt](scope-b21.txt) 共 212 行、212 个唯一路径，重复 0；SHA-256 为 `8E586A2C573CA0F1375F442B2BA0445BBC248D2F78566991A7407DEC552D92F2`。相对 scope-b20 新增 3 个测试文件（`dimensions/combined.rs`、`dimensions/measurements.rs`、`dimensions/reflow.rs`），移除 0；修改 2 个文件（`dimensions.rs` 注册模块、`dimensions/editor.rs` 开放既有编辑辅助函数）。
- 按清单逐文件比较 SHA-256 后增量同步：复制 5 项、保持不变 207 项、源缺失 0。
- 复制的 5 项：`native/tests/contracts/dimensions.rs`、`native/tests/contracts/dimensions/combined.rs`、`native/tests/contracts/dimensions/editor.rs`、`native/tests/contracts/dimensions/measurements.rs`、`native/tests/contracts/dimensions/reflow.rs`。
- runner 同步前 `native/` 为 209 个文件（与 B20 终态一致）；同步后为 212 个文件，其中 212 项清单文件 `missing=0`、`hashMismatches=0`、`extras=0`。
- 门禁后源工作区与 runner 的 212/212 项 SHA-256 仍一致，源工作区 212 项门禁前后哈希变化 0。

证据：[scope-summary.json](group-rust-b21-20261227/scope-summary.json)、
[prestate.json](group-rust-b21-20261227/prestate.json)、
[candidate-hashes-before.json](group-rust-b21-20261227/candidate-hashes-before.json)、
[runner-before.json](group-rust-b21-20261227/runner-before.json)、
[sync.json](group-rust-b21-20261227/sync.json)、
[sync-verification.json](group-rust-b21-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b21-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b21-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b21-20261227/sync-verification-after.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 211 项检查，超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,652 B |
| B21 新增模块（相对 scope-b20） | 3 个，最大 `native/tests/contracts/dimensions/measurements.rs`，3,934 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（B20 遗留二进制，同步后） | 退出 0；212/212 行 `OK`；1,113 ms |
| release 编译后最终 `native-l0` | 退出 0；212/212 行 `OK`；1,038 ms |

B21 新增的 3 个模块：`native/tests/contracts/dimensions/combined.rs` 2,994 B、`native/tests/contracts/dimensions/measurements.rs` 3,934 B、`native/tests/contracts/dimensions/reflow.rs` 2,838 B。

证据：[native-size.json](group-rust-b21-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b21-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b21-20261227/native-l0-final.json)、
[native-l0-initial.stdout.log](group-rust-b21-20261227/logs/native-l0-initial.stdout.log)、
[native-l0-final.stdout.log](group-rust-b21-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 增量 2,091 ms（cargo 报 `Finished release profile in 1.06s`），无 warning / error |

工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。`r275-lab.exe` 为 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`（与 B20 一致；本轮产品源码未变，release 二进制未重编）。

证据：[rust-build.json](group-rust-b21-20261227/rust-build.json)、
[rust-build.stderr.log](group-rust-b21-20261227/logs/rust-build.stderr.log)、
[binaries.json](group-rust-b21-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 0 | **1,147 项：1,147 通过 / 0 失败 / 0 ignored**；222,132 ms（其中测试目标重编译 19.36 s） |

全量日志包含 26 个测试汇总（含 3 个 0 项单元测试汇总与 1 个 0 项 doc-test 汇总），汇总计数与 1,147 条命名通过行、0 条命名失败行一致。测试日志无 `warning:`、无 `error:`、无 panic。

分套件通过数：`tests/parity.rs` 952、`tests/download.rs` 75、`tests/gallery.rs` 15、`tests/storage.rs` 13、`tests/review_misc.rs` 11、`tests/crawl.rs` 10、`tests/matrix.rs` 9、`tests/storage_package.rs` 9、`tests/pairs_round.rs` 8、`tests/crawl_catalog.rs` 6、`tests/desktop.rs` 6、`tests/review.rs` 6、`tests/storage_full.rs` 5、`tests/combined.rs` 4、`tests/projection.rs` 4、`tests/authorization.rs` 3、`tests/login.rs` 3、`tests/pairs_pixels.rs` 3、`tests/static_formats.rs` 2、`tests/gate.rs` 1、`tests/latency.rs` 1、`tests/scale.rs` 1、`src/lib.rs` 0、`src/bin/native-l0.rs` 0、`src/main.rs` 0、`doc-tests/r275_lab` 0。

- B20 已通过 1,126 项：**1,126/1,126** 在当前通过名单中，缺失 0。
- B21 映射 21 项：**21/21**（`contracts::dimensions::measurements` 9/9、`contracts::dimensions::combined` 8/8、`contracts::dimensions::reflow` 4/4）。
- `parity` 全套件：**952/952**（B20 的 931 + B21 新增 21）。
- 实测总数 1,147、`parity` 952，与 Astra 报告预期一致；当前通过名单较 B20 恰好多出 B21 的 21 项，无移除。

证据：[rust-test.json](group-rust-b21-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b21-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b21-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b21-20261227/rust-results.json)、
[previous-tests-results.json](group-rust-b21-20261227/previous-tests-results.json)、
[b21-contracts-results.json](group-rust-b21-20261227/b21-contracts-results.json)、
[rust-diagnostics.json](group-rust-b21-20261227/rust-diagnostics.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B21 scope 中的产品或测试文件；门禁后源工作区与 runner 的 212/212 项哈希仍全部一致，源工作区 212 项哈希变化 0。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 一致（429 行，差异 0）。
- 隔离目录仅做一项变更：按清单增量同步 5 个测试文件（3 个新增 + 2 个修改）；未删除或迁移 runner 内任何缓存目录（`target/` 与 `tmp\pure-rust-parity-target` 均保留）。
- 本轮改动仅新增证据目录 `artifacts/refactor/pure-rust-parity/group-rust-b21-20261227/`、本报告，并在当前台账 B21 下追加 Group 结果。

边界证据：[prestate.json](group-rust-b21-20261227/prestate.json)、
[poststate.json](group-rust-b21-20261227/poststate.json)、
[candidate-hashes-before.json](group-rust-b21-20261227/candidate-hashes-before.json)、
[candidate-hashes-after-gate.json](group-rust-b21-20261227/candidate-hashes-after-gate.json)。

## 最终判定

**PASS。** 关键数据：固定 runner 按 scope-b21 增量同步 212 项（复制 5、不变 207），runner `native/` 最终 212 项，`extras/missing=0`、212/212 哈希一致；20,000 B 限制检查 211 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 212/212；Rust release 编译退出 0；Rust 全量测试退出 0，**1,147/1,147 通过，0 失败，0 ignored**；`parity` 952/952；B20 的 1,126 项 1,126/1,126 在列；B21 映射 21 项 21/21（measurements 9、combined 8、reflow 4）；生产库哈希与端口状态前后不变；未跑 Node 测试、未提交未发布。

**PASS**：Rust 1,147/1,147 通过（parity 952/952），B21 契约 21/21，native-l0 212/212，20,000 B 超限 0，失败项 0。