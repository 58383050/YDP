# Group 独立 L2 门禁事实报告

2026-12-26 · Group (`group/group`) · HEAD `552557f3e026f524a7c7cc1647b8237569ad3868` + 当前未提交 Step 21 工作区 · Node `v24.21.0` · 默认并行度 `14`

## 结论

**Step 21 阶段 L2 门禁：PASS。**

- 固定隔离目录 `D:\tmp\r275-l2-runner` 复用成功；按 11 个 Step 21 路径增量同步，未新建时间戳 runner，未全量复制。
- B02/B04/B07 的规则表与 `fill.json` 共 6 个输入保持只读，门禁前后 SHA-256 未变。
- 16 项结构门禁、20 KB 扫描、`verify-readers`、隔离构建全部退出码 `0`。
- 全核全量 Node 未设置并发上限：`4291 tests / 4274 pass / 16 fail / 1 skipped / 0 cancelled`，退出码 `1`。16 个失败全部来自 8 个计时/共享状态敏感文件。
- 仅对这 8 个失败文件及 Step 21 的 2 个定向契约文件做独立数据目录、独立端口的串行隔离复跑：`10 files / 34 tests / 34 pass / 0 fail / 0 skipped / 0 cancelled`。没有稳定串行失败。
- Step 21 新契约 `6/6`，修改后的指纹缓存复用契约 `1/1`，均通过。

## 固定隔离目录与输入

- 固定工作目录：`D:\tmp\r275-l2-runner`，已存在并复用；`initializedThisRun=false`、`reusedExistingDirectory=true`、`fullCopyPerformedThisRun=false`。
- 按 [scope.txt](scope.txt) 增量同步 11 个路径：`checked=11`、`copied=11`、`unchanged=0`。同步后 11 个候选文件逐个 SHA-256 与源工作区一致，`src`、`tests`、`tools` 三棵树摘要一致。见 [sync.json](l2-group-20261226-153806/sync.json) 与 [candidate-hashes.json](l2-group-20261226-153806/candidate-hashes.json)。
- 隔离端口：`16343`；隔离数据目录：`artifacts/refactor/step-21/l2-group-20261226-153806/node-data`；隔离构建物：`D:\tmp\r275-l2-runner\dist`。见 [isolation.json](l2-group-20261226-153806/isolation.json)。
- B02/B04/B07 只读输入：

| 输入 | 字节 | SHA-256 | 只读 | 前后未变 |
| --- | ---: | --- | --- | --- |
| `artifacts/B02/rule-table.md` | 157404 | `161E6F362457C7346725F45B852E88022A63D7D92E9D3FC30411326FFADF05D8` | 是 | 是 |
| `artifacts/B02/fill.json` | 120907 | `E44C7500F9F259C262DCF172450B71FB529D34CA377E09A230BFC70B4A35CC1D` | 是 | 是 |
| `artifacts/B04/rule-table.md` | 885516 | `B27EEBC6FEB21D28D3BBE2E8B11DFE7C1036BEB73AC0455845078991D1E55249` | 是 | 是 |
| `artifacts/B04/fill.json` | 339192 | `9428FB96366391D95654EB5B35756082ED0A6F465297414F3FB87267DE1DA053` | 是 | 是 |
| `artifacts/B07/rule-table.md` | 44138 | `91CADB4EB9C4A41EF63D2521F66A9EA9C2575B49F6A20C3016AA0BDA6D4ED08B` | 是 | 是 |
| `artifacts/B07/fill.json` | 23314 | `E1008C1F31DBB8093FB1908E274F87C9856710F4364964058E52617ABD021384` | 是 | 是 |

原始记录见 [preloaded-rules.json](l2-group-20261226-153806/preloaded-rules.json) 与 [summary.json](l2-group-20261226-153806/summary.json)。

## 结构门禁

逐项退出码见 [structure-exits.tsv](l2-group-20261226-153806/structure-exits.tsv)，机器结果见 [structure-results.json](l2-group-20261226-153806/structure-results.json)。

| 检查 | 退出码 | 结果 |
| --- | ---: | --- |
| `git diff --check` / `git diff --cached --check` | `0 / 0` | PASS |
| 批次计划、有效排期、决策台账、无详情壳扫描 | `0` | PASS |
| `verify-readers` | `0` | PASS，`PASS ZERO-READER keys=2667` |
| B02 / B04 / B07 规则表检查 | `0 / 0 / 0` | PASS |
| 20 KB 代码扫描 | `0` | PASS，检查 `2079` 个文件，上限 `20000` 字节，违规 `0` |
| `export-contract` | `0` | PASS |
| 隔离 `npm run build` | `0` | PASS，`built in 18.55s` |
| JXL 预检、gallery-dl 版本、包检查 | `0` | PASS |

结构门禁合计 `16/16` 项退出码为 `0`。`verify-readers` 原始日志见 [verify-readers.log](l2-group-20261226-153806/logs/verify-readers.log)，20 KB 原始输出见 [code-size.log](l2-group-20261226-153806/logs/code-size.log)，构建日志见 [build.log](l2-group-20261226-153806/logs/build.log)。

## 全核全量 Node

执行命令未设置 `--test-concurrency` 上限：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 隔离端口：`16343`；数据目录：`artifacts/refactor/step-21/l2-group-20261226-153806/node-data`
- `node:os.availableParallelism() = 14`
- 退出码：`1`
- 计数：`4291 tests / 4274 pass / 16 fail / 1 skipped / 0 cancelled`
- 耗时：`524157.1317 ms`
- 原始日志：[node-test-full.log](l2-group-20261226-153806/node-test-full.log)
- 机器结果：[node-test-exit.json](l2-group-20261226-153806/node-test-exit.json)

全量并发下出现 8 个失败文件、16 个失败测试：

1. `tests/integration/b03/perf-step25-red.test.js` — 1 fail
2. `tests/integration/b12/862-no-daily-global-round.test.mjs` — 1 fail
3. `tests/integration/image/80-static-jxl-chain.test.js` — 1 fail
4. `tests/integration/platform/239-clash-probe-kernel.test.mjs` — 2 fail
5. `tests/integration/settings/532-display-prefs.test.mjs` — 3 fail
6. `tests/integration/settings/532-thumb-sample.test.mjs` — 4 fail
7. `tests/integration/settings/84-preference-apply-validates-once.test.mjs` — 3 fail
8. `tests/unit/perf/panel-and-notifications-read-perf.test.mjs` — 1 fail

唯一跳过项为既有 `504 real X cookie through encrypted storage and native worker`，不计作通过。

## 串行隔离复跑

仅对上述 8 个失败文件，以及 Step 21 新增/修改的 2 个契约文件，逐文件执行 `node --test --test-concurrency=1 <file>`；每个文件使用独立数据目录与空闲端口。汇总见 [serial-recheck/summary.json](l2-group-20261226-153806/serial-recheck/summary.json)。

- 合计：`10 files / 34 tests / 34 pass / 0 fail / 0 skipped / 0 cancelled`
- 通过文件：`10`；稳定失败文件：`0`；全核失败后串行转绿文件：`8`
- 全部 8 个全核失败文件在串行隔离下均退出 `0`，因此未留下稳定失败项。
- Step 21 新契约 `tests/integration/image/step21.test.mjs`：`6/6` 通过，耗时 `1929.1249 ms`。
- 修改后的 `tests/unit/similarity/681-fingerprint-reuse.test.mjs`：`1/1` 通过，耗时 `259.2359 ms`。

Step 21 契约覆盖：单图指纹字节与统计、混合批量与坏输入拒绝、真实静态 JXL、静态 GIF 动图排除与截断恢复、并发偏移视图独立指纹、方向/透明/AVIF/WebP 封面尺寸与质量 82、同字节在途缓存复用和内容变化重算。

## 浏览器与边界

- E2E：`none`。Step 21 改动为原生图像解码、封面缩放与指纹计算，未改变浏览器路由或 UI 契约，未发现受影响浏览器 spec。
- 未调用 `tools/validate.mjs l2`：其内置测试计划固定写入 `--test-concurrency=1`，与“全量 Node 默认全核并发”要求冲突。本轮在固定隔离目录直接执行了同等的 16 项结构门禁、隔离构建与全核 Node。
- 生产端口 `3001`：门禁前 PID `33508`，门禁后 PID `33508`，`sameProductionPid=true`；本门禁未启动、停止或重启生产服务。
- 隔离端口运行后监听数为 `0`；源 `dist` 元数据未变；隔离构建只写入 `D:\tmp\r275-l2-runner\dist`。
- 本门禁未打开或写入 `.data/r275.db`，只记录元数据；门禁窗口内其元数据因既有生产进程而变化，既有生产 PID `33508` 未变。
- 门禁前后 11 个候选源文件哈希未变，产品路径状态未变；Group 未修改 Step 21 产品代码或测试。
- 本轮未运行 L3、发布候选全量矩阵审计或真实桌面四轮采样，不据此宣称整体验收或发布通过。

## 最终判定

**PASS（Step 21 阶段 L2）**。固定 runner 复用与增量同步、只读规则表、16 项结构门禁、20 KB、`verify-readers`、隔离构建、Step 21 新契约 `6/6` 和修改后的缓存契约 `1/1` 均通过；全核全量 Node 的 16 个失败全部在对应的 8 个计时/共享状态敏感文件独立串行复跑中转绿，无稳定失败。剩余为 L3/发布候选门禁与真实桌面验收，不属于本轮 L2 结论。
