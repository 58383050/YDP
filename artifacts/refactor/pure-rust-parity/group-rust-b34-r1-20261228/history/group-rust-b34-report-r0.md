# Group 级 Rust 门禁事实报告（B34）

2026-12-28 02:52–03:03 CST · Group（`group/group`）· HEAD `1b4311b3` 加当前未提交 B34 工作区 · Rust `1.100.1`

## 结论

**FAIL（B34 Rust-only 门禁）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b34.txt` 增量同步 265 项：仅复制缺失或哈希变化的 7 项（2 新增 + 5 改动），其余 258 项哈希一致；同步后与门禁后 runner `native/` 均为 265 项，`missing/extras/hashMismatches=0`。20,000 B 文件大小门禁检查 265 项（非豁免 264 项），超限 0，最大 19,804 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **265/265 PASS**；Rust release 构建退出 0、0 warning / 0 error（本轮 7 项变更全部位于 `native/tests/`，构建产物 `r275-lab.exe`、`native-l0.exe` 哈希与 B33 相同）；全量 `cargo test --release` 退出 **101**，**2,717/2,718 通过，1 失败，0 ignored**，其中 `parity` **2,043/2,044**（1 失败）、`ledger` **440/440**。唯一失败项为 B34 新增契约用例 `contracts::inventory::selected_task::history_identity`（EA-SUP-12，`native/tests/contracts/inventory/selected_task.rs#L123`），在 `tests/desktop_fixture/mod.rs:12:5` panic，错误为 `Error: "没有可见控件 查看任务 #73"`；隔离目录单独重跑 3/3 均确定性失败（每次 `0 passed; 1 failed`，约 1 秒，同一错误）。B33 既有 2,509 项全部保持通过（`missing=0`）；B34 新增 209 项（173 ledger + 36 parity）中 208 通过、1 失败；B34 契约表 208 个唯一入口 207/208 通过（1 失败）、208 条 EA 关联行 207/208 通过；补充对照 3 行 / 1 个唯一入口 1/1 通过。36 项只读输入在 runner 与主工作区均与清单哈希一致且门禁前后未变；生产库哈希与 3001 端口监听状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b34.txt`（265 项，去重后 265，SHA-256 `D0D8463CA7BE2E7915128A559941FFA7FAC251E021F87E151EA990D2645A5D68`）
- 相对 `scope-b33.txt`（263 项）：新增 2 项、声明大小变更 5 项、移除 0 项、重复路径 0
  - 新增：`native/tests/result_rules/mod.rs`（14,022 B）、`native/tests/result_rules/paging.rs`（2,186 B）
  - 变更：`native/tests/contracts/catalog/batch_evidence.rs` 5,964 → 6,569 B、`native/tests/contracts/catalog/participants.rs` 8,688 → 10,310 B、`native/tests/contracts/inventory/dashboard.rs` 6,343 → 7,070 B、`native/tests/contracts/inventory/selected_task.rs` 8,223 → 9,104 B、`native/tests/ledger.rs` 16,341 → 16,576 B
  - 清单声明长度与实际长度不一致 0；主工作区清单文件缺失 0
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线（`CARGO_NET_OFFLINE=true`）、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；隔离目录既有 `D:\tmp\r275-l2-runner\target\` 保留且未清空、未删除
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试，并在主工作区新证据路径写入事实记录

## 增量同步与哈希校验

- 逐项比较主工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 缺失复制 2 项：`native/tests/result_rules/mod.rs`（`51C30733C305…`）、`native/tests/result_rules/paging.rs`（`827FCD9C6FDC…`）
  - 哈希变化复制 5 项：`native/tests/contracts/catalog/batch_evidence.rs`（`24ECB88B14D1…` → `A68576A5BDCF…`）、`native/tests/contracts/catalog/participants.rs`（`1546AC12415D…` → `351764DECE1C…`）、`native/tests/contracts/inventory/dashboard.rs`（`94EC48CBC383…` → `C1026D432D88…`）、`native/tests/contracts/inventory/selected_task.rs`（`BB4D9BCC2B6E…` → `B357ABFF4CFE…`）、`native/tests/ledger.rs`（`A77B3B4B1C6C…` → `1F5087E69F43…`）
  - 未改动 258 项；源文件缺失 0，清单重复路径 0
- 同步后校验：runner `native/` 265 项；`missing=0`、`extras=0`、`hashMismatches=0`
- 门禁后复核：runner `native/` 265 项；`missing=0`、`extras=0`、`hashMismatches=0`；主工作区 265 项候选哈希较门禁前变化 0；`scope-b34.txt` SHA-256 未变
- 只读输入（`astra-b34/readonly-inputs.txt`，36 项：`_intake/extracted` 32、`ledger/` 3（含新增 `ledger/DECISION_LEDGER.md`）、`sources/frozen` 1）：
  - 门禁前：runner 缺失 0、哈希不符 0；主工作区缺失 0、哈希不符 0；runner 与主工作区差异 0
  - 门禁后：同上，且门禁前后 runner/主工作区哈希变化 0

## 文件大小门禁（<= 20,000 B）

- 检查清单 265 项；非豁免 264 项，豁免 1 项（`native/Cargo.lock`，104,558 B，沿用既有豁免规则）
- 超限 0；清单声明长度与实际长度不匹配 0
- 最大非豁免文件：`native/tests/download.rs`，19,804 B（声明 19,804 B）
- 本轮同步的 7 项大小：`ledger.rs` 16,576 B、`result_rules/mod.rs` 14,022 B、`participants.rs` 10,310 B、`selected_task.rs` 9,104 B、`dashboard.rs` 7,070 B、`batch_evidence.rs` 6,569 B、`result_rules/paging.rs` 2,186 B；全部 <= 20,000 B 且与清单声明一致

## native-l0 检查

- 命令：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe D:\program files\tools\codeg-YDP\artifacts\refactor\pure-rust-parity\scope-b34.txt`，cwd `D:\tmp\r275-l2-runner`
- 初检：退出 0，**265/265 OK**（`OK` 行 265、非 `OK` 行 0），耗时 1,114 ms
- 终检（构建与全量测试后）：退出 0，**265/265 OK**（`OK` 行 265、非 `OK` 行 0），耗时 1,038 ms
- 二进制：`native-l0.exe` 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`（初检/终检相同，且与 B33 相同）

## Rust release 构建与全量测试

- 构建命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`，退出 0，耗时 1,078 ms，**0 warning / 0 error**
  - `r275-lab.exe`：41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`（与 B33 相同）
  - 说明：本轮 7 项同步文件全部在 `native/tests/`，`src/` 无变更，release 构建为缓存命中增量（`Finished release profile in 0.92s`）
- 测试命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`，退出 **101**，耗时 469,120 ms（约 7 分 49 秒）
- 汇总：27 个测试目标汇总行；**2,717 passed / 1 failed / 0 ignored / 2,718 total**；具名通过行 2,717、具名失败行 1
- 关键套件：
  - `tests/parity.rs`：**2,043/2,044** 通过，1 失败，0 ignored，耗时 348.92 s
  - `tests/ledger.rs`：**440/440** 通过，0 失败，0 ignored，耗时 0.59 s
- 失败项（唯一）：
  - 用例：`contracts::inventory::selected_task::history_identity`（`tests/parity.rs`，契约 EA-SUP-12，定义 `native/tests/contracts/inventory/selected_task.rs#L123`，本批新增）
  - 失败位置：`tests/desktop_fixture/mod.rs:12:5`（`run()` 内 `assert!(r.status.success(), ...)`），`r275-lab` 退出非 0
  - 错误：`Error: "没有可见控件 查看任务 #73"`
  - 动作序列（`EA-SUP-12`）：`["next","click=1170,415","label=查看任务 #73","visible=任务 #73 · 画师 #1","visible=状态 failed_retryable · 失败 3 次","visible=Y   failed_retryable   1 项   失败 3 次","label=收起详情","absent=任务 #73 · 画师 #1","back","label=查看任务 #82","visible=任务 #82 · 画师 #2","absent=任务 #73 · 画师 #1","click=988,32","click=988,32","visible=任务 #82 · 画师 #2","back","label=查看任务 #73","visible=任务 #73 · 画师 #1","visible=状态 failed_retryable · 失败 3 次","visible=D   done   1 项   失败 0 次","visible=目录任务","url="]`
  - 失败时点：`back` 之后的第二个 `label=查看任务 #73`（第 16 个动作）无法定位；最后绘制帧为 `artist=Studio 01 ... page=2/4 count=40 first=41 painted=true panel=None`（面板已关闭），此前 `click=988,32` 两次切换后 `panel=Some(Crawl)` → `back` → `panel=None`
  - 确定性复跑：在隔离目录仅运行该用例 3 次，退出码均 101，均 `0 passed; 1 failed; 2043 filtered out`，耗时 1.01 s / 0.97 s / 1.05 s，错误均为 `Error: "没有可见控件 查看任务 #73"`；日志见 `logs/history-identity-rerun-{1,2,3}.log` 与 `logs/history-identity-rerun-summary.log`
- 测试诊断：0 warning；3 条 error 行（`Error: "没有可见控件 查看任务 #73"`、`error: test failed, to rerun pass --test parity`、`error: 1 target failed:`）；1 条 panic 行（`tests/desktop_fixture/mod.rs:12:5`）

## B34 契约与基线核对

- B34 契约表（`astra-b34/contracts.csv`，208 行 / 208 个唯一 TestId）：**207 通过 / 1 失败 / 0 缺失**；EA 关联行 **208 行，207 通过，1 失败**
  - 唯一入口分布：`result_rules::*` 173（全部通过）、`contracts::catalog::participants::*` 20（全部通过）、`contracts::catalog::batch_evidence::*` 9（全部通过）、`contracts::inventory::selected_task::*` 6（5 通过 + 1 失败 `history_identity`）
  - 失败入口：`contracts::inventory::selected_task::history_identity`（EA-SUP-12，1 条关联行）
  - 与 B33 契约表重叠 0 项，208 项均为本批新增
- 补充对照（`astra-b34/supplemental.csv`，3 行 / 1 个唯一 TestId）：**1/1 通过**；该入口 `contracts::inventory::dashboard::alternating_exits_keep_the_scrolled_gallery_and_request_history` 不在契约表中，通过
- 本批新增入口合计 209（契约表 208 + 仅补充 1）：**208 通过 / 1 失败**
  - 实际新增通过分布：`result_rules::*` 173、`contracts::catalog::participants::*` 20、`contracts::catalog::batch_evidence::*` 9、`contracts::inventory::selected_task::*` 5、`contracts::inventory::dashboard::*` 1
  - 实际新增失败：`contracts::inventory::selected_task::history_identity` 1
- 与 B33 基线（`group-rust-b33-20261228`，2,509 通过）对比：既有 2,509 项全部保留通过（`missing=0`，`prevFailed=0`），新增 208 通过、1 失败（`newFail=1`）
- 与 B32 基线（`group-rust-b32-20261228`，2,354 通过）对比：既有 2,354 项全部保留通过（`missing=0`），新增 363 通过、1 失败

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release`、`cargo test --release` 以及失败用例的 Rust 定向复跑
- 未修改 `.data/r275.db`：门禁前后长度均为 8,794,128,384 B，mtime 均为 `2026-12-27T05:24:04.4182478Z`，SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`
- 未启动、停止或重启生产服务；3001 端口监听前后均为 0
- 主工作区 `git status --short --branch` 门禁前后均为 430 行，差异 0；未暂存、提交、发布或清理并行工作区改动（本报告写入后新增 1 个未跟踪报告文件）
- 隔离目录既有 `target/` 前后均为 2,115 文件 / 634,911,180 B，未清空、未删除；`tmp\pure-rust-parity-target` 由 6,232 文件 / 3,096,301,149 B 增至 6,232 文件 / 3,096,404,293 B（0 文件 / +103,144 B，为测试产物更新）

## 证据索引

本轮全部证据位于新路径 [group-rust-b34-20261228](group-rust-b34-20261228/)：脚本 [phase1-sync.ps1](group-rust-b34-20261228/phase1-sync.ps1)、[run-gate.ps1](group-rust-b34-20261228/run-gate.ps1)、[phase2-post.ps1](group-rust-b34-20261228/phase2-post.ps1)；日志目录 [logs/](group-rust-b34-20261228/logs/)（`phase1-sync`、`phase2-post`、`run-gate`、`native-l0-initial/final`、`rust-build`、`rust-test`、`history-identity-rerun-1/2/3` 与 `history-identity-rerun-summary` 的 stdout/stderr）；结果 JSON 包括 `prestate.json`、`poststate.json`、`scope-summary.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`native-size.json`、`readonly-inputs-before.json`、`readonly-inputs-after.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`、`b34-contracts-results.json`、`previous-b33-tests-results.json`、`previous-b32-tests-results.json`、`candidate-hashes-before.json`、`candidate-hashes-after-gate.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`、`runner-before.json`、`runner-after.json`、`binaries.json`。

## 最终判定

**FAIL（B34 Rust-only 门禁）。** 固定 runner 按 `scope-b34` 增量同步 265 项（复制 7、未改 258），runner `native/` 265 项且 `missing/extras/hashMismatches=0`；20,000 B 限制检查 265 项（非豁免 264 项）、超限 0、最大 19,804 B；`native-l0` 初检与终检均为 265/265；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 101，**2,717/2,718 通过（1 失败，0 ignored），parity 2,043/2,044、ledger 440/440**；B34 契约 207/208、EA 关联行 207/208、补充对照 1/1（补充入口通过）；B33 既有 2,509 项无回归，B34 新增 209 项中 208 通过、1 失败（`contracts::inventory::selected_task::history_identity`，EA-SUP-12，确定性失败，`Error: "没有可见控件 查看任务 #73"`）；36 项只读输入哈希一致且未变；生产库哈希与端口状态前后不变；未运行 Node 测试，未提交未发布。

FAIL：Rust 2,717/2,718 通过（parity 2,043/2,044，ledger 440/440），native-l0 265/265，20 KB 超限 0；失败 1 项：contracts::inventory::selected_task::history_identity（EA-SUP-12，确定性失败，Error: "没有可见控件 查看任务 #73"）。