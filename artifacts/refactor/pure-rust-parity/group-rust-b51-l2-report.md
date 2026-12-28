# Group 独立 Rust L2 全量隔离门禁事实报告（B49 + B50 + B51 合并批次）

- 执行时间：2026-12-28 19:00:06 CST 至 2026-12-28 19:15:22 CST（UTC 2026-12-28T11:00:06Z 至 2026-12-28T11:15:22Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，分支 `main...origin/main`，HEAD `56586780` 加同步时未提交工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`（复用既有目录，保留 `target\` 与编译缓存）
- 范围清单：
  - `artifacts/refactor/pure-rust-parity/scope-b49.txt`（14 项，622 B，SHA-256 `04BABD3583056053A69DA97428B1A59D908269BFC33950C8506925A6F510C1E6`）
  - `artifacts/refactor/pure-rust-parity/scope-b50.txt`（45 项，1,663 B，SHA-256 `A72E4394E94F0AA9D04BEA0FCA1B72284111F04031C0289BA8A1B15BEFA209CE`）
  - `artifacts/refactor/pure-rust-parity/scope-b51.txt`（29 项，1,166 B，SHA-256 `5597A264B99C5D9205D48782F39F3925A1894A117E73AC3030CB445A2827508F`）
  - 合并去重后唯一范围 83 项（重叠 5 项，均 b49+b50：`native/src/cache.rs`、`native/src/gallery/manage.rs`、`native/src/gallery/manage/drawer.rs`、`native/src/gallery/manage/results.rs`、`native/src/gallery/manage/results/arrivals.rs`）
- 完整清单（`native-l0` 用）：本轮由同步后 runner `native/` 生成 `group-rust-b51-l2-20261228/native-manifest.txt`，347 项，14,153 B，SHA-256 `B76AFC50700A3C29CEEE07EC11823C2E5D8890704FD9E04E0ACD915AF948C311`；与 `astra-b50/package.txt` 347/347 一致（missing=0、extras=0、sizeMismatch=0）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`
- 固定构建环境：`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`、`CARGO_HOME=D:\program files\tools\codeg-YDP\tmp\step22-astra\cache`、`CARGO_ENCODED_RUSTFLAGS=-Cdlltool=...\llvm-dlltool.cmd<US>-Clinker=rust-lld<US>-Clinker-flavor=ld.lld`（`<US>` 为 ASCII 0x1f）、`CC=...\zigcc.cmd`、`AR=...\zigar.cmd`、`ZIG_CC_PATH=...\cc\ziglang\zig.exe`、隔离 `TEMP/TMP=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 执行目录：文件大小检查、`cargo build --release` 与全量测试在 `D:\tmp\r275-l2-runner\native`；`native-l0` 按其程序契约在 `D:\tmp\r275-l2-runner` 读取 `native/`
- 严格边界：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建；未修改任何产品源码或测试源码；未提交、未发布；未启动、停止或重启生产服务

## 结论

**FAIL（B49 + B50 + B51 合并批次 Rust L2 全量隔离门禁）。**

- 文件大小门禁 **PASS**：344 个 `.rs` 文件全部 <= 20,000 B（超限 0，最大 `native/src/gallery/manage.rs` 19,968 B；门禁前后一致）。
- `native-l0` **PASS**：runner 根目录实测 347/347 OK（exit 0，160 ms，stderr 0 行）；构建后终检 347/347 OK（exit 0，167 ms，stderr 0 行）。
- `cargo build --release` **PASS**：exit 0，72,587 ms；0 warning / 0 error / 0 panic。
- `cargo test --release` **FAIL**：exit 101，121,104 ms；运行 4 个套件（unittests `src\lib.rs`、`handoff-diff`、`native-l0`、`src\main.rs`），passed=45，failed=6，total=51；在 `unittests src\main.rs` 首败后停止。
- 补充 `cargo test --release --no-fail-fast`（完整事实）：exit 101，634,141 ms；31 个套件；passed=3,401，failed=51，ignored=0，measured=0，filtered=0，total=3,452。
- 失败分布于 7 个套件：`unittests src\main.rs` 6、`tests\b45.rs` 2、`tests\diagnostics.rs` 2、`tests\latency.rs` 1、`tests\ledger.rs` 11、`tests\parity.rs` 28、`tests\storage_full.rs` 1；其余 24 个套件全部通过（含本轮新增 `tests\b49_dashboard.rs` 6/6）。
- 51 项失败按日志现象分类：SQLite `DatabaseLocked`（`"database table is locked"`）26 项；desktop_fixture 报“没有可见控件 X”12 项；unexpected 渲染断言 4 项；其余断言失败 7 项；P95 回归 1 项；fixture 断言 1 项。
- 与上轮 B48 全量门禁的 4 项失败对照：`tests\gate.rs` 本轮通过；`tests\latency.rs::foreground_progress_during_online_backups_and_rescan` 本轮再次失败；`tests\parity.rs::contracts\catalog::snapshots::changed_tag` 与 `tests\parity.rs::contracts\fresh_filter::badge_opens_only_the_chosen_owner_even_with_another_unread_row` 本轮通过。

## 范围与增量同步

- 同步前主工作区 `native/` 347 个文件，runner `native/` 308 个文件；逐文件 SHA-256 比对差异恰为 83 项，与 `scope-b49.txt`（14）+ `scope-b50.txt`（45）+ `scope-b51.txt`（29）去重后的并集完全一致（`PreSyncDiffEqualsScope=true`，范围缺失 0，范围外差异 0）。
- 同步前 runner `native/` 308 项对照上轮 `astra-b48-fix5/native-manifest.txt`：308/308 大小一致（missing=0、extras=0、sizeMismatch=0），证明 runner 处于 B48-fix5 完成态。
- 主工作区 `native/` 347 项对照 `astra-b50/package.txt`：347/347 大小一致（missing=0、extras=0、sizeMismatch=0）。
- 范围声明字节数：按各批最新声明核对，不一致 0 项（`DeclaredMismatchAgainstLatest=0`）。按各批分别核对有 2 处旧值，均来自 b49 早于 b50 修改：`native/src/gallery/manage.rs`（b49 声明 19,542，b50 声明 19,968，实际 19,968）、`native/src/gallery/manage/results/arrivals.rs`（b49 声明 7,837，b50 声明 7,818，实际 7,818）。
- 仅同步 83 个唯一范围文件：created=39、updated=44、unchanged=0；同步后 83 项哈希全部与主工作区一致（`SyncAllMatchRepo=true`）。
- 同步后 runner `native/` 347 个文件；与主工作区逐文件比对：diff=0、runner-only=0、repo-only=0（`DiffZero=true`）。
- 完整清单 `native-manifest.txt` 由同步后 runner（与主工作区一致）347 项生成：347 行，14,153 B，SHA-256 `B76AFC50700A3C29CEEE07EC11823C2E5D8890704FD9E04E0ACD915AF948C311`。
- 同步文件包含 `native/src/**` 62 项与 `native/tests/**` 21 项（合计 83）；未同步或改动 runner 的其他文件。

## 文件大小门禁

- 范围：runner `D:\tmp\r275-l2-runner\native\**\*.rs`。
- 检查结果：344/344 合规，上限 20,000 B，超限 0。
- 最大文件：`native/src/gallery/manage.rs`，19,968 B。
- 门禁前 `native-size.json` 与门禁后 `native-size-final.json` 结果一致。

## `native-l0`

| 阶段 | 命令 | 工作目录 | 退出码 | 结果 | 耗时 | 二进制 |
| --- | --- | --- | ---: | --- | ---: | --- |
| 构建前初检 | `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe "D:\program files\tools\codeg-YDP\artifacts\refactor\pure-rust-parity\group-rust-b51-l2-20261228\native-manifest.txt"` | `D:\tmp\r275-l2-runner` | 0 | 347/347 OK，0 non-OK，stderr 空 | 160 ms | SHA-256 `5F0002DB44EEF254A7953F77972AFA83ACC23C40B99269DA04F0507293039200`（908,288 B） |
| 构建后终检 | 同上（重新构建后的二进制） | `D:\tmp\r275-l2-runner` | 0 | 347/347 OK，0 non-OK，stderr 空 | 167 ms | SHA-256 `05CB34E9889486B0247A1D1D341C4B45B2FB378B41116966D4C8F11A590E16F8`（908,288 B） |

- 两次 stdout 均为 347 行 `native/... <bytes> OK`，stderr 均为 0 行。
- `native-l0` 同时检查每文件字节上限、行尾空白、`@state-holder` 登记与禁止边界；347/347 通过。

## 构建（cargo build --release）

- 命令：`D:\program files\tools\codeg-YDP\tmp\step22-astra\bin\cargo.exe build --release`
- 工作目录：`D:\tmp\r275-l2-runner\native`
- 退出码：0；耗时：72,587 ms。
- 诊断：0 warning / 0 error / 0 panic。
- stderr：`Compiling r275-lab v0.1.0 (D:\tmp\r275-l2-runner\native)`；`Finished \`release\` profile [optimized] target(s) in 1m 12s`。
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。

## 全量测试结果

### 精确命令（cargo test --release）

- 退出码：101；耗时：121,104 ms。
- 套件数：4（`unittests src\lib.rs`、`unittests src\bin\handoff-diff.rs`、`unittests src\bin\native-l0.rs`、`unittests src\main.rs`）。
- 统计：passed=45，failed=6，ignored=0，measured=0，filtered=0，total=51。
- 首个失败套件：`unittests src\main.rs`（45 passed / 6 failed）；Cargo 随后停止，未运行 `tests\*` 套件。
- stderr：`error: test failed, to rerun pass \`--bin r275-lab\``。

### 完整事实（cargo test --release --no-fail-fast）

- 退出码：101；耗时：634,141 ms。
- 套件数：31（stderr `Running ...` 与 stdout `running N tests` 段数一致，`SuiteListMatches=true`）。
- 统计：passed=3,401，failed=51，ignored=0，measured=0，filtered=0，total=3,452。
- 失败套件数：7。
- stderr 尾部：`error: 7 targets failed: \`--bin r275-lab\` / \`--test b45\` / \`--test diagnostics\` / \`--test latency\` / \`--test ledger\` / \`--test parity\` / \`--test storage_full\``。
- 测试编译阶段无 warning（stderr 无 `warning` 行；测试二进制编译 `Finished \`release\` profile [optimized] target(s) in 1m 57s`）。

| 套件 | 状态 | passed | failed | total | 耗时(s) |
| --- | --- | ---: | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 | 0 |
| `unittests src\bin\handoff-diff.rs` | ok | 0 | 0 | 0 | 0 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0 |
| `unittests src\main.rs` | FAILED | 45 | 6 | 51 | 0.04 |
| `tests\authorization.rs` | ok | 3 | 0 | 3 | 0.23 |
| `tests\b45.rs` | FAILED | 33 | 2 | 35 | 5.7 |
| `tests\b49_dashboard.rs` | ok | 6 | 0 | 6 | 1.76 |
| `tests\combined.rs` | ok | 4 | 0 | 4 | 1.8 |
| `tests\crawl.rs` | ok | 10 | 0 | 10 | 4.81 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 6 | 7.88 |
| `tests\desktop.rs` | ok | 6 | 0 | 6 | 1.53 |
| `tests\diagnostics.rs` | FAILED | 11 | 2 | 13 | 3.07 |
| `tests\download.rs` | ok | 96 | 0 | 96 | 15.85 |
| `tests\gallery.rs` | ok | 15 | 0 | 15 | 4.71 |
| `tests\gate.rs` | ok | 1 | 0 | 1 | 0.7 |
| `tests\latency.rs` | FAILED | 0 | 1 | 1 | 10.7 |
| `tests\ledger.rs` | FAILED | 918 | 11 | 929 | 28.28 |
| `tests\login.rs` | ok | 3 | 0 | 3 | 3.99 |
| `tests\matrix.rs` | ok | 9 | 0 | 9 | 1.06 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 8 | 1.86 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 18 | 7.87 |
| `tests\parity.rs` | FAILED | 2132 | 28 | 2160 | 450.67 |
| `tests\projection.rs` | ok | 4 | 0 | 4 | 1.7 |
| `tests\review.rs` | ok | 6 | 0 | 6 | 2.9 |
| `tests\review_misc.rs` | ok | 34 | 0 | 34 | 19.74 |
| `tests\scale.rs` | ok | 1 | 0 | 1 | 1.46 |
| `tests\static_formats.rs` | ok | 2 | 0 | 2 | 2.53 |
| `tests\storage.rs` | ok | 13 | 0 | 13 | 2.54 |
| `tests\storage_full.rs` | FAILED | 4 | 1 | 5 | 4.53 |
| `tests\storage_package.rs` | ok | 13 | 0 | 13 | 7.63 |
| `Doc-tests r275_lab` | ok | 0 | 0 | 0 | 0 |
| **合计** | **7 个套件失败** | **3,401** | **51** | **3,452** | **634.141 s（命令总耗时）** |

## 失败清单（51 项）

按现象统计：`DatabaseLocked` 26 项；`没有可见控件` 12 项；`unexpected` 渲染 4 项；其他断言失败 7 项；P95 回归 1 项；fixture 断言 1 项。

### unittests src\main.rs（6）

1. `gallery::manage::results::behavior::hover_only_freezes_one_remainder` @ `src\gallery\manage\results\behavior.rs:18:9` — `unexpected Owner 1已加入`
2. `gallery::manage::results::behavior::more::new_failure_below_fold_does_not_scroll_the_task_reader` @ `src\gallery\manage\results\behavior.rs:18:9` — `unexpected D · running`
3. `gallery::manage::results::behavior::more::paused_hover_outlives_scroll_without_extending_siblings` @ `src\gallery\manage\results\behavior.rs:18:9` — `unexpected Owner 3已加入`
4. `gallery::manage::results::behavior::wheel_quiet_period_renews_without_resetting_clocks` @ `src\gallery\manage\results\behavior.rs:18:9` — `unexpected Owner 2已加入`
5. `gallery::manage::results::transitions::hover_changes_only_the_pointed_background_and_the_fourth_row_never_steals_width` @ `src\gallery\manage\results\transitions.rs:102:9` — `assertion \`left == right\` failed`（`left: ([[8.0 157.1] - [558.0 175.1]], #01_01_01_03)`）
6. `gallery::manage::sources::tests::actual_link_hover_press_release_and_cancel_do_not_latch_or_move_neighbors` @ `src\gallery\manage\sources.rs:265:13` — `assertion \`left == right\` failed`

### tests\b45.rs（2）

7. `monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: "没有可见控件 目录任务"`（该用例在 B48-fix5 L1 定向运行中为 ok，本轮全量运行失败）
8. `network::restore_reads_committed_wal_without_rewriting_either_candidate_file` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: SqliteFailure(Error { code: DatabaseLocked, extended_code: 6 }, Some("database table is locked"))`

### tests\diagnostics.rs（2）

9. `diagnostics::database_lifecycle::idle_checkpoint_reclaims_oversize_log_after_reader_releases` — `Error: SqliteFailure(DatabaseLocked, "database table is locked")`
10. `diagnostics::database_lifecycle::clean_exit_is_single_use_and_offline_check_violations_fail_closed` — `Error: SqliteFailure(DatabaseLocked, "database table is locked")`

### tests\latency.rs（1）

11. `foreground_progress_during_online_backups_and_rescan` @ `tests\latency.rs:229:5` — `P95 regression >20% (idle/busy us): [("uncheck", 3403, 4509), ("back", 935, 1159)]`
    - 详情：`snapshots=127 completed_rescans=8`；`uncheck` idle 3,403 → busy 4,509 us（+32.50%）；`back` idle 935 → busy 1,159 us（+23.96%）；`check` 5,374 → 5,719（+6.42%）；`next` 1,119 → 1,103（-1.43%）；`previous` 844 → 878（+4.03%）；`detail_and_related` 5,572 → 6,069（+8.92%）；每项 n=200。

### tests\ledger.rs（11）

12. `arrivals::fourth_owner_waits_for_visible_space_and_scroll_preserves_order` @ `tests\ledger\arrivals.rs:63:5` — fixture 断言失败（末帧 `peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01 theme=light layout=masonry panel=Some(Crawl) fullscreen=false visible=40 visited=0`）
13. `effective::controls::additional_sources_require_admission_and_close_without_changing_the_owner` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: "没有可见控件 其他来源"`
14. `effective::controls::keyboard_priority_edits_are_drafts_until_explicit_commit` @ `tests\effective\controls.rs:166:9` — `left: "Y,P,S,D"` / `right: "S,Y,P,D"`
15. `effective::controls::formal_download_joins_an_inflight_preview_and_preserves_the_cover` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: "没有可见控件 Y 3"`
16. `effective::portability::missing_originals_submit_only_checked_files_and_never_duplicate_a_present_neighbor` @ `tests\effective\portability.rs:148:5` — `left: 0` / `right: 1`
17. `effective::rulings::lat_adj_15` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: SqliteFailure(DatabaseLocked, "database table is locked")`
18. `surfaces::embedded_notices_have_no_extra_close_or_read_controls` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: "没有可见控件 North已加入"`
19. `surfaces::excluding_an_announced_owner_removes_the_notice_without_backfill` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: "没有可见控件 North已加入"`
20. `surfaces::leaving_results_discards_a_previously_visible_notice` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: "没有可见控件 North已加入"`
21. `surfaces::successful_notice_click_removes_only_the_addressed_owner` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: "没有可见控件 North已加入"`
22. `surfaces::visible_arrival_expires_without_removing_the_artist` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: "没有可见控件 North已加入"`

### tests\parity.rs（28）

23. `contracts::accounts::health_belongs_to_each_uid_and_only_lapsed_supported_platforms_raise_a02` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: "没有可见控件 上次校验有效"`
24. `contracts::backup::live_reader_exports_committed_wal_state_and_next_export_observes_commit` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
25. `contracts::backup::same_day_changes_do_not_replace_the_first_recoverable_snapshot` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
26. `contracts::dimensions::combined::snapshots_before_and_after_filter_commit_restore_distinct_complete_views` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
27. `contracts::foreground_catalog::confirmed_startup_switch_routes_background_requests_to_selected_library` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
28. `contracts::hotkeys::preview::a_recorded_panel_shortcut_is_local_to_preview` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: "没有可见控件 快捷键"`
29. `contracts::identity::a_fileless_catalog_split_initializes_the_name_and_leaves_the_next_candidate_pending` @ `tests\contracts\identity.rs:386:5` — `left: 1` / `right: 0`
30. `contracts::identity::a_new_person_leaves_the_original_catalog_social_and_pixiv_accounts_in_place` @ `tests\contracts\identity.rs:350:9` — `assertion failed: delta["artist_folder"].is_null() && delta["local_file"].is_null()`
31. `contracts::identity::two_same_name_credits_keep_distinct_owners_and_the_manual_catalog_account` @ `tests\contracts\identity.rs:420:9` — `left: 1` / `right: 0`
32. `contracts::inventory::archives::snapshot_restores_links_tags_and_cluster_without_the_donor` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
33. `contracts::inventory::selected_task::scroll_target` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: "没有可见控件 任务 #73 · 画师 #1"`
34. `contracts::inventory::selected_task::wheel_before_return` @ `tests\desktop_fixture\mod.rs:12:5` — `Error: "没有可见控件 任务 #73 · 画师 #1"`
35. `contracts::library_copy::restore_rebases_both_roots_and_the_default_backup_directory` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
36. `contracts::packages::settings_export_excludes_credentials_and_jobs_and_never_overwrites` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
37. `contracts::packages::confirmed_merge_refreshes_the_list_and_safety_copy_restores_the_premerge_view` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
38. `contracts::packages::mid_merge_write_failure_rolls_back_management_data_and_keeps_a_recoverable_copy` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
39. `contracts::portable_snapshots::daily_alone_restores_artist_selection_alias_and_uid` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
40. `contracts::receipts::receipt_is_in_the_backup_and_later_arrivals_are_not_consumed_on_restore` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
41. `contracts::recovery::selected_snapshot_recovers_into_a_fresh_library_and_preserves_the_damaged_one` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
42. `contracts::restored_reader::a_read_batch_stays_read_and_a_newer_batch_survives_both_backup_paths` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
43. `contracts::startup_switch::explicit_startup_uses_selected_snapshot_and_next_start_keeps_it` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
44. `contracts::startup_switch::previous_safety_directory_cannot_be_reused_for_second_switch` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
45. `contracts::startup_switch::unreadable_main_and_its_journal_survive_in_safety_directory` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
46. `contracts::startup_switch::live_writer_blocks_switch_and_retry_after_exit_succeeds` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
47. `contracts::switch_wal::failed_switch_can_retry_with_a_fresh_safety_location` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
48. `contracts::switch_wal::safety_copy_can_reconstruct_committed_changes_without_shm` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
49. `contracts::switch_wal::selected_database_with_its_own_wal_is_restored_as_one_snapshot` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`
50. `contracts::switch_wal::successful_switch_does_not_replay_old_wal_on_selected_database` @ `tests\desktop_fixture\mod.rs:12:5` — `SqliteFailure(DatabaseLocked, "database table is locked")`

### tests\storage_full.rs（1）

51. `restored_instance_can_browse_and_detects_tampered_covers` @ `tests\storage_full.rs:108:5` — `["headless", "open", "back", "next", "previous"]: Error: SqliteFailure(Error { code: DatabaseLocked, extended_code: 6 }, Some("database table is locked"))`

完整失败明细（含每个失败用例的 `Detail` 原文）见 `group-rust-b51-l2-20261228/rust-results.json`（精确命令）与 `rust-results-no-fail-fast.json`（完整事实），原始 stdout/stderr 见 `logs/`。

## 缓存保护、runner 完整性与边界

- `D:\tmp\r275-l2-runner\target\`：门禁前后均 **2,115 个文件 / 634,911,180 B**，最新写入时间均 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用既有编译缓存；文件数 6,806 → 7,004，字节 3,736,246,599 → 4,246,794,682，最新写入 `2026-12-28T07:41:33Z` → `2026-12-28T11:03:56Z`（构建/测试产物正常更新）。
- runner `native/` 完整性：同步后 347 项，门禁后仍 347 项；changed=0、added=0、removed=0；对照 `native-manifest.txt`：missing=0、extras=0、sizeMismatch=0（`Manifest.Equal=true`）。
- 主工作区 83 个范围文件在门禁后哈希与同步时一致（`RepoScopeHashMismatchCount=0`）。
- Group 未修改任何产品源码或测试源码；仅写入本轮证据目录、本报告并同步 83 个范围文件到隔离 runner。
- Group 未运行任何 Node 测试、浏览器测试或前端构建；未启动/停止/重启生产服务；未提交、未发布。

## 命令与退出码

| 步骤 | 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | ---: | --- |
| 文件大小检查（门禁前） | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 344/344 合规，超限 0，最大 `native/src/gallery/manage.rs` 19,968 B |
| `native-l0`（构建前初检） | `native-l0.exe "<group-rust-b51-l2-20261228/native-manifest.txt>"` | `D:\tmp\r275-l2-runner` | 0 | 347/347 OK，0 non-OK，stderr 空 |
| 构建 | `cargo build --release` | `D:\tmp\r275-l2-runner\native` | 0 | 0 warning / 0 error / 0 panic，72,587 ms |
| 测试（精确命令） | `cargo test --release` | `D:\tmp\r275-l2-runner\native` | 101 | 4 个套件，45 passed / 6 failed / total 51（`unittests src\main.rs` 首败后停止） |
| 测试（完整事实） | `cargo test --release --no-fail-fast` | `D:\tmp\r275-l2-runner\native` | 101 | 31 个套件，3,401 passed / 51 failed / total 3,452 |
| 文件大小检查（门禁后） | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 344/344 合规，超限 0 |
| `native-l0`（构建后终检） | `native-l0.exe "<group-rust-b51-l2-20261228/native-manifest.txt>"`（重建后二进制） | `D:\tmp\r275-l2-runner` | 0 | 347/347 OK，0 non-OK，stderr 空 |

## 证据文件

本轮证据目录：`artifacts/refactor/pure-rust-parity/group-rust-b51-l2-20261228/`

- `scope-pre.json`（三份范围清单、去重并集、声明大小核对、同步前主工作区/runner 差异、B50 清单对照）
- `sync-applied.json`、`sync-verified.json`、`runner-after-sync.json`（增量同步结果与同步后 runner 347 项快照）
- `native-manifest.txt`（`native-l0` 完整清单，347 项，SHA-256 `B76AFC50700A3C29CEEE07EC11823C2E5D8890704FD9E04E0ACD915AF948C311`）
- `native-size.json`、`native-size-final.json`（344 个 `.rs` 文件大小明细）
- `native-l0.json`、`native-l0-final.json`（初检/终检结果与二进制信息）
- `rust-build.json`（构建命令、环境、退出码、耗时、诊断与版本）
- `rust-test.json`、`rust-test-no-fail-fast.json`（两轮测试精确命令、退出码与耗时）
- `rust-results.json`、`rust-results-no-fail-fast.json`（逐套件统计、51 项失败用例与错误详情）
- `target-before.json`、`target-after.json`、`cache-before-gate.json`、`cache-after-gate.json`（缓存保护复核）
- `verification.json`（门禁后 runner 完整性、清单一致性、范围哈希稳定性与缓存状态）
- `logs/`（`native-l0`、`native-l0-final`、`rust-build`、`rust-test`、`rust-test-no-fail-fast`、版本查询的原始 stdout/stderr 日志）

---

FAIL：B49 + B50 + B51 合并批次 Rust L2 全量隔离门禁；文件大小 344/344（超限 0，最大 `native/src/gallery/manage.rs` 19,968 B），`native-l0` 347/347，`cargo build --release` exit 0（72.587 s，0 warning/0 error），`cargo test --release` exit 101（4 套件 45 passed / 6 failed / total 51），`cargo test --release --no-fail-fast` exit 101（31 套件 3,401 passed / 51 failed / total 3,452）；失败 7 个套件：`unittests src\main.rs` 6、`tests\b45.rs` 2、`tests\diagnostics.rs` 2、`tests\latency.rs` 1、`tests\ledger.rs` 11、`tests\parity.rs` 28、`tests\storage_full.rs` 1；现象分类：DatabaseLocked 26、没有可见控件 12、unexpected 渲染 4、其他断言 7、P95 回归 1、fixture 断言 1。