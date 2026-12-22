# R275 极限性能优化 Step 4 r7：L2 阶段门禁与性能前后实测事实报告

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-22
- 状态：**P25 8/8 PASS；性能诊断日志 2/2 PASS；桌面入口 JXL 3/3 PASS；egress 静态扫描 4/4 PASS；L2 FAIL；性能多数中位数改善但仍有明确未达标项；未验收；未发布**
- 隔离验证快照：`D:\tmp\r275-step4-r7-snapshot-20261222`
- 隔离性能根目录：`D:\tmp\r275-perf-step4-r7-after-20261222`
- 本轮证据目录：`artifacts/B03/circle-y123-20261218/perf-step4-r7-gates/`
- Step 2 基线：`artifacts/B03/circle-y123-20261218/perf-step2-facts/summary/aggregate.json`
- r5 聚合：`artifacts/B03/circle-y123-20261218/perf-step4-r5-gates-final/performance/after-aggregate.json`
- r6 聚合：`artifacts/B03/circle-y123-20261218/perf-step4-r6-gates/performance/after-aggregate.json`
- r7 聚合：`artifacts/B03/circle-y123-20261218/perf-step4-r7-gates/performance/after-aggregate.json`
- Step 2 / r5 / r6 / r7 对比：`artifacts/B03/circle-y123-20261218/perf-step4-r7-gates/performance/comparison.json`
- Astra r7 改动报告：`artifacts/B03/circle-y123-20261218/report-astra-perf-step3-r7.md`
- 报告内证据路径默认相对 `artifacts/B03/circle-y123-20261218/`。

本报告只记录本轮隔离实测事实。本轮未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码，未启动、重启或停止生产服务，未运行 L3，未重复全量 Playwright，未覆盖任何历史报告。

## 1. 结论摘要

1. **L2：FAIL，退出码 1。** wrapper 耗时 `1,502,257.8 ms`（`validation.json` 记录 `1,501,472 ms`）。代码体积、需求包/原件/当前 UI 用户脚本、结构检查、隔离构建和 egress 静态扫描均通过；全仓 Node 为 **4267 tests / 4264 pass / 2 fail / 1 skipped / 0 todo**。两个失败为：
   - 确定性失败：`tests/unit/attribution/dependency-direction.test.js:58`，`src/server/wiring/view-worker.js` 不得 import `src/server/attribution/repository.js`（只登记 473/479/486 只读投影边）。单跑同样失败。
   - 全量负载下瞬时失败：`tests/integration/server/drive-single-holder.test.js`，`fetch failed` / `ECONNRESET`；单文件连续复跑 3 次全部通过。
   - 即使排除瞬时 `drive-single-holder` 失败，`dependency-direction` 仍是确定性业务结构失败，因此 **L2 仍不通过**，且当前快照不满足“全仓 Node 无回归”。
2. **定向测试：P25 8/8 PASS；诊断日志 2/2 PASS；桌面入口 JXL 3/3 PASS；egress 静态扫描 4/4 PASS。** P25 在独立定向和 L2 全仓 Node 负载中均通过。
3. **性能改善与剩余问题并存：**
   - 相对 Step 2：S0 启动→首个 health p50 `-64.71%`，首个 `/api/waterfall` p50 `-2.21%`，浏览器首个 cover p50 `-77.59%`；S2 高缓存十封面墙 p50/p95 `-95.83% / -89.65%`，翻页 p50/p95 `-90.83% / -94.08%`；S2 低缓存详情 p50/p95 `-83.25% / -82.05%` 且 30 秒超时 `0/30`；S6 512 图 total p50 `-70.51%`、compute p50 `-74.71%`。
   - 相对 r6：S0 冷启动 event loop p99 `-17.36%`、max `-68.99%`；S2 满载 event loop p99 `-87.93%`、p95 `-85.90%`；S2 高缓存十封面墙 p95 `-96.79%`、翻页 p95 `-98.38%`；S6 total p50 `-2.97%`、峰值 RSS p50 `-10.04%`。
   - 仍未达标：S0 冷启动 event loop p99 `20.929 ms`（目标 `≤20 ms`）和 max `441.165 ms`（目标 `<250 ms`）；S2 满载 event loop p99 `209.509 ms`（目标 `<100 ms`）；低缓存十封面墙仍有 3 个 30 秒级样本，p95 约 `30.0 s`；低缓存封面失败 `34/300`；高缓存详情在隔离环境中 `30/30` 返回 HTTP 502，不能计作详情成功。
   - 相对 r6 的补充回退：S0 `/api/waterfall` p50 `+29.32%`；自定义 BAT 4 轮首封面 p50 `4112 ms`（r6 同口径 `3087 ms`，`+33.20%`），且 4 轮均超过 P25 `4000 ms` 首封面预算。
4. **边界：** L2 机械门失败不等于可以跳过后续人工审查；本轮未运行 L3、全量 Playwright、真实外网或生产服务操作。

## 2. 环境、隔离与完整性

### 2.1 隔离快照

- Windows x64，Node.js v24.21.0。
- 快照目录：`D:\tmp\r275-step4-r7-snapshot-20261222`。
- 快照包含本轮最新改动，已确认存在：
  - `src/web/shell/ResolutionFilterEditor.vue`
  - `src/server/native/`（9 个文件）
- 快照与当前工作树的目录哈希核对结果：

| 路径 | 文件数 | 一致 | 差异 |
| --- | ---: | --- | ---: |
| `src` | 681 | 是 | 0 |
| `tests` | 1540 | 是 | 0 |
| `tools` | 28 | 是 | 0 |
| `sources` | 3 | 是 | 0 |
| `ledger` | 24 | 是 | 0 |
| `_intake` | 109 | 是 | 0 |
| `package.json` / `package-lock.json` / `vite.config.js` / `启动R275.bat` | 各 1 | 是 | 0 |

证据：`perf-step4-r7-gates/snapshot-integrity.json`、`perf-step4-r7-gates/snapshot-integrity-after.json`。

- 快照不包含 `.data`；定向测试和 L2 使用隔离数据目录、独立端口和隔离构建物。
- 性能采集使用独立 `runs/` 数据副本、独立端口与独立浏览器 profile；清除了代理及凭据相关环境变量，未使用生产服务。

### 2.2 生产边界复核

- `.data/r275.db`：大小 `3,376,607,232` bytes，mtime `2026-12-22 07:01:15`，未修改。
- 生产端口 `3001`：无监听。
- 性能端口 `3900–4010`：无残留监听。
- 本轮未启动、重启或停止生产服务；未修改 `.data/r275.db`、`src/`、`tests/` 或任何业务代码；未运行 L3；未重复全量 Playwright。

## 3. 定向测试（隔离快照）

| 测试 | 命令 | 结果 | 耗时 | 证据 |
| --- | --- | --- | ---: | --- |
| P25 性能入口 | `node --test tests/integration/b03/perf-step25-red.test.js` | **8 tests / 8 pass / 0 fail / 0 skipped**，退出码 0 | 8,265.59 ms | `perf-step4-r7-gates/p25/run.txt`、`exit-code.txt` |
| 性能诊断日志 | `node --test tests/unit/perf/diagnostics.test.mjs` | **2 tests / 2 pass / 0 fail / 0 skipped**，退出码 0 | 267.19 ms | `perf-step4-r7-gates/diagnostics/run.txt`、`exit-code.txt` |
| 桌面入口 JXL | `node --test tests/integration/image/80-desktop-entry-jxl.test.mjs` | **3 tests / 3 pass / 0 fail / 0 skipped**，退出码 0 | 4,441.51 ms | `perf-step4-r7-gates/jxl/run.txt`、`exit-code.txt` |
| egress 静态扫描 | `node --test tests/unit/platform/egress-whitelist.test.js` | **4 tests / 4 pass / 0 fail / 0 skipped**，退出码 0 | 249.27 ms | `perf-step4-r7-gates/egress/run.txt`、`exit-code.txt` |

补充事实：

- P25 独立测试的桌面链路输出为 `decision 326 / serverStart 340 / ready 1777 / cards 3079 / cover 3164 ms`，8 项全部通过。
- JXL 输出包含既有 `DEP0190` 警告，不影响断言结果；三项覆盖解码器缺失、解码器可用和数据库恢复模式。
- egress 静态扫描 4/4 通过，覆盖 `ResolutionFilterEditor.vue` 的本地请求路径、白名单调用方和无绝对外部 URL 检查。

## 4. L2 阶段门禁

### 4.1 执行命令与总体结果

在 r7 快照根目录执行：

```powershell
node tools/validate.mjs l2 --batch B03 `
  --snapshot <evidence>/l2/contract-run1.json `
  --e2e none `
  --evidence <evidence>/l2/run1
```

实际证据目录：`perf-step4-r7-gates/l2/run1/`。

| 项目 | 结果 |
| --- | --- |
| 最终状态 | **FAIL** |
| 退出码 | `1`（`perf-step4-r7-gates/l2/exit-code-run1.txt`） |
| wrapper 耗时 | `1,502,257.8 ms`（`perf-step4-r7-gates/l2/run-meta-run1.json`） |
| `validation.json` durationMs | `1,501,472 ms` |
| 代码体积 | PASS，`checked=2070 limit=20000`，无超限 |
| 需求包 / 冻结原件 / 当前 UI 用户脚本 | PASS（`requirement-archive`、`frozen-code`、`current-ui-userscript`） |
| 结构检查 | `verify-batch-plan`、`verify-schedule`、`verify-readers`、`verify-decision-ledger`、`scan-no-detail-shell`、`preflight-jxl`、`gallery-check`、`package-check`、`verify-batch-table-B03` 全部 PASS |
| `export-contract` | PASS；输出 `missing seq: 124,125`（既有结构事实） |
| 测试文件发现 | `1223` 个 Node 测试文件 |
| 隔离构建 | PASS，`✓ built in 16.32s`（存在既有 chunk size / deprecation warning，不影响退出码） |
| 全仓 Node 测试 | **4267 tests / 4264 pass / 2 fail / 1 skipped / 0 todo**，Node 耗时 `1,471,194.35 ms` |
| 唯一跳过项 | `504 real X cookie through encrypted storage and native worker`（需要真实凭据，不计作通过） |
| E2E | 显式 `--e2e none`；本轮未运行全量 Playwright |

证据：`perf-step4-r7-gates/l2/run1/validation.json`、`perf-step4-r7-gates/l2/run1/logs/node-test-full.log`、`perf-step4-r7-gates/l2/validate-l2-run1.log`、`perf-step4-r7-gates/l2/run-meta-run1.json`。

### 4.2 失败一：确定性依赖方向失败

- 测试：`tests/unit/attribution/dependency-direction.test.js:58`
- 断言位置：`tests/unit/attribution/dependency-direction.test.js:83`
- 失败信息：

```text
src/server/wiring/view-worker.js 不得 import src/server/attribution/repository.js（只登记 473/479/486 只读投影边）
```

- 单跑同样失败，退出码 1。
- 证据：`perf-step4-r7-gates/l2/failure-repro/dependency-direction.log`、`perf-step4-r7-gates/l2/failure-repro/dependency-direction-exit.txt`。
- 结论：这是当前 r7 快照中的确定性结构失败；r6 全仓 Node 为 0 fail，而 r7 出现该失败，因此不能宣称全仓 Node 无回归。

### 4.3 失败二：全量负载下瞬时 `drive-single-holder` 失败

- 测试：`tests/integration/server/drive-single-holder.test.js`
- 测试名：`r10-b05 改线后主进程真跑：启动→读瀑布流→关轮/退出端点，进程正常结束`
- 全仓串行执行时失败：`TypeError: fetch failed`，根因 `read ECONNRESET`。
- 单文件复跑 3 次全部通过（每次 2 tests / 2 pass），退出码 0：
  - `perf-step4-r7-gates/l2/failure-repro/drive-single-holder-run1.log`
  - `perf-step4-r7-gates/l2/failure-repro/drive-single-holder-run2.log`
  - `perf-step4-r7-gates/l2/failure-repro/drive-single-holder-run3.log`
- 结论：该失败在当前证据下表现为全量负载下的瞬时失败，单文件无法复现；但它仍计入了 L2 全仓 Node 的失败数。

**L2 结论：FAIL。** 即使不把瞬时 `drive-single-holder` 失败计入确定性回归，`dependency-direction` 仍单独阻断 L2；不能以定向 P25/日志/JXL 通过替代全仓门禁结论。

## 5. 性能前后对比实测

### 5.1 口径与隔离

- 对比对象：Step 2 基线、r5、r6、r7。
- S0：使用隔离快照和真实桌面入口启动，记录启动到首个 `/api/health`、首个 `/api/waterfall`、浏览器首个 cover，以及启动后冷启动/steady event loop 采样；3 轮。
- S2：高缓存画家 `24`（每轮 cache audit 40/40 命中）与低缓存画家 `922`（每轮执行 `922-purged`，cache audit 40/40 miss）；每轮 20 次切换，共 high 30 次、low 30 次，3 轮。
- S6：512 图、130,816 对、4,088 批，标准批路径 3 轮。
- 统计口径：对观测样本使用 nearest-rank 汇总；不同版本采集轮数不同（Step 2 为 5 轮，r5/r6/r7 为 3 轮），跨版本百分比只作为实测对照，不宣称统计显著性。
- 证据：`perf-step4-r7-gates/performance/after-aggregate.json`、`comparison.json`、`s0-collect.log`、`s2-collect.log`、`s6-512-runs.json`。

### 5.2 S0 冷启动与主线程停顿

| 指标 | Step 2 | r6 | r7 | r7 相对 Step 2 | r7 相对 r6 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 启动→首个 health p50 / p95 (ms) | 7266.797 / 7639.002 | 2596.669 / 3291.094 | **2564.809 / 2919.808** | -64.71% / -61.78% | -1.23% / -11.28% |
| 首个 `/api/waterfall` p50 / p95 (ms) | 1864.433 / 2428.150 | 1409.807 / 1414.751 | **1823.186 / 2021.620** | -2.21% / -16.74% | +29.32% / +42.90% |
| 浏览器首个 cover p50 / p95 (ms) | 746.566 / 811.748 | 334.358 / 459.507 | **167.320 / 241.025** | -77.59% / -70.31% | -49.96% / -47.55% |
| 冷启动 event loop p99 / max (ms) | 18.606 / 4833.416 | 25.327 / 1422.729 | **20.929 / 441.165** | +12.49% / -90.87% | -17.36% / -68.99% |
| steady event loop p99 / max (ms) | — | 16.133 / 1194.502 | **19.980 / 60.434** | — | +23.85% / -94.94% |

- r7 冷启动 event loop 共 `10,966` 个样本，`p50 15.671 ms`、`p95 16.080 ms`；`>100 ms` 16 次、`>500 ms` 0 次。
- r7 steady event loop 共 `1,150` 个样本，`>50 ms` 1 次、`>100 ms` 0 次。
- **结论：** 启动到 health 和首个 cover 明显改善；但 `/api/waterfall` p50 相对 r6 回退 `+29.32%`。冷启动 event loop p99 `20.929 ms` 超过 `≤20 ms` 目标，max `441.165 ms` 超过 `<250 ms` 目标；steady p99 也高于 r6（`+23.85%`）。因此不能判定 S0 停顿已达标。

### 5.3 S2 满载 event loop

r7 三轮共 `16,445` 个 `threadId=0` 样本：

| 指标 | r5 | r6 | r7 | r7 相对 r5 | r7 相对 r6 |
| --- | ---: | ---: | ---: | ---: | ---: |
| p50 (ms) | 15.021 | 15.635 | **15.527** | +3.37% | -0.69% |
| p95 (ms) | 43.529 | 328.377 | **46.292** | +6.35% | -85.90% |
| p99 (ms) | 603.736 | 1735.819 | **209.509** | -65.30% | -87.93% |
| max (ms) | 49642.660 | 13599.332 | **2947.922** | -94.06% | -78.32% |
| >100 ms 次数 | 589 | 715 | **394** | — | — |
| >250 ms 次数 | 388 | 566 | **122** | — | — |
| >500 ms 次数 | 259 | 431 | **25** | — | — |

**结论：** r7 相对 r6 将满载 p99 从 `1735.819 ms` 降至 `209.509 ms`，但仍显著高于 `<100 ms` 目标；不能宣称 S2 满载达标。

### 5.4 S2 高缓存画家 24

- 30 次切换；每轮 cache audit 均为 40/40 命中；封面失败 `0/300`；翻页失败 `0/30`。
- 高缓存详情 `30/30` 均为 HTTP 502：隔离采集环境无法取得远端图库详情，故这些样本只能说明失败响应耗时，不能计作详情加载成功。

| 指标（p50 / p95，ms） | Step 2 | r6 | r7 | r7 相对 Step 2 | r7 相对 r6 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 可交互 | 8117.305 / 106523.197 | 2106.867 / 5493.599 | **1341.301 / 3640.659** | -83.48% / -96.58% | -36.34% / -33.73% |
| 首封面 | 9062.536 / 40719.156 | 2613.928 / 19063.136 | **1369.809 / 3697.818** | -84.88% / -90.92% | -47.60% / -80.60% |
| 十封面墙 | 1612.766 / 4328.124 | 192.124 / 13960.596 | **67.218 / 448.160** | -95.83% / -89.65% | -65.01% / -96.79% |
| 详情 | 583.954 / 967.160 | 43.244 / 4015.732 | **12.129 / 46.399** | -97.92% / -95.20% | -71.95% / -98.84% |
| 翻页 | 63.703 / 529.826 | 30.172 / 1936.754 | **5.842 / 31.379** | -90.83% / -94.08% | -80.64% / -98.38% |

**结论：** 高缓存十封面墙、翻页和交互尾部相对 Step 2、r6 均明显改善；但高缓存详情失败率 `30/30` 是隔离环境事实，不能把其低耗时当作成功加载证据。

### 5.5 S2 低缓存画家 922

- 每轮 `922-purged` 清除缓存：三轮分别移除 `76 / 53 / 52` 个 meta 与 bin；cache audit 均为 0/40 命中。
- 详情 `30/30` 为 HTTP 200，30 秒超时 `0`，最大详情耗时 `437.763 ms`。
- 封面失败 `34/300`，三轮分别为 `6 / 10 / 18`；翻页失败 `0/30`。
- 首封面有 `27/30` 个有效值（3 个 null）；十封面墙仍有 3 个 30 秒级样本（每轮 1 个），因此 p95 仍约 30 秒。

| 指标（p50 / p95，ms） | Step 2 | r6 | r7 | r7 相对 Step 2 | r7 相对 r6 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 可交互 | 6393.640 / 8919.187 | 1707.704 / 5204.803 | **1395.374 / 3847.367** | -78.18% / -56.86% | -18.29% / -26.08% |
| 首封面 | 9964.380 / 13523.171 | 5410.535 / 19146.128 | **2058.966 / 4325.883** | -79.34% / -68.01% | -61.95% / -77.41% |
| 十封面墙 | 2324.765 / 5019.426 | 2555.696 / 30022.404 | **453.759 / 30011.353** | -80.48% / +497.90% | -82.25% / -0.04% |
| 详情 | 422.728 / 862.065 | 122.076 / 30011.860 | **70.814 / 154.735** | -83.25% / -82.05% | -41.99% / -99.48% |
| 翻页 | 174.833 / 506.626 | 110.173 / 2505.884 | **30.316 / 318.690** | -82.66% / -37.10% | -72.48% / -87.28% |

**结论：** 低缓存详情从 r6 的 2/30 次 30 秒超时降至 r7 的 0/30，且 p50/p95 均改善；但低缓存十封面墙的 30 秒级尾部仍未消除，低缓存封面失败仍有 `34/300`。低缓存十封面墙 p95 相对 Step 2 仍为 `+497.90%`，不能因 p50 改善而宣布低缓存路径达标。

### 5.6 S6 512 图批处理与峰值 RSS

三轮结果一致：每轮 `4,088` 批、`130,816` 对、`224` 匹配。

| 指标 | Step 2 | r5 | r6 | r7 |
| --- | ---: | ---: | ---: | ---: |
| compute p50 / p95 (ms) | 21287.004 / 25274.208 | 5488.900 / 5752.155 | 5472.735 / 5768.585 | **5384.390 / 5466.561** |
| write p50 / p95 (ms) | 1671.910 / 2115.032 | 1254.709 / 1305.697 | 1324.037 / 1616.818 | **1498.565 / 1546.735** |
| total p50 / p95 (ms) | 22958.914 / 27389.240 | 6766.595 / 7006.864 | 6977.435 / 7092.622 | **6770.472 / 6965.126** |
| 进程峰值 RSS p50 / p95 (KiB) | — | 268748 / 309044 | 312480 / 316364 | **281104 / 308580** |
| RSS 增量最大值 (bytes) | 138850304 | 177528832 | 184168448 | **178962432** |

- 相对 Step 2：total p50 `-70.51%`，compute p50 `-74.71%`。
- 相对 r5：total p50 `+0.06%`，compute p50 `-1.90%`，峰值 RSS p50 `+4.60%`。
- 相对 r6：total p50 `-2.97%`，compute p50 `-1.61%`，峰值 RSS p50 `-10.04%`。
- **结论：** S6 时间和峰值 RSS 相对 r6 改善，但仍未优于 r5 的 total 与峰值 RSS p50，不能宣称已超过全部历史基线。

### 5.7 桌面入口与 P25 补充对照

- P25 独立测试的桌面链路：`decision 326 / serverStart 340 / ready 1777 / cards 3079 / cover 3164 ms`，8/8 PASS。
- 本轮额外执行的 BAT 4 轮（与 r6 同口径 `desktop-chain.mjs`）：

| 指标 | r6 BAT p50 / p95 (ms) | r7 BAT p50 / p95 (ms) | r7 相对 r6 p50 |
| --- | ---: | ---: | ---: |
| decision | 320 / 374 | 435 / 507 | +35.94% |
| serverStart | 329 / 386 | 447 / 519 | +35.87% |
| ready | 1653 / 1878 | 2145 / 2583 | +29.76% |
| cards | 3012 / 3317 | 4086 / 4686 | +35.66% |
| cover | 3087 / 3427 | **4112 / 4701** | **+33.20%** |

- r7 BAT 4 轮首封面分别为 `4215 / 4701 / 4112 / 4035 ms`，全部超过 P25 的 `4000 ms` 首封面预算；ready 4 轮均低于 `3000 ms`。
- r7 Shell `.lnk` 2 轮：ready `2178 / 2470 ms`、cards `3940 / 4520 ms`、cover `3954 / 4564 ms`；相对 r6Shell p50 分别慢 `+13.44% / +29.14% / +21.81%`。
- 证据：`perf-step4-r7-gates/performance/desktop-runs.ndjson`、`shortcut-runs.ndjson`、`desktop-runs.log`、`shortcut-runs.log`。
- **结论：** P25 独立断言通过，但本轮额外全链路采集显示 r7 桌面入口相对 r6 同口径明显回退，且 BAT 4 轮首封面均超预算。两项事实同时保留，不能以 P25 PASS 覆盖全链路采样超限，也不能以补充采样否认 P25 8/8 的测试结果。

## 6. 剩余事项与下一步

1. **L2 阻断项：** 处理 `src/server/wiring/view-worker.js` 对 `src/server/attribution/repository.js` 的依赖方向失败，并重跑隔离 L2；需保持 473/479/486 只读投影边约束，不得以放宽测试或白名单替代结构修复。
2. **全仓 Node 稳定性：** `drive-single-holder` 在全量负载下出现 `ECONNRESET`、单跑 3/3 通过，需在后续全仓复验中继续观察；当前仍按失败计数，不计作已解决。
3. **S0：** 冷启动 event loop p99 `20.929 ms` 与 max `441.165 ms` 仍未达到 `≤20 ms` / `<250 ms` 目标；同时核查 `/api/waterfall` p50 相对 r6 回退 `+29.32%`。
4. **S2：** 满载 event loop p99 `209.509 ms` 仍超过 `<100 ms` 目标；低缓存十封面墙仍有 3 个 30 秒级样本，低缓存封面失败 `34/300`；高缓存详情需在可访问图库的真实环境复验，不能使用本轮 502 样本作为成功证据。
5. **桌面入口：** P25 独立通过，但额外 BAT 4 轮首封面 p50 `4112 ms`、p95 `4701 ms` 超 `4000 ms` 预算，且相对 r6 同口径回退；需由 Astra/主控在合并前定位并复测。
6. **S6：** 相对 r6 改善，但峰值 RSS p50 仍比 r5 高 `4.60%`、total p50 与 r5 基本持平；继续优化时需保持相同输入、提交数、匹配数与峰值内存口径。
7. **验收状态：** 未验收、未发布。下一步应先修复 L2 确定性失败，再在纯净快照上重跑 L2 和受影响性能项；本轮未运行 L3，发布前仍需按流程补做正式 L3 与人工验收。

## 7. 证据索引

- 定向测试：`perf-step4-r7-gates/p25/`、`perf-step4-r7-gates/diagnostics/`、`perf-step4-r7-gates/jxl/`、`perf-step4-r7-gates/egress/`
- L2：`perf-step4-r7-gates/l2/run1/`、`perf-step4-r7-gates/l2/run-meta-run1.json`、`perf-step4-r7-gates/l2/contract-run1.json`
- L2 失败复现：`perf-step4-r7-gates/l2/failure-repro/`
- 性能汇总：`perf-step4-r7-gates/performance/after-aggregate.json`、`perf-step4-r7-gates/performance/comparison.json`
- 性能原始 runs：`D:\tmp\r275-perf-step4-r7-after-20261222\runs\`
- 快照完整性：`perf-step4-r7-gates/snapshot-integrity.json`、`perf-step4-r7-gates/snapshot-integrity-after.json`
