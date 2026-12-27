# Group 纯 Rust 门禁事实报告（B7）

2026-12-27 · Group（`group/group`） · HEAD `ee9a8344e5036afee60d524794aea5814288dcd1` 加当前未提交 B7 工作区 · Rust `1.100.1`

## 结论

**PASS。** 固定隔离目录复用、B7 scope-only 增量同步、20,000 B 文件限制、`native-l0` 152/152、Rust release 编译均通过；Rust 全量测试 **509/509 通过、0 失败、0 ignored**，总数与 B7 交接预计的 509 项一致。`parity` 套件 **354/354**，B7 新增 50 条契约 **50/50**；B6 唯一失败 `contracts::arrivals::unread_artist_filter_does_not_select_the_matching_row_or_change_the_page` 本轮为 `ok`，B5 原失败项与 B3 三条原失败项也均为 `ok`。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- 首次从 B6 runner 增量同步到 B7：按 [scope-b7.txt](scope-b7.txt) 检查 152 项，复制 11 项、保持不变 141 项；runner `native/` 从 148 项变为 152 项。
- 复制项为 3 个产品文件：`native/src/gallery/manage/artists.rs`、`native/src/sample.rs`、`native/src/sample/new_site.rs`；8 个测试文件：`contracts/arrivals.rs`、`contracts/artists.rs`、`contracts/blocklist.rs`、`contracts/groups.rs`、`contracts/lookup.rs`、`contracts/mod.rs`、`contracts/placement.rs`、`contracts/selection.rs`。
- 最终复跑时 runner 已与源工作区一致：152 项全部不变，复制 0 项；`extras=0`、`missing=0`，152 项源/runner SHA-256 全部一致。
- 门禁后源工作区 152 项全部未变化，runner 相对同步后快照 152 项全部未变化，最终仍为 152/152 一致、`mismatches=0`。
- 编译 target 与临时目录继续位于固定 runner：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target` 与 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`。

证据：[sync-initial.json](group-rust-b7-20261227/sync-initial.json)、
[sync.json](group-rust-b7-20261227/sync.json)、
[candidate-hashes-before.json](group-rust-b7-20261227/candidate-hashes-before.json)、
[candidate-hashes.json](group-rust-b7-20261227/candidate-hashes.json)、
[poststate.json](group-rust-b7-20261227/poststate.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 151 项检查，超限 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,635 B |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope-b7.txt` | 退出 0；152/152 行均为 `OK`；1,065 ms |

证据：[native-size.json](group-rust-b7-20261227/native-size.json)、
[rust-native-l0.stdout.log](group-rust-b7-20261227/logs/rust-native-l0.stdout.log)。

## Rust release 编译与全量测试

工具链为项目既有 Windows x64 GNU Rust `1.100.1`，离线、锁定依赖、4 个构建任务，目标目录为固定 runner 内的隔离 target；命令工作目录均为 `D:\tmp\r275-l2-runner`。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；最终复跑 1,097 ms，复用 B7 已编译 target |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 0 | **509 项：509 通过 / 0 失败 / 0 ignored**；116,104 ms |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope-b7.txt` | 0 | 152/152 OK；1,065 ms |

全量测试包含 26 个测试汇总（含 0 项的 doc-test 汇总）。`parity` 套件为 **354 项：354 通过 / 0 失败**。B7 新增 50 条契约按清单模块统计：

| 模块 | 结果 |
| --- | ---: |
| `contracts::selection` | 13/13 |
| `contracts::lookup` | 13/13 |
| `contracts::blocklist` | 12/12 |
| `contracts::groups` | 12/12 |

B6 原失败项、B5 原失败项与 B3 三条原失败项在本次全量运行中的结果：

| 用例 | 全量结果 |
| --- | --- |
| `contracts::arrivals::unread_artist_filter_does_not_select_the_matching_row_or_change_the_page` | ok |
| `contracts::sources::unknown_dimensions_are_admitted_and_height_equality_is_inclusive` | ok |
| `contracts::feed::recovery_cuts_off_earlier_failures_and_finished_tasks_do_not_reopen` | ok |
| `contracts::feed::repeated_failures_choose_the_newest_target_per_artist_and_cause` | ok |
| `contracts::reader::escape_in_page_editor_discards_draft_without_leaving_fullscreen` | ok |

`r275-lab.exe`：41,712,128 B，SHA-256
`E0D719084B44F22836E337D0A6B267FABF431A3AAF8F605CAE9E6F1352F4A120`。

`native-l0.exe`：1,549,824 B，SHA-256
`B73BDA5DC35AE90C364ABF55FCFDBD1C35D1F703A43BA123F5B7A2601ACC6022`。

证据：[rust-results.json](group-rust-b7-20261227/rust-results.json)、
[rust-build.stdout.log](group-rust-b7-20261227/logs/rust-build.stdout.log)、
[rust-build.stderr.log](group-rust-b7-20261227/logs/rust-build.stderr.log)、
[rust-test.stdout.log](group-rust-b7-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b7-20261227/logs/rust-test.stderr.log)、
[gate.stdout.log](group-rust-b7-20261227/gate.stdout.log)。

## 生产边界与工作区保护

- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- `.data/r275.db` 门禁前后元数据一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`。
- 生产库前后 SHA-256 一致：`81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`；本轮未打开或写入生产库。
- 本轮未运行 Node 测试；仅使用 Node 生成报告/读取 JSON 证据，未执行 `node --test`、浏览器测试或 Node 行为测试。
- 未清理、暂存或提交并行工作区中的其他改动；未修改 B7 scope 中的产品代码或测试。

边界证据：[prestate.json](group-rust-b7-20261227/prestate.json)、
[poststate.json](group-rust-b7-20261227/poststate.json)。

## 证据脚本复核

首次执行时 `cargo build`、Rust 全量测试和 `native-l0` 三项均已退出 0，但证据脚本最终退出 1：门禁后哈希检查错误地拿“同步前 runner 哈希”作为应保持不变的值，且大小排序对象未正确暴露排序属性。修正为与同步后快照比较并改为强类型排序对象后，原样复跑得到 `gate_exit=0`。首次与最终证据均保留：
[gate-initial.stdout.log](group-rust-b7-20261227/gate-initial.stdout.log)、
[gate-initial.exit.txt](group-rust-b7-20261227/gate-initial.exit.txt)、
[gate.stdout.log](group-rust-b7-20261227/gate.stdout.log)、
[gate.exit.txt](group-rust-b7-20261227/gate.exit.txt)。

## 测试和负例

- B7 清单中的 50 条新增契约均已执行，结果 50/50 通过；`selection`、`lookup`、`blocklist`、`groups` 四个模块全部通过。
- B6 原失败用例、B5 原失败用例与 B3 三条原失败用例均通过。
- 本轮只执行纯 Rust 门禁；未复跑 Node 测试、E2E、浏览器视觉或性能测试，也未据此宣称产品验收通过。

## 未解决、缺测和 WARNING

- 纯 Rust B7 门禁无阻塞、无失败、无 ignored。
- **缺测 / 范围外**：Node 行为测试、浏览器 E2E、实机视觉、性能与生产发布不在本轮门禁内。
- **WARNING**：无新增 WARNING；不把本报告解释为 B7 产品验收、矩阵全覆盖或发布结论。
- 未暂存、未提交、未发布。

## 下一步

主控可按本报告记录 B7 纯 Rust 门禁通过；后续是否进入下一批迁移或更高级别验收，由主控与 Astra 按台账边界决定。

## 最终判定

**PASS**。关键数据：固定 runner 首次增量同步 152 项（复制 11、不变 141），最终复核复制 0、152/152 一致，extras/missing 均为 0；20,000 B 限制检查 151 项、超限 0、最大 19,635 B；`native-l0` 152/152；Rust release 编译退出 0；Rust 全量测试 509/509、0 失败、0 ignored；`parity` 354/354；B7 新增契约 50/50；B6 修复后的 `contracts::arrivals` 用例为 `ok`；生产库哈希和端口状态前后不变。
