# Group 层 Rust 门禁事实报告（B36）

2026-12-28 03:54–04:12 CST · Group（`group/group`）· HEAD `67e3f248` 加当前未提交 B36 工作区 · Rust `1.100.1`

## 结论

**FAIL（B36 Rust-only 门禁）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b36.txt` 增量同步 273 项：仅复制缺失或哈希变化的 14 项，其余 259 项未改；同步后 runner `native/` 为 273 项，`missing/extras/hashMismatches=0`。20,000 B 文件大小门禁检查 273 项（`native/Cargo.lock` 沿用既有豁免，非豁免 272 项），超限 0，最大 19,804 B（`native/tests/download.rs`）；`native-l0` 初检与终检均为 **273/273 PASS**；Rust release 构建退出 0 且 0 warning / 0 error；全量 `cargo test --release` 退出 **101**，**3,155/3,156 通过，1 失败，0 ignored**，其中 `parity` **2,066/2,067**、`ledger` **855/855**、其余 **234/234**。唯一失败项为 `contracts::foreground_catalog::startup_catalog_does_not_require_a_full_scan_before_navigation`（EA-661），隔离复跑同样失败。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b36.txt`，273 项、去重 273、重复 0，SHA-256 `91A3D4B1BC761316F16D73BC1333EE264912B4519498DDD7D79DF5CC157BBE9E`
- 相对 `scope-b35.txt`（266 项）：新增 7 项、声明大小变更 7 项、移除 0 项
  - 新增：`native/tests/contracts/catalog/paged_history.rs`、`native/tests/effective/artists.rs`、`native/tests/effective/dashboard.rs`、`native/tests/effective/gallery.rs`、`native/tests/effective/governance.rs`、`native/tests/effective/mod.rs`、`native/tests/effective/rulings.rs`
  - 变更：`native/tests/contracts/catalog.rs` 10,263 → 10,282 B；`native/tests/contracts/catalog/ownership.rs` 6,624 → 6,895 B；`native/tests/contracts/catalog/participants.rs` 11,082 → 11,195 B；`native/tests/contracts/foreground_catalog.rs` 7,649 → 8,677 B；`native/tests/contracts/local_image.rs` 4,606 → 5,989 B；`native/tests/contracts/priority_boundaries.rs` 9,182 → 9,377 B；`native/tests/ledger.rs` 16,594 → 16,609 B
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线（`CARGO_NET_OFFLINE=true`）、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；隔离目录既有 `D:\tmp\r275-l2-runner\target\` 完整保留且未清空
- 本轮未修改任何 `native/` 产品、测试源码、生产数据或台账；仅在主工作区新路径写入证据与报告，未暂存、未提交、未发布

## 增量同步与哈希校验

- 同步前 runner `native/` 266 项；同步后 273 项
- 实际复制 14 项、未改 259 项、源文件缺失 0、清单重复路径 0
  - 缺失复制 7 项：上述 B36 新增 7 项
  - 哈希变化复制 7 项：上述声明大小变更 7 项
- 同步后与门禁后复核均为：`runnerFileCount=273`、`missingCount=0`、`extraCount=0`、`hashMismatchCount=0`
- 主工作区 273 项候选文件哈希在门禁前后变化 0；`scope-b36.txt` 哈希未变
- 只读输入 37 项（含 `artifacts/acceptance/effective-acceptance.csv`）：runner 缺失 0、runner 不匹配 0、主工作区缺失 0、主工作区不匹配 0、runner 与主工作区差异 0；门禁前后变化 0

## 文件大小门禁（<= 20,000 B）

- 检查项：273；非豁免项：272；豁免项：1（`native/Cargo.lock`，104,558 B，沿用既有豁免规则）
- 超限：0；声明大小与实际大小不一致：0；最大非豁免文件：19,804 B（`native/tests/download.rs`）
- 结论：**PASS**

## native-l0

- 初检（同步后、构建前）：退出 0，**273/273 OK**，非 OK 行 0，耗时 1,122 ms
- 终检（构建后）：退出 0，**273/273 OK**，非 OK 行 0，耗时 1,048 ms
- 使用二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`（1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）
- 结论：**PASS**

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 工作目录：`D:\tmp\r275-l2-runner`；退出 **0**；耗时 1,082 ms（既有编译缓存命中）；0 warning / 0 error
- 产物：`r275-lab.exe` 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`
- 结论：**PASS**

## 全量 Rust 测试（cargo test --release）

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 工作目录：`D:\tmp\r275-l2-runner`；退出 **101**；耗时 481,335 ms（约 8 分 1 秒）
- 汇总：27 个 suite / 27 条 summary（其中 23 个含测试，4 个空 suite 均为 0/0）；**passed=3,155，failed=1，ignored=0，total=3,156**；命名通过行 3,155、失败行 1
- 分层：`tests/parity.rs` **2,066/2,067**（360.03 s，1 失败）；`tests/ledger.rs` **855/855**（0.83 s）；其余 suite 合计 **234/234**
- 诊断：release 构建 warning=0、error=0；测试输出 warning=0、error=3、panic=1；这 3 条 error 与 1 条 panic 均来自下述唯一测试失败，不是编译错误
- 非零 suite 明细：

| suite | 通过/总数 | 耗时 |
| --- | ---: | ---: |
| `tests/parity.rs` | 2,066/2,067 | 360.03 s |
| `tests/ledger.rs` | 855/855 | 0.83 s |
| `tests/download.rs` | 92/92 | 12.17 s |
| `tests/review_misc.rs` | 29/29 | 6.91 s |
| `tests/gallery.rs` | 15/15 | 3.19 s |
| `tests/storage_package.rs` | 13/13 | 3.69 s |
| `tests/storage.rs` | 13/13 | 2.65 s |
| `tests/crawl.rs` | 10/10 | 4.39 s |
| `tests/matrix.rs` | 9/9 | 0.96 s |
| `tests/pairs_round.rs` | 8/8 | 2.84 s |
| `tests/review.rs` | 6/6 | 2.26 s |
| `tests/desktop.rs` | 6/6 | 1.54 s |
| `tests/crawl_catalog.rs` | 6/6 | 7.32 s |
| `tests/storage_full.rs` | 5/5 | 3.95 s |
| `tests/projection.rs` | 4/4 | 1.63 s |
| `tests/combined.rs` | 4/4 | 1.30 s |
| `tests/login.rs` | 3/3 | 3.42 s |
| `tests/pairs_pixels.rs` | 3/3 | 0.50 s |
| `tests/authorization.rs` | 3/3 | 0.23 s |
| `tests/static_formats.rs` | 2/2 | 2.59 s |
| `tests/latency.rs` | 1/1 | 18.36 s |
| `tests/scale.rs` | 1/1 | 1.35 s |
| `tests/gate.rs` | 1/1 | 0.11 s |

### 唯一失败项与隔离复现

- 失败测试：`contracts::foreground_catalog::startup_catalog_does_not_require_a_full_scan_before_navigation`
- 规则关联：EA-661；测试源 `native/tests/contracts/foreground_catalog.rs:245`
- 断言位置：`tests/desktop_fixture/mod.rs:12:5`；错误消息：`Error: 没有可见控件 Y 41`（日志原文带双引号）
- 观察到的帧序列：`page=1/4 first=1` → `page=2/4 first=41` → `detail=41` → `detail=42` → 执行 `left` 后仍为 `detail=42` → 随后的 `visible=Y 41` 找不到可见控件并 panic
- 隔离复跑命令（同一 runner、同一工具链与目标目录）：`cargo test --release --locked --manifest-path native/Cargo.toml --test parity contracts::foreground_catalog::startup_catalog_does_not_require_a_full_scan_before_navigation -- --exact --nocapture`
- 隔离复跑结果：退出 **101**，**0/1 通过，1 失败**，2,066 filtered out，耗时 0.97 s，panic 与帧序列一致；未修改任何产品/测试源码，确认当前隔离输入下稳定复现
- 结论：**FAIL**

## 与 B35 基线及 B36 契约对照

- 与 B35 基线（`group-rust-b35-20261228`，2,882/2,882）对比：既有 2,882 项全部保留通过（`missingCount=0`）；新增通过 273 项，新增失败 1 项；无 B35 回归项
- B36 规则契约（`astra-b36/assertions.csv`）：260 条关联行；`effective` 账本测试 **260/260 通过**，失败 0、缺失 0
- B36 行为契约（`astra-b36/behavior.csv`）：**13/14 通过**，失败 1（即上述 EA-661 测试），缺失 0
- B36 补充对照（`astra-b36/supplemental.csv`）：6 个唯一 TestId，**5/6 通过**，失败项同为上述测试，缺失 0
- B36 新增入口合计 274（260 个 effective + 14 个 behavior）：**273 通过 / 1 失败 / 0 缺失**
- 说明：上述通过数只说明测试入口运行结果，不把 B36 规则契约或部分行为断言提升为完整行为验收

## 生产边界与工作区保护

- 未运行 Node 测试、Node 行为测试、浏览器测试或前端构建；本轮仅执行 PowerShell 同步/哈希/大小门禁、`native-l0`、`cargo build --release` 与 `cargo test --release`（含 1 次 Rust 单测隔离复跑）
- 未修改 `.data/r275.db`：门禁前后长度均为 8,794,128,384 B、mtime 均为 `2026-12-27T05:24:04.4182478Z`、SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`
- 未启动、停止或重启生产服务；3001 端口监听数门禁前后均为 0
- 主工作区 `git status --short --branch` 门禁前后均为 433 行，差异 0；未暂存、未提交、未发布、未清理并行工作区改动
- 隔离目录既有 `D:\tmp\r275-l2-runner\target\` 前后均为 2,115 文件 / 634,911,180 B，未清空、未删除、未改变
- `tmp\pure-rust-parity-target` 编译缓存保留并复用：前后均为 6,232 文件，字节数由 3,096,452,531 增至 3,096,618,253（+165,722 B）
- 隔离目录 `native/` 在同步后、门禁后均为 273 文件且与 `scope-b36.txt` 完全一致；主工作区 273 项候选文件哈希门禁前后变化 0
- 本轮未修改任何产品、测试或生产数据；新增证据目录 `artifacts/refactor/pure-rust-parity/group-rust-b36-20261228/` 与本报告均位于本轮新路径
- 执行备注：阶段二汇总脚本首次运行时，Windows PowerShell 5.1 对带 provider NoteProperty 的日志字符串执行 `ConvertTo-Json` 序列化出现异常耗时；已终止该汇总进程，仅修正脚本中的日志字符串归一化后重跑，最终 JSON 全部生成成功。该问题不影响 `cargo test` 结果、隔离源码或生产数据

## 证据索引

全部证据位于新路径 `artifacts/refactor/pure-rust-parity/group-rust-b36-20261228/`：

- 脚本：`phase1-sync.ps1`、`run-gate.ps1`、`phase2-post.ps1`
- 日志：`logs/phase1-sync.log`、`logs/run-gate.log`、`logs/phase2-post.log`、`logs/native-l0-initial.{stdout,stderr}.log`、`logs/native-l0-final.{stdout,stderr}.log`、`logs/rust-build.{stdout,stderr}.log`、`logs/rust-test.{stdout,stderr}.log`、`logs/failed-test-rerun.{stdout,stderr}.log`
- 同步与边界 JSON：`prestate.json`、`poststate.json`、`scope-summary.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`candidate-hashes-before.json`、`candidate-hashes-after-gate.json`、`candidate-hashes-comparison.json`、`runner-before.json`、`runner-after.json`、`native-size.json`、`readonly-inputs-before.json`、`readonly-inputs-after.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`
- 门禁与测试 JSON：`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-build-diagnostics.json`、`binaries.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`previous-b35-tests-results.json`、`b36-contracts-results.json`

## 最终判定

**FAIL（B36 Rust-only 门禁）。** 固定 runner 按 `scope-b36.txt` 增量同步 273 项（复制 14、未改 259），runner `native/` 273 项且 `missing/extras/hashMismatches=0`；20,000 B 大小门禁检查 273 项（非豁免 272，`Cargo.lock` 沿用豁免）、超限 0、最大 19,804 B；`native-l0` 初检与终检均 273/273 PASS；Rust release 构建退出 0 且 0 warning / 0 error；`cargo test --release` 退出 101，**3,155/3,156 通过（parity 2,066/2,067、ledger 855/855、其余 234/234），1 失败、0 ignored**；唯一失败项为 `contracts::foreground_catalog::startup_catalog_does_not_require_a_full_scan_before_navigation`（EA-661），隔离复跑同样失败；B35 既有 2,882 项无回归，B36 新增 274 项中 273 通过、1 失败；37 项只读输入、273 项候选哈希、生产库、3001 端口及 `runner\target\` 均保持未变；未运行任何 Node 测试，未提交、未发布。

FAIL：Rust 3,155/3,156 通过（parity 2,066/2,067，ledger 855/855，其他 234/234），失败项 1：contracts::foreground_catalog::startup_catalog_does_not_require_a_full_scan_before_navigation（EA-661，隔离复跑同样失败）；native-l0 273/273，20 KB 超限 0。
