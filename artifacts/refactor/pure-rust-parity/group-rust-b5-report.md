# Group 纯 Rust 门禁事实报告（B5）

2026-12-27 · Group（`group/group`） · HEAD `ee9a8344e5036afee60d524794aea5814288dcd1` + 当前未提交 pure-rust parity B5 工作区 · Rust `1.100.1`

## 结论

**FAIL。** 固定隔离目录复用、B5 scope-only 增量同步、20,000 B 文件限制、`native-l0` 142/142、Rust release 编译均通过；Rust 全量测试 **386/387 通过、1 失败、0 ignored**，`parity` 套件 **243/244**。B5 新增 82 条契约 **82/82 通过**；唯一失败为 B4 既有契约 `contracts::sources::unknown_dimensions_are_admitted_and_height_equality_is_inclusive`（`native/tests/contracts/sources.rs:185`），全量与精确单测均稳定复现，属 B5 产品改动引入的回归。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- 仅按 [scope-b5.txt](scope-b5.txt) 增量同步 142 项：复制 37 项、保持不变 105 项。
- 复制项为 25 个产品文件、4 个既有测试文件（`contracts/links.rs`、`contracts/mod.rs`、`contracts/sources.rs`、`tests/projection.rs`）、7 个新增契约模块（`albums`、`barrier`、`chronology`、`continuations`、`gestures`、`hd`、`identity`）及 1 个新增回环辅助模块（`contracts/transport.rs`）。
- 同步后 runner `native/` 正好 142 项，`extras=0`、`missing=0`；142 项源/runner SHA-256 全部一致。
- 门禁后源工作区与 runner 的 142 项哈希均未变化，源/runner 一致项仍为 142/142，`mismatches=0`。
- 编译 target 与临时目录位于固定 runner：
  `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target` 与
  `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`。

证据：[sync.json](group-rust-b5-20261227/sync.json)、
[sync.log](group-rust-b5-20261227/sync.log)、
[candidate-hashes-before.json](group-rust-b5-20261227/candidate-hashes-before.json)、
[candidate-hashes.json](group-rust-b5-20261227/candidate-hashes.json)、
[poststate.json](group-rust-b5-20261227/poststate.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 141 项检查，超限 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,621 B |
| `native-l0.exe scope-b5.txt` | 退出 0；142/142 行均为 `OK`；1,127 ms |

证据：[native-size.json](group-rust-b5-20261227/native-size.json)、
[rust-native-l0.stdout.log](group-rust-b5-20261227/logs/rust-native-l0.stdout.log)。

## Rust release 编译与全量测试

工具链为项目既有 Windows x64 GNU Rust `1.100.1`，离线、锁定依赖、4 个构建任务，目标目录为固定 runner 内的隔离 target。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；49,599 ms；`r275-lab.exe` 41,623,552 B |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **387 项：386 通过 / 1 失败 / 0 ignored**；166,455 ms |
| `native-l0.exe scope-b5.txt` | 0 | 142/142 OK；1,127 ms |

全量测试包含 25 个测试汇总（含 0 项的 doc-test 汇总）。`parity` 套件为 **244 项：243 通过 / 1 失败**；其余套件无失败。B5 新增的 7 个契约模块合计 **82/82 通过**：

| 模块 | 结果 |
| --- | ---: |
| `contracts::chronology` | 9/9 |
| `contracts::albums` | 17/17 |
| `contracts::hd` | 10/10 |
| `contracts::continuations` | 12/12 |
| `contracts::barrier` | 9/9 |
| `contracts::identity` | 15/15 |
| `contracts::gestures` | 10/10 |

B3 的 3 条原失败用例在本次全量运行中仍为 `... ok`：

| 用例 | 全量结果 |
| --- | --- |
| `contracts::feed::recovery_cuts_off_earlier_failures_and_finished_tasks_do_not_reopen` | ok |
| `contracts::feed::repeated_failures_choose_the_newest_target_per_artist_and_cause` | ok |
| `contracts::reader::escape_in_page_editor_discards_draft_without_leaving_fullscreen` | ok |

### 唯一失败用例

`contracts::sources::unknown_dimensions_are_admitted_and_height_equality_is_inclusive`（`native/tests/contracts/sources.rs:185`，B4 既有契约，见 [astra-b4/contracts.csv](astra-b4/contracts.csv) 第 55 行，B4 全量中为 `ok`）。

- 全量运行：`... FAILED`；`parity` 汇总 `243 passed; 1 failed`。
- 精确单测复跑：`cargo test --release --locked --manifest-path native/Cargo.toml --test parity contracts::sources::unknown_dimensions_are_admitted_and_height_equality_is_inclusive -- --nocapture`，退出 101，`0 passed; 1 failed; 243 filtered out`，0.86 s。
- 断言失败输出：`Error: "没有可见控件 Y 2"`。
- 实际帧（`detail=3`）：`peak=344064 uploads=2 page=1/1 count=2 first=3 painted=true detail=3 similar= image=Y tags=Y original=false artist=Studio 01 theme=light layout=masonry panel=None fullscreen=false visible=1 visited=1`。
- 期望帧：`page=1/1 count=2 first=2 ` 与 `detail=3 `（测试期望首卡为 work 2，未知尺寸放行；点击 `›` 后到 work 3，`400x900` 可见）。
- 隔离探测（新 seed + 同一 SQL，见 [probe-b5.log](group-rust-b5-20261227/logs/probe-b5.log)）：版本行为 `(1,Y,1,1800x899)`、`(2,Y,2,NULL)`、`(3,Y,3,400x900)`；`headless open` 帧为 `count=2 first=3 detail=3`；`visible=Y 1`、`visible=Y 2` 均报“没有可见控件”，`visible=Y 3` 成功。
- 直接观察：work 2（未知尺寸）实际被准入（`count=2`），但排序落在 work 3 之后。`native/src/sample.rs` 中 work 2 是相似簇 1 的成员，簇锚点为 work 1；work 1 唯一的版本 `1800x899` 被 `height>=900` 过滤，锚点 `picked` 行的 `posted_at` 为 NULL，`ORDER BY sort.posted_at IS NULL, sort.posted_at, ...` 将其排到最后。根因归因与整改由 Astra 负责。

`r275-lab.exe` SHA-256：
`219FA21BB691121ED34F2FE680C2056EED592CFC9FE4FBD209452D9B7C2EE067`。
`native-l0.exe` SHA-256：
`7F44A1898144B7A851D78A6FD1BAA29C2C180AF11327B9656EE944A3481B8EB4`。

证据：[rust-results.json](group-rust-b5-20261227/rust-results.json)、
[rust-build.stdout.log](group-rust-b5-20261227/logs/rust-build.stdout.log)、
[rust-build.stderr.log](group-rust-b5-20261227/logs/rust-build.stderr.log)、
[rust-test.stdout.log](group-rust-b5-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b5-20261227/logs/rust-test.stderr.log)、
[rerun-single.stdout.log](group-rust-b5-20261227/logs/rerun-single.stdout.log)、
[gate.log](group-rust-b5-20261227/gate.log)。

## 生产边界与工作区保护

- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- `.data/r275.db` 门禁前后元数据一致：8,773,267,456 B，mtime
  `2026-12-26T08:08:23.138Z`；本轮未打开或写入生产库。
- 本轮未运行 Node 测试；仅使用 Node 机械脚本完成 scope-only 同步和哈希/边界复核。
- 未清理、暂存或提交并行工作区中的其他改动。

边界证据：[prestate.json](group-rust-b5-20261227/prestate.json)、
[poststate.json](group-rust-b5-20261227/poststate.json)、
[post-verify.log](group-rust-b5-20261227/post-verify.log)。

## 最终判定

**FAIL**。关键数据：固定 runner 增量同步 142/142（复制 37、不变 105，extras/missing 均为 0）；20,000 B 限制超限 0（最大 19,621 B）；`native-l0` 142/142；Rust release 编译通过；Rust 全量测试 386/387（`parity` 243/244），B5 新增 82/82 通过；唯一失败为 B4 既有 `contracts::sources::unknown_dimensions_are_admitted_and_height_equality_is_inclusive`（`count=2 first=3`，预期 `first=2`），全量与精确单测稳定复现，待 Astra 定位整改后由 Group 复跑。
