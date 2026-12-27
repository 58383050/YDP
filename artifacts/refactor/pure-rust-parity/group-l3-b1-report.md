# Group L3 全量门禁事实报告（B1）

2026-12-27 · Group（`group/group`） · HEAD `ece8050d138dd064947734b706724ebc38dd54c0` + 当前未提交 pure-rust parity B1 工作区 · Node `v24.21.0`（`availableParallelism=14`） · Rust `1.100.1`

## 结论

**FAIL（用户指定的 B1 L3 全量门禁）。**

固定 runner、只读规则输入、16 项结构/构建门禁、20 KB、`verify-readers`、全核 Node 及敏感文件串行复核、`native-l0` 118/118、Rust release 编译均通过。阻断项是 Rust 全量测试：**151 项中 150 通过、1 失败**；新增 `parity` 契约 29 项中 28 通过、1 失败。失败用例在 `parity` 单线程复跑和该用例单独复跑中均再次失败，属于稳定失败：

```text
contracts::notices::active_similarity_is_important_and_unchecking_does_not_cancel_the_round
Error: "没有可见控件 重置勾选"
```

全核 Node 原始退出码为 1，但 6 个失败文件均为明确的计时、启动时序、共享端口或队列敏感用例；仅对这 6 个文件使用独立数据目录、独立端口和 `--test-concurrency=1` 复跑，结果为 **6 文件 / 16 项 / 16 通过**。因此 Node 全核退出 1 保留为 WARNING，不构成稳定失败。完整机器汇总见 [summary.json](group-l3-b1-20261227/summary.json)。

## 固定隔离目录与只读输入

- 固定复用 `D:\tmp\r275-l2-runner`；未新建时间戳 runner，未全量复制。
- 仅按 [scope-b1.txt](scope-b1.txt) 增量同步 118 项：`copied=8`、`unchanged=110`；同步后 runner `native/` 正好 118 项，`extras=0`、`missing=0`。
- 8 个复制项为 B1 新增的 `native/tests/parity.rs`、5 个 `contracts/*.rs`、`contracts/mod.rs` 和 `desktop_fixture/mod.rs`。
- 门禁结束后，源工作区 118 个 scope 文件、runner 118 个副本及 6 份规则输入哈希均未变化。
- 证据：[sync.json](group-l3-b1-20261227/sync.json)、[candidate-hashes-before.json](group-l3-b1-20261227/candidate-hashes-before.json)、[candidate-hashes.json](group-l3-b1-20261227/candidate-hashes.json)、[isolation.json](group-l3-b1-20261227/isolation.json)。

B02/B04/B07 规则输入在源工作区和 runner 中均为只读，源/runner 一致且门禁前后未变：

| 输入 | 字节 | SHA-256 |
| --- | ---: | --- |
| `artifacts/B02/rule-table.md` | 157404 | `161E6F362457C7346725F45B852E88022A63D7D92E9D3FC30411326FFADF05D8` |
| `artifacts/B02/fill.json` | 120907 | `E44C7500F9F259C262DCF172450B71FB529D34CA377E09A230BFC70B4A35CC1D` |
| `artifacts/B04/rule-table.md` | 885516 | `B27EEBC6FEB21D28D3BBE2E8B11DFE7C1036BEB73AC0455845078991D1E55249` |
| `artifacts/B04/fill.json` | 339192 | `9428FB96366391D95654EB5B35756082ED0A6F465297414F3FB87267DE1DA053` |
| `artifacts/B07/rule-table.md` | 44138 | `91CADB4EB9C4A41EF63D2521F66A9EA9C2575B49F6A20C3016AA0BDA6D4ED08B` |
| `artifacts/B07/fill.json` | 23314 | `E1008C1F31DBB8093FB1908E274F87C9856710F4364964058E52617ABD021384` |

原始记录：[preloaded-rules-before.json](group-l3-b1-20261227/preloaded-rules-before.json)、[preloaded-rules-after-sync.json](group-l3-b1-20261227/preloaded-rules-after-sync.json)。

## 结构、矩阵与构建门禁

16 项门禁全部退出 0，逐项结果见 [structure-exits.tsv](group-l3-b1-20261227/structure-exits.tsv) 和 [structure-results.json](group-l3-b1-20261227/structure-results.json)。

| 检查 | 结果 |
| --- | --- |
| `git diff --check` / `git diff --cached --check` | 均退出 0 |
| `verify-batch-plan` | 退出 0 |
| `verify-schedule --effective --coverage` | 退出 0；有效条款 2313、来源覆盖 1187 行、原始 1120/1120、历史后发 19/19 |
| `verify-readers` | 退出 0；`PASS ZERO-READER keys=2678` |
| `verify-decision-ledger` | 退出 0 |
| `scan-no-detail-shell` | 退出 0 |
| `preflight:jxl` / `gallery:check` | 均退出 0 |
| R275 包检查 | 退出 0 |
| B02 / B04 / B07 规则表校验 | 均退出 0 |
| 仓库 20 KB 扫描 | 检查 2090 个文件，违规 0 |
| native 20 KB 扫描 | 检查 118 个文件，违规 0；最大 `native/tests/download.rs` 19,593 B；`native/Cargo.lock` 按既有规则豁免 |
| `export-contract` | 退出 0；报告既有缺失 seq `124,125` |
| 隔离 `npm.cmd run build` | 退出 0；756 modules，`built in 15.46s`；仅既有 deprecation/chunk 警告 |

关键日志：[verify-readers.log](group-l3-b1-20261227/logs/verify-readers.log)、[code-size.log](group-l3-b1-20261227/logs/code-size.log)、[native-size.json](group-l3-b1-20261227/native-size.json)、[build.log](group-l3-b1-20261227/logs/build.log)。

## Node 全核全量测试与串行复核

最终全核命令未设置 `--test-concurrency` 上限，使用 Node 默认并发（`availableParallelism=14`）：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 隔离端口：`16327`
- 最终结果：退出码 `1`；`4313 tests / 4306 pass / 6 fail / 1 skipped / 0 cancelled / 0 todo`
- Node 汇总耗时：`374,348.7 ms`；外层耗时：`374,461 ms`
- 唯一跳过项为既有 `504 real X cookie through encrypted storage and native worker`（未配置真实 X cookie），未计作通过。

最终全核 6 个失败文件均使用独立数据目录、独立端口和 `--test-concurrency=1` 串行复跑：

| 文件 | 全核失败事实 | 串行复跑 |
| --- | --- | --- |
| `tests/integration/b03/perf-step25-red.test.js` | 启动至首图计时预算失败 | `8/8` 通过 |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 固定探针未读到启动登记 | `1/1` 通过 |
| `tests/integration/backup/762-manual-export-excludes.test.js` | 导出/快照计时断言失败 | `1/1` 通过 |
| `tests/integration/image/80-static-jxl-chain.test.js` | 并发负载下截断图返回 200 而非 502 | `3/3` 通过 |
| `tests/unit/crawl/631-rescan-queues.test.mjs` | 队列状态期望 `done`，实际 `running` | `1/1` 通过 |
| `tests/unit/perf/panel-and-notifications-read-perf.test.mjs` | 轮询性能守卫断言失败 | `2/2` 通过 |

串行复跑合计 `6 files / 16 tests / 16 pass / 0 fail / 0 skipped`，端口为 `16000 / 16097 / 16194 / 16291 / 16388 / 16485`。证据：[node-test-full.log](group-l3-b1-20261227/node-test-full.log)、[node-test-exit.json](group-l3-b1-20261227/node-test-exit.json)、[serial-recheck/summary.json](group-l3-b1-20261227/serial-recheck/summary.json)。

尝试 1 中，`tests/integration/identity/1098-yande-corroboration.test.mjs` 在默认并发下长期无进展；其子进程 PID `44280` 保持监听 `127.0.0.1:2415`，日志超过 6 分钟未更新，CPU 停在约 `2.14 s`。Group 保留尝试 1 日志后仅终止该测试子进程；Node 报告该文件耗时 `414,898.4 ms`，尝试 1 汇总为 `4310 tests / 4302 pass / 7 fail / 1 skipped`。该文件随后单独串行复跑 `10/10` 通过，并在全新隔离数据目录的最终全核中完成。证据：[node-test-attempt1-hang.json](group-l3-b1-20261227/node-test-attempt1-hang.json)、[node-test-exit-attempt1.json](group-l3-b1-20261227/node-test-exit-attempt1.json)、[serial-recheck-attempt1/summary.json](group-l3-b1-20261227/serial-recheck-attempt1/summary.json)。

## Rust 门禁

工具链为项目既有 Windows x64 GNU Rust `1.100.1`；target、临时目录和运行数据均位于固定 runner。

| 检查 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo fmt --manifest-path native/Cargo.toml -- --check` | 0 | 通过，1,144 ms |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过，25,267 ms；生成 `r275-lab.exe`（41,657,856 B，SHA-256 `8E3244CDE498C18158485FCE6E38260240FEAD466B7D50D42028F1FC7A0D33FF`） |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | 26 个测试套件；**150 passed / 1 failed / 0 ignored；151 项**；82,761 ms |
| `cargo test --release --locked --manifest-path native/Cargo.toml --test parity -- --test-threads=1 --nocapture` | 101 | `parity` 27 passed / 2 failed；30,428 ms |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope-b1.txt` | 0 | **118/118**，1,054 ms |

全量 Rust 测试的唯一失败为 `contracts::notices::active_similarity_is_important_and_unchecking_does_not_cancel_the_round`，错误为 `没有可见控件 重置勾选`；该用例在 `parity` 单线程复跑中再次失败，单独精确复跑仍退出 101，确认是稳定失败。

`parity` 单线程复跑还出现 `contracts::preview::download_uses_only_the_current_peer_and_its_rotation_and_can_be_stopped_after_restart` 失败（`没有可见控件 相似 #2`），但该用例单独精确复跑退出 0，属于套件内相互影响；它不作为稳定失败主因。

关键证据：[rust-results.json](group-l3-b1-20261227/rust-results.json)、[rust-test.stdout.log](group-l3-b1-20261227/logs/rust-test.stdout.log)、[rust-test.stderr.log](group-l3-b1-20261227/logs/rust-test.stderr.log)、[rust-test-serial.stdout.log](group-l3-b1-20261227/logs/rust-test-serial.stdout.log)、[rust-parity-notices-single.log](group-l3-b1-20261227/logs/rust-parity-notices-single.log)、[rust-parity-preview-single.log](group-l3-b1-20261227/logs/rust-parity-preview-single.log)、[native-l0-run.json](group-l3-b1-20261227/native-l0-run.json)。

## 隔离与生产边界

- 生产端口 `3001` 门禁前后均无监听；未启动、停止或重启生产服务。
- `.data/r275.db` 元数据前后一致：8,773,267,456 B，mtime `2026-12-26T08:08:23.138Z`；本轮未打开或写入生产库。
- 源工作区 `dist/` 前后 9 个文件的大小与时间戳一致；构建仅写入固定 runner。
- 主隔离端口 `16327`、串行端口、尝试 1 的端口 `2415` 及所有已检查隔离端口在门禁结束后均无监听。
- 源工作区 118 个 scope 文件、runner 118 个副本和 6 份规则输入门禁前后哈希未变。
- 本轮未执行浏览器 Playwright E2E、真实桌面 T+0/T+5/T+10/T+15 采样、逐像素视觉或发布操作；这些项目未计入通过。

边界原始记录：[prestate.json](group-l3-b1-20261227/prestate.json)、[poststate.json](group-l3-b1-20261227/poststate.json)。

## 最终判定

**FAIL**。固定隔离目录、只读规则输入、16 项结构/构建门禁、20 KB、`verify-readers`、隔离构建、Node 全核及敏感文件串行复核、`native-l0` 118/118 和 Rust release 编译均通过；但 Rust 全量测试为 `150/151`，新增 `parity` 契约中 `active_similarity_is_important_and_unchecking_does_not_cancel_the_round` 在单线程和精确单测中稳定失败，未满足全量 Rust 测试门禁。
