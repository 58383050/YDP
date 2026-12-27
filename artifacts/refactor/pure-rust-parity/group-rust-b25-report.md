# Group 纯 Rust 门禁事实报告（B25）

2026-12-27 21:59:08–22:05:22 CST · Group（`group/group`） · HEAD `0115bd2` 加当前未提交 B25 工作区 · Rust `1.100.1`

## 结论

**PASS（Rust-only 门禁）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b25.txt` 增量同步 231 项（复制 6、不变 225），同步后与门禁后 runner `native/` 均为 231 项，`missing/extras/hashMismatches=0`，源工作区 231 项候选哈希前后变化 0；20,000 B 文件大小门禁检查 230 个非豁免文件，超限 0，最大 19,652 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **231/231 PASS**；Rust release 构建退出 0 且 0 warning / 0 error；全量 Rust 测试退出 0，**1,573/1,573 通过，0 失败，0 ignored**，其中 `parity` **1,360/1,360**、`review_misc` **29/29**；B24 基线 1,468 项全部保留，B25 新增 105 项全部通过，B25 契约 105 个唯一测试 / 114 条 EA 关联全部通过。生产库哈希与端口状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b25.txt`（231 项，去重后 231，SHA-256 `02B775365FCEBC5195950C08ED7500B5174D2D7EDE9E4A599D7945E3109F2F32`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；目标目录既有 `D:\tmp\r275-l2-runner\target\` 未清空、未删除
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试

## 增量同步与哈希校验

- 按 `scope-b25.txt` 逐项比对源工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 复制 6 项：修改 3 项 `native/tests/contracts/catalog.rs`、`native/tests/contracts/inventory.rs`、`native/tests/contracts/inventory/operations.rs`；新增 3 项 `native/tests/contracts/catalog/observation.rs`、`native/tests/contracts/inventory/inspection.rs`、`native/tests/contracts/inventory/separation.rs`
  - 不变 225 项
  - 缺失源文件 0
- 相对 `scope-b24.txt`：新增 3、修改 3、删除 0
- 同步后校验：runner `native/` 文件数 231；missing 0、extras 0、hashMismatches 0
- 门禁后再次校验：runner `native/` 文件数 231；missing 0、extras 0、hashMismatches 0
- 源工作区 231 项候选文件在门禁前后 SHA-256 变化 0
- 未向 runner 复制清单外文件；未清理 runner 中既有 `target/` 或 `tmp/pure-rust-parity-target`

证据：[sync.json](group-rust-b25-20261227/sync.json)、[sync-verification.json](group-rust-b25-20261227/sync-verification.json)、[sync-verification-after.json](group-rust-b25-20261227/sync-verification-after.json)、[scope-summary.json](group-rust-b25-20261227/scope-summary.json)、[runner-before.json](group-rust-b25-20261227/runner-before.json)、[runner-after.json](group-rust-b25-20261227/runner-after.json)、[candidate-hashes-before.json](group-rust-b25-20261227/candidate-hashes-before.json)、[candidate-hashes-after-gate.json](group-rust-b25-20261227/candidate-hashes-after-gate.json)。

## 文件大小门禁（<= 20,000 B）

- 限制：20,000 B；沿用 `native-l0` 既有规则豁免 `native/Cargo.lock`
- 检查文件：231 项（非豁免 230 项，豁免 1 项）
- 超限：0
- 清单声明字节数与实际字节数不一致：0
- 最大非豁免文件：`native/tests/download.rs`，19,652 B
- B25 新增 3 个测试模块全部在限制内：`native/tests/contracts/inventory/separation.rs` 9,502 B、`native/tests/contracts/catalog/observation.rs` 8,071 B、`native/tests/contracts/inventory/inspection.rs` 4,766 B
- B25 修改 3 个测试文件全部在限制内：`native/tests/contracts/catalog.rs` 10,129 B、`native/tests/contracts/inventory/operations.rs` 9,383 B、`native/tests/contracts/inventory.rs` 7,688 B

证据：[native-size.json](group-rust-b25-20261227/native-size.json)。

## native-l0 检查

- 初检（release 构建前，runner 内执行）：退出码 0，231 行 `OK`，0 行非 `OK`，耗时 1,115 ms
- 终检（release 构建后，runner 内执行）：退出码 0，231 行 `OK`，0 行非 `OK`，耗时 1,045 ms
- 两次结果均符合预期 **231/231 PASS**
- `native-l0.exe`：1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`

证据：[native-l0-initial.json](group-rust-b25-20261227/native-l0-initial.json)、[native-l0-final.json](group-rust-b25-20261227/native-l0-final.json)、[logs/native-l0-initial.stdout.log](group-rust-b25-20261227/logs/native-l0-initial.stdout.log)、[logs/native-l0-final.stdout.log](group-rust-b25-20261227/logs/native-l0-final.stdout.log)。

## Rust release 构建与全量测试

### Release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：0；耗时：2,081 ms
- 构建诊断：0 warning / 0 error（stderr 仅 `Finished release profile [optimized] target(s) in 1.10s`）
- 产物：`r275-lab.exe` 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`

证据：[rust-build.json](group-rust-b25-20261227/rust-build.json)、[binaries.json](group-rust-b25-20261227/binaries.json)、[rust-build-diagnostics.json](group-rust-b25-20261227/rust-build-diagnostics.json)、[logs/rust-build.stderr.log](group-rust-b25-20261227/logs/rust-build.stderr.log)。

### 全量 Rust 测试

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：0；耗时：280,807 ms
- 汇总：26 个 suite / 26 条汇总；**1,573 passed，0 failed，0 ignored，1,573 total**
- 具名测试行：1,573 passed，0 failed；其中 `contracts::*`（parity）**1,360/1,360**
- 测试诊断：0 warning / 0 error / 0 panic

| Suite | Passed | Failed | Ignored | Seconds |
| --- | ---: | ---: | ---: | ---: |
| `src/lib.rs` | 0 | 0 | 0 | 0.00 |
| `src/bin/native-l0.rs` | 0 | 0 | 0 | 0.00 |
| `src/main.rs` | 0 | 0 | 0 | 0.00 |
| `tests/authorization.rs` | 3 | 0 | 0 | 0.23 |
| `tests/combined.rs` | 4 | 0 | 0 | 1.36 |
| `tests/crawl.rs` | 10 | 0 | 0 | 4.70 |
| `tests/crawl_catalog.rs` | 6 | 0 | 0 | 7.48 |
| `tests/desktop.rs` | 6 | 0 | 0 | 1.58 |
| `tests/download.rs` | 75 | 0 | 0 | 11.30 |
| `tests/gallery.rs` | 15 | 0 | 0 | 3.33 |
| `tests/gate.rs` | 1 | 0 | 0 | 0.10 |
| `tests/latency.rs` | 1 | 0 | 0 | 18.80 |
| `tests/login.rs` | 3 | 0 | 0 | 3.49 |
| `tests/matrix.rs` | 9 | 0 | 0 | 0.96 |
| `tests/pairs_pixels.rs` | 3 | 0 | 0 | 0.49 |
| `tests/pairs_round.rs` | 8 | 0 | 0 | 3.16 |
| `tests/parity.rs` | 1,360 | 0 | 0 | 172.10 |
| `tests/projection.rs` | 4 | 0 | 0 | 1.59 |
| `tests/review.rs` | 6 | 0 | 0 | 2.40 |
| `tests/review_misc.rs` | 29 | 0 | 0 | 7.09 |
| `tests/scale.rs` | 1 | 0 | 0 | 1.52 |
| `tests/static_formats.rs` | 2 | 0 | 0 | 2.35 |
| `tests/storage.rs` | 13 | 0 | 0 | 2.82 |
| `tests/storage_full.rs` | 5 | 0 | 0 | 3.92 |
| `tests/storage_package.rs` | 9 | 0 | 0 | 3.19 |
| `doc-tests/r275_lab` | 0 | 0 | 0 | 0.00 |

证据：[rust-test.json](group-rust-b25-20261227/rust-test.json)、[rust-results.json](group-rust-b25-20261227/rust-results.json)、[rust-diagnostics.json](group-rust-b25-20261227/rust-diagnostics.json)、[logs/rust-test.stdout.log](group-rust-b25-20261227/logs/rust-test.stdout.log)、[logs/rust-test.stderr.log](group-rust-b25-20261227/logs/rust-test.stderr.log)。

### 与 B24 基线及 B25 契约对比

- B24 复跑基线：1,468/1,468 通过，0 失败
- 本轮保留 B24 已通过用例：1,468/1,468，缺失 0
- 本轮新增通过：105；新增失败：0
- B25 契约：105 个唯一测试，114 条 EA 关联；105/105 唯一测试通过，114/114 关联行通过，失败 0、缺失 0
- 无上次失败项；无本轮失败项

证据：[previous-tests-results.json](group-rust-b25-20261227/previous-tests-results.json)、[b25-contracts-results.json](group-rust-b25-20261227/b25-contracts-results.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release` 与 `cargo test --release`。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后监听数均为 0。
- 本轮未修改 `native/`、产品或测试源码；门禁前后候选 231 项源哈希变化 0，源工作区与 runner 231/231 哈希一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 完全一致（430 行，差异 0）。报告与证据文件在本轮新路径写入。
- 隔离目录仅做 scope 增量同步与 Rust 构建/测试；未清空或删除 `target/`。`D:\tmp\r275-l2-runner\target` 前后均为 2,115 文件 / 634,911,180 B；`tmp\pure-rust-parity-target` 前后均为 6,225 文件，字节数 3,093,294,343 → 3,093,425,909（文件数增量 0，字节增量 +131,566）。

边界证据：[prestate.json](group-rust-b25-20261227/prestate.json)、[poststate.json](group-rust-b25-20261227/poststate.json)、[git-status-comparison.json](group-rust-b25-20261227/git-status-comparison.json)、[cache-before.json](group-rust-b25-20261227/cache-before.json)、[cache-after.json](group-rust-b25-20261227/cache-after.json)、[cache-comparison.json](group-rust-b25-20261227/cache-comparison.json)。

## 最终判定

**PASS（Rust-only 门禁）。** 固定 runner 按 `scope-b25` 增量同步 231 项（复制 6、不变 225），runner `native/` 同步后与门禁后均为 231 项，`missing/extras/hashMismatches=0`，源工作区 231 项哈希未变；20,000 B 限制检查 230 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 231/231；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 0，**1,573/1,573 通过，0 失败，0 ignored**；`parity` **1,360/1,360**；B24 基线 1,468 项全部保留，B25 新增 105 项及 114 条 EA 关联全部通过；生产库哈希与端口状态前后不变；未跑 Node 测试、未提交未发布。

**PASS**：Rust 1,573/1,573 通过，失败 0 项；native-l0 231/231；20,000 B 超限 0。
