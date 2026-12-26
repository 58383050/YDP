# Group 独立 L2 门禁复验报告

2026-12-26 · Group (`group/group`) · HEAD `74485f3edf9e22e945e4436238be0b4569f67f89` + 当前未提交 Step 18–20 工作区 · Node `v24.21.0` · 默认并行度 `14`

## 结论

**Step 18–20 阶段 L2 门禁：PASS（保留全核计时/共享状态 WARNING）。**

- 固定隔离目录复用、24 个候选路径增量同步、B02/B04/B07 只读规则表、16 项结构门禁、20 KB 扫描、`verify-readers` 与隔离构建全部通过。
- 未设置并发上限的全核全量 Node 测试退出码为 `1`：`4285 tests / 4279 pass / 5 fail / 1 skipped / 0 cancelled`。
- 5 个全核失败文件均为明确计时、子进程启动/退出或共享目录扫描敏感用例；仅对这 5 个文件逐文件串行隔离复跑，结果 `5 files / 20 tests / 20 pass / 0 fail`。
- 无稳定失败文件，未归类失败为 `0`。Step 18–20 新契约与五个已整改旧测试文件均未进入全核失败清单，判定在全核运行中通过。
- 保留全核并发下的 5 个计时/共享状态 WARNING；本轮不是 L3 发布候选验收。

## 固定隔离目录与增量同步

- 固定工作目录：`D:\tmp\r275-l2-runner`；已存在并复用，`initializedThisRun=false`、`reusedExistingDirectory=true`、`fullCopyPerformedThisRun=false`。未新建时间戳 runner，未全量复制工作区。
- 依据 `artifacts/refactor/step-18-20/fix-20261226/scope.txt` 检查 `24` 个候选路径，仅复制 `6` 个变化或新增文件：
  - `tests/integration/crawl/1033-connected-pairs.test.mjs`
  - `tests/integration/crawl/637-candidate-gate-recovery.test.mjs`
  - `tests/integration/server/db.test.js`
  - `tests/integration/similarity/683-entry-drive.test.js`
  - `tests/unit/similarity/685-paged-history.test.mjs`
  - `tests/helpers/completed-pairs.mjs`
- 24 个候选文件逐个 SHA-256 与源工作区一致；`src`、`tests`、`tools` 树摘要一致，文件数分别为 `713`、`1536`、`28`。见 [sync.json](group-l2-recheck-20261226-151501/sync.json) 与 [candidate-hashes.json](group-l2-recheck-20261226-151501/candidate-hashes.json)。
- `node_modules` 为固定 runner 内指向源工作区的 junction。
- B02/B04/B07 的 `rule-table.md` 与 `fill.json` 共 6 个规则输入均存在、只读，门禁前后 SHA-256 未变，本轮未重新复制。见 [preloaded-rules.json](group-l2-recheck-20261226-151501/preloaded-rules.json)。
- 本轮隔离端口 `16504`；隔离数据目录：`artifacts/refactor/step-18-20/group-l2-recheck-20261226-151501/node-data`；隔离构建物：`D:\tmp\r275-l2-runner\dist`。

## 命令与退出码

```powershell
node artifacts/refactor/step-18-20/group-l2-recheck-20261226-151501/sync-fixed-runner.mjs "D:\program files\tools\codeg-YDP" "D:\program files\tools\codeg-YDP\artifacts\refactor\step-18-20\group-l2-recheck-20261226-151501" "D:\tmp\r275-l2-runner"
# exit 0

node artifacts/refactor/step-18-20/l2-group-20261226-145914/run-structure.mjs "D:\program files\tools\codeg-YDP" "D:\program files\tools\codeg-YDP\artifacts\refactor\step-18-20\group-l2-recheck-20261226-151501" "D:\tmp\r275-l2-runner"
# exit 0

node artifacts/refactor/step-18-20/l2-group-20261226-145914/run-node-tests.mjs "D:\tmp\r275-l2-runner" "D:\program files\tools\codeg-YDP\artifacts\refactor\step-18-20\group-l2-recheck-20261226-151501"
# exit 1（全核并发下 5 个计时/共享状态敏感失败）

node artifacts/refactor/step-18-20/l2-group-20261226-145914/run-serial-rechecks.mjs "D:\tmp\r275-l2-runner" "D:\program files\tools\codeg-YDP\artifacts\refactor\step-18-20\group-l2-recheck-20261226-151501"
# exit 0（仅 5 个计时/共享状态敏感文件，20/20 通过）

node artifacts/refactor/step-18-20/group-l2-recheck-20261226-151501/finalize-gate.mjs "D:\program files\tools\codeg-YDP" "D:\program files\tools\codeg-YDP\artifacts\refactor\step-18-20\group-l2-recheck-20261226-151501"
# exit 0
```

结构、全量与串行编排复用已审查的通用 runner 脚本；输入、隔离端口、数据目录和证据均指向本轮新目录。

## 结构门禁

`16/16` 项退出码为 `0`：`git diff --check`、`git diff --cached --check`、批次计划、排期、决策台账、`verify-readers`、禁声扫描、JXL 预检、gallery-dl 版本、包检查、B02/B04/B07 规则表检查、20 KB 代码扫描、`export-contract` 与隔离构建。原始结果见 [structure-results.json](group-l2-recheck-20261226-151501/structure-results.json)。

| 检查 | 退出码 | 关键结果 |
| --- | ---: | --- |
| `verify-readers` | `0` | `PASS ZERO-READER keys=2662` |
| 20 KB 代码扫描 | `0` | 检查 `2077` 个文件，上限 `20000` 字节，违规 `0` |
| 隔离 `npm run build` | `0` | `built in 18.06s` |
| B02 / B04 / B07 规则表 | `0 / 0 / 0` | PASS |
| `export-contract` | `0` | PASS |

原始日志见 [verify-readers.log](group-l2-recheck-20261226-151501/logs/verify-readers.log)、[code-size.log](group-l2-recheck-20261226-151501/logs/code-size.log) 与 [build.log](group-l2-recheck-20261226-151501/logs/build.log)。

## 全核全量 Node 测试

执行命令未设置 `--test-concurrency` 上限：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 隔离端口：`16504`；数据目录：`artifacts/refactor/step-18-20/group-l2-recheck-20261226-151501/node-data`
- `node:os.availableParallelism() = 14`
- 退出码：`1`
- 计数：`4285 tests / 4279 pass / 5 fail / 1 skipped / 0 cancelled`
- 耗时：`484657 ms`
- 原始日志：[node-test-full.log](group-l2-recheck-20261226-151501/node-test-full.log)
- 机器结果：[node-test-exit.json](group-l2-recheck-20261226-151501/node-test-exit.json)

全核并发下出现 5 个失败文件、5 个失败测试：

1. `tests/integration/b03/perf-step25-red.test.js`：`P25-01` 的快捷键目标到首封面计时预算失败（计时敏感）。
2. `tests/integration/b12/862-no-daily-global-round.test.mjs`：启动探针在 800 ms 窗口内未观察到预期增量轮（启动计时敏感）。
3. `tests/integration/image/80-static-jxl-chain.test.js`：截断 JXL 预览在高负载下返回 `200`、期望 `502`（JXL 子进程/并发时序敏感）。
4. `tests/integration/library/scanner.test.js`：共享库目录重扫未在并发负载下返回新增画师（共享目录/扫描时序敏感）。
5. `tests/unit/b11/28-no-auto-hibernate.test.mjs`：`/api/exit` 的 `fetch` 在子进程并发退出时出现 `ECONNRESET`（子进程启动/退出时序敏感）。

以上仅记录失败事实，不替代 Astra 的根因归属。

## 串行隔离复跑

仅对上述 5 个明确计时/共享状态敏感文件逐文件执行：

```text
node --test --test-concurrency=1 <file>
```

每个文件使用独立数据目录与空闲端口。汇总见 [serial-recheck/summary.json](group-l2-recheck-20261226-151501/serial-recheck/summary.json)。

- 合计：`5 files / 20 tests / 20 pass / 0 fail / 0 skipped / 0 cancelled`
- 全核失败后串行转绿：`5 files / 20 tests`
- 稳定失败：`0`
- 未归类全核失败：`0`

| 文件 | 测试 | 通过 | 失败 | 退出码 |
| --- | ---: | ---: | ---: | ---: |
| `tests/integration/b03/perf-step25-red.test.js` | 8 | 8 | 0 | 0 |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 1 | 1 | 0 | 0 |
| `tests/integration/image/80-static-jxl-chain.test.js` | 3 | 3 | 0 | 0 |
| `tests/integration/library/scanner.test.js` | 6 | 6 | 0 | 0 |
| `tests/unit/b11/28-no-auto-hibernate.test.mjs` | 2 | 2 | 0 | 0 |

## Step 18–20 契约与五个整改旧测试

- `tests/integration/similarity/step18-20.test.mjs`（7 个测试）未进入全核失败清单，判定在全核运行中通过；未对其单独串行复跑。
- 五个整改旧测试文件均未进入全核失败清单，判定在全核运行中通过：
  - `tests/integration/crawl/1033-connected-pairs.test.mjs`
  - `tests/integration/crawl/637-candidate-gate-recovery.test.mjs`
  - `tests/integration/server/db.test.js`
  - `tests/integration/similarity/683-entry-drive.test.js`
  - `tests/unit/similarity/685-paged-history.test.mjs`
- 这五个文件不属于计时/共享状态敏感用例，因此按本轮要求未额外串行复跑。

## 浏览器、生产与边界

- E2E：`none`。Step 18–20 改动为后端相似度持久化、迁移、备份/导入和原生矩阵读取，未发现受影响浏览器 spec。
- 生产端口 `3001`：门禁前 PID `33508`，门禁后 PID `33508`，`sameProductionPid=true`；本轮未启动、停止或重启生产服务。
- 本轮未打开或写入 `.data/r275.db`，仅记录其元数据；门禁窗口内元数据发生变化，既有生产 PID `33508` 前后未变。
- 隔离端口运行后监听数为 `0`；源 `dist` 元数据未变；隔离构建只写入 `D:\tmp\r275-l2-runner\dist`。
- 门禁前后 24 个候选源文件哈希未变（`candidateFilesUnchanged=true`），产品路径状态未变（`productPathsUnchanged=true`）；本轮只新增证据目录与本报告。
- 未运行 L3、发布候选全量矩阵审计或真实桌面四轮采样；本轮结果不能替代 L3。

## 最终判定

**PASS（Step 18–20 阶段 L2，附全核计时/共享状态 WARNING）。**

固定 runner、增量同步、只读规则表、16 项结构门禁、20 KB、`verify-readers`、隔离构建、Step 18–20 契约、五个整改旧测试和 5 个计时/共享状态敏感文件的串行隔离复跑均通过；不存在稳定失败或未归类失败。全核全量退出码 `1` 仅由 5 个并发时序敏感用例触发，已按门禁规则单独串行复跑并全部通过。
