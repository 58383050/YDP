# R275 极限性能优化 Step 4 r3：L2/L3 全量门禁与性能前后实测事实报告

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-21
- 状态：**P25 8/8 PASS；诊断日志 2/2 PASS；JXL 定向 3/3 PASS；L2 机械门 PASS（run2 干净重跑）；L3 自动阶段 PASS、整体 `manual-required`；性能部分明显改善但存在明确回退；未验收；未发布**
- 隔离验证快照：`D:\tmp\r275-step4-r3-snapshot-20261221-183744`
- 隔离性能根目录：`D:\tmp\r275-perf-step4-r3-after-20261221`
- 证据根目录：`artifacts/B03/circle-y123-20261218/perf-step4-r3-gates/`
- Step 2 基线：`artifacts/B03/circle-y123-20261218/perf-step2-facts/summary/aggregate.json`
- r2 对照：`artifacts/B03/circle-y123-20261218/perf-step4-r2-gates/performance/after-aggregate.json`
- 优化后 r3 聚合：`artifacts/B03/circle-y123-20261218/perf-step4-r3-gates/performance/after-aggregate.json`
- 三方对比机器结果：`artifacts/B03/circle-y123-20261218/perf-step4-r3-gates/performance/comparison-step2-r2-r3.json`

本报告只记录本轮隔离实测事实。本轮未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码，未启动、重启或停止生产服务；未修改当前维护台账（由主控同步）。

## 1. 结论摘要

1. **P25 性能测试：8 tests / 8 pass / 0 fail / 0 skipped，退出码 0。**
2. **性能诊断日志测试：2 tests / 2 pass / 0 fail / 0 skipped，退出码 0。**
3. **原唯一失败 JXL 恢复入口：3 tests / 3 pass / 0 fail / 0 skipped，退出码 0。** 上一轮 r2 的 `main.js:103` 恢复模式空值读取问题在本轮已修复。
4. **L2：PASS。** run1 在全仓 Node 的 `551-multi-account.test.mjs` 第 4 项处挂起超过 30 分钟，保留现场后终止测试子进程；随后在相同隔离快照上干净重跑 run2，结构、20 KB、原件、隔离构建和全仓 Node 均通过：`4242 tests / 4241 pass / 0 fail / 1 skipped / 0 todo`，耗时 `1,521,659 ms`。唯一跳过项为需要真实 X cookie 的 `504 real X cookie through encrypted storage and native worker`，未计作通过。
5. **L3：自动阶段 PASS，但整体状态为 `manual-required`（退出码 3），不能宣称完整 L3 PASS。** run1 被人工误终止，属于无效运行，不作为产品失败结论；干净重跑 run2 的自动检查全部通过：结构、20 KB、原件、隔离构建 `✓ built in 15.42s`、全仓 Node `4242 / 4241 / 0 / 1 skipped`、全量 Playwright `127 specs / 507 expected / 0 unexpected / 0 skipped / 0 flaky`。真实桌面快捷方式 T+0/T+5/T+10/T+15、真实生产只读四轮采样、逐站点逐端口人工审查及五项人工审查尚未执行。
6. **性能结论：部分显著改善、部分明确回退，不能判定“全量无退化”。**
   - 明显改善：S0 启动到首个 health（p50 -35.08%）、steady event loop p95/p99/max；S2 高/低缓存画师可交互与首封面中位数；S3 后台任务下初始加载、可交互、首封面、详情、翻页全项改善；S6 128/256/512 批处理总耗时与 compute（512 total p50 -56.50%、compute p50 -59.87%）、前端 health p95 与 waterfall；S7 spawn/exit 减半、idle 存活降至 1。
   - 明确回退或未解决：S0 首个 `/api/waterfall` 较 Step 2 慢（+30.53% p50）、冷启动 event loop p99 升至 39.866 ms（+114.26%）；S2 高缓存 10 封面 wall 与翻页中位数较 Step 2/r2 回退，低缓存封面失败率升至 76/300（25.3%）、10 封面 p95 仍约 30 秒；S4 rapid 失败 10/40（7×HTTP 502 + 3×timeout），rapid p95 达 60,004 ms，`current=true` 降至 13/40；S6 32 规模 total p50 较 Step 2 +22.78%、512 RSS 增量升至 162.4 MiB；S7 请求 p50 较 r2 略升。

## 2. 环境、隔离、源库与工作树完整性

### 2.1 环境

- Windows 10 10.0.19045，AMD Ryzen 7 4800H（7 核 / 14 逻辑处理器），34,222,706,688 bytes 内存。
- Node.js `v24.21.0`，Python `3.10.3`。
- 环境记录：`perf-step4-r3-gates/environment-before.json`、`perf-step4-r3-gates/performance/environment-after.json`。

### 2.2 隔离快照与派单

- 快照路径：`D:\tmp\r275-step4-r3-snapshot-20261221-183744`（`perf-step4-r3-gates/snapshot-path.txt`）。
- 快照隔离构建：`npm.cmd run build` 通过，`792 modules transformed`，`built in 21.73s`。
- 派单 manifest：`perf-step4-r3-gates/dispatch-manifest.json`，已通过 `node tools/check-workflow-manifest.mjs` 校验（`taskType=group-gate`、`model=group/group`、`validationLayer=l3`、`mutate=[]`）。
- 定向测试隔离上下文：`perf-step4-r3-gates/p25/isolated-context.json`（独立 `node-data` 目录、端口 42883、快照工作目录）。
- 性能隔离根目录：`D:\tmp\r275-perf-step4-r3-after-20261221`；性能资产从 Step 2 性能资产目录复制，`robocopy` 退出码 `1` 表示复制成功且存在已复制文件（记录见 `perf-step4-r3-gates/performance/assets-copy.json`）。

### 2.3 源库与工作树

源库三个文件在本轮采集前后字节数、SHA-256 全部一致：

| 文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `.data/r275.db` | 3,375,951,872 | `06B03542B6FB963546549FFC2D4E710649935A8CBEC380631C15E203C5EE36F6` |
| `.data/r275.db-wal` | 8,272 | `243C6DEE37569E8220C8740AE5D9DC1AD6AC009128F6CF2F9F1478EB12CE2665` |
| `.data/r275.db-shm` | 32,768 | `F2A3F5EFBB7E536104D1CFBA49E5586BE4096BBD8577F9E30E6C67BD31226D52` |

- 证据：`perf-step4-r3-gates/integrity/source-db-before.json`、`source-db-after.json`、`source-db-comparison.json`。
- HEAD 前后一致：`7cf0198f4620ebb7de1dae00d54c6f2124bfd8b5`；`git status --short --branch` 行集合一致。
- `git diff --binary -- src tests .data` 与 `git diff --cached --binary -- src tests .data` 前后内容一致。说明：before 快照由 PowerShell 以 CRLF 落盘，after 以 LF 落盘，原始字节哈希不同但按 LF 规范化后完全一致（`normalizedDiffSha256=CFB8FB567EF13EAA68753842C07A2AC75BF42533A58A2301633D95BB1326EDA5`，无任何文件段差异）。证据：`perf-step4-r3-gates/integrity/worktree-before.json`、`worktree-after.json`、`worktree-comparison.json`、`worktree.diff.txt`、`worktree-after.diff.txt`。
- 3001 端口采集前后均无监听：`perf-step4-r3-gates/integrity/production-port-3001-before.json`、`production-port-3001-after.json`。
- 性能端口 3900–4300 采集后无残留监听：`perf-step4-r3-gates/performance/port-range-after.json`。
- 采集后无本轮遗留的 node/Python 测试或性能进程：`perf-step4-r3-gates/integrity/leftover-processes-after.json`。

## 3. 定向测试与 L2/L3 门禁

### 3.1 定向测试（隔离快照）

| 测试 | 命令 | 结果 | 证据 |
| --- | --- | --- | --- |
| P25 性能入口 | `node --test tests/integration/b03/perf-step25-red.test.js` | **8 tests / 8 pass / 0 fail / 0 skipped**，退出码 `0`，耗时 2,606.14 ms | `perf-step4-r3-gates/p25/run.txt`、`exit-code.txt`、`isolated-context.json` |
| 性能诊断日志 | `node --test tests/unit/perf/diagnostics.test.mjs` | **2 tests / 2 pass / 0 fail / 0 skipped**，退出码 `0`，耗时 352.87 ms | `perf-step4-r3-gates/diagnostics/run.txt`、`exit-code.txt` |
| 原唯一失败 JXL 入口 | `node --test tests/integration/image/80-desktop-entry-jxl.test.mjs` | **3 tests / 3 pass / 0 fail / 0 skipped**，退出码 `0`，耗时 5,035.80 ms | `perf-step4-r3-gates/jxl/run.txt`、`exit-code.txt` |

JXL 三项分别为：解码器缺失时桌面入口拒绝进入正常运行态；解码器可用时桌面入口进入正常运行态并返回可访问地址；`npm start` 在解码器缺失时仍能进入数据库恢复模式（上一轮唯一失败项，本轮通过）。

### 3.2 L2

#### run1（中断，非最终结论）

- 命令：`node tools/validate.mjs l2 --batch B03 --snapshot artifacts/B03/circle-y123-20261218/perf-step4-r3-gates/l2/contract.json --e2e none --evidence artifacts/B03/circle-y123-20261218/perf-step4-r3-gates/l2/run1`
- 结构、20 KB（2,054 个文件无超限）、原件、隔离构建均通过（`✓ built in 16.89s`）。
- 全仓 Node 在 `tests/integration/identity/551-multi-account.test.mjs` 第 4 项（`duplicate content`）之后挂起超过 30 分钟；现场记录显示测试子进程 PID 118348 低 CPU、仅一个监听 socket。
- 保留现场后终止测试子进程树（PID 118348、140304），脚本按失败结束；`validation.json` 状态 `fail`，耗时 `2,507,931 ms`。
- 证据：`perf-step4-r3-gates/l2/run1/validation.json`、`report.md`、`logs/node-test-full.log`、`perf-step4-r3-gates/l2/hang-before-termination.json`、`terminate-test-child.txt`。
- 该次为首次观察到的挂起/中断事实，不作为产品稳定失败结论；正式结论以下方 run2 为准。

#### run2（干净重跑，当前结论）

- 命令：`node tools/validate.mjs l2 --batch B03 --snapshot artifacts/B03/circle-y123-20261218/perf-step4-r3-gates/l2/contract-run2.json --e2e none --evidence artifacts/B03/circle-y123-20261218/perf-step4-r3-gates/l2/run2`
- 结果：**PASS**，退出码 `0`，耗时 `1,521,659 ms`。
- 独立检查：20 KB 检查 2,054 个文件无超限；需求包、冻结原件、当前 UI 原件、批计划、排期、读者索引、决策台账、详情壳扫描、JXL 预检、gallery-dl 检查、`git diff --check` 全部通过；隔离构建 `✓ built in 15.05s`。
- 全仓 Node：**4242 tests / 4241 pass / 0 fail / 1 skipped / 0 todo**（1,218 个测试文件，`--test-concurrency=1`）。
- 唯一跳过项：`504 real X cookie through encrypted storage and native worker`（`# SKIP`），未计作通过。
- `export-contract` 输出 `missing seq: 124,125`，属于当前快照结构事实，不是本轮新增失败。
- 证据：`perf-step4-r3-gates/l2/run2/validation.json`、`report.md`、`logs/node-test-full.log`。

### 3.3 L3

#### run1（人为误终止，无效运行）

- 启动 L3 后，因按旧 PID 终止仍在推进的测试进程，run1 被中断并作废。
- 证据：`perf-step4-r3-gates/l3/run1/validation.json`、`logs/node-test-full.log`、`perf-step4-r3-gates/l3/hang-before-termination.json`、`terminate-test-child.txt`。
- 明确记录：run1 是人为误终止的无效运行，不是产品失败结论。

#### run2（干净重跑，当前结论）

- 命令：`node tools/validate.mjs l3 --batch B03 --snapshot artifacts/B03/circle-y123-20261218/perf-step4-r3-gates/l3/contract-run2.json --evidence artifacts/B03/circle-y123-20261218/perf-step4-r3-gates/l3/run2`
- 脚本状态：`manual-required`，退出码 `3`；自动阶段全部通过，耗时 `1,671,631 ms`。
- 结构、原件、20 KB（2,054 个文件）、隔离构建 `✓ built in 15.42s` 全部通过。
- 全仓 Node：**4242 tests / 4241 pass / 0 fail / 1 skipped / 0 todo**；唯一 skip 同上。
- 全量 Playwright：**127 specs / 507 expected / 0 unexpected / 0 skipped / 0 flaky**，耗时 216,844 ms。
- `export-contract` 输出 `missing seq: 124,125`（快照结构事实，非本轮新增失败）。
- 证据：`perf-step4-r3-gates/l3/run2/validation.json`、`report.md`、`logs/node-test-full.log`、`logs/playwright.log`。

#### L3 人工门未完成项（必须保留）

1. 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
2. 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行。
3. AGENTS §7 真实桌面快捷方式启动：新进程、运行版本、HTTP 200、首屏可阅读耗时与基本操作。
4. 真实生产只读取证：T+0/T+5/T+10/T+15 健康、建表、候选、抓取、下载、重扫、封面与逐站逐口限流。
5. 最终人工验收与发布裁决。

**结论边界：L2 机械门 PASS；L3 自动阶段 PASS，但整体 L3 为 `manual-required`，不能宣称完整 L3 PASS，更不能宣称已验收或已发布。**

## 4. 性能前后对比实测

### 4.1 口径与样本数

- Step 2 基线样本：S0 5 轮（4×60 秒 + 1×600 秒）、S2 5 轮、S3 5 轮、S4 5 轮、S6 每规模 5 轮、S7 5 轮。
- r2 样本：S0 3 轮（均 60 秒）、S2 3 轮、S3 3 轮、S4 2 轮、S6 每规模 3 轮、S7 2 轮。
- r3 样本：与 r2 相同（S0 3 轮均 60 秒、S2 3、S3 3、S4 2、S6 每规模 3、S7 2）。
- 所有百位分位数为实测聚合；样本数不同，尤其 steady event loop、长时间 working set、S4/S7 尾部指标不能视为严格同分布对比。
- 性能采集命令覆盖 S0、S2、S3、S4、S6、S7，退出码 `0`；`summarize`、`compare`、`archive-evidence` 退出码均为 `0`。
- 原始证据已归档到 `perf-step4-r3-gates/performance/runs/`（排除 `browser-profile` 与临时 `data`），共 25 个运行目录、**289 个文件、208,433,734 bytes**；清单见 `perf-step4-r3-gates/performance/evidence-manifest.json` / `.csv`。

### 4.2 S0：双击启动、并发、CPU 与 event loop

| 指标 | Step 2 基线 | r2 | r3 | r3 vs Step 2 |
| --- | ---: | ---: | ---: | ---: |
| 启动到首个 health p50 / p95 | 7266.797 / 7639.002 ms | 10146.345 / 10593.741 ms | **4717.650 / 5758.474 ms** | -35.08% / -24.62% |
| 首个 `/api/waterfall` p50 / p95 | 1864.433 / 2428.150 ms | 4515.302 / 5640.698 ms | **2433.697 / 3232.323 ms** | +30.53% / +33.12% |
| 浏览器首个 cover 请求 p50 / p95 | 746.566 / 811.748 ms | 354.573 / 366.461 ms | **468.486 / 709.112 ms** | -37.25% / -12.64% |
| 冷启动 event loop p50 / p95 / p99 / max | 15.655 / 16.118 / 18.606 / 4833.416 ms | 15.581 / 16.106 / 24.578 / 6411.573 ms | 15.590 / 16.115 / **39.866** / 3238.888 ms | p50/p95 持平；p99 +114.26%；max -32.99% |
| steady event loop p50 / p95 / p99 / max | 15.558 / 26.941 / 314.624 / 9790.487 ms | 15.570 / 16.108 / 197.421 / 1673.593 ms | 15.561 / **16.079 / 16.283 / 1245.434 ms** | p95 -40.32%；p99 -94.82%；max -87.28% |
| Node 进程 CPU p95 范围 | 196.1%–203.5% | 197.8%–202.8% | 107.3%–195.8% | 区间下移 |
| Node 进程 CPU max 范围 | 209.1%–232.5% | 216.8%–284.3% | 212.2%–290.9% | 峰值略高 |
| 机器 CPU p95 范围 | 51.6%–65.2% | 57.8%–68.4% | 66.0%–89.9% | 升高 |
| 机器 CPU max 范围 | 65.7%–100% | 63.3%–91.5% | 77.7%–94.7% | 区间收窄但高位仍在 |
| Working Set 最大值 | 60 秒轮 409.3–496.1 MiB；600 秒轮 1248.2 MiB | 391.9–453.7 MiB | 398.4–428.0 MiB | 优于 60 秒基线，本轮无 600 秒轮 |
| 最大线程 / 句柄 | 60 秒轮 51–87 / 360–386；600 秒轮 79 / 644 | 51 / 347–352 | 51–62 / 345–352 | 低于基线 |
| 磁盘队列 p95 范围 | 1.738–3.980 | 2.863–5.308 | 2.535–3.356 | 高于基线最低轮，低于 r2 |

冷启动 event loop 样本数：Step 2 31,340；r2 7,354；r3 8,735。steady 样本数：Step 2 45,286；r2 2,337；r3 1,419。

要点：r3 启动到 health 较 Step 2 与 r2 均明显加快（较 r2 p50 -53.50%），但首个 `/api/waterfall` 仍比 Step 2 慢；冷启动 event loop 的 p99 较 Step 2 与 r2 均回退，而 max 与 steady 尾部明显改善；机器 CPU p95 范围升高。

### 4.3 S2：有缓存 / 低缓存画师切换

高缓存画家 24（Step 2 50 次切换 / r2 30 次 / r3 30 次）：

| 指标 | Step 2 基线 | r2 | r3 | r3 vs Step 2 |
| --- | ---: | ---: | ---: | ---: |
| 可交互 p50 / p95 | 8117.305 / 106523.197 ms | 6233.315 / 53419.847 ms | **5044.333 / 42917.341 ms** | -37.86% / -59.71% |
| 首封面 p50 / p95 | 9062.536 / 40719.156 ms | 7521.546 / 65143.748 ms | 8367.100 / 46995.949 ms | -7.67% / +15.41% |
| 10 封面 wall p50 / p95 | 1612.766 / 4328.124 ms | 114.260 / 435.928 ms | 2209.885 / 3704.063 ms | +37.02% / -14.42% |
| 详情完成 p50 / p95 | 583.954 / 967.160 ms | 23.372 / 33.288 ms | 473.345 / 701.710 ms | -18.94% / -27.45% |
| 翻页 p50 / p95 | 63.703 / 529.826 ms | 8.144 / 28.533 ms | 400.501 / 730.097 ms | +528.70% / +37.80% |
| 封面失败数 | 10 / 500 | 0 / 300 | 0 / 300 | 保持零失败 |
| 详情状态 | 50×502 | 30×502 | 30×502 | 三个快照一致，属既有场景特征 |

低缓存画家 922（Step 2 50 次 / r2 30 次 / r3 30 次）：

| 指标 | Step 2 基线 | r2 | r3 | r3 vs Step 2 |
| --- | ---: | ---: | ---: | ---: |
| 可交互 p50 / p95 | 6393.640 / 8919.187 ms | 5626.200 / 7090.119 ms | **2720.051 / 6402.179 ms** | -57.46% / -28.22% |
| 首封面 p50 / p95 | 9964.380 / 13523.171 ms | 9546.145 / 11311.885 ms | **6960.540 / 11672.433 ms** | -30.15% / -13.69% |
| 10 封面 wall p50 / p95 | 2324.765 / 5019.426 ms | 668.730 / 30023.426 ms | 3424.592 / 30009.536 ms | +47.31% / +497.87% |
| 详情完成 p50 / p95 | 422.728 / 862.065 ms | 86.993 / 624.343 ms | 390.148 / 705.147 ms | -7.71% / -18.20% |
| 翻页 p50 / p95 | 174.833 / 506.626 ms | 55.674 / 686.856 ms | 437.294 / 941.248 ms | +150.12% / +85.79% |
| 封面失败数 | 68 / 500（13.6%） | 32 / 300（10.7%） | **76 / 300（25.3%）** | 回退 |
| 详情状态 | 48×200，2×null | 30×200 | 30×200 | 正常 |

要点：可交互与首封面中位数较 Step 2 和 r2 均改善；但高缓存 10 封面 wall p50 为 r2 的 19.34 倍、翻页 p50 为 Step 2 的 6.29 倍（+528.70%），低缓存封面失败率升至 25.3%、10 封面 p95 仍约 30 秒、翻页 p95 较 Step 2 +85.79%。这是本轮最明确的性能回退区域之一。

### 4.4 S3：后台任务状态下前台切换

| 指标 | Step 2（5 轮） | r2（3 轮） | r3（3 轮） | r3 vs Step 2 |
| --- | ---: | ---: | ---: | ---: |
| 初始页面加载 p50 / p95 | 3067.006 / 6274.277 ms | 7156.004 / 8728.892 ms | **2730.748 / 3005.239 ms** | -10.96% / -52.10% |
| 可交互 p50 / p95 | 3505.055 / 30114.043 ms | 2032.724 / 4471.408 ms | **1208.125 / 3750.118 ms** | -65.53% / -87.55% |
| 首封面 p50 / p95 | 4371.470 / 31387.597 ms | 2579.962 / 5215.405 ms | **1700.973 / 4624.034 ms** | -61.09% / -85.27% |
| 详情完成 p50 / p95 | 197.082 / 10001.739 ms | 13.530 / 147.770 ms | **21.027 / 76.905 ms** | -89.33% / -99.23% |
| 翻页 p50 / p95 | 32.789 / 156.014 ms | 9.986 / 111.107 ms | **5.749 / 29.254 ms** | -82.47% / -81.25% |
| 画家 922 可交互 p50 / p95 | 6048.086 / 105154.297 ms | 2676.288 / 3642.182 ms | **1560.256 / 3750.118 ms** | -74.20% / -96.43% |
| 画家 490 可交互 p50 / p95 | 2669.327 / 6837.465 ms | 1906.347 / 4471.408 ms | **1081.707 / 1448.274 ms** | -59.48% / -78.82% |

要点：S3 全项较 Step 2 改善；初始加载较 r2 的明显回退已恢复；详情 p50 较 r2 略慢（21.0 vs 13.5 ms）但较 Step 2 大幅改善，其余指标均优于 r2。

### 4.5 S4：详情快速连续切换

| 指标 | Step 2（5 轮） | r2（2 轮） | r3（2 轮） | r3 vs Step 2 |
| --- | ---: | ---: | ---: | ---: |
| 预热 p50 / p95 | 4861.129 / 54094.836 ms | 6440.143 / 49447.518 ms | **3630.639 / 43445.845 ms** | -25.31% / -19.69% |
| 预热成功 | 77 / 80 | 28 / 32 | 29 / 32 | 比例相近 |
| 快速切换 p50 / p95 | 118.277 / 25530.475 ms | 19230.251 / 43958.397 ms | 649.954 / **60004.020 ms** | +449.52% / +135.03% |
| 快速切换成功 / 失败 | 100 / 100，0 失败 | 40 / 40，0 失败 | **30 / 40，10 失败** | 明确回退 |
| 快速切换失败构成 | — | — | 7×HTTP 502 + 3×timeout | — |
| `current=true` | 29 / 100（29%） | 26 / 40（65%） | **13 / 40（32.5%）** | 低于 r2 |
| current 状态分布 | running 10 / idle 71 / waiting_current 19 | running 4 / idle 14 / waiting_current 22 | running 6 / idle 27 / waiting_current 7 | — |
| `queuedForMs` p50 / p95 | 206 / 548 ms | 57 / 358 ms | 2 / **722 ms** | p50 -99.03%；p95 +31.75% |

要点：r3 预热较 Step 2 与 r2 均改善；rapid p50 较 r2 大幅改善但仍慢于 Step 2，rapid p95 达 60 秒且失败 10/40（25%），而 Step 2 与 r2 均 0 失败。这是本轮最严重的可靠性/尾部回退，必须在发布前处理或裁决。

### 4.6 S6：相似度批处理

| 图片数 | total p50 / p95（Step 2 → r2 → r3） | compute p50 / p95（Step 2 → r2 → r3） | write p95（Step 2 → r2 → r3） | worker CPU 核 p50（Step 2 → r2 → r3） | RSS 增量最大 MiB（Step 2 → r2 → r3） | 前端 health p95（Step 2 → r2 → r3） | 前端 waterfall p50 / p95（Step 2 → r2 → r3） |
| ---: | --- | --- | --- | ---: | ---: | ---: | --- |
| 32 | 398.947/844.469 → 356.620/358.119 → 489.831/548.205 ms | 388.752/826.077 → 342.964/343.359 → 466.201/525.965 ms | 18.392 → 14.760 → 23.630 ms | 1.415 → 1.402 → 1.117 | 10.598 → 10.848 → 5.574 | 576.776 → 1.647 → 1.609 ms | 2544.769/3298.873 → 1009.614/2357.886 → 784.138/1832.616 ms |
| 128 | 2074.340/2241.095 → 1901.595/1914.339 → 1419.942/1429.951 ms | 1993.333/2141.258 → 1820.686/1820.867 → 1348.234/1354.030 ms | 99.837 → 93.653 → 82.755 ms | 1.386 → 1.469 → 1.299 | 23.480 → 22.063 → 18.035 | 367.206 → 1.321 → 1.301 ms | 2404.077/2964.254 → 1034.112/1649.814 → 696.488/1491.263 ms |
| 256 | 7084.520/7347.672 → 6507.679/6579.597 → 3837.068/3896.798 ms | 6764.031/6966.281 → 6087.400/6093.641 → 3524.211/3583.627 ms | 438.690 → 492.197 → 377.757 ms | 1.467 → 1.491 → 1.209 | 64.949 → 46.512 → 59.742 | 363.743 → 1.196 → 1.230 ms | 2304.778/3848.281 → 1002.238/1644.922 → 706.898/1511.609 ms |
| 512 | 22958.914/27389.240 → 20167.442/21272.978 → 9987.261/10068.034 ms | 21287.004/25274.208 → 18756.761/19762.854 → 8543.022/8553.233 ms | 2115.032 → 1510.123 → 1514.801 ms | 1.608 → 1.617 → 1.181 | 132.418 → 132.344 → **162.395** | 417.192 → 1.296 → 1.266 ms | 2575.684/4304.673 → 1072.397/1782.444 → 695.987/1561.610 ms |

要点：

- 512 规模 total p50 从 22,958.914 降至 9,987.261 ms（-56.50%），total p95 -63.24%，compute p50 从 21,287.004 降至 8,543.022 ms（-59.87%），compute p95 -66.16%。
- 128/256/512 的 total 与 compute 均较 Step 2 和 r2 明显改善；32 规模 total p50 较 Step 2 +22.78%、较 r2 +37.35%，虽 p95 较 Step 2 -35.08%，仍需记录中位数回退。
- worker 平均 CPU 核由 Step 2 的 1.386–1.608 降至 r3 的 1.117–1.299，较 r2 亦有下降。
- 512 RSS 增量最大 162.395 MiB，高于 Step 2 的 132.418 MiB 与 r2 的 132.344 MiB，属于内存代价上升。
- 前端 health p95 从 Step 2 的 363.7–576.8 ms 降至约 1.2–1.6 ms；前端 waterfall p50/p95 较 Step 2 与 r2 均继续改善。

### 4.7 S7：Python 子进程 churn

| 指标 | Step 2（5 轮） | r2（2 轮） | r3（2 轮） |
| --- | ---: | ---: | ---: |
| 每轮 spawn / exit | 87 / 87 | 44 / 44 | 44 / 44 |
| idleCapacity 后存活 | 22–24 | 1 | 1 |
| 最终 retire 后存活 | 0 | 0 | 0 |
| 请求 p50 范围 | 3.353–4.475 ms | 2.563–2.565 ms | 3.058–3.075 ms |
| 请求 p95 范围 | 1014.012–1015.801 ms | 1018.415–1018.558 ms | 1015.734–1016.966 ms |
| 快照峰值 Working Set | 36.305–36.426 MiB | 36.414–36.418 MiB | 36.500–36.520 MiB |
| 每轮错误路径数 | 40 | 40 | 40 |

两轮 S7 的阶段成功数与基线一致：`sameKey` 100/100、`differentOrigin` 20/20、`differentAccount` 20/20、`idleCapacity` 25/25；`differentProxy` 与 `differentTimeout` 为预期错误路径，成功数 0/20，未计作回归。spawn/exit 较 Step 2 减半、idle 存活从 22–24 降至 1；请求 p50 较 r2 略升（3.06 vs 2.56 ms），仍优于 Step 2 区间。

## 5. 总体性能判断

- **有效改善项**：S0 启动到 health、浏览器首个封面、steady event loop p95/p99/max、线程/句柄与 Working Set；S2 高/低缓存可交互与首封面中位数；S3 全部前台指标（初始加载、可交互、首封面、详情、翻页）；S4 预热 p50/p95 与 queuedForMs p50；S6 128/256/512 total/compute、worker CPU 核、前端 health p95 与 waterfall；S7 spawn/exit 与 idle 存活。
- **明确回退或未解决项**：S0 首个 `/api/waterfall` 较 Step 2 回退、冷启动 event loop p99 升高、机器 CPU p95 升高；S2 高缓存 10 封面 wall p50 与翻页 p50、低缓存 10 封面 p95 与翻页 p95、低缓存封面失败率 25.3%；S4 rapid 失败 10/40 与 60 秒 p95、`current=true` 占比下降、queuedForMs p95 升高；S6 32 规模 total p50 回退与 512 RSS 增量升高；S7 请求 p50 较 r2 略升。
- **门禁判断**：L2 机械门 PASS；L3 自动阶段 PASS 但整体 `manual-required`；性能并非全项改善，不能判定“全量回归无退化”或“性能门禁通过”。
- **发布状态**：未验收、未发布。未执行真实桌面快捷方式 T+0/T+5/T+10/T+15、真实生产四轮只读采样与逐站点逐端口人工审查。

## 6. 证据索引

- P25：`perf-step4-r3-gates/p25/run.txt`、`exit-code.txt`、`isolated-context.json`
- 诊断日志：`perf-step4-r3-gates/diagnostics/run.txt`、`exit-code.txt`
- JXL 定向：`perf-step4-r3-gates/jxl/run.txt`、`exit-code.txt`
- 派单 manifest：`perf-step4-r3-gates/dispatch-manifest.json`
- L2 run1（中断）：`perf-step4-r3-gates/l2/run1/validation.json`、`report.md`、`logs/node-test-full.log`、`perf-step4-r3-gates/l2/hang-before-termination.json`、`terminate-test-child.txt`
- L2 run2（PASS）：`perf-step4-r3-gates/l2/run2/validation.json`、`report.md`、`logs/node-test-full.log`
- L3 run1（无效运行）：`perf-step4-r3-gates/l3/run1/validation.json`、`logs/node-test-full.log`、`perf-step4-r3-gates/l3/hang-before-termination.json`、`terminate-test-child.txt`
- L3 run2（自动阶段 PASS / manual-required）：`perf-step4-r3-gates/l3/run2/validation.json`、`report.md`、`logs/node-test-full.log`、`logs/playwright.log`
- 性能聚合与对比：`perf-step4-r3-gates/performance/after-aggregate.json`、`after-vs-step2.json`、`comparison-step2-r2-r3.json`、`build-comparison.mjs`、`environment-after.json`
- 性能采集日志与退出码：`perf-step4-r3-gates/performance/collect-run.log`、`collect-exit-code.txt`、`summarize-after.log`、`compare-after.log`、`archive-evidence.log`
- 性能原始证据：`perf-step4-r3-gates/performance/runs/`（25 个运行目录）；清单：`evidence-manifest.json` / `.csv`（289 个文件、208,433,734 bytes）
- 完整性：`perf-step4-r3-gates/integrity/source-db-before.json`、`source-db-after.json`、`source-db-comparison.json`、`worktree-before.json`、`worktree-after.json`、`worktree-comparison.json`、`production-port-3001-before.json`、`production-port-3001-after.json`、`leftover-processes-after.json`
- 端口检查：`perf-step4-r3-gates/performance/port-range-before.json`、`port-range-after.json`

## 7. 剩余事项与下一步

1. **L3 人工门**：由主控安排完成五项最高要求逐项审查、阶段有效义务逐条审阅、真实桌面快捷方式 T+0/T+5/T+10/T+15 采样、真实生产只读四轮采样与逐站点逐端口人工审查；在此之前 L3 保持 `manual-required`。
2. **性能回退处理（需 Astra 定位/裁决）**：重点核查 S4 rapid 的 7×HTTP 502 + 3×timeout 与 60 秒 p95、`current=true` 占比下降；S2 低缓存封面失败率 25.3% 与高/低缓存 10 封面/翻页中位数回退；S0 首个 `/api/waterfall` 与冷启动 event loop p99；S6 32 规模 total p50 与 512 RSS 增量；S7 请求 p50 相对 r2 的轻微回退。
3. **L2 run1 挂起事实**：`551-multi-account.test.mjs` 第 4 项后挂起超过 30 分钟、重跑未复现，需保留为 WARNING 观察项；不得以一次干净重跑抹去该事实，也不得直接定性为稳定产品失败。
4. **L3 run1 误终止事实**：保留为无效运行记录，不作为产品失败结论；正式结论仅依据 run2。
5. **当前维护台账**：本轮未由 Group 修改，请主控按本轮报告同步状态、实测结果、证据路径、剩余事项和下一步。
6. **当前状态**：L2 机械门 PASS；L3 自动阶段 PASS、整体 `manual-required`；性能部分改善、部分回退；**未验收 / 未发布**。
