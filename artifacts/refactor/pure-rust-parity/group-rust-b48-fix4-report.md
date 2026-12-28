# Group 独立 Rust 门禁事实报告（B48-fix4）

- 执行时间：2026-12-28 15:02:05 CST 至 2026-12-28 15:17:35 CST（UTC 2026-12-28T07:02:05Z 至 2026-12-28T07:17:35Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，分支 `main...origin/main`，HEAD `b5f40a13` 加同步时未提交工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`（复用既有目录，保留 `target\` 与编译缓存）
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b48-fix4.txt`，2 项，62 B，SHA-256 `26F74743773127CE1BE4BB038A15F0ACB1DEB2A58DF9DCF8661D6C257037CD8A`
- 完整清单（`native-l0` 用）：`artifacts/refactor/pure-rust-parity/astra-b48-fix4/native-manifest.txt`，308 项，SHA-256 `8DAD6AAF41742BE422D8C77338C95D3C6A5AB97A0BE36DB9EDD9C56723B8C5EE`
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`、`CARGO_HOME=D:\program files\tools\codeg-YDP\tmp\step22-astra\cache`
- 固定构建环境：`CARGO_ENCODED_RUSTFLAGS=-Cdlltool=D:\program files\tools\codeg-YDP\tmp\step22-astra\llvm-dlltool.cmd<US>-Clinker=rust-lld<US>-Clinker-flavor=ld.lld`（`<US>` 为 ASCII 0x1f）；`CC=...\zigcc.cmd`、`AR=...\zigar.cmd`、`ZIG_CC_PATH=...\cc\ziglang\zig.exe`、隔离 `TEMP/TMP=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 执行目录：`cargo build --release` 与 `cargo test --release` 在 `D:\tmp\r275-l2-runner\native`；`native-l0` 按其程序契约在 `D:\tmp\r275-l2-runner` 读取 `native/`
- 严格边界：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建；未修改任何产品源码或测试源码；未提交、未发布；未启动、停止或重启生产服务

## 结论

**FAIL（B48-fix4 纯 Rust 隔离门禁）。**

- 文件大小门禁 **PASS**：305 个 `.rs` 文件全部 <= 20,000 B（超限 0，最大 `native/tests/download.rs` 19,768 B）。
- `native-l0` **PASS**：构建前初检 308/308（exit 0，1,147 ms）；构建后终检 308/308（exit 0，1,173 ms）。
- `cargo build --release` **PASS**：exit 0，46,561 ms；0 warning / 0 error / 0 panic。
- `cargo test --release` **FAIL**：exit 101，15,273 ms；5 个套件，passed=37，failed=1，ignored=0，total=38（在 `tests\b45.rs` 首败后停止）。
- 补充 `cargo test --release --no-fail-fast`（完整事实）：exit 101，676,302 ms；28 个套件；passed=3,333，failed=4，ignored=0，measured=0，filtered=0，total=3,337。
- 4 个失败用例（均失败于 `tests\desktop_fixture\mod.rs:12:5`）：
  1. `tests\b45.rs::monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded` — `Error: "意外显示 轮次 #51"`（精确命令与 `--no-fail-fast` 均失败；定向复跑 `Error: "没有可见控件 轮次 #2"`）
  2. `tests\ledger.rs::effective::artists::fast_scroll` — `Error: "意外显示 Batch 005"`
  3. `tests\parity.rs::contracts::inventory::adjudication::new_issue_never_inherits_a_nearby_verdict` — `Error: "没有可见控件 [{\"sourceId\":\"Y22\"}]"`
  4. `tests\parity.rs::contracts::range_selection::scrolling_while_typing_keeps_the_query_and_intersection_live` — `Error: "意外显示 Batch 005"`
- 4 个失败用例的定向复跑全部 exit 101（确定性失败，见下文“失败用例定向复跑”）。
- 事实备注：本轮 `tests\latency.rs` 通过（1/0/1，11.02 s）；B48-fix3 的 W90 失败用例 `tests\latency.rs::foreground_progress_during_online_backups_and_rescan` 在本轮未复现失败。

## 范围与增量同步

- 同步前主工作区 `native/` 308 个文件，runner `native/` 308 个文件；逐文件 SHA-256 比对差异恰为 2 项，与 `scope-b48-fix4.txt` 完全一致（`ScopeSetEqualsDiff=true`，范围外 0，缺失 0，两侧独有 0）。
- 范围声明字节数与主工作区实际大小不一致 0 项（`cache.rs` 声明 7,048 = 实际 7,048；`replay.rs` 声明 16,607 = 实际 16,607）；主工作区 `native/` 对照 `astra-b48-fix4/native-manifest.txt`：308/308 一致，missing=0，sizeMismatch=0。
- 仅同步这 2 个范围文件：2 项哈希更新，0 项新增，0 项未变；同步后 2 项哈希全部与主工作区一致。
- 同步后 runner `native/` 共 308 个文件；与主工作区逐文件比对：diff=0、runner-only=0、repo-only=0；对照 `astra-b48-fix4/native-manifest.txt`：missing=0、extras=0、sizeMismatch=0。
- 门禁后复核 runner `native/`：diff=0、runner-only=0、repo-only=0；2 个范围文件在主工作区的哈希与同步时一致（`ScopeRepoHashMismatch=0`）。

| 同步文件 | 同步前 runner | 同步后 runner / 主工作区 | 同步前 runner SHA-256 | SHA-256（同步后） |
| --- | ---: | ---: | --- | --- |
| `native/src/cache.rs` | 6,621 B | 7,048 B | `B1E3EA8D8971286BE87932F0AB5814CC6E5654D0A9E74929139024047B26C023` | `D4F4D6A364533FCF1BFEF7A260E4B5F3A628B55236627377FD79949A524D7AAC` |
| `native/src/gallery/replay.rs` | 16,339 B | 16,607 B | `168F0BF03C4B372B66242EB721E2638415781F6B264298A8CFEE28C712709197` | `24D41E4A1BD431E5D2BB70F42D4F85B323F24C9628EBCC8BEB33CA94775F085A` |

## 文件大小检查

- 检查对象：runner `D:\tmp\r275-l2-runner\native` 下全部 `.rs` 文件。
- 初检结果：**PASS**；checked=305，overLimit=0，max=`native/tests/download.rs`（19,768 B），allOk=true。
- 终检结果：**PASS**；checked=305，overLimit=0，max=`native/tests/download.rs`（19,768 B），allOk=true。
- 本轮 2 个范围文件均 <= 20,000 B：`cache.rs` 7,048 B、`gallery/replay.rs` 16,607 B；`native/Cargo.toml` 1,689 B（亦由 `native-l0` 校验）。
- 完整逐文件结果见 `group-rust-b48-fix4-20261228/native-size.json` 与 `native-size-final.json`。

## native-l0

| 阶段 | 命令 | 工作目录 | 退出码 | 结果 | 耗时 | 二进制 SHA-256 |
| --- | --- | --- | ---: | --- | ---: | --- |
| 构建前初检 | `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe "D:\program files\tools\codeg-YDP\artifacts\refactor\pure-rust-parity\astra-b48-fix4\native-manifest.txt"` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK，0 non-OK，stderr 空 | 1,147 ms | `5F0002DB44EEF254A7953F77972AFA83ACC23C40B99269DA04F0507293039200`（908,288 B） |
| 构建后终检 | 同上（重新构建后的二进制） | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK，0 non-OK，stderr 空 | 1,173 ms | `5F0002DB44EEF254A7953F77972AFA83ACC23C40B99269DA04F0507293039200`（908,288 B） |

## cargo build --release

- 命令：`cargo build --release`；工作目录：`D:\tmp\r275-l2-runner\native`。
- 退出码：0；耗时：46,561 ms。
- 诊断：0 warning / 0 error / 0 panic；stderr 为：

```text
   Compiling r275-lab v0.1.0 (D:\tmp\r275-l2-runner\native)
    Finished `release` profile [optimized] target(s) in 45.75s
```

- 原始日志：`group-rust-b48-fix4-20261228/logs/rust-build.stdout.log`、`rust-build.stderr.log`。

## cargo test --release（精确命令）

- 命令：`cargo test --release`；工作目录：`D:\tmp\r275-l2-runner\native`。
- 退出码：101；耗时：15,273 ms（测试目标重新编译 5.89 s 与测试执行）。
- 实际运行 5 个套件：passed=37，failed=1，ignored=0，measured=0，filtered=0，total=38。
- 首败位置：`tests\b45.rs::monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded`。
- 原始日志：`group-rust-b48-fix4-20261228/logs/rust-test.stdout.log`、`rust-test.stderr.log`。

| 套件 | 状态 | passed | failed | total | 耗时(s) |
| --- | --- | ---: | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 | 0 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 | 0 |
| `tests\authorization.rs` | ok | 3 | 0 | 3 | 0.32 |
| `tests\b45.rs` | **FAILED** | 34 | 1 | 35 | 7.08 |
| **合计** | **FAIL** | **37** | **1** | **38** | 15.273 |

## cargo test --release --no-fail-fast（完整事实）

- 命令：`cargo test --release --no-fail-fast`；工作目录：`D:\tmp\r275-l2-runner\native`。
- 退出码：101；耗时：676,302 ms。
- 28 个套件：passed=3,333，failed=4，ignored=0，measured=0，filtered=0，total=3,337。
- 失败套件：`tests\b45.rs`（1）、`tests\ledger.rs`（1）、`tests\parity.rs`（2）；其余 25 个套件全部通过。
- 原始日志：`group-rust-b48-fix4-20261228/logs/rust-test-no-fail-fast.stdout.log`、`rust-test-no-fail-fast.stderr.log`。

| 套件 | 状态 | passed | failed | total | 耗时(s) |
| --- | --- | ---: | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 | 0 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 | 0 |
| `tests\authorization.rs` | ok | 3 | 0 | 3 | 0.39 |
| `tests\b45.rs` | **FAILED** | 34 | 1 | 35 | 6.61 |
| `tests\combined.rs` | ok | 4 | 0 | 4 | 1.93 |
| `tests\crawl.rs` | ok | 10 | 0 | 10 | 4.75 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 6 | 7.72 |
| `tests\desktop.rs` | ok | 6 | 0 | 6 | 1.95 |
| `tests\download.rs` | ok | 96 | 0 | 96 | 18.3 |
| `tests\gallery.rs` | ok | 15 | 0 | 15 | 5.6 |
| `tests\gate.rs` | ok | 1 | 0 | 1 | 0.14 |
| `tests\latency.rs` | ok | 1 | 0 | 1 | 11.02 |
| `tests\ledger.rs` | **FAILED** | 883 | 1 | 884 | 20.04 |
| `tests\login.rs` | ok | 3 | 0 | 3 | 3.94 |
| `tests\matrix.rs` | ok | 9 | 0 | 9 | 1.13 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 8 | 2.03 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 18 | 8.42 |
| `tests\parity.rs` | **FAILED** | 2,158 | 2 | 2,160 | 525.99 |
| `tests\projection.rs` | ok | 4 | 0 | 4 | 2.43 |
| `tests\review.rs` | ok | 6 | 0 | 6 | 5.28 |
| `tests\review_misc.rs` | ok | 34 | 0 | 34 | 22.29 |
| `tests\scale.rs` | ok | 1 | 0 | 1 | 2.12 |
| `tests\static_formats.rs` | ok | 2 | 0 | 2 | 3.05 |
| `tests\storage.rs` | ok | 13 | 0 | 13 | 2.48 |
| `tests\storage_full.rs` | ok | 5 | 0 | 5 | 5.33 |
| `tests\storage_package.rs` | ok | 13 | 0 | 13 | 8.66 |
| `Doc-tests r275_lab` | ok | 0 | 0 | 0 | 0 |
| **合计** | **FAIL** | **3,333** | **4** | **3,337** | 676.302 |

## 失败用例与错误信息

### 1. `tests\b45.rs::monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded`

精确命令 `cargo test --release` 原始输出：

```text
---- monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded stdout ----

thread 'monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded' (11148) panicked at tests\desktop_fixture\mod.rs:12:5:
peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01 theme=light layout=masonry panel=None fullscreen=false visible=18 visited=0 
peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01 theme=light layout=masonry panel=Some(Notices) fullscreen=false visible=18 visited=0 
peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01 theme=light layout=masonry panel=Some(Crawl) fullscreen=false visible=18 visited=0 
...（同形采样行略，共 11 行）
Error: "意外显示 轮次 #51"

failures:
    monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded

test result: FAILED. 34 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out; finished in 7.08s
```

完整事实 `cargo test --release --no-fail-fast` 同一用例：`panicked at tests\desktop_fixture\mod.rs:12:5`，`Error: "意外显示 轮次 #51"`（thread 40340），套件结果 `34 passed; 1 failed`，`finished in 6.61s`。

定向复跑（`cargo test --release --test b45 monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded -- --exact`）：exit 101，4,184 ms，`panicked at tests\desktop_fixture\mod.rs:12:5`，`Error: "没有可见控件 轮次 #2"`（thread 33732），`0 passed; 1 failed; 34 filtered out; finished in 1.23s`。

### 2. `tests\ledger.rs::effective::artists::fast_scroll`

```text
---- effective::artists::fast_scroll stdout ----

thread 'effective::artists::fast_scroll' (59092) panicked at tests\desktop_fixture\mod.rs:12:5:
peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01,Batch 084 theme=light layout=masonry panel=None fullscreen=false visible=18 visited=0 
peak=10481664 uploads=80 offset=0 page=2/4 count=40 first=41 painted=true artist=Studio 01,Batch 084 theme=light layout=masonry panel=None fullscreen=false visible=18 visited=0 
...（同形采样行略，共 8 行）
Error: "意外显示 Batch 005"

test result: FAILED. 883 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out; finished in 20.04s
```

定向复跑（`cargo test --release --test ledger effective::artists::fast_scroll -- --exact`）：exit 101，3,123 ms，`Error: "意外显示 Batch 005"`（thread 50584），`0 passed; 1 failed; 883 filtered out; finished in 0.93s`。

### 3. `tests\parity.rs::contracts::inventory::adjudication::new_issue_never_inherits_a_nearby_verdict`

```text
---- contracts::inventory::adjudication::new_issue_never_inherits_a_nearby_verdict stdout ----

thread 'contracts::inventory::adjudication::new_issue_never_inherits_a_nearby_verdict' (53828) panicked at tests\desktop_fixture\mod.rs:12:5:
peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01 theme=light layout=masonry panel=None fullscreen=false visible=18 visited=0 
...（同形采样行略，共 5 行）
Error: "没有可见控件 [{\"sourceId\":\"Y22\"}]"

test result: FAILED. 2158 passed; 2 failed; 0 ignored; 0 measured; 0 filtered out; finished in 525.99s
```

定向复跑（`cargo test --release --test parity contracts::inventory::adjudication::new_issue_never_inherits_a_nearby_verdict -- --exact`）：exit 101，3,143 ms，`Error: "没有可见控件 [{\"sourceId\":\"Y22\"}]"`（thread 47736），`0 passed; 1 failed; 2159 filtered out; finished in 0.88s`。

### 4. `tests\parity.rs::contracts::range_selection::scrolling_while_typing_keeps_the_query_and_intersection_live`

```text
---- contracts::range_selection::scrolling_while_typing_keeps_the_query_and_intersection_live stdout ----

thread 'contracts::range_selection::scrolling_while_typing_keeps_the_query_and_intersection_live' (57368) panicked at tests\desktop_fixture\mod.rs:12:5:
peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01,Batch 005,Batch 084 theme=light layout=masonry panel=None fullscreen=false visible=18 visited=0 
...（同形采样行略，共 6 行）
Error: "意外显示 Batch 005"

test result: FAILED. 2158 passed; 2 failed; 0 ignored; 0 measured; 0 filtered out; finished in 525.99s
```

定向复跑（`cargo test --release --test parity contracts::range_selection::scrolling_while_typing_keeps_the_query_and_intersection_live -- --exact`）：exit 101，4,140 ms，`Error: "意外显示 Batch 005"`（thread 60940），`0 passed; 1 failed; 2159 filtered out; finished in 1.02s`。

## 失败用例定向复跑

在 `D:\tmp\r275-l2-runner\native` 下对 4 个失败用例逐个执行 `cargo test --release --test <suite> <case> -- --exact`（仅 Rust，使用同一固定构建环境）：

| 用例 | 退出码 | 耗时(ms) | 结果 | 错误信息 |
| --- | ---: | ---: | --- | --- |
| `tests\b45.rs::monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded` | 101 | 4,184 | FAILED（0 passed / 1 failed） | `Error: "没有可见控件 轮次 #2"` |
| `tests\ledger.rs::effective::artists::fast_scroll` | 101 | 3,123 | FAILED（0 passed / 1 failed） | `Error: "意外显示 Batch 005"` |
| `tests\parity.rs::contracts::inventory::adjudication::new_issue_never_inherits_a_nearby_verdict` | 101 | 3,143 | FAILED（0 passed / 1 failed） | `Error: "没有可见控件 [{\"sourceId\":\"Y22\"}]"` |
| `tests\parity.rs::contracts::range_selection::scrolling_while_typing_keeps_the_query_and_intersection_live` | 101 | 4,140 | FAILED（0 passed / 1 failed） | `Error: "意外显示 Batch 005"` |

- 4 个用例定向复跑全部复现失败（exit 101）；其中 `b45` 的错误文本与完整运行不同（`轮次 #2` vs `轮次 #51`），其余 3 个错误文本一致。
- Group 仅记录原始事实，不作根因归因。

## 缓存保护与 runner 完整性

- `D:\tmp\r275-l2-runner\target\`：门禁前后均 **2,115 个文件 / 634,911,180 B**，最新写入时间均 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用既有编译缓存；文件数 6,806 → 6,806，字节 3,736,252,743 → 3,736,230,215（构建/测试产物正常更新）。
- runner `native/` 完整性：同步后 308 项，门禁后仍 308 项；与主工作区 diff=0、runner-only=0、repo-only=0；对照 `astra-b48-fix4/native-manifest.txt` 308/308 一致。
- 主工作区 2 个范围文件在门禁后哈希与同步时一致（`ScopeRepoHashMismatch=0`）。
- Group 未修改任何产品源码或测试源码；仅写入本轮证据目录、报告并同步 2 个范围文件到隔离 runner。
- Group 未运行任何 Node 测试、浏览器测试或前端构建；未启动/停止/重启生产服务；未提交、未发布。

## 命令与退出码

| 步骤 | 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | ---: | --- |
| 文件大小检查（初检） | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 305/305 合规，超限 0，最大 `native/tests/download.rs` 19,768 B |
| `native-l0` 初检 | `native-l0.exe <astra-b48-fix4/native-manifest.txt>` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| 构建 | `cargo build --release` | `D:\tmp\r275-l2-runner\native` | 0 | 0 warning / 0 error / 0 panic |
| `native-l0` 终检 | `native-l0.exe <astra-b48-fix4/native-manifest.txt>`（构建后） | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| 测试（精确命令） | `cargo test --release` | `D:\tmp\r275-l2-runner\native` | 101 | 5 个套件，37 passed / 1 failed / total 38（`tests\b45.rs` 首败后停止） |
| 测试（完整事实） | `cargo test --release --no-fail-fast` | `D:\tmp\r275-l2-runner\native` | 101 | 28 个套件，3,333 passed / 4 failed / total 3,337 |
| 失败用例定向复跑 | `cargo test --release --test <suite> <case> -- --exact` ×4 | `D:\tmp\r275-l2-runner\native` | 101 ×4 | 4/4 复现失败 |
| 文件大小检查（终检） | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 305/305 合规，超限 0，最大 `native/tests/download.rs` 19,768 B |

## 证据文件

本轮证据目录：`artifacts/refactor/pure-rust-parity/group-rust-b48-fix4-20261228/`

- `sync-pre.json`、`sync-applied.json`、`verification.json`（同步前/后哈希、范围核对与 runner 终态完整性）
- `native-size.json`、`native-size-final.json`（305 个 `.rs` 文件大小明细）
- `native-l0.json`、`native-l0-final.json`（初检/终检结果与二进制信息）
- `rust-build.json`（正式构建退出码、耗时、环境与诊断）
- `rust-test.json`、`rust-test-no-fail-fast.json`（精确命令与完整事实套件解析）
- `targeted-rerun.json`（4 个失败用例定向复跑事实）
- `target-before.json`、`target-after.json`、`cache-before-gate.json`、`cache-after-gate.json`（缓存保护复核）
- `logs/`（`native-l0`、`cargo build`、`cargo test`、`cargo test --no-fail-fast` 及 4 个定向复跑的原始 stdout/stderr 日志）

---

FAIL：B48-fix4 纯 Rust 隔离门禁；文件大小 305/305（超限 0，最大 `native/tests/download.rs` 19,768 B），`native-l0` 308/308，`cargo build --release` exit 0（46.561 s），`cargo test --release` exit 101（37 passed / 1 failed / total 38）；完整事实 `--no-fail-fast` exit 101（3,333 passed / 4 failed / total 3,337），失败用例：`tests\b45.rs::monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded`、`tests\ledger.rs::effective::artists::fast_scroll`、`tests\parity.rs::contracts::inventory::adjudication::new_issue_never_inherits_a_nearby_verdict`、`tests\parity.rs::contracts::range_selection::scrolling_while_typing_keeps_the_query_and_intersection_live`。
