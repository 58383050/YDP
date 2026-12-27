# Group 纯 Rust 门禁事实报告（B29 复跑）

2026-12-28 00:03–00:10 CST · Group（`group/group`）· HEAD `07a4982` 加当前未提交 B29 修复工作区 · Rust `1.100.1`

## 结论

**PASS（B29 Rust-only 门禁复跑）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b29.txt` 增量同步 249 项，仅复制哈希不一致的 1 项（`native/tests/contracts/task_history.rs`），其余 248 项未改动；同步后与门禁后 runner `native/` 均为 249 项，`missing/extras/hashMismatches=0`。20,000 B 文件大小门禁检查 248 个非豁免文件，超限 0，最大 19,804 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **249/249 PASS**；Rust release 构建退出 0，0 warning / 0 error；全量 `cargo test --release` 退出 0，**1,935/1,935 通过，0 失败，0 ignored**，其中 `parity` **1,701/1,701** 通过。B29 契约 46/46 唯一入口、244/244 EA 关联行全部通过；上轮唯一失败项 `contracts::task_history::save_failure_is_queryable_without_leaking_local_file_or_making_an_http_call` 本轮通过。生产库哈希与 3001 端口监听状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b29.txt`（249 项，去重后 249，SHA-256 `2C52826342283B449037633F08E1ED6A27662E0A45C451D8B83586C1119C17A2`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；隔离目录既有 `D:\tmp\r275-l2-runner\target\` 保留且未清空、未删除
- 本轮变更来源：新增 6 个测试文件 `native/tests/contracts/{library_copy,preview_lifetime,source_integrity,task_history}.rs`、`native/tests/portability/mod.rs`、`native/tests/reconciliation/mod.rs`；更新 4 个既有文件 `native/tests/contracts/mod.rs`、`native/tests/download.rs`、`native/tests/static_formats.rs`、`native/tests/storage_package.rs`；其余 239 项与 B28 runner 一致
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试

## 增量同步与哈希校验

- 逐项比较源工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 复制 1 项：`native/tests/contracts/task_history.rs`（6,982 B；`8E3C87B5AF7FC42DA0F2FD447F7777BF23D296F2204150DCD0AFBB6128F91223` → `E38ECE504F672FDE7D94337F4BE248C660B60958162575325E5354329F355871`）
  - 未改动 248 项
  - 源文件缺失 0，重复清单路径 0
- 同步后校验：runner `native/` 249 项；`missing=0`、`extras=0`、`hashMismatches=0`
- 门禁后复核：runner `native/` 仍 249 项；`missing=0`、`extras=0`、`hashMismatches=0`；主工作区 249 项候选哈希较门禁前变化 0
- 清单声明长度与实际长度不一致 0 项

## 文件大小门禁（<= 20,000 B）

- 检查清单 249 项；非豁免 248 项，豁免 1 项（`native/Cargo.lock`，104,558 B）
- 超限 0；声明长度不匹配 0
- 最大非豁免文件：`native/tests/download.rs`，19,804 B（声明 19,804 B）
- 本轮修复文件：`native/tests/contracts/task_history.rs`，6,982 B（声明 6,982 B）

## native-l0 检查

- 初检（既有 release 二进制）：退出 0，**249/249 OK**，非 OK 行 0，耗时 1,103 ms
- 终检（release 构建后）：退出 0，**249/249 OK**，非 OK 行 0，耗时 1,045 ms
- 检查二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`（1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）

## Rust release 构建与全量测试

- 构建命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
  - 退出码 0，耗时 1,101 ms（增量命中缓存，0.91s）；warning 0，error 0
  - 二进制：`r275-lab.exe` 41,827,840 B（SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`）；`native-l0.exe` 1,549,824 B（SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）
- 测试命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
  - 退出码 0，耗时 381,641 ms；26 个 suite，**1,935 passed / 0 failed / 0 ignored / 1,935 total**
  - 命名通过行 1,935，命名失败行 0；`contracts::*`（parity）1,701 passed / 0 failed / 1,701 total
  - 诊断：warning 0，error 0，panic 0
- 非零测试 suite 分布：`authorization` 3、`combined` 4、`crawl` 10、`crawl_catalog` 6、`desktop` 6、`download` 92、`gallery` 15、`gate` 1、`latency` 1、`login` 3、`matrix` 9、`pairs_pixels` 3、`pairs_round` 8、`parity` 1,701、`projection` 4、`review` 6、`review_misc` 29、`scale` 1、`static_formats` 2、`storage` 13、`storage_full` 5、`storage_package` 13；零测试 suite：`src/lib.rs`、`src/bin/native-l0.rs`、`src/main.rs`、`doc-tests/r275_lab`
- B29 契约核对：唯一入口 **46/46 通过**（0 失败、0 缺失）；EA 关联行 **244/244 通过**（0 失败）
- 与上轮 B29 FAIL 对比：上轮 1,934 passed / 1 failed；本轮 1,935 passed / 0 failed；上轮唯一失败项 `contracts::task_history::save_failure_is_queryable_without_leaking_local_file_or_making_an_http_call` 本轮已通过；上轮 1,934 个通过项全部保留通过，无回退
- 与 B28 基线对比：B28 1,891 passed / 0 failed；本轮保留 1,891 项全部通过，新增 B29 44 项全部通过，0 缺失、0 新失败

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release`、`cargo test --release`
- 未修改 `.data/r275.db`：门禁前后长度 8,794,128,384 B、mtime `2026-12-27T05:24:04.4182478Z`、SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213` 一致
- 未启动、停止或重启生产服务；端口 3001 监听前后均为 0
- 主工作区 `git status --short --branch` 门禁前后均 437 行，差异 0；未暂存、提交、发布或清理并行工作区改动
- 隔离目录既有 `target/` 前后均为 2,115 文件 / 634,911,180 B，未清空、未删除；`tmp\pure-rust-parity-target` 前后均为 6,225 文件 / 3,094,059,845 B（文件与字节变化均为 0，缓存命中未重写）

## 证据索引

本轮全部证据位于新路径 [group-rust-b29-20261228](group-rust-b29-20261228/)：脚本 [phase1-sync.ps1](group-rust-b29-20261228/phase1-sync.ps1)、[run-gate.ps1](group-rust-b29-20261228/run-gate.ps1)、[phase2-post.ps1](group-rust-b29-20261228/phase2-post.ps1)；日志目录 [logs/](group-rust-b29-20261228/logs/)（native-l0 初检/终检、rust-build、rust-test 的 stdout/stderr 及三段执行日志）；结果 JSON 包括 `prestate.json`、`poststate.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`native-size.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`、`b29-contracts-results.json`、`previous-tests-results.json`、`previous-b29-rerun-comparison.json`、`candidate-hashes-before.json`、`candidate-hashes-after-gate.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`。上轮 FAIL 证据保留于 [group-rust-b29-20261227](group-rust-b29-20261227/)，上轮报告副本保留于 [previous-group-rust-b29-report.md](group-rust-b29-20261228/previous-group-rust-b29-report.md)。

## 最终判定

**PASS（B29 Rust-only 门禁复跑）。** 固定 runner 按 `scope-b29` 增量同步 249 项（复制 1、未改 248），runner `native/` 249 项且 `missing/extras/hashMismatches=0`；20,000 B 限制检查 248 个非豁免文件、超限 0、最大 19,804 B；`native-l0` 初检与终检均为 249/249；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 0，**1,935/1,935 通过，0 失败，0 ignored**，`parity` 1,701/1,701，B29 唯一入口 46/46，EA 关联 244/244；上轮唯一失败项已修复并通过；生产库哈希与端口状态前后不变；未运行 Node 测试，未提交未发布。

PASS：Rust 1,935/1,935 通过，0 失败；native-l0 249/249；20 KB 超限 0。
