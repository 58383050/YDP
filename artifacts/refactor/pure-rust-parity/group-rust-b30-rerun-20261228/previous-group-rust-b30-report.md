# Group 纯 Rust 门禁事实报告（B30）

2026-12-28 00:37–00:46 CST · Group（`group/group`）· HEAD `7f8d084` 加当前未提交 B30 测试迁移工作区 · Rust `1.100.1`

## 结论

**FAIL（B30 Rust-only 门禁）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b30.txt` 增量同步 253 项（复制 6 项：4 新增 + 2 哈希变化；未改 247 项），同步后与门禁后 runner `native/` 均为 253 项，`missing/extras/hashMismatches=0`。20,000 B 文件大小门禁检查 252 个非豁免文件，超限 0，最大 19,804 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **253/253 PASS**；Rust release 构建退出 0，0 warning / 0 error；全量 `cargo test --release` 退出 101，**2,042/2,053 通过，11 失败，0 ignored**，其中 `parity` **1,808/1,819** 通过、11 失败。11 项失败全部位于 B30 新增的 `contracts::issue_boundaries`，均在 `tests/contracts/issue_boundaries.rs:50:1` 宏调用处的 `pending items changed` 断言失败：实际 `left` 比预期 `right` 多出 `A01`（相似度检索）卡片，`right` 仅含 `A03`。B29 既有 1,935 项全部保持通过（missing 0），B30 新增 118 个入口中 107 通过、11 失败；B30 契约 118 个唯一入口 107/118 通过，136 条 EA 关联行 125/136 通过。生产库哈希与 3001 端口监听状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b30.txt`（253 项，去重后 253，SHA-256 `8D647BF81D3199868E582EDF74BCFBCB7E619AACEA9AF2160EFA4237888EE52F`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；隔离目录既有 `D:\tmp\r275-l2-runner\target\` 保留且未清空、未删除
- 本轮变更来源：B30 新增 4 个测试文件 `native/tests/contracts/{artist_boundaries,issue_boundaries,priority_boundaries}.rs`、`native/tests/contracts/inventory/surface_boundaries.rs`；更新 2 个既有模块 `native/tests/contracts/mod.rs`、`native/tests/contracts/inventory.rs`；其余 247 项与 B29 runner 一致
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试

## 增量同步与哈希校验

- 逐项比较源工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 复制 6 项：
    - 新增 `native/tests/contracts/artist_boundaries.rs`（8,940 B；`4DD2B340EC23FF0F3784D1CE29DF58E547E74B258A081F6A19665E3220B80D09`）
    - 新增 `native/tests/contracts/inventory/surface_boundaries.rs`（8,282 B；`B9A07F8018434EE9418997095F4CB97AC8D4E493B52A720186D2395B7641BAF5`）
    - 新增 `native/tests/contracts/issue_boundaries.rs`（5,818 B；`C46D6CB34D1756D92AB3283C1F6825B7C3CE0AD876E20301A9DCE9915A6D942B`）
    - 新增 `native/tests/contracts/priority_boundaries.rs`（9,182 B；`51CAB4C2E048EBC07EAC56BC22DB5DC8A120E46AEA613B993F502E9FCC937062`）
    - 更新 `native/tests/contracts/inventory.rs`（7,732 → 7,756 B；`4364489F8DF69EF883CE07525B441ADF81F746C6996EEE17ADF5D8C17F0DE92E` → `2C72654810AF9409F714EBAFF4A6934CA69734A0404E1D99933BF56480531294`）
    - 更新 `native/tests/contracts/mod.rs`（2,439 → 2,509 B；`1999825DD3AA808864ED614AC4186E82EC6617C46F686F8680A7BD49F33559F9` → `87FBCA8757E6BB5A829C4A56CE815DFFAE39C2A953A5F1F132775AE00509B51F`）
  - 未改动 247 项
  - 源文件缺失 0，重复清单路径 0
- 同步前 runner `native/` 249 项；同步后 253 项；`missing=0`、`extras=0`、`hashMismatches=0`
- 门禁后复核：runner `native/` 仍 253 项；`missing=0`、`extras=0`、`hashMismatches=0`；主工作区 253 项候选哈希较门禁前变化 0
- 清单声明长度与实际长度不一致 0 项

## 文件大小门禁（<= 20,000 B）

- 检查清单 253 项；非豁免 252 项，豁免 1 项（`native/Cargo.lock`，104,558 B，沿用 `native-l0` 既有豁免）
- 超限 0；声明长度不匹配 0
- 最大非豁免文件：`native/tests/download.rs`，19,804 B（声明 19,804 B）
- B30 新增模块最大：`native/tests/contracts/priority_boundaries.rs`，9,182 B
- 本轮新增/更新文件大小：`artist_boundaries.rs` 8,940 B、`surface_boundaries.rs` 8,282 B、`issue_boundaries.rs` 5,818 B、`priority_boundaries.rs` 9,182 B、`inventory.rs` 7,756 B、`mod.rs` 2,509 B

## native-l0 检查

- 初检（既有 release 二进制）：退出 0，**253/253 OK**，非 OK 行 0，耗时 1,112 ms
- 终检（release 构建后）：退出 0，**253/253 OK**，非 OK 行 0，耗时 1,055 ms
- 检查二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`（1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）

## Rust release 构建

- 构建命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
  - 退出码 0，耗时 2,105 ms（增量命中缓存）；warning 0，error 0
  - 二进制：`r275-lab.exe` 41,827,840 B（SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`）；`native-l0.exe` 1,549,824 B（SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）

## 全量 Rust 测试

- 测试命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
  - 退出码 101，耗时 404,788 ms；26 个 suite，**2,042 passed / 11 failed / 0 ignored / 2,053 total**
  - 命名通过行 2,042，命名失败行 11；`contracts::*`（parity）**1,808 passed / 11 failed / 1,819 total**
  - 其余 25 个 suite 全部通过，共 234 项；仅 `tests/parity.rs` 失败
  - 诊断：构建 warning 0 / error 0；测试运行器 warning 0；`error:` 行 2 条均为 cargo 对测试失败的收口信息（`error: test failed, to rerun pass \`--test parity\``、`error: 1 target failed:`）；`panicked at` 11 条与 11 个失败用例一一对应
- 与 B29 对照：B29 既有 1,935 项全部仍在当前通过集合中（missing 0）；B30 新增通过 107 项、新增失败 11 项
- B30 契约核对：`astra-b30/contracts.csv` 118 个唯一入口，107 通过 / 11 失败 / 0 缺失；136 条 EA 关联行，125 通过 / 11 失败
- 失败项（11/11 均在 `native/tests/contracts/issue_boundaries.rs`）：

| 测试入口 | EA | 位置 |
| --- | --- | --- |
| `contracts::issue_boundaries::distinct_owners` | EA-385-04 | `native/tests/contracts/issue_boundaries.rs#L51` |
| `contracts::issue_boundaries::no_drawer_redirect` | EA-386-04 | `native/tests/contracts/issue_boundaries.rs#L52` |
| `contracts::issue_boundaries::five_seconds_not_a_deadline` | EA-389-04 | `native/tests/contracts/issue_boundaries.rs#L56` |
| `contracts::issue_boundaries::immediate_interaction` | EA-403-04 | `native/tests/contracts/issue_boundaries.rs#L70` |
| `contracts::issue_boundaries::reopen_without_delay` | EA-404-04 | `native/tests/contracts/issue_boundaries.rs#L71` |
| `contracts::issue_boundaries::no_scroll_lock` | EA-410-06 | `native/tests/contracts/issue_boundaries.rs#L75` |
| `contracts::issue_boundaries::wheel_below_rows` | EA-415-05 | `native/tests/contracts/issue_boundaries.rs#L80` |
| `contracts::issue_boundaries::select_without_join` | EA-423-07 | `native/tests/contracts/issue_boundaries.rs#L83` |
| `contracts::issue_boundaries::keyboard_retained` | EA-425-05 | `native/tests/contracts/issue_boundaries.rs#L85` |
| `contracts::issue_boundaries::no_destructive_press` | EA-426-05 | `native/tests/contracts/issue_boundaries.rs#L86` |
| `contracts::issue_boundaries::keyboard_after_edit` | EA-427-06 | `native/tests/contracts/issue_boundaries.rs#L88` |

- 失败事实：11 项均在宏调用位置 `tests/contracts/issue_boundaries.rs:50:1` 报告 `EA-xxx pending items changed`（断言位于宏体第 44 行 `assert_eq!(feed(), before, ...)`）。实际 `left` 在 `A03` 之外多出 `A01`（`title=相似度检索`，含 1 或 2 个 `title=相似度待检索` 项）；预期 `right` 仅含 `A03`。本报告仅记录 Group 观测事实，根因定位与测试/产品修正交 Astra。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release`、`cargo test --release`
- 未修改 `.data/r275.db`：门禁前后长度 8,794,128,384 B、mtime `2026-12-27T05:24:04.4182478Z`、SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213` 一致
- 未启动、停止或重启生产服务；端口 3001 监听前后均为 0
- 主工作区 `git status --short --branch` 门禁前后均 430 行，差异 0（报告写入前快照）；未暂存、提交、发布或清理并行工作区改动
- 隔离目录既有 `target/` 前后均为 2,115 文件 / 634,911,180 B，未清空、未删除；`tmp\pure-rust-parity-target` 前后均为 6,225 文件，字节 3,094,059,845 → 3,094,329,309（文件变化 0，字节 +269,464）

## 证据索引

本轮全部证据位于新路径 [group-rust-b30-20261228](group-rust-b30-20261228/)：脚本 [phase1-sync.ps1](group-rust-b30-20261228/phase1-sync.ps1)、[run-gate.ps1](group-rust-b30-20261228/run-gate.ps1)、[phase2-post.ps1](group-rust-b30-20261228/phase2-post.ps1)；日志目录 [logs/](group-rust-b30-20261228/logs/)（`native-l0-initial/final`、`rust-build`、`rust-test` 的 stdout/stderr 及三段执行日志）；结果 JSON 包括 `prestate.json`、`poststate.json`、`scope-summary.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`native-size.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`、`b30-contracts-results.json`、`previous-tests-results.json`、`candidate-hashes-before.json`、`candidate-hashes-after-gate.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`、`runner-before.json`、`runner-after.json`、`binaries.json`。B29 对照日志保留于 [group-rust-b29-20261228](group-rust-b29-20261228/)。

## 最终判定

**FAIL（B30 Rust-only 门禁）。** 固定 runner 按 `scope-b30` 增量同步 253 项（复制 6、未改 247），runner `native/` 253 项且 `missing/extras/hashMismatches=0`；20,000 B 限制检查 252 个非豁免文件、超限 0、最大 19,804 B；`native-l0` 初检与终检均为 253/253；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 101，**2,042/2,053 通过，11 失败，0 ignored**，`parity` 1,808/1,819，B29 既有 1,935 项无回归，B30 契约 118 个唯一入口 107/118、136 条 EA 关联行 125/136；11 项失败全部为 `contracts::issue_boundaries` 的 `pending items changed`（实际多出 `A01`）；生产库哈希与端口状态前后不变；未运行 Node 测试，未提交未发布。

FAIL：Rust 2,042/2,053 通过，11 失败（全部为 `contracts::issue_boundaries`，EA-385-04、EA-386-04、EA-389-04、EA-403-04、EA-404-04、EA-410-06、EA-415-05、EA-423-07、EA-425-05、EA-426-05、EA-427-06）；parity 1,808/1,819；native-l0 253/253；20 KB 超限 0。
