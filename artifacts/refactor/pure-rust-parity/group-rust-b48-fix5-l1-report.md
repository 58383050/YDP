# Group 独立 Rust L1 定向门禁事实报告（B48-fix5）

- 执行时间：2026-12-28 15:26:21 CST 至 2026-12-28 15:37:25 CST（UTC 2026-12-28T07:26:21Z 至 2026-12-28T07:37:25Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，分支 `main...origin/main`，HEAD `b5f40a13` 加同步时未提交工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`（复用既有目录，保留 `target\` 与编译缓存）
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b48-fix5.txt`，1 项，35 B，SHA-256 `3F664DD9244AC359C4C0B3880FF61C366DCF7FB6A65A34360EA6EAAB2414E157`
- 完整清单（`native-l0` 用）：`artifacts/refactor/pure-rust-parity/astra-b48-fix5/native-manifest.txt`，308 项，SHA-256 `122A6AFF8139458643EF9F7EC754DAE6FDCEEDC020A5624BB3CAD0EC80A0BBBC`
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`
- 固定构建环境：`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`、`CARGO_HOME=D:\program files\tools\codeg-YDP\tmp\step22-astra\cache`、`CARGO_ENCODED_RUSTFLAGS=-Cdlltool=...\llvm-dlltool.cmd<US>-Clinker=rust-lld<US>-Clinker-flavor=ld.lld`（`<US>` 为 ASCII 0x1f）、`CC=...\zigcc.cmd`、`AR=...\zigar.cmd`、`ZIG_CC_PATH=...\cc\ziglang\zig.exe`、隔离 `TEMP/TMP=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 执行目录：文件大小检查、`cargo build --release` 与定向测试在 `D:\tmp\r275-l2-runner\native`；`native-l0` 按其程序契约在 `D:\tmp\r275-l2-runner` 读取 `native/`
- 严格边界：未运行任何 Node 测试、浏览器测试或前端构建；未修改任何产品源码或测试源码；未提交、未发布；未启动、停止或重启生产服务

## 结论

**PASS（B48-fix5 Rust L1 定向门禁）。**

- 文件大小门禁 **PASS**：305 个 `.rs` 文件全部 <= 20,000 B（超限 0，最大 `native/tests/download.rs` 19,768 B；门禁前后一致）。
- `native-l0` **PASS**：runner 根目录实测 308/308 OK（exit 0，stderr 0 行；构建后复跑与终检均为 308/308）。
- `cargo build --release` **PASS**：exit 0，39,377 ms；0 warning / 0 error / 0 panic。
- Rust L1 定向测试 **PASS**：`cargo test --release --test latency --test b45 --test ledger --test parity`，exit 0，538,544 ms；4 个套件，passed=3,080，failed=0，ignored=0，measured=0，filtered=0，total=3,080。
- 严格按用户限定，只运行受影响的 4 个套件，未运行全量 28 套件。
- 上一轮 B48-fix4 失败的 4 个用例在本轮日志中全部为 `ok`：
  1. `tests\b45.rs::monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded`
  2. `tests\ledger.rs::effective::artists::fast_scroll`
  3. `tests\parity.rs::contracts::inventory::adjudication::new_issue_never_inherits_a_nearby_verdict`
  4. `tests\parity.rs::contracts::range_selection::scrolling_while_typing_keeps_the_query_and_intersection_live`

## 范围与增量同步

- 同步前主工作区 `native/` 308 个文件，runner `native/` 308 个文件；逐文件 SHA-256 比对差异恰为 1 项，与 `scope-b48-fix5.txt` 完全一致（仅 `native/src/gallery/replay.rs`）。
- 范围声明字节数与主工作区实际大小一致：声明 17,313 B = 实际 17,313 B。
- 仅同步 `native/src/gallery/replay.rs` 1 个文件；未同步或改动 runner `native/` 的其他文件。
- 同步后 runner `native/` 308 个文件，与主工作区逐文件比对：diff=0、runner-only=0、repo-only=0；对照 `astra-b48-fix5/native-manifest.txt`：missing=0、sizeMismatch=0。
- 门禁后复核 runner `native/`：仍为 308 个文件，diff=0、runner-only=0、repo-only=0；范围文件在主工作区的哈希与同步时一致（`ScopeRepoHashMismatch=0`）。

| 同步文件 | 同步前 runner 字节 | 同步后 runner / 主工作区字节 | 同步前 runner SHA-256 | 同步后 runner / 主工作区 SHA-256 |
| --- | ---: | ---: | --- | --- |
| `native/src/gallery/replay.rs` | 16,607 | 17,313 | `24D41E4A1BD431E5D2BB70F42D4F85B323F24C9628EBCC8BEB33CA94775F085A` | `384932D2CA50D755674F0EDDAF59D24DEF3A5D207354D851A805CDBBB296907B` |

## 文件大小门禁

- 范围：runner `native/**/*.rs`。
- 检查结果：305/305 合规，上限 20,000 B，超限 0。
- 最大文件：`native/tests/download.rs`，19,768 B。
- 门禁前 `native-size.json` 与门禁后 `native-size-final.json` 结果一致。

## `native-l0`

- 执行目录：`D:\tmp\r275-l2-runner`（按 `native-l0` 程序契约读取相对路径 `native/`）。
- 命令：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe "D:\program files\tools\codeg-YDP\artifacts\refactor\pure-rust-parity\astra-b48-fix5\native-manifest.txt"`
- 构建后复跑：exit 0，1,136 ms，stdout 308 行，stderr 0 行，OK 308 行，非 OK 0 行。
- 终检（构建后）：exit 0，1,100 ms，stdout 308 行，stderr 0 行，OK 308 行，非 OK 0 行。
- 清单核对：308/308 一致，missing=0，sizeMismatch=0。

## `cargo build --release`

- 执行目录：`D:\tmp\r275-l2-runner\native`。
- 命令：`cargo build --release`（使用上述固定工具链、环境变量与隔离编译缓存）。
- 结果：exit 0，39,377 ms。
- 诊断：warning=0，error=0，panic=0。
- stderr：`Compiling r275-lab v0.1.0 (D:\tmp\r275-l2-runner\native)`、`Finished release profile [optimized] target(s) in 38.97s`。

## Rust L1 定向测试

- 执行目录：`D:\tmp\r275-l2-runner\native`。
- 精确命令：`cargo test --release --test latency --test b45 --test ledger --test parity`
- 结果：exit 0，538,544 ms；4 个套件，passed=3,080，failed=0，ignored=0，measured=0，filtered=0，total=3,080。
- Cargo stderr：增量编译 `Finished release profile [optimized] target(s) in 1.39s`，随后依次运行 `b45`、`latency`、`ledger`、`parity` 4 个测试二进制。

| 套件 | 状态 | Passed | Failed | Ignored | Total | 套件耗时 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `tests\b45.rs` | ok | 35 | 0 | 0 | 35 | 6.60 s |
| `tests\latency.rs` | ok | 1 | 0 | 0 | 1 | 10.70 s |
| `tests\ledger.rs` | ok | 884 | 0 | 0 | 884 | 18.71 s |
| `tests\parity.rs` | ok | 2,160 | 0 | 0 | 2,160 | 500.56 s |
| **合计** | **ok** | **3,080** | **0** | **0** | **3,080** | **538.544 s（命令总耗时）** |

## 失败清单与分类

- 本轮门禁失败用例：0。
- 技术失败：0；业务歧义：0；WARNING：0。
- 未执行项：全量 28 套件（按本轮用户限定不执行）；Node 测试（按严格规则禁止执行）。

## 缓存保护与 runner 完整性

- `D:\tmp\r275-l2-runner\target\`：门禁前后均 **2,115 个文件 / 634,911,180 B**，最新写入时间均 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用既有编译缓存；文件数 6,806 → 6,806，字节 3,736,230,215 → 3,736,246,599（构建/测试产物正常更新）。
- runner `native/` 完整性：同步后 308 项，门禁后仍 308 项；与主工作区 diff=0、runner-only=0、repo-only=0；对照 `astra-b48-fix5/native-manifest.txt` 308/308 一致。
- 主工作区范围文件在门禁后哈希与同步时一致（`ScopeRepoHashMismatch=0`）。
- Group 未修改任何产品源码或测试源码；仅写入本轮证据目录、报告并同步 1 个范围文件到隔离 runner。
- Group 未运行任何 Node 测试、浏览器测试或前端构建；未启动/停止/重启生产服务；未提交、未发布。

## 命令与退出码

| 步骤 | 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | ---: | --- |
| 文件大小检查（门禁前） | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 305/305 合规，超限 0，最大 `native/tests/download.rs` 19,768 B |
| 构建 | `cargo build --release` | `D:\tmp\r275-l2-runner\native` | 0 | 0 warning / 0 error / 0 panic |
| `native-l0` 复跑（构建后） | `native-l0.exe "<astra-b48-fix5/native-manifest.txt>"` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| `native-l0` 终检（构建后） | `native-l0.exe "<astra-b48-fix5/native-manifest.txt>"` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| Rust L1 定向测试 | `cargo test --release --test latency --test b45 --test ledger --test parity` | `D:\tmp\r275-l2-runner\native` | 0 | 4 个套件，3,080 passed / 0 failed / total 3,080 |
| 文件大小检查（门禁后） | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 305/305 合规，超限 0，最大 `native/tests/download.rs` 19,768 B |

## 执行备注（不改变门禁结论）

- 首次 `cargo build --release` 通过 PowerShell `2>` 重定向启动时，PowerShell 5 将 Cargo 的 stderr 进度行误判为 `NativeCommandError` 并中止包装脚本；确认无残留 `cargo`/`rustc`/`rust-lld` 进程后，改用 `Start-Process` 正确重定向重跑，得到上述 exit 0、39,377 ms 的正式构建结果，0 warning / 0 error / 0 panic。
- 首次 `native-l0` 调用未切换到 runner 根目录，实际校验了主工作区 `native/`（308/308 OK）；随后按 `native-l0` 契约在 `D:\tmp\r275-l2-runner` 根目录重跑两次，均 308/308 OK，证据以 runner 根目录实测的 `native-l0.json` 与 `native-l0-final.json` 为准。误调用未修改任何文件。

## 证据文件

本轮证据目录：`artifacts/refactor/pure-rust-parity/group-rust-b48-fix5-20261228/`

- `scope-pre.json`（范围、声明大小、同步前哈希与清单信息）
- `sync-applied.json`、`sync-verified.json`（增量同步结果与 runner 完整性）
- `native-size.json`、`native-size-final.json`（305 个 `.rs` 文件大小明细）
- `native-l0.json`、`native-l0-final.json`（runner 根目录构建后复跑/终检结果与二进制信息）
- `rust-build.json`（正式构建退出码、耗时、环境与诊断）
- `rust-test-meta.json`、`rust-test.json`（精确命令、套件解析与汇总）
- `target-before.json`、`target-after.json`、`cache-before-gate.json`、`cache-after-gate.json`（缓存保护复核）
- `verification.json`（门禁后 runner 完整性、清单一致性与范围哈希稳定性）
- `logs/`（`native-l0`、`cargo build`、`cargo test` 的原始 stdout/stderr 日志）

---

PASS：B48-fix5 Rust L1 定向门禁；文件大小 305/305（超限 0，最大 `native/tests/download.rs` 19,768 B），`native-l0` 308/308，`cargo build --release` exit 0（39.377 s），定向测试 exit 0（4 套件，3,080 passed / 0 failed / total 3,080）。
