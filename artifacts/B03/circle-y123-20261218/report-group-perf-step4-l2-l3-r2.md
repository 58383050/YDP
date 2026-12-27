# R275 极限性能优化 Step 4 r2：L2/L3 全量门禁与性能前后实测事实报告

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-21
- 状态：**P25/诊断日志通过；L2/L3 未通过（全仓 Node 1 项失败）；补充全量 E2E 通过；性能部分改善但存在明确回退；未验收；未发布**
- 隔离验证快照：`D:\tmp\r275-step4-r2-snapshot-20261221-154500`
- 隔离性能根目录：`D:\tmp\r275-perf-step4-r2-after-20261221`
- 证据根目录：`artifacts/B03/circle-y123-20261218/perf-step4-r2-gates/`
- Step 2 基线：`artifacts/B03/circle-y123-20261218/perf-step2-facts/summary/aggregate.json`
- 优化后聚合：`artifacts/B03/circle-y123-20261218/perf-step4-r2-gates/performance/after-aggregate.json`
- 前后对比机器结果：`artifacts/B03/circle-y123-20261218/perf-step4-r2-gates/performance/after-vs-step2.json`

本报告只记录本轮隔离实测事实。性能样本使用当前 r2 工作树、同一份 Step 2 pristine 数据库副本和独立复制的性能资产；没有修改 `src/`、`tests/`、`.data/r275.db` 或业务代码，没有启动或重启生产服务。

## 1. 结论摘要

1. **P25 性能入口：8/8 PASS。**
2. **性能诊断日志：2/2 PASS。**
3. **L1 定向闭环：1002 tests / 1001 pass / 0 fail / 1 skipped，退出码 0。**
4. **L2：FAIL。** 结构检查、隔离构建通过；全仓 Node 为 `4236 tests / 4234 pass / 1 fail / 1 skipped`。唯一失败是 `80 npm start 在解码器缺失时仍能进入数据库恢复模式`，堆栈落在 `src/server/main.js:103` 对 `jxl.available` 的读取。
5. **L3：FAIL。** 与 L2 相同的全仓 Node 失败在正式 L3 阶段阻断，正式 L3 Playwright 未进入。独立补充全量 E2E 为 `507 expected / 0 unexpected / 0 skipped / 0 flaky`，通过；该结果不能改写正式 L3 结论。
6. **性能结论：部分改善、部分回退，不能判定整体达标。**
   - 改善明显：S0 首个浏览器封面；S2 高缓存 10 封面 wall、详情和翻页，低缓存多数中位数；S3 后台任务状态下的可交互、首封面、详情、翻页；S6 32/128/256/512 总耗时与 compute；S6 前端 health p95 与 waterfall；S7 spawn/exit 与 idle 存活进程数。
   - 明确回退或未解决：S0 启动到 health、首个 waterfall、冷启动 event loop p99/max；S2 高缓存首封面 p95、低缓存 10 封面 p95（30 秒级离群）和低缓存翻页 p95；S3 初始加载；S4 预热 p50、rapid p50/p95；S6 256 写入 p95；S7 请求 p95 略升；CPU 占用没有整体下降。

## 2. 隔离、源库与工作树完整性

### 2.1 环境

- Windows 10 10.0.19045，AMD Ryzen 7 4800H，7 核 / 14 逻辑处理器，34,222,706,688 bytes 内存。
- Node.js `v24.21.0`，Python `3.10.3`。
- 环境记录：`perf-step4-r2-gates/environment-before.json`、`perf-step4-r2-gates/performance/environment-after.json`。

### 2.2 源库与工作树

源库前后三个文件的字节数、mtime、SHA-256 全部一致：

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `.data/r275.db` | 3,375,951,872 | `06B03542B6FB963546549FFC2D4E710649935A8CBEC380631C15E203C5EE36F6` |
| `.data/r275.db-wal` | 8,272 | `243C6DEE37569E8220C8740AE5D9DC1AD6AC009128F6CF2F9F1478EB12CE2665` |
| `.data/r275.db-shm` | 32,768 | `F2A3F5EFBB7E536104D1CFBA49E5586BE4096BBD8577F9E30E6C67BD31226D52` |

- 证据：`perf-step4-r2-gates/integrity/source-db-before.json`、`source-db-after.json`、`source-db-comparison.json`。
- `git diff -- src tests .data` 和 `git diff --cached -- src tests .data` 的前后 SHA-256 一致，`git log -5 --oneline` 一致；记录见 `perf-step4-r2-gates/integrity/worktree-before.json`、`worktree-after.json`。
- 3001 端口采集前后均无监听；记录见 `perf-step4-r2-gates/integrity/production-port-3001.json`、`production-port-3001-after.json`。
- 本轮未修改 `src/`、`tests/`、`.data/r275.db` 或业务代码；只新增本报告和 `perf-step4-r2-gates/` 证据，并追加当前维护台账摘要。隔离性能端口与 E2E 端口在结束后均无监听。

## 3. 门禁结果

### 3.1 P25 与诊断日志

以下两条命令在隔离快照 `D:\tmp\r275-step4-r2-snapshot-20261221-154500` 内执行，使用独立数据目录和端口：

| 测试 | 命令 | 结果 | 证据 |
| --- | --- | --- | --- |
| P25 性能入口 | `node --test tests/integration/b03/perf-step25-red.test.js` | **8 tests / 8 pass / 0 fail / 0 skipped**，退出码 `0` | `perf-step4-r2-gates/p25/perf-step25-red-run.txt`、`exit-code.txt` |
| 性能诊断日志 | `node --test tests/unit/perf/diagnostics.test.mjs` | **2 tests / 2 pass / 0 fail / 0 skipped**，退出码 `0` | `perf-step4-r2-gates/diagnostics/diagnostics-run.txt`、`exit-code.txt` |

隔离上下文见 `perf-step4-r2-gates/p25/isolated-context.json`。

### 3.2 L1 定向闭环

- 命令入口：`node tools/validate.mjs l1 ... --test tests/integration/b03/perf-step25-red.test.js --test tests/unit/perf/diagnostics.test.mjs`。
- 结果：`1002 tests / 1001 pass / 0 fail / 1 skipped`，退出码 `0`；隔离构建通过。
- 证据：`perf-step4-r2-gates/l1-p25-diagnostics/validation.json`、`logs/`。
- 唯一跳过项为需要真实 X cookie 的 `504 real X cookie through encrypted storage and native worker`，未计作通过。

### 3.3 L2

- 命令：
  `node tools/validate.mjs l2 --batch B03 --snapshot artifacts/B03/circle-y123-20261218/perf-step4-r2-gates/l2/contract.json --e2e none --evidence artifacts/B03/circle-y123-20261218/perf-step4-r2-gates/l2/run1`
- 退出码：`1`；状态：`fail`；耗时：`1,546,554 ms`。
- 结构检查：2,051 个文件通过 20 KB 检查；需求包、冻结原件、当前 UI 参考文件、批计划、排期、读者索引、决策台账、详情壳扫描、JXL 预检、gallery-dl 检查和 `git diff --check` 均退出 `0`。
- 隔离构建：PASS，`✓ built in 16.56s`，792 modules。
- 全仓 Node：`4236 tests / 4234 pass / 1 fail / 1 skipped / 0 todo`。

唯一失败：

```text
tests/integration/image/80-desktop-entry-jxl.test.mjs:92
80 npm start 在解码器缺失时仍能进入数据库恢复模式

stderr=file:///D:/tmp/r275-l2-Ju8Ms8/src/server/main.js:103
    if (!jxl.available && boot.verified) boot.startVerification?.();
             ^
TypeError: Cannot read properties of null (reading 'available')
```

- 证据：`perf-step4-r2-gates/l2/run1/validation.json`、`report.md`、`logs/node-test-full.log`。
- 唯一跳过项仍是 `504 real X cookie through encrypted storage and native worker`，原因 `SKIP`，未计作通过。

在隔离快照完成构建后，定向复跑 `tests/integration/image/80-desktop-entry-jxl.test.mjs`：

- 结果：`3 tests / 2 pass / 1 fail`，退出码 `1`。
- 前两项通过；唯一稳定失败仍为上述 `main.js:103` 空值读取。
- 证据：`perf-step4-r2-gates/l2/targeted-80-built/run.txt`、`exit-code.txt`。
- 说明：首次在未构建快照上做的定向预跑额外出现一个静态页面 404，已在构建后重跑并弃用该预跑结果；正式结论以上述已构建定向结果为准。

### 3.4 L3

- 命令：
  `node tools/validate.mjs l3 --batch B03 --snapshot artifacts/B03/circle-y123-20261218/perf-step4-r2-gates/l3/contract.json --evidence artifacts/B03/circle-y123-20261218/perf-step4-r2-gates/l3/run1`
- 退出码：`1`；状态：`fail`；耗时：`1,561,941 ms`。
- 隔离构建 PASS（`✓ built in 16.48s`，792 modules）；结构、原件、20 KB 检查 PASS。
- 全仓 Node：`4236 tests / 4234 pass / 1 fail / 1 skipped`，失败集合与 L2 完全一致。
- 因 Node 阶段失败，正式 L3 Playwright 未执行。

为补充浏览器回归事实，独立运行全量 E2E：

- 命令：`node tools/validate.mjs e2e --evidence artifacts/B03/circle-y123-20261218/perf-step4-r2-gates/l3/e2e-supplemental`
- 结果：退出码 `0`；隔离构建 PASS；`507 expected / 0 unexpected / 0 skipped / 0 flaky`。
- 证据：`perf-step4-r2-gates/l3/e2e-supplemental/validation.json`、`logs/playwright.log`。
- 该补充结果不改变正式 L3 因 Node 失败而未通过的结论。

未执行的真实发布边界：真实桌面快捷方式 T+0/T+5/T+10/T+15 采样、全站点逐端口人工审查、最终人工验收。本轮没有发布候选结论，也未发布。

## 4. 性能前后实测

### 4.1 口径与样本数

- Step 2 基线样本：S0 5 轮（4×60 秒 + 1×600 秒）、S2 5 轮、S3 5 轮、S4 5 轮、S6 每规模 5 轮、S7 5 轮。
- 优化后 r2 样本：S0 3 轮（均 60 秒）、S2 3 轮、S3 3 轮、S4 2 轮、S6 每规模 3 轮、S7 2 轮。
- 所有百位分位数为实测聚合；样本数不同，尤其 steady event loop、长时间 working set、S4/S7 尾部指标不能视为严格同分布对比。
- S2 每轮切换前审计均为 `24=40/40`、`922=0/40`；第 1/2/3 轮启动前分别清除 922 的 `77/76/75` 组 meta/bin。未使用不匹配的艺术家或缓存数据做 Step 2 S2 对比。
- 性能原始证据已归档到 `perf-step4-r2-gates/performance/runs/`（排除 browser-profile 和临时 data），共 289 个文件、190,836,573 bytes；清单见 `evidence-manifest.json` / `.csv`。

### 4.2 S0：双击启动、并发、CPU 与 event loop

| 指标 | Step 2 基线 | 优化后 r2 | 变化 |
| --- | ---: | ---: | ---: |
| 启动到首个 health p50 / p95 | 7266.797 / 7639.002 ms | 10146.345 / 10593.741 ms | +39.63% / +38.68% |
| 首个 `/api/waterfall` p50 / p95 | 1864.433 / 2428.150 ms | 4515.302 / 5640.698 ms | +142.18% / +132.30% |
| 浏览器首个 cover 请求 p50 / p95 | 746.566 / 811.748 ms | 354.573 / 366.461 ms | -52.51% / -54.86% |
| 冷启动 event loop p50 / p95 / p99 / max | 15.655 / 16.118 / 18.606 / 4833.416 ms | 15.581 / 16.106 / 24.578 / 6411.573 ms | p50/p95 持平；p99 +32.10%，max +32.65% |
| steady event loop p50 / p95 / p99 / max | 15.558 / 26.941 / 314.624 / 9790.487 ms | 15.570 / 16.108 / 197.421 / 1673.593 ms | p95 -40.21%，p99 -37.25%，max -82.91%；样本口径不同 |
| Node 进程 CPU p95 范围 | 196.1%–203.5% | 197.8%–202.8% | 相近，约 2 核 |
| Node 进程 CPU max 范围 | 209.1%–232.5% | 216.8%–284.3% | 峰值更高 |
| 机器 CPU p95 范围 | 51.6%–65.2% | 57.8%–68.4% | 略高 |
| Working Set 最大值 | 60 秒轮 429–520 MB；600 秒轮 1,309 MB | 411–476 MB | 优于 60 秒基线；本轮无 600 秒长轮 |
| 最大线程 / 句柄 | 60 秒轮 51–87 / 360–386；600 秒轮 79 / 644 | 51 / 347–352 | 60 秒口径未升高 |
| 磁盘队列 p95 范围 | 1.74–3.98 | 2.86–5.31 | 回退 |

冷启动 event loop 样本数：基线 31,340，优化后 7,354；steady 样本数：基线 45,286，优化后 2,337。启动到 health 和首个 waterfall 本轮实测回退，首个浏览器封面请求改善。

### 4.3 S2：有缓存画家切换

高缓存画家 24：

| 指标 | Step 2（50 次切换） | 优化后 r2（30 次切换） | 变化 |
| --- | ---: | ---: | ---: |
| 可交互 p50 / p95 | 8117.305 / 106523.197 ms | 6233.315 / 53419.847 ms | -23.21% / -49.85% |
| 首封面 p50 / p95 | 9062.536 / 40719.156 ms | 7521.546 / 65143.748 ms | -17.00% / +59.98% |
| 10 封面 wall p50 / p95 | 1612.766 / 4328.124 ms | 114.260 / 435.928 ms | -92.92% / -89.93% |
| 详情完成 p50 / p95 | 583.954 / 967.160 ms | 23.372 / 33.288 ms | -96.00% / -96.56% |
| 详情状态 | 50×502 | 30×502 | 仍全部返回 502，但完成更快 |
| 翻页 p50 / p95 | 63.703 / 529.826 ms | 8.144 / 28.533 ms | -87.22% / -94.61% |
| 封面失败数 | 10 / 500 | 0 / 300 | 改善 |

低缓存画家 922：

| 指标 | Step 2（50 次切换） | 优化后 r2（30 次切换） | 变化 |
| --- | ---: | ---: | ---: |
| 可交互 p50 / p95 / max | 6393.640 / 8919.187 / 11263.472 ms | 5626.200 / 7090.119 / 7248.824 ms | -12.00% / -20.51% / -35.64% |
| 首封面 p50 / p95 | 9964.380 / 13523.171 ms | 9546.145 / 11311.885 ms | -4.20% / -16.35% |
| 10 封面 wall p50 / p95 | 2324.765 / 5019.426 ms | 668.730 / 30023.426 ms | -71.23% / +498.14% |
| 详情完成 p50 / p95 | 422.728 / 862.065 ms | 86.993 / 624.343 ms | -79.42% / -27.58% |
| 详情状态 | 48×200，2×null | 30×200 | 改善 |
| 翻页 p50 / p95 | 174.833 / 506.626 ms | 55.674 / 686.856 ms | -68.16% / +35.57% |
| 封面失败数 | 68 / 500 | 32 / 300 | 13.6% → 10.7%，略有改善 |

结论：S2 多数中位数明显改善；高缓存首封面 p95、低缓存 10 封面 p95 和低缓存翻页 p95 存在回退，其中低缓存 10 封面出现约 30 秒的尾部离群值。

### 4.4 S3：后台任务状态下前台切换

| 指标 | Step 2（5 轮） | 优化后 r2（3 轮） | 变化 |
| --- | ---: | ---: | ---: |
| 初始页面加载 p50 / p95 | 3067.006 / 6274.277 ms | 7156.004 / 8728.892 ms | +133.32% / +39.12% |
| 可交互 p50 / p95 | 3505.055 / 30114.043 ms | 2032.724 / 4471.408 ms | -42.01% / -85.15% |
| 首封面 p50 / p95 | 4371.470 / 31387.597 ms | 2579.962 / 5215.405 ms | -40.98% / -83.38% |
| 详情完成 p50 / p95 | 197.082 / 10001.739 ms | 13.530 / 147.770 ms | -93.13% / -98.52% |
| 翻页 p50 / p95 | 32.789 / 156.014 ms | 9.986 / 111.107 ms | -69.54% / -28.78% |
| 画家 922 可交互 p50 / p95 | 6048.086 / 105154.297 ms | 2676.288 / 3642.182 ms | -55.75% / -96.54% |
| 画家 490 可交互 p50 / p95 | 2669.327 / 6837.465 ms | 1906.347 / 4471.408 ms | -28.58% / -34.60% |

后台任务存在时，切换、封面、详情和翻页显著改善；但初始加载回退。

### 4.5 S4：详情快速连续切换

| 指标 | Step 2（5 轮） | 优化后 r2（2 轮） | 变化 |
| --- | ---: | ---: | ---: |
| 预热 p50 / p95 | 4861.129 / 54094.836 ms | 6440.143 / 49447.518 ms | +32.48% / -8.59% |
| 预热成功 | 77 / 80 | 28 / 32 | 比例略降 |
| 快速切换 p50 / p95 | 118.277 / 25530.475 ms | 19230.251 / 43958.397 ms | +16158.66% / +72.18% |
| 快速切换失败 | 0 / 100 | 0 / 40 | 无失败 |
| current `queuedForMs` p50 / p95 | 206 / 548 ms | 57 / 358 ms | -72.33% / -34.67% |
| `current=true` | 29 / 100 | 26 / 40 | 29% → 65% |

快速切换的当前详情优先级和排队时间改善，但请求完成 p50/p95 明显回退。

### 4.6 S6：相似度批处理

| 图片数 | 基线 total p50 / p95 | 优化后 r2 total p50 / p95 | 变化 p50 / p95 |
| ---: | ---: | ---: | ---: |
| 32 | 398.947 / 844.469 ms | 356.620 / 358.119 ms | -10.61% / -57.59% |
| 128 | 2074.340 / 2241.095 ms | 1901.595 / 1914.339 ms | -8.33% / -14.58% |
| 256 | 7084.520 / 7347.672 ms | 6507.679 / 6579.597 ms | -8.14% / -10.45% |
| 512 | 22958.914 / 27389.240 ms | 20167.442 / 21272.978 ms | -12.16% / -22.33% |

批处理分项与前台影响：

| 图片数 | compute p95 变化 | write p95 变化 | worker CPU 核 p50 基线→r2 | 前端 health p95 基线→r2 | 前端 waterfall p95 基线→r2 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 32 | -58.43% | -19.75% | 1.415 → 1.402 | 576.776 → 1.647 ms | 3298.873 → 2357.886 ms（-28.52%） |
| 128 | -14.96% | -6.19% | 1.386 → 1.469 | 367.206 → 1.321 ms | 2964.254 → 1649.814 ms（-44.34%） |
| 256 | -12.53% | +12.20% | 1.467 → 1.491 | 363.743 → 1.196 ms | 3848.281 → 1644.922 ms（-57.26%） |
| 512 | -21.81% | -28.60% | 1.608 → 1.617 | 417.192 → 1.296 ms | 4304.673 → 1782.444 ms（-58.59%） |

- 512 的 compute p95 从 25,274.208 降到 19,762.854 ms，write p95 从 2,115.032 降到 1,510.123 ms。
- worker 平均 CPU 约 1.4–1.6 核，未下降；128/256/512 略升。RSS 增量最大值分别为 11.4 / 23.1 / 48.8 / 138.8 MB，基线为 11.1 / 24.6 / 68.1 / 138.9 MB。
- 前端 health p95 明显下降，但 32 和 512 的 p99 仍分别约 5.37 秒和 5.02 秒，尾部离群未消失。
- 前端 waterfall p50 与 p95 均改善。

### 4.7 S7：Python 子进程 churn

| 指标 | Step 2（5 轮） | 优化后 r2（2 轮） | 变化 |
| --- | ---: | ---: | ---: |
| 每轮 spawn / exit | 87 / 87 | 44 / 44 | -49.43% |
| idleCapacity 后存活 | 22–24 | 1 | 明显降低 |
| 最终 retire 后存活 | 0 | 0 | 一致 |
| 请求 p50 范围 | 3.35–4.48 ms | 2.56–2.57 ms | 改善 |
| 请求 p95 范围 | 1014.0–1015.8 ms | 1018.4–1018.6 ms | 约 +0.3%，略退 |
| 快照峰值 Working Set | 约 38.1–38.2 MB | 约 38.2 MB | 相近 |

两轮 S7 的相同 key 请求均为 100/100 成功，differentOrigin / differentAccount 均为 20/20 成功，idleCapacity 均为 25/25 成功；differentProxy 与 differentTimeout 为预期错误路径，成功数为 0，未计作回归。spawn/exit 和 idle 存活数较 Step 2 明显下降，这是 r2 最明确的进程生命周期改善。

## 5. 总体性能判断

本轮实测显示：

- **有效改善项**：S0 首个浏览器封面请求；S2 高缓存 10 封面 wall、详情、翻页，低缓存多数中位数；S3 后台任务下切换、封面、详情、翻页；S6 32/128/256/512 总耗时、compute、前端 health p95 与 waterfall；S7 spawn/exit 与 idle 存活进程数。
- **明确回退或未解决项**：S0 启动到 health、首个 waterfall、冷启动 event loop p99/max；S2 高缓存首封面 p95、低缓存 10 封面 p95 与低缓存翻页 p95；S3 初始加载；S4 预热 p50、rapid p50/p95；S6 256 写入 p95 与前端 health 尾部离群；S7 请求 p95 略升。
- **CPU/并发判断**：S0 Node 进程 CPU p95 仍约 2 核，峰值更高；S6 worker 平均 CPU 未下降。优化主要体现在调度、批处理 elapsed 和前台 p95，而不是 CPU 总量下降。
- 由于 L2/L3 仍有 1 项 Node 失败，且性能指标并非全项改善，本轮不能判定“全量回归无退化”或“性能门禁通过”。

## 6. 证据索引

- P25：`perf-step4-r2-gates/p25/perf-step25-red-run.txt`、`exit-code.txt`、`isolated-context.json`
- 诊断日志：`perf-step4-r2-gates/diagnostics/diagnostics-run.txt`、`exit-code.txt`
- L1：`perf-step4-r2-gates/l1-p25-diagnostics/validation.json`
- L2：`perf-step4-r2-gates/l2/run1/validation.json`、`report.md`、`logs/node-test-full.log`
- L2 定向复跑：`perf-step4-r2-gates/l2/targeted-80-built/run.txt`、`exit-code.txt`
- L3：`perf-step4-r2-gates/l3/run1/validation.json`
- 补充全量 E2E：`perf-step4-r2-gates/l3/e2e-supplemental/validation.json`、`logs/playwright.log`
- 性能聚合与对比：`perf-step4-r2-gates/performance/after-aggregate.json`、`after-vs-step2.json`、`environment-after.json`
- 性能运行日志：`startup-run.log`、`interactive-run.log`、`detail-run.log`、`similarity-run.log`、`churn-run.log`、`summarize-after.log`、`compare-after.log`
- 性能原始证据：`perf-step4-r2-gates/performance/runs/`；清单：`evidence-manifest.json` / `.csv`
- 完整性：`perf-step4-r2-gates/integrity/source-db-comparison.json`、`worktree-before.json`、`worktree-after.json`、`production-port-3001-after.json`

## 7. 剩余事项与边界

1. 修复 `src/server/main.js:103` 在恢复模式下 `jxl` 为 `null` 的空值访问，随后重新执行 L2/L3 全量门禁；Group 本轮不越权修改 `src/`、`tests/` 或业务裁决。
2. 重新评估 S0 启动到 health/首个 waterfall 和冷启动 event loop 尾部回退；处理 S2/S3/S4 的尾部离群和 S4 rapid 完成延迟；评估 S6 256 写入 p95 与前端 health p99；继续观察 S7 请求 p95。
3. 发布前仍需完成正式 L3 浏览器阶段、真实桌面 T+0/T+5/T+10/T+15、逐站点逐端口人工审查和最终人工验收。
4. 当前状态保持：**未验收 / 未发布**。
