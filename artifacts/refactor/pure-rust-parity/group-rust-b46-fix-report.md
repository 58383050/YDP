# Group 独立 Rust 隔离门禁事实报告（B46-fix）

- 执行时间：2026-12-28 10:36 CST 至 2026-12-28 10:50 CST
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，分支 `main`，HEAD `b42d18a9`（加既有未提交工作区）
- 固定隔离目录：`D:\tmp\r275-l2-runner`（复用既有目录，保留 `target\` 与编译缓存）
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b46-fix.txt`，SHA-256 `4D177EAB266FC42DEA273A3D63920497C93BA9102BD93B96B25FB3CBAB97DB9F`，内容仅 `native/tests/b45/monitor.rs 10465`
- 完整清单：`artifacts/refactor/pure-rust-parity/astra-b46-fix/package.txt`（308 项，SHA-256 `D201FD43051153950F8797EAB2459089C27F008346ED238876119C69BEC9B841`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 执行目录：`cargo build --release` 与 `cargo test --release` 在 `D:\tmp\r275-l2-runner\native`；`native-l0` 按其程序契约在 `D:\tmp\r275-l2-runner` 读取 `native/`
- 严格边界：未运行任何 Node 测试、浏览器测试或前端构建；未修改任何产品源码或测试源码；未提交、未发布；未启动、停止或重启生产服务

## 结论

**PASS（B46-fix 纯 Rust 隔离门禁）。**

- 文件大小门禁 **PASS**：305 个 `.rs` 文件全部 <= 20,000 B（超限 0，最大 `native/tests/download.rs` 19,804 B）。
- `native-l0` **PASS**：初检 308/308（exit 0，205 ms），终检 308/308（exit 0，189 ms）。
- `cargo build --release` **PASS**：exit 0，1,499 ms；0 warning / 0 error / 0 panic。
- `cargo test --release` **PASS**：exit 0，585,462 ms；28 个套件，**passed=3,333，failed=0，ignored=0，measured=0，filtered=0，total=3,333**。
- 上轮 B46 唯一失败项 `tests\b45.rs` 的 `monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded` 本轮已通过；`tests\b45.rs` 为 35 passed / 0 failed。

## 范围与增量同步

- 本轮仅按 `scope-b46-fix.txt` 同步 **1 个文件**，未触及任何范围外文件：

| 同步文件 | 类型 | 大小（前→后，B） | SHA-256（前） | SHA-256（后） |
| --- | --- | ---: | --- | --- |
| `native/tests/b45/monitor.rs` | hash | 10,223 → 10,465 | `77FD1311DB99C3BAC14AD93B4E867575E09AD606FD235B3A97ADB40AC6F20111` | `60DC63F64AA89E73CE23E77484098ED7FE3394397DE2C9A2308688950F571CAA` |

- 同步后 runner `native/` 共 **308** 个文件，与主工作区 `native/` 308 个文件逐文件 SHA-256 比对：差异 **0**。
- `native-l0` 使用 `astra-b46-fix/package.txt` 核对 runner：308 OK / 0 non-OK，missing=0、extras=0、sizeMismatch=0。

## 文件大小检查

- 检查对象：`D:\tmp\r275-l2-runner\native` 下全部 `.rs` 文件。
- 初检：**305 个 Rust 文件，超 20,000 B 数量 0**；最大文件 `native/tests/download.rs`，**19,804 B**。
- 终检（test 后）：**305 个 Rust 文件，超 20,000 B 数量 0**；最大文件仍为 `native/tests/download.rs`，**19,804 B**。
- 超限文件列表：空。

## native-l0

| 轮次 | 命令/工作目录 | 退出码 | 结果 | 耗时 |
| --- | --- | ---: | --- | ---: |
| 初检（build 前） | `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe D:\program files\tools\codeg-YDP\artifacts\refactor\pure-rust-parity\astra-b46-fix\package.txt`，cwd `D:\tmp\r275-l2-runner` | 0 | 308 OK / 0 non-OK | 205 ms |
| 终检（test 后） | 同上 | 0 | 308 OK / 0 non-OK | 189 ms |

## cargo build --release

- 命令：`cargo build --release`（cwd `D:\tmp\r275-l2-runner\native`，固定 `CARGO_TARGET_DIR`、`CARGO_HOME`、Zig CC/AR、`llvm-dlltool.cmd`、`rust-lld`、隔离 TEMP）。
- 退出码：**0**；耗时：**1,499 ms**。
- 诊断：**0 warning / 0 error / 0 panic**；stderr：``Finished `release` profile [optimized] target(s) in 1.34s``。

### 环境执行说明

- 首次构建调用因 Windows PowerShell 5.1 未展开 `\u{001f}`，导致 `CARGO_ENCODED_RUSTFLAGS` 参数损坏并以 exit 101 结束；该次为隔离环境参数配置错误，非源码失败。
- 修正为 `[char]0x1f` 后重新执行 `cargo build --release`，得到上述 exit 0 结果。首轮日志保留于 `logs/rust-build-attempt1.stderr.log`，**不计入门禁结果**。

## cargo test --release

- 命令：`cargo test --release`（cwd `D:\tmp\r275-l2-runner\native`）。
- 退出码：**0**；耗时：**585,462 ms**（约 9 分 45 秒）。
- 完整事实：28 个套件，**passed=3,333，failed=0，ignored=0，measured=0，filtered=0，total=3,333**。
- 失败用例数：**0**。
- 失败用例名及错误信息：**无**（输出中 `failures:` 头 0 处，`test ... FAILED` 行 0 条）。

| 套件 | 状态 | passed | failed | total |
| --- | --- | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 |
| `tests\authorization.rs` | ok | 3 | 0 | 3 |
| `tests\b45.rs` | ok | 35 | 0 | 35 |
| `tests\combined.rs` | ok | 4 | 0 | 4 |
| `tests\crawl.rs` | ok | 10 | 0 | 10 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 6 |
| `tests\desktop.rs` | ok | 6 | 0 | 6 |
| `tests\download.rs` | ok | 96 | 0 | 96 |
| `tests\gallery.rs` | ok | 15 | 0 | 15 |
| `tests\gate.rs` | ok | 1 | 0 | 1 |
| `tests\latency.rs` | ok | 1 | 0 | 1 |
| `tests\ledger.rs` | ok | 884 | 0 | 884 |
| `tests\login.rs` | ok | 3 | 0 | 3 |
| `tests\matrix.rs` | ok | 9 | 0 | 9 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 8 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 18 |
| `tests\parity.rs` | ok | 2,156 | 0 | 2,156 |
| `tests\projection.rs` | ok | 4 | 0 | 4 |
| `tests\review.rs` | ok | 6 | 0 | 6 |
| `tests\review_misc.rs` | ok | 34 | 0 | 34 |
| `tests\scale.rs` | ok | 1 | 0 | 1 |
| `tests\static_formats.rs` | ok | 2 | 0 | 2 |
| `tests\storage.rs` | ok | 13 | 0 | 13 |
| `tests\storage_full.rs` | ok | 5 | 0 | 5 |
| `tests\storage_package.rs` | ok | 13 | 0 | 13 |
| `Doc-tests r275_lab` | ok | 0 | 0 | 0 |

## 缓存保护、runner 完整性与边界

- `D:\tmp\r275-l2-runner\target\`：门禁前后均 **2,115 个文件 / 634,911,180 B**，最新写入时间均 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用既有编译缓存，构建/测试产物正常更新。
- runner `native/` 与主工作区 `native/` 均为 308 个文件，逐文件 SHA-256 差异 **0**。
- Group 未修改任何产品源码或测试源码；仅同步范围清单中的 1 个测试文件到隔离 runner，并写入本轮新证据路径。
- Group 未运行任何 Node 测试、浏览器测试或前端构建；未启动/停止/重启生产服务；未提交、未发布。

## 命令与退出码

| 步骤 | 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | ---: | --- |
| 文件大小检查 | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\program files\tools\codeg-YDP` | 0 | 305/305 合规，超限 0 |
| `native-l0` 初检 | `native-l0.exe <astra-b46-fix/package.txt>` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| 构建 | `cargo build --release` | `D:\tmp\r275-l2-runner\native` | 0 | 0 warning / 0 error |
| 测试 | `cargo test --release` | `D:\tmp\r275-l2-runner\native` | 0 | 3,333 passed / 0 failed / total 3,333 |
| `native-l0` 终检 | `native-l0.exe <astra-b46-fix/package.txt>` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b46-fix-20261228/`：

- `sync.json`（范围清单、同步前后大小/哈希、缓存前态）
- `native-size.json`、`native-size-final.json`（文件大小检查初检/终检）
- `native-l0-initial.json`、`native-l0-final.json`（初检/终检结果与二进制信息）
- `rust-build.json`（最终构建退出码、耗时、诊断；`rust-build-attempt1.json` 与 `logs/rust-build-attempt1.stderr.log` 记录首轮环境参数错误）
- `rust-test.json`、`rust-results.json`（测试退出码、耗时、逐套件统计与失败列表）
- `verification.json`（runner 与主工作区哈希一致性、`target\` 缓存保护复核）
- `logs/`（`native-l0`、`rust-build`、`rust-test` 的原始 stdout/stderr 日志）

---

PASS：B46-fix 纯 Rust 隔离门禁；文件大小 305/305（超限 0，最大 `native/tests/download.rs` 19,804 B），`native-l0` 308/308，`cargo build --release` exit 0，`cargo test --release` exit 0（3,333 passed / 0 failed / total 3,333），失败用例 0。
