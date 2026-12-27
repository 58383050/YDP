# Group 纯 Rust 门禁事实报告（B11）

2026-12-27 · Group（`group/group`） · HEAD `982680e` 加当前未提交 B11 工作区 · Rust `1.100.1`

## 结论

**FAIL。** 固定隔离目录复用、B11 scope-only 增量同步、20,000 B 文件限制、`native-l0` 168/168 和 Rust release 编译均通过；Rust 全量测试退出码为 **101**，共 **715 项：699 通过 / 16 失败 / 0 ignored**。`parity` 套件为 **544/560**；既有 655 项全部通过，B11 新增 60 项为 **44/60**，失败全部位于 `contracts::live_view`（0/16）。

本结论仅覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- 按 [scope-b11.txt](scope-b11.txt) 逐文件比较 SHA-256 后增量同步：168 项中复制 16 项、保持不变 152 项。
- runner 同步前 164 项；同步后 168 项，`missing=0`、`extras=0`、`hashMismatches=0`。
- 门禁后 runner 仍为 168 项，源工作区与 runner 的 168/168 项 SHA-256 一致。
- scope SHA-256：`A21140A61A7E3795F35BF88DD0656E6366B18934A52C58D9200BE4B9D4B589A8`。
- 复制项：`native/src/gallery.rs`、`native/src/gallery/manage.rs`、`native/src/gallery/manage/drawer.rs`、`native/src/gallery/navigation.rs`、`native/src/gallery/replay.rs`、`native/src/interaction.rs`、`native/src/matrix.rs`、`native/src/matrix/clusters.rs`、`native/src/matrix/dedup.rs`、`native/src/sample.rs`、`native/src/waterfall.rs`、`native/tests/contracts/composition.rs`、`native/tests/contracts/folding.rs`、`native/tests/contracts/live_view.rs`、`native/tests/contracts/mod.rs`、`native/tests/contracts/seeking.rs`。
- 编译 target 与临时目录继续位于固定 runner：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`、`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`。

证据：[prestate.json](group-rust-b11-20261227/prestate.json)、
[runner-before.json](group-rust-b11-20261227/runner-before.json)、
[candidate-hashes-before.json](group-rust-b11-20261227/candidate-hashes-before.json)、
[sync.json](group-rust-b11-20261227/sync.json)、
[candidate-hashes-after-gate.json](group-rust-b11-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b11-20261227/runner-after.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 167 项检查，超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,635 B |
| 首次 `native-l0` | 退出 0；168/168 行 `OK`；67 ms |
| release 编译后最终 `native-l0` | 退出 0；168/168 行 `OK`；1,093 ms |

最终 `native-l0.exe` 为 1,549,824 B，SHA-256
`522B9FCA3A44F6432A72898506A501B2B75E808437AD3E348140BAE6C733F886`。

证据：[native-size.json](group-rust-b11-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b11-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b11-20261227/native-l0-final.json)、
[native-l0-final.stdout.log](group-rust-b11-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译

使用项目既有 Windows x64 GNU Rust `1.100.1`、离线 Cargo 缓存、Zig C 编译器、`llvm-dlltool`、`rust-lld` 和 4 个构建任务；工作目录为 `D:\tmp\r275-l2-runner`。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；51,513 ms |

工具链版本：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。

`r275-lab.exe` 为 41,744,384 B，SHA-256
`4C01BE638D19D4E874B688AC085DFF064AF18A03F9B5AAACFE08964003C04A40`。

证据：[rust-build.json](group-rust-b11-20261227/rust-build.json)、
[rust-build.stderr.log](group-rust-b11-20261227/logs/rust-build.stderr.log)、
[binaries.json](group-rust-b11-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **715 项：699 通过 / 16 失败 / 0 ignored**；200,850 ms |

全量日志包含 26 个测试汇总（含 0 项 doc-test 汇总），汇总计数与 715 条命名测试一致。

- 既有 655 项：**655/655**。
- B11 新增 60 项：**44/60**；`seeking` 13/13、`composition` 13/13、`folding` 18/18、`live_view` **0/16**。
- `parity` 套件：**544/560**。
- 16 个失败均为 B11 `contracts::live_view`，均在 `native/tests/contracts/live_view.rs:25:5` 的前置断言失败，尚未进入各用例后续行为断言。
- `live_view` 的 `DEEP` 输入为 `["next", "hover=500,400", "scroll=-600"]`；前置断言期望准备后为 `page=2/4 count=40 first=41` 且 `offset>500`，实测 16 项的准备帧均为 `page=3/4 count=40 first=81 offset=600`。

失败项：

- `contracts::live_view::refresh_without_publication_keeps_page_and_pixel_position`
- `contracts::live_view::removing_a_row_above_the_anchor_preserves_its_screen_position`
- `contracts::live_view::inserting_a_row_before_the_anchor_moves_the_scroll_origin_once`
- `contracts::live_view::a_change_below_the_viewport_does_not_move_the_anchor`
- `contracts::live_view::unfinished_membership_never_reorders_the_visible_stream`
- `contracts::live_view::a_partial_release_is_not_a_completion_signal`
- `contracts::live_view::completion_without_reorder_still_returns_to_the_stream_origin`
- `contracts::live_view::completion_rebuilds_members_across_the_old_page_cut`
- `contracts::live_view::a_completed_round_is_consumed_once_across_idle_intervals`
- `contracts::live_view::completion_by_an_unselected_artist_keeps_the_readers_position`
- `contracts::live_view::opening_and_closing_detail_restores_the_same_scrolled_page`
- `contracts::live_view::keyboard_seek_returns_to_the_top_of_the_destination`
- `contracts::live_view::idle_publication_without_completion_keeps_frozen_page_members`
- `contracts::live_view::a_running_round_cannot_move_a_member_across_the_seam_on_idle`
- `contracts::live_view::related_completion_also_resets_on_explicit_refresh`
- `contracts::live_view::ordinary_refresh_follows_the_visible_work_across_a_full_page_boundary`

证据：[rust-test.json](group-rust-b11-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b11-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b11-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b11-20261227/rust-results.json)、
[b11-contracts-results.json](group-rust-b11-20261227/b11-contracts-results.json)、
[contracts.csv](astra-b11/contracts.csv)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`；SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B11 scope 中的产品或测试文件；门禁后源工作区与 runner 的 168/168 项哈希仍全部一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动。

边界证据：[prestate.json](group-rust-b11-20261227/prestate.json)、
[poststate.json](group-rust-b11-20261227/poststate.json)、
[candidate-hashes-after-gate.json](group-rust-b11-20261227/candidate-hashes-after-gate.json)。

## 剩余事项

- 16 个 B11 `live_view` 契约在统一前置断言处失败，阻断 B11 纯 Rust 门禁；待 Astra 判断是契约准备输入还是产品行为问题并整改，再由 Group 重跑 B11 全量。
- 本轮其余 699 项通过，包括既有 655 项和 B11 的 44 项。
- 未执行 Node、浏览器、L2/L3、有效矩阵审计或发布验收；这些项目不在本轮授权范围内。

## 最终判定

**FAIL**。关键数据：固定 runner 增量同步 168 项（复制 16、不变 152），runner 最终 168 项，`extras/missing=0`、168/168 哈希一致；20,000 B 限制检查 167 项、超限 0、最大 19,635 B；`native-l0` 168/168；Rust release 编译退出 0；Rust 全量测试退出 101，715 项中 699 通过、16 失败、0 ignored；`parity` 544/560；既有 655/655；B11 新增契约 44/60（`live_view` 0/16）；生产库哈希与端口状态前后不变。
