# Group 独立 L2 门禁事实报告

2026-12-26 · Group (`group/group`) · HEAD `33a3d6087a47de0413598c460f63b7dbce9b6198` + 未提交 R0–R2 工作区 · Node `v24.21.0` · `node:os.availableParallelism() = 14`

## 结论

**纯 Rust R0–R2 阶段 L2 门禁：PASS；保留全核 Node 原始结果 WARNING。**

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- 仅按 `scope.txt` 增量同步 17 个文件；同步后源工作区与 runner 的 17 个文件逐字节哈希一致。
- B02/B04/B07 的 `rule-table.md` 与 `fill.json` 共 6 个输入保持只读，门禁前后 SHA-256 未变。
- 结构门禁全部退出 `0`；20 KB 扫描 2,090 个 JS/Vue/样式等代码文件、0 违规；Rust L0 覆盖 17 个 `native/` 文件、0 违规；`verify-readers` 为 `PASS ZERO-READER keys=2678`；隔离 `build` 退出 `0`。
- 全核全量 Node 未设置并发上限：`4313 tests / 4307 pass / 5 fail / 1 skipped / 0 cancelled`，退出码 `1`。5 个失败文件均为全核下的计时、共享状态或端口敏感文件。
- 仅对这 5 个全核失败文件逐文件串行隔离复跑：`5 files / 17 tests / 17 pass / 0 fail / 0 skipped / 0 cancelled`，无稳定失败。
- `cargo fmt --check`、release 构建、全部 Rust 测试和 `native-l0` 均退出 `0`；Rust 测试 `10/10`，无失败、无忽略。

## 固定隔离目录与输入

- 固定 runner：`D:\tmp\r275-l2-runner`，复用已有目录，本轮 `fullCopyPerformedThisRun=false`。
- 同步范围：[scope.txt](scope.txt)，17 个路径。
- 增量同步结果：`checked=17 / copied=17 / unchanged=0 / runnerNativeFiles=17`。
- 源文件大小全部匹配 scope；源与 runner 的 17 个 SHA-256 全部一致，门禁结束时仍一致。见 [sync.json](group-l2-evidence/sync.json) 与 [candidate-hashes-after.json](group-l2-evidence/candidate-hashes-after.json)。
- 隔离端口：`15358`；隔离数据目录：`artifacts/refactor/pure-rust-r0-r2/group-l2-evidence/node-data`；隔离构建物：`D:\tmp\r275-l2-runner\dist`。见 [isolation.json](group-l2-evidence/isolation.json)。

B02/B04/B07 只读输入：

| 输入 | 字节 | SHA-256 | 只读 | 前后未变 |
| --- | ---: | --- | --- | --- |
| `artifacts/B02/rule-table.md` | 157404 | `161e6f362457c7346725f45b852e88022a63d7d92e9d3fc30411326ffadf05d8` | 是 | 是 |
| `artifacts/B02/fill.json` | 120907 | `e44c7500f9f259c262dcf172450b71fb529d34ca377e09a230bfc70b4a35cc1d` | 是 | 是 |
| `artifacts/B04/rule-table.md` | 885516 | `b27eebc6feb21d28d3bbe2e8b11dfe7c1036beb73ac0455845078991d1e55249` | 是 | 是 |
| `artifacts/B04/fill.json` | 339192 | `9428fb96366391d95654eb5b35756082ed0a6f465297414f3fb87267de1da053` | 是 | 是 |
| `artifacts/B07/rule-table.md` | 44138 | `91cadb4eb9c4a41ef63d2521f66a9ea9c2575b49f6a20c3016aa0bda6d4ed08b` | 是 | 是 |
| `artifacts/B07/fill.json` | 23314 | `e1008c1f31dbb8093fb1908e274f87c9856710f4364964058e52617abd021384` | 是 | 是 |

原始记录见 [preloaded-rules-before.json](group-l2-evidence/preloaded-rules-before.json) 与 [preloaded-rules-after.json](group-l2-evidence/preloaded-rules-after.json)。

## 结构、体积与构建门禁

逐项退出码见 [structure-results.json](group-l2-evidence/structure-results.json)。

| 检查 | 退出码 | 事实结果 |
| --- | ---: | --- |
| `git diff --check` / `git diff --cached --check` | `0 / 0` | 无空白错误；见 [diff-check.json](group-l2-evidence/diff-check.json) |
| `verify-batch-plan` | `0` | `PASS V1–V7` |
| `verify-schedule --effective --coverage` | `0` | 有效条款 2313、来源覆盖 1187 行、原始 1120/1120、历史后发 19/19 |
| `verify-readers` | `0` | `PASS ZERO-READER keys=2678` |
| `verify-decision-ledger` | `0` | `PASS DECISION-LEDGER（15 项）` |
| `scan-no-detail-shell` | `0` | `hits=0` |
| `preflight:jxl` | `0` | `JXL_DECODER_READY command=ffmpeg` |
| `gallery:check` | `0` | `gallery_dl 1.32.22` |
| 包检查 | `0` | `PASS_PACKAGE_CHECKS_ONLY`；仅包结构检查，不代替业务测试 |
| B02 / B04 / B07 规则表检查 | `0 / 0 / 0` | 三批表均 PASS |
| `export-contract` | `0` | `modules=626 seq=421/30 missing=2`，工具报告缺失 seq `124,125` |
| 代码文件 20 KB 扫描 | `0` | 检查 2,090 个文件，上限 20,000 B，违规 0；最大 19,974 B |
| Rust `native-l0` | `0` | 17 个 scope 路径全部 OK；16 个 Rust/配置/TSV 文件最大 10,289 B，违规 0；`Cargo.lock` 79,269 B 按依赖元数据豁免 |
| 隔离 `npm.cmd run build` | `0` | 外层耗时 17,386 ms；只有 Sass 弃用和 Vite 大分块警告 |

20 KB 的仓库工具扫描覆盖 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`；`.rs` 由 `native-l0` 的同一 20,000 B 阈值另行核验。见 [code-size.json](group-l2-evidence/code-size.json)、[native-size.json](group-l2-evidence/native-size.json) 与 [build-result.json](group-l2-evidence/build-result.json)。

## 全核全量 Node

正式命令未设置任何 `--test-concurrency` 上限：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 隔离端口：`15358`；数据目录：`artifacts/refactor/pure-rust-r0-r2/group-l2-evidence/node-data`
- `node:os.availableParallelism() = 14`
- 退出码：`1`
- 计数：`4313 tests / 4307 pass / 5 fail / 1 skipped / 0 cancelled / 0 todo`
- 耗时：外层 `395973 ms`；Node runner `duration_ms=395830.2239`
- 原始日志：[node-test-full.log](group-l2-evidence/node-test-full.log)
- 机器结果：[node-test-exit.json](group-l2-evidence/node-test-exit.json)

全核下 5 个失败文件：

| 文件 | 全核失败事实 | 独立串行复跑 |
| --- | --- | --- |
| `tests/integration/b03/146-probe-cadence.test.mjs` | `TypeError: fetch failed`，cause `bad port` | `4/4` 通过 |
| `tests/integration/b03/perf-step25-red.test.js` | `shortcut target to decoded first cover` 断言失败 | `8/8` 通过 |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 期望 1 条增量轮，实际 `[]` | `1/1` 通过 |
| `tests/integration/image/80-static-jxl-chain.test.js` | 截断图期望 502，实际 200 | `3/3` 通过 |
| `tests/unit/crawl/631-rescan-queues.test.mjs` | 期望 `done`，实际 `running` | `1/1` 通过 |

唯一跳过项为既有 `504 real X cookie through encrypted storage and native worker`（未配置真实 X cookie），不计作通过。

串行复跑仅包含上述 5 个文件；每个文件使用独立数据目录与独立端口，命令为 `node --test --test-concurrency=1 <file>`。合计 `5 files / 17 tests / 17 pass / 0 fail / 0 skipped / 0 cancelled`。见 [serial-recheck-summary.json](group-l2-evidence/serial-recheck-summary.json) 与 [logs](group-l2-evidence/logs/)。

## Rust 门禁

工具链沿用项目既有 Windows x64 GNU Rust 1.100.1 与 Zig CC/LLD 配置；Cargo 缓存复用既有只读缓存，target 归 runner 独占：`D:\tmp\r275-l2-runner\tmp\pure-rust-r0-r2-target`。

| 检查 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo fmt --manifest-path native/Cargo.toml -- --check` | `0` | 格式检查通过 |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | `0` | release 构建通过，149,746 ms |
| `cargo test --release --locked --manifest-path native/Cargo.toml -- --nocapture` | `0` | 10 tests / 10 pass / 0 fail / 0 ignored；`authorization 3`、`desktop 6`、`gate 1` |
| `native-l0.exe artifacts/refactor/pure-rust-r0-r2/scope.txt` | `0` | 17/17 路径 OK |

完整命令、耗时和逐测试结果见 [rust-results.json](group-l2-evidence/rust-results.json)。

## 边界与残留检查

- 生产端口 `3001`：门禁前后均无监听；未启动、停止或重启生产服务。
- `.data/r275.db`：门禁前后均为 `8,773,267,456` B，最后写入时间均为 `2026-12-26T08:08:23.1377492Z`；本轮未打开或写入生产库。
- 源工作区 `dist` 最后写入时间前后均为 `2026-12-26T08:15:01.4885144Z`；构建只写入 runner `dist`。
- 隔离端口 `15358` 门禁结束后无监听；runner 相关 Node 进程 0，Rust target 进程 0。
- 17 个候选源文件与 runner 文件哈希门禁前后均未变化。
- E2E：`none`。本轮只同步独立 `native/` 原型，不改变浏览器路由、Vue 组件或 E2E spec。
- 本轮未执行 L3、全量矩阵人工审计、真实桌面四轮采样或发布候选验收，不据此宣称整体验收或发布。

边界原始记录见 [boundary-before.json](group-l2-evidence/boundary-before.json) 与 [boundary-after.json](group-l2-evidence/boundary-after.json)。

## 执行说明

首次临时启动器曾把隔离环境的 `null` 删除标记误传为字符串 `"null"`，导致 `closing29` 探针挂起。该次无效运行已终止，修正为与仓库官方 runner 相同的环境删除语义后先做单文件冒烟，再重新执行结构、构建、全量 Node 和 Rust 门禁。`group-l2-evidence/serial-probe*` 属该无效尝试，不计入本报告任何计数。

## 最终判定

**PASS（纯 Rust R0–R2 阶段 L2）**。固定 runner 增量同步、只读规则输入、结构门禁、20 KB、`verify-readers`、隔离构建、全核 Node 失败后的敏感文件串行复核，以及 Rust 格式/构建/测试/L0 均完成；全核 Node 原始退出码 `1` 保留为 WARNING，5 个失败文件在独立串行复跑中全部通过，无稳定失败。该结论不替代 L3 或发布验收。
