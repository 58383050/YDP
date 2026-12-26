# Group 独立 L2 门禁事实报告

2026-12-26 · Group (`group/group`) · HEAD `5a95e2839d77b8bd553973fabedd09b49a0c77ba` + 当前未提交 Step 16–17 工作区 · Node `v24.21.0` · 默认并行度 `14`

## 结论

**Step 16–17 阶段 L2 门禁：FAIL。**

- 固定隔离目录复用、21 个候选路径增量同步、只读 B02/B04/B07 规则表、16 项结构门禁、20 KB 扫描、`verify-readers` 与隔离构建全部通过。
- 新增 Step 16–17 契约 `tests/integration/db/step16-17.test.mjs` 串行隔离复跑 `11/11` 通过。
- 全核全量 Node 测试退出码 `1`：`4278 tests / 4262 pass / 13 fail / 2 cancelled / 1 skipped`。
- 对 12 个全量失败文件及新增 Step 16–17 契约逐文件串行隔离复跑，共 `13 files / 76 tests / 67 pass / 7 fail / 2 cancelled / 0 skipped`。
- 串行后仍有 **6 个稳定失败文件**：crawl 调度 4 个、`quick_check`/启动 2 个。因此本轮不能登记为 L2 PASS。

## 固定隔离目录与输入

- 固定工作目录：`D:\tmp\r275-l2-runner`，已存在并复用；`initializedThisRun=false`，`fullCopyPerformedThisRun=false`。
- 本轮只按 `artifacts/refactor/step-16-17/scope.txt` 同步 Step 16–17 的 21 个路径：`checked=21`、`copied=21`、`unchanged=0`。
- 同步后候选文件逐个 SHA-256 与源工作区一致；`src`、`tests`、`tools` 树摘要一致，文件数分别为 `708`、`1534`、`28`，见 [candidate-hashes.json](l2-group-20261226-140844/candidate-hashes.json)。
- `node_modules` 仍为固定隔离目录中的 junction，指向源工作区 `node_modules`，见 [sync.json](l2-group-20261226-140844/sync.json)。
- B02/B04/B07 的 `rule-table.md` 与 `fill.json` 共 6 个文件均存在、只读、门禁前后 SHA-256 未变；`copiedThisRun=false`，见 [preloaded-rules.json](l2-group-20261226-140844/preloaded-rules.json) 与 [summary.json](l2-group-20261226-140844/summary.json)。
- 隔离端口：`16279`；隔离数据目录：`artifacts/refactor/step-16-17/l2-group-20261226-140844/node-data`；隔离构建物：`D:\tmp\r275-l2-runner\dist`。

## 结构门禁

逐项退出码见 [structure-exits.tsv](l2-group-20261226-140844/structure-exits.tsv)，原始日志见 [logs](l2-group-20261226-140844/logs/)。

| 检查 | 退出码 | 结果 |
| --- | ---: | --- |
| `git diff --check` / `git diff --cached --check` | `0 / 0` | PASS |
| 批次计划、排期、决策台账、结构扫描 | `0` | PASS |
| `verify-readers` | `0` | PASS，`PASS ZERO-READER keys=2659` |
| B02 / B04 / B07 规则表检查 | `0 / 0 / 0` | PASS |
| 20 KB 代码扫描 | `0` | PASS，检查 `2073` 个文件，上限 `20000` 字节，违规 `0` |
| `export-contract` | `0` | PASS |
| 隔离 `npm run build` | `0` | PASS，`built in 17.65s` |
| JXL 预检、gallery-dl 版本、禁声扫描、包检查 | `0` | PASS |

结构门禁合计 `16/16` 项退出码为 `0`。`verify-readers` 原始日志见 [verify-readers.log](l2-group-20261226-140844/logs/verify-readers.log)，构建日志见 [build.log](l2-group-20261226-140844/logs/build.log)。

## 全核全量 Node

执行命令未设置 `--test-concurrency` 上限：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 隔离端口：`16279`；数据目录：`artifacts/refactor/step-16-17/l2-group-20261226-140844/node-data`
- `node:os.availableParallelism() = 14`
- 退出码：`1`
- 计数：`4278 tests / 4262 pass / 13 fail / 2 cancelled / 1 skipped`
- 耗时：`452990.1633 ms`
- 原始日志：[node-test-full.log](l2-group-20261226-140844/node-test-full.log)
- 机器结果：[node-test-exit.json](l2-group-20261226-140844/node-test-exit.json)

全量并发下出现 12 个失败文件：

1. `tests/integration/b03/perf-step25-red.test.js`
2. `tests/integration/b12/862-no-daily-global-round.test.mjs`
3. `tests/integration/crawl/independent-sites.test.mjs`
4. `tests/integration/image/80-static-jxl-chain.test.js`
5. `tests/integration/library/640-fast-start.test.mjs`
6. `tests/integration/library/phase6-checking-period-execution.test.mjs`
7. `tests/integration/library/scanner.test.js`
8. `tests/integration/platform/239-clash-probe-kernel.test.mjs`
9. `tests/unit/crawl/615-independent-queues.test.mjs`
10. `tests/unit/crawl/631-rescan-queues.test.mjs`
11. `tests/unit/crawl/engine.test.js`
12. `tests/unit/perf/panel-and-notifications-read-perf.test.mjs`

## 串行隔离复跑

仅对上述 12 个全量失败文件及新增 Step 16–17 契约逐文件执行 `node --test --test-concurrency=1 <file>`，每个文件使用独立数据目录与空闲端口。汇总见 [serial-recheck/summary.json](l2-group-20261226-140844/serial-recheck/summary.json)。

- 合计：`13 files / 76 tests / 67 pass / 7 fail / 2 cancelled / 0 skipped`
- 通过文件：`7`
- 稳定失败文件：`6`
- 新增 Step 16–17 契约：`tests/integration/db/step16-17.test.mjs`，`11/11` 通过，耗时 `5695.6566 ms`

| 文件 | 测试 | 通过 | 失败 | 取消 | 退出码 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `tests/integration/db/step16-17.test.mjs` | 11 | 11 | 0 | 0 | 0 |
| `tests/integration/b03/perf-step25-red.test.js` | 8 | 8 | 0 | 0 | 0 |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 1 | 1 | 0 | 0 | 0 |
| `tests/integration/crawl/independent-sites.test.mjs` | 11 | 8 | 3 | 0 | 1 |
| `tests/integration/image/80-static-jxl-chain.test.js` | 3 | 3 | 0 | 0 | 0 |
| `tests/integration/library/640-fast-start.test.mjs` | 9 | 8 | 0 | 1 | 1 |
| `tests/integration/library/phase6-checking-period-execution.test.mjs` | 3 | 2 | 0 | 1 | 1 |
| `tests/integration/library/scanner.test.js` | 6 | 6 | 0 | 0 | 0 |
| `tests/integration/platform/239-clash-probe-kernel.test.mjs` | 3 | 3 | 0 | 0 | 0 |
| `tests/unit/crawl/615-independent-queues.test.mjs` | 8 | 7 | 1 | 0 | 1 |
| `tests/unit/crawl/631-rescan-queues.test.mjs` | 1 | 0 | 1 | 0 | 1 |
| `tests/unit/crawl/engine.test.js` | 10 | 8 | 2 | 0 | 1 |
| `tests/unit/perf/panel-and-notifications-read-perf.test.mjs` | 2 | 2 | 0 | 0 | 0 |

### 稳定失败事实

1. `tests/integration/crawl/independent-sites.test.mjs`（`8 pass / 3 fail`）
   - `619/626 same artist rescan reaches D while incremental Y is held`：`'running' !== 'done'`。
   - `628 unavailable P after admission resumes on wake during slow Y`：`false !== true`。
   - `637 a slow recovery cover cannot swallow a new incremental wake`：`'running' !== 'done'`。
2. `tests/integration/library/640-fast-start.test.mjs`（`8 pass / 1 cancelled`）
   - `640 failed desktop quick_check takes business routes offline on the same port`：`test timed out after 30000ms`。
3. `tests/integration/library/phase6-checking-period-execution.test.mjs`（`2 pass / 1 cancelled`）
   - `phase6 failed check reports failure and never completes the held click`：`test timed out after 30000ms`。
4. `tests/unit/crawl/615-independent-queues.test.mjs`（`7 pass / 1 fail`）
   - `615 next catalog on the same site can run while first UID waits for a cover`：实际 `['1']`，期望 `['1','2']`。
5. `tests/unit/crawl/631-rescan-queues.test.mjs`（`0 pass / 1 fail`）
   - `631 P rescan in flight does not delay a queued Y rescan or a newly submitted D rescan`：`'running' !== 'done'`。
6. `tests/unit/crawl/engine.test.js`（`8 pass / 2 fail`）
   - `SUP-05/D019-3 一次 runTasks 内完成插队与接续：低档在作品边界让位 → 高档执行完 → 同一调用内低档按持久化进度续跑至 done`：实际 `['u2','u1']`，期望 `['u2','u1','u2']`。
   - `SUP-05/D019-3 高档结束后立即接续让位任务：档3仍在排队时档2让位任务先于档3接续，非零游标续跑不重算`：实际顺序含 `cover:30, sim:30` 位于 `cover:90, sim:90` 之前，期望 `cover:30, sim:30` 位于 `cover:11/12` 之后。

上述为当前候选工作区在隔离串行条件下的可重复事实；本报告不作根因归属或产品整改。

## 浏览器与边界

- E2E：`none`。Step 16–17 改动为 SQLite 读快照、单写者微批写入与维护接线，未发现受影响浏览器 spec。
- 未运行 L3、发布候选全量矩阵审计或真实桌面四轮采样；本轮不是发布候选门禁。
- 未调用 `validate.mjs l2`：其内置 `npm test` 固定 `--test-concurrency=1`，与本轮“全量 Node 默认全核并发”要求冲突；本轮在隔离目录执行了同等的 16 项结构门禁、隔离构建与直接全核 Node。
- 生产端口 `3001`：门禁前 PID `33508`，门禁后 PID `33508`，`sameProductionPid=true`；本门禁未启动、停止或重启生产服务。
- 隔离端口运行后监听数为 `0`；源 `dist` 元数据未变；隔离构建只写入 `D:\tmp\r275-l2-runner\dist`。
- 本门禁未打开或写入 `.data/r275.db`，只记录元数据；门禁前后其元数据发生变化（`productionDbMetadataChangedByExistingProcess=true`），既有生产 PID `33508` 未变。
- 门禁前后产品路径状态未变（`productPathsUnchanged=true`）；本轮只新增本证据目录与本报告，未修改产品代码、测试、规则表或生产库。

## 最终判定

**FAIL（Step 16–17 阶段 L2）**。机械结构门禁、20 KB、`verify-readers`、隔离构建和新增 Step 16–17 契约均通过，但全量 Node 退出码为 `1`，且串行隔离复跑仍有 6 个稳定失败文件（crawl 调度 4 个、`quick_check`/启动 2 个）。当前候选不能登记为 L2 PASS，应由 Astra 按这些稳定失败事实整改后重跑 L2。
