# Group 层 Rust 门禁事实报告（B35）

2026-12-28 03:30–03:40 CST · Group（`group/group`）· HEAD `cc0d7cec` 加当前未提交 B35 工作区 · Rust `1.100.1`

## 结论

**PASS（B35 Rust-only 门禁）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b35.txt` 增量同步 266 项：仅复制哈希变化或缺失的 4 项，其余 262 项未改；同步后 runner `native/` 为 266 项，`missing/extras/hashMismatches=0`。20,000 B 文件大小门禁检查 266 项（`native/Cargo.lock` 沿用既有豁免，非豁免 265 项），超限 0，最大 19,804 B（`native/tests/download.rs`）；`native-l0` 初检与终检均为 **266/266 PASS**；Rust release 构建退出 0 且 0 warning / 0 error；全量 `cargo test --release` 退出 **0**，**2,882/2,882 通过，0 失败，0 ignored**，其中 `parity` **2,053/2,053**、`ledger` **595/595**、其余 **234/234**。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b35.txt`，266 项、去重 266、重复 0，SHA-256 `8AB336F11AF19A1A106DB7AFD38993106A5B87616C5E607D3020F374D0CA8BF5`
- 相对 `scope-b34.txt`（265 项）：新增 1 项、声明大小变更 3 项、移除 0 项
  - 新增：`native/tests/notice_rules/mod.rs`（16,511 B）
  - 变更：`native/tests/contracts/catalog/participants.rs` 10,310 → 11,082 B；`native/tests/contracts/inventory/dashboard.rs` 7,070 → 7,429 B；`native/tests/ledger.rs` 16,576 → 16,594 B
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线（`CARGO_NET_OFFLINE=true`）、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；隔离目录既有 `D:\tmp\r275-l2-runner\target\` 完整保留且未清空
- 本轮未修改任何 `native/` 产品、测试源码、生产数据或台账；仅在主工作区新路径写入证据与报告，未暂存、未提交、未发布

## 增量同步与哈希校验

- 同步前 runner `native/` 265 项；同步后 266 项
- 实际复制 4 项、未改 262 项、源文件缺失 0、清单重复路径 0
  - `native/tests/contracts/catalog/participants.rs`（hash 变化，`351764DE…` → `58CE5C53…`）
  - `native/tests/contracts/inventory/dashboard.rs`（hash 变化，`C1026D43…` → `ACC03CE8…`）
  - `native/tests/ledger.rs`（hash 变化，`1F5087E6…` → `155C5B4B…`）
  - `native/tests/notice_rules/mod.rs`（缺失，`0DCBF5EB…`）
- 同步后与门禁后复核均为：`runnerFileCount=266`、`missingCount=0`、`extraCount=0`、`hashMismatchCount=0`
- 主工作区 266 项候选文件哈希在门禁前后变化 0；`scope-b35.txt` 哈希未变
- 只读输入 36 项（`_intake/extracted` 32、`ledger/` 3、`sources/frozen` 1）：runner 缺失 0、runner 不匹配 0、主工作区缺失 0、主工作区不匹配 0、runner 与主工作区差异 0；门禁前后变化 0

## 文件大小门禁（<= 20,000 B）

- 检查项：266；非豁免项：265；豁免项：1（`native/Cargo.lock`，104,558 B，沿用既有豁免规则）
- 超限：0；声明大小与实际大小不一致：0；最大非豁免文件：19,804 B（`native/tests/download.rs`）
- 结论：**PASS**

## native-l0

- 初检（同步后、构建前）：退出 0，**266/266 OK**，非 OK 行 0，耗时 1,096 ms
- 终检（构建后）：退出 0，**266/266 OK**，非 OK 行 0，耗时 1,032 ms
- 使用二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`（1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）
- 结论：**PASS**

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 工作目录：`D:\tmp\r275-l2-runner`；退出 **0**；耗时 2,088 ms（既有编译缓存命中）；0 warning / 0 error
- 产物：`r275-lab.exe` 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`
- 结论：**PASS**

## 全量 Rust 测试（cargo test --release）

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 工作目录：`D:\tmp\r275-l2-runner`；退出 **0**；耗时 477,278 ms（约 7 分 57 秒）
- 汇总：27 个 suite / 27 条 summary；**passed=2,882，failed=0，ignored=0，total=2,882**；命名通过行 2,882、失败行 0；编译/运行诊断 warning=0、error=0、panic=0
- 分层：`tests/parity.rs` **2,053/2,053**（354.86 s）；`tests/ledger.rs` **595/595**（0.75 s）；其余 suite 合计 **234/234**
- 非零 suite 明细：

| suite | 通过/总数 | 耗时 |
| --- | ---: | ---: |
| `tests/parity.rs` | 2,053/2,053 | 354.86 s |
| `tests/ledger.rs` | 595/595 | 0.75 s |
| `tests/download.rs` | 92/92 | 12.73 s |
| `tests/review_misc.rs` | 29/29 | 6.78 s |
| `tests/gallery.rs` | 15/15 | 3.10 s |
| `tests/storage.rs` | 13/13 | 3.02 s |
| `tests/storage_package.rs` | 13/13 | 3.67 s |
| `tests/storage_full.rs` | 5/5 | 4.02 s |
| `tests/crawl.rs` | 10/10 | 4.55 s |
| `tests/matrix.rs` | 9/9 | 0.96 s |
| `tests/pairs_round.rs` | 8/8 | 2.72 s |
| `tests/crawl_catalog.rs` | 6/6 | 7.42 s |
| `tests/desktop.rs` | 6/6 | 1.61 s |
| `tests/review.rs` | 6/6 | 2.31 s |
| `tests/combined.rs` | 4/4 | 1.37 s |
| `tests/projection.rs` | 4/4 | 1.59 s |
| `tests/authorization.rs` | 3/3 | 0.22 s |
| `tests/login.rs` | 3/3 | 3.48 s |
| `tests/pairs_pixels.rs` | 3/3 | 0.48 s |
| `tests/static_formats.rs` | 2/2 | 2.45 s |
| `tests/gate.rs` | 1/1 | 0.11 s |
| `tests/latency.rs` | 1/1 | 18.98 s |
| `tests/scale.rs` | 1/1 | 1.40 s |

- 与 B34 r1 基线（`group-rust-b34-r1-20261228`，2,718/2,718）对比：既有 2,718 项全部保留通过（`missing=0`），新增通过 164 项，新增失败 0 项
- B35 契约表：关联行 163、唯一 TestId 163，**163/163 通过**（`ledger` 155/155、`parity` 8/8），失败 0、缺失 0
- B35 补充对照表：3 条关联行、1 个唯一 TestId，**1/1 通过**（`contracts::inventory::dashboard::repeated_dashboard_returns_during_rescan_keep_covers_and_single_requests`）
- B35 新增入口合计 164（163 + 1）：**164 通过 / 0 失败 / 0 缺失**
- 结论：**PASS**

## 生产边界与工作区保护

- 未运行 Node 测试、Node 行为测试、浏览器测试或前端构建；本轮仅执行 PowerShell 同步/哈希/大小门禁、`native-l0`、`cargo build --release` 与 `cargo test --release`
- 未修改 `.data/r275.db`：门禁前后长度均为 8,794,128,384 B、mtime 均为 `2026-12-27T05:24:04.4182478Z`、SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`
- 未启动、停止或重启生产服务；3001 端口监听数门禁前后均为 0
- 主工作区 `git status --short --branch` 门禁前后均为 428 行，差异 0；未暂存、未提交、未发布、未清理并行工作区改动
- 隔离目录既有 `D:\tmp\r275-l2-runner\target\` 前后均为 2,115 文件 / 634,911,180 B，未清空、未删除、未改变
- `tmp\pure-rust-parity-target` 编译缓存保留并复用：前后均为 6,232 文件，字节数由 3,096,404,293 增至 3,096,452,531（+48,238 B）
- 隔离目录 `native/` 在同步后、门禁后均为 266 文件且与 `scope-b35.txt` 完全一致；主工作区 266 项候选文件与 `scope-b35.txt` 哈希门禁前后未变
- 本轮未修改任何产品、测试或生产数据；新增证据目录 `artifacts/refactor/pure-rust-parity/group-rust-b35-20261228/` 与本报告均位于本轮新路径

## 证据索引

全部证据位于新路径 `artifacts/refactor/pure-rust-parity/group-rust-b35-20261228/`：

- 脚本：`phase1-sync.ps1`、`run-gate.ps1`、`phase2-post.ps1`
- 日志：`logs/phase1-sync.log`、`logs/run-gate.log`、`logs/phase2-post.log`、`logs/native-l0-initial.{stdout,stderr}.log`、`logs/native-l0-final.{stdout,stderr}.log`、`logs/rust-build.{stdout,stderr}.log`、`logs/rust-test.{stdout,stderr}.log`
- 同步与边界 JSON：`prestate.json`、`poststate.json`、`scope-summary.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`candidate-hashes-before.json`、`candidate-hashes-after-gate.json`、`candidate-hashes-comparison.json`、`runner-before.json`、`runner-after.json`、`native-size.json`、`readonly-inputs-before.json`、`readonly-inputs-after.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`
- 门禁与测试 JSON：`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-build-diagnostics.json`、`binaries.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`previous-b34-tests-results.json`、`b35-contracts-results.json`

## 最终判定

**PASS（B35 Rust-only 门禁）。** 固定 runner 按 `scope-b35.txt` 增量同步 266 项（复制 4、未改 262），runner `native/` 266 项且 `missing/extras/hashMismatches=0`；20,000 B 大小门禁检查 266 项（非豁免 265，`Cargo.lock` 沿用豁免）、超限 0、最大 19,804 B；`native-l0` 初检与终检均 266/266 PASS；Rust release 构建退出 0 且 0 warning / 0 error；`cargo test --release` 退出 0，**2,882/2,882 通过（parity 2,053/2,053、ledger 595/595、其余 234/234），0 失败、0 ignored**；B34 既有 2,718 项无回归，B35 新增 164 项全部通过；36 项只读输入、266 项候选哈希、生产库、3001 端口及 `runner\target\` 均保持未变；未运行任何 Node 测试，未提交、未发布。

PASS：Rust 2,882/2,882 通过（parity 2,053/2,053，ledger 595/595），native-l0 266/266，20 KB 超限 0，失败项 0。
