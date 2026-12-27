# Group 纯 Rust 门禁事实报告（B23 修复后复跑）

2026-12-27 20:58:45–21:03:31 CST · Group（`group/group`） · HEAD `51451dd` 加当前未提交 B23 工作区 · Rust `1.100.1`

## 结论

**PASS。** Astra 修复 B23 的 3 项测试侧问题后，本轮按固定隔离目录 `D:\tmp\r275-l2-runner` 完成 scope-only 增量同步与 Rust-only 门禁：B23 scope 221/221 同步一致；20,000 B 文件限制超限 0；`native-l0` 初检与终检均为 221/221 PASS；Rust release 构建退出 0、无警告无错误；`cargo test --release` 退出 **0**，共 **1,358 项：1,358 通过 / 0 失败 / 0 ignored**，其中 `parity` **1,163 项：1,163 通过 / 0 失败**。B22 既有 1,237 项全部仍在通过名单中；B23 唯一测试 121/121 通过，EA 关联行 135/135 通过。此前失败的 3 个用例本轮全部通过。测试总数与 `parity` 数量均与 Astra 预期（1,358 / 1,163）一致，无缺失或多余测试。

本结论只覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。本轮未运行任何 Node 测试。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制，未清空任何 `target/` 缓存。`D:\tmp\r275-l2-runner\target` 门禁前后均为 2,115 文件、634,911,180 B，文件数与字节数完全一致。既有编译缓存 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target` 未清理，前后均为 6,225 文件，字节数由 3,092,987,013 B 变为 3,092,982,405 B（-4,608 B）。
- [scope-b23.txt](scope-b23.txt) 共 221 行、221 个唯一路径，重复 0，文件大小 8,418 B；SHA-256 为 `A6FAEFE5EA8E9D445D67983014CB76052CE1CA7DC16F38B2EDD1C5304ADB2545`。相对 `scope-b22.txt` 新增 5 项、移除 0；声明字节变化 4 项：`native/tests/contracts/inventory/operations.rs` 9,350 -> 9,372 B、`native/tests/contracts/inventory.rs` 7,185 -> 7,266 B、`native/tests/contracts/local_image.rs` 4,595 -> 4,606 B、`native/tests/interrupted/recovery.rs` 5,919 -> 6,042 B。
- B23 新增 5 项：`native/tests/contracts/inventory/archives.rs`（4,733 B）、`authorization.rs`（3,711 B）、`browsing.rs`（9,102 B）、`controls.rs`（9,132 B）、`original_files.rs`（6,719 B）。
- 同步前逐文件比对 SHA-256，源工作区与 runner 仅 3 项不同：`native/tests/contracts/inventory/archives.rs` 4,579 -> 4,733 B、`native/tests/contracts/inventory/controls.rs` 9,100 -> 9,132 B、`native/tests/interrupted/recovery.rs` 5,919 -> 6,042 B。按清单增量同步复制 3 项、保持不变 218 项、源缺失 0。
- runner `native/` 同步前 221 个文件，同步后及门禁后均 221 个文件；221 项清单文件 `missing=0`、`hashMismatches=0`、`extras=0`。门禁后源工作区与 runner 的 221/221 项 SHA-256 仍一致，源工作区 221 项门禁前后哈希变化 0（`candidateChangedSinceBefore=[]`）。

证据：[scope-summary.json](group-rust-b23-rerun-20261227/scope-summary.json)、
[cache-before.json](group-rust-b23-rerun-20261227/cache-before.json)、
[prestate.json](group-rust-b23-rerun-20261227/prestate.json)、
[candidate-hashes-before.json](group-rust-b23-rerun-20261227/candidate-hashes-before.json)、
[runner-before.json](group-rust-b23-rerun-20261227/runner-before.json)、
[sync.json](group-rust-b23-rerun-20261227/sync.json)、
[sync-verification.json](group-rust-b23-rerun-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b23-rerun-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b23-rerun-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b23-rerun-20261227/sync-verification-after.json)、
[cache-after.json](group-rust-b23-rerun-20261227/cache-after.json)、
[cache-comparison.json](group-rust-b23-rerun-20261227/cache-comparison.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 文件大小扫描 | 221 项检查，其中非豁免 220 项、豁免 1 项；超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,652 B |
| B23 新增模块（相对 scope-b22） | 5 个，最大 `native/tests/contracts/inventory/controls.rs`，9,132 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（同步后、release 编译前） | 退出 0；221/221 行 `OK`；非 `OK` 行 0；1,100 ms |
| release 编译与全量测试后最终 `native-l0` | 退出 0；221/221 行 `OK`；非 `OK` 行 0；1,046 ms |

两次 `native-l0` 的 stderr 均为空；stdout 均包含 `native/Cargo.lock 104558 OK` 及 221 条清单结果。

证据：[native-size.json](group-rust-b23-rerun-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b23-rerun-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b23-rerun-20261227/native-l0-final.json)、
[logs/native-l0-initial.stdout.log](group-rust-b23-rerun-20261227/logs/native-l0-initial.stdout.log)、
[logs/native-l0-final.stdout.log](group-rust-b23-rerun-20261227/logs/native-l0-final.stdout.log)。

## Rust release 构建

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 2,094 ms；警告 0，错误 0 |

工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`，`rustc 1.100.1 (20ddd0171 2026-11-25)`。工作目录为 `D:\tmp\r275-l2-runner`，使用既有 `tmp\pure-rust-parity-target` 缓存与离线依赖。

产物：

- `r275-lab.exe`：41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`。
- `native-l0.exe`：1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。

证据：[rust-build.json](group-rust-b23-rerun-20261227/rust-build.json)、
[rust-build-diagnostics.json](group-rust-b23-rerun-20261227/rust-build-diagnostics.json)、
[binaries.json](group-rust-b23-rerun-20261227/binaries.json)、
[logs/rust-build.stdout.log](group-rust-b23-rerun-20261227/logs/rust-build.stdout.log)、
[logs/rust-build.stderr.log](group-rust-b23-rerun-20261227/logs/rust-build.stderr.log)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 0 | **1,358 项：1,358 通过 / 0 失败 / 0 ignored**；237,519 ms |

`parity` 套件：**1,163 项：1,163 通过 / 0 失败 / 0 ignored**。全量日志包含 26 个测试汇总（含 3 个 0 项单元测试汇总与 1 个 0 项 doc-test 汇总），汇总计数与 1,358 条命名通过行、0 条命名失败行一致。

| 套件 | 通过 | 失败 | ignored | 秒 |
| --- | ---: | ---: | ---: | ---: |
| `src/lib.rs` | 0 | 0 | 0 | 0 |
| `src/bin/native-l0.rs` | 0 | 0 | 0 | 0 |
| `src/main.rs` | 0 | 0 | 0 | 0 |
| `tests/authorization.rs` | 3 | 0 | 0 | 0.21 |
| `tests/combined.rs` | 4 | 0 | 0 | 1.36 |
| `tests/crawl.rs` | 10 | 0 | 0 | 4.46 |
| `tests/crawl_catalog.rs` | 6 | 0 | 0 | 7.29 |
| `tests/desktop.rs` | 6 | 0 | 0 | 1.56 |
| `tests/download.rs` | 75 | 0 | 0 | 11.00 |
| `tests/gallery.rs` | 15 | 0 | 0 | 3.18 |
| `tests/gate.rs` | 1 | 0 | 0 | 0.10 |
| `tests/latency.rs` | 1 | 0 | 0 | 18.64 |
| `tests/login.rs` | 3 | 0 | 0 | 3.38 |
| `tests/matrix.rs` | 9 | 0 | 0 | 0.99 |
| `tests/pairs_pixels.rs` | 3 | 0 | 0 | 0.51 |
| `tests/pairs_round.rs` | 8 | 0 | 0 | 3.10 |
| `tests/parity.rs` | 1,163 | 0 | 0 | 134.77 |
| `tests/projection.rs` | 4 | 0 | 0 | 1.60 |
| `tests/review.rs` | 6 | 0 | 0 | 2.38 |
| `tests/review_misc.rs` | 11 | 0 | 0 | 2.82 |
| `tests/scale.rs` | 1 | 0 | 0 | 1.24 |
| `tests/static_formats.rs` | 2 | 0 | 0 | 2.24 |
| `tests/storage.rs` | 13 | 0 | 0 | 3.02 |
| `tests/storage_full.rs` | 5 | 0 | 0 | 4.08 |
| `tests/storage_package.rs` | 9 | 0 | 0 | 3.13 |
| `doc-tests/r275_lab` | 0 | 0 | 0 | 0 |

- B22 既有 1,237 项：**1,237/1,237** 仍在当前通过名单中，缺失 0；新增通过 121 项，新增失败 0。
- B23 唯一测试 121 项：**121/121** 通过、0 失败、0 缺失；135 条 EA 关联行 **135/135** 通过、0 失败。
- B23 分模块：`archives` 4 项、`authorization` 17 项、`browsing` 41 项、`controls` 46 项、`original_files` 13 项，均全部通过。
- 此前 3 个失败用例本轮均明确出现在通过名单中：`interrupted::recovery::short_response_is_retried_without_a_range_or_a_second_user_action`、`contracts::inventory::archives::snapshot_restores_links_tags_and_cluster_without_the_donor`、`contracts::inventory::controls::combined_inbox`。
- 全量运行诊断：0 warning、0 error、0 panic；release 构建诊断 0 warning / 0 error。

证据：[rust-test.json](group-rust-b23-rerun-20261227/rust-test.json)、
[logs/rust-test.stdout.log](group-rust-b23-rerun-20261227/logs/rust-test.stdout.log)、
[logs/rust-test.stderr.log](group-rust-b23-rerun-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b23-rerun-20261227/rust-results.json)、
[previous-tests-results.json](group-rust-b23-rerun-20261227/previous-tests-results.json)、
[b23-contracts-results.json](group-rust-b23-rerun-20261227/b23-contracts-results.json)、
[rust-diagnostics.json](group-rust-b23-rerun-20261227/rust-diagnostics.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后监听数均为 0。
- 本轮未修改 `native/`、产品或测试源码；门禁前后候选 221 项源哈希变化 0，源工作区与 runner 221/221 哈希一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 完全一致（436 行，差异 0）。
- 隔离目录仅做 scope 增量同步与 Rust 构建/测试；未清空或删除 `target/` 与 `tmp\pure-rust-parity-target`。
- 更新指定报告路径前，上轮报告已原样备份到 [previous-group-rust-b23-report.md](group-rust-b23-rerun-20261227/previous-group-rust-b23-report.md)，原 SHA-256 为 `7EF8A4E847E032A5E1FAE0CF40BC05296CBD3D8F7BF059BC65F986186481F4E5`。

边界证据：[prestate.json](group-rust-b23-rerun-20261227/prestate.json)、
[poststate.json](group-rust-b23-rerun-20261227/poststate.json)、
[cache-comparison.json](group-rust-b23-rerun-20261227/cache-comparison.json)、
[previous-report.json](group-rust-b23-rerun-20261227/previous-report.json)。

## 最终判定

**PASS。** 固定 runner 按 scope-b23 增量同步 221 项（复制 3、不变 218），runner `native/` 同步后与门禁后均为 221 项，`extras/missing/hashMismatches=0`，源工作区 221 项哈希未变；20,000 B 限制检查 220 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 221/221；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 0，**1,358/1,358 通过，0 失败，0 ignored**；`parity` **1,163/1,163**；B22 的 1,237 项全部保留，B23 唯一测试 121/121、EA 关联行 135/135；生产库哈希与端口状态前后不变；未跑 Node 测试、未提交未发布。

**PASS**：Rust 1,358/1,358 通过（parity 1,163/1,163），native-l0 221/221，20,000 B 超限 0，失败 0 项。
