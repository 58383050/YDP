# R275 极限性能优化 Step 4 r4：L2/L3 全量门禁与性能前后实测事实报告

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-21 至 2026-12-22（Asia/Shanghai）
- 状态：**P25 8/8 PASS；性能诊断日志 2/2 PASS；JXL 定向 3/3 PASS；L2 机械门 PASS；L3 自动阶段 PASS、整体 `manual-required`；性能部分明显改善但存在明确回退与未覆盖路径；未验收；未发布**
- 隔离验证快照：`D:\tmp\r275-step4-r4-snapshot-20261221-223227`
- 隔离性能根目录：`D:\tmp\r275-perf-step4-r4-after-20261222`
- 证据根目录：`artifacts/B03/circle-y123-20261218/perf-step4-r4-gates/`
- Step 2 基线：`artifacts/B03/circle-y123-20261218/perf-step2-facts/summary/aggregate.json`
- r2 对照：`artifacts/B03/circle-y123-20261218/perf-step4-r2-gates/performance/after-aggregate.json`
- r3 对照：`artifacts/B03/circle-y123-20261218/perf-step4-r3-gates/performance/after-aggregate.json`
- r4 聚合：`artifacts/B03/circle-y123-20261218/perf-step4-r4-gates/performance/after-aggregate.json`
- 四版本机器对比：`artifacts/B03/circle-y123-20261218/perf-step4-r4-gates/performance/comparison-step2-r2-r3-r4.json`
- 报告内证据路径默认相对 `artifacts/B03/circle-y123-20261218/`，绝对路径另行注明。

本报告只记录本轮隔离实测事实。本轮未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码，未启动、重启或停止生产服务；未修改当前维护台账（由主控同步）。性能采集期间观察到并行工作树新增两处 UI/测试改动，详见第 2.3 节；本轮全部测试与性能结果均来自改动前的隔离快照。

## 1. 结论摘要

1. **P25 性能测试：8 tests / 8 pass / 0 fail / 0 skipped，退出码 0。**
2. **性能诊断日志测试：2 tests / 2 pass / 0 fail / 0 skipped，退出码 0。**
3. **桌面入口 JXL 定向：3 tests / 3 pass / 0 fail / 0 skipped，退出码 0。**
4. **L2：PASS。** 退出码 0，耗时 `1,531,307 ms`；20 KB 检查 2,055 个文件无超限；隔离构建 `✓ built in 19.93s`；全仓 Node `4247 tests / 4246 pass / 0 fail / 1 skipped / 0 todo`。唯一跳过项仍是需要真实 X cookie 的 `504 real X cookie through encrypted storage and native worker`，不计作通过；`export-contract` 输出 `missing seq: 124,125`，属于当前快照既有结构事实，不是本轮新增失败。
5. **L3：自动阶段 PASS，整体 `manual-required`（退出码 3），不能宣称完整 L3 PASS。** run1 在 `tests/integration/identity/1098-startup-independent-platforms.test.mjs` 子进程停滞，保留现场后人工终止；同快照定向复跑该文件 `9/9 PASS`（19.53 秒，退出码 0）。干净重跑 run2 的自动检查全部通过：20 KB 检查 2,055 文件无超限；隔离构建 `✓ built in 15.46s`；全仓 Node `4247 / 4246 / 0 / 1 skipped / 0 todo`；全量 Playwright `127 specs / 508 expected / 0 unexpected / 0 skipped / 0 flaky`（219,651 ms）。真实桌面快捷方式、真实生产 T+0/T+5/T+10/T+15 只读取证、五项最高要求人工核查、有效义务逐条审阅与最终人工验收/发布裁决均未执行。
6. **性能结论：多项核心指标改善，但存在明确回退，不能判定“全量无退化”。**
   - 明确改善：S0 启动到首个 health p50 `-34.79%`、首个 `/api/waterfall` p50 `-20.79%`（相对 r3）、浏览器首封面 p50 `-43.17%`（相对 Step 2）；steady event loop p95/p99/max 大幅改善；S3 全部前台指标相对 Step 2 和 r3 均改善；S4 `queuedForMs` p95 从 `722 ms` 降到 `5 ms`；S2 低缓存画家封面失败从 `76/300` 降到 `30/300`；S7 请求 p50 回到 `2.706–2.808 ms`。
   - 明确回退或未解决：S2 高缓存画家 24 相对 r3 可交互 p50 `+43.11%`、首封面 p50 `+32.38%`，相对 Step 2 首封面 p50 也 `+22.22%`；S2 翻页 p50/p95 相对 Step 2 仍 `+571.10% / +71.78%`；S2 低缓存详情与翻页相对 r3 变慢；S4 标准驱动仍有 `10/40` rapid 失败（`8×HTTP 502 + 2×timeout`），rapid p95 `59,237 ms`；S0 冷启动 event loop p99 相对 Step 2 `+24.30%`，浏览器首个 waterfall p95 相对 Step 2 `+28.11%`；S6 标准驱动相对 r3 基本持平（512 total p50 `+3.02%`），512 RSS 增量 `163.4 MiB` 仍高于 Step 2 的 `132.4 MiB`。
   - 重要口径：Group 标准 S6 驱动逐对调用 `metricsOfPair`，**没有走 r4 新增的 `metricsOfBatch` 生产批路径**；因此标准 S6 持平只能说明旧单对路径未退化，不能否定或替代 Astra 受控批处理实验的结论（见 4.6）。

## 2. 环境、隔离、源库与工作树完整性

### 2.1 环境

- Windows 10 10.0.19045；AMD Ryzen 7 4800H（系统可见 7 核 / 14 逻辑处理器）；34,222,706,688 bytes 内存。
- Node.js `v24.21.0`；Python `3.10.3`。
- 环境记录：`perf-step4-r4-gates/environment-before.json`、`perf-step4-r4-gates/performance/environment-before.json`、`perf-step4-r4-gates/performance/environment-after.json`。

### 2.2 隔离快照与派单

- 快照路径：`D:\tmp\r275-step4-r4-snapshot-20261221-223227`（`perf-step4-r4-gates/snapshot-path.txt`）。
- 快照包含当前未提交源码/测试改动、`src/server/perf/`、`src/server/similarity/native/pair.node`、`tools/build-similarity-native.mjs`；关键文件哈希见 `perf-step4-r4-gates/integrity/snapshot-files.json`。
- 快照隔离构建：`npm.cmd run build` 退出 0，`✓ built in 16.62s`（`perf-step4-r4-gates/jxl/build.log`）。
- 派单 manifest：`perf-step4-r4-gates/dispatch-manifest.json`，已通过 `node tools/check-workflow-manifest.mjs` 校验（`taskType=group-gate`、`model=group/group`、`validationLayer=l3`、`mutate=[]`、`readOnly=true`）。
- 定向测试隔离上下文：`perf-step4-r4-gates/p25/isolated-context.json`（独立 `node-data`、端口 `42883`、快照工作目录）。
- 性能隔离根目录：`D:\tmp\r275-perf-step4-r4-after-20261222`。性能资产从 `D:\tmp\r275-perf-step4-after-20261221\assets` 复制，`robocopy` 退出码 `1`（成功且存在已复制文件），耗时 `371,439 ms`；源/目标文件数均为 `633,866`。证据：`perf-step4-r4-gates/performance/assets-copy.json`、`assets-copy.log`。
- 性能采集命令：`node artifacts/B03/circle-y123-20261218/perf-step4-r4-gates/performance/collect-after.mjs all`，退出码 0，耗时 `2,922,746 ms`（约 48.7 分钟）。`summarize-after`、`compare-after`、`build-comparison`、`archive-evidence` 退出码均为 0。
- 原始性能证据归档：`perf-step4-r4-gates/performance/runs/`（排除 `browser-profile` 与临时 `data`），共 **289 个文件、168,692,831 bytes**；清单见 `perf-step4-r4-gates/performance/evidence-manifest.json` / `.csv`。

### 2.3 源库与工作树

源库三个文件在本轮采集前后字节数与 SHA-256 完全一致：

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `.data/r275.db` | 3,375,951,872 | `06B03542B6FB963546549FFC2D4E710649935A8CBEC380631C15E203C5EE36F6` |
| `.data/r275.db-wal` | 8,272 | `243C6DEE37569E8220C8740AE5D9DC1AD6AC009128F6CF2F9F1478EB12CE2665` |
| `.data/r275.db-shm` | 32,768 | `F2A3F5EFBB7E536104D1CFBA49E5586BE4096BBD8577F9E30E6C67BD31226D52` |

- 证据：`perf-step4-r4-gates/integrity/source-db-before.json`、`source-db-after.json`、`source-db-comparison.json`（`allEqual=true`）。
- HEAD 前后一致：`7cf0198f4620ebb7de1dae00d54c6f2124bfd8b5`；`git diff --cached --binary -- src tests .data` 前后均为空。
- 采集开始时 `src/tests/.data` 已有 32 个文件处于修改/未跟踪状态；采集结束时这 32 个文件的 diff 全部保持一致（`worktree-comparison.json` 中 `unchangedFiles=32`、`changedDuringRun=[]`、`removedDuringRun=[]`）。
- **并行改动事实**：性能采集期间（2026-12-21 23:40 本地时间）工作树新增了 `src/web/shell/TopBarActions.vue` 与 `tests/e2e/shell/topbar.spec.js` 两处并行改动。Group 未修改这两处，也未修改任何 `src/` 或 `tests/`；快照创建于它们出现之前，因此本轮 L2/L3 与性能数据均对应快照，不包含这两处并行改动。主控/Astra 需决定是否对这两处改动另跑受影响门禁。证据：`perf-step4-r4-gates/integrity/worktree-before.json`、`worktree-after.json`、`worktree-comparison.json`、`worktree.diff.txt`、`worktree-after.diff.txt`。
- 生产端口 3001 采集前后均无监听；性能端口 3900–4300 采集前后均无残留监听；采集后无匹配快照路径或性能端口的 node/Python/Chrome/Edge 残留进程。证据：`perf-step4-r4-gates/integrity/production-port-3001-before.json`、`perf-step4-r4-gates/performance/port-range-before.json`、`port-range-after.json`、`perf-step4-r4-gates/integrity/leftover-processes-after.json`。

## 3. 定向测试与 L2/L3 门禁

### 3.1 定向测试（隔离快照）

| 测试 | 命令 | 结果 | 耗时 | 证据 |
| --- | --- | --- | ---: | --- |
| P25 性能入口 | `node --test tests/integration/b03/perf-step25-red.test.js` | **8 tests / 8 pass / 0 fail / 0 skipped**，退出码 0 | 2,172.70 ms | `perf-step4-r4-gates/p25/run.txt`、`exit-code.txt`、`isolated-context.json` |
| 性能诊断日志 | `node --test tests/unit/perf/diagnostics.test.mjs` | **2 tests / 2 pass / 0 fail / 0 skipped**，退出码 0 | 282.29 ms | `perf-step4-r4-gates/diagnostics/run.txt`、`exit-code.txt` |
| 桌面入口 JXL | `node --test tests/integration/image/80-desktop-entry-jxl.test.mjs` | **3 tests / 3 pass / 0 fail / 0 skipped**，退出码 0 | 4,819.17 ms | `perf-step4-r4-gates/jxl/run.txt`、`exit-code.txt` |

JXL 三项覆盖：解码器缺失时桌面入口拒绝进入正常运行态；解码器可用时桌面入口进入正常运行态并返回可访问地址；`npm start` 在解码器缺失时仍能进入数据库恢复模式。测试输出含 `DEP0190` 警告，不影响断言结果。

### 3.2 L2

- 命令：`node tools/validate.mjs l2 --batch B03 --snapshot artifacts/B03/circle-y123-20261218/perf-step4-r4-gates/l2/contract.json --e2e none --evidence artifacts/B03/circle-y123-20261218/perf-step4-r4-gates/l2/run1`
- 结果：**PASS**，退出码 0，耗时 `1,531,307 ms`（2026-12-21T14:35:09Z 至 15:00:41Z）。
- 独立检查：20 KB 上限检查 2,055 个文件、`violations=[]`；需求包、冻结原件、当前 UI 原件哈希均匹配；`git diff --check` 与 cached 检查通过；`export-contract` 输出 `missing seq: 124,125`；隔离构建 `✓ built in 19.93s`（792 modules）。
- 全仓 Node：`4247 tests / 4246 pass / 0 fail / 1 skipped / 0 todo`（`--test-concurrency=1`，1,219 个测试文件）。唯一跳过项：`504 real X cookie through encrypted storage and native worker`（`# SKIP`）。
- 显式 `--e2e none`；L2 机械门 PASS，但五项最高要求与阶段有效义务人工审查仍需席位执行。
- 证据：`perf-step4-r4-gates/l2/run1/validation.json`、`report.md`、`logs/node-test-full.log`、`logs/build.log`、`logs/export-contract.log`、`perf-step4-r4-gates/l2/exit-code.txt`。

### 3.3 L3

#### run1（停滞，非最终结论）

- run1 在 `tests/integration/identity/1098-startup-independent-platforms.test.mjs` 子进程停滞；现场记录：PID `44364`，父 PID `132580`，创建 `2026-12-21T15:08:15Z`，终止 `2026-12-21T15:42:48Z`，年龄 `2,073.1 s`；CPU `0.953 s`，5 秒 CPU 增量 `0`；Working Set `80,470,016 bytes`；12 线程；无子进程；监听 `127.0.0.1:3851`。
- 保留现场后人工终止该测试子进程，run1 状态 `fail`，耗时 `3,565,004 ms`；Node 汇总 `4239 tests / 4237 pass / 1 fail / 1 skipped`，失败文件耗时 `2,073,268 ms`。
- 同快照定向复跑 `1098-startup-independent-platforms.test.mjs`：**9 tests / 9 pass / 0 fail / 0 skipped**，退出码 0，耗时 `19,530 ms`。因此 run1 停滞不直接作为产品失败结论。
- 证据：`perf-step4-r4-gates/l3/run1/validation.json`、`logs/node-test-full.log`、`perf-step4-r4-gates/l3/hang-before-termination.json`、`terminate-test-child.txt`、`targeted-1098-after-hang.log`、`targeted-1098-exit-code.txt`。

#### run2（干净重跑，正式结论）

- 命令：`node tools/validate.mjs l3 --batch B03 --snapshot artifacts/B03/circle-y123-20261218/perf-step4-r4-gates/l3/contract-run2.json --evidence artifacts/B03/circle-y123-20261218/perf-step4-r4-gates/l3/run2`
- 状态：**`manual-required`**，退出码 3，耗时 `1,726,759 ms`（2026-12-21T16:00:47Z 至 16:29:33Z）。自动阶段全部通过，但不是完整 L3 PASS。
- 自动检查：20 KB 检查 2,055 文件无超限；冻结/需求包哈希匹配；隔离构建 `✓ built in 15.46s`；全仓 Node `4247 / 4246 / 0 / 1 skipped / 0 todo`；全量 Playwright `127 specs / 508 expected / 0 unexpected / 0 skipped / 0 flaky`（`219,651 ms`，空闲端口 `15305`，改写 27 个隔离副本文件）；`export-contract` 仍输出 `missing seq: 124,125`。
- 证据：`perf-step4-r4-gates/l3/run2/validation.json`、`report.md`、`logs/node-test-full.log`、`logs/build.log`、`logs/playwright.log`、`logs/export-contract.log`、`perf-step4-r4-gates/l3/run2-exit-code.txt`。

#### L3 未执行的人工门

1. 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
2. 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替。
3. AGENTS §7 真实桌面快捷方式启动：新进程、运行版本、HTTP 200、首屏可阅读耗时与基本操作。
4. 真实生产只读取证：T+0/T+5/T+10/T+15 健康、建表、候选、抓取、下载、重扫、封面与逐站逐口限流。
5. 最终人工验收与发布裁决。

**结论边界：L2 机械门 PASS；L3 自动阶段 PASS，但整体 `manual-required`，不能宣称完整 L3 PASS，更不能宣称已验收或已发布。**

## 4. 性能前后对比实测

### 4.1 口径与样本数

- Step 2 基线：S0 5 轮（4×60 秒 + 1×600 秒）、S2 5 轮、S3 5 轮、S4 5 轮、S6 每规模 5 轮、S7 5 轮。
- r2 / r3 / r4：S0 3 轮（均 60 秒）、S2 3 轮、S3 3 轮、S4 2 轮、S6 每规模 3 轮、S7 2 轮。
- 百分位数为实测聚合；样本数不同，尤其 steady event loop、长时 Working Set、S4/S7 尾部指标不能视为严格同分布对比。Group 标准套件没有 A/A 对照，小差值不应单独作为达标或退化结论。
- r4 没有 600 秒 S0 轮；Working Set 只与 Step 2 的 60 秒轮比较，不能据此推断长时内存。
- **S4 口径限制**：Group 标准 S4 驱动使用串行状态查询，实际相邻请求间隔约 1.6–1.8 秒（见 Astra r4 报告），不是 50 ms 并发探针。标准 S4 数字不能与 Astra 专用 50 ms 实验直接等同；后者作为补充证据单列。
- **S6 口径限制**：Group 标准 `s6-worker-after.mjs` 逐对调用 `metricsOfPair` + `comparePair`，未调用 r4 新增的 `metricsOfBatch`；它测的是旧单对路径，不是生产批处理路径。标准 S6 结果只说明旧路径相对 r3 持平，不能替代批处理路径证据。
- 本轮全部性能数据来自快照 `D:\tmp\r275-step4-r4-snapshot-20261221-223227`，不含采集期间并行出现的 `TopBarActions.vue` / `topbar.spec.js` 改动。
- 性能采集与门禁分时执行；性能采集期间未运行测试或 profiler。机器负载在采集后记录为 12%，S2 期间抽查为 29%。

### 4.2 S0：双击启动、首屏、CPU 与 event loop

| 指标 | Step 2 | r2 | r3 | r4 | r4 vs Step 2 | r4 vs r3 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 启动→首个 health p50 | 7266.797 | 10146.345 | 4717.650 | **4738.362** | -34.79% | +0.44% |
| 启动→首个 health p95 | 7639.002 | 10593.741 | 5758.474 | **5294.911** | -30.69% | -8.05% |
| 首个 `/api/waterfall` p50 | 1864.433 | 4515.302 | 2433.697 | **1927.741** | +3.40% | -20.79% |
| 首个 `/api/waterfall` p95 | 2428.150 | 5640.698 | 3232.323 | **2014.883** | -17.02% | -37.66% |
| 浏览器首个 cover p50 | 746.566 | 354.573 | 468.486 | **424.257** | -43.17% | -9.44% |
| 浏览器首个 cover p95 | 811.748 | 366.461 | 709.112 | **431.982** | -46.78% | -39.08% |
| 浏览器首个 waterfall p50 | 1025.747 | 1139.102 | 1052.295 | **947.048** | -7.67% | -10.00% |
| 浏览器首个 waterfall p95 | 1308.006 | 1276.629 | 1250.418 | **1675.633** | +28.11% | +34.01% |
| 浏览器首页请求 p50 | 1783.566 | 15.694 | 9.599 | **4.107** | -99.77% | -57.21% |
| 浏览器首页请求 p95 | 5301.562 | 47.501 | 2613.438 | **9.561** | -99.82% | -99.63% |
| 冷启动 event loop p50 | 15.655 | 15.581 | 15.590 | **15.554** | -0.65% | -0.23% |
| 冷启动 event loop p95 | 16.118 | 16.106 | 16.115 | **16.088** | -0.19% | -0.17% |
| 冷启动 event loop p99 | 18.606 | 24.578 | 39.866 | **23.128** | +24.30% | -41.99% |
| 冷启动 event loop max | 4833.416 | 6411.573 | 3238.888 | **2234.412** | -53.77% | -31.01% |
| steady event loop p50 | 15.558 | 15.570 | 15.561 | **15.558** | 0.00% | -0.02% |
| steady event loop p95 | 26.941 | 16.108 | 16.079 | **16.068** | -40.36% | -0.07% |
| steady event loop p99 | 314.624 | 197.421 | 16.283 | **16.423** | -94.78% | +0.86% |
| steady event loop max | 9790.487 | 1673.593 | 1245.434 | **1032.530** | -89.45% | -17.09% |
| Node 进程 CPU p95 范围 | 196.07–203.47 | 197.79–202.82 | 107.29–195.79 | **178.83–198.30** | -8.79% / -2.54% | +66.67% / +1.28% |
| Node 进程 CPU max 范围 | 209.11–232.45 | 216.80–284.25 | 212.23–290.86 | **219.95–297.60** | +5.18% / +28.03% | +3.64% / +2.32% |
| 机器 CPU p95 范围 | 51.62–65.15 | 57.82–68.41 | 66.01–89.94 | **75.10–80.08** | +45.51% / +22.91% | +13.77% / -10.97% |
| 机器 CPU max 范围 | 65.70–100.00 | 63.32–91.49 | 77.67–94.68 | **86.96–93.26** | +32.35% / -6.74% | +11.95% / -1.50% |
| Working Set max MiB 范围 | 409.34–1248.21 | 391.86–453.66 | 398.42–428.03 | **371.65–473.51** | -9.21% / -62.06% | -6.72% / +10.63% |
| 最大线程范围 | 51–87 | 51–51 | 51–62 | **47–62** | -7.84% / -28.74% | -7.84% / 0.00% |
| 最大句柄范围 | 360–644 | 347–352 | 345–352 | **339–357** | -5.83% / -44.57% | -1.74% / +1.42% |
| 磁盘队列 p95 范围 | 1.738–3.980 | 2.863–5.308 | 2.535–3.356 | **2.322–3.062** | +33.60% / -23.07% | -8.40% / -8.76% |

event loop 样本数：冷启动 Step 2 `31,340`、r2 `7,354`、r3 `8,735`、r4 `9,264`；steady Step 2 `45,286`、r2 `2,337`、r3 `1,419`、r4 `1,414`。

要点：

- 启动到首个 health 与浏览器首封面相对 Step 2 明显改善；相对 r3，health p50 基本持平（`+0.44%`），首个 `/api/waterfall` p50 从 `2433.697` 降到 `1927.741 ms`（`-20.79%`），p95 `-37.66%`。
- 首个 `/api/waterfall` p50 仍比 Step 2 慢 `3.40%`，未完全回到基线；p95 已低于 Step 2 `17.02%`。
- 冷启动 event loop p99 `23.128 ms` 仍比 Step 2 `18.606 ms` 高 `24.30%`，但比 r3 `39.866 ms` 改善 `41.99%`；max 比 Step 2 降低 `53.77%`。steady event loop 的 p95/p99/max 均大幅优于 Step 2，p99/max 与 r3 基本持平或更好。
- 浏览器首个 waterfall p50 改善，但 p95 因单轮 `1675.633 ms` 高于 Step 2 `28.11%`、高于 r3 `34.01%`，属于尾部回退。
- 机器 CPU p95 范围高于 Step 2 与 r3 低端；Node 进程 CPU p95 范围略低于 Step 2，但 Node CPU max 峰值高于 Step 2；不能据此宣称 CPU 开销全面下降。
- Working Set 只与 Step 2 的 60 秒轮（409–496 MiB）对比，r4 为 371.65–473.51 MiB；没有 600 秒轮，不能判断长时驻留。

### 4.3 S2：高缓存画家 24 与低缓存画家 922

#### 高缓存画家 24（Step 2 50 次切换 / r2 30 / r3 30 / r4 30）

| 指标 | Step 2 | r2 | r3 | r4 | r4 vs Step 2 | r4 vs r3 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 可交互 p50 | 8117.305 | 6233.315 | 5044.333 | **7218.931** | -11.07% | +43.11% |
| 可交互 p95 | 106523.197 | 53419.847 | 42917.341 | **44629.492** | -58.10% | +3.99% |
| 首封面 p50 | 9062.536 | 7521.546 | 8367.100 | **11076.568** | +22.22% | +32.38% |
| 首封面 p95 | 40719.156 | 65143.748 | 46995.949 | **64386.404** | +58.12% | +37.00% |
| 10 封面 wall p50 | 1612.766 | 114.260 | 2209.885 | **2375.503** | +47.29% | +7.49% |
| 10 封面 wall p95 | 4328.124 | 435.928 | 3704.063 | **3810.740** | -11.95% | +2.88% |
| 详情完成 p50 | 583.954 | 23.372 | 473.345 | **447.886** | -23.30% | -5.38% |
| 详情完成 p95 | 967.160 | 33.288 | 701.710 | **726.117** | -24.92% | +3.48% |
| 翻页 p50 | 63.703 | 8.144 | 400.501 | **427.509** | +571.10% | +6.74% |
| 翻页 p95 | 529.826 | 28.533 | 730.097 | **910.109** | +71.78% | +24.66% |
| 封面失败数 | 10 / 500 | 0 / 300 | 0 / 300 | **0 / 300** | — | — |
| 详情失败数 | 50 / 50 | 30 / 30 | 30 / 30 | **30 / 30** | — | — |
| 翻页失败数 | 0 | 0 | 0 | **0** | — | — |

#### 低缓存画家 922（Step 2 50 次切换 / r2 30 / r3 30 / r4 30）

| 指标 | Step 2 | r2 | r3 | r4 | r4 vs Step 2 | r4 vs r3 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 可交互 p50 | 6393.640 | 5626.200 | 2720.051 | **2848.564** | -55.45% | +4.72% |
| 可交互 p95 | 8919.187 | 7090.119 | 6402.179 | **5128.415** | -42.50% | -19.90% |
| 首封面 p50 | 9964.380 | 9546.145 | 6960.540 | **7119.793** | -28.55% | +2.29% |
| 首封面 p95 | 13523.171 | 11311.885 | 11672.433 | **13887.338** | +2.69% | +18.98% |
| 10 封面 wall p50 | 2324.765 | 668.730 | 3424.592 | **2384.091** | +2.55% | -30.38% |
| 10 封面 wall p95 | 5019.426 | 30023.426 | 30009.536 | **30015.594** | +497.99% | +0.02% |
| 详情完成 p50 | 422.728 | 86.993 | 390.148 | **520.094** | +23.03% | +33.31% |
| 详情完成 p95 | 862.065 | 624.343 | 705.147 | **779.404** | -9.59% | +10.53% |
| 翻页 p50 | 174.833 | 55.674 | 437.294 | **484.798** | +177.29% | +10.86% |
| 翻页 p95 | 506.626 | 686.856 | 941.248 | **1153.630** | +127.71% | +22.56% |
| 封面失败数 | 68 / 500（13.6%） | 32 / 300（10.7%） | 76 / 300（25.3%） | **30 / 300（10.0%）** | — | — |
| 详情失败数 | 2 / 50 | 0 / 30 | 0 / 30 | **0 / 30** | — | — |
| 翻页失败数 | 0 | 0 | 0 | **0** | — | — |

要点：

- **高缓存画家 24 是 r4 最明确的回退区**。相对 r3，可交互 p50 `+43.11%`、首封面 p50 `+32.38%`、首封面 p95 `+37.00%`；相对 Step 2，首封面 p50 `+22.22%`、p95 `+58.12%`。三轮 r4 均出现前两次高缓存切换约 `38–49 秒`，之后高缓存切换约 `4.5–12.4 秒`；可交互 p50 仍比 Step 2 低 `11.07%`，但首封面中位数已高于 Step 2。该回退需要 Astra 定位（背景任务竞争、查询路径或调度让行组合因素均未在本轮分离）。
- 高缓存翻页 p50/p95 相对 Step 2 仍为 `+571.10% / +71.78%`，相对 r3 为 `+6.74% / +24.66%`；这不是本轮新出现的唯一问题，但 r4 未修复且略有恶化。
- 高缓存详情 30/30 为 HTTP 502，与 r2/r3 的 30/30、Step 2 的 50/50 一致，属于该隔离场景的既有特征；未发现新的详情状态类别。
- 低缓存画家封面失败从 r3 的 `76/300` 降到 `30/300`（10.0%），与 r2 的 `32/300` 接近，明显优于 Step 2 的 13.6%；但 10 封面 wall p95 仍为 `30,015.6 ms`（30 秒超时），低缓存封面尾部问题仍在。
- 低缓存详情 p50 `520.094 ms`（相对 r3 `+33.31%`）、翻页 p50 `484.798 ms`（相对 r3 `+10.86%`、p95 `+22.56%`）出现回退；低缓存可交互 p95 相对 r3 改善 `19.90%`，但 p50 略慢 `4.72%`。S2 低缓存呈“封面失败率改善、交互 p95 改善、详情/翻页中位数回退”的混合结果。

### 4.4 S3：后台任务状态下的前台交互

| 指标 | Step 2 | r2 | r3 | r4 | r4 vs Step 2 | r4 vs r3 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 初始加载 p50 | 3067.006 | 7156.004 | 2730.748 | **2373.827** | -22.60% | -13.07% |
| 初始加载 p95 | 6274.277 | 8728.892 | 3005.239 | **3274.249** | -47.81% | +8.95% |
| 可交互 p50 | 3505.055 | 2032.724 | 1208.125 | **954.065** | -72.78% | -21.03% |
| 可交互 p95 | 30114.043 | 4471.408 | 3750.118 | **3382.946** | -88.77% | -9.79% |
| 首封面 p50 | 4371.470 | 2579.962 | 1700.973 | **1449.972** | -66.83% | -14.76% |
| 首封面 p95 | 31387.597 | 5215.405 | 4624.034 | **4187.214** | -86.66% | -9.45% |
| 详情完成 p50 | 197.082 | 13.530 | 21.027 | **14.114** | -92.84% | -32.88% |
| 详情完成 p95 | 10001.739 | 147.770 | 76.905 | **86.043** | -99.14% | +11.88% |
| 翻页 p50 | 32.789 | 9.986 | 5.749 | **3.749** | -88.57% | -34.79% |
| 翻页 p95 | 156.014 | 111.107 | 29.254 | **29.293** | -81.22% | +0.13% |
| 画家 922 可交互 p50 | 6048.086 | 2676.288 | 1560.256 | **1148.317** | -81.01% | -26.40% |
| 画家 922 可交互 p95 | 105154.297 | 3642.182 | 3750.118 | **3382.946** | -96.78% | -9.79% |
| 画家 490 可交互 p50 | 2669.327 | 1906.347 | 1081.707 | **897.312** | -66.38% | -17.05% |
| 画家 490 可交互 p95 | 6837.465 | 4471.408 | 1448.274 | **1119.590** | -83.63% | -22.69% |

要点：

- S3 全部前台指标相对 Step 2 均大幅改善：可交互 p50 `-72.78%`、首封面 p50 `-66.83%`、详情 p50 `-92.84%`、翻页 p50 `-88.57%`；画家 922/490 可交互 p50 分别 `-81.01% / -66.38%`。
- 相对 r3，S3 可交互、首封面、详情、翻页 p50 均改善（`-14.76%` 至 `-34.79%`）；p95 大多数改善，但初始加载 p95 `+8.95%`、详情 p95 `+11.88%`、翻页 p95 `+0.13%` 略高于 r3，仍远优于 Step 2。
- S3 是本轮最稳定的改善区，尤其“后台任务下前台可交互”p50 已进入约 `0.9–1.15 秒` 区间；但 p95 仍在 `3.38 秒`（可交互/画家 922）和 `4.19 秒`（首封面），尚未达到无尾延迟风险。

### 4.5 S4：详情快速连续切换

| 指标 | Step 2 | r2 | r3 | r4 | r4 vs Step 2 | r4 vs r3 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 预热 p50 | 4861.129 | 6440.143 | 3630.639 | **4310.625** | -11.32% | +18.73% |
| 预热 p95 | 54094.836 | 49447.518 | 43445.845 | **44530.778** | -17.68% | +2.50% |
| rapid p50 | 118.277 | 19230.251 | 649.954 | **484.501** | +309.63% | -25.46% |
| rapid p95 | 25530.475 | 43958.397 | 60004.020 | **59237.436** | +132.03% | -1.28% |
| queuedForMs p50 | 206 | 57 | 2 | **1** | -99.51% | -50.00% |
| queuedForMs p95 | 548 | 358 | 722 | **5** | -99.09% | -99.31% |
| 预热成功 / 总数 | 77 / 80 | 28 / 32 | 29 / 32 | **28 / 32** | — | — |
| rapid 成功 / 总数 | 100 / 100 | 40 / 40 | 30 / 40 | **30 / 40** | — | — |
| rapid 失败数 | 0 / 100 | 0 / 40 | 10 / 40 | **10 / 40** | — | — |
| `current=true` 数 | 29 / 100 | 26 / 40 | 13 / 40 | **14 / 40** | — | — |
| current 状态分布 | — | — | running 6 / idle 27 / waiting_current 7 | **running 4 / idle 26 / waiting_current 10** | — | — |

- r4 两轮 rapid 失败均为每轮 5 个，合计 **10/40（25%）**：`8×HTTP 502 + 2×timeout`；r3 为 `7×HTTP 502 + 3×timeout`，Step 2/r2 为 0 失败。rapid p95 仍约 `59.2 秒`，不能宣称详情快速切换可靠性已恢复。
- `queuedForMs` p95 从 r3 的 `722 ms` 降到 `5 ms`（p50 `1 ms`），`current=true` 从 `13/40` 略升到 `14/40`，与 r4 详情准入让行改动方向一致；但端到端仍有 8 个 HTTP 502 与 2 个超时，说明准入等待已不是主要瓶颈。
- **补充证据（Astra r4 专用 50 ms 并发探针，非 Group 标准驱动）**：全冷 10 对每侧 200/200 内容正确，最后一张最先取件 `0/10 → 10/10`，末张中位耗时 `93.28 → 62.77 ms`（配对比 95% 区间 `0.647–0.686`）；但包含离开项的 200 次耗时 p95 `1,434.23 → 1,527.16 ms`（`+6.5%`，超过 5% 保护线）。全热补测 200/200，p95 `0.457 → 0.538 ms`；16 热 4 冷补测最新优先 `0/10 → 10/10`、末张 `93.80 → 62.23 ms`。该实验使用合成通道、无真实 502/断连/超时，不能覆盖 Group 标准 S4 观察到的真实 502 与超时。证据：`perf-step3-r4/interactive.mjs`、`i-ab.ndjson`、`rapid-summary.json`、`report-astra-perf-step3-r4.md`。

### 4.6 S6：相似度批处理

**Group 标准 S6（逐对 `metricsOfPair`，非生产批路径）**：

| 图数 | 指标 | Step 2 | r2 | r3 | r4 | r4 vs Step 2 | r4 vs r3 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 32 | total p50 | 398.947 | 356.620 | 489.831 | **357.396** | -10.42% | -27.04% |
| 32 | total p95 | 844.469 | 358.119 | 548.205 | **371.530** | -56.00% | -32.23% |
| 32 | compute p50 | 388.752 | 342.964 | 466.201 | **347.842** | -10.52% | -25.39% |
| 32 | compute p95 | 826.077 | 343.359 | 525.965 | **348.365** | -57.83% | -33.77% |
| 32 | write p50 | 12.265 | 13.656 | 22.240 | **11.491** | -6.31% | -48.33% |
| 32 | write p95 | 18.392 | 14.760 | 23.630 | **23.165** | +25.95% | -1.97% |
| 128 | total p50 | 2074.340 | 1901.595 | 1419.942 | **1435.631** | -30.79% | +1.10% |
| 128 | total p95 | 2241.095 | 1914.339 | 1429.951 | **1450.188** | -35.29% | +1.42% |
| 128 | compute p50 | 1993.333 | 1820.686 | 1348.234 | **1364.777** | -31.53% | +1.23% |
| 128 | compute p95 | 2141.258 | 1820.867 | 1354.030 | **1380.466** | -35.53% | +1.95% |
| 128 | write p50 | 81.334 | 80.728 | 81.718 | **69.722** | -14.28% | -14.68% |
| 128 | write p95 | 99.837 | 93.653 | 82.755 | **70.853** | -29.03% | -14.38% |
| 256 | total p50 | 7084.520 | 6507.679 | 3837.068 | **3734.642** | -47.28% | -2.67% |
| 256 | total p95 | 7347.672 | 6579.597 | 3896.798 | **4781.118** | -34.93% | +22.69% |
| 256 | compute p50 | 6764.031 | 6087.400 | 3524.211 | **3465.183** | -48.77% | -1.67% |
| 256 | compute p95 | 6966.281 | 6093.641 | 3583.627 | **4455.256** | -36.05% | +24.32% |
| 256 | write p50 | 364.701 | 414.038 | 313.171 | **300.638** | -17.57% | -4.00% |
| 256 | write p95 | 438.690 | 492.197 | 377.757 | **325.861** | -25.72% | -13.74% |
| 512 | total p50 | 22958.914 | 20167.442 | 9987.261 | **10288.707** | -55.19% | +3.02% |
| 512 | total p95 | 27389.240 | 21272.978 | 10068.034 | **10582.485** | -61.36% | +5.11% |
| 512 | compute p50 | 21287.004 | 18756.761 | 8543.022 | **8934.342** | -58.03% | +4.58% |
| 512 | compute p95 | 25274.208 | 19762.854 | 8553.233 | **8982.224** | -64.46% | +5.02% |
| 512 | write p50 | 1671.910 | 1470.337 | 1444.239 | **1431.603** | -14.37% | -0.87% |
| 512 | write p95 | 2115.032 | 1510.123 | 1514.801 | **1648.144** | -22.07% | +8.80% |

补充指标（r4 标准 S6）：

- 每档均 3 轮、0 失败；对数分别为 `496 / 8,128 / 32,640 / 130,816`。
- worker CPU 平均核数 p50：`1.223 / 1.295 / 1.214 / 1.176`（Step 2 `1.386–1.608`，r3 `1.117–1.299`）。
- RSS 增量最大值：`5.80 / 9.14 / 57.76 / 163.40 MiB`（512 的 Step 2 为 `132.42 MiB`，r3 为 `162.40 MiB`；r4 相对 r3 `+0.6%`，相对 Step 2 `+23.4%`）。
- 前端 health p95：`1.15–1.23 ms`；前端 waterfall p50/p95：`612/1491`、`653/1254`、`602/1402`、`638/1479 ms`（优于 r3 的约 `696–784 / 1491–1833 ms`，远优于 Step 2 的 `2305–2576 / 2964–4305 ms`）。
- 512 标准 total p50 相对 Step 2 `-55.19%` 主要来自 r2/r3 已建立的优化；相对 r3 r4 为 `+3.02%`（compute `+4.58%`，write `-0.87%`），没有显示 r4 批处理收益。原因不是 r4 批处理无效，而是 **Group 标准驱动没有调用 `metricsOfBatch`**：`s6-worker-after.mjs` 逐对调用 `metricsOfPair`，而生产 `executor.js` 在 `metricsOfBatch` 存在时走批路径。
- 标准 S6 尾部同样未全面改善：256 图 total p95 相对 r3 `+22.69%`（第三轮 `4,781 ms` 拉高），512 图 total p95 `+5.11%`、write p95 `+8.80%`；32 图 write p95 相对 Step 2 `+25.95%`。这些尾部变化与三轮小样本噪声交织，不能判为稳定回退，也不能判为无退化。

**补充证据（Astra r4 受控批处理实验，非 Group 标准门禁）**：

- 固定语料、预载输入、每 32 对流式提交的批路径：512 图墙时 `8,332 → 5,270 ms`（`-36.7%`，配对比 95% 区间 `0.629–0.645`）；CPU `10,155 → 9,827 ms`；峰值 `192,040 → 181,996 KiB`（`-5.2%`）；计算窗口 RSS 起止差 `106.79 → 96.99 MiB`。32/128/256 墙时分别为 `345→258`、`1,371→1,038`、`3,502→2,314 ms`。
- 含真实 executor/SQLite WAL 提交的独立轨（512 图、130,816 对、224 命中、4,088 次提交）：墙时 `13,222.91 → 10,241.85 ms`（`-22.5%`），事务 `4,141.70 → 4,085.66 ms`，CPU `13,312 → 13,079 ms`；但含提交终身峰值跨轮中位数 `201,592 → 204,724 KiB`（`+1.6%`），起止差中位数 `119,029,760 → 122,068,992 bytes`，**未证实完整流程降峰**。
- 证据：`perf-step3-r4/pairs.mjs`、`perf-step3-r4/small-summary.json`、`perf-step3-r4/medium-summary.json`、`perf-step3-r4/summary.json`、`perf-step3-r4/commit.mjs`、`perf-step3-r4/commit-summary.json`、`report-astra-perf-step3-r4.md`。

### 4.7 S7：Python 子进程 churn

| 指标 | Step 2 | r2 | r3 | r4 |
| --- | ---: | ---: | ---: | ---: |
| 每轮 spawn / exit | 87 / 87 | 44 / 44 | 44 / 44 | **44 / 44** |
| idleCapacity 后存活 | 22–24 | 1 | 1 | **1** |
| 最终 retire 后存活 | 0 | 0 | 0 | **0** |
| 请求 p50 范围 | 3.353–4.475 | 2.563–2.565 | 3.058–3.075 | **2.706–2.808** |
| 请求 p95 范围 | 1014.012–1015.801 | 1018.415–1018.558 | 1015.734–1016.966 | **1015.190–1017.452** |
| 快照峰值 Working Set MiB | 36.305–36.426 | 36.414–36.418 | 36.500–36.520 | **36.520–36.531** |
| 每轮错误路径数 | 40 | 40 | 40 | **40** |

两轮 S7 阶段成功数与基线一致：`sameKey` 100/100、`differentOrigin` 20/20、`differentAccount` 20/20、`idleCapacity` 25/25；`differentProxy` 与 `differentTimeout` 为预期错误路径，成功数 0/20，不计作回归。spawn/exit 相对 Step 2 减半（87→44），idle 存活从 22–24 降到 1；请求 p50 比 r3 改善（`3.06–3.08 → 2.71–2.81 ms`），仍略高于 r2；请求 p95 与基线一致（约 1.015 秒）；峰值 Working Set 36.52–36.53 MiB，比 r3 高约 0.02 MiB，基本持平。

## 5. 总体性能判断

- **有效改善项**：
  - S0 启动到首个 health（p50 `-34.79%`、p95 `-30.69%` vs Step 2）；首个 `/api/waterfall` 相对 r3 `-20.79% / -37.66%`；浏览器首封面相对 Step 2 `-43.17% / -46.78%`；steady event loop p95/p99/max 相对 Step 2 大幅改善；线程/句柄与 60 秒 Working Set 低于 Step 2 60 秒轮。
  - S3 全部前台指标相对 Step 2 大幅改善，相对 r3 多数继续改善；后台任务下前台可交互 p50 降到 `954 ms`，首封面 p50 降到 `1,450 ms`。
  - S4 `queuedForMs` p95 `722 → 5 ms`，`current=true` `13/40 → 14/40`，rapid p50 相对 r3 `-25.46%`。
  - S2 低缓存画家封面失败 `76/300 → 30/300`，10 封面 wall p50 相对 r3 `-30.38%`；高缓存封面失败保持 `0/300`。
  - S6 32 图 total p50 相对 r3 `-27.04%`，256 图 `-2.67%`（但 256 p95 `+22.69%`，见 4.6）；前端 health/waterfall 继续改善；512 RSS 相对 r3 基本持平（`+0.6%`）。
  - S7 spawn/exit、idle 存活保持 r2/r3 改善水平，请求 p50 较 r3 改善。
- **明确回退或未解决项**：
  - S2 高缓存画家 24 相对 r3 可交互 p50 `+43.11%`、首封面 p50 `+32.38%`、首封面 p95 `+37.00%`；相对 Step 2 首封面 p50 `+22.22%`。三轮前两次高缓存切换均约 38–49 秒，需进一步定位。
  - S2 翻页 p50/p95 相对 Step 2 仍 `+571.10% / +71.78%`；S2 低缓存详情 p50 相对 r3 `+33.31%`、翻页 p50/p95 相对 r3 `+10.86% / +22.56%`；低缓存 10 封面 wall p95 仍约 30 秒。
  - S4 标准驱动仍有 `10/40` rapid 失败（8×502 + 2×timeout），rapid p95 约 `59.2 秒`；相对 Step 2/r2 的 0 失败仍是严重可靠性回退，Astra 专用 50 ms 合成探针不能覆盖真实 502/超时。
  - S0 冷启动 event loop p99 相对 Step 2 `+24.30%`；浏览器首个 waterfall p95 相对 Step 2 `+28.11%`；机器 CPU p95 范围高于 Step 2；Node CPU max 峰值高于 Step 2。
  - S6 标准驱动相对 r3 基本持平，512 RSS 163.4 MiB 高于 Step 2 132.4 MiB；标准驱动未覆盖生产批路径，不能作为 r4 批处理收益的门禁证据。
  - S7 请求 p95 仍约 1.015 秒，峰值 Working Set 略高于 r3，变化很小。
- **门禁判断**：L2 机械门 PASS；L3 自动阶段 PASS 但整体 `manual-required`；性能并非全量无退化，不能判定“性能门禁通过”或“全量回归无退化”。
- **发布状态**：未验收、未发布。未执行真实桌面快捷方式 T+0/T+5/T+10/T+15、真实生产只读四轮采样、五项最高要求人工核查与最终人工裁决。

## 6. 后续建议（供主控/Astra 派单）

1. 定位并修复 S2 高缓存画家 24 的前两次切换长尾（约 38–49 秒）及翻页中位数回退；复核 S2 低缓存详情/翻页相对 r3 的回退。
2. 对 S4 标准驱动剩余的 8×HTTP 502 + 2×timeout 做分段归因，区分上游失败、准入/调度与超时预算；保留 Astra 50 ms 探针的“包含离开项 p95 +6.5%”保护线结论。
3. 为 Group 标准 S6 增加生产批路径驱动（调用 `metricsOfBatch` 或真实 executor），与 Astra 受控实验互相校验；继续观察 512 图 RSS/峰值与提交轨内存。
4. 对采集期间并行新增的 `src/web/shell/TopBarActions.vue` 与 `tests/e2e/shell/topbar.spec.js` 另跑受影响门禁；本轮快照不包含它们。
5. 完成 L3 五项人工门与真实桌面/生产只读证据后，再做最终验收裁决。

## 7. 证据索引

- 环境与派单：`perf-step4-r4-gates/environment-before.json`、`perf-step4-r4-gates/dispatch-manifest.json`、`perf-step4-r4-gates/snapshot-path.txt`、`perf-step4-r4-gates/integrity/snapshot-files.json`
- P25：`perf-step4-r4-gates/p25/run.txt`、`exit-code.txt`、`isolated-context.json`
- 诊断日志：`perf-step4-r4-gates/diagnostics/run.txt`、`exit-code.txt`
- JXL：`perf-step4-r4-gates/jxl/run.txt`、`exit-code.txt`、`build.log`
- L2：`perf-step4-r4-gates/l2/run1/validation.json`、`report.md`、`logs/node-test-full.log`、`logs/build.log`、`logs/export-contract.log`、`perf-step4-r4-gates/l2/exit-code.txt`
- L3 run1（停滞）：`perf-step4-r4-gates/l3/run1/validation.json`、`logs/node-test-full.log`、`perf-step4-r4-gates/l3/hang-before-termination.json`、`terminate-test-child.txt`
- L3 定向复跑：`perf-step4-r4-gates/l3/targeted-1098-after-hang.log`、`targeted-1098-exit-code.txt`
- L3 run2（正式）：`perf-step4-r4-gates/l3/run2/validation.json`、`report.md`、`logs/node-test-full.log`、`logs/build.log`、`logs/playwright.log`、`logs/export-contract.log`、`perf-step4-r4-gates/l3/run2-exit-code.txt`
- 性能资产复制：`perf-step4-r4-gates/performance/assets-copy.json`、`assets-copy.log`
- 性能采集与聚合：`perf-step4-r4-gates/performance/collect-run.log`、`collect-exit-code.txt`、`summarize-after.log`、`summarize-exit-code.txt`、`after-aggregate.json`、`after-vs-step2.json`
- 四版本对比：`perf-step4-r4-gates/performance/comparison-step2-r2-r3-r4.json`、`compare-after.log`、`build-comparison.log`、`build-comparison-exit-code.txt`
- 原始性能证据：`perf-step4-r4-gates/performance/runs/`、`evidence-manifest.json`、`evidence-manifest.csv`、`archive-evidence.log`、`archive-evidence-exit-code.txt`
- 性能环境与端口：`perf-step4-r4-gates/performance/environment-before.json`、`environment-after.json`、`port-range-before.json`、`port-range-after.json`
- 源库完整性：`perf-step4-r4-gates/integrity/source-db-before.json`、`source-db-after.json`、`source-db-comparison.json`
- 工作树完整性：`perf-step4-r4-gates/integrity/worktree-before.json`、`worktree-after.json`、`worktree-comparison.json`、`worktree.diff.txt`、`worktree-after.diff.txt`、`worktree.cached.diff.txt`、`worktree-after.cached.diff.txt`
- 生产端口与残留进程：`perf-step4-r4-gates/integrity/production-port-3001-before.json`、`perf-step4-r4-gates/performance/port-range-after.json`、`perf-step4-r4-gates/integrity/leftover-processes-after.json`
- Astra r4 受控实验（补充证据）：`perf-step3-r4/`、`report-astra-perf-step3-r4.md`
