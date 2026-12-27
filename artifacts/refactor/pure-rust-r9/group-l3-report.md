# Group R9 L3 全量门禁事实报告

2026-12-27 · Group（`group/group`） · HEAD `71498f95af2eba3c5e44d012d2311c6e53b9ec9c` + 当前未提交 R9 工作区 · Node `v24.21.0`（`availableParallelism=14`） · Rust `1.100.1`

## 结论

**PASS（本轮用户列明的 R9 L3 门禁）。保留全核 Node 原始退出码 1 的 WARNING。**

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。仅按 `scope.txt` 增量同步 103 个 `native/` 文件：`copied=15 / unchanged=88`，runner native 同步后正好 103 项，无额外文件、无缺失。
- B02/B04/B07 的 `rule-table.md` 与 `fill.json` 共 6 份源/runner 输入均保持只读，门禁前后 SHA-256 未变。
- 16 项结构/构建门禁全部退出 0；全仓 2,090 个文件与 native 103 个文件均无 20 KB 违规；`verify-readers` 通过；隔离 `build` 退出 0（14.63s）。
- 全核全量 Node 未设置任何 `--test-concurrency` 上限：`4313 tests / 4307 pass / 5 fail / 1 skipped / 0 cancelled`，退出码 1。5 个失败文件均为计时、网络探测、队列调度或解码器共享状态敏感文件；仅对这 5 个文件逐文件串行隔离复跑：`5 files / 10 tests / 10 pass / 0 fail`。
- `native-l0` 为 **103/103**；Rust 全量测试为 **116 passed / 0 failed / 0 ignored**。
- 生产端口 3001 门禁前后均无监听；`.data/r275.db` 元数据未变；源工作区 `dist` 未变；隔离端口全部关闭；未启动或重启生产服务，未打开或写入生产库。

本次结论覆盖本轮明确列出的 R9 L3 门禁。未执行浏览器 Playwright E2E 与真实桌面 T+0/T+5/T+10/T+15 采样，不据此声明整页视觉、真实桌面性能或发布验收通过。

## 固定隔离目录与只读输入

- runner：`D:\tmp\r275-l2-runner`；`initializedThisRun=false`、`reusedExistingDirectory=true`、`fullCopyPerformedThisRun=false`、`scopeOnly=true`。
- 同步前 runner native 为 101 项；本轮复制 15 项（13 个修改、2 个新增），其余 88 项哈希一致；同步后 103 项，`extras=0`、`missing=0`。
- `src/tests/tools` 三棵树均无源文件缺失、无内容差异。runner `src/desktop/gen/schemas/` 保留既有 4 个生成文件，本轮未同步、未删除。
- 同步与哈希证据：[sync.json](group-l3-20261227/sync.json)、[candidate-hashes.json](group-l3-20261227/candidate-hashes.json)、[prestate.json](group-l3-20261227/prestate.json)、[poststate.json](group-l3-20261227/poststate.json)、[isolation.json](group-l3-20261227/isolation.json)。

B02/B04/B07 只读输入（工作区与 runner 副本一致）：

| 输入 | 字节 | SHA-256 | 源/runner 只读 | 前后未变 |
| --- | ---: | --- | --- | --- |
| `artifacts/B02/rule-table.md` | 157404 | `161E6F362457C7346725F45B852E88022A63D7D92E9D3FC30411326FFADF05D8` | 是 / 是 | 是 |
| `artifacts/B02/fill.json` | 120907 | `E44C7500F9F259C262DCF172450B71FB529D34CA377E09A230BFC70B4A35CC1D` | 是 / 是 | 是 |
| `artifacts/B04/rule-table.md` | 885516 | `B27EEBC6FEB21D28D3BBE2E8B11DFE7C1036BEB73AC0455845078991D1E55249` | 是 / 是 | 是 |
| `artifacts/B04/fill.json` | 339192 | `9428FB96366391D95654EB5B35756082ED0A6F465297414F3FB87267DE1DA053` | 是 / 是 | 是 |
| `artifacts/B07/rule-table.md` | 44138 | `91CADB4EB9C4A41EF63D2521F66A9EA9C2575B49F6A20C3016AA0BDA6D4ED08B` | 是 / 是 | 是 |
| `artifacts/B07/fill.json` | 23314 | `E1008C1F31DBB8093FB1908E274F87C9856710F4364964058E52617ABD021384` | 是 / 是 | 是 |

原始记录：[preloaded-rules.json](group-l3-20261227/preloaded-rules.json)、[preloaded-rules-after.json](group-l3-20261227/preloaded-rules-after.json)。

## 结构、矩阵与构建门禁

逐项退出码见 [structure-exits.tsv](group-l3-20261227/structure-exits.tsv)，机器结果见 [structure-results.json](group-l3-20261227/structure-results.json)。

| 检查 | 退出码 | 事实结果 |
| --- | ---: | --- |
| `git diff --check` / `git diff --cached --check` | 0 / 0 | 无空白错误 |
| `verify-batch-plan` | 0 | `PASS V1–V7` |
| `verify-schedule --effective --coverage` | 0 | 有效条款 2313 / 来源覆盖 1187 行 / 原始 1120/1120 / 历史后发 19/19 / 最新裁决 48 行；结构校验，不代替语义审核 |
| `verify-readers` | 0 | `PASS ZERO-READER keys=2678` |
| `verify-decision-ledger` | 0 | `PASS DECISION-LEDGER（15 项）` |
| `scan-no-detail-shell` | 0 | `hits=0` |
| `preflight:jxl` | 0 | `JXL_DECODER_READY command=ffmpeg` |
| `gallery:check` | 0 | `gallery_dl 1.32.22` |
| 包检查 | 0 | `PASS_PACKAGE_CHECKS_ONLY`，`files=102`；仅包结构检查，不代替业务测试 |
| `verify-batch-table B02 / B04 / B07` | 0 / 0 / 0 | 三批规则表均 PASS：B02 75 行、B04 315 行、B07 52 行 |
| 仓库 20 KB 扫描 | 0 | 检查 2,090 个文件，上限 20,000 B，违规 0 |
| native 20 KB 扫描 | 0 | 检查 103 个文件，违规 0；最大 `native/tests/download.rs` 19,593 B；`native/Cargo.lock` 104,558 B 为锁文件豁免 |
| `export-contract` | 0 | `modules=626 seq=421/30 missing=2 state=85`；报告既有缺失 seq `124,125` |
| 隔离 `npm.cmd run build` | 0 | `built in 14.63s`；仅有 Vite 大分块警告 |

关键原始日志：[verify-readers.log](group-l3-20261227/logs/verify-readers.log)、[code-size.log](group-l3-20261227/logs/code-size.log)、[native-size.json](group-l3-20261227/native-size.json)、[build.log](group-l3-20261227/logs/build.log)。

## 全核全量 Node 与串行复核

执行命令未设置任何 `--test-concurrency` 上限：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 并发：`node-default`；`node:os.availableParallelism() = 14`
- 隔离端口：`16478`；数据目录：`artifacts/refactor/pure-rust-r9/group-l3-20261227/node-data`
- 最终完整运行：退出码 1；`4313 tests / 4307 pass / 5 fail / 1 skipped / 0 cancelled / 0 todo`
- 耗时：外层 `328,623 ms`；Node runner `duration_ms=328514.2125`
- 原始日志：[node-test-full.log](group-l3-20261227/node-test-full.log)；机器记录：[node-test-exit.json](group-l3-20261227/node-test-exit.json)

首轮全核运行在 `tests/integration/identity/1098-startup-pixiv-authorization.test.mjs` 子进程挂起超过 10 分钟（CPU 不再变化、仍占用监听端口）。保留该次挂起日志后终止该测试子进程；该文件独立串行复跑为 `4/4` 通过。随后使用全新 `node-data` 完成上表最终全核运行。首轮证据：[node-test-full-attempt1.log](group-l3-20261227/node-test-full-attempt1.log)、[node-test-exit-attempt1.json](group-l3-20261227/node-test-exit-attempt1.json)、[node-test-attempt1-hang.json](group-l3-20261227/node-test-attempt1-hang.json)。

最终全核 5 个失败文件及串行复跑事实：

| 文件 | 全核失败事实 | 独立串行复跑 |
| --- | --- | --- |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 启动登记增量轮期望 1 条，实际 `[]` | `1/1` 通过 |
| `tests/integration/image/80-static-jxl-chain.test.js` | 截断图期望 502，实际 200 | `3/3` 通过 |
| `tests/integration/platform/239-clash-probe-kernel.test.mjs` | provider 解析期望 `2.2.2.2/3.3.3.3`，实际 `[]` | `3/3` 通过 |
| `tests/unit/b12/878-login-fault-vs-network.test.mjs` | 不可达响应期望 `connection/status 0`，实际 404 | `2/2` 通过 |
| `tests/unit/crawl/631-rescan-queues.test.mjs` | 队列状态期望 `done`，实际 `running` | `1/1` 通过 |

串行复跑仅包含上述 5 个文件，每个文件使用独立数据目录与独立端口，命令为 `node --test --test-concurrency=1 <file>`。合计 `5 files / 10 tests / 10 pass / 0 fail / 0 skipped / 0 cancelled`（端口 `16226 / 16016 / 16041 / 16425 / 16485`）。见 [serial-files.json](group-l3-20261227/serial-files.json) 与 [serial-recheck/summary.json](group-l3-20261227/serial-recheck/summary.json)。

唯一跳过项为既有 `504 real X cookie through encrypted storage and native worker`（未配置真实 X cookie），不计作通过。

## Rust 门禁

工具链沿用项目既有 Windows x64 GNU Rust 1.100.1（`rustc 1.100.1 (20ddd0171 2026-11-25)`、`cargo 1.100.1 (3acc79c0c 2026-11-05)`）；target 与 TEMP/TMP 均归 runner 独占。

| 检查 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo fmt --manifest-path native/Cargo.toml -- --check` | 0 | 格式检查通过（1,111 ms） |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | release 构建通过（326,822 ms） |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 0 | **116 passed / 0 failed / 0 ignored**（117,010 ms） |
| `native-l0.exe scope.txt` | 0 | **103/103** 路径 OK（1,053 ms） |

Rust 原始结果：[rust-results.json](group-l3-20261227/rust-results.json)、[rust-test.stdout.log](group-l3-20261227/logs/rust-test.stdout.log)、[native-l0-run.json](group-l3-20261227/native-l0-run.json)、[rust-native-l0.stdout.log](group-l3-20261227/logs/rust-native-l0.stdout.log)。

## 边界与残留

- 生产端口 3001：门禁前后均无监听；未启动、停止或重启生产服务。
- `.data/r275.db`：门禁前后元数据一致（8,773,267,456 B，mtime `2026-12-26T08:08:23.138Z`）；本轮未打开或写入生产库。
- 源工作区 `dist`：门禁前后 9 个文件的大小与时间戳一致；构建只写入 runner `dist`。
- 隔离端口 `16478` 与 5 个串行复跑端口：门禁结束后监听数均为 0。
- 源工作区 103 个 scope 文件、runner 103 个副本及 6 份规则输入门禁前后哈希未变；产品路径状态未变。
- `export-contract` 继续报告既有缺失 seq `124,125`；本轮未扩大范围处理。
- 本轮未运行浏览器 E2E、真实桌面 T+ 采样、逐像素验收或生产发布操作。

边界原始记录：[prestate.json](group-l3-20261227/prestate.json)、[poststate.json](group-l3-20261227/poststate.json)、[summary.json](group-l3-20261227/summary.json)。

## 最终判定

**PASS（本轮用户列明的 R9 L3 门禁）**。固定 runner 复用与 scope-only 增量同步、只读规则输入、16 项结构/构建门禁、20 KB 扫描、`verify-readers`、隔离构建、全核 Node 失败后的 5 文件串行复核（10/10）、`native-l0`（103/103）与 Rust 全量测试（116/116）均通过。全核 Node 原始退出码 1 保留为 WARNING；5 个失败文件在独立串行隔离复跑中全部通过，无稳定失败。未执行项与发布边界见上。
