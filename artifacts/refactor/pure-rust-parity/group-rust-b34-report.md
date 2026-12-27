# Group 级 Rust 门禁事实报告（B34，复跑 r1）

2026-12-28 03:08–03:20 CST · Group（`group/group`）· HEAD `1b4311b3` 加当前未提交 B34 工作区 · Rust `1.100.1`

## 结论

**PASS（B34 Rust-only 门禁）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b34.txt` 增量同步 265 项：仅复制哈希变化的 1 项（`native/tests/contracts/inventory/selected_task.rs`，`B357ABFF4CFE…` → `9AC0FFBB07A2…`），其余 264 项哈希一致；同步后与门禁后 runner `native/` 均为 265 项，`missing/extras/hashMismatches=0`。20,000 B 文件大小门禁检查 265 项（非豁免 264 项），超限 0，最大 19,804 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **265/265 PASS**；Rust release 构建退出 0、0 warning / 0 error；全量 `cargo test --release` 退出 **0**，**2,718/2,718 通过，0 失败，0 ignored**，其中 `parity` **2,044/2,044**、`ledger` **440/440**。B34 契约表 208 个唯一入口 **208/208 通过**、208 条 EA 关联行 **208/208 通过**；补充对照 3 行 / 1 个唯一入口 **1/1 通过**；与上一轮 B34 r0 相比，原先唯一失败项 `contracts::inventory::selected_task::history_identity`（EA-SUP-12）现已通过，既有 2,717 项全部保留通过（`missing=0`）。隔离目录既有 `target/` 与 `tmp\pure-rust-parity-target` 均保留且未清空；36 项只读输入哈希一致且门禁前后未变；生产库哈希与 3001 端口监听状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b34.txt`（265 项，去重后 265，SHA-256 `6B947BB24C55DE82F92362D9C49C3FB9B0C6CA0615F983D9FC75F4B3948E687B`）
- 相对 `scope-b33.txt`（263 项）：新增 2 项、声明大小变更 5 项、移除 0 项、重复路径 0
  - 新增：`native/tests/result_rules/mod.rs`（14,022 B）、`native/tests/result_rules/paging.rs`（2,186 B）
  - 变更：`native/tests/contracts/catalog/batch_evidence.rs` 5,964 → 6,569 B、`native/tests/contracts/catalog/participants.rs` 8,688 → 10,310 B、`native/tests/contracts/inventory/dashboard.rs` 6,343 → 7,070 B、`native/tests/contracts/inventory/selected_task.rs` 8,223 → 9,116 B、`native/tests/ledger.rs` 16,341 → 16,576 B
  - 清单声明长度与实际长度不一致 0；主工作区清单文件缺失 0
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线（`CARGO_NET_OFFLINE=true`）、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；隔离目录既有 `D:\tmp\r275-l2-runner\target\` 保留且未清空、未删除
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试，并在主工作区新证据路径写入事实记录

## 增量同步与哈希校验

- 逐项比较主工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 缺失复制 0 项
  - 哈希变化复制 1 项：`native/tests/contracts/inventory/selected_task.rs`（`B357ABFF4CFE185164632FE2A4D608EED2166F787152B246757763EAFC9AE6CD` → `9AC0FFBB07A24986E57B02DD15FD35CF1C3F0DBEB6F5C8465C490E2DB7793D4A`）
  - 未改动 264 项；源文件缺失 0，清单重复路径 0
- 同步后校验：runner `native/` 265 项；`missing=0`、`extras=0`、`hashMismatches=0`
- 门禁后复核：runner `native/` 265 项；`missing=0`、`extras=0`、`hashMismatches=0`；主工作区 265 项候选哈希较门禁前变化 0；`scope-b34.txt` SHA-256 未变
- 只读输入（`astra-b34/readonly-inputs.txt`，36 项：`_intake/extracted` 32、`ledger/` 3、`sources/frozen` 1）：
  - 门禁前：runner 缺失 0、哈希不符 0；主工作区缺失 0、哈希不符 0；runner 与主工作区差异 0
  - 门禁后：同上，且门禁前后 runner/主工作区哈希变化 0

## 文件大小门禁（20,000 B）

- 检查清单 265 项；非豁免 264 项，豁免 1 项（`native/Cargo.lock`，104,558 B，沿用既有豁免规则）
- 超限 0；清单声明长度与实际长度不匹配 0
- 最大非豁免文件：`native/tests/download.rs`，19,804 B（声明 19,804 B）
- 本轮同步文件 `native/tests/contracts/inventory/selected_task.rs` 大小 9,116 B（声明 9,116 B），通过门禁

## native-l0 检查

- 命令：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe D:\program files\tools\codeg-YDP\artifacts\refactor\pure-rust-parity\scope-b34.txt`，cwd `D:\tmp\r275-l2-runner`
- 初检：退出 0，**265/265 OK**（`OK` 行 265、非 `OK` 行 0），耗时 1,125 ms
- 终检（构建与全量测试后）：退出 0，**265/265 OK**（`OK` 行 265、非 `OK` 行 0），耗时 1,063 ms
- 二进制：`native-l0.exe` 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`（初检/终检相同，且与上一轮 B34 r0 相同）

## Rust release 构建与全量测试

- 构建命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`，退出 0，耗时 2,076 ms，**0 warning / 0 error**
  - `r275-lab.exe`：41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`（与上一轮 B34 r0 相同）
  - 说明：本轮唯一同步文件位于 `native/tests/`，`src/` 无变更，release 构建为缓存命中增量
- 测试命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`，退出 **0**，耗时 474,309 ms（约 7 分 54 秒）
- 汇总：27 个测试目标汇总行；**2,718 passed / 0 failed / 0 ignored / 2,718 total**；具名通过行 2,718、具名失败行 0
- 关键套件：
  - `tests/parity.rs`：**2,044/2,044** 通过，0 失败，0 ignored，耗时 354.43 s
  - `tests/ledger.rs`：**440/440** 通过，0 失败，0 ignored，耗时 0.58 s
- 测试诊断：0 warning；0 error；0 panic

## B34 契约与基线核对

- B34 契约表（`astra-b34/contracts.csv`，208 行 / 208 个唯一 TestId）：**208 通过 / 0 失败 / 0 缺失**；EA 关联行 **208 行，208 通过，0 失败**
  - 唯一入口分布：`result_rules::*` 173、`contracts::catalog::participants::*` 20、`contracts::catalog::batch_evidence::*` 9、`contracts::inventory::selected_task::*` 6
  - 与 B33 契约表重叠 0 项，208 项均为本批新增
- 补充对照（`astra-b34/supplemental.csv`，3 行 / 1 个唯一 TestId）：**1/1 通过**；该入口 `contracts::inventory::dashboard::alternating_exits_keep_the_scrolled_gallery_and_request_history` 不在契约表中，通过
- 本批新增入口合计 209（契约表 208 + 仅补充 1）：**209 通过 / 0 失败**
- 与 B33 基线（`group-rust-b33-20261228`，2,509 通过）对比：既有 2,509 项全部保留通过（`missing=0`），新增 209 通过、0 失败
- 与 B32 基线（`group-rust-b32-20261228`，2,354 通过）对比：既有 2,354 项全部保留通过（`missing=0`），新增 364 通过、0 失败
- 与上一轮 B34 r0（`group-rust-b34-20261228`，2,717 通过 / 1 失败）对比：既有 2,717 项全部保留通过（`missing=0`）；r0 唯一失败项 `contracts::inventory::selected_task::history_identity`（EA-SUP-12）本轮通过（`prevFailedNowPass=1`），当前新增通过 1、失败 0

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release` 与 `cargo test --release`
- 未修改 `.data/r275.db`：门禁前后长度均为 8,794,128,384 B，mtime 均为 `2026-12-27T05:24:04.4182478Z`，SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`
- 未启动、停止或重启生产服务；3001 端口监听前后均为 0
- 主工作区 `git status --short --branch` 门禁前后均为 433 行，差异 0；未暂存、提交、发布或清理并行工作区改动
- 隔离目录既有 `target/` 前后均为 2,115 文件 / 634,911,180 B，未清空、未删除；`tmp\pure-rust-parity-target` 前后均为 6,232 文件 / 3,096,404,293 B（0 文件 / 0 B 变化）

## 证据索引

本轮全部证据位于新路径 [group-rust-b34-r1-20261228](group-rust-b34-r1-20261228/)：脚本 [phase1-sync.ps1](group-rust-b34-r1-20261228/phase1-sync.ps1)、[run-gate.ps1](group-rust-b34-r1-20261228/run-gate.ps1)、[phase2-post.ps1](group-rust-b34-r1-20261228/phase2-post.ps1)；上一轮报告保留于 [history/group-rust-b34-report-r0.md](group-rust-b34-r1-20261228/history/group-rust-b34-report-r0.md)；日志目录 [logs/](group-rust-b34-r1-20261228/logs/)（`phase1-sync`、`run-gate`、`phase2-post`、`native-l0-initial/final`、`rust-build`、`rust-test` 的 stdout/stderr）；结果 JSON 包括 `prestate.json`、`poststate.json`、`scope-summary.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`native-size.json`、`readonly-inputs-before.json`、`readonly-inputs-after.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`、`b34-contracts-results.json`、`previous-b34-r0-tests-results.json`、`previous-b33-tests-results.json`、`previous-b32-tests-results.json`、`candidate-hashes-before.json`、`candidate-hashes-after-gate.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`、`runner-before.json`、`runner-after.json`、`binaries.json`。

## 最终判定

**PASS（B34 Rust-only 门禁）。** 固定 runner 按 `scope-b34` 增量同步 265 项（复制 1、未改 264），runner `native/` 265 项且 `missing/extras/hashMismatches=0`；20,000 B 限制检查 265 项（非豁免 264 项）、超限 0、最大 19,804 B；`native-l0` 初检与终检均为 265/265；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 0，**2,718/2,718 通过（0 失败，0 ignored），parity 2,044/2,044、ledger 440/440**；B34 契约 208/208、EA 关联行 208/208、补充对照 1/1；上一轮唯一失败项 `contracts::inventory::selected_task::history_identity` 已通过，B33 既有 2,509 项与 B34 r0 既有 2,717 项均无回归；36 项只读输入哈希一致且未变；生产库哈希与端口状态前后不变；隔离目录 `target/` 与编译缓存保留；未运行 Node 测试，未提交未发布。

PASS：Rust 2,718/2,718 通过（parity 2,044/2,044，ledger 440/440），native-l0 265/265，20 KB 超限 0，失败项 0。
