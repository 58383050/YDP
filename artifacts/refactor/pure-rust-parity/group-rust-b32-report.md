# Group 级 Rust 门禁事实报告（B32）

2026-12-28 02:07–02:17 CST · Group（`group/group`）· HEAD `d0ad56bf` 加当前未提交 B32 工作区 · Rust `1.100.1`

## 结论

**PASS（B32 Rust-only 门禁）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b32.txt` 增量同步 262 项：仅复制缺失或哈希变化的 7 项（4 新增 + 3 改动），其余 255 项哈希一致；同步后与门禁后 runner `native/` 均为 262 项，`missing/extras/hashMismatches=0`。20,000 B 文件大小门禁检查 262 项（非豁免 261 项），超限 0，最大 19,804 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **262/262 PASS**；Rust release 构建退出 0、0 warning / 0 error；全量 `cargo test --release` 退出 0，**2,354/2,354 通过，0 失败，0 ignored**，其中 `parity` **1,979/1,979**、`ledger` **141/141**。B31 既有 2,163 项全部保持通过（missing 0），B32 新增 191 项全部通过；B32 契约表 187 个唯一入口 187/187 通过、187 条 EA 关联行 187/187 通过，补充对照 7 个唯一入口 7/7 通过（4 个补充入口全过）。35 项只读输入在 runner 与主工作区均与清单哈希一致且门禁前后未变；生产库哈希与 3001 端口监听状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b32.txt`（262 项，去重后 262，SHA-256 `EB6DDF2EB19BD3F35DFDF11B5ED942E6B81859188A81BABA02B00D427CAF0502`）
- 相对 `scope-b31.txt`（258 项）：新增 4 项、声明大小变更 3 项、移除 0 项、重复路径 0
  - 新增：`native/tests/contracts/account_signals.rs`（5,087 B）、`native/tests/contracts/roster.rs`（9,275 B）、`native/tests/handoff/mod.rs`（3,485 B）、`native/tests/ledger.rs`（16,323 B）
  - 变更：`native/tests/contracts/attribution.rs` 10,035 → 10,246 B、`native/tests/contracts/binding_scope.rs` 6,958 → 7,098 B、`native/tests/contracts/mod.rs` 2,509 → 2,542 B
  - 清单声明长度与实际长度不一致 0；主工作区清单文件缺失 0
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线（`CARGO_NET_OFFLINE=true`）、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；隔离目录既有 `D:\tmp\r275-l2-runner\target\` 保留且未清空、未删除
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试，并在主工作区新证据路径写入事实记录

## 增量同步与哈希校验

- 逐项比较主工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 缺失复制 4 项：`native/tests/contracts/account_signals.rs`（`C1EAB73053F2…`）、`native/tests/contracts/roster.rs`（`7AB4CA6C17CE…`）、`native/tests/handoff/mod.rs`（`E64AD31B3B93…`）、`native/tests/ledger.rs`（`8D74880CC722…`）
  - 哈希变化复制 3 项：`native/tests/contracts/attribution.rs`（`ED5A79BDB157…` → `EAFD41ECAADE…`）、`native/tests/contracts/binding_scope.rs`（`547DEE9DF74F…` → `6F72606C589B…`）、`native/tests/contracts/mod.rs`（`87FBCA8757E6…` → `D5378BE982CB…`）
  - 未改动 255 项；源文件缺失 0，清单重复路径 0
- 同步后校验：runner `native/` 262 项（同步前 258 项）；`missing=0`、`extras=0`、`hashMismatches=0`
- 门禁后复核：runner `native/` 262 项；`missing=0`、`extras=0`、`hashMismatches=0`；主工作区 262 项候选哈希较门禁前变化 0；`scope-b32.txt` SHA-256 未变
- 只读输入（`astra-b32/readonly-inputs.txt`，35 项：`_intake/extracted` 32、`ledger/` 2、`sources/frozen` 1）：
  - 门禁前：runner 缺失 0、哈希不符 0；主工作区缺失 0、哈希不符 0；runner 与主工作区差异 0
  - 门禁后：同上，且门禁前后 runner/主工作区哈希变化 0（`ledger` 套件运行时只读）

## 文件大小门禁（<= 20,000 B）

- 检查清单 262 项；非豁免 261 项，豁免 1 项（`native/Cargo.lock`，104,558 B，沿用既有豁免规则）
- 超限 0；清单声明长度与实际长度不匹配 0
- 最大非豁免文件：`native/tests/download.rs`，19,804 B（声明 19,804 B）
- 本轮同步的 7 项大小：`ledger.rs` 16,323 B、`attribution.rs` 10,246 B、`roster.rs` 9,275 B、`binding_scope.rs` 7,098 B、`account_signals.rs` 5,087 B、`handoff/mod.rs` 3,485 B、`mod.rs` 2,542 B，均未超限

## native-l0 检查

- 初检（既有 release 二进制，门禁前）：退出 0，**262/262 OK**，非 OK 行 0，耗时 1,121 ms
- 终检（release 构建后）：退出 0，**262/262 OK**，非 OK 行 0，耗时 1,047 ms
- 检查二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`，1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`（初检与终检同一哈希；本轮产品源码未改，二进制未变）
- 输出逐行 `<path> <declared size> OK`

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：0；耗时 2,084 ms（命中既有缓存，cargo 报告 `Finished release profile [optimized] target(s) in 1.18s`）；0 warning / 0 error
- 产物：
  - `r275-lab.exe`：41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`
  - `native-l0.exe`：1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`

## 全量 Rust 测试

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：0；耗时 454,050 ms（约 7 分 34 秒）；0 warning / 0 error / 0 panic
- 汇总：**27 个 summary / 27 个 suite；2,354 passed；0 failed；0 ignored；0 filtered out；总计 2,354/2,354**；逐条测试名 `ok` 行 2,354、`FAILED` 行 0
- `parity` 套件：**1,979/1,979 通过**，0 失败，耗时 335.33 s
- `ledger` 套件（`tests/ledger.rs`）：**141/141 通过**，0 失败，耗时 0.21 s（含 `handoff::` 5 项）
- 非零测试 suite 分布（23 个）：`authorization` 3、`combined` 4、`crawl` 10、`crawl_catalog` 6、`desktop` 6、`download` 92、`gallery` 15、`gate` 1、`latency` 1、`ledger` 141、`login` 3、`matrix` 9、`pairs_pixels` 3、`pairs_round` 8、`parity` 1,979、`projection` 4、`review` 6、`review_misc` 29、`scale` 1、`static_formats` 2、`storage` 13、`storage_full` 5、`storage_package` 13
- 零测试 suite（4 个）：`src/lib.rs`、`src/bin/native-l0.rs`、`src/main.rs`、`doc-tests/r275_lab`
- 与预期一致：2,354 总计 = parity 1,979 + ledger 141 + 其余 234

## B32 契约与回归对比

- B32 契约（`astra-b32/contracts.csv`，187 行 / 187 个唯一 TestId：`parity` 47、`ledger` 140；176 条唯一 EA）：**187 通过 / 0 失败 / 0 缺失**；EA 关联行 **187 行，187 通过，0 失败**
- 补充对照（`astra-b32/supplemental.csv`，13 行 / 7 个唯一 TestId）：**7/7 通过**；其中 4 个补充入口（`ledger::handoff_preserves_every_original_record_and_text_digest`、`contracts::account_signals::shared_account_1103_does_not_count_voided_or_uncertain_events`、`contracts::roster::new_site_filter_does_not_add_an_owner_or_consume_the_badge`、`contracts::roster::mixed_release_counts_and_ack_exclude_rediscovery_and_other_owners`）全部通过，另 3 个与契约表重叠（`same_account`、`history_independent`、`no_hover_action`）亦全部通过。索引名 `ledger::` 前缀按实际 Rust 测试名 `handoff_preserves_every_original_record_and_text_digest` 匹配
- 本批新增入口合计 191（契约表 187 + 仅补充 4）：**191 通过 / 0 失败**
- 与 B31 基线（`group-rust-b31-rerun-20261228`，2,163 通过）对比：既有 2,163 项全部保留通过（`missing=0`），新增 191 项全部通过，`newFail=0`
  - 新增 191 项分布：`contracts::account_signals` 21、`contracts::roster` 24、`contracts::attribution` 3、`contracts::binding_scope` 2、`ledger` 141（其中 `handoff::` 5）
- 与 B30 基线（`group-rust-b30-rerun-20261228`，2,053 通过）对比：既有 2,053 项全部保留通过（`missing=0`），新增 301 项全部通过，`newFail=0`

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release`、`cargo test --release`
- 未修改 `.data/r275.db`：门禁前后长度均为 8,794,128,384 B，mtime 均为 `2026-12-27T05:24:04.4182478Z`，SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`
- 未启动、停止或重启生产服务；3001 端口监听前后均为 0
- 主工作区 `git status --short --branch` 门禁前后均为 431 行，差异 0；未暂存、提交、发布或清理并行工作区改动（本轮新增证据目录为未跟踪新路径，在预检快照前创建，故前后均计为同一行；本报告写入后为 432 行，唯一增量为本报告文件 `group-rust-b32-report.md`）
- 隔离目录既有 `target/` 前后均为 2,115 文件 / 634,911,180 B，未清空、未删除；`tmp\pure-rust-parity-target` 由 6,225 文件 / 3,094,568,731 B 增至 6,232 文件 / 3,096,188,407 B（+7 文件 / +1,619,676 B，为新增与重建的测试产物）
- 过程备注：首轮阶段二脚本在末尾摘要格式化与 `ledger::` 前缀截取（7 应为 8）上出错，导致补充入口 1 项误报 missing 且未打印摘要；修正脚本后重跑阶段二（退出 0），测试结果始终来自同一次 `cargo test --release` 运行，未重跑或改动测试

## 证据索引

本轮全部证据位于新路径 [group-rust-b32-20261228](group-rust-b32-20261228/)：脚本 [phase1-sync.ps1](group-rust-b32-20261228/phase1-sync.ps1)、[run-gate.ps1](group-rust-b32-20261228/run-gate.ps1)、[phase2-post.ps1](group-rust-b32-20261228/phase2-post.ps1)；日志目录 [logs/](group-rust-b32-20261228/logs/)（`phase1-sync`、`phase2-post`、`native-l0-initial/final`、`rust-build`、`rust-test` 的 stdout/stderr）；结果 JSON 包括 `prestate.json`、`poststate.json`、`scope-summary.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`native-size.json`、`readonly-inputs-before.json`、`readonly-inputs-after.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`、`b32-contracts-results.json`、`previous-b31-tests-results.json`、`previous-b30-tests-results.json`、`candidate-hashes-before.json`、`candidate-hashes-after-gate.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`、`runner-before.json`、`runner-after.json`、`binaries.json`。

## 最终判定

**PASS（B32 Rust-only 门禁）。** 固定 runner 按 `scope-b32` 增量同步 262 项（复制 7、未改 255），runner `native/` 262 项且 `missing/extras/hashMismatches=0`；20,000 B 限制检查 262 项（非豁免 261 项）、超限 0、最大 19,804 B；`native-l0` 初检与终检均为 262/262；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 0，**2,354/2,354 通过（0 失败，0 ignored），parity 1,979/1,979、ledger 141/141**；B32 契约 187/187、EA 关联行 187/187、补充对照 7/7（含 4 个补充入口）；B31 既有 2,163 项无回归，B32 新增 191 项全部通过；35 项只读输入哈希一致且未变；生产库哈希与端口状态前后不变；未运行 Node 测试，未提交未发布。

PASS：Rust 2,354/2,354 通过（parity 1,979/1,979，ledger 141/141），native-l0 262/262，20 KB 超限 0，无失败项。