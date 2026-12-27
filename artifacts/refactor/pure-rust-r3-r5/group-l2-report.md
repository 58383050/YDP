# Group 独立 L2 门禁事实报告

2026-12-26 · Group (`group/group`) · HEAD `7446f6f17cbc7df240ac45c51f1029fcfa223b61` + 未提交 R3–R5 工作区 · Node `v24.21.0` · `node:os.availableParallelism() = 14`

## 结论

**纯 Rust R3–R5 阶段 L2 门禁：PASS；保留全核 Node 原始结果 WARNING。**

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制（`fullCopyPerformedThisRun=false`）。
- 仅按 `scope.txt` 增量同步 47 个文件：`copied=41 / unchanged=6`；同步后源工作区与 runner 的 47 个文件逐字节 SHA-256 一致，门禁结束仍一致。
- B02/B04/B07 的 `rule-table.md` 与 `fill.json` 共 6 个工作区输入及 runner 6 个副本均保持只读，门禁前后 SHA-256 未变。
- 结构门禁 15 项全部退出 `0`：20 KB 扫描 2,090 个 JS/Vue/样式等代码文件，违规 0，最大 19,974 B；Rust 侧 46 个 Rust/配置/TSV 文件最大 14,844 B，违规 0（`Cargo.lock` 98,367 B 按依赖元数据豁免）；`verify-readers` 为 `PASS ZERO-READER keys=2678`；隔离 `build` 退出 `0`。
- 全核全量 Node 未设并发上限：`4313 tests / 4307 pass / 5 fail / 1 skipped / 0 cancelled`，退出码 `1`。5 个失败文件均为全核下的计时、共享状态或端口敏感文件。
- 仅对这 5 个全核失败文件逐文件串行隔离复跑：`5 files / 17 tests / 17 pass / 0 fail / 0 skipped / 0 cancelled`，无稳定失败。
- `cargo fmt --check`、release 构建、全量 Rust 测试与 `native-l0` 均退出 `0`；Rust 测试 **49/49**（11 个集成测试目标，0 失败、0 忽略）。

## 固定隔离目录与输入

- 固定 runner：`D:\tmp\r275-l2-runner`，复用既有目录，`fullCopyPerformedThisRun=false`。
- 同步范围：[scope.txt](scope.txt)，47 个路径（全部位于 `native/`）。
- 增量同步结果：`checked=47 / copied=41 / unchanged=6 / allSourceSizesMatchScope=true / allDestinationHashesMatchSource=true / runnerNativeFiles=47`。见 [sync.json](group-l2-evidence/sync.json)。
- 源与 runner 47 个文件 SHA-256 门禁前后均一致；源工作区 47 个文件门禁前后无变化。见 [candidate-hashes-before.json](group-l2-evidence/candidate-hashes-before.json) 与 [candidate-hashes-after.json](group-l2-evidence/candidate-hashes-after.json)。
- 隔离端口：`15358`；隔离数据目录：`artifacts/refactor/pure-rust-r3-r5/group-l2-evidence/node-data`；隔离构建物：`D:\tmp\r275-l2-runner\dist`；Rust target：`D:\tmp\r275-l2-runner\tmp\pure-rust-r3-r5-target`。见 [isolation.json](group-l2-evidence/isolation.json)。

> 说明：本轮开始时工作区 6 个规则表属性为 `Archive`（runner 副本为 `ReadOnly, Archive`）。门禁前已将工作区 6 个规则表置为 `ReadOnly`，并在 [preloaded-rules-before.json](group-l2-evidence/preloaded-rules-before.json) 记录 `attributesBefore=Archive / readOnly=true`；门禁前后 6 个工作区文件与 6 个 runner 副本 SHA-256 全部未变（[preloaded-rules-after.json](group-l2-evidence/preloaded-rules-after.json)）。

B02/B04/B07 只读输入（工作区与 runner 副本一致）：

| 输入 | 字节 | SHA-256 | 只读 | 前后未变 |
| --- | ---: | --- | --- | --- |
| `artifacts/B02/rule-table.md` | 157404 | `161e6f362457c7346725f45b852e88022a63d7d92e9d3fc30411326ffadf05d8` | 是 | 是 |
| `artifacts/B02/fill.json` | 120907 | `e44c7500f9f259c262dcf172450b71fb529d34ca377e09a230bfc70b4a35cc1d` | 是 | 是 |
| `artifacts/B04/rule-table.md` | 885516 | `b27eebc6feb21d28d3bbe2e8b11dfe7c1036beb73ac0455845078991d1e55249` | 是 | 是 |
| `artifacts/B04/fill.json` | 339192 | `9428fb96366391d95654eb5b35756082ed0a6f465297414f3fb87267de1da053` | 是 | 是 |
| `artifacts/B07/rule-table.md` | 44138 | `91cadb4eb9c4a41ef63d2521f66a9ea9c2575b49f6a20c3016aa0bda6d4ed08b` | 是 | 是 |
| `artifacts/B07/fill.json` | 23314 | `e1008c1f31dbb8093fb1908e274f87c9856710f4364964058e52617abd021384` | 是 | 是 |

## 结构、体积与构建门禁

逐项退出码见 [structure-results.json](group-l2-evidence/structure-results.json)（15 项全部 `0`）；`native-l0` 与隔离 `build` 另列于表末。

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
| 包检查 | `0` | `PASS_PACKAGE_CHECKS_ONLY`（仅包结构检查，不代替业务测试） |
| `verify-batch-table B02 / B04 / B07` | `0 / 0 / 0` | 三批规则表均 PASS（B02 75 行、B04 315 行、B07 52 行） |
| `export-contract` | `0` | `modules=626 seq=421/30 missing=2`，工具报告缺失 seq `124,125` |
| `validate.mjs l0`（47 个 scope 路径） | `0` | `PASS L0`；该扫描只计入 0 个 JS 类文件 |
| 仓库代码 20 KB 扫描 | `0` | 检查 2,090 个文件，上限 20,000 B，违规 0；最大 19,974 B（`tests/integration/cover/750-reopen-artist-recovery.test.js`） |
| Rust 文件 20 KB 扫描 | `0` | 46 个 Rust/配置/TSV 文件，违规 0；最大 14,844 B（`native/tests/crawl.rs`）；`Cargo.lock` 98,367 B 为依赖元数据豁免 |
| `native-l0.exe scope.txt` | `0` | 47/47 路径 OK（见执行说明） |
| 隔离 `npm.cmd run build` | `0` | 外层耗时 17,294 ms；仅 Sass 弃用警告与 Vite 大分块警告 |

20 KB 仓库扫描覆盖 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`，扫描起点为 `src/`、`tests/`、`tools/`、`playwright.config.js`、`vite.config.js`（与 `tools/lib/validation-runner.mjs` 的 `scanCodeSizes` 一致）；`.rs` 由 `native-l0` 的同值 20,000 B 阈值另行核验。见 [code-size.json](group-l2-evidence/code-size.json)、[native-size.json](group-l2-evidence/native-size.json)、[build-result.json](group-l2-evidence/build-result.json)、[build-hashes.txt](group-l2-evidence/build-hashes.txt)。

## 全核全量 Node

正式命令未设置任何 `--test-concurrency` 上限：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 隔离端口：`15358`；数据目录：`artifacts/refactor/pure-rust-r3-r5/group-l2-evidence/node-data`
- `node:os.availableParallelism() = 14`；全核运行期间观察到 41 个并发 Node 进程
- 退出码：`1`
- 计数：`4313 tests / 4307 pass / 5 fail / 1 skipped / 0 cancelled / 0 todo`
- 耗时：外层 `457,796 ms`；Node runner `duration_ms=457680.2264`
- 原始日志：[node-test-full.log](group-l2-evidence/node-test-full.log)
- 机器结果：[node-test-exit.json](group-l2-evidence/node-test-exit.json)

全核下 5 个失败文件：

| 文件 | 全核失败事实 | 独立串行复跑 |
| --- | --- | --- |
| `tests/integration/b03/perf-step25-red.test.js` | `shortcut target to decoded first cover` 断言失败（17,366.6 ms） | `8/8` 通过 |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 期望 1 条增量轮，实际 `[]`（3,821.7 ms） | `1/1` 通过 |
| `tests/integration/image/80-static-jxl-chain.test.js` | 截断图期望 502，实际 200（34,950.0 ms） | `3/3` 通过 |
| `tests/integration/platform/239-clash-probe-kernel.test.mjs` | 期望 `['2.2.2.2','3.3.3.3']`，实际 `[]`（955.3 ms） | `3/3` 通过 |
| `tests/unit/perf/panel-and-notifications-read-perf.test.mjs` | 5 次 unchanged `failures()` 轮询 239.0 ms（期望 < 60 ms） | `2/2` 通过 |

唯一跳过项为既有 `504 real X cookie through encrypted storage and native worker`（`# SKIP`，未配置真实 X cookie），不计作通过。

串行复跑仅包含上述 5 个文件；每个文件使用独立数据目录与独立端口，命令为 `node --test --test-concurrency=1 <file>`。合计 `5 files / 17 tests / 17 pass / 0 fail / 0 skipped / 0 cancelled`（端口 `15410 / 15448 / 15312 / 15253 / 15449`）。见 [serial-recheck-summary.json](group-l2-evidence/serial-recheck-summary.json) 与 [logs](group-l2-evidence/logs/) 下 `serial-recheck-*.log`。

## Rust 门禁

工具链沿用项目既有 Windows x64 GNU Rust 1.100.1 与 Zig CC/LLD 配置（`rustc 1.100.1 (20ddd0171 2026-11-25)`、`cargo 1.100.1 (3acc79c0c 2026-11-05)`）；Cargo 缓存复用既有只读缓存，target 归 runner 独占：`D:\tmp\r275-l2-runner\tmp\pure-rust-r3-r5-target`。

| 检查 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo fmt --manifest-path native/Cargo.toml -- --check` | `0` | 格式检查通过（1,178 ms） |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | `0` | release 构建通过（220,162 ms） |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | `0` | **49 tests / 49 pass / 0 fail / 0 ignored**（48,536 ms） |
| `native-l0.exe artifacts/refactor/pure-rust-r3-r5/scope.txt` | `0` | 47/47 路径 OK（138 ms，复跑） |

Rust 测试按集成目标：`authorization 3`、`combined 2`、`crawl 10`、`desktop 6`、`gate 1`、`latency 1`、`login 3`、`matrix 9`、`projection 3`、`scale 1`、`storage 10`，合计 49。完整命令、耗时与日志见 [rust-results.json](group-l2-evidence/rust-results.json)。

## 边界与残留检查

- 生产端口 `3001`：门禁前后均无监听；未启动、停止或重启生产服务。
- `.data/r275.db`：门禁前后均 `8,773,267,456` B，最后写入时间均 `2026-12-26T08:08:23.1377492Z`；本轮未打开或写入生产库。
- 源工作区 `dist`：门禁前后均 9 个文件，最后写入时间均 `2026-12-26T08:15:45.2953696Z`；构建只写入 runner `dist`。
- 隔离端口 `15358`：门禁前后均无监听；门禁结束 runner 相关 Node/Cargo/Rust 进程 0。
- 47 个候选源文件与 runner 副本哈希门禁前后均未变化。
- B02/B04/B07 规则表 12 个文件（工作区 + runner）只读且 SHA-256 未变。
- E2E：`none`。本轮只同步 `native/` 原型，不改浏览器路由、Vue 组件或 E2E spec。

边界原始记录见 [boundary-before.json](group-l2-evidence/boundary-before.json) 与 [boundary-after.json](group-l2-evidence/boundary-after.json)。

## 执行说明

- `native-l0` 首次经 `Start-Process -ArgumentList` 启动时因 scope 路径含空格（`program files`）未加引号而被拆开，进程返回 `NotFound`；改用 PowerShell 调用运算符后复跑通过 47/47。失败尝试保留在 `rust-results.json` 的 `rust-native-l0`（带 `note`），复跑记录为 `rust-native-l0-rerun`，日志见 `logs/rust-native-l0-rerun.log`。
- Node 全量测试环境复用 `tools/lib/validation-runner.mjs` 的 `buildIsolatedEnv`，并对 `null` 值按键删除（不传字符串 `"null"`），与仓库官方 runner 的隔离删除语义一致。
- 本报告只覆盖本轮 L2 机械门禁与隔离测试事实，不替代 L3、全量矩阵人工审计或发布候选验收；Astra 报告中的产品级缺口与性能结论未在本轮重新解释。

## 最终判定

**PASS（纯 Rust R3–R5 阶段 L2）。** 固定 runner 增量同步、只读规则输入、结构门禁、20 KB 扫描、`verify-readers`、隔离构建、全核 Node 失败后的敏感文件串行复核，以及 Rust 格式/构建/测试（49/49）/L0 均已完成；全核 Node 原始退出码 `1` 保留为 WARNING，5 个失败文件在独立串行复跑中全部通过（17/17），无稳定失败。该结论不替代 L3 或发布验收。
