# Group 独立 L2 复验事实报告

2026-12-26 · Group (`group/group`) · HEAD `13ce379fb605cdd1acd21f4c4469dc639ac09405` + 当前未提交 Step 11–15 工作树 · Node `v24.21.0` · 默认并行度 `14`

## 结论

**Step 11–15 阶段 L2 门禁：PASS。**

- 隔离目录固定复用 `D:\tmp\r275-l2-runner`；增量同步记录为 `checked=3036`、`copied=0`、`fullCopyPerformedThisRun=false`，见 [sync.json](l2-group-recheck-20261226-134300/sync.json)。
- 结构门禁 `16/16` 项退出 `0`；20 KB 扫描 `2069` 文件、`0` 违规；`verify-readers` 为 `PASS ZERO-READER keys=2649`；隔离 `build` 退出 `0`，耗时 `17.01s`。
- Step 11–15 相关 7 个进程/时序契约文件串行复跑 `42/42` 通过，其中新增契约 `step11-15.test.mjs` 为 `19/19`。
- **WARNING（全量 Node 原始结果）**：全核默认并发全量 Node 退出 `1`，`4267 tests / 4259 pass / 7 fail / 1 skipped / 0 cancelled`。7 个失败文件均为计时或共享状态敏感用例，逐文件串行隔离复跑全部退出 `0`；没有复现稳定产品失败。若主控把“全量 Node 退出 0”作为发布硬门禁，本轮全量运行不能登记为全绿。

## 固定隔离目录与输入

- 固定工作目录：`D:\tmp\r275-l2-runner`
- 本轮首次初始化该固定目录后再次同步复用；最终同步检查 `3036` 个文件，复制 `0` 个，未新建时间戳副本目录。
- `node_modules` 以 junction 指向源工作树，见 [sync.json](l2-group-recheck-20261226-134300/sync.json)。
- 15 个 Step 11–15 相关候选文件哈希全部与源工作树一致；`src`、`tests`、`tools` 树哈希一致（文件数分别为 `704`、`1533`、`28`），见 [candidate-hashes.json](l2-group-recheck-20261226-134300/candidate-hashes.json)。
- B02/B04/B07 的 `rule-table.md` 与 `fill.json` 共 6 个文件已预置到隔离目录并设为只读；门禁后全部仍为只读且 SHA-256 未变，见 [preloaded-rules.json](l2-group-recheck-20261226-134300/preloaded-rules.json) 与 [summary.json](l2-group-recheck-20261226-134300/summary.json)。

## 结构门禁

逐项退出码见 [structure-exits.tsv](l2-group-recheck-20261226-134300/structure-exits.tsv)，原始日志见 [logs](l2-group-recheck-20261226-134300/logs/)。

| 检查 | 退出码 | 结果 |
| --- | ---: | --- |
| `git diff --check` / `git diff --cached --check` | `0 / 0` | PASS |
| 批计划、排期、决策台账、结构扫描 | `0` | PASS |
| `verify-readers` | `0` | PASS，`ZERO-READER keys=2649` |
| B02 / B04 / B07 规则表检查 | `0 / 0 / 0` | PASS |
| 20 KB 代码扫描 | `0` | PASS，`2069` 文件，上限 `20000` 字节，违规 `0` |
| `export-contract` | `0` | PASS |
| 隔离 `npm run build` | `0` | PASS，`17.01s` |
| JXL 预检、gallery-dl、禁壳扫描、包检查 | `0` | PASS |

结构门禁汇总为 `16/16` 项退出 `0`，见 [structure-results.json](l2-group-recheck-20261226-134300/structure-results.json)。

## 全核全量 Node

执行命令未设置 `--test-concurrency` 上限：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 隔离工作目录：`D:\tmp\r275-l2-runner`
- 隔离端口：`16511`；数据目录：`artifacts/refactor/step-11-15/l2-group-recheck-20261226-134300/node-data`
- 默认并行度：`node:os.availableParallelism() = 14`
- 退出码：`1`
- 计数：`4267 tests / 4259 pass / 7 fail / 1 skipped / 0 cancelled`
- 耗时：`439345.3924 ms`
- 原始日志：[node-test-full.log](l2-group-recheck-20261226-134300/node-test-full.log)
- 机器结果：[node-test-exit.json](l2-group-recheck-20261226-134300/node-test-exit.json)

全核失败文件：

1. `tests/integration/b03/perf-step25-red.test.js`：性能/启动时序断言。
2. `tests/integration/b12/862-no-daily-global-round.test.mjs`：启动轮次共享状态断言。
3. `tests/integration/backup/762-manual-export-excludes.test.js`：导出/文件系统共享状态断言。
4. `tests/integration/backup/766-import-snapshot-retention.test.js`：导入快照共享状态断言。
5. `tests/integration/cover/746-visible-priority-and-pool-tier.test.js`：封面优先级/池时序断言。
6. `tests/integration/crawl/1098-catalog-start.test.mjs`：多页目录启动共享状态断言。
7. `tests/unit/perf/panel-and-notifications-read-perf.test.mjs`：轮询性能阈值断言。

## 串行隔离复跑

对上述 7 个全核失败文件，以及 Step 11–15 明确涉及进程、连接复用、限速、超时和时序的 7 个契约文件，逐文件使用 `--test-concurrency=1`、独立数据目录和空闲回环端口复跑。原始记录见 [serial-recheck/summary.json](l2-group-recheck-20261226-134300/serial-recheck/summary.json)。

- 合计：`14 files / 68 tests / 68 pass / 0 fail / 0 skipped / 0 cancelled`
- Step 11–15 相关 7 文件：`42/42` 通过
- 全核失败 7 文件串行复跑：`26/26` 通过
- 失败文件：无

| 文件 | 测试 | 通过 | 失败 | 退出码 |
| --- | ---: | ---: | ---: | ---: |
| `tests/integration/platform/step11-15.test.mjs` | 19 | 19 | 0 | 0 |
| `tests/integration/platform/594-gallery-native.test.mjs` | 6 | 6 | 0 | 0 |
| `tests/integration/platform/594-worker-idle.test.mjs` | 4 | 4 | 0 | 0 |
| `tests/integration/platform/594-gallery-process.test.mjs` | 4 | 4 | 0 | 0 |
| `tests/integration/platform/594-persistent-transport.test.mjs` | 4 | 4 | 0 | 0 |
| `tests/integration/platform/821-worker-deadline.test.mjs` | 2 | 2 | 0 | 0 |
| `tests/integration/platform/821-worker-rate.test.mjs` | 3 | 3 | 0 | 0 |
| `tests/integration/b03/perf-step25-red.test.js` | 8 | 8 | 0 | 0 |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 1 | 1 | 0 | 0 |
| `tests/integration/backup/762-manual-export-excludes.test.js` | 1 | 1 | 0 | 0 |
| `tests/integration/backup/766-import-snapshot-retention.test.js` | 1 | 1 | 0 | 0 |
| `tests/integration/cover/746-visible-priority-and-pool-tier.test.js` | 6 | 6 | 0 | 0 |
| `tests/integration/crawl/1098-catalog-start.test.mjs` | 7 | 7 | 0 | 0 |
| `tests/unit/perf/panel-and-notifications-read-perf.test.mjs` | 2 | 2 | 0 | 0 |

## 浏览器与边界

- E2E：`none`。Step 11–15 改动为平台探活、故障切换和 Python 工作池契约，没有受影响浏览器规格。
- 未运行 L3、发布候选全量矩阵审计或真实桌面四轮采样；本轮不是发布候选门禁。
- 生产端口 `3001`：门禁前 PID `33508`，门禁后 PID `33508`，`sameProductionPid=true`；本门禁未启动、停止或重启生产服务。
- 隔离端口运行后监听数为 `0`；源 `dist` 元数据未变；源产品路径状态未变。
- 本门禁未打开或写入 `.data/r275.db`；既有生产进程在测试期间继续运行，其文件元数据发生变化。见 [prestate.json](l2-group-recheck-20261226-134300/prestate.json) 与 [poststate.json](l2-group-recheck-20261226-134300/poststate.json)。
- 未修改产品代码、测试或生产库；只写入本轮证据目录、本报告和当前维护台账。

## 最终判定

**PASS（Step 11–15 阶段 L2）**。机械结构、20 KB、`verify-readers`、隔离构建和 Step 11–15 契约均通过，全部串行隔离复跑 `68/68` 通过。**WARNING**：全核全量 Node 原始退出码为 `1`，7 个计时/共享状态敏感文件在全核下失败、串行下全部通过；该全量结果不登记为全绿，若发布硬门禁要求全量 Node 退出 `0`，需另行处理该并发/计时噪声。
