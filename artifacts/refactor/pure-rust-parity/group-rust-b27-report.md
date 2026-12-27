# Group 纯 Rust 门禁事实报告（B27）

2026-12-27 22:57:03–23:03:43 CST · Group（`group/group`） · HEAD `a6e70aa` 加当前未提交 B27 工作区 · Rust `1.100.1`

## 结论

**PASS（B27 Rust-only 门禁）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b27.txt` 增量同步 238 项（复制 5、不变 233），同步后与门禁后 runner `native/` 均为 238 项，`missing/extras/hashMismatches=0`，源工作区 238 项候选哈希前后变化 0；20,000 B 文件大小门禁检查 237 个非豁免文件，超限 0，最大 19,652 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **238/238 PASS**；Rust release 构建退出 0 且 0 warning / 0 error；全量 Rust 测试退出 0，**1,786/1,786 通过，0 失败，0 ignored**，其中 `parity` **1,573/1,573**；B26 基线 1,678 项全部保留，B27 新增 108 项全部通过；B27 契约 106 个唯一测试 / 106 条 EA 关联全部通过（另 2 个后发限流测试无 EA 映射，亦通过）。生产库哈希与端口状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b27.txt`（238 项，去重后 238，SHA-256 `FC33D10D9626626B778A5E822C597951371AF0C9FF987EAF92F52ECFD7719A19`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；目标目录既有 `D:\tmp\r275-l2-runner\target\` 未清空、未删除
- 本轮变更来源：新增 4 个测试模块 `native/tests/contracts/catalog/{endpoints,participants,pid_receipts,snapshots}.rs`；修改 `native/tests/contracts/catalog.rs`（10,129 → 10,195 B，仅登记子模块）；其余 233 项与 B26 runner 一致
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试

## 增量同步与哈希校验

- 按 `scope-b27.txt` 逐项比对源工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 复制 5 项：
    - 修改 `native/tests/contracts/catalog.rs`（10,129 → 10,195 B，before `91DCC4D3BE4F998ADE1E05602DDFC8EE3F0594CC7868CDB48A77E46D9AE1C11A` → after `FAE3AD234983A0DCDEF48BC9C07E108D0FD061BFDB8225A0906A4FDF8FCAAE42`）
    - 新增 `native/tests/contracts/catalog/endpoints.rs`（9,328 B，`A95EE19D37F9BA961BDCFBF02387B31B7D07E009A25C094C28A1C87FD2212B53`）
    - 新增 `native/tests/contracts/catalog/participants.rs`（8,688 B，`1546AC12415D5AAC99AFFE546CADAF8598766C132339AA64810D2E866B978741`）
    - 新增 `native/tests/contracts/catalog/pid_receipts.rs`（6,250 B，`91C574538816F833B805FE4FDF15EC95B0604F2637A863ECAF8D508EAB0E2C79`）
    - 新增 `native/tests/contracts/catalog/snapshots.rs`（7,097 B，`A037BF14E49C979E62F721F7F131FC35A72F5B062769758102722F0F6620C29D`）
  - 不变 233 项
  - 缺失源文件 0
- 相对 `scope-b26.txt`：新增 4、修改 1、删除 0
- 同步后校验：runner `native/` 文件数 238；missing 0、extras 0、hashMismatches 0
- 门禁后再次校验：runner `native/` 文件数 238；missing 0、extras 0、hashMismatches 0
- 源工作区 238 项候选文件在门禁前后 SHA-256 变化 0；声明字节数与实际字节数不一致 0
- 未向 runner 复制清单外文件；未清理 runner 中既有 `target/` 或 `tmp/pure-rust-parity-target`

证据：[sync.json](group-rust-b27-20261227/sync.json)、[sync-verification.json](group-rust-b27-20261227/sync-verification.json)、[sync-verification-after.json](group-rust-b27-20261227/sync-verification-after.json)、[scope-summary.json](group-rust-b27-20261227/scope-summary.json)、[runner-before.json](group-rust-b27-20261227/runner-before.json)、[runner-after.json](group-rust-b27-20261227/runner-after.json)、[candidate-hashes-before.json](group-rust-b27-20261227/candidate-hashes-before.json)、[candidate-hashes-after-gate.json](group-rust-b27-20261227/candidate-hashes-after-gate.json)。

## 文件大小门禁（<= 20,000 B）

- 限制：20,000 B；沿用 `native-l0` 既有规则豁免 `native/Cargo.lock`
- 检查文件：238 项（非豁免 237 项，豁免 1 项）
- 超限：0
- 清单声明字节数与实际字节数不一致：0
- 最大非豁免文件：`native/tests/download.rs`，19,652 B
- 本轮变更文件 `native/tests/contracts/catalog.rs`：10,195 B（清单声明 10,195 B），在限制内
- B27 新增 4 个测试模块均在限制内：`pid_receipts.rs` 6,250 B、`snapshots.rs` 7,097 B、`endpoints.rs` 9,328 B、`participants.rs` 8,688 B

证据：[native-size.json](group-rust-b27-20261227/native-size.json)。

## native-l0 检查

- 初检（release 构建前，runner 内执行）：退出码 0，238 行 `OK`，0 行非 `OK`，耗时 1,115 ms
- 终检（release 构建后，runner 内执行）：退出码 0，238 行 `OK`，0 行非 `OK`，耗时 1,031 ms
- 两次结果均符合预期 **238/238 PASS**
- `native-l0.exe`：1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`

证据：[native-l0-initial.json](group-rust-b27-20261227/native-l0-initial.json)、[native-l0-final.json](group-rust-b27-20261227/native-l0-final.json)、[logs/native-l0-initial.stdout.log](group-rust-b27-20261227/logs/native-l0-initial.stdout.log)、[logs/native-l0-final.stdout.log](group-rust-b27-20261227/logs/native-l0-final.stdout.log)。

## Rust release 构建与全量测试

### Release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：0；耗时：1,086 ms（增量构建，stderr：`Finished \`release\` profile [optimized] target(s) in 0.97s`）
- 诊断：0 warning / 0 error
- 产物：`r275-lab.exe` 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`

证据：[rust-build.json](group-rust-b27-20261227/rust-build.json)、[rust-build-diagnostics.json](group-rust-b27-20261227/rust-build-diagnostics.json)、[binaries.json](group-rust-b27-20261227/binaries.json)、[logs/rust-build.stderr.log](group-rust-b27-20261227/logs/rust-build.stderr.log)。

### 全量 Rust 测试（1,786 项）

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：0；耗时：355,399 ms
- 汇总：26 个 suite / 26 条汇总；**1,786 passed，0 failed，0 ignored，1,786 total**
- 具名测试行：1,786 passed，0 failed；其中 `contracts::*`（parity）**1,573/1,573**
- 测试诊断：0 warning / 0 error / 0 panic

| Suite | Passed | Failed | Ignored | Seconds |
| --- | ---: | ---: | ---: | ---: |
| `src/lib.rs` | 0 | 0 | 0 | 0.00 |
| `src/bin/native-l0.rs` | 0 | 0 | 0 | 0.00 |
| `src/main.rs` | 0 | 0 | 0 | 0.00 |
| `tests/authorization.rs` | 3 | 0 | 0 | 0.21 |
| `tests/combined.rs` | 4 | 0 | 0 | 1.53 |
| `tests/crawl.rs` | 10 | 0 | 0 | 4.56 |
| `tests/crawl_catalog.rs` | 6 | 0 | 0 | 7.24 |
| `tests/desktop.rs` | 6 | 0 | 0 | 1.61 |
| `tests/download.rs` | 75 | 0 | 0 | 11.54 |
| `tests/gallery.rs` | 15 | 0 | 0 | 3.31 |
| `tests/gate.rs` | 1 | 0 | 0 | 0.10 |
| `tests/latency.rs` | 1 | 0 | 0 | 19.60 |
| `tests/login.rs` | 3 | 0 | 0 | 3.60 |
| `tests/matrix.rs` | 9 | 0 | 0 | 1.00 |
| `tests/pairs_pixels.rs` | 3 | 0 | 0 | 0.50 |
| `tests/pairs_round.rs` | 8 | 0 | 0 | 2.92 |
| `tests/parity.rs` | 1,573 | 0 | 0 | 242.16 |
| `tests/projection.rs` | 4 | 0 | 0 | 1.67 |
| `tests/review.rs` | 6 | 0 | 0 | 2.36 |
| `tests/review_misc.rs` | 29 | 0 | 0 | 7.70 |
| `tests/scale.rs` | 1 | 0 | 0 | 1.35 |
| `tests/static_formats.rs` | 2 | 0 | 0 | 2.25 |
| `tests/storage.rs` | 13 | 0 | 0 | 3.06 |
| `tests/storage_full.rs` | 5 | 0 | 0 | 3.82 |
| `tests/storage_package.rs` | 9 | 0 | 0 | 3.08 |
| `doc-tests/r275_lab` | 0 | 0 | 0 | 0.00 |

证据：[rust-test.json](group-rust-b27-20261227/rust-test.json)、[rust-results.json](group-rust-b27-20261227/rust-results.json)、[rust-diagnostics.json](group-rust-b27-20261227/rust-diagnostics.json)、[logs/rust-test.stdout.log](group-rust-b27-20261227/logs/rust-test.stdout.log)、[logs/rust-test.stderr.log](group-rust-b27-20261227/logs/rust-test.stderr.log)。

## 与 B26 基线及 B27 契约对比

- B26 基线（[group-rust-b26-rerun-20261227](group-rust-b26-rerun-20261227/rust-results.json)）：1,678/1,678 通过，0 失败
- 本轮保留 B26 已通过用例：1,678/1,678，缺失 0
- 本轮新增通过：108；新增失败：0
- B27 新增 108 个 parity 测试按模块：`endpoints` 29、`participants` 34、`pid_receipts` 18、`snapshots` 27
- B27 契约（[astra-b27/contracts.csv](astra-b27/contracts.csv)）：106 个唯一测试，106 条 EA 关联；**106/106 唯一测试通过，106/106 关联行通过**，0 失败、0 缺失
  - 契约映射按模块：`endpoints` 27、`participants` 34、`pid_receipts` 18、`snapshots` 27
  - 另 2 个后发限流测试无 EA 映射，均通过：`contracts::catalog::endpoints::shared_proxy_starts_g_and_rule34_while_prior_responses_are_pending`、`contracts::catalog::endpoints::five_minute_pixiv_window_without_releasing_any_response`

证据：[previous-tests-results.json](group-rust-b27-20261227/previous-tests-results.json)、[b27-contracts-results.json](group-rust-b27-20261227/b27-contracts-results.json)、[rust-results.json](group-rust-b27-20261227/rust-results.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release`、`cargo test --release`。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后监听数均为 0。
- 本轮未修改 `native/`、产品或测试源码；门禁前后候选 238 项源哈希变化 0，源工作区与 runner 238/238 哈希一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 完全一致（429 行，差异 0）。
- 隔离目录仅做 scope 增量同步与 Rust 构建/测试；未清空或删除 `target/`。`D:\tmp\r275-l2-runner\target` 前后均为 2,115 文件 / 634,911,180 B；`tmp\pure-rust-parity-target` 由 6,225 文件 / 3,093,514,967 B 变为 6,225 文件 / 3,093,658,967 B（文件数 +0，字节 +144,000 B，来源为 `cargo test` 重建的 `parity-e004f8e6bf8fe2a0.exe`（32,150,528 B）及其 `.d`/fingerprint 文件；未清空任何缓存）。

边界证据：[prestate.json](group-rust-b27-20261227/prestate.json)、[poststate.json](group-rust-b27-20261227/poststate.json)、[git-status-comparison.json](group-rust-b27-20261227/git-status-comparison.json)、[cache-before.json](group-rust-b27-20261227/cache-before.json)、[cache-after.json](group-rust-b27-20261227/cache-after.json)、[cache-comparison.json](group-rust-b27-20261227/cache-comparison.json)。

## 证据索引

本轮全部证据位于新路径 [group-rust-b27-20261227](group-rust-b27-20261227/)：脚本 [phase1-sync.ps1](group-rust-b27-20261227/phase1-sync.ps1)、[run-gate.ps1](group-rust-b27-20261227/run-gate.ps1)、[phase2-post.ps1](group-rust-b27-20261227/phase2-post.ps1)；日志目录 [logs/](group-rust-b27-20261227/logs/)（native-l0 初检/终检、rust-build、rust-test 的 stdout/stderr）。上轮证据保留于 [group-rust-b26-rerun-20261227](group-rust-b26-rerun-20261227/)，未覆盖。

## 最终判定

**PASS（B27 Rust-only 门禁）。** 固定 runner 按 `scope-b27` 增量同步 238 项（复制 5、不变 233），runner `native/` 同步后与门禁后均为 238 项，`missing/extras/hashMismatches=0`，源工作区 238 项哈希未变；20,000 B 限制检查 237 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 238/238；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 0，**1,786/1,786 通过，0 失败，0 ignored**；`parity` **1,573/1,573**；B26 基线 1,678 项全部保留，B27 新增 108 项全部通过；B27 契约 106/106 唯一测试与 106/106 EA 关联通过；生产库哈希与端口状态前后不变；未跑 Node 测试、未提交未发布。

**PASS**：Rust 1,786/1,786 通过，失败 0；native-l0 238/238 PASS；20,000 B 超限 0。