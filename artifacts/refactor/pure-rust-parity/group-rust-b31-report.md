# Group 级 Rust 门禁事实报告（B31 复跑）

2026-12-28 01:36–01:45 CST · Group（`group/group`）· HEAD `44046a3` 加当前未提交 B31 工作区 · Rust `1.100.1`

## 结论

**PASS（B31 Rust-only 门禁复跑）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b31.txt` 增量同步 258 项：仅复制哈希变化的 `native/tests/contracts/inventory/dashboard.rs` 1 项，其余 257 项哈希一致；同步后与门禁后 runner `native/` 均为 258 项，`missing/extras/hashMismatches=0`。20,000 B 文件大小门禁检查 258 项（非豁免 257 项），超限 0，最大 19,804 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **258/258 PASS**；Rust release 构建退出 0、0 warning / 0 error；全量 `cargo test --release` 退出 0，**2,163/2,163 通过，0 失败，0 ignored**，其中 `parity` **1,929/1,929** 通过。Astra 修复的唯一测试契约项 `contracts::inventory::dashboard::dashboard_returns_to_detail`（EA-277-06）本轮已通过；B30 既有 2,053 项全部保持通过（missing 0），B31 新增 110 项全部通过。生产库哈希与 3001 端口监听状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b31.txt`（258 项，去重后 258，SHA-256 `1AF4A3D3D1D9F5DE7E0E075B2E541D3B5E5FFEAE6FEE25AFC64461FA486987A5`）
- 相对 `scope-b30.txt`：新增 5 项、声明大小变更 4 项、移除 0 项；`dashboard.rs` 属于新增 5 项之一，Astra 修复后为 5,480 B
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；隔离目录既有 `D:\tmp\r275-l2-runner\target\` 保留且未清空、未删除
- 修复来源：Astra 的 B31 仪表盘退出契约修正；仅修改测试契约 `native/tests/contracts/inventory/dashboard.rs`（5,370 → 5,480 B），产品未改
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试，并在主工作区新证据路径写入事实记录

## 增量同步与哈希校验

- 逐项比较主工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 哈希变化复制 1 项：`native/tests/contracts/inventory/dashboard.rs`（5,480 B；`B95477ABE1F74E7B763A8C771D8C55D3AF90333D1C249EF525C84DC3EEC7CA9B` → `486E0F53BD00C54A9E10ADB3640AFD8A3387A8C9C4F2378C7897A891F66CE55F`）
  - 未改动 257 项；源文件缺失 0，清单重复路径 0
- 同步后校验：runner `native/` 258 项；`missing=0`、`extras=0`、`hashMismatches=0`
- 门禁后复核：runner `native/` 258 项；`missing=0`、`extras=0`、`hashMismatches=0`；主工作区 258 项候选哈希较门禁前变化 0；`scope-b31.txt` SHA-256 未变

## 文件大小门禁（<= 20,000 B）

- 检查清单 258 项；非豁免 257 项，豁免 1 项（`native/Cargo.lock`，104,558 B，沿用既有豁免规则）
- 超限 0；清单声明长度与实际长度不匹配 0
- 最大非豁免文件：`native/tests/download.rs`，19,804 B（声明 19,804 B）
- 本轮同步的 `native/tests/contracts/inventory/dashboard.rs` 为 5,480 B，未超限

## native-l0 检查

- 初检（既有 release 二进制）：退出 0，**258/258 OK**，非 OK 行 0，耗时 1,107 ms
- 终检（release 构建后）：退出 0，**258/258 OK**，非 OK 行 0，耗时 1,048 ms
- 检查二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`，1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：0；耗时 1,083 ms（命中既有缓存）；0 warning / 0 error
- 产物：
  - `r275-lab.exe`：41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`
  - `native-l0.exe`：1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`

## 全量 Rust 测试

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：0；耗时 437,007 ms（约 7 分 17 秒）；0 warning / 0 error / 0 panic
- 汇总：**26 个 summary / 26 个 suite；2,163 passed；0 failed；0 ignored；0 filtered out；总计 2,163/2,163**
- `parity` 套件：**1,929/1,929 通过**，0 失败，耗时 320.08 s
- 非零测试 suite 分布：`authorization` 3、`combined` 4、`crawl` 10、`crawl_catalog` 6、`desktop` 6、`download` 92、`gallery` 15、`gate` 1、`latency` 1、`login` 3、`matrix` 9、`pairs_pixels` 3、`pairs_round` 8、`parity` 1,929、`projection` 4、`review` 6、`review_misc` 29、`scale` 1、`static_formats` 2、`storage` 13、`storage_full` 5、`storage_package` 13
- 零测试 suite：`src/lib.rs`、`src/bin/native-l0.rs`、`src/main.rs`、`doc-tests/r275_lab`

## B31 契约与回归对比

- B31 契约（`astra-b31/contracts.csv`，109 个唯一入口）：**109 通过 / 0 失败 / 0 缺失**；EA 关联行 **109 行，109 通过，0 失败**
- 上一轮唯一失败项 `contracts::inventory::dashboard::dashboard_returns_to_detail`（EA-277-06）本轮通过
- B31 新增 parity 用例共 **110 项**（较 B30 基线新增）：**110 通过 / 0 失败**
- 与 B30 基线（`group-rust-b30-rerun-20261228`）对比：B30 既有 2,053 项全部保留通过（`missing=0`），`prevFailed=0`；新增 110 项全部通过
- 与 B29 基线（`group-rust-b29-20261228`）对比：B29 既有 1,935 项全部保留通过（`missing=0`）；新增 228 项全部通过

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release`、`cargo test --release`
- 未修改 `.data/r275.db`：门禁前后长度均为 8,794,128,384 B，mtime 均为 `2026-12-27T05:24:04.4182478Z`，SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`
- 未启动、停止或重启生产服务；3001 端口监听前后均为 0
- 主工作区 `git status --short --branch` 门禁前后均为 437 行，差异 0；未暂存、提交、发布或清理并行工作区改动
- 隔离目录既有 `target/` 前后均为 2,115 文件 / 634,911,180 B，未清空、未删除；`tmp\pure-rust-parity-target` 前后均为 6,225 文件 / 3,094,568,731 B，文件数与字节数变化均为 0
- 上一轮 FAIL 报告已原样保留为 [group-rust-b31-report-r1-20261228.md](group-rust-b31-report-r1-20261228.md)；上一轮证据目录 [group-rust-b31-20261228](group-rust-b31-20261228/) 未改动

## 证据索引

本轮全部证据位于新路径 [group-rust-b31-rerun-20261228](group-rust-b31-rerun-20261228/)：脚本 [phase1-sync.ps1](group-rust-b31-rerun-20261228/phase1-sync.ps1)、[run-gate.ps1](group-rust-b31-rerun-20261228/run-gate.ps1)、[phase2-post.ps1](group-rust-b31-rerun-20261228/phase2-post.ps1)；日志目录 [logs/](group-rust-b31-rerun-20261228/logs/)（`native-l0-initial/final`、`rust-build`、`rust-test` 的 stdout/stderr）；结果 JSON 包括 `prestate.json`、`poststate.json`、`scope-summary.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`native-size.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`、`b31-contracts-results.json`、`previous-b30-tests-results.json`、`previous-b29-tests-results.json`、`candidate-hashes-before.json`、`candidate-hashes-after-gate.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`、`runner-before.json`、`runner-after.json`、`binaries.json`。

## 最终判定

**PASS（B31 Rust-only 门禁复跑）。** 固定 runner 按 `scope-b31` 增量同步 258 项（复制 1、未改 257），runner `native/` 258 项且 `missing/extras/hashMismatches=0`；20,000 B 限制检查 258 项（非豁免 257 项）、超限 0、最大 19,804 B；`native-l0` 初检与终检均为 258/258；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 0，**2,163/2,163 通过（0 失败，0 ignored），parity 1,929/1,929**；B31 契约 109/109、EA 关联行 109/109；B30 既有 2,053 项无回归，B31 新增 110 项全部通过；生产库哈希与端口状态前后不变；未运行 Node 测试，未提交未发布。

PASS：Rust 2,163/2,163 通过（parity 1,929/1,929），native-l0 258/258，20 KB 超限 0，无失败项。