# R275 极限性能优化 Step 4：L2/L3 全量门禁与性能前后实测事实报告

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-21
- 状态：**门禁未通过（L2 FAIL / L3 FAIL）；性能对比已采集；未验收；未发布**
- 隔离门禁副本：`D:\tmp\r275-step4-gates-20261221-122414\repo`
- 隔离性能根目录：`D:\tmp\r275-perf-step4-after-20261221`
- 证据根目录：`artifacts/B03/circle-y123-20261218/perf-step4-gates/`
- Step 2 基线：`artifacts/B03/circle-y123-20261218/perf-step2-facts/summary/aggregate.json`
- 优化后聚合：`artifacts/B03/circle-y123-20261218/perf-step4-gates/performance/after-aggregate.json`
- 前后对比机器结果：`artifacts/B03/circle-y123-20261218/perf-step4-gates/performance/after-vs-step2.json`

本报告只记录本轮隔离实测事实。性能数字包含默认开启的轻量诊断日志；没有单独采集“关闭诊断”的对照组，因此不把差异全部归因于某一次代码优化。

## 1. 结论摘要

1. **P25 性能入口：8/8 PASS。**
2. **性能诊断日志：2/2 PASS。**
3. **L2：FAIL。** 构建、结构、原件记录、20 KB 限制通过；全仓 Node 为 `4235 tests / 4227 pass / 7 fail / 1 skipped`。
4. **L3：FAIL。** 在 Node 阶段因同一组 7 个失败中止，正式 L3 Playwright 未进入。独立补充全量 E2E 为 `506 expected / 1 unexpected / 0 skipped / 0 flaky`，唯一失败为 `phase5-error-history.spec.js` 30 秒超时；定向复跑 `3/3 PASS`，但不能据此改写 L3 结论。
5. **性能结论为“部分改善、部分回退，不能判定整体达标”。**
   - 改善明显：S3 后台任务状态下的可交互、首封面、详情、翻页；S2 高缓存画家 10 封面 wall；S4 快速切换 p50/排队时长；S6 32/256/512 批处理总耗时；S7 idle 后存活 Python 进程数。
   - 明确回退或未改善：S0 启动到 health、首个 waterfall；冷启动 event loop p99/max；S2 高缓存首封面 p95 与低缓存 10 封面 p95 离群值；S3 初始加载；S4 rapid p95 与 warm p50；S6 128 总耗时；S7 每轮 spawn 数仍为 87。

## 2. 隔离、源库与工作树完整性

### 2.1 环境

- Windows 10 10.0.19045，AMD Ryzen 7 4800H，7 核 / 14 逻辑处理器，34,222,706,688 bytes 内存。
- Node.js `v24.21.0`，Python `3.10.3`，`gallery-dl 1.32.22`。
- 环境记录：`perf-step4-gates/performance/environment-after.json`。

### 2.2 源库与工作树

源库前后三个文件的字节数、mtime、SHA-256 全部一致：

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `.data/r275.db` | 3,375,947,776 | `9875F3E2C4C0BA2179FE95B0BCDF583DD01D9D9DE6751996B0BE4BE0D59E1C44` |
| `.data/r275.db-wal` | 991,045,432 | `54DEFE1C34A7087E7C31B9D66D3EE590F121F129E6BBDA2E3BE4EB9273CE5C47` |
| `.data/r275.db-shm` | 1,933,312 | `104E76CE9E3328C6AAF0B491C93F61F3A30C441F19B5251A6C00CC6BE22F8DE2` |

- 证据：`perf-step4-gates/integrity/source-db-before.json`、`source-db-after.json`、`source-db-comparison.json`。
- 本轮前后 `git status --short --branch`、`git log -5 --oneline`、`git diff -- src tests .data` 完全一致；`git diff --cached -- src tests .data` 为空。记录见 `worktree-target-comparison.json`。
- 检查时 3001 端口无监听；未启动或重启生产服务。记录见 `production-port-3001.json`。
- 本轮没有修改 `src/`、`tests/`、`.data/r275.db` 或业务代码；只新增本报告和 `perf-step4-gates/` 证据。

## 3. 门禁结果

### 3.1 P25 与诊断日志测试

| 测试 | 命令 | 结果 | 证据 |
| --- | --- | --- | --- |
| P25 性能入口 | `node --test tests/integration/b03/perf-step25-red.test.js` | **8 tests / 8 pass / 0 fail** | `perf-step4-gates/p25/perf-step25-red-run.txt` |
| 性能诊断日志 | `node --test tests/unit/perf/diagnostics.test.mjs` | **2 tests / 2 pass / 0 fail** | `perf-step4-gates/diagnostics/diagnostics-run.txt` |

两项均在隔离副本运行，未指向生产数据目录。

### 3.2 L2

- 命令：
  `node tools/validate.mjs l2 --batch B03 --snapshot artifacts/B03/circle-y123-20261218/perf-step4-gates/l2/contract.json --e2e none --evidence artifacts/B03/circle-y123-20261218/perf-step4-gates/l2/run1`
- 退出码：`1`；状态：`fail`；耗时：`1,474,602 ms`。
- 结构检查：2,051 个文件通过 20 KB 检查；原件包、冻结原件、当前 UI 参考文件校验通过。
- 隔离构建：PASS，`✓ built in 16.18s`。
- 全仓 Node：`4235 tests / 4227 pass / 7 fail / 1 skipped / 0 todo`。

7 个失败：

1. `tests/integration/b12/862-no-daily-global-round.test.mjs:26`：启动只登记一次增量轮，不注册每日全局新一轮定时器。
2. `tests/integration/import/779-r2-roundtrip.test.js:169`（running crawl）：`executor.ensureBatch is not a function`。
3. `tests/integration/import/779-r2-roundtrip.test.js:169`（closed crawl）：同上。
4. `tests/integration/similarity/round.test.js:68`：预期 `completed`，实际 `running`。
5. `tests/unit/similarity/683-cooperative-scan.test.mjs:31`：`executor.ensureBatch is not a function`。
6. `tests/unit/similarity/683-cooperative-scan.test.mjs:49`：预期 `true`，实际 `false`。
7. `tests/unit/similarity/683-extension-settle.test.js:105`：抛出 `comparator failure`。

唯一跳过项：`504 real X cookie through encrypted storage and native worker`，原因 `SKIP`，未计作通过。

证据：`perf-step4-gates/l2/run1/validation.json`、`report.md`、`logs/node-test-full.log`。

### 3.3 L3

- 命令：
  `node tools/validate.mjs l3 --batch B03 --snapshot artifacts/B03/circle-y123-20261218/perf-step4-gates/l3/contract.json --evidence artifacts/B03/circle-y123-20261218/perf-step4-gates/l3/run1`
- 退出码：`1`；状态：`fail`；耗时：`1,462,906 ms`。
- 隔离构建 PASS（`✓ built in 15.47s`）；结构、原件、20 KB 检查 PASS。
- 全仓 Node 同样为 `4235 / 4227 pass / 7 fail / 1 skipped`，失败集合与 L2 完全一致；因 Node 阶段失败，正式 L3 Playwright 未执行。

为补充事实，独立运行全量 E2E：

- 命令：`node tools/validate.mjs e2e --evidence artifacts/B03/circle-y123-20261218/perf-step4-gates/l3/e2e-supplemental`
- 退出码：`1`；`507` 项：`506 expected / 1 unexpected / 0 skipped / 0 flaky`。
- 唯一失败：`tests/e2e/artist-panel/phase5-error-history.spec.js:102`，标题 `1054/F-05 主行显示当前错误与合计次数，旧失败不出现在主行入口`，`timedOut`，约 `30039 ms`。
- 定向复跑该 spec：退出码 `0`，`3 expected / 0 unexpected`，但只作为补充证据，不改写 L3 FAIL。

未执行的真实发布边界：真实桌面快捷方式 T+0/T+5/T+10/T+15 采样、全站点逐端口人工审查、最终人工验收。因此本轮没有发布候选结论，也未发布。

证据：`perf-step4-gates/l3/run1/validation.json`、`l3/e2e-supplemental/validation.json`、`l3/e2e-supplemental/logs/playwright.log`、`l3/e2e-retry-phase5/validation.json`。

## 4. 性能前后实测

### 4.1 口径与样本数

- Step 2 基线样本：S0 5 轮（4×60 秒 + 1×600 秒）、S2 5 轮、S3 5 轮、S4 5 轮、S6 每规模 5 轮、S7 5 轮。
- 优化后样本：S0 3 轮（均 60 秒）、S2 3 轮、S3 3 轮、S4 2 轮、S6 每规模 3 轮、S7 2 轮。
- 所有百位分位数为实测聚合；样本数不同，尤其 steady event loop、长时间 working set、S4/S7 尾部指标不能视为严格同分布对比。
- S2 已按 Step 2 口径对齐：高缓存画家 `24`、低缓存画家 `922`、`922-purged`。每轮切换前审计均为 `24=40/40`、`922=0/40`；第 2、3 轮启动前分别清除 922 的 78、81 组 meta/bin。未使用此前不匹配的 `922/490` 数据做 Step 2 S2 对比。
- 原始性能证据已归档到 `perf-step4-gates/performance/runs/`（排除 browser-profile），聚合与脚本位于同目录。

### 4.2 S0：双击启动、并发、CPU 与 event loop

| 指标 | Step 2 基线 | 优化后 | 变化 |
| --- | ---: | ---: | --- |
| 启动到首个 health p50 / p95 | 7266.797 / 7639.002 ms | 9057.626 / 10190.769 ms | +24.6% / +33.4% |
| 首个 `/api/waterfall` p50 / p95 | 1864.433 / 2428.150 ms | 2305.224 / 6352.262 ms | +23.6% / +161.6% |
| 浏览器首个 cover 请求 p50 / p95 | 746.566 / 811.748 ms | 303.436 / 384.070 ms | -59.4% / -52.7% |
| 冷启动 event loop p50 / p95 / p99 / max | 15.655 / 16.118 / 18.606 / 4833.416 ms | 15.590 / 16.096 / 27.210 / 5853.146 ms | p95 持平；p99 +46.2%，max +21.1% |
| steady event loop p50 / p95 / p99 / max | 15.558 / 26.941 / 314.624 / 9790.487 ms | 15.569 / 16.054 / 16.177 / 1464.207 ms | 样本口径不同；优化后 p95/p99/max 更低 |
| Node 进程 CPU p95 范围 | 196.1%–203.5% | 196.5%–200.5% | 相近 |
| Node 进程 CPU max 范围 | 209.1%–232.5% | 211.2%–222.9% | 最高峰值略低 |
| 机器 CPU p95 范围 | 51.6%–65.2% | 58.1%–64.2% | 相近 |
| 机器 CPU max 范围 | 65.7%–100% | 79.3%–82.3% | 基线含 600 秒长轮，口径不同 |
| Working Set 最大值 | 60 秒轮 429–520 MB；600 秒轮 1.309 GB | 413–466 MB | 优于 60 秒基线；本轮无 600 秒长轮 |
| 最大线程 / 句柄 | 60 秒轮 51–87 / 360–386；600 秒轮 79 / 644 | 51–60 / 350–354 | 60 秒口径下未升高 |
| 磁盘队列 p95 范围 | 1.74–3.98 | 2.95–3.84 | 相近 |

冷启动 event loop 样本数：基线 31,340，优化后 7,412；steady 样本数：基线 45,286，优化后 2,316。启动到 health 和首个 waterfall 在本轮实测中回退；首个浏览器封面请求改善。

### 4.3 S2：有缓存画家切换

高缓存画家 24：

| 指标 | Step 2（50 次切换） | 优化后（30 次切换） | 变化 |
| --- | ---: | ---: | --- |
| 可交互 p50 / p95 | 8117.305 / 106523.197 ms | 6721.988 / 74346.828 ms | -17.2% / -30.2% |
| 首封面 p50 / p95 | 9062.536 / 40719.156 ms | 7665.712 / 82903.399 ms | -15.4% / +103.6% |
| 10 封面 wall p50 / p95 | 1612.766 / 4328.124 ms | 128.740 / 236.295 ms | -92.0% / -94.5% |
| 详情完成 p50 / p95 | 583.954 / 967.160 ms | 20.116 / 42.787 ms | -96.6% / -95.6% |
| 详情状态 | 50×502 | 30×502 | 失败状态未消失，但完成更快 |
| 翻页 p50 / p95 | 63.703 / 529.826 ms | 8.816 / 42.311 ms | -86.2% / -92.0% |
| 封面失败数 | 10 / 500 | 0 / 300 | 改善 |

低缓存画家 922：

| 指标 | Step 2（50 次切换） | 优化后（30 次切换） | 变化 |
| --- | ---: | ---: | --- |
| 可交互 p50 / p95 / max | 6393.640 / 8919.187 / 11263.472 ms | 5654.048 / 7240.224 / 56629.460 ms | p50 -11.6%，p95 -18.8%，max 明显回退 |
| 首封面 p50 / p95 | 9964.380 / 13523.171 ms | 9185.627 / 15429.549 ms | -7.8% / +14.1% |
| 10 封面 wall p50 / p95 | 2324.765 / 5019.426 ms | 546.229 / 30020.272 ms | p50 -76.5%，p95 出现 30 秒级离群值 |
| 详情完成 p50 / p95 | 422.728 / 862.065 ms | 78.295 / 820.366 ms | -81.5% / -4.8% |
| 详情状态 | 48×200，2×null | 30×200 | 改善 |
| 翻页 p50 / p95 | 174.833 / 506.626 ms | 72.511 / 159.408 ms | -58.5% / -68.5% |
| 封面失败数 | 68 / 500 | 38 / 300 | 13.6% → 12.7%，略有改善 |

结论：S2 中位数和多数 p95 改善，但高缓存首封面 p95、低缓存 10 封面 p95 和低缓存可交互 max 存在明显回退/离群，不能表述为全指标优化。

### 4.4 S3：后台任务状态下前台切换

| 指标 | Step 2（5 轮） | 优化后（3 轮） | 变化 |
| --- | ---: | ---: | --- |
| 初始页面加载 p50 / p95 | 3067.006 / 6274.277 ms | 6895.432 / 7156.618 ms | +124.8% / +14.1% |
| 可交互 p50 / p95 | 3505.055 / 30114.043 ms | 1693.360 / 3627.753 ms | -51.7% / -88.0% |
| 首封面 p50 / p95 | 4371.470 / 31387.597 ms | 2323.258 / 4472.131 ms | -46.9% / -85.8% |
| 详情完成 p50 / p95 | 197.082 / 10001.739 ms | 14.774 / 118.868 ms | -92.5% / -98.8% |
| 翻页 p50 / p95 | 32.789 / 156.014 ms | 6.586 / 81.039 ms | -79.9% / -48.1% |
| 画家 922 可交互 p50 / p95 | 6048.086 / 105154.297 ms | 1694.658 / 3627.753 ms | -72.0% / -96.6% |
| 画家 490 可交互 p50 / p95 | 2669.327 / 6837.465 ms | 1571.925 / 2207.972 ms | -41.1% / -67.7% |

后台任务存在时，切换、封面、详情和翻页均显著改善；但初始加载回退。

### 4.5 S4：详情快速连续切换

| 指标 | Step 2（5 轮） | 优化后（2 轮） | 变化 |
| --- | ---: | ---: | --- |
| 预热 p50 / p95 | 4861.129 / 54094.836 ms | 5440.582 / 47348.844 ms | p50 +11.9%，p95 -12.5% |
| 预热成功 | 77 / 80 | 30 / 32 | 比例略降 |
| 快速切换 p50 / p95 | 118.277 / 25530.475 ms | 30.907 / 36536.227 ms | p50 -73.9%，p95 +43.1% |
| 快速切换失败 | 0 / 100 | 0 / 40 | 无失败 |
| current `queuedForMs` p50 / p95 | 206 / 548 ms | 56 / 299 ms | -72.8% / -45.4% |
| `current=true` | 29 / 100 | 18 / 40 | 比例改善 |

快速切换中位数和排队时间改善，但 rapid p95 与预热 p50 回退。

### 4.6 S6：相似度批处理

| 图片数 | 基线 total p50 / p95 | 优化后 total p50 / p95 | 变化 |
| ---: | ---: | ---: | --- |
| 32 | 398.947 / 844.469 ms | 356.525 / 424.397 ms | -10.6% / -49.7% |
| 128 | 2074.340 / 2241.095 ms | 2197.830 / 2315.755 ms | +6.0% / +3.3% |
| 256 | 7084.520 / 7347.672 ms | 6828.695 / 6941.099 ms | -3.6% / -5.5% |
| 512 | 22958.914 / 27389.240 ms | 22204.709 / 22608.281 ms | -3.3% / -17.5% |

- 512 的 compute p95 从 25274.208 降到 21215.858 ms（-16.1%），write p95 从 2115.032 降到 1472.351 ms（-30.4%）。
- 128 是本轮唯一总耗时回退规模。
- 32 的 write p95 从 18.392 升到 84.957 ms，属于单轮写入离群，需与 512 的批量收益分开看。
- worker 平均 CPU 约 1.3–1.6 核，与基线接近；RSS 增量最大值为 11.4 / 16.8 / 61.2 / 132.7 MB，基线为 11.1 / 24.6 / 68.1 / 138.9 MB。
- 批处理期间前端 health p95 分别降到 4.4 / 1.9 / 1.4 / 1.6 ms，但最大仍有 10.0 / 6.6 / 5.8 / 5.5 秒离群。
- 前端 waterfall p50 从 2545 / 2404 / 2305 / 2576 ms 降到 1168 / 1385 / 1210 / 1149 ms；p95 为 4581 / 2681 / 2094 / 2018 ms，32 规模 p95 回退，其余改善。

### 4.7 S7：Python 子进程 churn

| 指标 | Step 2（5 轮） | 优化后（2 轮） | 变化 |
| --- | ---: | ---: | --- |
| 每轮 spawn / exit | 87 / 87 | 87 / 87 | 未改善 |
| idleCapacity 后存活 | 22–24 | 4 | 明显降低 |
| 最终 retire 后存活 | 0 | 0 | 一致 |
| 请求 p50 范围 | 3.35–4.48 ms | 3.21–3.48 ms | 相近 |
| 请求 p95 范围 | 1014.0–1015.8 ms | 1014.3–1015.4 ms | 相近 |
| 快照峰值 Working Set | 约 38.0–38.2 MB | 约 38.0 MB | 相近 |

idle 容量从 22–24 降到 4，但每轮 87 次 spawn 没有下降；不能把 S7 表述为整体 churn 优化。

## 5. 总体性能判断

本轮实测显示：

- **有效改善项**：S0 首个浏览器封面请求；S2 高缓存 10 封面 wall、翻页、详情完成；S3 后台任务下切换、封面、详情、翻页；S4 快速切换 p50 与排队时长；S6 32/256/512 总耗时、512 写入；S6 前端 health p95 与多数 waterfall p95；S7 idle 后存活进程数。
- **明确回退或未解决项**：S0 启动到 health 与首个 waterfall；冷启动 event loop p99/max；S2 高缓存首封面 p95、低缓存 10 封面 p95 与可交互 max 离群；S3 初始加载；S4 rapid p95 与 warm p50；S6 128 总耗时、32 写入与前端 waterfall p95 离群；S7 spawn 次数未降。
- 由于 L2/L3 仍有 7 个 Node 失败，且性能指标并非全项改善，本轮不能判定“全量回归无退化”或“性能门禁通过”。

## 6. 证据索引

- P25：`perf-step4-gates/p25/perf-step25-red-run.txt`、`isolated-context.json`
- 诊断日志：`perf-step4-gates/diagnostics/diagnostics-run.txt`
- L2：`perf-step4-gates/l2/run1/validation.json`、`report.md`、`logs/node-test-full.log`
- L3：`perf-step4-gates/l3/run1/validation.json`、`l3/e2e-supplemental/validation.json`、`l3/e2e-supplemental/logs/playwright.log`、`l3/e2e-retry-phase5/validation.json`
- 性能聚合与对比：`perf-step4-gates/performance/after-aggregate.json`、`after-vs-step2.json`、`environment-after.json`
- 性能运行日志：`startup-run.log`、`interactive-s2-r2.log`、`similarity-run-r2.log`、`churn-run.log`、`summarize-after.log`
- 性能原始证据：`perf-step4-gates/performance/runs/`（已归档；不包含 browser-profile）
- 完整性：`perf-step4-gates/integrity/source-db-comparison.json`、`worktree-target-comparison.json`、`production-port-3001.json`

## 7. 剩余事项与边界

1. 由 Astra/主控处理 L2/L3 的 7 个 Node 失败根因与整改，随后重新执行 L2/L3 全量门禁；Group 不越权修改 `src/`、`tests/` 或业务裁决。
2. 重新跑全量 E2E，确认 `phase5-error-history.spec.js` 的超时不是仅靠定向复跑掩盖。
3. 对 S0 启动回退、冷启动 event loop 尾部、S2/S4/S6 离群值与 S7 spawn 数做下一步归因和整改；不得以本报告的局部改善替代整体达标。
4. 发布前仍需真实桌面 T+0/T+5/T+10/T+15、逐站点人工审查和最终人工验收。
5. 当前状态保持：**未验收 / 未发布**。
