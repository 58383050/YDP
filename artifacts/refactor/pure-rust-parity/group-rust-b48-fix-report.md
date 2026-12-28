# Group 独立 Rust 门禁事实报告（B48-fix）

- 执行时间：2026-12-28 13:46:46 CST 至 2026-12-28 14:03:00 CST（UTC 2026-12-28T05:46:46Z 至 2026-12-28T06:03:00Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，分支 `main...origin/main`，HEAD `b5f40a13` 加同步时未提交工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`（复用既有目录，保留 `target\` 与编译缓存）
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b48-fix.txt`，5 项，SHA-256 `CB0EDDCFDB359E1652EFFE6B7C45F274D960B993CC4B05D64AE1747EA80AAA69`
- 完整清单（`native-l0` 用）：`artifacts/refactor/pure-rust-parity/astra-b48-fix/native-manifest.txt`，308 项，SHA-256 `C2867A95062740175FB6967E1A22AE9D9D2B838260AC9D2B19589D925EE4EEDF`
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`、`CARGO_HOME=D:\program files\tools\codeg-YDP\tmp\step22-astra\cache`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 执行目录：`cargo build --release` 与 `cargo test --release` 在 `D:\tmp\r275-l2-runner\native`；`native-l0` 按其程序契约在 `D:\tmp\r275-l2-runner` 读取 `native/`
- 严格边界：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建；未修改任何产品源码或测试源码；未提交、未发布；未启动、停止或重启生产服务

## 结论

**FAIL（B48-fix 纯 Rust 隔离门禁）。**

- 文件大小门禁 **PASS**：305 个 `.rs` 文件全部 <= 20,000 B（超限 0，最大 `native/tests/download.rs` 19,768 B）。
- `native-l0` **PASS**：构建前 308/308（exit 0，164 ms）；构建后终检 308/308（exit 0，526 ms）。
- `cargo build --release` **PASS**：exit 0，65.374 s；0 warning / 0 error / 0 panic。
- `cargo test --release` **FAIL**：exit 101，175.968 s；13 个套件，passed=176，failed=1，ignored=0，total=177（在 `tests\latency.rs` 首败后停止）。
- 补充 `cargo test --release --no-fail-fast`（完整事实）：exit 101，631.818 s；28 个套件；passed=3,336，failed=1，ignored=0，measured=0，filtered=0，total=3,337。
- 唯一失败为 `tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）；B48 上轮的另外 3 项失败 W53、W75、W89 本轮均已通过。

## 范围与增量同步

- 同步前主工作区 `native/` 308 个文件，runner `native/` 308 个文件；逐文件 SHA-256 比对差异恰为 5 项，与 `scope-b48-fix.txt` 完全一致（`DiffEqualsScope=true`，范围外 0，缺失 0，两侧独有 0）。
- 范围声明字节数与主工作区实际大小不一致 0 项；主工作区 `native/` 对照 `astra-b48-fix/native-manifest.txt`：308/308 一致。
- 同步前 runner `native/` 对照上轮 `astra-b48/native-manifest.txt`：308/308 一致（证明 runner 处于 B48 完成态，未被并行任务改动）。
- 仅同步这 5 个范围文件：5 项哈希更新，0 项新增，0 项未变；同步后 5 项哈希全部与主工作区一致。
- 同步后 runner `native/` 共 308 个文件；与主工作区逐文件比对：diff=0、runner-only=0、repo-only=0；对照 `astra-b48-fix/native-manifest.txt`：missing=0、extras=0、sizeMismatch=0。
- 门禁后复核 runner `native/`：changed=0、added=0、removed=0；5 个范围文件在主工作区的哈希与同步时一致；主工作区与 runner 的 `native/` 差异 0。

| 同步文件 | 同步前 runner | 同步后 runner / 主工作区 | SHA-256 |
| --- | ---: | ---: | --- |
| `native/Cargo.toml` | 1,659 B | 1,689 B | `03D080963BB7869A22C048541B8E0715CED5CD4E3F102B1CE13ABBEF0F50A762` |
| `native/src/bin/native-l0.rs` | 3,738 B | 5,724 B | `E7F7ABEF2CB5F98D2E92E8B07BE7398D3AFCE547C91697B5FD940DFC9B51C355` |
| `native/src/crawl/store.rs` | 14,818 B | 15,149 B | `DDC2D38781652027B6670C79D3580760D83A9E602A6085967406E2B27C10AC96` |
| `native/src/gallery/manage/artists.rs` | 17,642 B | 18,000 B | `AA6D70A13F4C666A3088E99E8312E9297A607B694D565B58855D6DF141BE52DD` |
| `native/src/storage/snapshot.rs` | 7,330 B | 8,123 B | `BA75F246205FF7D9CD24F20635520A6D8EAFFE26B3CC89D0134B9AC00080503E` |

## 文件大小检查

- 检查对象：runner `D:\tmp\r275-l2-runner\native` 下全部 `.rs` 文件。
- 结果：**PASS**；checked=305，overLimit=0，max=`native/tests/download.rs`（19,768 B），allOk=true。
- 本轮 5 个同步文件均 <= 20,000 B；其中 `native/src/gallery/manage/artists.rs` 为 18,000 B，`native/Cargo.toml` 为 1,689 B（亦由 `native-l0` 校验）。
- 完整逐文件结果见 `group-rust-b48-fix-20261228/native-size.json` 与 `native-size-final.json`。

## native-l0

| 阶段 | 命令 | 工作目录 | 退出码 | 结果 | 耗时 | 二进制 SHA-256 |
| --- | --- | --- | ---: | --- | ---: | --- |
| 构建前初检 | `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe <astra-b48-fix/native-manifest.txt>` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK，0 non-OK，stderr 空 | 164 ms | `DA72AFB9FD9A440EAB46B68EFEED604A75D4CC903F91D5054700307C0C80892E` |
| 构建后终检 | 同上（重新构建后的 `native-l0.exe`） | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK，0 non-OK，stderr 空 | 526 ms | `4D00C0605258393719CBEA0768DF002550EA8CDEDCB04E363EA2A27DB5E4C804` |

## cargo build --release

- 命令：`cargo build --release`；工作目录：`D:\tmp\r275-l2-runner\native`。
- 退出码：0；耗时：65,374 ms。
- 诊断：0 warning / 0 error / 0 panic；stderr 仅 `Compiling r275-lab v0.1.0 (...)` 与 `Finished release profile [optimized] target(s) in 1m 05s`。
- 原始日志：`group-rust-b48-fix-20261228/logs/rust-build.stdout.log`、`rust-build.stderr.log`。

## cargo test --release（精确命令）

- 命令：`cargo test --release`；工作目录：`D:\tmp\r275-l2-runner\native`。
- 退出码：101；耗时：175,968 ms。
- 实际运行 13 个套件：passed=176，failed=1，ignored=0，measured=0，filtered=0，total=177。
- 首败位置：`tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）。
- 原始日志：`group-rust-b48-fix-20261228/logs/rust-test.stdout.log`、`rust-test.stderr.log`。

## cargo test --release --no-fail-fast（完整事实）

- 命令：`cargo test --release --no-fail-fast`；工作目录：`D:\tmp\r275-l2-runner\native`。
- 退出码：101；耗时：631,818 ms。
- 28 个套件：passed=3,336，failed=1，ignored=0，measured=0，filtered=0，total=3,337。
- 失败套件：`tests\latency.rs`；其余 27 个套件全部通过。
- 原始日志：`group-rust-b48-fix-20261228/logs/rust-test-no-fail-fast.stdout.log`、`rust-test-no-fail-fast.stderr.log`。

| 套件 | 状态 | passed | failed | total | 耗时(s) |
| --- | --- | ---: | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 | 0.00 |
| `tests\authorization.rs` | ok | 3 | 0 | 3 | 0.44 |
| `tests\b45.rs` | ok | 35 | 0 | 35 | 5.64 |
| `tests\combined.rs` | ok | 4 | 0 | 4 | 1.61 |
| `tests\crawl.rs` | ok | 10 | 0 | 10 | 4.77 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 6 | 7.45 |
| `tests\desktop.rs` | ok | 6 | 0 | 6 | 2.00 |
| `tests\download.rs` | ok | 96 | 0 | 96 | 14.28 |
| `tests\gallery.rs` | ok | 15 | 0 | 15 | 3.97 |
| `tests\gate.rs` | ok | 1 | 0 | 1 | 0.12 |
| `tests\latency.rs` | **FAILED** | 0 | 1 | 1 | 20.85 |
| `tests\ledger.rs` | ok | 884 | 0 | 884 | 15.41 |
| `tests\login.rs` | ok | 3 | 0 | 3 | 3.56 |
| `tests\matrix.rs` | ok | 9 | 0 | 9 | 1.24 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 8 | 1.76 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 18 | 7.84 |
| `tests\parity.rs` | ok | 2,160 | 0 | 2,160 | 473.92 |
| `tests\projection.rs` | ok | 4 | 0 | 4 | 1.92 |
| `tests\review.rs` | ok | 6 | 0 | 6 | 2.49 |
| `tests\review_misc.rs` | ok | 34 | 0 | 34 | 21.72 |
| `tests\scale.rs` | ok | 1 | 0 | 1 | 1.66 |
| `tests\static_formats.rs` | ok | 2 | 0 | 2 | 2.92 |
| `tests\storage.rs` | ok | 13 | 0 | 13 | 2.08 |
| `tests\storage_full.rs` | ok | 5 | 0 | 5 | 5.83 |
| `tests\storage_package.rs` | ok | 13 | 0 | 13 | 8.59 |
| `Doc-tests r275_lab` | ok | 0 | 0 | 0 | 0.00 |
| **合计** | **FAIL** | **3,336** | **1** | **3,337** | 631.818 |

## 失败用例与错误信息

### 唯一失败：`tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）

断言/位置：`tests\latency.rs:229:5`。

精确命令 `cargo test --release` 原始输出：

```text
snapshots=154 completed_rescans=8
action=uncheck idle_us=9579 busy_us=11583 change_pct=20.92 n=200 max_busy_us=17815
action=check idle_us=12226 busy_us=10966 change_pct=-10.31 n=200 max_busy_us=18125
action=next idle_us=13167 busy_us=12759 change_pct=-3.10 n=200 max_busy_us=26392
action=previous idle_us=8846 busy_us=8755 change_pct=-1.03 n=200 max_busy_us=17498
action=detail_and_related idle_us=11684 busy_us=12223 change_pct=4.61 n=200 max_busy_us=15677
action=back idle_us=3276 busy_us=8775 change_pct=167.86 n=200 max_busy_us=16387

thread 'foreground_progress_during_online_backups_and_rescan' (59960) panicked at tests\latency.rs:229:5:
P95 regression >20% (idle/busy us): [(uncheck, 9579, 11583), (back, 3276, 8775)]
```

完整事实 `cargo test --release --no-fail-fast` 原始输出：

```text
snapshots=162 completed_rescans=8
action=uncheck idle_us=10060 busy_us=8718 change_pct=-13.34 n=200 max_busy_us=19062
action=check idle_us=11329 busy_us=14630 change_pct=29.14 n=200 max_busy_us=22370
action=next idle_us=15281 busy_us=13469 change_pct=-11.86 n=200 max_busy_us=25799
action=previous idle_us=8721 busy_us=9735 change_pct=11.63 n=200 max_busy_us=15240
action=detail_and_related idle_us=11827 busy_us=12757 change_pct=7.86 n=200 max_busy_us=15831
action=back idle_us=3187 busy_us=3548 change_pct=11.33 n=200 max_busy_us=16735

thread 'foreground_progress_during_online_backups_and_rescan' (41668) panicked at tests\latency.rs:229:5:
P95 regression >20% (idle/busy us): [(check, 11329, 14630)]
```

- 两次运行均失败，但超 20% 退化线的动作不同：精确命令为 `uncheck`（20.92%）与 `back`（167.86%），完整事实为 `check`（29.14%）。Group 仅记录原始事实，不作根因归因。

### B48 上轮失败项复验

| 用例 | 本轮结果 |
| --- | --- |
| `tests\gate.rs::manifest_rejects_overflow_unknown_owner_and_escapes`（W89） | **ok** |
| `tests\parity.rs::contracts::catalog::snapshots::changed_tag`（W75） | **ok** |
| `tests\parity.rs::contracts::fresh_filter::badge_opens_only_the_chosen_owner_even_with_another_unread_row`（W53） | **ok** |
| `tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90） | **FAILED** |

## 缓存保护与 runner 完整性

- `D:\tmp\r275-l2-runner\target\`：门禁前后均 **2,115 个文件 / 634,911,180 B**，最新写入时间均 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用既有编译缓存；文件数 6,749 → 6,749，字节 3,725,312,083 → 3,724,060,109，构建/测试产物正常更新。
- runner `native/` 完整性：同步后 308 项，门禁后仍 308 项；changed=0、added=0、removed=0；对照 `astra-b48-fix/native-manifest.txt` 308/308 一致。
- 主工作区 5 个范围文件在门禁后哈希与同步时一致（`RepoScopeHashMismatchCount=0`）；主工作区与 runner 的 `native/` 差异 0。
- Group 未修改任何产品源码或测试源码；仅写入本轮证据目录、报告并同步 5 个范围文件到隔离 runner。
- Group 未运行任何 Node 测试、浏览器测试或前端构建；未启动/停止/重启生产服务；未提交、未发布。

## 命令与退出码

| 步骤 | 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | ---: | --- |
| 文件大小检查 | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 305/305 合规，超限 0，最大 `native/tests/download.rs` 19,768 B |
| `native-l0` 初检 | `native-l0.exe <astra-b48-fix/native-manifest.txt>` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| 构建 | `cargo build --release` | `D:\tmp\r275-l2-runner\native` | 0 | 0 warning / 0 error / 0 panic |
| `native-l0` 终检 | `native-l0.exe <astra-b48-fix/native-manifest.txt>`（重建后二进制） | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| 测试（精确命令） | `cargo test --release` | `D:\tmp\r275-l2-runner\native` | 101 | 13 个套件，176 passed / 1 failed / total 177（`tests\latency.rs` 首败后停止） |
| 测试（完整事实） | `cargo test --release --no-fail-fast` | `D:\tmp\r275-l2-runner\native` | 101 | 28 个套件，3,336 passed / 1 failed / total 3,337 |

## 证据文件

本轮证据目录：`artifacts/refactor/pure-rust-parity/group-rust-b48-fix-20261228/`

- `sync-pre.json`、`sync.json`、`runner-after-sync.json`（同步前/后哈希与范围核对）
- `native-size.json`、`native-size-final.json`（305 个 `.rs` 文件大小明细）
- `native-l0.json`、`native-l0-final.json`（初检/终检结果与二进制信息）
- `rust-build.json`（构建退出码、耗时、诊断）
- `rust-test.json`、`rust-results.json`（精确命令结果与套件解析）
- `rust-test-no-fail-fast.json`、`rust-results-no-fail-fast.json`（完整事实与失败明细）
- `verification.json`、`target-before.json`、`target-after.json`、`cache-before-gate.json`、`cache-after-gate.json`（runner 完整性与缓存保护复核）
- `logs/`（`native-l0`、`cargo build`、`cargo test` 的原始 stdout/stderr 日志）

---

FAIL：B48-fix 纯 Rust 隔离门禁；文件大小 305/305（超限 0，最大 `native/tests/download.rs` 19,768 B），`native-l0` 308/308，`cargo build --release` exit 0，`cargo test --release` exit 101（176 passed / 1 failed / total 177）；完整事实 `--no-fail-fast` exit 101（3,336 passed / 1 failed / total 3,337），唯一失败用例 `tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）。
