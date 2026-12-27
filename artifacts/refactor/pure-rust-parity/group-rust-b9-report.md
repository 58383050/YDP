# Group 纯 Rust 门禁事实报告（B9）

2026-12-27 · Group（`group/group`） · HEAD `849396d` 加当前未提交 B9 工作区 · Rust `1.100.1`

## 结论

**FAIL。** 固定隔离目录复用、B9 scope-only 增量同步、20,000 B 文件限制、`native-l0` 162/162、Rust release 编译均通过；Rust 全量测试退出 **101**，结果为 **615 项：609 通过 / 6 失败 / 0 ignored**。失败全部位于 B9 新增的 `contracts::columns`（2 项）和 `contracts::layout`（4 项），因此 B9 新增 44 条契约为 **38/44**。其余 571 条既有 Rust 测试全部通过；B8 原三项 `watermark` 失败均已转绿，`watermark` 全部 **9/9** 通过，`parity` 套件为 **454/460**。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- 按 [scope-b9.txt](scope-b9.txt) 逐文件比较 SHA-256 后增量同步：162 项中复制 9 项、保持不变 153 项。
- runner `native/` 同步后 162 项；`missing=0`、`extras=0`。
- 同步后与门禁后均复核 162/162 项源工作区与 runner SHA-256 一致，`mismatches=0`。
- 编译 target 与临时目录继续位于固定 runner：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target` 与 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`。
- scope SHA-256：`7E51842568EAE8732B88B9325D645C3842BF1E1363E8C92952372DA9D395EF6E`。

复制项：

- 产品文件 3 项：`native/src/gallery.rs`、`native/src/gallery/replay.rs`、`native/src/theme.rs`。
- 测试文件 6 项：`native/tests/contracts/columns.rs`、`native/tests/contracts/display.rs`、`native/tests/contracts/layout.rs`、`native/tests/contracts/mod.rs`、`native/tests/contracts/receipts.rs`、`native/tests/contracts/watermark.rs`。

证据：[prestate.json](group-rust-b9-20261227/prestate.json)、
[candidate-hashes-before.json](group-rust-b9-20261227/candidate-hashes-before.json)、
[candidate-hashes.json](group-rust-b9-20261227/candidate-hashes.json)、
[sync.json](group-rust-b9-20261227/sync.json)、
[candidate-hashes-after-gate.json](group-rust-b9-20261227/candidate-hashes-after-gate.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 161 项检查，超限 0 |
| 清单字节数一致性 | 162/162，一致 |
| 最大非豁免文件 | `native/tests/download.rs`，19,635 B |
| 首次 `native-l0` | 退出 0；162/162 行 `OK`；1,111 ms |
| release 编译后最终 `native-l0` | 退出 0；162/162 行 `OK`；1,097 ms |

首次调用 runner 内 `native-l0.exe` 时因带空格参数未正确引用而退出 1，修正引用后上述两次有效门禁均为 162/162。最终 `native-l0.exe` 为 1,549,824 B，SHA-256
`942D654C43B73160F44E532E2E0C3C602A76029DE53D26D3B5EBBD6038DB63DC`。

证据：[native-size.json](group-rust-b9-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b9-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b9-20261227/native-l0-final.json)、
[native-l0-final.stdout.log](group-rust-b9-20261227/logs/native-l0-final.stdout.log)、
[binaries.json](group-rust-b9-20261227/binaries.json)。

## Rust release 编译与全量测试

使用项目既有 Windows x64 GNU Rust `1.100.1`、离线 Cargo 缓存、Zig C 编译器、`llvm-dlltool`、`rust-lld` 和 4 个构建任务；命令工作目录均为 `D:\tmp\r275-l2-runner`。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；334,801 ms |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **615 项：609 通过 / 6 失败 / 0 ignored**；179,554 ms |
| `cargo test --release --locked --manifest-path native/Cargo.toml --test parity contracts::columns -- --nocapture` | 101 | 复跑：8 通过 / 2 失败 / 10 项 |
| `cargo test --release --locked --manifest-path native/Cargo.toml --test parity contracts::layout -- --nocapture` | 101 | 复跑：9 通过 / 4 失败 / 13 项 |

首次 release 编译未设置项目既有 GNU 工具链环境，依赖 `windows-sys` 因 Zig `dlltool` 参数失败；恢复项目既有 `CARGO_HOME`、`CC`、`AR`、`llvm-dlltool` 与 `rust-lld` 配置后，上述最终 release 编译退出 0。原始失败调用保留在 `rust-build-initial.*`，不作为候选编译结果。

全量测试包含 26 个测试汇总（含 0 项的 doc-test 汇总），615 条命名测试行均已执行。`parity` 套件为 **460 项：454 通过 / 6 失败**。

### B8 复验与 watermark

`contracts::watermark` 全部 **9/9** 通过。B8 原三项失败均通过：

- `contracts::watermark::a_third_batch_remains_visible_after_out_of_order_confirmations`
- `contracts::watermark::an_older_reader_finishing_last_cannot_move_the_watermark_backwards`
- `contracts::watermark::concurrent_acknowledgements_of_the_same_snapshot_are_idempotent`

### B9 新增 44 条契约

| 模块 | 结果 |
| --- | ---: |
| `contracts::watermark`（B9 新增 3） | 3/3 |
| `contracts::receipts` | 11/11 |
| `contracts::columns` | 8/10 |
| `contracts::layout` | 9/13 |
| `contracts::display` | 7/7 |
| 合计 | **38/44** |

失败用例：

- `contracts::columns::automatic_tracks_follow_the_viewport_across_breakpoints`：`tests\contracts\columns.rs:7` 报 `left: 6`、`right: 1`。
- `contracts::columns::resizing_back_to_a_narrow_window_reflows_the_existing_page`：`tests\contracts\columns.rs:7` 报 `left: 6`、`right: 2`。
- `contracts::layout::completed_row_fills_width_and_last_portrait_keeps_base_scale`：`tests\contracts\layout.rs:60` 报 `694 vs 226`。
- `contracts::layout::missing_dimensions_have_positive_equal_placeholders`：`tests\contracts\layout.rs:60` 报 `0 vs 248`。
- `contracts::layout::shortest_column_wins_and_equal_heights_choose_the_leftmost`：`tests\contracts\layout.rs:60` 报 `596 vs 198.66667`。
- `contracts::layout::tall_cover_stays_visible_while_following_cards_are_below_the_viewport`：`tests\desktop_fixture\mod.rs:12` 报 `missing textured mesh`。

`columns` 与 `layout` 模块串行复跑均稳定复现相同失败数，没有新增失败用例。`r275-lab.exe` 为 41,700,864 B，SHA-256
`47D74DE3AC92117AE3C0431A56B4B2FACB38019838ED8AC5C766C877A8A28838`。

证据：[rust-build.json](group-rust-b9-20261227/rust-build.json)、
[rust-build.stderr.log](group-rust-b9-20261227/logs/rust-build.stderr.log)、
[rust-test.json](group-rust-b9-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b9-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b9-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b9-20261227/rust-results.json)、
[rust-test-columns.json](group-rust-b9-20261227/rust-test-columns.json)、
[rust-test-layout.json](group-rust-b9-20261227/rust-test-layout.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`；SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B9 scope 中的产品或测试文件；门禁后源工作区与 runner 的 162 项哈希仍全部一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动。

边界证据：[prestate.json](group-rust-b9-20261227/prestate.json)、
[poststate.json](group-rust-b9-20261227/poststate.json)。

## 剩余事项

- **阻塞**：B9 新增 `contracts::columns` 2 条和 `contracts::layout` 4 条契约失败，纯 Rust 门禁未通过。
- B8 原三项 `contracts::watermark` 失败已解除；`watermark` 全模块 9/9 通过。
- 下一步应由 Astra Medium 根据原始日志定位并整改该组契约或其产品实现；整改后需重新派 Group 执行完整纯 Rust 门禁。
- 未完成产品验收、全量矩阵审计或发布，不得将本报告解释为发布结论。

## 最终判定

**FAIL**。关键数据：固定 runner 增量同步 162 项（复制 9、不变 153），runner 最终 162 项、extras/missing 均为 0、162/162 哈希一致；20,000 B 限制检查 161 项、超限 0、最大 19,635 B；`native-l0` 162/162；Rust release 编译退出 0；Rust 全量测试 615 项中 609 通过、6 失败、0 ignored；`parity` 454/460；B9 新增契约 38/44，失败集中于 `contracts::columns` 2 项与 `contracts::layout` 4 项；B8 原三项及 `watermark` 全部 9 项通过；生产库哈希与端口状态前后不变。
