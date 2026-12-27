# Group 侧 Rust 门禁事实报告（B37）

2026-12-28 04:56 CST ・ Group（`group/group`）・ HEAD `3654bf5e` 加当前未提交 B37 工作区 ・ Rust `1.100.1`

## 结论

**FAIL（B37 Rust-only 门禁）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b37.txt` 增量同步 282 项：复制 13 项（新增 9、哈希变更 4），未改 269 项，源文件缺失 0；同步后 runner `native/` 为 282 项，`missing/extras/hashMismatches=0`。20,000 B 文件大小门禁检查 282 项（`native/Cargo.lock` 沿用既有豁免，非豁免 281 项），超限 0，最大 19,804 B（`native/tests/download.rs`）。`native-l0` 初检与终检均为 **282/282 PASS**。Rust release 构建退出 0 且 0 warning / 0 error。全量 `cargo test --release` 退出 **101**：**3,179/3,180 通过、1 失败、0 ignored**，其中 `parity` **2,085/2,086**、`ledger` **855/855**、其余 **239/239**。唯一失败项为 B37 新增契约测试 `contracts::restored_reader::a_read_batch_stays_read_and_a_newer_batch_survives_both_backup_paths`（Astra `B37-10`），单测复跑稳定复现。上一轮 B36 既有 3,156 项全部保持通过，零回归。

## 执行范围与环境

- 批次：B37；本轮指令未指定单独 seq
- 主工作区：`D:\program files\tools\codeg-YDP`
- 隔离目录：`D:\tmp\r275-l2-runner`（固定）
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b37.txt`（282 项、去重 282、重复 0，SHA-256 `18829BA74E0166AEB9271FE205F43FF711BBD1C3B7F95F6C0227A3A0D4073514`）
- 相对 `scope-b36.txt`（273 项）：新增 9 项、声明大小变更 4 项、移除 0 项
  - 新增：`native/tests/contracts/album_sources.rs`、`native/tests/contracts/arrival_pages.rs`、`native/tests/contracts/failure_groups.rs`、`native/tests/contracts/login_formats.rs`、`native/tests/contracts/restored_reader.rs`、`native/tests/contracts/sustained.rs`、`native/tests/contracts/version_choice.rs`、`native/tests/pairs_pixels/reencoding.rs`、`native/tests/reverse_search/resume.rs`
  - 变更：`native/tests/contracts/mod.rs` 2,542 → 2,675 B；`native/tests/contracts/route_limits.rs` 6,489 → 6,500 B；`native/tests/pairs_pixels.rs` 3,317 → 3,372 B；`native/tests/reverse_search/mod.rs` 4,041 → 4,053 B
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线（`CARGO_NET_OFFLINE=true`）、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；隔离目录既有 `D:\tmp\r275-l2-runner\target\` 完整保留且未清空
- 本轮未修改任何 `native/` 产品、测试源码、生产数据或台账；仅在主工作区新增证据与报告，未暂存、未提交、未发布

## 门禁结果

### 1. 增量同步与哈希校验

- 同步前 runner `native/` 273 文件；同步后 282 文件
- 实际复制 13 项：缺失 9 项 + 哈希变更 4 项；未改 269 项；源文件缺失 0
- 复制明细：9 个新增测试文件（`album_sources.rs`、`arrival_pages.rs`、`failure_groups.rs`、`login_formats.rs`、`restored_reader.rs`、`sustained.rs`、`version_choice.rs`、`pairs_pixels/reencoding.rs`、`reverse_search/resume.rs`）与 4 个变更文件（`contracts/mod.rs`、`contracts/route_limits.rs`、`pairs_pixels.rs`、`reverse_search/mod.rs`）
- 同步后校验：runner `native/` 282 项，missing 0 / extras 0 / hashMismatches 0
- 门禁后复验：missing 0 / extras 0 / hashMismatches 0；主工作区 282 项候选文件哈希门禁前后变化 0

### 2. 文件大小门禁（<= 20 KB）

- 检查 282 项，非豁免 281 项，豁免 1 项（`native/Cargo.lock`，104,558 B，沿用既有豁免与 `native-l0` 规则）
- 超限 0；声明大小不一致 0
- 最大非豁免文件：`native/tests/download.rs` 19,804 B

### 3. native-l0 检查

- 初检：exit 0，**282/282 OK**，非 OK 行 0，耗时 1,117 ms
- 终检：exit 0，**282/282 OK**，非 OK 行 0，耗时 1,038 ms

### 4. Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 退出码 0，耗时 1,087 ms，0 warning / 0 error
- 产物：`r275-lab.exe` 41,827,840 B（SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`）；`native-l0.exe` 1,549,824 B（SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）

### 5. 全量 Rust 测试

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 退出码 **101**，耗时 501,454 ms；27 个测试目标 / 27 条 summary
- 合计：**3,179 passed / 1 failed / 0 ignored / 3,180 total**
- 分类：`parity` **2,085/2,086**（1 失败）；`ledger` **855/855**；其余 **239/239**
- 相对上一轮 B36（3,156 passed / 0 failed）：既有 3,156 项全部保持通过（missing 0）；新增通过 23 项、新增失败 1 项
- B37 契约映射（`astra-b37/contracts.csv` 24 行）：**23 passed / 1 failed / 0 missing**
- 失败项：
  - 测试：`contracts::restored_reader::a_read_batch_stays_read_and_a_newer_batch_survives_both_backup_paths`
  - 来源：`native/tests/contracts/restored_reader.rs`（Astra `B37-10`）
  - 失败输出：`thread 'contracts::restored_reader::a_read_batch_stays_read_and_a_newer_batch_survives_both_backup_paths' panicked at tests\desktop_fixture\mod.rs:12:5`；`peak=0 uploads=0 offset=0 page=0/0 count=0 first=0 painted=false artist=Studio 01 theme=light layout=masonry panel=None fullscreen=false visible=0 visited=0`；`Error: "没有可见控件 新站（Y）刚入流 1 张作品"`
  - 单测复跑：`cargo test --release --locked --manifest-path native/Cargo.toml --test parity contracts::restored_reader::a_read_batch_stays_read_and_a_newer_batch_survives_both_backup_paths -- --nocapture` 退出 101，0 passed / 1 failed / 2,085 filtered out，1.45 s，稳定复现
  - 说明：以上仅记录本轮输入差异与运行事实，不作根因或产品验收解释

### 6. 诊断汇总

- 测试日志：warnings 0；errors 3（均为失败输出：断言 `Error`、`error: test failed, to rerun pass --test parity`、`error: 1 target failed`）；panics 1（上述失败测试）
- 构建日志：warnings 0；errors 0

## 生产边界与工作区保护

- 未运行 Node 测试、Node 行为测试、浏览器测试或前端构建；本轮仅执行 PowerShell 同步/哈希/大小门禁、`native-l0`、`cargo build --release`、`cargo test --release` 与单测复跑（均为 Rust-only）
- 未修改 `.data/r275.db`：门禁前后长度均 8,794,128,384 B；mtime 均 `2026-12-27T05:24:04.4182478Z`；SHA-256 均 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`；unchanged=true
- 未启动、停止或重启生产服务：3001 端口监听数门禁前后均 0
- 主工作区 `git status --short --branch` 门禁前后均 437 行，差异 0；未暂存、未提交、未发布、未清理并行工作区改动
- 隔离目录既有 `D:\tmp\r275-l2-runner\target\` 前后均 2,115 文件 / 634,911,180 B，未清空、未删除、未改变
- `tmp\pure-rust-parity-target` 编译缓存保留并复用：前后均 6,232 文件，字节数由 3,096,618,765 增至 3,096,772,063（+153,298 B）
- 隔离目录 `native/` 在同步后、门禁后均为 282 文件且与 `scope-b37.txt` 完全一致；主工作区 282 项候选文件哈希门禁前后变化 0
- 只读输入（`astra-b37/readonly-inputs.txt` 37 项）：门禁前后 runner/repo 均 0 missing / 0 mismatch / 0 runnerRepoDiff，变化 0
- 本轮未修改任何产品、测试或生产数据；新增证据目录 `artifacts/refactor/pure-rust-parity/group-rust-b37-20261228/` 与报告 `artifacts/refactor/pure-rust-parity/group-rust-b37-report.md`；未覆盖历史报告

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b37-20261228/`：

- 脚本：`phase1-sync.ps1`、`run-gate.ps1`、`rerun-failing.ps1`、`phase2-post.ps1`
- 日志：`logs/phase1-sync.log`、`logs/run-gate.log`、`logs/phase2-post.log`、`logs/native-l0-initial.{stdout,stderr}.log`、`logs/native-l0-final.{stdout,stderr}.log`、`logs/rust-build.{stdout,stderr}.log`、`logs/rust-test.{stdout,stderr}.log`、`logs/rust-test-failing-rerun.{stdout,stderr}.log`
- 同步与边界 JSON：`prestate.json`、`poststate.json`、`scope-summary.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`candidate-hashes-before.json`、`candidate-hashes-after-gate.json`、`candidate-hashes-comparison.json`、`runner-before.json`、`runner-after.json`、`native-size.json`、`readonly-inputs-before.json`、`readonly-inputs-after.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`
- 门禁与测试 JSON：`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-build-diagnostics.json`、`binaries.json`、`rust-test.json`、`rust-test-failing-rerun.json`、`rust-results.json`、`rust-diagnostics.json`、`previous-b36-tests-results.json`、`b37-contracts-results.json`

## 最终判定

**FAIL（B37 Rust-only 门禁）。** 固定 runner 按 `scope-b37.txt` 增量同步 282 项（复制 13、未改 269），runner `native/` 282 项且 missing/extras/hashMismatches=0，20,000 B 大小门禁超限 0（非豁免 281 项，最大 19,804 B）；`native-l0` 初检与终检均 282/282 PASS；Rust release 构建退出 0 且 0 warning / 0 error；`cargo test --release` 退出 101，**3,179/3,180 通过**（parity 2,085/2,086、ledger 855/855、其余 239/239），失败项 1：`contracts::restored_reader::a_read_batch_stays_read_and_a_newer_batch_survives_both_backup_paths`（B37-10，单测复跑稳定复现）；B36 既有 3,156 项零回归；37 项只读输入、生产库、3001 端口、`runner\target\` 与候选哈希均保持不变；未运行任何 Node 测试，未提交、未发布。

FAIL：Rust 3,179/3,180 通过（parity 2,085/2,086、ledger 855/855、其余 239/239），失败项 1：B37-10 contracts::restored_reader::a_read_batch_stays_read_and_a_newer_batch_survives_both_backup_paths；native-l0 282/282，20 KB 超限 0。