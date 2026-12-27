# Group 纯 Rust 门禁事实报告（B6）

2026-12-27 · Group（`group/group`） · HEAD `ee9a8344e5036afee60d524794aea5814288dcd1` 加当前未提交 B6 工作区 · Rust `1.100.1`

## 结论

**FAIL。** 固定隔离目录复用、B6 scope-only 增量同步、20,000 B 文件限制、`native-l0` 148/148、Rust release 编译均通过；Rust 全量测试 **458/459 通过、1 失败、0 ignored**，总数与 B6 交接预计的 459 项一致。`parity` 套件 **303/304**，B6 新增 72 条契约 **71/72 通过**；唯一失败为 B6 新增契约 `contracts::arrivals::unread_artist_filter_does_not_select_the_matching_row_or_change_the_page`，全量与精确单测均稳定复现，实际帧仍显示 `Studio 01`，测试要求该行不可见。

B5 的唯一失败 `contracts::sources::unknown_dimensions_are_admitted_and_height_equality_is_inclusive` 本轮为 `ok`。B3 的三条原失败用例本轮也均为 `ok`。除上述 1 条 B6 新契约外，其余 387 条基线用例全部通过。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- 仅按 [scope-b6.txt](scope-b6.txt) 增量同步 148 项：复制 14 项、保持不变 134 项。
- 复制项为 6 个产品文件：`native/src/download/queue.rs`、`native/src/gallery/card.rs`、`native/src/gallery/manage.rs`、`native/src/matrix.rs`、`native/src/matrix/clusters.rs`、`native/src/sample.rs`。
- 复制项另含 2 个既有测试入口：`native/tests/contracts/mod.rs`、`native/tests/download.rs`，以及 6 个新增或变更模块：`contracts/arrivals.rs`、`contracts/dimensions.rs`、`contracts/placement.rs`、`contracts/progress.rs`、`contracts/viewer.rs`、`receipts/mod.rs`。
- 同步后 runner `native/` 正好 148 项，`extras=0`、`missing=0`；148 项源/runner SHA-256 全部一致。
- 门禁后源工作区与 runner 的 148 项哈希均未变化，源/runner 一致项仍为 148/148，`mismatches=0`。
- 编译 target 与临时目录位于固定 runner：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target` 与 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`。

证据：[sync.json](group-rust-b6-20261227/sync.json)、
[sync.log](group-rust-b6-20261227/sync.log)、
[candidate-hashes-before.json](group-rust-b6-20261227/candidate-hashes-before.json)、
[candidate-hashes.json](group-rust-b6-20261227/candidate-hashes.json)、
[poststate.json](group-rust-b6-20261227/poststate.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 147 项检查，超限 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,635 B |
| `native-l0.exe scope-b6.txt` | 退出 0；148/148 行均为 `OK`；1,066 ms |

证据：[native-size.json](group-rust-b6-20261227/native-size.json)、
[rust-native-l0.stdout.log](group-rust-b6-20261227/logs/rust-native-l0.stdout.log)。

## Rust release 编译与全量测试

工具链为项目既有 Windows x64 GNU Rust `1.100.1`，离线、锁定依赖、4 个构建任务，目标目录为固定 runner 内的隔离 target。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；54,628 ms；`r275-lab.exe` 41,696,256 B |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **459 项：458 通过 / 1 失败 / 0 ignored**；178,632 ms |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope-b6.txt` | 0 | 148/148 OK；1,066 ms |

全量测试包含 26 个测试汇总（含 0 项的 doc-test 汇总）。`parity` 套件为 **304 项：303 通过 / 1 失败**；其余套件无失败。B6 新增 72 条契约按清单模块统计：

| 模块 | 结果 |
| --- | ---: |
| `contracts::placement` | 15/15 |
| `contracts::dimensions` | 12/12 |
| `contracts::arrivals` | 11/12 |
| `contracts::progress` | 11/11 |
| `contracts::viewer` | 10/10 |
| `receipts` | 12/12 |

B5 原失败项与 B3 三条原失败项在本次全量运行中的结果：

| 用例 | 全量结果 |
| --- | --- |
| `contracts::sources::unknown_dimensions_are_admitted_and_height_equality_is_inclusive` | ok |
| `contracts::feed::recovery_cuts_off_earlier_failures_and_finished_tasks_do_not_reopen` | ok |
| `contracts::feed::repeated_failures_choose_the_newest_target_per_artist_and_cause` | ok |
| `contracts::reader::escape_in_page_editor_discards_draft_without_leaving_fullscreen` | ok |

### 唯一失败用例

`contracts::arrivals::unread_artist_filter_does_not_select_the_matching_row_or_change_the_page`（B6 新增，见 [contracts.csv](astra-b6/contracts.csv) 的 `parity` / `contracts::arrivals` 项）。

- 全量运行：`... FAILED`；`parity` 汇总 `303 passed; 1 failed; 0 ignored`。
- 精确单测复跑：`cargo test --release --locked --manifest-path native/Cargo.toml --test parity contracts::arrivals::unread_artist_filter_does_not_select_the_matching_row_or_change_the_page -- --nocapture`，退出 101，`0 passed; 1 failed; 0 ignored; 303 filtered out`，0.73 s。
- 断言失败输出：`Error: "意外显示 Studio 01"`。
- 全量失败帧与精确复跑一致：打开 `Artists` 面板并执行未读画师筛选后，实际帧仍为 `artist=Studio 01`、`page=2/4 count=40 first=41`、`panel=Some(Artists)`；测试要求在显示 `Second` 与 `Y +1` 的同时，`Studio 01` 不可见。

`r275-lab.exe` SHA-256：
`B8C6F40D3A2DA9D758C9B4DBC53676C5C6D55FD62FDF974FD017FA9A8905C2BE`。
`native-l0.exe` SHA-256：
`B73BDA5DC35AE90C364ABF55FCFDBD1C35D1F703A43BA123F5B7A2601ACC6022`。

证据：[rust-results.json](group-rust-b6-20261227/rust-results.json)、
[rust-build.stderr.log](group-rust-b6-20261227/logs/rust-build.stderr.log)、
[rust-test.stdout.log](group-rust-b6-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b6-20261227/logs/rust-test.stderr.log)、
[rerun-single.stdout.log](group-rust-b6-20261227/logs/rerun-single.stdout.log)、
[rerun-single.stderr.log](group-rust-b6-20261227/logs/rerun-single.stderr.log)、
[gate.log](group-rust-b6-20261227/gate.log)。

## 生产边界与工作区保护

- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- `.data/r275.db` 门禁前后元数据一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.418Z`。
- 生产库前后 SHA-256 一致：`81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`；本轮未打开或写入生产库。
- 本轮未运行 Node 测试；仅使用 Node 机械脚本完成 scope-only 同步和哈希/边界复核。
- 未清理、暂存或提交并行工作区中的其他改动。

边界证据：[prestate.json](group-rust-b6-20261227/prestate.json)、
[poststate.json](group-rust-b6-20261227/poststate.json)、
[post-verify.log](group-rust-b6-20261227/post-verify.log)、
[db-hash.json](group-rust-b6-20261227/db-hash.json)。

## 测试和负例

- B6 清单中的 72 条新增契约均已执行，结果 71 通过、1 失败；其中 `arrivals` 的未读画师筛选负例稳定失败。
- B5 原失败用例与 B3 三条原失败用例均通过。
- 本轮未运行 Node 测试，也未复跑 B6 报告所列的其他产品范围缺口。

## 未解决、缺测和 WARNING

- **阻塞**：`contracts::arrivals::unread_artist_filter_does_not_select_the_matching_row_or_change_the_page` 全量与精确单测均失败，待 Astra 整改后由 Group 复跑。
- **缺测 / 进行中**：B6 报告所列的新站完整相似簇穿透与并发已读、缺封面实时补齐、下载断网长期重试、实机视觉及其余迁移不在本轮纯 Rust 门禁范围内。
- **WARNING**：保留历史相似成员按钮偶发缺失及 Node 并发记录；本轮未对这两项做新的行为复验。
- 无新增待裁决；未验收、未暂存、未提交、未发布。

## 最终判定

**FAIL**。关键数据：固定 runner 增量同步 148/148（复制 14、不变 134，extras/missing 均为 0）；20,000 B 限制超限 0（最大 19,635 B）；`native-l0` 148/148；Rust release 编译通过；Rust 全量测试 458/459（`parity` 303/304），B6 新增 71/72 通过；唯一失败为 `contracts::arrivals::unread_artist_filter_does_not_select_the_matching_row_or_change_the_page`，实际仍显示 `Studio 01`，全量与精确单测稳定复现。
