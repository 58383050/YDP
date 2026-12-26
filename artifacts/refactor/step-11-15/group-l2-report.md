# Group 独立 L2 阶段门禁报告

2026-12-26 · Group (`group/group`) · HEAD `13ce379fb605cdd1acd21f4c4469dc639ac09405` + 当前未提交 Step 11–15 工作树 · Node `v24.21.0` · 14 核

## 结论

**FAIL。** 机械结构门禁全部通过，但全量 Node 与串行隔离复跑均存在 Step 11–15 直接相关的稳定失败，不能登记为 L2 PASS。

- 全核全量 Node：退出码 `1`，`4266 tests / 4253 pass / 12 fail / 1 skipped / 0 cancelled`，耗时 `453326.14 ms`。
- 串行隔离复跑：11 个文件（10 个全量失败文件 + 新增 Step 11–15 用例），`54 tests / 50 pass / 4 fail / 0 skipped`；9 个文件通过，2 个文件稳定失败。
- 稳定失败为 `tests/integration/platform/594-gallery-native.test.mjs`（1 fail）和 `tests/integration/platform/594-worker-idle.test.mjs`（3 fail）。
- 新增 `tests/integration/platform/step11-15.test.mjs` 串行复跑 `19/19` 通过，但不能抵消既有平台契约的稳定失败。
- 结构门禁 16/16 项退出码均为 `0`；20 KB 扫描、`verify-readers`、隔离构建全部通过。

## 隔离边界

- 隔离副本：`D:\tmp\r275-l2-step-11-15-group-20261226-132252`
- 隔离端口：`16488`
- 隔离数据目录：`artifacts/refactor/step-11-15/l2-group-20261226-132252/node-data`
- 隔离构建物：`D:\tmp\r275-l2-step-11-15-group-20261226-132252\dist`
- 源工作树与隔离副本的 `src`、`tests`、`tools` 树哈希一致；12 个 Step 11–15 候选文件逐一哈希一致，见 [candidate-hashes.json](l2-group-20261226-132252/candidate-hashes.json)。
- B02/B04/B07 的 `rule-table.md` 与 `fill.json` 共 6 个文件已预置到隔离副本并设为只读；运行后复核全部仍为只读、SHA-256 未变，见 [preloaded-rules.json](l2-group-20261226-132252/preloaded-rules.json) 与 [summary.json](l2-group-20261226-132252/summary.json)。
- 生产端口 `3001`：门禁前 PID `33508`，门禁后 PID `33508`，`sameProductionPid=true`。本门禁未启动、停止或重启生产服务。
- 隔离端口运行后监听数为 `0`；源 `dist` 元数据未变；源产品路径状态未变。`.data/r275.db` 未被本门禁打开或写入，只记录元数据；既有生产进程仍可能使其元数据变化。见 [prestate.json](l2-group-20261226-132252/prestate.json) 与 [poststate.json](l2-group-20261226-132252/poststate.json)。
- 未运行 `validate.mjs l2`：其内置 `npm test` 固定 `--test-concurrency=1`，与本轮“全量 Node 默认全核并发”要求冲突。本轮在隔离副本中执行了同等 L2 结构门禁、隔离构建与直接全核 Node，并按要求预置 B02/B04/B07 只读规则表。

## 全仓结构门禁

16/16 项退出码为 `0`，逐项结果见 [structure-exits.tsv](l2-group-20261226-132252/structure-exits.tsv) 与 [structure-results.json](l2-group-20261226-132252/structure-results.json)，原始日志见 [logs](l2-group-20261226-132252/logs)。

- `git diff --check` / `git diff --cached --check`：`0 / 0`
- 批计划、排期、决策台账、结构扫描：全部 `0`
- `verify-readers`：`0`，`PASS ZERO-READER keys=2649`
- B02 / B04 / B07 规则表检查：`0 / 0 / 0`
- 20 KB 全仓代码扫描：`0`，检查 `2069` 文件，上限 `20000` 字节，违规 `0`
- `export-contract`：`0`，保留既有 `missing seq: 124,125`
- 隔离 `npm run build`：`0`，`16.69s`
- JXL 预检、gallery-dl 版本检查、禁壳扫描、包检查：全部 `0`

## 全量 Node（全核默认并发）

命令未设置 `--test-concurrency`：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 默认并行度：`node:os.availableParallelism() = 14`
- 退出码：`1`
- 计数：`4266 tests / 4253 pass / 12 fail / 1 skipped / 0 cancelled`
- 原始日志：[node-test-full.log](l2-group-20261226-132252/node-test-full.log)
- 机器结果：[node-test-exit.json](l2-group-20261226-132252/node-test-exit.json)

全量并发下共有 10 个文件、12 个用例失败：

1. `tests/integration/b03/perf-step25-red.test.js`：1 个性能阈值失败。
2. `tests/integration/b12/862-no-daily-global-round.test.mjs`：1 个启动轮次断言失败。
3. `tests/integration/backup/6-managed-tags-evidence.test.mjs`：1 个固定端口 `9077` 的 `EADDRINUSE`。
4. `tests/integration/download/723-duplicate-request-route.test.js`：1 个种子请求断言失败。
5. `tests/integration/library/scanner.test.js`：1 个扫描结果断言失败。
6. `tests/integration/platform/594-gallery-native.test.mjs`：1 个真实提取器时序契约失败。
7. `tests/integration/platform/594-worker-idle.test.mjs`：3 个池、复用、退出结果契约失败。
8. `tests/integration/platform/821-worker-rate.test.mjs`：1 个并发计时断言失败。
9. `tests/unit/perf/new-site-gate-stall.test.mjs`：1 个 `62.33 ms > 60 ms` 性能阈值失败。
10. `tests/unit/perf/panel-and-notifications-read-perf.test.mjs`：1 个 `70.7 ms > 60 ms` 性能阈值失败。

## 串行隔离复跑

仅对 10 个全量失败文件及明确包含计时/进程/共享状态的新增 Step 11–15 文件逐文件串行复跑，每文件使用独立数据目录和端口。汇总见 [serial-recheck/summary.json](l2-group-20261226-132252/serial-recheck/summary.json)。

- 合计：11 文件，`54 tests / 50 pass / 4 fail / 0 skipped`
- 通过的 9 个文件：Step 11–15 新增用例、`821-worker-rate`、`perf-step25-red`、`862-no-daily-global-round`、`6-managed-tags-evidence`、`723-duplicate-request-route`、`scanner`、`new-site-gate-stall`、`panel-and-notifications-read-perf`。
- 新增 Step 11–15：`19 tests / 19 pass / 0 fail`，日志见 [step11-15 串行日志](l2-group-20261226-132252/serial-recheck/tests__integration__platform__step11-15.test.mjs/test.log)。
- 上述 8 个既有测试文件及新增 Step 11–15 文件串行均通过，说明其在全量并发下的失败属于端口/共享状态/计时噪声，不计作稳定产品失败。

### 稳定失败 1：真实提取器时序契约

- 文件：`tests/integration/platform/594-gallery-native.test.mjs`
- 结果：`5 pass / 1 fail`
- 用例：`594 real extractor timing and authenticated transport preserve response facts`
- 原始错误：Python `TypeError: 'NoneType' object is not callable`，退出码 `1 !== 0`。
- 事实关联：当前 `gallery-worker.py` 的 `configure()` 将 `sleep-429` 设为 `0`；该用例仍对提取器 `_interval_429()` 做非空返回与间隔断言。
- 日志：[串行原始日志](l2-group-20261226-132252/serial-recheck/tests__integration__platform__594-gallery-native.test.mjs/test.log)

### 稳定失败 2：Python 工作池、复用与中断结果契约

- 文件：`tests/integration/platform/594-worker-idle.test.mjs`
- 结果：`0 pass / 3 fail`
- 用例 1：`594 busy workers do not evict a warm independent route`
  - 25 个并发请求在容量 `8`、队列上限 `64` 的有界池中等待；该用例等待 180 秒后以 `gallery_unavailable` 失败。
- 用例 2：`594 serial gallery requests reuse one worker across account and origin changes`
  - 实际创建 `3` 个 worker，期望 `1` 个。当前 worker key 已包含 `query.auth`，与凭据隔离实现一致，但现有契约测试未同步，门禁仍判定失败。
- 用例 3：`821 R34 worker settles each actual HTTP attempt including an interrupted send`
  - 实际 `outcome: 'read_failed'`，期望 `outcome: 'connection'`。当前异常退出路径统一抛出 `read_failed`，原有退出码到 `connection` 的映射已被移除。
- 日志：[串行原始日志](l2-group-20261226-132252/serial-recheck/tests__integration__platform__594-worker-idle.test.mjs/test.log)

## 浏览器与范围

- E2E：`none`。Step 11–15 改动为平台探活分类、故障切换和 Python 工作池契约，没有受影响浏览器规格；按 L2 规则显式登记。
- 未运行 L3、发布候选全量矩阵审计或真实桌面四轮采样；本轮不是发布候选门禁。
- 未修改任何产品代码、测试或生产库；只在本轮新证据目录与指定报告路径写入 Group 证据。

## 交接

结构门禁与新增 Step 11–15 用例通过，但全量 Node 退出 `1`，且 4 个平台契约失败在串行隔离下稳定复现。需由 Astra/主控处理：

1. 对齐 `594-gallery-native` 与当前 `sleep-429=0` 的契约，或恢复提取器自身限速配置。
2. 对齐 `594-worker-idle` 的有界池容量/排队与凭据隔离测试预期。
3. 恢复 R34 中断发送等异常退出到 `connection` 的结果映射，或完成对应业务裁决。

当前候选未验收、未发布。
