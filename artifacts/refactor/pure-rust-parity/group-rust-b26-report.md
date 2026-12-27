# Group 纯 Rust 门禁事实报告（B26 复跑）

2026-12-27 22:37:06–22:43:22 CST · Group（`group/group`） · HEAD `7c3ae0f` 加当前未提交 B26 工作区 · Rust `1.100.1`

## 结论

**PASS（Rust-only 门禁复跑）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b26.txt` 增量同步 234 项（复制 1、不变 233），同步后与门禁后 runner `native/` 均为 234 项，`missing/extras/hashMismatches=0`，源工作区 234 项候选哈希前后变化 0；20,000 B 文件大小门禁检查 233 个非豁免文件，超限 0，最大 19,652 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **234/234 PASS**；Rust release 构建退出 0 且 0 warning / 0 error；全量 Rust 测试退出 0，**1,678/1,678 通过，0 失败，0 ignored**，其中 `parity` **1,465/1,465**；B25 基线 1,573 项全部保留，B26 新增 105 项全部通过，上轮 4 项失败全部转绿；B26 契约 105 个唯一测试 / 105 条 EA 关联全部通过。生产库哈希与端口状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b26.txt`（234 项，去重后 234，SHA-256 `621EA91C7AE074DB2B177D2457AA5A5240C880F4819621170E5C247A61D22AAF`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；目标目录既有 `D:\tmp\r275-l2-runner\target\` 未清空、未删除
- 本轮变更来源：仅 `native/tests/contracts/inventory/directory.rs`（4,622 → 4,763 B），Astra 对 4 项测试断言做测试侧修正；其余 233 项与上轮 B26 runner 一致
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试

## 增量同步与哈希校验

- 按 `scope-b26.txt` 逐项比对源工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 复制 1 项：修改 `native/tests/contracts/inventory/directory.rs`（4,622 → 4,763 B，before `1B57B8EF6BFECB881B9602082AFCE5D75403C56E6F9D66EBF461075C5367A499` → after `5475C383174783D631E6F8F343B33EF92ADB3428E43CB3A61F4E19D4C6B07FC9`）
  - 不变 233 项
  - 缺失源文件 0
- 相对 `scope-b25.txt`：新增 3、修改 2、删除 0
- 同步后校验：runner `native/` 文件数 234；missing 0、extras 0、hashMismatches 0
- 门禁后再次校验：runner `native/` 文件数 234；missing 0、extras 0、hashMismatches 0
- 源工作区 234 项候选文件在门禁前后 SHA-256 变化 0
- 未向 runner 复制清单外文件；未清理 runner 中既有 `target/` 或 `tmp/pure-rust-parity-target`

证据：[sync.json](group-rust-b26-rerun-20261227/sync.json)、[sync-verification.json](group-rust-b26-rerun-20261227/sync-verification.json)、[sync-verification-after.json](group-rust-b26-rerun-20261227/sync-verification-after.json)、[scope-summary.json](group-rust-b26-rerun-20261227/scope-summary.json)、[runner-before.json](group-rust-b26-rerun-20261227/runner-before.json)、[runner-after.json](group-rust-b26-rerun-20261227/runner-after.json)、[candidate-hashes-before.json](group-rust-b26-rerun-20261227/candidate-hashes-before.json)、[candidate-hashes-after-gate.json](group-rust-b26-rerun-20261227/candidate-hashes-after-gate.json)。

## 文件大小门禁（<= 20,000 B）

- 限制：20,000 B；沿用 `native-l0` 既有规则豁免 `native/Cargo.lock`
- 检查文件：234 项（非豁免 233 项，豁免 1 项）
- 超限：0
- 清单声明字节数与实际字节数不一致：0
- 最大非豁免文件：`native/tests/download.rs`，19,652 B
- 本轮变更文件 `native/tests/contracts/inventory/directory.rs`：4,763 B（清单声明 4,763 B），在限制内
- B26 新增 3 个测试模块均在限制内：`directory.rs` 4,763 B、`incident.rs` 6,801 B、`targeting.rs` 5,414 B

证据：[native-size.json](group-rust-b26-rerun-20261227/native-size.json)。

## native-l0 检查

- 初检（release 构建前，runner 内执行）：退出码 0，234 行 `OK`，0 行非 `OK`，耗时 1,127 ms
- 终检（release 构建后，runner 内执行）：退出码 0，234 行 `OK`，0 行非 `OK`，耗时 1,037 ms
- 两次结果均符合预期 **234/234 PASS**
- `native-l0.exe`：1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`

证据：[native-l0-initial.json](group-rust-b26-rerun-20261227/native-l0-initial.json)、[native-l0-final.json](group-rust-b26-rerun-20261227/native-l0-final.json)、[logs/native-l0-initial.stdout.log](group-rust-b26-rerun-20261227/logs/native-l0-initial.stdout.log)、[logs/native-l0-final.stdout.log](group-rust-b26-rerun-20261227/logs/native-l0-final.stdout.log)。
## Rust release 构建与全量测试

### Release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：0；耗时：2,096 ms
- 诊断：0 warning / 0 error
- 产物：`r275-lab.exe` 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`

证据：[rust-build.json](group-rust-b26-rerun-20261227/rust-build.json)、[rust-build-diagnostics.json](group-rust-b26-rerun-20261227/rust-build-diagnostics.json)、[binaries.json](group-rust-b26-rerun-20261227/binaries.json)、[logs/rust-build.stderr.log](group-rust-b26-rerun-20261227/logs/rust-build.stderr.log)。

### 全量 Rust 测试（1,678 项）

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：0；耗时：312,985 ms
- 汇总：26 个 suite / 26 条汇总；**1,678 passed，0 failed，0 ignored，1,678 total**
- 具名测试行：1,678 passed，0 failed；其中 `contracts::*`（parity）**1,465/1,465**
- 测试诊断：0 warning / 0 error / 0 panic

| Suite | Passed | Failed | Ignored | Seconds |
| --- | ---: | ---: | ---: | ---: |
| `src/lib.rs` | 0 | 0 | 0 | 0.00 |
| `src/bin/native-l0.rs` | 0 | 0 | 0 | 0.00 |
| `src/main.rs` | 0 | 0 | 0 | 0.00 |
| `tests/authorization.rs` | 3 | 0 | 0 | 0.24 |
| `tests/combined.rs` | 4 | 0 | 0 | 1.31 |
| `tests/crawl.rs` | 10 | 0 | 0 | 4.46 |
| `tests/crawl_catalog.rs` | 6 | 0 | 0 | 7.45 |
| `tests/desktop.rs` | 6 | 0 | 0 | 1.58 |
| `tests/download.rs` | 75 | 0 | 0 | 10.75 |
| `tests/gallery.rs` | 15 | 0 | 0 | 3.30 |
| `tests/gate.rs` | 1 | 0 | 0 | 0.12 |
| `tests/latency.rs` | 1 | 0 | 0 | 19.49 |
| `tests/login.rs` | 3 | 0 | 0 | 4.24 |
| `tests/matrix.rs` | 9 | 0 | 0 | 1.08 |
| `tests/pairs_pixels.rs` | 3 | 0 | 0 | 0.53 |
| `tests/pairs_round.rs` | 8 | 0 | 0 | 3.45 |
| `tests/parity.rs` | 1,465 | 0 | 0 | 201.33 |
| `tests/projection.rs` | 4 | 0 | 0 | 1.58 |
| `tests/review.rs` | 6 | 0 | 0 | 2.29 |
| `tests/review_misc.rs` | 29 | 0 | 0 | 7.33 |
| `tests/scale.rs` | 1 | 0 | 0 | 1.33 |
| `tests/static_formats.rs` | 2 | 0 | 0 | 2.27 |
| `tests/storage.rs` | 13 | 0 | 0 | 2.58 |
| `tests/storage_full.rs` | 5 | 0 | 0 | 4.21 |
| `tests/storage_package.rs` | 9 | 0 | 0 | 3.29 |
| `doc-tests/r275_lab` | 0 | 0 | 0 | 0.00 |

证据：[rust-test.json](group-rust-b26-rerun-20261227/rust-test.json)、[rust-results.json](group-rust-b26-rerun-20261227/rust-results.json)、[rust-diagnostics.json](group-rust-b26-rerun-20261227/rust-diagnostics.json)、[logs/rust-test.stdout.log](group-rust-b26-rerun-20261227/logs/rust-test.stdout.log)、[logs/rust-test.stderr.log](group-rust-b26-rerun-20261227/logs/rust-test.stderr.log)。
## 上轮 4 项失败复验

- 上轮（[group-rust-b26-20261227](group-rust-b26-20261227/rust-results.json)）失败 4 项，均在 `contracts::inventory::directory::*`，均报 `Error: 意外显示 Studio 01`：
  - `contracts::inventory::directory::existing_sequence`（EA-394-03）
  - `contracts::inventory::directory::ordered_after_reset`（EA-390-03）
  - `contracts::inventory::directory::relative_order`（EA-349-02）
  - `contracts::inventory::directory::stable_order`（EA-346-01）
- 本轮结果：**4 项全部通过**；`prevFailedNowPass=4`、`prevFailedStillFail=0`、`prevPassedNowFail=0`
- 变更内容：Astra 仅修改 `native/tests/contracts/inventory/directory.rs`，将上述 4 项的 `miss` 断言由 `"Studio 01"` 改为 `EMPTY`（导航栏保留唯一已选画师 Studio 01，但筛选结果排除），仍保留 Artist 2/5/10 显示顺序断言、`visible=已选总数 1 · 当前筛选内已选 0` 及空列表提示不出现断言；产品代码未改
- 本轮全量运行与上轮 B26 对比：1,674/1,678 → **1,678/1,678**

证据：[prev-run-comparison.json](group-rust-b26-rerun-20261227/prev-run-comparison.json)、[rust-results.json](group-rust-b26-rerun-20261227/rust-results.json)。

## 与 B25 基线及 B26 契约对比

- B25 基线：1,573/1,573 通过，0 失败
- 本轮保留 B25 已通过用例：1,573/1,573，缺失 0
- 本轮新增通过：105；新增失败：0
- B26 契约：105 个唯一测试，105 条 EA 关联；**105/105 唯一测试通过，105/105 关联行通过**，0 失败、0 缺失

证据：[previous-tests-results.json](group-rust-b26-rerun-20261227/previous-tests-results.json)、[b26-contracts-results.json](group-rust-b26-rerun-20261227/b26-contracts-results.json)、[prev-run-comparison.json](group-rust-b26-rerun-20261227/prev-run-comparison.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release`、`cargo test --release`。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后监听数均为 0。
- 本轮未修改 `native/`、产品或测试源码；门禁前后候选 234 项源哈希变化 0，源工作区与 runner 234/234 哈希一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 完全一致（432 行，差异 0）。
- 隔离目录仅做 scope 增量同步与 Rust 构建/测试；未清空或删除 `target/`。`D:\tmp\r275-l2-runner\target` 前后均为 2,115 文件 / 634,911,180 B；`tmp\pure-rust-parity-target` 前后均为 6,225 文件 / 3,093,514,967 B（文件数与字节数增量均为 0）。

边界证据：[prestate.json](group-rust-b26-rerun-20261227/prestate.json)、[poststate.json](group-rust-b26-rerun-20261227/poststate.json)、[git-status-comparison.json](group-rust-b26-rerun-20261227/git-status-comparison.json)、[cache-before.json](group-rust-b26-rerun-20261227/cache-before.json)、[cache-after.json](group-rust-b26-rerun-20261227/cache-after.json)、[cache-comparison.json](group-rust-b26-rerun-20261227/cache-comparison.json)。

## 证据索引

本轮全部证据位于新路径 [group-rust-b26-rerun-20261227](group-rust-b26-rerun-20261227/)：脚本 [phase1-sync.ps1](group-rust-b26-rerun-20261227/phase1-sync.ps1)、[run-gate.ps1](group-rust-b26-rerun-20261227/run-gate.ps1)、[phase2-post.ps1](group-rust-b26-rerun-20261227/phase2-post.ps1)、[prev-run-comparison.ps1](group-rust-b26-rerun-20261227/prev-run-comparison.ps1)；日志目录 [logs/](group-rust-b26-rerun-20261227/logs/)（native-l0 初检/终检、rust-build、rust-test 的 stdout/stderr）。上轮证据保留于 [group-rust-b26-20261227](group-rust-b26-20261227/)，未覆盖。

## 最终判定

**PASS（Rust-only 门禁复跑）。** 固定 runner 按 `scope-b26` 增量同步 234 项（复制 1、不变 233），runner `native/` 同步后与门禁后均为 234 项，`missing/extras/hashMismatches=0`，源工作区 234 项哈希未变；20,000 B 限制检查 233 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 234/234；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 0，**1,678/1,678 通过，0 失败，0 ignored**；`parity` **1,465/1,465**；B25 基线 1,573 项全部保留，B26 新增 105 项全部通过，上轮 4 项失败全部转绿；B26 契约 105/105 唯一测试与 105/105 EA 关联通过；生产库哈希与端口状态前后不变；未跑 Node 测试、未提交未发布。

**PASS**：Rust 1,678/1,678 通过，失败 0；native-l0 234/234 PASS；20,000 B 超限 0。