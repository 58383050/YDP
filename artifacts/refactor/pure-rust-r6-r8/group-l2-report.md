# Group 独立 L2 门禁事实报告

2026-12-27 · Group（`group/group`） · HEAD `2090ed9aad4fdb7e9876a097899361ca4226c83f` + 当前未提交 R6–R8 工作区 · Node `v24.21.0` · `node:os.availableParallelism() = 14`

## 结论

**纯 Rust R6–R8 阶段 L2 门禁：PASS；保留全核 Node 原始结果 WARNING。**

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制（`fullCopyPerformedThisRun=false`）。
- 仅按 [scope.txt](scope.txt) 增量同步 101 个 `native/` 文件：`copied=80 / unchanged=21`；同步后 runner 的 `native/` 文件集合正好为清单 101 项，无额外文件、无缺失，源与 runner 101 个文件 SHA-256 一致。
- B02/B04/B07 的 `rule-table.md` 与 `fill.json` 共 6 个工作区输入及 runner 6 个副本均保持只读，门禁前后 SHA-256 未变。
- 16 项结构门禁全部退出 `0`；20 KB 扫描覆盖仓库 2,090 个文件（违规 0）与 native 101 个文件（违规 0，最大 19,593 B；`Cargo.lock` 为锁文件豁免）；`verify-readers` 为 `PASS ZERO-READER keys=2678`；隔离 `build` 退出 `0`（`15.64s`）。
- 全核全量 Node 未设置 `--test-concurrency` 上限：`4313 tests / 4308 pass / 4 fail / 1 skipped / 0 cancelled`，退出码 `1`。4 个失败全部来自计时、共享状态、定时器或解码器共享状态敏感文件。
- 仅对这 4 个失败文件逐文件串行隔离复跑：`4 files / 13 tests / 13 pass / 0 fail / 0 skipped / 0 cancelled`，无稳定失败。
- `cargo fmt --check`、release 构建、全量 Rust 测试与 `native-l0` 均退出 `0`；Rust 测试 **115/115**，0 失败、0 忽略。

## 固定隔离目录与只读输入

- 固定 runner：`D:\tmp\r275-l2-runner`；`initializedThisRun=false`、`reusedExistingDirectory=true`、`fullCopyPerformedThisRun=false`、`scopeOnly=true`。
- 同步记录：[sync.json](group-l2-evidence/sync.json)、[candidate-hashes.json](group-l2-evidence/candidate-hashes.json)、[prestate.json](group-l2-evidence/prestate.json)、[poststate.json](group-l2-evidence/poststate.json)。
- 隔离端口：`16511`；隔离数据目录：`artifacts/refactor/pure-rust-r6-r8/group-l2-evidence/node-data`；隔离构建物：`D:\tmp\r275-l2-runner\dist`；Rust target：`D:\tmp\r275-l2-runner\tmp\pure-rust-r6-r8-target`；Rust TEMP/TMP：`D:\tmp\r275-l2-runner\tmp\pure-rust-r6-r8-temp`。见 [isolation.json](group-l2-evidence/isolation.json)。
- runner 的 `src/desktop/gen/schemas/` 保留了上一轮构建产生的 4 个生成文件；它们不在本轮 scope，本轮未同步、未删除。`src/tests/tools` 中所有源侧文件均被 runner 覆盖且哈希一致，无源文件缺失或内容差异。

B02/B04/B07 只读输入（工作区与 runner 副本一致）：

| 输入 | 字节 | SHA-256 | 源/runner 只读 | 前后未变 |
| --- | ---: | --- | --- | --- |
| `artifacts/B02/rule-table.md` | 157404 | `161E6F362457C7346725F45B852E88022A63D7D92E9D3FC30411326FFADF05D8` | 是 / 是 | 是 |
| `artifacts/B02/fill.json` | 120907 | `E44C7500F9F259C262DCF172450B71FB529D34CA377E09A230BFC70B4A35CC1D` | 是 / 是 | 是 |
| `artifacts/B04/rule-table.md` | 885516 | `B27EEBC6FEB21D28D3BBE2E8B11DFE7C1036BEB73AC0455845078991D1E55249` | 是 / 是 | 是 |
| `artifacts/B04/fill.json` | 339192 | `9428FB96366391D95654EB5B35756082ED0A6F465297414F3FB87267DE1DA053` | 是 / 是 | 是 |
| `artifacts/B07/rule-table.md` | 44138 | `91CADB4EB9C4A41EF63D2521F66A9EA9C2575B49F6A20C3016AA0BDA6D4ED08B` | 是 / 是 | 是 |
| `artifacts/B07/fill.json` | 23314 | `E1008C1F31DBB8093FB1908E274F87C9856710F4364964058E52617ABD021384` | 是 / 是 | 是 |

原始记录见 [preloaded-rules.json](group-l2-evidence/preloaded-rules.json) 与 [preloaded-rules-after.json](group-l2-evidence/preloaded-rules-after.json)。

## 结构门禁

逐项退出码见 [structure-exits.tsv](group-l2-evidence/structure-exits.tsv)，机器结果见 [structure-results.json](group-l2-evidence/structure-results.json)。

| 检查 | 退出码 | 事实结果 |
| --- | ---: | --- |
| `git diff --check` / `git diff --cached --check` | `0 / 0` | 无空白错误 |
| `verify-batch-plan` | `0` | `PASS V1–V7` |
| `verify-schedule --effective --coverage` | `0` | 有效条款 2313 / 来源覆盖 1187 行 / 原始 1120/1120 / 历史后发 19/19 / 最新裁决 48 行 |
| `verify-readers` | `0` | `PASS ZERO-READER keys=2678` |
| `verify-decision-ledger` | `0` | `PASS DECISION-LEDGER（15 项）` |
| `scan-no-detail-shell` | `0` | `hits=0` |
| `preflight:jxl` | `0` | `JXL_DECODER_READY command=ffmpeg` |
| `gallery:check` | `0` | `gallery_dl 1.32.22` |
| 包检查 | `0` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102`；仅包结构检查，不代替业务测试 |
| `verify-batch-table B02 / B04 / B07` | `0 / 0 / 0` | 三批规则表均 PASS（B02 75 行、B04 315 行、B07 52 行） |
| 仓库 20 KB 扫描 | `0` | 检查 2,090 个文件，上限 20,000 B，违规 0 |
| native 20 KB 扫描 | `0` | 检查 101 个文件，违规 0；最大 `native/tests/download.rs` 19,593 B；`native/Cargo.lock` 104,558 B 为锁文件豁免 |
| `export-contract` | `0` | `modules=626 seq=421/30 missing=2 state=85`；工具报告缺失 seq `124,125` |
| 隔离 `npm.cmd run build` | `0` | `built in 15.64s`；仅 Sass/Vite 大分块警告 |

`verify-readers` 原始日志见 [verify-readers.log](group-l2-evidence/logs/verify-readers.log)，体积扫描见 [code-size.log](group-l2-evidence/logs/code-size.log) 与 [native-size.json](group-l2-evidence/native-size.json)，构建日志见 [build.log](group-l2-evidence/logs/build.log)。

## 全核全量 Node

执行命令未设置任何 `--test-concurrency` 上限：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 隔离端口：`16511`；数据目录：`artifacts/refactor/pure-rust-r6-r8/group-l2-evidence/node-data`
- `node:os.availableParallelism() = 14`
- 退出码：`1`
- 计数：`4313 tests / 4308 pass / 4 fail / 1 skipped / 0 cancelled / 0 todo`
- 耗时：外层 `357,992 ms`；Node runner `duration_ms=357884.9191`
- 原始日志：[node-test-full.log](group-l2-evidence/node-test-full.log)
- 机器结果：[node-test-exit.json](group-l2-evidence/node-test-exit.json)

全核下 4 个失败文件：

| 文件 | 全核失败事实 | 独立串行复跑 |
| --- | --- | --- |
| `tests/integration/b03/perf-step25-red.test.js` | `shortcut target to decoded first cover` 断言失败（23,189.6 ms） | `8/8` 通过 |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 启动登记增量轮期望 1 条，实际 `[]`（4,035.3 ms） | `1/1` 通过 |
| `tests/integration/backup/762-manual-export-excludes.test.js` | 严格相等断言 `0 !== 1`（4,880.5 ms） | `1/1` 通过 |
| `tests/integration/image/80-static-jxl-chain.test.js` | 截断图期望 502，实际 200（19,726.1 ms） | `3/3` 通过 |

唯一跳过项为既有 `504 real X cookie through encrypted storage and native worker`（未配置真实 X cookie），不计作通过。

串行复跑仅包含上述 4 个文件；每个文件使用独立数据目录与独立端口，命令为 `node --test --test-concurrency=1 <file>`。合计 `4 files / 13 tests / 13 pass / 0 fail / 0 skipped / 0 cancelled`（端口 `16341 / 16125 / 16567 / 16697`）。见 [serial-recheck/summary.json](group-l2-evidence/serial-recheck/summary.json)。

## Rust 门禁

工具链沿用项目既有 Windows x64 GNU Rust 1.100.1（`rustc 1.100.1 (20ddd0171 2026-11-25)`、`cargo 1.100.1 (3acc79c0c 2026-11-05)`）；Cargo 缓存复用既有只读缓存，target 与 TEMP/TMP 均归 runner 独占。

| 检查 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo fmt --manifest-path native/Cargo.toml -- --check` | `0` | 格式检查通过（1,113 ms） |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | `0` | release 构建通过（322,766 ms） |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | `0` | **115 tests / 115 pass / 0 fail / 0 ignored**（105,963 ms） |
| `native-l0.exe scope.txt`（精确参数复跑） | `0` | **101/101** 路径 OK（58 ms） |

Rust 测试结果见 [rust-test.stdout.log](group-l2-evidence/logs/rust-test.stdout.log) 与 [rust-results.json](group-l2-evidence/rust-results.json)；`native-l0` 复跑见 [native-l0-rerun.json](group-l2-evidence/native-l0-rerun.json) 与 [rust-native-l0-rerun.log](group-l2-evidence/logs/rust-native-l0-rerun.log)。

## 边界与残留检查

- 生产端口 `3001`：门禁前后均无监听；本轮未启动、停止或重启生产服务。
- `.data/r275.db`：门禁前后元数据未变；本轮未打开或写入生产库，Node 测试与 Rust 测试均使用隔离数据目录/临时目录。
- 源工作区 `dist`：门禁前后文件集合、大小与时间戳一致；构建只写入 runner `dist`。
- 隔离端口 `16511` 及 4 个串行复跑端口：门禁结束后监听数为 `0`。
- 源工作区 101 个候选文件、runner 101 个副本及 6 份规则表门禁前后哈希未变。
- 源工作区产品路径状态未变；Group 未修改 R6–R8 产品代码或测试。
- E2E：`none`。本轮请求范围为 native R6–R8 的 L2 门禁，未执行浏览器 E2E、L3 或发布候选验收。

边界原始记录见 [prestate.json](group-l2-evidence/prestate.json)、[poststate.json](group-l2-evidence/poststate.json) 与 [summary.json](group-l2-evidence/summary.json)。

## 执行说明

- 首次同步调用完成 80 个文件的增量复制后，因采集脚本要求 `src` 树逐文件完全相同而被 runner 既有的 4 个生成文件中止；该检查不是产品失败。脚本随后改为记录“源文件全部被 runner 覆盖、无缺失/无内容差异”，并保留 runner 既有生成文件，不删除、不同步范围外文件。校验调用 `copiedDuringVerificationInvocation=0`。
- 首次 `code-size` 调用因采集脚本错误地从 runner 读取未同步的 `scope.txt` 而返回 `ENOENT`；改为从源根只读读取清单、对 runner 文件测量体积后，完整复跑结构门禁 `16/16` 通过。
- 首次 `native-l0` 调用经 `Start-Process -ArgumentList` 启动时，scope 路径含空格被拆参并返回文件未找到；改用精确参数数组复跑后 `101/101` 通过。首次调用保留在 `rust-results.json`，不当作产品失败。

## 最终判定

**PASS（纯 Rust R6–R8 阶段 L2）**。固定 runner 复用与 scope-only 增量同步、只读规则输入、16 项结构门禁、20 KB 扫描、`verify-readers`、隔离构建、全核 Node 失败后的敏感文件串行复核（13/13）、Rust 格式/构建/测试（115/115）与 `native-l0`（101/101）均通过。全核 Node 原始退出码 `1` 保留为 WARNING；4 个失败文件在独立串行隔离复跑中全部通过，无稳定失败。该结论不替代 L3、整体验收或发布。
