# Group 纯 Rust 门禁事实报告（B22 复跑）

2026-12-27 · Group（`group/group`） · HEAD `7bb46f2` 加当前未提交 B22 工作区 · Rust `1.100.1`

## 结论

**PASS。** 固定隔离目录复用、B22 scope-only 增量同步、20,000 B 文件限制、`native-l0` 216/216、Rust release 编译与 Rust 全量测试全部通过；Rust 全量测试退出 **0**，共 **1,237 项：1,237 通过 / 0 失败 / 0 ignored**，`parity` 套件 **1,042/1,042**，与 Astra 预期（1,237 项、parity 1,042）一致。

首次 B22 报告中的 2 项失败均已修复并通过：

- `contracts::inventory::reading::album_sizes`：`ok`
- `contracts::inventory::sequential_return`：`ok`

B21 已通过的 1,147 项 **1,147/1,147** 仍在当前通过名单中（缺失 0）。B22 映射的 90 个唯一测试为 **90/90**；100 条 EA 关联行 **100/100** 通过。

本结论只覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。本轮未运行 Node 测试。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制，未清空任何 `target/` 缓存。`D:\tmp\r275-l2-runner\target` 门禁前后均为 2,115 文件、634,911,180 B，文件数与字节数一致。既有编译缓存 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target` 复用未清理，前后均为 6,225 文件，字节数由 3,092,746,051 B 变为 3,092,746,563 B（+512 B），文件数增量 0。
- [scope-b22.txt](scope-b22.txt) 共 216 行、216 个唯一路径，重复 0；SHA-256 为 `F0E9F3BB3964DDA2424D403FD2CB81C4228A7D8DC7109EF2A959CFC011330F9F`。相对 `scope-b21.txt` 新增 4 个测试文件、移除 0；声明字节变化 1 项：`native/tests/contracts/mod.rs` 2,264 -> 2,279 B。
- 新增 4 项：`native/tests/contracts/inventory.rs`（7,185 B）、`native/tests/contracts/inventory/operations.rs`（9,350 B）、`native/tests/contracts/inventory/ownership.rs`（14,647 B）、`native/tests/contracts/inventory/reading.rs`（11,814 B）。
- 相对首次 B22 尝试，本轮修复涉及 2 个文件：`native/tests/contracts/inventory.rs` 7,178 -> 7,185 B（SHA-256 `751ECF49E4A16E2FFB14C84A46BE1F69B5A39D8DE2F203840A10792CC296DF9F`）、`native/tests/contracts/inventory/reading.rs` 11,794 -> 11,814 B（SHA-256 `221BE94340CA33AC53E5A46DA86B8664885172A8E94F9D7BA2F4A60513949471`）。
- 按清单逐文件比较 SHA-256 后增量同步：复制 2 项、保持不变 214 项、源缺失 0。复制的 2 项为上述 `inventory.rs` 与 `inventory/reading.rs`。
- runner `native/` 同步前后均为 216 个文件；216 项清单文件 `missing=0`、`hashMismatches=0`、`extras=0`。
- 门禁后源工作区与 runner 的 216/216 项 SHA-256 仍一致，源工作区 216 项门禁前后哈希变化 0。
- 首次 B22 报告已原样留存于 [group-rust-b22-report-first-attempt.md](group-rust-b22-rerun-20261227/group-rust-b22-report-first-attempt.md)。

证据：[scope-summary.json](group-rust-b22-rerun-20261227/scope-summary.json)、
[cache-before.json](group-rust-b22-rerun-20261227/cache-before.json)、
[prestate.json](group-rust-b22-rerun-20261227/prestate.json)、
[candidate-hashes-before.json](group-rust-b22-rerun-20261227/candidate-hashes-before.json)、
[runner-before.json](group-rust-b22-rerun-20261227/runner-before.json)、
[sync.json](group-rust-b22-rerun-20261227/sync.json)、
[sync-verification.json](group-rust-b22-rerun-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b22-rerun-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b22-rerun-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b22-rerun-20261227/sync-verification-after.json)、
[cache-after.json](group-rust-b22-rerun-20261227/cache-after.json)、
[cache-comparison.json](group-rust-b22-rerun-20261227/cache-comparison.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 215 项检查，超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,652 B |
| B22 新增模块（相对 scope-b21） | 4 个，最大 `native/tests/contracts/inventory/ownership.rs`，14,647 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（同步后、release 编译前） | 退出 0；216/216 行 `OK`；1,109 ms |
| release 编译后最终 `native-l0` | 退出 0；216/216 行 `OK`；1,042 ms |

B22 新增的 4 个模块：`native/tests/contracts/inventory.rs` 7,185 B、`native/tests/contracts/inventory/operations.rs` 9,350 B、`native/tests/contracts/inventory/ownership.rs` 14,647 B、`native/tests/contracts/inventory/reading.rs` 11,814 B。`native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`（与首次 B22 / B21 一致；本轮产品源码未变，该二进制未重编）。

证据：[native-size.json](group-rust-b22-rerun-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b22-rerun-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b22-rerun-20261227/native-l0-final.json)、
[native-l0-initial.stdout.log](group-rust-b22-rerun-20261227/logs/native-l0-initial.stdout.log)、
[native-l0-final.stdout.log](group-rust-b22-rerun-20261227/logs/native-l0-final.stdout.log)。

## Rust release 构建

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 增量 2,097 ms，无 warning / error |

工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。`r275-lab.exe` 为 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。

证据：[rust-build.json](group-rust-b22-rerun-20261227/rust-build.json)、
[rust-build.stdout.log](group-rust-b22-rerun-20261227/logs/rust-build.stdout.log)、
[rust-build.stderr.log](group-rust-b22-rerun-20261227/logs/rust-build.stderr.log)、
[rust-build-diagnostics.json](group-rust-b22-rerun-20261227/rust-build-diagnostics.json)、
[binaries.json](group-rust-b22-rerun-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 0 | **1,237 项：1,237 通过 / 0 失败 / 0 ignored**；227,180 ms |

全量日志包含 26 个测试汇总（含 3 个 0 项单元测试汇总与 1 个 0 项 doc-test 汇总），汇总计数与 1,237 条命名通过行、0 条命名失败行一致。

| 套件 | 通过 | 失败 | ignored | 秒 |
| --- | ---: | ---: | ---: | ---: |
| `src/lib.rs` | 0 | 0 | 0 | 0 |
| `src/bin/native-l0.rs` | 0 | 0 | 0 | 0 |
| `src/main.rs` | 0 | 0 | 0 | 0 |
| `tests/authorization.rs` | 3 | 0 | 0 | 0.22 |
| `tests/combined.rs` | 4 | 0 | 0 | 1.4 |
| `tests/crawl.rs` | 10 | 0 | 0 | 4.54 |
| `tests/crawl_catalog.rs` | 6 | 0 | 0 | 7.17 |
| `tests/desktop.rs` | 6 | 0 | 0 | 1.56 |
| `tests/download.rs` | 75 | 0 | 0 | 11.12 |
| `tests/gallery.rs` | 15 | 0 | 0 | 3.23 |
| `tests/gate.rs` | 1 | 0 | 0 | 0.1 |
| `tests/latency.rs` | 1 | 0 | 0 | 18.91 |
| `tests/login.rs` | 3 | 0 | 0 | 3.47 |
| `tests/matrix.rs` | 9 | 0 | 0 | 0.96 |
| `tests/pairs_pixels.rs` | 3 | 0 | 0 | 0.48 |
| `tests/pairs_round.rs` | 8 | 0 | 0 | 3.44 |
| `tests/parity.rs` | 1,042 | 0 | 0 | 125.24 |
| `tests/projection.rs` | 4 | 0 | 0 | 1.58 |
| `tests/review.rs` | 6 | 0 | 0 | 2.48 |
| `tests/review_misc.rs` | 11 | 0 | 0 | 2.96 |
| `tests/scale.rs` | 1 | 0 | 0 | 1.34 |
| `tests/static_formats.rs` | 2 | 0 | 0 | 2.27 |
| `tests/storage.rs` | 13 | 0 | 0 | 3 |
| `tests/storage_full.rs` | 5 | 0 | 0 | 4.03 |
| `tests/storage_package.rs` | 9 | 0 | 0 | 3.04 |
| `doc-tests/r275_lab` | 0 | 0 | 0 | 0 |

- B21 已通过 1,147 项：**1,147/1,147** 在当前通过名单中，缺失 0。
- B22 唯一测试 90 项：**90/90** 通过、0 失败、0 缺失；100 条 EA 关联行 **100/100** 通过。
- `parity` 全套件：**1,042/1,042**（B21 的 952 + B22 新增 90）。
- 全量运行诊断：0 warning、0 error、0 panic；编译诊断 0 warning / 0 error。
- 首次 B22 的 2 项失败均已转为通过：`contracts::inventory::reading::album_sizes`、`contracts::inventory::sequential_return`。

证据：[rust-test.json](group-rust-b22-rerun-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b22-rerun-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b22-rerun-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b22-rerun-20261227/rust-results.json)、
[previous-tests-results.json](group-rust-b22-rerun-20261227/previous-tests-results.json)、
[b22-contracts-results.json](group-rust-b22-rerun-20261227/b22-contracts-results.json)、
[rust-diagnostics.json](group-rust-b22-rerun-20261227/rust-diagnostics.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B22 scope 中的产品或测试文件；门禁后源工作区与 runner 的 216/216 项哈希仍全部一致，源工作区 216 项哈希变化 0。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 一致（430 行，差异 0）。
- 隔离目录仅做一项变更：按清单增量同步 2 个测试文件；未删除或迁移 runner 内任何缓存目录（`target/` 与 `tmp\pure-rust-parity-target` 均保留）。

边界证据：[prestate.json](group-rust-b22-rerun-20261227/prestate.json)、
[poststate.json](group-rust-b22-rerun-20261227/poststate.json)、
[candidate-hashes-before.json](group-rust-b22-rerun-20261227/candidate-hashes-before.json)、
[candidate-hashes-after-gate.json](group-rust-b22-rerun-20261227/candidate-hashes-after-gate.json)、
[cache-comparison.json](group-rust-b22-rerun-20261227/cache-comparison.json)。

## 最终判定

**PASS。** 关键数据：固定 runner 按 scope-b22 增量同步 216 项（复制 2、不变 214），runner `native/` 最终 216 项，`extras/missing=0`、216/216 哈希一致；20,000 B 限制检查 215 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 216/216；Rust release 编译退出 0；Rust 全量测试退出 0，**1,237/1,237 通过，0 失败，0 ignored**；`parity` 1,042/1,042；B21 的 1,147 项 1,147/1,147 在列；B22 唯一测试 90/90、EA 关联行 100/100；生产库哈希与端口状态前后不变；未跑 Node 测试、未提交未发布。

**PASS**：Rust 1,237/1,237 通过（parity 1,042/1,042），native-l0 216/216，20,000 B 超限 0，失败 0 项。
