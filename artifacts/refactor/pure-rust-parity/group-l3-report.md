# Group L3 全量门禁事实报告

2026-12-27 · Group（`group/group`） · HEAD `ece8050d138dd064947734b706724ebc38dd54c0` + 当前未提交 pure-rust parity 工作区 · Node `v24.21.0`（`availableParallelism=14`） · Rust `1.100.1`

## 结论

**FAIL（本轮用户指定的 L3 全量门禁）。**

固定隔离目录复用、scope-only 增量同步、只读规则输入、16 项结构/构建门禁、20 KB 扫描、`verify-readers`、隔离 `build`、`native-l0` 110/110、Node 全核全量运行及两个失败文件的串行复核均完成。**失败根因是 `native` release 构建与 `cargo test --release` 均因源码编译错误退出 101，且未生成 `r275-lab.exe`；因此 Rust 全量测试未能执行。** 该结论不构成验收、替换入口或发布依据。

## 固定隔离目录与只读输入

- runner：`D:\tmp\r275-l2-runner`；本轮复用既有目录，未新建时间戳 runner，未全量复制。
- 仅按 `artifacts/refactor/pure-rust-parity/scope.txt` 同步 110 个 `native/` 路径：`copied=29`（22 个修改、7 个新增）、`unchanged=81`；runner native 从 103 个文件增至 110 个文件，`extras=0`、`missing=0`。
- `src` / `tests` / `tools` 无源文件缺失或内容差异；runner `src/desktop/gen/schemas/` 保留既有 4 个生成文件，本轮未同步或删除。同步与哈希证据见 [sync.json](group-l3-20261227/sync.json) 和 [candidate-hashes.json](group-l3-20261227/candidate-hashes.json)。
- B02/B04/B07 的六份规则输入在源工作区与 runner 中均为只读，门禁前后 SHA-256 未变且源/runner 一致：

| 输入 | 字节 | SHA-256 | 源/runner 只读 | 前后未变 |
| --- | ---: | --- | --- | --- |
| `artifacts/B02/rule-table.md` | 157404 | `161E6F362457C7346725F45B852E88022A63D7D92E9D3FC30411326FFADF05D8` | 是 / 是 | 是 |
| `artifacts/B02/fill.json` | 120907 | `E44C7500F9F259C262DCF172450B71FB529D34CA377E09A230BFC70B4A35CC1D` | 是 / 是 | 是 |
| `artifacts/B04/rule-table.md` | 885516 | `B27EEBC6FEB21D28D3BBE2E8B11DFE7C1036BEB73AC0455845078991D1E55249` | 是 / 是 | 是 |
| `artifacts/B04/fill.json` | 339192 | `9428FB96366391D95654EB5B35756082ED0A6F465297414F3FB87267DE1DA053` | 是 / 是 | 是 |
| `artifacts/B07/rule-table.md` | 44138 | `91CADB4EB9C4A41EF63D2521F66A9EA9C2575B49F6A20C3016AA0BDA6D4ED08B` | 是 / 是 | 是 |
| `artifacts/B07/fill.json` | 23314 | `E1008C1F31DBB8093FB1908E274F87C9856710F4364964058E52617ABD021384` | 是 / 是 | 是 |

原始记录见 [preloaded-rules.json](group-l3-20261227/preloaded-rules.json) 与 [preloaded-rules-after.json](group-l3-20261227/preloaded-rules-after.json)。

## 结构、构建与静态门禁

逐项退出码见 [structure-exits.tsv](group-l3-20261227/structure-exits.tsv)，机器结果见 [structure-results.json](group-l3-20261227/structure-results.json)。16 项全部退出 0：

- `git diff --check`、`git diff --cached --check`：0 / 0。
- `verify-batch-plan`、`verify-schedule --effective --coverage`、`verify-decision-ledger`、`scan-no-detail-shell`、`preflight:jxl`、`gallery:check`、包检查、B02/B04/B07 规则表校验：全部 0。
- 全仓 20 KB 扫描：检查 2,090 个文件，上限 20,000 B，违规 0；native 扫描 110 个文件，违规 0，最大非豁免文件 `native/tests/download.rs` 为 19,593 B，`native/Cargo.lock`（104,558 B）按门禁规则豁免。原始记录见 [code-size.log](group-l3-20261227/logs/code-size.log) 与 [native-size.json](group-l3-20261227/native-size.json)。
- `verify-readers`：退出 0，`PASS ZERO-READER keys=2678`；见 [verify-readers.log](group-l3-20261227/logs/verify-readers.log)。
- 隔离 `npm.cmd run build`：退出 0，`built in 19.79s`；只有 Vite 大分块警告；见 [build.log](group-l3-20261227/logs/build.log)。
- `export-contract`：退出 0；报告既有缺失 seq `124,125`，本轮未扩大范围处理。

## Node 全核全量测试

命令未设置 `--test-concurrency` 上限，实际为 Node 默认并发（`availableParallelism=14`）：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

工作目录 `D:\tmp\r275-l2-runner`；隔离端口 `16327`；数据目录 `artifacts/refactor/pure-rust-parity/group-l3-20261227/node-data`。

| 项目 | 结果 |
| --- | --- |
| 退出码 | 1 |
| 测试数 | 4,313 |
| 通过 | 4,310 |
| 失败 | 2 |
| 跳过 | 1 |
| 取消 | 0 |
| todo | 0 |
| Node 汇总耗时 | 372,477.5113 ms |
| 外层耗时 | 372,583 ms |

失败文件：

1. `tests/integration/b12/862-no-daily-global-round.test.mjs`：启动登记增量轮期望 1 条，实际 `[]`。
2. `tests/integration/image/80-static-jxl-chain.test.js`：截断图期望 502，实际 200。

仅对上述两个失败文件逐文件串行隔离复跑（独立数据目录、独立端口，`--test-concurrency=1`）：`2 files / 4 tests / 4 pass / 0 fail / 0 skipped / 0 cancelled`。全核失败因此作为并发/共享状态敏感 WARNING 保留，不作为稳定失败结论。

唯一跳过项为 `504 real X cookie through encrypted storage and native worker`，原因未配置真实 X cookie，不计作通过。原始日志见 [node-test-full.log](group-l3-20261227/node-test-full.log)，机器记录见 [node-test-exit.json](group-l3-20261227/node-test-exit.json) 与 [serial-recheck/summary.json](group-l3-20261227/serial-recheck/summary.json)。

## Rust 门禁

工具链沿用项目既有 Windows x64 GNU Rust 1.100.1，target 与 TEMP/TMP 均在固定 runner 下：

| 检查 | 退出码 | 事实 |
| --- | ---: | --- |
| `cargo fmt --manifest-path native/Cargo.toml -- --check` | 0 | 通过，1,129 ms |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 101 | 编译 `r275-lab` 失败，321,989 ms；未生成 `r275-lab.exe` |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | 因同一编译错误未进入测试执行，10,212 ms；`0` 条测试结果 |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bin native-l0` | 0 | 单独构建 `native-l0.exe` 成功，2,071 ms |
| `native-l0.exe artifacts/refactor/pure-rust-parity/scope.txt` | 0 | **110/110** 路径 OK，1,467 ms |

release 构建的首个错误及其上下文（完整日志见 [rust-build.stderr.log](group-l3-20261227/logs/rust-build.stderr.log)）：

```text
error[E0277]: the trait bound `usize: FromSql` is not satisfied
   --> src\sample\new_site.rs:31:26
 31 |                 count: r.get(1)?,

error[E0609]: no field `line_scroll_speed` on type `eframe::egui::input_state::InputOptions`
   --> src\theme.rs:182:41
182 |     ctx.options_mut(|o| o.input_options.line_scroll_speed = 100.);

error: could not compile `r275-lab` (bin "r275-lab") due to 2 previous errors
```

`cargo test --release` 复现同样的两条错误（见 [rust-test.stderr.log](group-l3-20261227/logs/rust-test.stderr.log)），因此本轮没有可报告的 Rust 测试通过数，也没有 `r275-lab.exe` 产物。Rust 原始结果见 [rust-results.json](group-l3-20261227/rust-results.json)、[rust-followup-results.json](group-l3-20261227/rust-followup-results.json) 和 [native-l0-run.json](group-l3-20261227/native-l0-run.json)。

## 隔离与生产边界

- 生产端口 3001：门禁前后均无监听；未启动、停止或重启生产服务。
- `.data/r275.db`：门禁前后元数据一致（8,773,267,456 B，mtime `2026-12-26T08:08:23.138Z`）；本轮未打开或写入生产库。
- 源工作区 `dist`：门禁前后 9 个文件的大小与时间戳一致；构建只写入 runner `dist`。
- 隔离端口 `16327`、串行复跑端口 `16629` / `16188` 在门禁结束后均无监听。
- 源工作区 110 个 scope 文件、runner 110 个副本及 6 份规则输入门禁前后哈希未变；产品路径状态未变。
- 本轮未执行浏览器 Playwright E2E、真实桌面 T+0/T+5/T+10/T+15 采样、逐像素验收或发布操作。

边界原始记录见 [prestate.json](group-l3-20261227/prestate.json)、[poststate.json](group-l3-20261227/poststate.json) 与 [summary.json](group-l3-20261227/summary.json)。

## 最终判定与下一步

**FAIL**：结构、构建、20 KB、`verify-readers`、Node 全核及串行复核、`native-l0` 均达到本轮门禁要求，但 `r275-lab.exe` release 构建失败且 Rust 全量测试无法执行。保留两条编译错误和未生成的 release 产物作为首条失败证据。

下一步由 Astra 在授权范围内修复 `native/src/sample/new_site.rs:31` 与 `native/src/theme.rs:182` 的编译错误，重新生成 release `r275-lab.exe` 后重新执行本报告的 Rust 构建/测试门禁及整体 L3 门禁。本轮未修改产品代码、未暂存、未提交、未发布。
