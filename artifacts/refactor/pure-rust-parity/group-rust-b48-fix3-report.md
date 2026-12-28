# Group 独立 Rust 门禁事实报告（B48-fix3）

- 执行时间：2026-12-28 14:36:04 CST 至 2026-12-28 14:54:19 CST（UTC 2026-12-28T06:36:04Z 至 2026-12-28T06:54:19Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，分支 `main...origin/main`，HEAD `b5f40a13` 加同步时未提交工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`（复用既有目录，保留 `target\` 与编译缓存）
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b48-fix3.txt`，2 项，SHA-256 `FA78B7281BFF65643EA344301C0DC4B79EA57148B6EEAFCEB89917993A8CA059`
- 完整清单（`native-l0` 用）：`artifacts/refactor/pure-rust-parity/astra-b48-fix3/native-manifest.txt`，308 项，SHA-256 `33B34E783765579270862C6CDFF9BC159D67BC6DE7909B4B008A978E0B570F3E`
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`、`CARGO_HOME=D:\program files\tools\codeg-YDP\tmp\step22-astra\cache`
- 固定构建环境：`CARGO_ENCODED_RUSTFLAGS=-Cdlltool=D:\program files\tools\codeg-YDP\tmp\step22-astra\llvm-dlltool.cmd<US>-Clinker=rust-lld<US>-Clinker-flavor=ld.lld`（`<US>` 为 ASCII 0x1f）；`CC=...\zigcc.cmd`、`AR=...\zigar.cmd`、`ZIG_CC_PATH=...\cc\ziglang\zig.exe`、隔离 `TEMP/TMP=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 执行目录：`cargo build --release` 与 `cargo test --release` 在 `D:\tmp\r275-l2-runner\native`；`native-l0` 按其程序契约在 `D:\tmp\r275-l2-runner` 读取 `native/`
- 严格边界：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建；未修改任何产品源码或测试源码；未提交、未发布；未启动、停止或重启生产服务

## 结论

**FAIL（B48-fix3 纯 Rust 隔离门禁）。**

- 文件大小门禁 **PASS**：305 个 `.rs` 文件全部 <= 20,000 B（超限 0，最大 `native/tests/download.rs` 19,768 B）。
- `native-l0` **PASS**：构建前初检 308/308（exit 0，223 ms）；构建后终检 308/308（exit 0，1,015 ms）。
- `cargo build --release` **PASS**：exit 0，88.781 s；0 warning / 0 error / 0 panic。
- `cargo test --release` **FAIL**：exit 101，231.066 s；13 个套件，passed=176，failed=1，ignored=0，total=177（在 `tests\latency.rs` 首败后停止）。
- 补充 `cargo test --release --no-fail-fast`（完整事实）：exit 101，668.294 s；28 个套件；passed=3,336，failed=1，ignored=0，measured=0，filtered=0，total=3,337。
- 唯一失败用例：`tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）。两次运行均失败于 P95 回归断言（`tests\latency.rs:229:5`），触发动作不同；B48-fix3 目标 W90 在本次隔离门禁中仍未通过。

## 范围与增量同步

- 同步前主工作区 `native/` 308 个文件，runner `native/` 308 个文件；逐文件 SHA-256 比对差异恰为 2 项，与 `scope-b48-fix3.txt` 完全一致（`ScopeSetEqualsDiff=true`，范围外 0，缺失 0，两侧独有 0）。
- 范围声明字节数与主工作区实际大小不一致 0 项；主工作区 `native/` 对照 `astra-b48-fix3/native-manifest.txt`：308/308 一致，missing=0，sizeMismatch=0。
- 仅同步这 2 个范围文件：2 项哈希更新，0 项新增，0 项未变；同步后 2 项哈希全部与主工作区一致。
- 同步后 runner `native/` 共 308 个文件；与主工作区逐文件比对：diff=0、runner-only=0、repo-only=0；对照 `astra-b48-fix3/native-manifest.txt`：missing=0、extras=0、sizeMismatch=0。
- 门禁后复核 runner `native/`：diff=0、runner-only=0、repo-only=0；2 个范围文件在主工作区的哈希与同步时一致（`ScopeRepoHashMismatch=0`）。

| 同步文件 | 同步前 runner | 同步后 runner / 主工作区 | SHA-256（同步后） |
| --- | ---: | ---: | --- |
| `native/src/cache.rs` | 5,559 B | 6,621 B | `B1E3EA8D8971286BE87932F0AB5814CC6E5654D0A9E74929139024047B26C023` |
| `native/src/storage/snapshot.rs` | 8,123 B | 8,578 B | `1BA3268A62470A7C8C5B93AC14EEE27F2B394BBFDE135948E0FFB443E68AD2EF` |

## 文件大小检查

- 检查对象：runner `D:\tmp\r275-l2-runner\native` 下全部 `.rs` 文件。
- 初检结果：**PASS**；checked=305，overLimit=0，max=`native/tests/download.rs`（19,768 B），allOk=true。
- 终检结果：**PASS**；checked=305，overLimit=0，max=`native/tests/download.rs`（19,768 B），allOk=true。
- 本轮 2 个范围文件均 <= 20,000 B：`cache.rs` 6,621 B、`storage/snapshot.rs` 8,578 B；`native/Cargo.toml` 1,689 B（亦由 `native-l0` 校验）。
- 完整逐文件结果见 `group-rust-b48-fix3-20261228/native-size.json` 与 `native-size-final.json`。

## native-l0

| 阶段 | 命令 | 工作目录 | 退出码 | 结果 | 耗时 | 二进制 SHA-256 |
| --- | --- | --- | ---: | --- | ---: | --- |
| 构建前初检 | `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe D:\program files\tools\codeg-YDP\artifacts\refactor\pure-rust-parity\astra-b48-fix3\native-manifest.txt` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK，0 non-OK，stderr 空 | 223 ms | `4D00C0605258393719CBEA0768DF002550EA8CDEDCB04E363EA2A27DB5E4C804` |
| 构建后终检 | 同上（重新构建后的二进制） | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK，0 non-OK，stderr 空 | 1,015 ms | `5F0002DB44EEF254A7953F77972AFA83ACC23C40B99269DA04F0507293039200` |

## cargo build --release

- 命令：`cargo build --release`；工作目录：`D:\tmp\r275-l2-runner\native`。
- 退出码：0；耗时：88,781 ms。
- 诊断：0 warning / 0 error / 0 panic；stderr 为：

```text
   Compiling r275-lab v0.1.0 (D:\tmp\r275-l2-runner\native)
    Finished `release` profile [optimized] target(s) in 1m 28s
```

- 环境说明：首次调用被 PowerShell 将 cargo stderr 诊断识别为 `NativeCommandError` 而提前终止（该次未产生有效构建结论）；改用 `Start-Process` 直接捕获 stdout/stderr 后正式构建如上，exit 0。
- 原始日志：`group-rust-b48-fix3-20261228/logs/rust-build.stdout.log`、`rust-build.stderr.log`。

## cargo test --release（精确命令）

- 命令：`cargo test --release`；工作目录：`D:\tmp\r275-l2-runner\native`。
- 退出码：101；耗时：231,066 ms（含测试目标重新编译 2m 31s 与测试执行）。
- 实际运行 13 个套件：passed=176，failed=1，ignored=0，measured=0，filtered=0，total=177。
- 首败位置：`tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）。
- 原始日志：`group-rust-b48-fix3-20261228/logs/rust-test.stdout.log`、`rust-test.stderr.log`。

| 套件 | 状态 | passed | failed | total | 耗时(s) |
| --- | --- | ---: | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 | 0.00 |
| `tests\authorization.rs` | ok | 3 | 0 | 3 | 0.41 |
| `tests\b45.rs` | ok | 35 | 0 | 35 | 8.50 |
| `tests\combined.rs` | ok | 4 | 0 | 4 | 2.14 |
| `tests\crawl.rs` | ok | 10 | 0 | 10 | 4.79 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 6 | 7.51 |
| `tests\desktop.rs` | ok | 6 | 0 | 6 | 1.95 |
| `tests\download.rs` | ok | 96 | 0 | 96 | 16.21 |
| `tests\gallery.rs` | ok | 15 | 0 | 15 | 6.09 |
| `tests\gate.rs` | ok | 1 | 0 | 1 | 0.15 |
| `tests\latency.rs` | **FAILED** | 0 | 1 | 1 | 12.28 |
| **合计** | **FAIL** | **176** | **1** | **177** | 231.066 |

## cargo test --release --no-fail-fast（完整事实）

- 命令：`cargo test --release --no-fail-fast`；工作目录：`D:\tmp\r275-l2-runner\native`。
- 退出码：101；耗时：668,294 ms。
- 28 个套件：passed=3,336，failed=1，ignored=0，measured=0，filtered=0，total=3,337。
- 失败套件：`tests\latency.rs`；其余 27 个套件全部通过。
- 原始日志：`group-rust-b48-fix3-20261228/logs/rust-test-no-fail-fast.stdout.log`、`rust-test-no-fail-fast.stderr.log`。

| 套件 | 状态 | passed | failed | total | 耗时(s) |
| --- | --- | ---: | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 | 0.00 |
| `tests\authorization.rs` | ok | 3 | 0 | 3 | 0.31 |
| `tests\b45.rs` | ok | 35 | 0 | 35 | 6.31 |
| `tests\combined.rs` | ok | 4 | 0 | 4 | 1.83 |
| `tests\crawl.rs` | ok | 10 | 0 | 10 | 5.04 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 6 | 7.63 |
| `tests\desktop.rs` | ok | 6 | 0 | 6 | 2.18 |
| `tests\download.rs` | ok | 96 | 0 | 96 | 18.13 |
| `tests\gallery.rs` | ok | 15 | 0 | 15 | 4.94 |
| `tests\gate.rs` | ok | 1 | 0 | 1 | 0.14 |
| `tests\latency.rs` | **FAILED** | 0 | 1 | 1 | 12.28 |
| `tests\ledger.rs` | ok | 884 | 0 | 884 | 19.51 |
| `tests\login.rs` | ok | 3 | 0 | 3 | 3.98 |
| `tests\matrix.rs` | ok | 9 | 0 | 9 | 1.23 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 8 | 2.02 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 18 | 8.20 |
| `tests\parity.rs` | ok | 2,160 | 0 | 2,160 | 497.69 |
| `tests\projection.rs` | ok | 4 | 0 | 4 | 1.81 |
| `tests\review.rs` | ok | 6 | 0 | 6 | 4.54 |
| `tests\review_misc.rs` | ok | 34 | 0 | 34 | 20.95 |
| `tests\scale.rs` | ok | 1 | 0 | 1 | 1.68 |
| `tests\static_formats.rs` | ok | 2 | 0 | 2 | 2.69 |
| `tests\storage.rs` | ok | 13 | 0 | 13 | 2.78 |
| `tests\storage_full.rs` | ok | 5 | 0 | 5 | 5.20 |
| `tests\storage_package.rs` | ok | 13 | 0 | 13 | 8.18 |
| `Doc-tests r275_lab` | ok | 0 | 0 | 0 | 0.00 |
| **合计** | **FAIL** | **3,336** | **1** | **3,337** | 668.294 |

## 失败用例与错误信息

### 唯一失败：`tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）

精确命令 `cargo test --release` 原始输出：

```text
running 1 test
test foreground_progress_during_online_backups_and_rescan ... FAILED

failures:

---- foreground_progress_during_online_backups_and_rescan stdout ----
snapshots=129 completed_rescans=8
action=uncheck idle_us=6028 busy_us=4233 change_pct=-29.78 n=200 max_busy_us=6764
action=check idle_us=6766 busy_us=6292 change_pct=-7.01 n=200 max_busy_us=8415
action=next idle_us=9176 busy_us=1692 change_pct=-81.56 n=200 max_busy_us=40205
action=previous idle_us=1270 busy_us=1685 change_pct=32.68 n=200 max_busy_us=23074
action=detail_and_related idle_us=7043 busy_us=7299 change_pct=3.63 n=200 max_busy_us=22372
action=back idle_us=11799 busy_us=16977 change_pct=43.89 n=200 max_busy_us=24067

thread 'foreground_progress_during_online_backups_and_rescan' (37768) panicked at tests\latency.rs:229:5:
P95 regression >20% (idle/busy us): [(previous, 1270, 1685), (back, 11799, 16977)]
note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace

failures:
    foreground_progress_during_online_backups_and_rescan

test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out; finished in 12.28s
```

完整事实 `cargo test --release --no-fail-fast` 同一用例原始输出：

```text
---- foreground_progress_during_online_backups_and_rescan stdout ----
snapshots=124 completed_rescans=8
action=uncheck idle_us=4376 busy_us=4267 change_pct=-2.49 n=200 max_busy_us=11737
action=check idle_us=6284 busy_us=6672 change_pct=6.17 n=200 max_busy_us=8717
action=next idle_us=2080 busy_us=7983 change_pct=283.80 n=200 max_busy_us=44035
action=previous idle_us=1325 busy_us=2574 change_pct=94.26 n=200 max_busy_us=24272
action=detail_and_related idle_us=6574 busy_us=7336 change_pct=11.59 n=200 max_busy_us=23451
action=back idle_us=16321 busy_us=14638 change_pct=-10.31 n=200 max_busy_us=26105

thread 'foreground_progress_during_online_backups_and_rescan' (59188) panicked at tests\latency.rs:229:5:
P95 regression >20% (idle/busy us): [(next, 2080, 7983), (previous, 1325, 2574)]
note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace

failures:
    foreground_progress_during_online_backups_and_rescan

test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out; finished in 12.28s
```

- 两次运行均未在进度断言（`tests\latency.rs:73`）失败；均失败于 P95 回归断言（`tests\latency.rs:229:5`）。
- 两次运行的触发动作不同：精确命令为 `previous` 与 `back`；完整事实为 `next` 与 `previous`。
- Group 仅记录原始事实，不作根因归因。

## 缓存保护与 runner 完整性

- `D:\tmp\r275-l2-runner\target\`：门禁前后均 **2,115 个文件 / 634,911,180 B**，最新写入时间均 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用既有编译缓存；文件数 6,806 → 6,806，字节 3,736,241,342 → 3,736,252,743（构建/测试产物正常更新）。
- runner `native/` 完整性：同步后 308 项，门禁后仍 308 项；与主工作区 diff=0、runner-only=0、repo-only=0；对照 `astra-b48-fix3/native-manifest.txt` 308/308 一致。
- 主工作区 2 个范围文件在门禁后哈希与同步时一致（`ScopeRepoHashMismatch=0`）。
- Group 未修改任何产品源码或测试源码；仅写入本轮证据目录、报告并同步 2 个范围文件到隔离 runner。
- Group 未运行任何 Node 测试、浏览器测试或前端构建；未启动/停止/重启生产服务；未提交、未发布。

## 命令与退出码

| 步骤 | 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | ---: | --- |
| 文件大小检查 | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 305/305 合规，超限 0，最大 `native/tests/download.rs` 19,768 B |
| `native-l0` 初检 | `native-l0.exe <astra-b48-fix3/native-manifest.txt>` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| 构建 | `cargo build --release` | `D:\tmp\r275-l2-runner\native` | 0 | 0 warning / 0 error / 0 panic |
| `native-l0` 终检 | `native-l0.exe <astra-b48-fix3/native-manifest.txt>`（构建后） | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| 测试（精确命令） | `cargo test --release` | `D:\tmp\r275-l2-runner\native` | 101 | 13 个套件，176 passed / 1 failed / total 177（`tests\latency.rs` 首败后停止） |
| 测试（完整事实） | `cargo test --release --no-fail-fast` | `D:\tmp\r275-l2-runner\native` | 101 | 28 个套件，3,336 passed / 1 failed / total 3,337 |

## 证据文件

本轮证据目录：`artifacts/refactor/pure-rust-parity/group-rust-b48-fix3-20261228/`

- `sync-pre.json`、`sync-applied.json`、`verification.json`（同步前/后哈希、范围核对与 runner 终态完整性）
- `native-size.json`、`native-size-final.json`（305 个 `.rs` 文件大小明细）
- `native-l0.json`、`native-l0-final.json`（初检/终检结果与二进制信息）
- `rust-build.json`（正式构建退出码、耗时、环境与诊断）
- `rust-test.json`、`rust-test-no-fail-fast.json`（精确命令与完整事实套件解析）
- `target-before.json`、`target-after.json`、`cache-before-gate.json`、`cache-after-gate.json`（缓存保护复核）
- `logs/`（`native-l0`、`cargo build`、`cargo test` 的原始 stdout/stderr 日志）

---

FAIL：B48-fix3 纯 Rust 隔离门禁；文件大小 305/305（超限 0，最大 `native/tests/download.rs` 19,768 B），`native-l0` 308/308，`cargo build --release` exit 0（88.781 s），`cargo test --release` exit 101（176 passed / 1 failed / total 177）；完整事实 `--no-fail-fast` exit 101（3,336 passed / 1 failed / total 3,337），唯一失败用例 `tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）。
