# Group 纯 Rust 门禁事实报告（B28）

2026-12-27 23:22:05–23:29:32 CST · Group（`group/group`） · HEAD `f8bcec4` 加当前未提交 B28 工作区 · Rust `1.100.1`

## 结论

**PASS（B28 Rust-only 门禁）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b28.txt` 增量同步 243 项（复制 7、不变 236），同步后与门禁后 runner `native/` 均为 243 项，`missing/extras/hashMismatches=0`，源工作区 243 项候选哈希前后变化 0；20,000 B 文件大小门禁检查 242 个非豁免文件，超限 0，最大 19,652 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **243/243 PASS**；Rust release 构建退出 0 且 0 warning / 0 error；全量 Rust 测试退出 0，**1,891/1,891 通过，0 失败，0 ignored**，其中 `parity` **1,678/1,678**；B27 基线 1,786 项全部保留，B28 新增 105 项全部通过；B28 契约 101 个唯一测试 / 101 条 EA 关联全部通过，另 4 个补充入口全部通过。生产库哈希与端口状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b28.txt`（243 项，去重后 243，SHA-256 `DF3C21E82660ACAB0F9D8FD260F136B708DD053FD1AC146295064BB09E51D993`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；目标目录既有 `D:\tmp\r275-l2-runner\target\` 未清空、未删除
- 本轮变更来源：新增 5 个测试文件 `native/tests/contracts/{attribution,binding_scope,fault_history,platform_boundaries}.rs` 与 `native/tests/contracts/catalog/admissions.rs`；更新模块入口 `native/tests/contracts/{catalog,mod}.rs`；其余 236 项与 B27 runner 一致
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试

## 增量同步与哈希校验

- 按 `scope-b28.txt` 逐项比对源工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 新增复制 5 项：
    - `native/tests/contracts/attribution.rs`（10,035 B，`ED5A79BDB1579830ED680741771415CF843F039CE33C2BE815CF8D381B2F79F1`）
    - `native/tests/contracts/binding_scope.rs`（6,958 B，`547DEE9DF74F222104D983AB3F638D230D4307670FBCC0F93E633FDBE6455D03`）
    - `native/tests/contracts/catalog/admissions.rs`（11,228 B，`AA3EA081AF48397945BF228F8120C59FA35ECF4EA440D34B2D84E3F6E9E79004`）
    - `native/tests/contracts/fault_history.rs`（7,130 B，`892AA27172FD809C23F5169B643143D8B8ABC9AC828C4F8D83BCD79D27E62E32`）
    - `native/tests/contracts/platform_boundaries.rs`（4,017 B，`80D65B193CA8AD4DE4CA529DD57B59085BB202544B4EAC0C614ADD97D7A8ACEE`）
  - 修改复制 2 项：
    - `native/tests/contracts/catalog.rs`（10,195 → 10,211 B，`FAE3AD234983A0DCDEF48BC9C07E108D0FD061BFDB8225A0906A4FDF8FCAAE42` → `EA8A25CBD32F8EED74B2AFF2E9F62CE09FA1386AA4E77F9888D3A700F2BD5A6B`）
    - `native/tests/contracts/mod.rs`（2,279 → 2,359 B，`56E1AEB84A4D895C97318EA6042CB5E3827ECBA27834011E097394DE920D0FC6` → `7C6A364B3BE5A9803A5E807B0705092C4673399EA301AD6A49A61D539CFD60A5`）
  - 不变 236 项
  - 缺失源文件 0
- 相对 `scope-b27.txt`：新增 5、修改 2、删除 0
- 同步后校验：runner `native/` 文件数 243；missing 0、extras 0、hashMismatches 0
- 门禁后再次校验：runner `native/` 文件数 243；missing 0、extras 0、hashMismatches 0
- 源工作区 243 项候选文件在门禁前后 SHA-256 变化 0；声明字节数与实际字节数不一致 0
- 未向 runner 复制清单外文件；未清理 runner 中既有 `target/` 或 `tmp/pure-rust-parity-target`

证据：[sync.json](group-rust-b28-20261227/sync.json)、[sync-verification.json](group-rust-b28-20261227/sync-verification.json)、[sync-verification-after.json](group-rust-b28-20261227/sync-verification-after.json)、[scope-summary.json](group-rust-b28-20261227/scope-summary.json)、[runner-before.json](group-rust-b28-20261227/runner-before.json)、[runner-after.json](group-rust-b28-20261227/runner-after.json)、[candidate-hashes-before.json](group-rust-b28-20261227/candidate-hashes-before.json)、[candidate-hashes-after-gate.json](group-rust-b28-20261227/candidate-hashes-after-gate.json)。

## 文件大小门禁（<= 20,000 B）

- 限制：20,000 B；沿用 `native-l0` 既有规则豁免 `native/Cargo.lock`
- 检查文件：243 项（非豁免 242 项，豁免 1 项）
- 超限：0
- 清单声明字节数与实际字节数不一致：0
- 最大非豁免文件：`native/tests/download.rs`，19,652 B
- 本轮新增 5 个测试文件均在限制内：`catalog/admissions.rs` 11,228 B、`attribution.rs` 10,035 B、`fault_history.rs` 7,130 B、`binding_scope.rs` 6,958 B、`platform_boundaries.rs` 4,017 B
- 本轮更新的模块入口：`catalog.rs` 10,211 B、`mod.rs` 2,359 B，均在限制内

证据：[native-size.json](group-rust-b28-20261227/native-size.json)。

## native-l0

- 复用既有 `native-l0.exe`（1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`），以 `scope-b28.txt` 为清单在隔离目录执行
- 初检：退出 0，**243/243 OK**，非 OK 行 0，耗时 1,113 ms
- 终检：退出 0，**243/243 OK**，非 OK 行 0，耗时 1,049 ms

证据：[native-l0-initial.json](group-rust-b28-20261227/native-l0-initial.json)、[native-l0-final.json](group-rust-b28-20261227/native-l0-final.json)、[logs/native-l0-initial.stdout.log](group-rust-b28-20261227/logs/native-l0-initial.stdout.log)、[logs/native-l0-final.stdout.log](group-rust-b28-20261227/logs/native-l0-final.stdout.log)。

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 退出 0，耗时 2,090 ms
- 诊断：0 warning、0 error
- 工具链：`cargo 1.100.1`、`rustc 1.100.1`；离线、4 作业

证据：[rust-build.json](group-rust-b28-20261227/rust-build.json)、[rust-build-diagnostics.json](group-rust-b28-20261227/rust-build-diagnostics.json)、[binaries.json](group-rust-b28-20261227/binaries.json)、[logs/rust-build.stdout.log](group-rust-b28-20261227/logs/rust-build.stdout.log)、[logs/rust-build.stderr.log](group-rust-b28-20261227/logs/rust-build.stderr.log)。

## 全量 Rust 测试

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 退出 0，耗时 399,939 ms（约 6 分 40 秒）
- 汇总：26 个测试入口/文档测试汇总，**1,891 passed / 0 failed / 0 ignored**，总计 1,891
- 命名测试行：1,891 passed / 0 failed；其中 `contracts::*`（`parity`）**1,678/1,678**
- 测试诊断：0 warning、0 error、0 panic

| 套件 | 通过 | 失败 | ignored | 秒 |
| --- | ---: | ---: | ---: | ---: |
| doc-tests/r275_lab | 0 | 0 | 0 | 0.00 |
| src/bin/native-l0.rs | 0 | 0 | 0 | 0.00 |
| src/lib.rs | 0 | 0 | 0 | 0.00 |
| src/main.rs | 0 | 0 | 0 | 0.00 |
| tests/authorization.rs | 3 | 0 | 0 | 0.23 |
| tests/combined.rs | 4 | 0 | 0 | 1.41 |
| tests/crawl.rs | 10 | 0 | 0 | 4.46 |
| tests/crawl_catalog.rs | 6 | 0 | 0 | 7.22 |
| tests/desktop.rs | 6 | 0 | 0 | 1.59 |
| tests/download.rs | 75 | 0 | 0 | 11.38 |
| tests/gallery.rs | 15 | 0 | 0 | 3.48 |
| tests/gate.rs | 1 | 0 | 0 | 0.10 |
| tests/latency.rs | 1 | 0 | 0 | 18.87 |
| tests/login.rs | 3 | 0 | 0 | 3.36 |
| tests/matrix.rs | 9 | 0 | 0 | 0.99 |
| tests/pairs_pixels.rs | 3 | 0 | 0 | 0.48 |
| tests/pairs_round.rs | 8 | 0 | 0 | 3.35 |
| tests/parity.rs | 1,678 | 0 | 0 | 285.05 |
| tests/projection.rs | 4 | 0 | 0 | 1.65 |
| tests/review.rs | 6 | 0 | 0 | 2.27 |
| tests/review_misc.rs | 29 | 0 | 0 | 7.52 |
| tests/scale.rs | 1 | 0 | 0 | 1.47 |
| tests/static_formats.rs | 2 | 0 | 0 | 2.28 |
| tests/storage.rs | 13 | 0 | 0 | 2.94 |
| tests/storage_full.rs | 5 | 0 | 0 | 4.11 |
| tests/storage_package.rs | 9 | 0 | 0 | 3.22 |

证据：[rust-test.json](group-rust-b28-20261227/rust-test.json)、[rust-results.json](group-rust-b28-20261227/rust-results.json)、[rust-diagnostics.json](group-rust-b28-20261227/rust-diagnostics.json)、[logs/rust-test.stdout.log](group-rust-b28-20261227/logs/rust-test.stdout.log)、[logs/rust-test.stderr.log](group-rust-b28-20261227/logs/rust-test.stderr.log)。

## 与 B27 基线及 B28 契约对比

- B27 基线（[group-rust-b27-20261227](group-rust-b27-20261227/rust-results.json)）：1,786/1,786 通过，0 失败
- 本轮保留 B27 已通过用例：1,786/1,786，缺失 0
- 本轮新增通过：105；新增失败：0
- B28 契约（[astra-b28/contracts.csv](astra-b28/contracts.csv)）：101 个唯一测试，101 条 EA 关联；**101/101 唯一测试通过，101/101 关联行通过**，0 失败、0 缺失
  - 契约映射按模块：`attribution` 30、`binding_scope` 14、`catalog`（含 `catalog/admissions`）35、`fault_history` 22
- B28 补充入口（[astra-b28/supplement.csv](astra-b28/supplement.csv)）：4 个入口，**4/4 通过**，0 失败、0 缺失
  - `contracts::binding_scope::late_1046_rejected_candidate_cannot_start_a_catalog_or_remove_the_reminder`
  - `contracts::fault_history::late_1103_resolution_then_new_fault_has_no_inherited_events`
  - `contracts::platform_boundaries::incompatible_grants_never_replace_an_authorized_identity`
  - `contracts::platform_boundaries::independent_clocks_keep_longer_retry_after_across_an_invalid_header`
- 新增 105 项按模块分布：`attribution` 30、`binding_scope` 15、`catalog` 35、`fault_history` 23、`platform_boundaries` 2

证据：[previous-tests-results.json](group-rust-b28-20261227/previous-tests-results.json)、[b28-contracts-results.json](group-rust-b28-20261227/b28-contracts-results.json)、[b28-supplement-results.json](group-rust-b28-20261227/b28-supplement-results.json)、[rust-results.json](group-rust-b28-20261227/rust-results.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release`、`cargo test --release`。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后监听数均为 0。
- 本轮未修改 `native/`、产品或测试源码；门禁前后候选 243 项源哈希变化 0，源工作区与 runner 243/243 哈希一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 完全一致（431 行，差异 0）。
- 隔离目录仅做 scope 增量同步与 Rust 构建/测试；未清空或删除 `target/`。`D:\tmp\r275-l2-runner\target` 前后均为 2,115 文件 / 634,911,180 B；`tmp\pure-rust-parity-target` 前后均为 6,225 文件，字节由 3,093,658,967 B 变为 3,093,857,325 B（文件数 +0，字节 +198,358 B；未清空任何缓存）。

边界证据：[prestate.json](group-rust-b28-20261227/prestate.json)、[poststate.json](group-rust-b28-20261227/poststate.json)、[git-status-comparison.json](group-rust-b28-20261227/git-status-comparison.json)、[cache-before.json](group-rust-b28-20261227/cache-before.json)、[cache-after.json](group-rust-b28-20261227/cache-after.json)、[cache-comparison.json](group-rust-b28-20261227/cache-comparison.json)。

## 证据索引

本轮全部证据位于新路径 [group-rust-b28-20261227](group-rust-b28-20261227/)：脚本 [phase1-sync.ps1](group-rust-b28-20261227/phase1-sync.ps1)、[run-gate.ps1](group-rust-b28-20261227/run-gate.ps1)、[phase2-post.ps1](group-rust-b28-20261227/phase2-post.ps1)；日志目录 [logs/](group-rust-b28-20261227/logs/)（native-l0 初检/终检、rust-build、rust-test 的 stdout/stderr 以及三段执行日志）。上轮证据保留于 [group-rust-b27-20261227](group-rust-b27-20261227/)，未覆盖。

## 最终判定

**PASS（B28 Rust-only 门禁）。** 固定 runner 按 `scope-b28` 增量同步 243 项（复制 7、不变 236），runner `native/` 同步后与门禁后均为 243 项，`missing/extras/hashMismatches=0`，源工作区 243 项哈希未变；20,000 B 限制检查 242 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 243/243；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 0，**1,891/1,891 通过，0 失败，0 ignored**；`parity` **1,678/1,678**；B27 基线 1,786 项全部保留，B28 新增 105 项全部通过；B28 契约 101/101 唯一测试与 101/101 EA 关联通过，补充 4/4 通过；生产库哈希与端口状态前后不变；未跑 Node 测试、未提交未发布。

**PASS**：Rust 1,891/1,891 通过，失败 0；native-l0 243/243 PASS；20,000 B 超限 0。
