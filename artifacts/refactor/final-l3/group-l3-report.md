# Group 最终 L3 门禁事实报告

2026-12-26 · Group (`group/group`) · Step 24 发布候选工作区 · HEAD `a5e706b58972b18de9dd07e4a28d441f4753f77d` · Node `v24.21.0` · `availableParallelism=14`

## 结论

**PASS（本轮指定的最终 L3 门禁项全部通过）。**

- 固定复用 `D:\tmp\r275-l2-runner`，仅按 `artifacts/refactor/step-24/scope.txt` 增量同步 14 个路径；未新建时间戳副本目录，未做全量复制，未同步清单外文件。同步后 `src` / `tests` / `tools` 与源工作树差异为 `0`。
- 结构门禁 `16/16` 项退出 `0`；20 KB 扫描检查 `2090` 个代码文件、`0` 违规；`verify-readers` 为 `PASS ZERO-READER keys=2678`；隔离 `npm run build` 退出 `0`。
- 隔离桌面构建 `npm run build:desktop` 退出 `0`；桌面壳强制复核 `tests/integration/desktop/step24-tauri-shell.test.mjs` 为 `5/5` 通过、`0` 跳过。
- 全核默认并发全量 Node 原始退出码为 `1`：`4313 tests / 4302 pass / 10 fail / 1 skipped / 0 cancelled`。10 个失败文件均为计时、共享状态、异步收尾或端口竞争敏感用例；逐文件独立串行复跑 `39/39` 通过。
- `tests/integration/crawl/1098-catalog-start.test.mjs` 在全核全量中 `7/7` 通过，另做三轮独立串行复核均 `7/7` 通过，合计 `28/28`。

**WARNING**：全核全量 Node 的原始退出码不是 `0`；本轮按指令保留原始结果，并对 10 个并发敏感失败文件逐文件串行复验。该结果不能表述为“全核全量 Node 原始全绿”。另有既有 `504 real X cookie through encrypted storage and native worker` 因未配置真实 X cookie 跳过，未计作通过。

## 固定隔离目录与输入

- 固定工作目录：`D:\tmp\r275-l2-runner`（复用既有目录，未初始化新副本）。
- 增量同步：`checked=14 / copied=14 / unchanged=0`；`fullCopyPerformedThisRun=false`，`outsideScopeSynced=false`。见 [sync.json](sync.json)。
- 同步前代码树差异共 12 个文件，全部落在 Step 24 的 12 个代码/测试/工具路径内；同步后差异为 `0`。见 [sync.json](sync.json) 与 [candidate-hashes.json](candidate-hashes.json)。
- `node_modules` 为指向源仓库 `node_modules` 的 junction，未复制依赖。见 [sync.json](sync.json)。
- 隔离数据目录由各次测试分别写入本轮证据目录；隔离端口由 `findFreePort()` 分配，未使用生产端口。见 [isolation.json](isolation.json) 及各次 `summary.json`。
- B02 / B04 / B07 的 `rule-table.md` 与 `fill.json` 共 6 个文件与源文件 SHA-256 一致、均设为只读，门禁前后哈希未变。见 [preloaded-rules.json](preloaded-rules.json) 与 [state-comparison.json](state-comparison.json)。

| 输入 | 字节 | SHA-256 | 只读 | 与源一致 |
| --- | ---: | --- | --- | --- |
| `artifacts/B02/rule-table.md` | 157404 | `161E6F362457C7346725F45B852E88022A63D7D92E9D3FC30411326FFADF05D8` | 是 | 是 |
| `artifacts/B02/fill.json` | 120907 | `E44C7500F9F259C262DCF172450B71FB529D34CA377E09A230BFC70B4A35CC1D` | 是 | 是 |
| `artifacts/B04/rule-table.md` | 885516 | `B27EEBC6FEB21D28D3BBE2E8B11DFE7C1036BEB73AC0455845078991D1E55249` | 是 | 是 |
| `artifacts/B04/fill.json` | 339192 | `9428FB96366391D95654EB5B35756082ED0A6F465297414F3FB87267DE1DA053` | 是 | 是 |
| `artifacts/B07/rule-table.md` | 44138 | `91CADB4EB9C4A41EF63D2521F66A9EA9C2575B49F6A20C3016AA0BDA6D4ED08B` | 是 | 是 |
| `artifacts/B07/fill.json` | 23314 | `E1008C1F31DBB8093FB1908E274F87C9856710F4364964058E52617ABD021384` | 是 | 是 |

## 结构门禁与构建

逐项退出码见 [structure-exits.tsv](structure-exits.tsv)，原始日志见 [logs](logs/)，机器结果见 [structure-results.json](structure-results.json)。

| 检查 | 退出码 | 结果 |
| --- | ---: | --- |
| `git diff --check` / `git diff --cached --check` | `0 / 0` | PASS |
| 批计划、排期、决策台账、无详情壳扫描 | `0` | PASS |
| `verify-readers` | `0` | PASS，`ZERO-READER keys=2678` |
| B02 / B04 / B07 规则表检查 | `0 / 0 / 0` | PASS |
| JXL 预检、gallery-dl、需求包检查 | `0` | PASS |
| 20 KB 代码扫描 | `0` | PASS，`checked=2090`、`limit=20000`、`violations=0` |
| `export-contract` | `0` | PASS，`modules=626 seq=421/30 missing=2`（missing seq `124,125`） |
| 隔离 `npm run build` | `0` | PASS，`16322 ms` |

构建事实：

- 标准构建复用当前 Rust 后端，后端模块为 `4419584` 字节，SHA-256 `78C7F842BC5C4F257ACD01ABE3AD2B17971071B2EE3CFFBC4DC6E7AC1AE64FBF`。见 [build.log](logs/build.log) 与 [state-comparison.json](state-comparison.json)。
- 桌面构建 `npm run build:desktop` 退出 `0`，耗时 `591414 ms`（冷构建 `9m33s`），日志见 [desktop-build.log](desktop-build.log)，机器结果见 [desktop-build.json](desktop-build.json)。
- 桌面产物：`r275-desktop.exe` `9964032` 字节、SHA-256 `30030D45032A8EEA8A0EC50B19A3B1852E63459272E59BD80DD751354CFDB42D`；`WebView2Loader.dll` `160880` 字节、SHA-256 `86545B66CDB0603BC26B626FB9AD610CB6E71F28D468F5EA66DF23B03DDA96D5`。见 [state-comparison.json](state-comparison.json)。
- 构建保留既有 Vite 大 chunk 与 Sass 弃用警告，未导致退出码失败。

## 全核全量 Node

按指令直接执行，未设置 `--test-concurrency`：

```text
node --test tests/**/*.test.js tests/**/*.test.mjs
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 并发：Node 默认，`availableParallelism=14`
- 退出码：`1`
- 计数：`4313 tests / 4302 pass / 10 fail / 1 skipped / 0 cancelled`
- 耗时：`472198 ms`
- 原始日志：[node-test-full-r1.log](node-test-full-r1.log)
- 机器结果：[node-test-exit-r1.json](node-test-exit-r1.json)

`package.json` 的 `test` 脚本仍含 `--test-concurrency=1`；本轮按指令绕过该上限直接运行 Node，未修改脚本。

全核失败文件与逐文件串行隔离复跑结果：

| 全核失败文件 | 全核失败事实 | 串行 tests/pass/fail | 串行退出码 |
| --- | --- | ---: | ---: |
| `tests/integration/b03/perf-step25-red.test.js` | 桌面启动到首图性能阈值未满足 | `8/8/0` | `0` |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 启动轮登记时序未观察到预期轮次 | `1/1/0` | `0` |
| `tests/integration/db/step16-17.test.mjs` | 并发提交结果顺序中一项为 rejected | `11/11/0` | `0` |
| `tests/integration/download/1066-alternate-full-chain.test.js` | 异步收尾出现 `database is not open` | `3/3/0` | `0` |
| `tests/integration/image/80-desktop-entry-jxl.test.mjs` | 监听端口出现 `os error 10013` | `3/3/0` | `0` |
| `tests/integration/image/80-static-jxl-chain.test.js` | 截断图返回 `200` 而非 `502` | `3/3/0` | `0` |
| `tests/integration/platform/239-clash-probe-kernel.test.mjs` | 隔离内核节点列表为空 | `3/3/0` | `0` |
| `tests/unit/crawl/631-rescan-queues.test.mjs` | 重扫任务状态仍为 `running` | `1/1/0` | `0` |
| `tests/unit/perf/new-site-gate-stall.test.mjs` | 性能阈值实测 `44.44 ms`，期望 `< 25 ms` | `4/4/0` | `0` |
| `tests/unit/perf/panel-and-notifications-read-perf.test.mjs` | 轮询性能实测 `78.7 ms`，期望 `< 60 ms` | `2/2/0` | `0` |

串行复跑合计：`10 files / 39 tests / 39 pass / 0 fail / 0 skipped / 0 cancelled`。逐文件使用 `--test-concurrency=1`、独立数据目录和空闲回环端口，汇总见 [serial-recheck-failed-10/summary.json](serial-recheck-failed-10/summary.json)。

唯一跳过项为既有 `504 real X cookie through encrypted storage and native worker`，原因未配置真实 X cookie；不计作通过。

## 独立复核

### 1098-catalog-start

全核全量中该文件已通过 `7/7`。另行在固定 runner 内以 `--test-concurrency=1`、独立数据目录和独立空闲端口连续执行三轮：

| 运行 | tests | pass | fail | skipped | 退出码 | 耗时 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `1098-r1` | 7 | 7 | 0 | 0 | 0 | 39086 ms |
| `1098-r2` | 7 | 7 | 0 | 0 | 0 | 37613 ms |
| `1098-r3` | 7 | 7 | 0 | 0 | 0 | 38052 ms |
| **独立合计** | **21** | **21** | **0** | **0** | **0** | |

连同全核全量中的一次通过，共 `28/28`。见 [serial-recheck-1098-r1/summary.json](serial-recheck-1098-r1/summary.json)、[serial-recheck-1098-r2/summary.json](serial-recheck-1098-r2/summary.json)、[serial-recheck-1098-r3/summary.json](serial-recheck-1098-r3/summary.json)。

### step24-tauri-shell

在已构建隔离桌面壳的前提下，设置 `R275_REQUIRE_DESKTOP=1`，以串行隔离方式执行：

- 结果：`5 tests / 5 pass / 0 fail / 0 skipped / 0 cancelled`，退出码 `0`，耗时 `7536 ms`。
- 五项均实际运行：断流不退出、非法启动地址拒绝、WebView2 同源/跨源/EOF、解码器拒绝、快捷方式缓存瀑布流与 S12 退出。
- 日志见 [test.log](serial-recheck-step24-desktop/tests__integration__desktop__step24-tauri-shell.test.mjs/test.log)，汇总见 [summary.json](serial-recheck-step24-desktop/summary.json)。
- 全核全量中该文件也已 `5/5` 通过；合计两轮 `10/10`、零跳过。

## 保护与边界

- `.data/r275.db`：门禁前后字节数 `8773267456`、mtime/ctime 完全一致；未打开或写入生产库。见 [state-comparison.json](state-comparison.json)。
- 生产端口 `3001`：门禁前后监听数均为 `0`，未启动、停止或重启生产服务。
- 隔离端口与验证端口范围：门禁后无监听；无残留 `r275-l2-runner` Node 进程。见 [state-comparison.json](state-comparison.json)。
- 源 `dist`、6 份规则输入、14 个 scope 文件在门禁前后均未变化；runner 中对应文件哈希与源一致。见 [state-comparison.json](state-comparison.json)。
- Group 未修改产品代码、测试、配置或生产库；仅写入 `artifacts/refactor/final-l3/` 证据与本报告。
- 本轮按用户指定范围执行全量 Node、结构/大小/读者/构建与两项独立复核；未执行全量 Playwright E2E、真实桌面 T+0/T+5/T+10/T+15 采样或 2313 条有效矩阵的全量人工审计。本报告的 PASS 仅指本轮指定门禁项，不替代整体发布验收或发布审批。

## 最终判定

**PASS（本轮指定最终 L3 门禁）；保留 WARNING：全核全量 Node 原始退出码为 `1`，10 个并发/计时敏感失败文件在逐文件串行隔离复跑中 `39/39` 通过。**

关键数据：增量同步 `14/14`；结构门禁 `16/16`；20 KB 扫描 `2090` 文件、`0` 违规；`verify-readers` `keys=2678`；标准构建退出 `0`；桌面构建退出 `0`；全核 Node `4313/4302/10/1`；失败文件串行复跑 `39/39`；1098 独立三轮 `21/21`（含全核共 `28/28`）；桌面壳独立 `5/5`、零跳过；生产库与生产端口未变。
