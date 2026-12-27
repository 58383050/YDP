# Group 级 Rust 门禁事实报告（B30 复跑）

2026-12-28 00:52–01:00 CST · Group（`group/group`）· HEAD `7f8d084` 加当前未提交 B30 工作区 · Rust `1.100.1`

## 结论

**PASS（B30 Rust-only 门禁复跑）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b30.txt` 增量同步 253 项：仅复制哈希变化的 1 项（`native/tests/contracts/issue_boundaries.rs`），其余 252 项未改动，同步后与门禁后 runner `native/` 均为 253 项，`missing/extras/hashMismatches=0`。20,000 B 文件大小门禁检查 253 项（非豁免 252 项），超限 0，最大 19,804 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **253/253 PASS**；Rust release 构建退出 0、0 warning / 0 error；全量 `cargo test --release` 退出 0，**2,053/2,053 通过，0 失败，0 ignored**，其中 `parity` **1,819/1,819** 通过。上一轮 B30 的 11 项失败全部转绿，B29 既有 1,935 项全部保持通过；B30 契约 118/118 唯一入口、136/136 EA 关联行全部通过。生产库哈希与 3001 端口监听状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b30.txt`（253 项，去重后 253，SHA-256 `6FA03C20A0AD1F573B2DCC75AB2B1074F4412DCDE58F0D6B90BED5805DE0E342`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；隔离目录既有 `D:\tmp\r275-l2-runner\target\` 保留且未清空、未删除
- 本轮修复来源：Astra 已修复 B30 的 11 项同源测试偏差；相对 runner 仅 `native/tests/contracts/issue_boundaries.rs` 哈希变化
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试

## 增量同步与哈希校验

- 逐项比较主工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 复制 1 项：`native/tests/contracts/issue_boundaries.rs`（6,139 B；`C46D6CB34D1756D92AB3283C1F6825B7C3CE0AD876E20301A9DCE9915A6D942B` → `0309B86906B06E8D6E8FF480C060F52DE730C93552CBFAD607C47A8F69D3FA1B`）
  - 未改动 252 项
  - 源文件缺失 0，清单重复路径 0
- 同步后校验：runner `native/` 253 项；`missing=0`、`extras=0`、`hashMismatches=0`
- 门禁后复核：runner `native/` 253 项；`missing=0`、`extras=0`、`hashMismatches=0`；主工作区 253 项候选哈希较门禁前变化 0

## 文件大小门禁（<= 20,000 B）

- 检查清单 253 项；非豁免 252 项，豁免 1 项（`native/Cargo.lock`，104,558 B，沿用既有豁免规则）
- 超限 0；清单声明长度与实际长度不匹配 0
- 最大非豁免文件：`native/tests/download.rs`，19,804 B（声明 19,804 B）
- 本轮修复文件：`native/tests/contracts/issue_boundaries.rs`，6,139 B（声明 6,139 B）

## native-l0 检查

- 初检（既有 release 二进制）：退出 0，**253/253 OK**，非 OK 行 0，耗时 1,116 ms
- 终检（release 构建后）：退出 0，**253/253 OK**，非 OK 行 0，耗时 1,060 ms
- 检查二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`，1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`

## Rust release 构建与全量测试

- 构建命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
  - 退出码 0，耗时 2,091 ms（cargo 输出 `Finished release profile ... in 0.97s`）
  - 诊断：warning 0，error 0
  - 产物：`r275-lab.exe` 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`
- 测试命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
  - 退出码 0，耗时 400,720 ms（约 6 分 41 秒）
  - 26 个 suite，**2,053 passed / 0 failed / 0 ignored / 2,053 total**；命名通过行 2,053，命名失败行 0
  - `contracts::*`（parity）：**1,819 passed / 0 failed / 1,819 total**
  - 诊断：warning 0，error 0，panic 0
- 非零测试 suite 分布：`authorization` 3、`combined` 4、`crawl` 10、`crawl_catalog` 6、`desktop` 6、`download` 92、`gallery` 15、`gate` 1、`latency` 1、`login` 3、`matrix` 9、`pairs_pixels` 3、`pairs_round` 8、`parity` 1,819、`projection` 4、`review` 6、`review_misc` 29、`scale` 1、`static_formats` 2、`storage` 13、`storage_full` 5、`storage_package` 13；零测试 suite：`src/lib.rs`、`src/bin/native-l0.rs`、`src/main.rs`、`doc-tests/r275_lab`

## B30 契约与回归对比

- B30 契约（`astra-b30/contracts.csv`）：唯一入口 **118/118 通过**，失败 0，缺失 0；EA 关联表 **136/136 通过**，失败 0
  - 模块分布：`contracts::artist_boundaries` 23/23、`contracts::inventory` 47/47、`contracts::issue_boundaries` 38/38、`contracts::priority_boundaries` 10/10
- 与上一轮 B30 FAIL 对比：上一轮 2,042 passed / 11 failed；本轮 2,042 项全部保留通过（missing 0），11 项失败全部转绿（new pass 11，new fail 0）
  - 转绿项：`contracts::issue_boundaries::{distinct_owners, five_seconds_not_a_deadline, immediate_interaction, keyboard_after_edit, keyboard_retained, no_destructive_press, no_drawer_redirect, no_scroll_lock, reopen_without_delay, select_without_join, wheel_below_rows}`
- 与 B29 基线对比：B29 1,935 passed / 0 failed；本轮保留 1,935 项全部通过（missing 0），新增 B30 118 项全部通过（new fail 0）

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release`、`cargo test --release`
- 未修改 `.data/r275.db`：门禁前后长度均为 8,794,128,384 B，mtime 均为 `2026-12-27T05:24:04.4182478Z`，SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`
- 未启动、停止或重启生产服务；3001 端口监听前后均为 0
- 主工作区 `git status --short --branch` 门禁前后均为 433 行，差异 0；未暂存、提交、发布或清理并行工作区改动
- 隔离目录既有 `target/` 前后均为 2,115 文件 / 634,911,180 B，未清空、未删除；`tmp\pure-rust-parity-target` 前后均为 6,225 文件，字节数 3,094,329,309 → 3,094,351,325（+22,016 B，文件数变化 0）

## 证据索引

本轮全部证据位于新路径 [group-rust-b30-rerun-20261228](group-rust-b30-rerun-20261228/)：脚本 [phase1-sync.ps1](group-rust-b30-rerun-20261228/phase1-sync.ps1)、[run-gate.ps1](group-rust-b30-rerun-20261228/run-gate.ps1)、[phase2-post.ps1](group-rust-b30-rerun-20261228/phase2-post.ps1)；日志目录 [logs/](group-rust-b30-rerun-20261228/logs/)（`native-l0-initial/final`、`rust-build`、`rust-test` 的 stdout/stderr 及三段执行日志）；结果 JSON 包括 `prestate.json`、`poststate.json`、`scope-summary.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`native-size.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`、`b30-contracts-results.json`、`previous-b30-tests-results.json`、`previous-b29-tests-results.json`、`candidate-hashes-before.json`、`candidate-hashes-after-gate.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`、`runner-before.json`、`runner-after.json`、`binaries.json`。上一轮 B30 报告副本保留于 [previous-group-rust-b30-report.md](group-rust-b30-rerun-20261228/previous-group-rust-b30-report.md)，上一轮证据目录 [group-rust-b30-20261228](group-rust-b30-20261228/) 未改动。

## 最终判定

**PASS（B30 Rust-only 门禁复跑）。** 固定 runner 按 `scope-b30` 增量同步 253 项（复制 1、未改 252），runner `native/` 253 项且 `missing/extras/hashMismatches=0`；20,000 B 限制检查 253 项（非豁免 252 项）、超限 0、最大 19,804 B；`native-l0` 初检与终检均为 253/253；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 0，**2,053/2,053 通过（0 失败，0 ignored），parity 1,819/1,819**；上一轮 11 项失败全部转绿，B29 既有 1,935 项无回归，B30 契约 118/118、EA 关联 136/136；生产库哈希与端口状态前后不变；未运行 Node 测试，未提交未发布。

PASS：Rust 2,053/2,053 通过（parity 1,819/1,819），native-l0 253/253，20 KB 超限 0，失败项 0。
