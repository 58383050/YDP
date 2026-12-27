# Group 层 Rust 门禁事实报告（B36 · EA-661 复跑）

2026-12-28 04:18–04:27 CST · Group（`group/group`）· HEAD `67e3f248` 加当前未提交 B36 工作区 · Rust `1.100.1`

## 结论

**PASS（B36 Rust-only 门禁，EA-661 修复后复跑）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b36.txt` 增量同步 273 项：仅复制哈希变化的 1 项（`native/tests/contracts/foreground_catalog.rs`），其余 272 项未改；同步后 runner `native/` 为 273 项，`missing/extras/hashMismatches=0`。20,000 B 文件大小门禁检查 273 项（`native/Cargo.lock` 沿用既有豁免，非豁免 272 项），超限 0，最大 19,804 B（`native/tests/download.rs`）；`native-l0` 初检与终检均为 **273/273 PASS**；Rust release 构建退出 0 且 0 warning / 0 error；全量 `cargo test --release` 退出 **0**，**3,156/3,156 通过，0 失败，0 ignored**，其中 `parity` **2,067/2,067**、`ledger` **855/855**、其余 **234/234**。上一轮唯一失败项 EA-661（`contracts::foreground_catalog::startup_catalog_does_not_require_a_full_scan_before_navigation`）本轮通过。上一轮 FAIL 报告已原样归档至 `artifacts/refactor/pure-rust-parity/group-rust-b36-20261228/group-rust-b36-report-round1.md`。

## 执行范围与环境

- 批次：B36；触发事项：EA-661 测试契约时序修复后复跑；本轮指令未指定单独 seq
- 主工作区：`D:\program files\tools\codeg-YDP`
- 隔离目录：`D:\tmp\r275-l2-runner`（固定）
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b36.txt`，273 项、去重 273、重复 0，SHA-256 `5330AB3135BE74AA528F33CCC68AA233B284FE08BCC7878AB28C556E19AE8512`
- 相对 `scope-b35.txt`（266 项）：新增 7 项、声明大小变更 7 项、移除 0 项
  - 新增：`native/tests/contracts/catalog/paged_history.rs`、`native/tests/effective/artists.rs`、`native/tests/effective/dashboard.rs`、`native/tests/effective/gallery.rs`、`native/tests/effective/governance.rs`、`native/tests/effective/mod.rs`、`native/tests/effective/rulings.rs`
  - 变更：`native/tests/contracts/catalog.rs` 10,263 → 10,282 B；`native/tests/contracts/catalog/ownership.rs` 6,624 → 6,895 B；`native/tests/contracts/catalog/participants.rs` 11,082 → 11,195 B；`native/tests/contracts/foreground_catalog.rs` 7,649 → 8,685 B；`native/tests/contracts/local_image.rs` 4,606 → 5,989 B；`native/tests/contracts/priority_boundaries.rs` 9,182 → 9,377 B；`native/tests/ledger.rs` 16,594 → 16,609 B
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线（`CARGO_NET_OFFLINE=true`）、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；隔离目录既有 `D:\tmp\r275-l2-runner\target\` 完整保留且未清空
- 本轮未修改任何 `native/` 产品、测试源码、生产数据或台账；仅在主工作区新增证据与报告，未暂存、未提交、未发布

## EA-661 修复输入与复跑对照

- 相对上一轮 B36 runner，273 项候选文件中仅 1 项哈希不同：`native/tests/contracts/foreground_catalog.rs`（8,677 → 8,685 B，SHA-256 `0884F5187B58B892D3913CBB31B57C6C573EA3D738252F21D50C5A8F42227E13` → `8E904F295C16BFCFB7B72C0A3D5FE66969D6BAB62D14FB1DC803EAE1563A36C4`）
- 该测试契约在 `startup_catalog_does_not_require_a_full_scan_before_navigation` 的输入动作中增加 `idle`：`open → visible=Y 41 → right → visible=Y 42 → idle → left → visible=Y 41 → back`
- 复跑输出：`test contracts::foreground_catalog::startup_catalog_does_not_require_a_full_scan_before_navigation ... ok`；相邻 `rate_limited_startup_keeps_cached_detail_and_other_site_available` 同为 `ok`
- 说明：以上仅记录本轮输入差异与运行事实，不作根因或产品验收解释

## 增量同步与哈希校验

- 同步前 runner `native/` 273 项；同步后 273 项
- 实际复制 1 项（`native/tests/contracts/foreground_catalog.rs`，原因 `hash`）、未改 272 项、源文件缺失 0、清单重复路径 0
- 同步后与门禁后复核均为：`runnerFileCount=273`、`missingCount=0`、`extraCount=0`、`hashMismatchCount=0`
- 主工作区 273 项候选文件哈希在门禁前后变化 0；`scope-b36.txt` 哈希未变
- 只读输入 37 项（含 `artifacts/acceptance/effective-acceptance.csv`）：runner 缺失 0、runner 不匹配 0、主工作区缺失 0、主工作区不匹配 0、runner 与主工作区差异 0；门禁前后变化 0

## 文件大小门禁（<= 20,000 B）

- 检查项：273；非豁免项：272；豁免项：1（`native/Cargo.lock`，104,558 B，沿用既有豁免规则）
- 超限：0；声明大小与实际大小不一致：0；最大非豁免文件：19,804 B（`native/tests/download.rs`）
- 结论：**PASS**

## native-l0

- 初检（同步后、构建前）：退出 0，**273/273 OK**，非 OK 行 0，耗时 1,116 ms
- 终检（构建后）：退出 0，**273/273 OK**，非 OK 行 0，耗时 1,031 ms
- 使用二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`（1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）
- 结论：**PASS**

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 工作目录：`D:\tmp\r275-l2-runner`；退出 **0**；耗时 2,085 ms（既有编译缓存命中）；0 warning / 0 error
- 产物：`r275-lab.exe` 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`
- 结论：**PASS**

## 全量 Rust 测试（cargo test --release）

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 工作目录：`D:\tmp\r275-l2-runner`；退出 **0**；耗时 475,359 ms（约 7 分 55 秒）
- 汇总：27 个 suite / 27 条 summary（其中 23 个含测试，4 个空 suite 均为 0/0）；**passed=3,156，failed=0，ignored=0，measured=0，total=3,156**；命名通过行 3,156、失败行 0
- 分层：`tests/parity.rs` **2,067/2,067**（355.07 s）；`tests/ledger.rs` **855/855**（0.88 s）；其余 suite 合计 **234/234**
- 非零 suite 明细：

| suite | 通过/总数 | 耗时 |
| --- | ---: | ---: |
| `tests/parity.rs` | 2,067/2,067 | 355.07 s |
| `tests/ledger.rs` | 855/855 | 0.88 s |
| `tests/download.rs` | 92/92 | 12.17 s |
| `tests/review_misc.rs` | 29/29 | 6.72 s |
| `tests/gallery.rs` | 15/15 | 3.04 s |
| `tests/storage.rs` | 13/13 | 3.12 s |
| `tests/storage_package.rs` | 13/13 | 3.51 s |
| `tests/crawl.rs` | 10/10 | 4.53 s |
| `tests/matrix.rs` | 9/9 | 0.97 s |
| `tests/pairs_round.rs` | 8/8 | 2.80 s |
| `tests/crawl_catalog.rs` | 6/6 | 7.36 s |
| `tests/desktop.rs` | 6/6 | 1.45 s |
| `tests/review.rs` | 6/6 | 2.19 s |
| `tests/storage_full.rs` | 5/5 | 3.72 s |
| `tests/combined.rs` | 4/4 | 1.37 s |
| `tests/projection.rs` | 4/4 | 1.51 s |
| `tests/authorization.rs` | 3/3 | 0.20 s |
| `tests/login.rs` | 3/3 | 3.43 s |
| `tests/pairs_pixels.rs` | 3/3 | 0.50 s |
| `tests/static_formats.rs` | 2/2 | 2.47 s |
| `tests/gate.rs` | 1/1 | 0.10 s |
| `tests/latency.rs` | 1/1 | 18.39 s |
| `tests/scale.rs` | 1/1 | 1.60 s |

- 诊断：release 构建 warning=0、error=0；测试输出 warning=0、error=0、panic=0
- 与 B35 基线（`group-rust-b35-20261228`，2,882/2,882）对比：既有 2,882 项全部保留通过（`missingCount=0`）；新增通过 274 项、新增失败 0
- B36 规则契约（`astra-b36/assertions.csv`）：260 条关联行；`effective` 账本测试 **260/260 通过**，失败 0、缺失 0
- B36 行为契约（`astra-b36/behavior.csv`）：**14/14 通过**，失败 0、缺失 0
- B36 补充对照（`astra-b36/supplemental.csv`）：6 个唯一 TestId，**6/6 通过**，失败 0、缺失 0
- B36 新增入口合计 274（260 个 effective + 14 个 behavior）：**274 通过 / 0 失败 / 0 缺失**
- 结论：**PASS**；上述计数只说明 Rust 测试入口运行结果，不把结构通过或部分契约计数提升为完整业务验收

## 生产边界与工作区保护

- 未运行 Node 测试、Node 行为测试、浏览器测试或前端构建；本轮仅执行 PowerShell 同步/哈希/大小门禁、`native-l0`、`cargo build --release` 与 `cargo test --release`
- 未修改 `.data/r275.db`：门禁前后长度均为 8,794,128,384 B、mtime 均为 `2026-12-27T05:24:04.4182478Z`、SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`
- 未启动、停止或重启生产服务；3001 端口监听数门禁前后均为 0
- 主工作区 `git status --short --branch` 门禁前后均为 436 行，差异 0；未暂存、未提交、未发布、未清理并行工作区改动
- 隔离目录既有 `D:\tmp\r275-l2-runner\target\` 前后均为 2,115 文件 / 634,911,180 B，未清空、未删除、未改变
- `tmp\pure-rust-parity-target` 编译缓存保留并复用：前后均为 6,232 文件，字节数由 3,096,618,253 增至 3,096,618,765（+512 B）
- 隔离目录 `native/` 在同步后、门禁后均为 273 文件且与 `scope-b36.txt` 完全一致；主工作区 273 项候选文件哈希门禁前后变化 0
- 本轮未修改任何产品、测试或生产数据；新增证据目录 `artifacts/refactor/pure-rust-parity/group-rust-b36-ea661-20261228/`；上一轮报告已归档至 `artifacts/refactor/pure-rust-parity/group-rust-b36-20261228/group-rust-b36-report-round1.md`，未覆盖历史证据

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b36-ea661-20261228/`：

- 脚本：`phase1-sync.ps1`、`run-gate.ps1`、`phase2-post.ps1`
- 日志：`logs/phase1-sync.log`、`logs/run-gate.log`、`logs/phase2-post.log`、`logs/native-l0-initial.{stdout,stderr}.log`、`logs/native-l0-final.{stdout,stderr}.log`、`logs/rust-build.{stdout,stderr}.log`、`logs/rust-test.{stdout,stderr}.log`
- 同步与边界 JSON：`prestate.json`、`poststate.json`、`scope-summary.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`candidate-hashes-before.json`、`candidate-hashes-after-gate.json`、`candidate-hashes-comparison.json`、`runner-before.json`、`runner-after.json`、`native-size.json`、`readonly-inputs-before.json`、`readonly-inputs-after.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`
- 门禁与测试 JSON：`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-build-diagnostics.json`、`binaries.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`previous-b35-tests-results.json`、`b36-contracts-results.json`

## 最终判定

**PASS（B36 Rust-only 门禁，EA-661 修复后复跑）。** 固定 runner 按 `scope-b36.txt` 增量同步 273 项（复制 1、未改 272），runner `native/` 273 项且 `missing/extras/hashMismatches=0`；20,000 B 大小门禁检查 273 项（非豁免 272，`Cargo.lock` 沿用豁免）、超限 0、最大 19,804 B；`native-l0` 初检与终检均 273/273 PASS；Rust release 构建退出 0 且 0 warning / 0 error；`cargo test --release` 退出 0，**3,156/3,156 通过（parity 2,067/2,067、ledger 855/855、其余 234/234），0 失败、0 ignored**；EA-661 对应测试已通过；B35 既有 2,882 项无回归，B36 新增 274 项全部通过；37 项只读输入、273 项候选哈希、生产库、3001 端口及 `runner\target\` 均保持未变；未运行任何 Node 测试，未提交、未发布。

PASS：Rust 3,156/3,156 通过（parity 2,067/2,067，ledger 855/855，其他 234/234），失败项 0；native-l0 273/273，20 KB 超限 0。
