# Group 独立 Rust L2 全量隔离门禁事实报告（B52-db + B52-ui 合并批次）

- 执行时间：2026-12-28 19:28:27 CST 至 2026-12-28 19:43:47 CST（UTC 2026-12-28T11:28:27Z 至 2026-12-28T11:43:47Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，分支 `main...origin/main`，HEAD `56586780dd96f6ee94d7d4b262fc0ff44dbda83e` 加同步时未提交工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`（复用既有目录，保留 `target\` 与编译缓存）
- 范围清单：
  - `artifacts/refactor/pure-rust-parity/scope-b52-db.txt`：4 项，136 B，SHA-256 `FBDBAACAF0CDA78F333ED18240F9D6E103BC351764A381F602AFCA129E8AD6FC`
  - `artifacts/refactor/pure-rust-parity/scope-b52-ui.txt`：13 项，558 B，SHA-256 `20BB5E96D0E148D27BCC46644A2B96D9010C6C173995AA7DE99222BC650C3A31`
  - 合并去重后唯一范围 17 项（无重叠）；清单内 17 项声明字节数与主工作区文件逐一一致
- 完整清单（`native-l0` 用）：本轮同步后 runner `native/` 生成 `native-manifest.txt`，347 项，13,806 B，SHA-256 `EC272D9597F47E5E4B3C350FD6713AECE7B83CE151A178BE817ABBC9EBAB9271`
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`
- 固定构建环境：`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`、`CARGO_HOME=D:\program files\tools\codeg-YDP\tmp\step22-astra\cache`、`CARGO_ENCODED_RUSTFLAGS=-Cdlltool=...\llvm-dlltool.cmd<US>-Clinker=rust-lld<US>-Clinker-flavor=ld.lld`（`<US>` 为 ASCII 0x1f）、`CC=...\zigcc.cmd`、`AR=...\zigar.cmd`、`ZIG_CC_PATH=...\zig.exe`（实际完整值见 `rust-build.json`）、隔离 `TEMP/TMP=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，门禁前后未修改
- 执行目录：文件大小检查、`cargo build --release` 与全量测试在 `D:\tmp\r275-l2-runner\native` 执行；`native-l0` 按程序契约在 `D:\tmp\r275-l2-runner` 读取 `native/`
- 严格边界：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建；未修改任何产品源码或测试源码；未提交、未发布；未启动、停止或重启生产服务

## 结论

**PASS（B52-db + B52-ui 合并批次 Rust L2 全量隔离门禁）。**

- 文件大小门禁 **PASS**：344 个 `.rs` 文件全部 <= 20,000 B（超限 0，最大 `native/src/gallery/manage.rs` 19,968 B；门禁前后一致）。
- `native-l0` **PASS**：构建前初检 347/347 OK（exit 0，201 ms，stderr 0 行）；构建后终检 347/347 OK（exit 0，256 ms，stderr 0 行）。
- `cargo build --release` **PASS**：exit 0，70,836 ms（1m 10s），0 warning / 0 error / 0 panic。
- `cargo test --release` **PASS**：exit 0，755,053 ms（12m 35s）；31 个套件，passed=3,452，failed=0，ignored=0，filtered=0，total=3,452；失败清单为空。
- 精确 `cargo test --release` 已全量通过，未触发补充 `--no-fail-fast`（无需二次全量）。
- 与 B51 全量门禁的 51 项失败对照：本轮同一全量命令 0 失败。
- 同步完整性：仅同步两份清单内 17 个文件；同步前主工作区与 runner 的 `native/` 均为 347 项且差异恰好为这 17 项（missing=0、extras=0）；同步后 17/17 哈希一致、runner 仍为 347 项（changed=17、added=0、removed=0）；门禁后 runner 与同步后快照一致（changed=0、added=0、removed=0），主工作区 17 个范围文件哈希稳定（mismatch=0）。
- 缓存保护：`target\` 门禁前后均为 2,115 文件 / 634,911,180 B，最新写入时间均为 `2026-12-27T11:02:15.4458649Z`；编译缓存 `tmp\pure-rust-parity-target` 保留并正常更新（7,004 文件，4,246,794,682 B -> 4,246,968,372 B，+174,690 B）。
- 主工作区已跟踪差异在门禁前后均为 111 文件、+2,582 / -1,067，暂存区差异 0；Group 未改动产品/测试源码，仅写入本轮证据目录、本报告并同步 17 个范围文件到隔离 runner。

## 命令与退出码

| 步骤 | 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | ---: | --- |
| 增量同步 | 按 `scope-b52-db.txt` + `scope-b52-ui.txt` 复制 17 项到 runner | `D:\program files\tools\codeg-YDP` -> `D:\tmp\r275-l2-runner` | 0 | 17/17 更新，哈希与主工作区一致；runner 347 项无增删 |
| 文件大小检查（同步后） | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 344/344 合规，超限 0，最大 19,968 B |
| `native-l0`（构建前初检） | `native-l0.exe "<group-rust-b52-l2-20261228/native-manifest.txt>"` | `D:\tmp\r275-l2-runner` | 0 | 347/347 OK，non-OK 0，stderr 空，201 ms |
| 构建 | `cargo build --release` | `D:\tmp\r275-l2-runner\native` | 0 | 0 warning / 0 error / 0 panic，70,836 ms |
| 全量测试 | `cargo test --release` | `D:\tmp\r275-l2-runner\native` | 0 | 31 套件，3,452 passed / 0 failed / 0 ignored / total 3,452，755,053 ms |
| 文件大小检查（门禁后） | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 344/344 合规，超限 0，最大 19,968 B |
| `native-l0`（构建后终检） | 重建后 `native-l0.exe "<group-rust-b52-l2-20261228/native-manifest.txt>"` | `D:\tmp\r275-l2-runner` | 0 | 347/347 OK，non-OK 0，stderr 空，256 ms |

## 全量测试套件明细

精确命令：`cargo test --release`（exit 0）。以下为 31 个套件逐项统计：

| # | 套件 | Passed | Failed | 耗时(s) |
| ---: | --- | ---: | ---: | ---: |
| 1 | `unittests src\lib.rs` | 0 | 0 | 0.00 |
| 2 | `unittests src\bin\handoff-diff.rs` | 0 | 0 | 0.00 |
| 3 | `unittests src\bin\native-l0.rs` | 0 | 0 | 0.00 |
| 4 | `unittests src\main.rs` | 51 | 0 | 0.04 |
| 5 | `tests\authorization.rs` | 3 | 0 | 0.23 |
| 6 | `tests\b45.rs` | 35 | 0 | 6.11 |
| 7 | `tests\b49_dashboard.rs` | 6 | 0 | 1.82 |
| 8 | `tests\combined.rs` | 4 | 0 | 1.91 |
| 9 | `tests\crawl.rs` | 10 | 0 | 4.61 |
| 10 | `tests\crawl_catalog.rs` | 6 | 0 | 7.59 |
| 11 | `tests\desktop.rs` | 6 | 0 | 1.37 |
| 12 | `tests\diagnostics.rs` | 13 | 0 | 3.81 |
| 13 | `tests\download.rs` | 96 | 0 | 14.85 |
| 14 | `tests\gallery.rs` | 15 | 0 | 4.56 |
| 15 | `tests\gate.rs` | 1 | 0 | 0.61 |
| 16 | `tests\latency.rs` | 1 | 0 | 9.86 |
| 17 | `tests\ledger.rs` | 929 | 0 | 27.48 |
| 18 | `tests\login.rs` | 3 | 0 | 3.93 |
| 19 | `tests\matrix.rs` | 9 | 0 | 1.04 |
| 20 | `tests\pairs_pixels.rs` | 8 | 0 | 1.75 |
| 21 | `tests\pairs_round.rs` | 18 | 0 | 7.74 |
| 22 | `tests\parity.rs` | 2160 | 0 | 458.24 |
| 23 | `tests\projection.rs` | 4 | 0 | 1.92 |
| 24 | `tests\review.rs` | 6 | 0 | 3.09 |
| 25 | `tests\review_misc.rs` | 34 | 0 | 21.09 |
| 26 | `tests\scale.rs` | 1 | 0 | 1.76 |
| 27 | `tests\static_formats.rs` | 2 | 0 | 2.82 |
| 28 | `tests\storage.rs` | 13 | 0 | 2.53 |
| 29 | `tests\storage_full.rs` | 5 | 0 | 4.84 |
| 30 | `tests\storage_package.rs` | 13 | 0 | 7.62 |
| 31 | `Doc-tests r275_lab` | 0 | 0 | 0.00 |

汇总：passed=3,452，failed=0，ignored=0，measured=0，filtered=0，total=3,452。失败清单：无。

## 证据文件

本轮证据目录：`artifacts/refactor/pure-rust-parity/group-rust-b52-l2-20261228/`

- `scope-pre.json`（两份范围清单、17 项声明大小/主工作区与 runner 哈希、runner 347 项同步前快照、target/缓存初态）
- `target-before.json`、`cache-before-gate.json`（门禁前缓存保护基线）
- `sync-applied.json`、`runner-after-sync.json`（增量同步 17 项明细与同步后 runner 347 项快照）
- `native-manifest.txt`（`native-l0` 完整清单，347 项，SHA-256 `EC272D9597F47E5E4B3C350FD6713AECE7B83CE151A178BE817ABBC9EBAB9271`）
- `native-size.json`、`native-size-final.json`（344 个 `.rs` 文件大小明细与前后检查）
- `native-l0.json`、`native-l0-final.json`（构建前/后 `native-l0` 结果与二进制信息）
- `rust-build.json`（构建命令、环境、退出码、耗时与诊断）
- `rust-test.json`、`rust-results.json`（精确全量测试命令、退出码、耗时、31 套件统计与失败清单）
- `runner-after-gate.json`（门禁后 runner 347 项快照及零漂移比对）
- `target-after.json`、`cache-after-gate.json`（门禁后缓存状态）
- `verification.json`（runner 完整性、范围哈希稳定性、缓存保护与终检汇总）
- `logs/`（`native-l0`、`native-l0-final`、`rust-build`、`rust-test` 的原始 stdout/stderr 日志）

---

PASS：B52-db + B52-ui 合并批次 Rust L2 全量隔离门禁；文件大小 344/344（超限 0，最大 `native/src/gallery/manage.rs` 19,968 B），`native-l0` 347/347，`cargo build --release` exit 0（0 warning/0 error，70.836 s），`cargo test --release` exit 0（31 套件 3,452 passed / 0 failed / total 3,452，755.053 s），未触发 `--no-fail-fast`。
