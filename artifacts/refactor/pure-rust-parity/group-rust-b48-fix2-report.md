# Group 独立 Rust 门禁事实报告（B48-fix2）

- 执行时间：2026-12-28 14:10:03 CST 至 2026-12-28 14:25:42 CST（UTC 2026-12-28T06:10:03Z 至 2026-12-28T06:25:42Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，分支 `main...origin/main`，HEAD `b5f40a13` 加同步时未提交工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`（复用既有目录，保留 `target\` 与编译缓存）
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b48-fix2.txt`，3 项，SHA-256 `D468311542E3C2F93A069FF15E487D98AC3F4B21885011E297545B3A63E9F61D`
- 完整清单（`native-l0` 用）：`artifacts/refactor/pure-rust-parity/astra-b48-fix2/native-manifest.txt`，308 项，SHA-256 `27A71D5A4975195071692B24C492F6E6A47560934444EC55C2F4FA9E67A568DE`
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`、`CARGO_HOME=D:\program files\tools\codeg-YDP\tmp\step22-astra\cache`
- 固定构建环境：`CARGO_ENCODED_RUSTFLAGS=-Cdlltool=D:\program files\tools\codeg-YDP\tmp\step22-astra\llvm-dlltool.cmd<US>-Clinker=rust-lld<US>-Clinker-flavor=ld.lld`（`<US>` 为 ASCII 0x1f）；`CC=...\zigcc.cmd`、`AR=...\zigar.cmd`、`ZIG_CC_PATH=...\cc\ziglang\zig.exe`、隔离 `TEMP/TMP=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 执行目录：`cargo build --release` 与 `cargo test --release` 在 `D:\tmp\r275-l2-runner\native`；`native-l0` 按其程序契约在 `D:\tmp\r275-l2-runner` 读取 `native/`
- 严格边界：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建；未修改任何产品源码或测试源码；未提交、未发布；未启动、停止或重启生产服务

## 结论

**FAIL（B48-fix2 纯 Rust 隔离门禁）。**

- 文件大小门禁 **PASS**：305 个 `.rs` 文件全部 <= 20,000 B（超限 0，最大 `native/tests/download.rs` 19,768 B）。
- `native-l0` **PASS**：构建前初检 308/308（exit 0，193 ms）；构建/测试后终检 308/308（exit 0，228 ms）。
- `cargo build --release` **PASS**：exit 0，33.245 s；0 warning / 0 error / 0 panic。
- `cargo test --release` **FAIL**：exit 101，68.983 s；13 个套件，passed=176，failed=1，ignored=0，total=177（在 `tests\latency.rs` 首败后停止）。
- 补充 `cargo test --release --no-fail-fast`（完整事实）：exit 101，644.489 s；28 个套件；passed=3,336，failed=1，ignored=0，measured=0，filtered=0，total=3,337。
- 唯一失败用例：`tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）。两次运行分别失败于在线备份进度断言（`tests\latency.rs:73:17`）与 P95 回归断言（`tests\latency.rs:229:5`，`previous` 115.75%）。B48-fix2 目标 W90 在本次隔离门禁中仍未通过。

## 范围与增量同步

- 同步前主工作区 `native/` 308 个文件，runner `native/` 308 个文件；逐文件 SHA-256 比对差异恰为 3 项，与 `scope-b48-fix2.txt` 完全一致（`DiffEqualsScope=true`，范围外 0，缺失 0，两侧独有 0）。
- 范围声明字节数与主工作区实际大小不一致 0 项；主工作区 `native/` 对照 `astra-b48-fix2/native-manifest.txt`：308/308 一致。
- 仅同步这 3 个范围文件：3 项哈希更新，0 项新增，0 项未变；同步后 3 项哈希全部与主工作区一致。
- 同步后 runner `native/` 共 308 个文件；与主工作区逐文件比对：diff=0、runner-only=0、repo-only=0；对照 `astra-b48-fix2/native-manifest.txt`：missing=0、extras=0、sizeMismatch=0。
- 门禁后复核 runner `native/`：diff=0、runner-only=0、repo-only=0；3 个范围文件在主工作区的哈希与同步时一致（`ScopeRepoHashMismatch=0`）。

| 同步文件 | 同步前 runner | 同步后 runner / 主工作区 | SHA-256（同步后） |
| --- | ---: | ---: | --- |
| `native/src/gallery/replay.rs` | 15,857 B | 16,339 B | `168F0BF03C4B372B66242EB721E2638415781F6B264298A8CFEE28C712709197` |
| `native/src/interaction.rs` | 12,014 B | 12,340 B | `B624F0876B3C973490C1956B282AD06E0A578A293714BC06E1AD69CCBA90FEF6` |
| `native/src/sample.rs` | 15,089 B | 15,151 B | `8D63521CB4E6F64A31FA5CB0470C3AF8AEF832BE4C791E68333263B01C3A4989` |

## 文件大小检查

- 检查对象：runner `D:\tmp\r275-l2-runner\native` 下全部 `.rs` 文件。
- 初检结果：**PASS**；checked=305，overLimit=0，max=`native/tests/download.rs`（19,768 B），allOk=true。
- 终检结果：**PASS**；checked=305，overLimit=0，max=`native/tests/download.rs`（19,768 B），allOk=true。
- 本轮 3 个范围文件均 <= 20,000 B：`replay.rs` 16,339 B、`interaction.rs` 12,340 B、`sample.rs` 15,151 B；`native/Cargo.toml` 1,689 B（亦由 `native-l0` 校验）。
- 完整逐文件结果见 `group-rust-b48-fix2-20261228/native-size.json` 与 `native-size-final.json`。

## native-l0

| 阶段 | 命令 | 工作目录 | 退出码 | 结果 | 耗时 | 二进制 SHA-256 |
| --- | --- | --- | ---: | --- | ---: | --- |
| 构建前初检 | `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe D:\program files\tools\codeg-YDP\artifacts\refactor\pure-rust-parity\astra-b48-fix2\native-manifest.txt` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK，0 non-OK，stderr 空 | 193 ms | `4D00C0605258393719CBEA0768DF002550EA8CDEDCB04E363EA2A27DB5E4C804` |
| 测试后终检 | 同上（重新构建后的二进制） | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK，0 non-OK，stderr 空 | 228 ms | `4D00C0605258393719CBEA0768DF002550EA8CDEDCB04E363EA2A27DB5E4C804` |

## cargo build --release

- 命令：`cargo build --release`；工作目录：`D:\tmp\r275-l2-runner\native`。
- 退出码：0；耗时：33,245 ms。
- 诊断：0 warning / 0 error / 0 panic；stderr 为：

```text
   Compiling r275-lab v0.1.0 (D:\tmp\r275-l2-runner\native)
    Finished `release` profile [optimized] target(s) in 33.12s
```

- 环境说明：首次尝试未设置固定 `CARGO_ENCODED_RUSTFLAGS`，导致 `dlltool.exe` 落到 Zig 入口并报 `unknown command: -d`，exit 101；该次为隔离环境参数配置错误，日志保留于 `rust-build-attempt1.json` / `logs/rust-build-attempt1.*`，**不计入门禁结果**。恢复固定工具链环境后正式构建如上，exit 0。
- 原始日志：`group-rust-b48-fix2-20261228/logs/rust-build.stdout.log`、`rust-build.stderr.log`。

## cargo test --release（精确命令）

- 命令：`cargo test --release`；工作目录：`D:\tmp\r275-l2-runner\native`。
- 退出码：101；耗时：68,983 ms。
- 实际运行 13 个套件：passed=176，failed=1，ignored=0，measured=0，filtered=0，total=177。
- 首败位置：`tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）。
- 原始日志：`group-rust-b48-fix2-20261228/logs/rust-test.stdout.log`、`rust-test.stderr.log`。

| 套件 | 状态 | passed | failed | total | 耗时(s) |
| --- | --- | ---: | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 | 0.00 |
| `tests\authorization.rs` | ok | 3 | 0 | 3 | 0.22 |
| `tests\b45.rs` | ok | 35 | 0 | 35 | 6.79 |
| `tests\combined.rs` | ok | 4 | 0 | 4 | 1.98 |
| `tests\crawl.rs` | ok | 10 | 0 | 10 | 4.73 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 6 | 7.56 |
| `tests\desktop.rs` | ok | 6 | 0 | 6 | 2.49 |
| `tests\download.rs` | ok | 96 | 0 | 96 | 15.76 |
| `tests\gallery.rs` | ok | 15 | 0 | 15 | 3.81 |
| `tests\gate.rs` | ok | 1 | 0 | 1 | 0.14 |
| `tests\latency.rs` | **FAILED** | 0 | 1 | 1 | 19.89 |
| **合计** | **FAIL** | **176** | **1** | **177** | 68.983 |

## cargo test --release --no-fail-fast（完整事实）

- 命令：`cargo test --release --no-fail-fast`；工作目录：`D:\tmp\r275-l2-runner\native`。
- 退出码：101；耗时：644,489 ms。
- 28 个套件：passed=3,336，failed=1，ignored=0，measured=0，filtered=0，total=3,337。
- 失败套件：`tests\latency.rs`；其余 27 个套件全部通过。
- 原始日志：`group-rust-b48-fix2-20261228/logs/rust-test-no-fail-fast.stdout.log`、`rust-test-no-fail-fast.stderr.log`。

| 套件 | 状态 | passed | failed | total | 耗时(s) |
| --- | --- | ---: | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 | 0.00 |
| `tests\authorization.rs` | ok | 3 | 0 | 3 | 0.31 |
| `tests\b45.rs` | ok | 35 | 0 | 35 | 6.40 |
| `tests\combined.rs` | ok | 4 | 0 | 4 | 2.03 |
| `tests\crawl.rs` | ok | 10 | 0 | 10 | 4.74 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 6 | 7.76 |
| `tests\desktop.rs` | ok | 6 | 0 | 6 | 2.24 |
| `tests\download.rs` | ok | 96 | 0 | 96 | 16.28 |
| `tests\gallery.rs` | ok | 15 | 0 | 15 | 4.33 |
| `tests\gate.rs` | ok | 1 | 0 | 1 | 0.12 |
| `tests\latency.rs` | **FAILED** | 0 | 1 | 1 | 16.04 |
| `tests\ledger.rs` | ok | 884 | 0 | 884 | 18.15 |
| `tests\login.rs` | ok | 3 | 0 | 3 | 3.87 |
| `tests\matrix.rs` | ok | 9 | 0 | 9 | 1.22 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 8 | 2.06 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 18 | 7.89 |
| `tests\parity.rs` | ok | 2,160 | 0 | 2,160 | 496.11 |
| `tests\projection.rs` | ok | 4 | 0 | 4 | 2.04 |
| `tests\review.rs` | ok | 6 | 0 | 6 | 4.81 |
| `tests\review_misc.rs` | ok | 34 | 0 | 34 | 21.49 |
| `tests\scale.rs` | ok | 1 | 0 | 1 | 1.80 |
| `tests\static_formats.rs` | ok | 2 | 0 | 2 | 2.80 |
| `tests\storage.rs` | ok | 13 | 0 | 13 | 2.24 |
| `tests\storage_full.rs` | ok | 5 | 0 | 5 | 6.40 |
| `tests\storage_package.rs` | ok | 13 | 0 | 13 | 9.13 |
| `Doc-tests r275_lab` | ok | 0 | 0 | 0 | 0.00 |
| **合计** | **FAIL** | **3,336** | **1** | **3,337** | 644.489 |

## 失败用例与错误信息

### 唯一失败：`tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）

精确命令 `cargo test --release` 原始输出：

```text
test foreground_progress_during_online_backups_and_rescan ... FAILED

failures:

---- foreground_progress_during_online_backups_and_rescan stdout ----

thread 'foreground_progress_during_online_backups_and_rescan' (58632) panicked at tests\latency.rs:73:17:
assertion failed: copies.load(Ordering::Acquire) > initial_copies.unwrap()
note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace

thread 'foreground_progress_during_online_backups_and_rescan' (58632) panicked at tests\latency.rs:153:17:
called `Result::unwrap()` on an `Err` value: Any { .. }

test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out; finished in 19.89s
```

同一精确命令的 stderr 另含：

```text
thread '<unnamed>' (51508) panicked at /rustc/20ddd01716a87c0fcf06ae4752d85a4abc15bcdf/library/std\src\io\stdio.rs:1209:9:
failed printing to stdout: 管道正在被关闭。 (os error 232)
Error: "service worker failed"
error: test failed, to rerun pass `--test latency`
```

完整事实 `cargo test --release --no-fail-fast` 原始输出：

```text
snapshots=93 completed_rescans=8
action=uncheck idle_us=5050 busy_us=4546 change_pct=-9.98 n=200 max_busy_us=21869
action=check idle_us=6332 busy_us=6344 change_pct=0.19 n=200 max_busy_us=27336
action=next idle_us=23161 busy_us=20182 change_pct=-12.86 n=200 max_busy_us=28723
action=previous idle_us=8525 busy_us=18393 change_pct=115.75 n=200 max_busy_us=29582
action=detail_and_related idle_us=6082 busy_us=6072 change_pct=-0.16 n=200 max_busy_us=7335
action=back idle_us=14292 busy_us=11809 change_pct=-17.37 n=200 max_busy_us=26015

thread 'foreground_progress_during_online_backups_and_rescan' (42480) panicked at tests\latency.rs:229:5:
P95 regression >20% (idle/busy us): [("previous", 8525, 18393)]
```

- 两次运行均失败，但失败断言不同：精确命令失败于在线备份进度断言（`copies` 未在回放期间增长，line 73），完整事实失败于 `previous` 动作 P95 回归 115.75%（line 229）。
- Group 仅记录原始事实，不作根因归因。

## 缓存保护与 runner 完整性

- `D:\tmp\r275-l2-runner\target\`：门禁前后均 **2,115 个文件 / 634,911,180 B**，最新写入时间均 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用既有编译缓存；文件数 6,749 → 6,806，字节 3,724,060,109 → 3,736,241,342，构建/测试产物正常更新。
- runner `native/` 完整性：同步后 308 项，门禁后仍 308 项；与主工作区 diff=0、runner-only=0、repo-only=0；对照 `astra-b48-fix2/native-manifest.txt` 308/308 一致。
- 主工作区 3 个范围文件在门禁后哈希与同步时一致（`ScopeRepoHashMismatch=0`）。
- Group 未修改任何产品源码或测试源码；仅写入本轮证据目录、报告并同步 3 个范围文件到隔离 runner。
- Group 未运行任何 Node 测试、浏览器测试或前端构建；未启动/停止/重启生产服务；未提交、未发布。

## 命令与退出码

| 步骤 | 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | ---: | --- |
| 文件大小检查 | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 305/305 合规，超限 0，最大 `native/tests/download.rs` 19,768 B |
| `native-l0` 初检 | `native-l0.exe <astra-b48-fix2/native-manifest.txt>` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| 构建 | `cargo build --release` | `D:\tmp\r275-l2-runner\native` | 0 | 0 warning / 0 error / 0 panic |
| `native-l0` 终检 | `native-l0.exe <astra-b48-fix2/native-manifest.txt>`（测试后） | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| 测试（精确命令） | `cargo test --release` | `D:\tmp\r275-l2-runner\native` | 101 | 13 个套件，176 passed / 1 failed / total 177（`tests\latency.rs` 首败后停止） |
| 测试（完整事实） | `cargo test --release --no-fail-fast` | `D:\tmp\r275-l2-runner\native` | 101 | 28 个套件，3,336 passed / 1 failed / total 3,337 |

## 证据文件

本轮证据目录：`artifacts/refactor/pure-rust-parity/group-rust-b48-fix2-20261228/`

- `sync-pre.json`、`verification.json`（同步前/后哈希、范围核对与 runner 终态完整性）
- `native-size.json`、`native-size-final.json`（305 个 `.rs` 文件大小明细）
- `native-l0.json`、`native-l0-final.json`（初检/终检结果与二进制信息）
- `rust-build.json`（正式构建退出码、耗时、环境与诊断；`rust-build-attempt1.json` 记录首次环境参数错误，不计入门禁结果）
- `rust-test.json`、`rust-results.json`（精确命令结果与套件解析）
- `rust-test-no-fail-fast.json`、`rust-results-no-fail-fast.json`（完整事实与失败明细）
- `target-before.json`、`target-after.json`、`cache-before-gate.json`、`cache-after-gate.json`（缓存保护复核）
- `logs/`（`native-l0`、`cargo build`、`cargo test` 的原始 stdout/stderr 日志）

---

FAIL：B48-fix2 纯 Rust 隔离门禁；文件大小 305/305（超限 0，最大 `native/tests/download.rs` 19,768 B），`native-l0` 308/308，`cargo build --release` exit 0（33.245 s），`cargo test --release` exit 101（176 passed / 1 failed / total 177）；完整事实 `--no-fail-fast` exit 101（3,336 passed / 1 failed / total 3,337），唯一失败用例 `tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）。
