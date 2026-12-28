# Group 独立 Rust 门禁事实报告（B47 · B1–B31 W01–W50）

- 执行时间：2026-12-28 11:07:36 CST 至 2026-12-28 11:29:52 CST（UTC 2026-12-28T03:07:36Z 至 2026-12-28T03:29:52Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，分支 `main...origin/main`，HEAD `b5f40a13` 加同步时未提交工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`（复用既有目录，保留 `target\` 与编译缓存）
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b47.txt`（51 项，SHA-256 `3863D17C55EEB72115CBEF7D1B0526B073E672FF9C5D2D177A44899B5347B852`）
- 完整清单（`native-l0` 用）：`artifacts/refactor/pure-rust-parity/astra-b47/native-manifest.txt`（308 项，SHA-256 `358A650ECFA52B2DA8003EDD75D9B0E9F08A8FA6E711931A97500A22293F22C9`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`、`CARGO_HOME=D:\program files\tools\codeg-YDP\tmp\step22-astra\cache`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 执行目录：`cargo build --release` 与 `cargo test --release` 在 `D:\tmp\r275-l2-runner\native`；`native-l0` 按其程序契约在 `D:\tmp\r275-l2-runner` 读取 `native/`
- 严格边界：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建；未修改任何产品源码或测试源码；未提交、未发布；未启动、停止或重启生产服务

## 结论

**FAIL（B47 纯 Rust 隔离门禁）。**

- 文件大小门禁 **PASS**：305 个 `.rs` 文件全部 <= 20,000 B（超限 0，最大 `native/tests/download.rs` 19,768 B）。
- `native-l0` **PASS**：308/308（exit 0，180 ms）；终检 308/308（exit 0）。
- `cargo build --release` **PASS**：exit 0，1.918 s；0 warning / 0 error / 0 panic。
- `cargo test --release` **FAIL**：exit 101，573.044 s；19 个套件，passed=3,241，failed=15，ignored=0，total=3,256（在 `tests\parity.rs` 首败后停止）。
- 补充 `cargo test --release --no-fail-fast`（完整事实）：exit 101，575.997 s；28 个套件；passed=3,319，failed=15，ignored=0，measured=0，filtered=0，total=3,334。
- 失败套件仅 `tests\parity.rs`（2,142 passed / 15 failed / 2,157 total）；其余 27 个套件全部通过。

## 范围与增量同步

- 同步前主工作区 `native/` 308 个文件，runner `native/` 308 个文件；逐文件 SHA-256 比对差异恰为 51 项，与 `scope-b47.txt` 完全一致（`preSyncDiffEqualsScope=true`）。
- 仅同步这 51 个唯一范围文件：51 项哈希更新，0 项新增，0 项未变；范围声明大小与实际大小不一致 0 项。
- 同步后 runner `native/` 共 308 个文件；对照完整清单 308 项：missing=0、extras=0、sizeMismatch=0、hashMismatch=0。
- 同步后逐文件快照见 `group-rust-b47-20261228/runner-after-sync.json`；门禁后复核 changed=0、added=0、removed=0。
- 51 个同步文件均位于 `native/tests/`（测试源码），未触及产品源码或范围外文件。

## 逐套件测试结果（cargo test --release --no-fail-fast）

| 套件 | 状态 | passed | failed | total | 耗时(s) |
| --- | --- | ---: | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 | 0 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 | 0 |
| `tests\authorization.rs` | ok | 3 | 0 | 3 | 0.27 |
| `tests\b45.rs` | ok | 35 | 0 | 35 | 7.19 |
| `tests\combined.rs` | ok | 4 | 0 | 4 | 1.62 |
| `tests\crawl.rs` | ok | 10 | 0 | 10 | 4.96 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 6 | 7.30 |
| `tests\desktop.rs` | ok | 6 | 0 | 6 | 1.78 |
| `tests\download.rs` | ok | 96 | 0 | 96 | 14.49 |
| `tests\gallery.rs` | ok | 15 | 0 | 15 | 3.70 |
| `tests\gate.rs` | ok | 1 | 0 | 1 | 0.11 |
| `tests\latency.rs` | ok | 1 | 0 | 1 | 18.82 |
| `tests\ledger.rs` | ok | 884 | 0 | 884 | 17.36 |
| `tests\login.rs` | ok | 3 | 0 | 3 | 3.50 |
| `tests\matrix.rs` | ok | 9 | 0 | 9 | 0.97 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 8 | 1.71 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 18 | 7.66 |
| `tests\parity.rs` | **FAILED** | 2,142 | 15 | 2,157 | 440.04 |
| `tests\projection.rs` | ok | 4 | 0 | 4 | 1.78 |
| `tests\review.rs` | ok | 6 | 0 | 6 | 2.35 |
| `tests\review_misc.rs` | ok | 34 | 0 | 34 | 19.25 |
| `tests\scale.rs` | ok | 1 | 0 | 1 | 2.05 |
| `tests\static_formats.rs` | ok | 2 | 0 | 2 | 2.68 |
| `tests\storage.rs` | ok | 13 | 0 | 13 | 1.95 |
| `tests\storage_full.rs` | ok | 5 | 0 | 5 | 4.37 |
| `tests\storage_package.rs` | ok | 13 | 0 | 13 | 3.80 |
| `Doc-tests r275_lab` | ok | 0 | 0 | 0 | 0 |

## 失败用例与错误信息

以下 15 项全部位于 `tests\parity.rs`，均 panic 于 `tests\desktop_fixture\mod.rs:12:5`。下表错误列省略原始日志中的 ASCII 双引号，完整逐字输出见原始日志。

| # | 失败用例 | 错误信息 |
| ---: | --- | --- |
| 1 | `contracts::chronology::late_backfill_at_the_page_boundary_displaces_the_previous_last_item` | `Error: 没有可见控件 39 / 40` |
| 2 | `contracts::display::showing_sizes_keeps_the_same_work_and_image_source_in_detail` | `Error: 没有可见控件 800x400` |
| 3 | `contracts::live_search::a_former_name_does_not_change_the_current_names_sort_key` | `Error: 意外显示 Studio 01` |
| 4 | `contracts::live_search::a_bare_uid_can_show_two_owners_across_platforms` | `Error: 意外显示 Studio 01` |
| 5 | `contracts::live_search::a_slash_inside_one_registered_alias_remains_searchable` | `Error: 意外显示 Studio 01` |
| 6 | `contracts::live_search::alias_suffix_and_display_prefix_cannot_form_a_new_search_key` | `Error: 意外显示 Studio 01` |
| 7 | `contracts::live_search::archived_uid_is_excluded_even_before_search_submission` | `Error: 意外显示 Studio 01` |
| 8 | `contracts::live_search::case_folding_never_restores_a_falsified_alias` | `Error: 意外显示 Studio 01` |
| 9 | `contracts::live_search::current_name_match_can_include_the_active_artist_on_page_two` | `Error: 控件 Studio 01 出现 2 次` |
| 10 | `contracts::live_search::display_name_requires_a_contiguous_fragment` | `Error: 意外显示 Studio 01` |
| 11 | `contracts::live_search::leading_and_trailing_spaces_do_not_hide_the_alias` | `Error: 意外显示 Studio 01` |
| 12 | `contracts::live_search::middle_of_mixed_script_alias_folds_only_the_latin_letters` | `Error: 意外显示 Studio 01` |
| 13 | `contracts::live_search::qualified_uid_suppresses_the_other_platform_owner` | `Error: 意外显示 Studio 01` |
| 14 | `contracts::live_search::same_alias_can_be_false_for_one_artist_and_valid_for_another` | `Error: 意外显示 Studio 01` |
| 15 | `contracts::live_search::uid_suffix_is_not_a_live_account_hit` | `Error: 意外显示 Studio 01` |

完整回放快照和逐字错误输出见 `group-rust-b47-20261228/logs/rust-test.stdout.log` 与 `rust-test-no-fail-fast.stdout.log`。

## 缓存保护、runner 完整性与边界

- `D:\tmp\r275-l2-runner\target\`：门禁前后均 **2,115 个文件 / 634,911,180 B**，最新写入时间均 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用缓存；文件数 6,749 → 6,749，字节 3,702,687,332 → 3,702,812,772，构建/测试产物更新。
- runner `native/` 完整性：同步快照 308 项，门禁后仍 308 项；changed=0、added=0、removed=0。
- 主工作区 51 个范围文件在门禁后哈希与同步时一致（`REPO_SCOPE_HASH_MISMATCH=0`）。
- Group 未修改任何产品源码或测试源码；仅写入本轮证据目录并同步 51 个范围文件到隔离 runner。
- Group 未运行任何 Node 测试、浏览器测试或前端构建；未启动/停止/重启生产服务；未提交、未发布。

## 命令与退出码

| 步骤 | 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | ---: | --- |
| 文件大小检查 | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 305/305 合规，超限 0 |
| `native-l0` | `native-l0.exe <astra-b47/native-manifest.txt>` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| 构建 | `cargo build --release` | `D:\tmp\r275-l2-runner\native` | 0 | 0 warning / 0 error |
| 测试（精确命令） | `cargo test --release` | `D:\tmp\r275-l2-runner\native` | 101 | 3,241 passed / 15 failed / total 3,256（19 套件） |
| 测试（完整事实） | `cargo test --release --no-fail-fast` | `D:\tmp\r275-l2-runner\native` | 101 | 3,319 passed / 15 failed / total 3,334（28 套件） |
| `native-l0` 终检 | `native-l0.exe <astra-b47/native-manifest.txt>` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b47-20261228/`：

- `sync.json`（范围清单、51 项同步前后大小/哈希、全量清单核对）
- `runner-after-sync.json`（同步后 runner 308 项大小/哈希快照）
- `target-before.json`、`cache-before-gate.json`（缓存门禁前状态）
- `native-size.json`、`native-size-final.json`（文件大小检查全量与终检）
- `native-l0.json`、`native-l0-final.json`（初检/终检结果与二进制信息）
- `rust-build.json`（构建命令、环境、退出码、耗时、诊断）
- `rust-test.json`、`rust-test-no-fail-fast.json`（两轮测试退出码与耗时）
- `rust-results.json`、`rust-results-no-fail-fast.json`（逐套件统计、失败用例与错误详情）
- `verification.json`（终检完整性、缓存状态）
- `logs/`（`native-l0`、`native-l0-final`、`rust-build`、`rust-test`、`rust-test-no-fail-fast` 的原始 stdout/stderr 日志）

---

FAIL：B47 纯 Rust 隔离门禁；文件大小 305/305（超限 0，最大 `native/tests/download.rs` 19,768 B），`native-l0` 308/308，`cargo build --release` exit 0，`cargo test --release --no-fail-fast` 3,319 passed / 15 failed / total 3,334；15 个失败全部位于 `tests\parity.rs`，其中 chronology 1 项、display 1 项、live_search 13 项；其余 27 个套件通过。
