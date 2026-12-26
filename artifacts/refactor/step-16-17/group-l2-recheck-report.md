# Step 16–17 独立 L2 复核事实报告

2026-12-26 · Group (`group/group`) · HEAD `5a95e2839d77b8bd553973fabedd09b49a0c77ba` + 当前未提交 Step 16–17 工作区 · Node `v24.21.0` · 默认并行度 `14`

## 结论

**Step 16–17 阶段 L2 门禁：PASS。**

- 固定隔离目录 `D:\tmp\r275-l2-runner` 已复用；本轮只增量同步 21 个候选路径，未全量复制，`initializedThisRun=false`、`fullCopyPerformedThisRun=false`。
- 16 项结构门禁全部退出 `0`；20 KB 扫描 `2073` 个文件、违规 `0`，21 个候选文件（含 SQL）最大 `19881` 字节；`verify-readers` 输出 `PASS ZERO-READER keys=2659`；隔离构建退出 `0`，耗时 `17.13s`。
- 全核全量 Node 测试未设置并发上限，退出码 `1`：`4278 tests / 4273 pass / 4 fail / 1 skipped / 0 cancelled`。4 个全核失败文件及 8 个明确的计时/共享状态敏感文件逐文件串行隔离复跑，合计 `12 files / 69 tests / 69 pass / 0 fail / 0 skipped / 0 cancelled`。
- 全核并发下失败的 4 个文件在串行隔离条件下全部通过；上轮 L2 的 6 个稳定失败文件本轮全部通过。当前没有发现稳定失败文件。
- 生产端口 `3001` 门禁前后均为 PID `33508`；隔离端口运行后无监听；未启动、停止或重启生产服务，未打开或写入 `.data/r275.db`。

## 候选与隔离输入

- 候选范围：`artifacts/refactor/step-16-17/scope.txt` 中的 21 个路径；与当前工作区 `src/`、`tests/`、`tools/` 下的 21 个产品/测试状态路径一致。
- 固定 runner：`D:\tmp\r275-l2-runner`，已存在并复用；`node_modules` 为指向源工作区 `D:\program files\tools\codeg-YDP\node_modules` 的 junction。
- 本轮增量同步：`checked=21`、`copied=3`、`unchanged=18`；更新路径为 `src/server/crawl/engine.js`、`src/server/db-bootstrap.js`、`src/server/db.js`。
- 同步后候选文件逐个 SHA-256 与源工作区一致；`src`、`tests`、`tools` 树摘要一致，见 [candidate-hashes.json](l2-group-recheck-20261226-142802/candidate-hashes.json)。
- B02/B04/B07 的 `rule-table.md` 与 `fill.json` 共 6 个规则输入均已预置为只读，门禁前后 SHA-256 未变，`copiedThisRun=false`。
- 隔离端口：`16446`；隔离数据目录：`artifacts/refactor/step-16-17/l2-group-recheck-20261226-142802/node-data`；隔离构建物：`D:\tmp\r275-l2-runner\dist`。

## 实际命令与退出码

| 阶段 | 实际入口 | 退出码 |
| --- | --- | ---: |
| 固定 runner 增量同步 | `node artifacts/refactor/step-16-17/l2-group-recheck-20261226-142802/sync-fixed-runner.mjs "D:\program files\tools\codeg-YDP" artifacts/refactor/step-16-17/l2-group-recheck-20261226-142802 "D:\tmp\r275-l2-runner"` | `0` |
| 候选 21 项大小扫描 | `node -e ...` 读取 `scope.txt` 并写入 `candidate-sizes.json` | `0` |
| 结构门禁与构建 | `node artifacts/refactor/step-16-17/l2-group-recheck-20261226-142802/run-structure.mjs "D:\program files\tools\codeg-YDP" artifacts/refactor/step-16-17/l2-group-recheck-20261226-142802 "D:\tmp\r275-l2-runner"` | `0` |
| 全核全量 Node | 工作目录 `D:\tmp\r275-l2-runner` 下执行 `node --test "tests/**/*.test.js" "tests/**/*.test.mjs"`，未设置 `--test-concurrency` | `1` |
| 串行隔离复跑 | `node artifacts/refactor/step-16-17/l2-group-recheck-20261226-142802/run-serial-rechecks.mjs "D:\tmp\r275-l2-runner" artifacts/refactor/step-16-17/l2-group-recheck-20261226-142802` | `0` |
| 门禁收口 | `node artifacts/refactor/step-16-17/l2-group-recheck-20261226-142802/finalize-gate.mjs "D:\program files\tools\codeg-YDP" artifacts/refactor/step-16-17/l2-group-recheck-20261226-142802` | `0` |

## 结构门禁

逐项退出码见 [structure-exits.tsv](l2-group-recheck-20261226-142802/structure-exits.tsv)，原始日志见 [logs](l2-group-recheck-20261226-142802/logs/)。

| 检查 | 退出码 | 事实 |
| --- | ---: | --- |
| `git diff --check` / `git diff --cached --check` | `0 / 0` | PASS |
| `verify-batch-plan` | `0` | PASS |
| `verify-schedule` | `0` | PASS |
| `verify-readers` | `0` | PASS，`PASS ZERO-READER keys=2659` |
| `verify-decision-ledger` | `0` | PASS |
| `scan-no-detail-shell` | `0` | PASS |
| `preflight:jxl` | `0` | PASS |
| `gallery:check` | `0` | PASS |
| R275 package check | `0` | PASS |
| B02 / B04 / B07 规则表检查 | `0 / 0 / 0` | PASS |
| 20 KB 代码扫描 | `0` | 检查 `2073` 个文件，上限 `20000` 字节，违规 `0` |
| 21 个候选文件大小扫描（含 SQL） | `0` | 最大 `19881` 字节，违规 `0` |
| `export-contract` | `0` | PASS |
| 隔离 `npm run build` | `0` | PASS，`built in 17.13s` |

`verify-readers` 原始输出见 [verify-readers.log](l2-group-recheck-20261226-142802/logs/verify-readers.log)，构建日志见 [build.log](l2-group-recheck-20261226-142802/logs/build.log)，候选大小见 [candidate-sizes.json](l2-group-recheck-20261226-142802/candidate-sizes.json)。

## 全核全量 Node

执行命令未设置并发上限：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 隔离端口：`16446`
- `node:os.availableParallelism() = 14`
- 退出码：`1`
- 计数：`4278 tests / 4273 pass / 4 fail / 1 skipped / 0 cancelled`
- 耗时：`465345.0163 ms`
- 原始日志：[node-test-full.log](l2-group-recheck-20261226-142802/node-test-full.log)
- 机器结果：[node-test-exit.json](l2-group-recheck-20261226-142802/node-test-exit.json)

全核并发下出现 4 个失败文件：

1. `tests/integration/b03/perf-step25-red.test.js`
   - `P25-01 desktop target to rendered waterfall and concurrent startup probes`：`AssertionError: shortcut target to decoded first cover`，测试耗时 `22137.2809ms`。
2. `tests/integration/b12/862-no-daily-global-round.test.mjs`
   - `862 启动只登记一次增量轮，不注册每日全局新一轮定时器`：实际 `[]`，期望 `[{ kind: 'incremental', n: 1 }]`，测试耗时 `5583.0957ms`。
3. `tests/integration/image/80-static-jxl-chain.test.js`
   - `80 解码器存在时坏字节归入不可解码：完整图 200，截断图 502`：实际 `200`，期望 `502`，测试耗时 `36944.9624ms`。
4. `tests/unit/perf/panel-and-notifications-read-perf.test.mjs`
   - `guardrail: panel and notification polling stay fast across unchanged and unrelated-write polls while reflecting mutations immediately`：8 次 `list()` 轮询耗时 `188.1ms`，期望 `< 120ms`，测试耗时 `2813.4136ms`。

## 串行隔离复跑

只对上述 4 个全核失败文件及 8 个明确的计时/共享状态敏感文件执行 `node --test --test-concurrency=1 <file>`；每个文件使用独立数据目录与空闲端口。汇总见 [serial-recheck/summary.json](l2-group-recheck-20261226-142802/serial-recheck/summary.json)。

- 合计：`12 files / 69 tests / 69 pass / 0 fail / 0 skipped / 0 cancelled`
- 失败文件：`0`

| 文件 | 测试 | 通过 | 失败 | 取消 | 退出码 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `tests/integration/db/step16-17.test.mjs` | 11 | 11 | 0 | 0 | 0 |
| `tests/integration/crawl/independent-sites.test.mjs` | 11 | 11 | 0 | 0 | 0 |
| `tests/unit/crawl/615-independent-queues.test.mjs` | 8 | 8 | 0 | 0 | 0 |
| `tests/unit/crawl/631-rescan-queues.test.mjs` | 1 | 1 | 0 | 0 | 0 |
| `tests/unit/crawl/engine.test.js` | 10 | 10 | 0 | 0 | 0 |
| `tests/unit/crawl/615-priority-capacity.test.mjs` | 2 | 2 | 0 | 0 | 0 |
| `tests/integration/library/640-fast-start.test.mjs` | 9 | 9 | 0 | 0 | 0 |
| `tests/integration/library/phase6-checking-period-execution.test.mjs` | 3 | 3 | 0 | 0 | 0 |
| `tests/integration/b03/perf-step25-red.test.js` | 8 | 8 | 0 | 0 | 0 |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 1 | 1 | 0 | 0 | 0 |
| `tests/integration/image/80-static-jxl-chain.test.js` | 3 | 3 | 0 | 0 | 0 |
| `tests/unit/perf/panel-and-notifications-read-perf.test.mjs` | 2 | 2 | 0 | 0 | 0 |

全核失败的 4 个文件全部在串行隔离复跑中通过；上轮 L2 的 6 个稳定失败文件也全部通过。新增 Step 16–17 契约 `tests/integration/db/step16-17.test.mjs` 为 `11/11` 通过。

## 浏览器、隔离与生产边界

- E2E：`none`。Step 16–17 改动集中在 SQLite 读快照、单写者微批写入与维护接线，未发现受影响浏览器 spec。
- 未运行 L3、发布候选全量矩阵审计或真实桌面四轮采样；本轮不是发布候选门禁。
- 生产端口 `3001`：门禁前 PID `33508`，门禁后 PID `33508`，`sameProductionPid=true`。
- 隔离端口运行后监听数：`0`；源 `dist` 元数据未变；隔离构建只写入 `D:\tmp\r275-l2-runner\dist`。
- 本门禁未打开或写入 `.data/r275.db`，只记录元数据；门禁期间其元数据由既有进程发生变化，生产 PID `33508` 未变。
- 门禁前后产品路径状态未变（`productPathsUnchanged=true`）；本轮只新增本证据目录与本报告，未修改产品代码、测试、规则表或生产库。

## 证据

- [summary.json](l2-group-recheck-20261226-142802/summary.json)
- [sync.json](l2-group-recheck-20261226-142802/sync.json)
- [candidate-hashes.json](l2-group-recheck-20261226-142802/candidate-hashes.json)
- [preloaded-rules.json](l2-group-recheck-20261226-142802/preloaded-rules.json)
- [structure-results.json](l2-group-recheck-20261226-142802/structure-results.json)
- [node-test-exit.json](l2-group-recheck-20261226-142802/node-test-exit.json)
- [node-test-full.log](l2-group-recheck-20261226-142802/node-test-full.log)
- [serial-recheck/summary.json](l2-group-recheck-20261226-142802/serial-recheck/summary.json)
- [prestate.json](l2-group-recheck-20261226-142802/prestate.json)
- [poststate.json](l2-group-recheck-20261226-142802/poststate.json)

## 最终判定

**PASS（Step 16–17 阶段 L2）。** 机械结构门禁、20 KB 上限、`verify-readers`、隔离构建和新增 Step 16–17 契约全部通过；全核全量 Node 的 4 个计时/性能/启动失败均在串行隔离复跑中通过，当前无稳定失败文件。保留 WARNING：全核全量 Node 退出码仍为 `1`，本结论仅覆盖 Step 16–17 阶段 L2，不代表 L3、发布候选或生产发布通过。
