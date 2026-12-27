# Group 级 Rust 门禁事实报告（B33）

2026-12-28 02:32–02:41 CST · Group（`group/group`）· HEAD `c647c2b7` 加当前未提交 B33 工作区 · Rust `1.100.1`

## 结论

**PASS（B33 Rust-only 门禁）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b33.txt` 增量同步 263 项：仅复制缺失或哈希变化的 7 项（1 新增 + 6 改动），其余 256 项哈希一致；同步后与门禁后 runner `native/` 均为 263 项，`missing/extras/hashMismatches=0`。20,000 B 文件大小门禁检查 263 项（非豁免 262 项），超限 0，最大 19,804 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **263/263 PASS**；Rust release 构建退出 0、0 warning / 0 error；全量 `cargo test --release` 退出 0，**2,509/2,509 通过，0 失败，0 ignored**，其中 `parity` **2,008/2,008**、`ledger` **267/267**。B32 既有 2,354 项全部保持通过（missing 0），B33 新增 155 项全部通过；B33 契约表 153 个唯一入口 153/153 通过、153 条 EA 关联行 153/153 通过，补充对照 4 行 / 2 个唯一入口 2/2 通过（2 个补充入口全过）；35 项只读输入在 runner 与主工作区均与清单哈希一致且门禁前后未变；生产库哈希与 3001 端口监听状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b33.txt`（263 项，去重后 263，SHA-256 `96A1BEE8003AB5F07464F16BEF2562B330F9AE02B919E341E791BF0DE40C25A4`）
- 相对 `scope-b32.txt`（262 项）：新增 1 项、声明大小变更 6 项、移除 0 项、重复路径 0
  - 新增：`native/tests/task_rules/mod.rs`（9,149 B）
  - 变更：`native/tests/contracts/columns.rs` 4,191 → 4,766 B、`native/tests/contracts/foreground_catalog.rs` 7,003 → 7,649 B、`native/tests/contracts/inventory/dashboard.rs` 5,480 → 6,343 B、`native/tests/contracts/inventory/incident.rs` 6,801 → 7,350 B、`native/tests/contracts/inventory/selected_task.rs` 6,336 → 8,223 B、`native/tests/ledger.rs` 16,323 → 16,341 B
  - 清单声明长度与实际长度不一致 0；主工作区清单文件缺失 0
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线（`CARGO_NET_OFFLINE=true`）、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；隔离目录既有 `D:\tmp\r275-l2-runner\target\` 保留且未清空、未删除
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试，并在主工作区新证据路径写入事实记录

## 增量同步与哈希校验

- 逐项比较主工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 缺失复制 1 项：`native/tests/task_rules/mod.rs`（`2593456CFDCD…`）
  - 哈希变化复制 6 项：`native/tests/contracts/columns.rs`（`92BC70048B0B…` → `2361BC715B3C…`）、`native/tests/contracts/foreground_catalog.rs`（`6A2E95D380E7…` → `0F0FFF1767D6…`）、`native/tests/contracts/inventory/dashboard.rs`（`486E0F53BD00…` → `94EC48CBC383…`）、`native/tests/contracts/inventory/incident.rs`（`E665873BE380…` → `9A1C6757A411…`）、`native/tests/contracts/inventory/selected_task.rs`（`8BA0F2329F83…` → `BB4D9BCC2B6E…`）、`native/tests/ledger.rs`（`8D74880CC722…` → `A77B3B4B1C6C…`）
  - 未改动 256 项；源文件缺失 0，清单重复路径 0
- 同步后校验：runner `native/` 263 项（同步前 262 项）；`missing=0`、`extras=0`、`hashMismatches=0`
- 门禁后复核：runner `native/` 263 项；`missing=0`、`extras=0`、`hashMismatches=0`；主工作区 263 项候选哈希较门禁前变化 0；`scope-b33.txt` SHA-256 未变
- 只读输入（`astra-b33/readonly-inputs.txt`，35 项：`_intake/extracted` 32、`ledger/` 2、`sources/frozen` 1）：
  - 门禁前：runner 缺失 0、哈希不符 0；主工作区缺失 0、哈希不符 0；runner 与主工作区差异 0
  - 门禁后：同上，且门禁前后 runner/主工作区哈希变化 0（`ledger` 套件运行时只读）

## 文件大小门禁（<= 20,000 B）

- 检查清单 263 项；非豁免 262 项，豁免 1 项（`native/Cargo.lock`，104,558 B，沿用既有豁免规则）
- 超限 0；清单声明长度与实际长度不匹配 0
- 最大非豁免文件：`native/tests/download.rs`，19,804 B（声明 19,804 B）
- 本轮同步的 7 项大小：`ledger.rs` 16,341 B、`task_rules/mod.rs` 9,149 B、`selected_task.rs` 8,223 B、`foreground_catalog.rs` 7,649 B、`incident.rs` 7,350 B、`dashboard.rs` 6,343 B、`columns.rs` 4,766 B，均未超限

## native-l0 检查

- 初检（既有 release 二进制，门禁前）：退出 0，**263/263 OK**，非 OK 行 0，耗时 1,116 ms
- 终检（release 构建后）：退出 0，**263/263 OK**，非 OK 行 0，耗时 1,034 ms
- 二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`，1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`，初检与终检同一哈希

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 工作目录：`D:\tmp\r275-l2-runner`；退出 0；耗时 2,084 ms；Cargo 输出 `Finished release profile [optimized] target(s) in 0.96s`
- 构建诊断：0 warning / 0 error
- 产物：
  - `r275-lab.exe`：41,827,840 B，mtime `2026-12-27T09:54:01.4716310Z`，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`
  - `native-l0.exe`：1,549,824 B，mtime `2026-12-27T09:32:18.9885656Z`，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`

## 全量 Rust 测试（cargo test --release）

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 工作目录：`D:\tmp\r275-l2-runner`；退出 0；耗时 461,083 ms（约 7 分 41 秒）
- 汇总：27 个测试结果行 / 27 个套件；**2,509 passed / 0 failed / 0 ignored / 0 measured**；具名通过行 2,509、具名失败行 0
- 测试诊断：0 warning / 0 error / 0 panic
- 关键套件：
  - `tests/parity.rs`：**2,008/2,008** 通过，0 失败，0 ignored，耗时 340.87 s
  - `tests/ledger.rs`：**267/267** 通过，0 失败，0 ignored，耗时 0.39 s

## B33 契约与基线核对

- B33 契约表（`astra-b33/contracts.csv`，153 行 / 153 个唯一 TestId）：**153 通过 / 0 失败 / 0 缺失**；EA 关联行 **153 行，153 通过，0 失败**
  - 其中 `ledger` 套件 126 个 `task_rules::` 入口（seq 260–330 规则交接）、`parity` 套件 27 个 `contracts::` 入口（`selected_task` 16、`incident` 8、`foreground_catalog` 3）
  - 与 B32 契约表重叠 0 项，153 项均为本批新增
- 补充对照（`astra-b33/supplemental.csv`，4 行 / 2 个唯一 TestId）：**2/2 通过**；其中 2 个补充入口（`contracts::inventory::dashboard::scrolled_page_keeps_textures_during_two_site_rescan`、`contracts::columns::five_columns_survive_dashboard_close_and_process_restart_without_a_new_request`）均不在契约表中且全部通过
- 本批新增入口合计 155（契约表 153 + 仅补充 2）：**155 通过 / 0 失败**
  - 实际新增通过分布：`task_rules::*` 126、`contracts::inventory::selected_task::*` 16、`contracts::inventory::incident::*` 8、`contracts::foreground_catalog::*` 3、`contracts::inventory::dashboard::*` 1、`contracts::columns::*` 1
- 与 B32 基线（`group-rust-b32-20261228`，2,354 通过）对比：既有 2,354 项全部保留通过（`missing=0`），新增 155 项全部通过，`newFail=0`
- 与 B31 基线（`group-rust-b31-rerun-20261228`，2,163 通过）对比：既有 2,163 项全部保留通过（`missing=0`），新增 346 项全部通过，`newFail=0`

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release`、`cargo test --release`
- 未修改 `.data/r275.db`：门禁前后长度均为 8,794,128,384 B，mtime 均为 `2026-12-27T05:24:04.4182478Z`，SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`
- 未启动、停止或重启生产服务；3001 端口监听前后均为 0
- 主工作区 `git status --short --branch` 门禁前后均为 431 行，差异 0；未暂存、提交、发布或清理并行工作区改动（本轮新增证据目录为未跟踪新路径，在预检快照前创建，故前后均计为同一行；本报告写入后为 432 行，唯一增量为本报告文件 `group-rust-b33-report.md`）
- 隔离目录既有 `target/` 前后均为 2,115 文件 / 634,911,180 B，未清空、未删除；`tmp\pure-rust-parity-target` 由 6,232 文件 / 3,096,188,407 B 增至 6,232 文件 / 3,096,301,149 B（0 文件 / +112,742 B，为重建的测试产物）

## 证据索引

本轮全部证据位于新路径 [group-rust-b33-20261228](group-rust-b33-20261228/)：脚本 [phase1-sync.ps1](group-rust-b33-20261228/phase1-sync.ps1)、[run-gate.ps1](group-rust-b33-20261228/run-gate.ps1)、[phase2-post.ps1](group-rust-b33-20261228/phase2-post.ps1)；日志目录 [logs/](group-rust-b33-20261228/logs/)（`phase1-sync`、`phase2-post`、`run-gate`、`native-l0-initial/final`、`rust-build`、`rust-test` 的 stdout/stderr）；结果 JSON 包括 `prestate.json`、`poststate.json`、`scope-summary.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`native-size.json`、`readonly-inputs-before.json`、`readonly-inputs-after.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`、`b33-contracts-results.json`、`previous-b32-tests-results.json`、`previous-b31-tests-results.json`、`candidate-hashes-before.json`、`candidate-hashes-after-gate.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`、`runner-before.json`、`runner-after.json`、`binaries.json`。

## 最终判定

**PASS（B33 Rust-only 门禁）。** 固定 runner 按 `scope-b33` 增量同步 263 项（复制 7、未改 256），runner `native/` 263 项且 `missing/extras/hashMismatches=0`；20,000 B 限制检查 263 项（非豁免 262 项）、超限 0、最大 19,804 B；`native-l0` 初检与终检均为 263/263；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 0，**2,509/2,509 通过（0 失败，0 ignored），parity 2,008/2,008、ledger 267/267**；B33 契约 153/153、EA 关联行 153/153、补充对照 2/2（含 2 个补充入口）；B32 既有 2,354 项无回归，B33 新增 155 项全部通过；35 项只读输入哈希一致且未变；生产库哈希与端口状态前后不变；未运行 Node 测试，未提交未发布。

PASS：Rust 2,509/2,509 通过（parity 2,008/2,008，ledger 267/267），native-l0 263/263，20 KB 超限 0，无失败项。
