# Group 独立 L2 门禁事实报告

2026-12-26 · Group (`group/group`) · HEAD `74485f3edf9e22e945e4436238be0b4569f67f89` + 当前未提交 Step 18–20 工作区 · Node `v24.21.0` · 默认并行度 `14`

## 结论

**Step 18–20 阶段 L2 门禁：FAIL。**

- 固定隔离目录复用、18 个候选路径增量同步、B02/B04/B07 只读规则表、16 项结构门禁、20 KB 扫描、`verify-readers` 与隔离构建全部通过。
- Step 18–20 新契约 `tests/integration/similarity/step18-20.test.mjs` 串行隔离复跑 `7/7` 通过，包含稠密位图、回滚、失败恢复、备份/导入重映射、旧库升级、跨带续跑和阈值边界。
- 全核全量 Node 测试退出码 `1`：`4285 tests / 4270 pass / 14 fail / 1 skipped / 0 cancelled`。
- 对 12 个全量失败文件及 Step 18–20 新契约逐文件串行隔离复跑，共 `13 files / 41 tests / 34 pass / 7 fail / 0 cancelled`。
- 7 个并发/计时相关失败文件串行后转绿；仍有 **5 个稳定失败文件、7 个失败测试**。这 5 个文件的失败点均为旧测试对稀疏表行数、表清单或 `prepare` 次数的物理实现假设；本轮未修改任何测试或产品文件。由于 L2 全量 Node 未全绿，不能登记为 PASS。

## 固定隔离目录与输入

- 固定工作目录：`D:\tmp\r275-l2-runner`，已存在并复用；`initializedThisRun=false`、`reusedExistingDirectory=true`、`fullCopyPerformedThisRun=false`。
- 只按 `artifacts/refactor/step-18-20/scope.txt` 增量同步 18 个路径：`checked=18`、`copied=18`、`unchanged=0`，未新建时间戳 runner，未全量复制。见 [sync.json](l2-group-20261226-145914/sync.json)。
- 18 个候选文件逐个 SHA-256 与源工作区一致；`src`、`tests`、`tools` 树摘要一致，文件数分别为 `713`、`1535`、`28`。见 [candidate-hashes.json](l2-group-20261226-145914/candidate-hashes.json)。
- `node_modules` 为固定 runner 内的 junction，指向源工作区 `D:\program files\tools\codeg-YDP\node_modules`。
- B02/B04/B07 的 `rule-table.md` 与 `fill.json` 共 6 个文件均已预置、只读，门禁前后 SHA-256 未变；本轮未重新复制。见 [preloaded-rules.json](l2-group-20261226-145914/preloaded-rules.json) 与 [summary.json](l2-group-20261226-145914/summary.json)。
- 隔离端口：`16171`；隔离数据目录：`artifacts/refactor/step-18-20/l2-group-20261226-145914/node-data`；隔离构建物：`D:\tmp\r275-l2-runner\dist`。
- 未调用 `tools/validate.mjs l2`：其测试计划固定写入 `--test-concurrency=1`，与“全量 Node 默认全核并发”要求冲突。本轮直接执行同等结构门禁、隔离构建和全核 Node。

## 结构门禁

逐项退出码见 [structure-exits.tsv](l2-group-20261226-145914/structure-exits.tsv)，原始结果见 [structure-results.json](l2-group-20261226-145914/structure-results.json)。

| 检查 | 退出码 | 结果 |
| --- | ---: | --- |
| `git diff --check` / `git diff --cached --check` | `0 / 0` | PASS |
| 批次计划、排期、决策台账、结构扫描 | `0` | PASS |
| `verify-readers` | `0` | PASS，`PASS ZERO-READER keys=2662` |
| B02 / B04 / B07 规则表检查 | `0 / 0 / 0` | PASS |
| 20 KB 代码扫描 | `0` | PASS，检查 `2076` 个文件，上限 `20000` 字节，违规 `0` |
| `export-contract` | `0` | PASS |
| 隔离 `npm run build` | `0` | PASS，`built in 18.09s` |
| JXL 预检、gallery-dl 版本、禁声扫描、包检查 | `0` | PASS |

结构门禁合计 `16/16` 项退出码为 `0`。`verify-readers` 原始日志见 [verify-readers.log](l2-group-20261226-145914/logs/verify-readers.log)，构建日志见 [build.log](l2-group-20261226-145914/logs/build.log)，20 KB 原始输出见 [code-size.log](l2-group-20261226-145914/logs/code-size.log)。

## 全核全量 Node

执行命令未设置 `--test-concurrency` 上限：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 隔离端口：`16171`；数据目录：`artifacts/refactor/step-18-20/l2-group-20261226-145914/node-data`
- `node:os.availableParallelism() = 14`
- 退出码：`1`
- 计数：`4285 tests / 4270 pass / 14 fail / 1 skipped / 0 cancelled`
- 耗时：`496017.2679 ms`
- 原始日志：[node-test-full.log](l2-group-20261226-145914/node-test-full.log)
- 机器结果：[node-test-exit.json](l2-group-20261226-145914/node-test-exit.json)

全量并发下出现 12 个失败文件：

1. `tests/integration/b03/perf-step25-red.test.js`
2. `tests/integration/b12/862-no-daily-global-round.test.mjs`
3. `tests/integration/backup/53-daily-retention-config.test.js`
4. `tests/integration/crawl/1033-connected-pairs.test.mjs`
5. `tests/integration/crawl/637-candidate-gate-recovery.test.mjs`
6. `tests/integration/image/80-static-jxl-chain.test.js`
7. `tests/integration/server/db.test.js`
8. `tests/integration/similarity/683-entry-drive.test.js`
9. `tests/unit/crawl/631-rescan-queues.test.mjs`
10. `tests/unit/perf/new-site-gate-stall.test.mjs`
11. `tests/unit/perf/panel-and-notifications-read-perf.test.mjs`
12. `tests/unit/similarity/685-paged-history.test.mjs`

## 串行隔离复跑

仅对上述 12 个失败文件及 Step 18–20 新契约逐文件执行 `node --test --test-concurrency=1 <file>`，每个文件使用独立数据目录与空闲端口。汇总见 [serial-recheck/summary.json](l2-group-20261226-145914/serial-recheck/summary.json)。

- 合计：`13 files / 41 tests / 34 pass / 7 fail / 0 cancelled / 0 skipped`
- 通过文件：`8`
- 稳定失败文件：`5`
- 全量并发失败后串行转绿：`7` 个文件、`21` 个测试全部通过
- Step 18–20 新契约：`tests/integration/similarity/step18-20.test.mjs`，`7/7` 通过，耗时 `2352.7031 ms`

| 文件 | 测试 | 通过 | 失败 | 退出码 | 归类 |
| --- | ---: | ---: | ---: | ---: | --- |
| `tests/integration/similarity/step18-20.test.mjs` | 7 | 7 | 0 | 0 | 阶段新契约 |
| `tests/integration/b03/perf-step25-red.test.js` | 8 | 8 | 0 | 0 | 并发后转绿 |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 1 | 1 | 0 | 0 | 并发后转绿 |
| `tests/integration/backup/53-daily-retention-config.test.js` | 2 | 2 | 0 | 0 | 并发后转绿 |
| `tests/integration/crawl/1033-connected-pairs.test.mjs` | 4 | 1 | 3 | 1 | 稳定失败 |
| `tests/integration/crawl/637-candidate-gate-recovery.test.mjs` | 5 | 4 | 1 | 1 | 稳定失败 |
| `tests/integration/image/80-static-jxl-chain.test.js` | 3 | 3 | 0 | 0 | 并发后转绿 |
| `tests/integration/server/db.test.js` | 1 | 0 | 1 | 1 | 稳定失败 |
| `tests/integration/similarity/683-entry-drive.test.js` | 1 | 0 | 1 | 1 | 稳定失败 |
| `tests/unit/crawl/631-rescan-queues.test.mjs` | 1 | 1 | 0 | 0 | 并发后转绿 |
| `tests/unit/perf/new-site-gate-stall.test.mjs` | 4 | 4 | 0 | 0 | 并发后转绿 |
| `tests/unit/perf/panel-and-notifications-read-perf.test.mjs` | 2 | 2 | 0 | 0 | 并发后转绿 |
| `tests/unit/similarity/685-paged-history.test.mjs` | 2 | 1 | 1 | 1 | 稳定失败 |

### 稳定失败事实

1. `tests/integration/crawl/1033-connected-pairs.test.mjs`（`1 pass / 3 fail`）
   - 三个用例在轮次已 `closed`、请求序列与 `similarityOk` 回执断言通过后，直接执行 `SELECT count(*) FROM similarity_pair`，实际 `0`、期望 `1`；失败位置为第 105、118 行。
2. `tests/integration/crawl/637-candidate-gate-recovery.test.mjs`（`4 pass / 1 fail`）
   - `released.length=2`、`pending.length=1` 已通过；随后直接统计 `similarity_pair` 中 `completed` 行数，实际 `0`、期望 `1`；失败位置为第 206 行。
3. `tests/integration/server/db.test.js`（`0 pass / 1 fail`）
   - 实际表清单比旧期望多出 `similarity_conversion`、`similarity_page`、`similarity_tile`；失败位置为第 108 行。
4. `tests/integration/similarity/683-entry-drive.test.js`（`0 pass / 1 fail`）
   - 轮次已完成且 `completedSeq=1` 已通过；随后直接统计 `similarity_pair` 的 `completed` 行数，实际 `0`、期望 `1`；失败位置为第 71 行。
5. `tests/unit/similarity/685-paged-history.test.mjs`（`1 pass / 1 fail`）
   - 行为与终态保护断言已通过；失败点为 `prepare.mock.callCount()` 实际 `4`、期望 `2`；失败位置为第 39 行。

上述 7 个失败测试均来自旧测试对稀疏表物理行数、表清单或 `prepare` 次数的假设。本报告只记录门禁事实，不作产品根因归属或测试修改。

## 浏览器与边界

- E2E：`none`。Step 18–20 改动为后端相似度持久化、迁移、备份/导入和原生矩阵读取，未发现受影响浏览器 spec。
- 未运行 L3、发布候选全量矩阵审计或真实桌面四轮采样；本轮不是发布候选门禁。
- 生产端口 `3001`：门禁前 PID `33508`，门禁后 PID `33508`，`sameProductionPid=true`；本门禁未启动、停止或重启生产服务。
- 隔离端口运行后监听数为 `0`；源 `dist` 元数据未变；隔离构建只写入 `D:\tmp\r275-l2-runner\dist`。
- 本门禁未打开或写入 `.data/r275.db`，只记录元数据；门禁窗口内其元数据因既有生产进程而变化，既有生产 PID `33508` 未变。
- 门禁前后 18 个候选源文件哈希未变（`candidateFilesUnchanged=true`），产品路径状态未变（`productPathsUnchanged=true`）；本轮只新增本证据目录与本报告。

## 最终判定

**FAIL（Step 18–20 阶段 L2）**。固定 runner、增量同步、只读规则表、16 项结构门禁、20 KB、`verify-readers`、隔离构建和 Step 18–20 新契约 `7/7` 均通过，但全量 Node 退出码为 `1`，串行隔离后仍有 5 个稳定失败文件、7 个失败测试。当前候选不能登记为 L2 PASS；需由 Astra 在明确授权范围内把旧测试的物理存储假设改为通用行为/契约断言，再重跑全核全量 L2。
