# R275 极限性能优化 Step 4 r6：L2 阶段门禁与性能前后实测事实报告

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-22 07:55–10:12（Asia/Shanghai）
- 状态：**P25 8/8 PASS；性能诊断日志 2/2 PASS；桌面入口 JXL 3/3 PASS；L2 机械门 PASS（纯净 r6 快照）；性能中位数多数改善，但 S0 event loop p99、S2 尾部与 S6 内存存在明确未解决/回退项；未验收；未发布**
- 隔离验证快照：`D:\tmp\r275-step4-r6-snapshot-20261222`
- 隔离性能根目录：`D:\tmp\r275-perf-step4-r6-after-20261222`
- 证据根目录：`artifacts/B03/circle-y123-20261218/perf-step4-r6-gates/`
- Step 2 基线：`artifacts/B03/circle-y123-20261218/perf-step2-facts/summary/aggregate.json`
- r5 聚合：`artifacts/B03/circle-y123-20261218/perf-step4-r5-gates-final/performance/after-aggregate.json`
- r6 聚合：`artifacts/B03/circle-y123-20261218/perf-step4-r6-gates/performance/after-aggregate.json`
- 三版本对比（Step 2 / r5 / r6）：`artifacts/B03/circle-y123-20261218/perf-step4-r6-gates/performance/comparison.json`
- Astra r6 改动报告：`artifacts/B03/circle-y123-20261218/report-astra-perf-step3-r6.md`
- 报告内证据路径默认相对 `artifacts/B03/circle-y123-20261218/`。

本报告只记录本轮隔离实测事实。本轮未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码，未启动、重启或停止生产服务，未修改当前维护台账，未运行 L3，未重复全量 Playwright。`perf-step4-r6-gates/` 为本轮全新证据目录，未覆盖任何 r5/r6 历史报告。

## 1. 结论摘要

1. **P25 性能测试：8 tests / 8 pass / 0 fail / 0 skipped，退出码 0。**
2. **性能诊断日志测试：2 tests / 2 pass / 0 fail / 0 skipped，退出码 0。**
3. **桌面入口 JXL 定向：3 tests / 3 pass / 0 fail / 0 skipped，退出码 0。**
4. **L2：PASS（纯净 r6 快照 run3）。** 退出码 0，wrapper 耗时 `1,602,806.8 ms`（`validation.json` 记录 `1,601,871 ms`）；20 KB 检查 2,060 个文件无超限；隔离构建 `✓ built in 16.83s`；全仓 Node `4262 tests / 4261 pass / 0 fail / 1 skipped / 0 todo`。唯一跳过项为需要真实 X cookie 的 `504 real X cookie through encrypted storage and native worker`，不计作通过；`export-contract` 输出 `missing seq: 124,125`，与既有结构事实一致；`--e2e none` 显式声明本轮无受影响浏览器规格。
5. **L2 过程如实记录两次非最终结果：**
   - run1（当前共享工作树）在全量 Node 的 `tests/integration/identity/1098-again-backlinks.test.mjs` 子进程挂起（仅监听 127.0.0.1:8856、无活动连接），已终止并保存现场；该测试在 r6 快照内单独运行 8/8 PASS（3.6 s）。
   - run2（当前共享工作树）`4262 tests / 4259 pass / 2 fail / 1 skipped`，退出码 1。两个失败为：P25-01 在全量负载下 `ready 3147 ms / cover 5208 ms` 超预算；`egress-whitelist` 静态扫描命中并行新增未跟踪文件 `src/web/shell/ResolutionFilterEditor.vue`（`const URL = '/api/ui-prefs/waterfall_resolution_filter'` 后 `fetch(URL)`，计 2 处动态 fetch）。run2 的结构检查全部通过。run3 在纯净 r6 快照（不含该未跟踪文件）复跑全部通过。
6. **性能结论：核心交互与启动中位数显著改善，但不能判定“全量无回归”。**
   - 明确改善（相对 Step 2）：S0 启动→首个 health p50 `-64.27%`、首个 `/api/waterfall` p50 `-24.38%`、浏览器首个 cover p50 `-55.21%`；S2 高缓存可交互 p50 `-74.04%`、首封面 p50 `-71.16%`；S2 低缓存可交互 p50 `-73.29%`、首封面 p50 `-45.70%`、详情 p50 `-71.12%`；S6 512 图 total p50 `-69.61%`、compute p50 `-74.29%`。
   - 相对 r5 进一步改善：S0 启动→health p50 `-9.58%`、`/api/waterfall` p50 `-10.71%`；S0 冷启动 event loop p99 `-25.92%`、max `-12.60%`；S2 高缓存可交互 p50 `-48.73%`、p95 `-86.49%`，首封面 p50 `-50.64%`、p95 `-53.59%`；S2 低缓存可交互 p50 `-42.68%`、首封面 p50 `-13.93%`、翻页 p95 `-81.08%`。
   - 明确回退或未解决：S0 冷启动 event loop p99 `25.327 ms` 相对 Step 2 `18.606 ms` 仍 `+36.12%`，最大主线程停顿仍 `1,422.729 ms`；S2 高缓存 `tenCoverWall` p95 `13,960.596 ms`（相对 r5 `+2307.53%`、相对 Step 2 `+222.56%`）、`detail` p95 `4,015.732 ms`、`page` p95 `1,936.754 ms` 明显回退；S2 低缓存 `firstCover` p95 `19,146.128 ms`（相对 r5 `+116.79%`）、`tenCoverWall` p50 `2,555.696 ms`、`page` p50 `110.173 ms` 回退，`detail` 仍 `2/30` 次 30 秒超时，封面失败 `46/300`（r5 `30/300`）；S6 标准 512 图 total p50 `6,977.435 ms`（相对 r5 `+3.12%`）、峰值 RSS p50 `312,480 KiB`（相对 r5 `+16.27%`），未进一步下降。
7. **边界**：L2 机械门通过不等于完整性能验收（五项人工审查仍需席位执行）；本轮未跑 L3、未重复全量 Playwright、未做真实桌面长时/生产只读取证。

## 2. 环境、隔离、源库与工作树完整性

### 2.1 环境

- Windows x64，Node.js v24.21.0（与 Astra r6 报告一致）。
- 隔离验证快照：`D:\tmp\r275-step4-r6-snapshot-20261222`。快照由 r6 工作树复制，`node_modules` 以 junction 复用；快照内执行 `node node_modules/vite/bin/vite.js build`，退出码 0，`✓ built in 16.34s`，生成 `dist/` 供桌面入口与 JXL 测试使用。
- 定向测试在快照内执行；L2 由 `tools/validate.mjs l2` 在快照根目录启动，脚本再复制为隔离临时工作目录，使用独立 `node-data`、空闲端口与构建物。
- 性能隔离根目录：`D:\tmp\r275-perf-step4-r6-after-20261222`。`assets/` 下 `cache`、`cover`、`cover-922-purged`、`library`、`migration`、`preview-cache` 为指向 `D:\tmp\r275-perf-step4-r5-after-20261222\assets\*` 的 junction；未复制生产数据库到证据目录，S0/S2/S6 各轮在独立 `runs/` 子目录内使用独立数据副本、独立端口与独立浏览器 profile。
- 性能原始 runs：`D:\tmp\r275-perf-step4-r6-after-20261222\runs`（含 `s0-run-1..3`、`s2-run-1..3`、`s6-512-run-1..3`）。

### 2.2 源库与生产边界

- `.data/r275.db`：本轮开始与结束复核 mtime 均为 `2026-12-22 07:01:15`，大小 `3,376,607,232` bytes，未修改（本轮未重新计算 SHA-256）。
- 生产端口 3001：采集前后均无监听。
- 本轮未启动/重启/停止生产服务；未修改 `.data/r275.db`、`src/`、`tests/` 或任何业务代码。

### 2.3 共享工作树并行差异（影响 L2 run2，不影响 run3）

任务期间，共享工作树出现与 r6 无关的并行改动：7 个 `src/web/` 路径（`PreferencePackagePanel.vue`、`preference-refresh.js`、`ResolutionFilterEditor.vue`、`ResolutionNode.vue`、`SettingsDrawer.vue`、`store.js`、`WaterfallPage.vue`）。其中：

- r6 快照保留了 r6 自身的改动（`App.vue`、`WaterfallPage.vue`、`WaterfallCard.vue`、`cover-api.js`、`TopBarActions.vue` 等）；
- 5 个被并行修改的既有文件在快照中为 HEAD 版本（快照未包含并行修改）；
- 2 个并行新增的未跟踪文件（`ResolutionFilterEditor.vue`、`ResolutionNode.vue`）不在快照中。

因此：**L2 run2 是对“r6 + 并行工作树改动”的观测；L2 run3 是对纯净 r6 快照的门禁。** run2 的两个失败不能直接归因于 r6 性能改动，其中 egress-whitelist 失败明确来自并行新增文件 `ResolutionFilterEditor.vue`；P25-01 超预算反映全量串行负载下的入口时序，需在后续收口时与并行改动合并后再复验。

## 3. 定向测试（隔离快照）

| 测试 | 命令 | 结果 | 耗时 | 证据 |
| --- | --- | --- | ---: | --- |
| P25 性能入口 | `node --test tests/integration/b03/perf-step25-red.test.js` | **8 tests / 8 pass / 0 fail / 0 skipped**，退出码 0 | 8,005.42 ms | `perf-step4-r6-gates/p25/run.txt`、`exit-code.txt`、`isolated-context.json` |
| 性能诊断日志 | `node --test tests/unit/perf/diagnostics.test.mjs` | **2 tests / 2 pass / 0 fail / 0 skipped**，退出码 0 | 313.44 ms | `perf-step4-r6-gates/diagnostics/run.txt`、`exit-code.txt` |
| 桌面入口 JXL | `node --test tests/integration/image/80-desktop-entry-jxl.test.mjs` | **3 tests / 3 pass / 0 fail / 0 skipped**，退出码 0 | 4,125.57 ms | `perf-step4-r6-gates/jxl/run.txt`、`exit-code.txt` |

补充事实：

- P25 在快照未构建 `dist/` 时先跑过一次，8/8 PASS，耗时 28,034.34 ms，证据保留在 `perf-step4-r6-gates/p25-no-dist/`；构建后复跑为正式结果 `p25/`。
- JXL 在快照未构建 `dist/` 时首次运行 2/3（1 个断言 `404 !== 200`），证据保留在 `perf-step4-r6-gates/jxl-missing-dist/`；构建 `dist/` 后复跑 3/3 PASS。JXL 测试输出含原有 `DEP0190` 警告，不影响断言。
- JXL 三项覆盖：解码器缺失时桌面入口拒绝进入正常运行态且不发就绪地址；解码器可用时进入正常运行态并返回可访问地址；`npm start` 在解码器缺失时仍能进入数据库恢复模式。

## 4. L2 阶段门禁

命令（在快照根目录执行，证据写入独立 `run3` 目录）：

```powershell
node tools/validate.mjs l2 --batch B03 `
  --snapshot <root>\artifacts/B03/circle-y123-20261218/perf-step4-r6-gates/l2/contract-run3.json `
  --e2e none `
  --evidence <root>\artifacts/B03/circle-y123-20261218/perf-step4-r6-gates/l2/run3
```

### 4.1 run1（当前共享工作树，挂起，已终止）

- 启动于当前工作树，全量 Node 测试串行执行至 `tests/integration/identity/1098-again-backlinks.test.mjs` 时挂起。
- 现场：子进程 PID `147424` 长时间空闲，仅监听 `127.0.0.1:8856`，无已建立连接；验证进程 PID `31052`，测试运行器 PID `38448`。现场记录：`perf-step4-r6-gates/l2/hang-1098-run1.json`。
- 处置：终止该轮门禁进程树，未产出 `validation.json`；该测试在 r6 快照内单独运行 **8/8 PASS，3.6 s**。

### 4.2 run2（当前共享工作树，FAIL）

- 结果：退出码 1，`validation.json` 记录耗时 `1,628,906 ms`（wrapper `1,630,237 ms`）。
- 结构检查（`code-size`、`requirement-archive`、`frozen-code`、`current-ui-userscript`、`verify-*`、`preflight-jxl`、`gallery-check`、`package-check`、`export-contract`、`build`）全部 PASS：20 KB 检查 2,063 个文件无超限，构建 `✓ built in 17.19s`。
- 全仓 Node：`4262 tests / 4259 pass / 2 fail / 1 skipped`。两个失败：
  1. `tests/integration/b03/perf-step25-red.test.js:33` — `shortcut target to server ready`。全量串行负载下实测 `decision 603 / serverStart 616 / ready 3147 / cards 5193 / cover 5208`，超过 P25-01 预算（ready `<3000 ms`、可见封面 `<4000 ms`）。
  2. `tests/unit/platform/egress-whitelist.test.js:91` — `src/web/shell/ResolutionFilterEditor.vue 其余 fetch 必须使用同源 /api/ 相对路径`（`2 !== 0`）。该文件为并行新增未跟踪文件，使用 `const URL = '/api/ui-prefs/waterfall_resolution_filter'` 后 `fetch(URL)`，静态扫描计 2 处动态 fetch。
- 证据：`perf-step4-r6-gates/l2/run2/validation.json`、`perf-step4-r6-gates/l2/run2/logs/node-test-full.log`、`perf-step4-r6-gates/l2/validate-l2-run2.log`、`exit-code-run2.txt`、`run-meta-run2.json`。

### 4.3 run3（纯净 r6 快照，PASS）

| 项目 | 结果 |
| --- | --- |
| 最终状态 | **PASS**（L2 机械门；五项人工审查仍需席位执行） |
| 退出码 | `0`（`perf-step4-r6-gates/l2/exit-code-run3.txt`） |
| wrapper 耗时 | `1,602,806.8 ms`（约 26.7 分钟） |
| `validation.json` durationMs | `1,601,871 ms` |
| 代码体积 | PASS，`checked=2060 limit=20000`，无超限 |
| 需求包 / 原件 / 当前 UI 用户脚本 | PASS（`requirement-archive`、`frozen-code`、`current-ui-userscript`） |
| 结构检查 | `verify-batch-plan`、`verify-schedule`、`verify-readers`、`verify-decision-ledger`、`scan-no-detail-shell`、`preflight-jxl`、`gallery-check`、`package-check`、`verify-batch-table-B03` 全部 PASS |
| `export-contract` | PASS；输出 `missing seq: 124,125`（既有结构事实） |
| 测试文件发现 | `1222` 个 Node 测试文件 |
| 隔离构建 | PASS，`✓ built in 16.83s`（`build.log`） |
| 全仓 Node 测试 | **4262 tests / 4261 pass / 0 fail / 1 skipped / 0 todo**，Node 耗时 `1,569,325.12 ms`（`node-test-full.log`） |
| 唯一跳过项 | `504 real X cookie through encrypted storage and native worker`（需要真实凭据，不计作通过） |
| E2E | 显式 `--e2e none`；本轮无受影响浏览器规格，未跑全量 Playwright |
| 关键回归点 | P25-01 在纯净快照全量负载下通过（`node-test-full.log` 第 199 行，测试耗时 7,222.82 ms）；`egress-whitelist` 通过 |

证据：`perf-step4-r6-gates/l2/run3/validation.json`、`perf-step4-r6-gates/l2/run3/logs/`、`perf-step4-r6-gates/l2/validate-l2-run3.log`、`perf-step4-r6-gates/l2/run-meta-run3.json`、`perf-step4-r6-gates/l2/contract-run3.json`。

**L2 结论**：纯净 r6 快照的 L2 机械门 PASS。共享工作树的 run2 失败由并行新增文件与全量负载下的入口时序导致，需在并行改动合并后由主控安排复验；不能以 run3 PASS 覆盖 run2 的失败事实。

## 5. 性能前后对比实测

### 5.1 口径与隔离

- 对比对象：Step 2 基线（`perf-step2-facts/summary/aggregate.json`）、r5（`perf-step4-r5-gates-final/performance/after-aggregate.json`）、r6（本轮 `perf-step4-r6-gates/performance/after-aggregate.json`）。
- S0：通过真实 `.lnk` 启动（与 Step 2 相同口径：快捷方式触发→首个 `/api/health` 200），隔离数据副本、空闲端口、禁外网；启动后前 60 秒按 `threadId=0` 采样主线程 event loop。3 轮。
- S2：高缓存画家 `24`（命中率 100%，每轮抽查 40/40）与低缓存画家 `922`（每轮 `922-purged` 清除缓存，命中率 0%，40/40 miss）；每轮 20 次切换，共 high 30 次、low 30 次，3 轮。
- S6：512 图、130,816 对、4,088 批，标准批路径 3 轮；另做采集器 A/B 与历史配对 A/B（见 5.6）。
- 三版本机器对比：`perf-step4-r6-gates/performance/comparison.json`；采集/汇总脚本：`collect-after.mjs`、`summarize-r6.mjs`、`compare-after.mjs`。

### 5.2 双击快捷方式全链路（BAT 4 轮 + Shell `.lnk` 2 轮）

**BAT 入口**（快照已有有效构建，跳过重复 Vite 构建；计时从创建 cmd 之前到各节点）：

| 轮次 | 判定时刻 ms | 开始服务 ms | 就绪 ms | 卡片 ms | 可见封面 ms | 构建 ms | waterfall ms | frame ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 301 | 311 | 1640 | 3012 | 3059 | 260 | 2843 | 2982 |
| 2 | 320 | 329 | 1712 | 3041 | 3101 | 280 | 2872 | 3020 |
| 3 | 321 | 332 | 1653 | 2990 | 3087 | 270 | 2846 | 3021 |
| 4 | 374 | 386 | 1878 | 3317 | 3427 | 320 | 3164 | 3334 |
| **p50** | **320** | **329** | **1653** | **3012** | **3087** | **270** | **2846** | **3020** |
| **p95/max** | 374 | 386 | 1878 | 3317 | 3427 | 320 | 3164 | 3334 |

**Shell `.lnk` 入口**（WScript.Shell 创建隔离 `.lnk` → cmd → 同一 `启动R275.bat`）：

| 轮次 | 就绪 ms | 卡片 ms | 可见封面 ms |
| --- | ---: | ---: | ---: |
| 1 | 1920 | 3184 | 3274 |
| 2 | 2010 | 3051 | 3246 |

**对照**：

- Astra r6 报告（最终后台优化前、同代码系列）中“立即重开”`ready 1723 / cards 3000 / cover 3055`、“再次重开”`ready 1619 / cards 2758 / cover 2842`，Shell 链路 `ready 2189 / cards 3560 / cover 3640`。Group 本轮最终代码的 BAT p50 与之同量级（就绪 1653、封面 3087），Shell 链路封面 3246–3274 优于该记录。
- Step 2 未测量 BAT 全链路与首封面，仅测得“快捷方式触发→首个 `/api/health` 200” p50 `7,266.797 ms`；对应 S0 口径 r6 为 `2,596.669 ms`（见 5.3）。
- 判定：有效构建复用下，BAT 4 轮 `ready` 均 `<3000 ms`、可见封面均 `<4000 ms`，满足 P25-01 预算；但需注意全量测试负载下 run2 曾出现 `ready 3147 / cover 5208`，预算余量并不宽裕。
- 证据：`perf-step4-r6-gates/performance/desktop-runs.ndjson`、`desktop-runs.log`、`shortcut-runs.ndjson`、`shortcut-runs.log`。

### 5.3 S0 冷启动（3 轮）

| 指标（ms） | Step 2 | r5 | r6 | r6 vs Step 2 | r6 vs r5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 启动→首个 health p50 | 7266.797 | 2871.808 | **2596.669** | -64.27% | -9.58% |
| 启动→首个 health p95 | 7639.002 | 3043.307 | **3291.094** | -56.92% | +8.14% |
| 首个 `/api/waterfall` p50 | 1864.433 | 1578.830 | **1409.807** | -24.38% | -10.71% |
| 首个 `/api/waterfall` p95 | 2428.150 | 1626.620 | **1414.751** | -41.74% | -13.02% |
| 浏览器首个 cover p50 | 746.566 | 346.832 | **334.358** | -55.21% | -3.60% |
| 浏览器首个 cover p95 | 811.748 | 438.335 | **459.507** | -43.39% | +4.83% |
| 冷启动 event loop p50 | 15.655 | 15.813 | **15.611** | -0.28% | -1.28% |
| 冷启动 event loop p95 | 16.118 | 16.073 | **16.079** | -0.24% | +0.04% |
| 冷启动 event loop p99 | 18.606 | 34.191 | **25.327** | **+36.12%** | -25.92% |
| 冷启动 event loop max | 4833.416 | 1627.795 | **1422.729** | -70.56% | -12.60% |
| 冷启动 >100 ms 样本 | — | — | **58**（>500 ms：12） | — | — |
| steady event loop p99 / max | — | 16.133 / — | 16.133 / 1194.502 | — | — |

补充：

- r6 冷启动 event loop 样本数 `9,822`（3 轮），steady 样本 `1,138`；steady p99 `16.133 ms`、max `1,194.502 ms`（>100 ms 8 个、>500 ms 5 个），3 轮中 run3 的 steady max 与 p99 明显偏高（235.237 ms / 1194.502 ms）。
- 明确改善：启动到首个 health、首个 waterfall、浏览器首个 cover 相对 Step 2 与 r5 均改善（浏览器 cover p95 相对 r5 略升 `+4.83%`）。
- **未解决**：冷启动 event loop p99 相对 Step 2 仍回退 `+36.12%`；最大主线程停顿仍 `1.42 s`，不能宣称后台启动停顿已消除。
- 证据：`perf-step4-r6-gates/performance/after-aggregate.json`、`comparison.json`、`s0-eventloop-summary.json`、`s0-collect.log`。

### 5.4 S2 高缓存画家 24（30 次切换）

| 指标（ms） | Step 2 | r5 | r6 | r6 vs Step 2 | r6 vs r5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 可交互 p50 | 8117.305 | 4109.049 | **2106.867** | -74.04% | -48.73% |
| 可交互 p95 | 106523.197 | 40663.535 | **5493.599** | -94.84% | -86.49% |
| 首封面 p50 | 9062.536 | 5295.179 | **2613.928** | -71.16% | -50.64% |
| 首封面 p95 | 40719.156 | 41078.856 | **19063.136** | -53.18% | -53.59% |
| 首封面 max | — | — | **31134.662** | — | — |
| 十封面墙时 p50 | 1612.766 | 106.840 | **192.124** | -88.09% | +79.82% |
| 十封面墙时 p95 | 4328.124 | 579.873 | **13960.596** | +222.56% | **+2307.53%** |
| 详情 p50 | 583.954 | 20.645 | **43.244** | -92.59% | +109.46% |
| 详情 p95 | 967.160 | 65.644 | **4015.732** | +315.21% | **+6017.44%** |
| 翻页 p50 | 63.703 | 7.673 | **30.172** | -52.64% | +293.22% |
| 翻页 p95 | 529.826 | 35.097 | **1936.754** | +265.55% | **+5418.29%** |
| 封面失败 | 10/500 | 0/300 | **0/300** | — | 持平 |
| 详情非 200 | 50/50 | 30/30 | **21/30** | — | 减少 |

说明：

- 中位数与首封面相对 Step 2、r5 大幅改善；但 r5 的“十封面墙时/详情/翻页”p95 极低（107–580 ms 级），r6 出现 1.9–14 s 尾部，**相对 r5 是明显尾部回退**，且 `首封面` 最大仍 31.1 s。
- 详情非 200 的 21 次中，20 次为 HTTP 502、1 次 404，发生在禁外网、图库不可达的隔离环境，不能当作产品详情成功率；Step 2 50/50、r5 30/30 同样为环境性非 200。低缓存另有 2 次 30 s 超时（见 5.5）。
- 证据：`perf-step4-r6-gates/performance/after-aggregate.json`、`comparison.json`、`runs/s2-run-*/evidence/s2-summary.json`。

### 5.5 S2 低缓存画家 922（30 次切换，每轮 purge）

| 指标（ms） | Step 2 | r5 | r6 | r6 vs Step 2 | r6 vs r5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 可交互 p50 | 6393.640 | 2979.008 | **1707.704** | -73.29% | -42.68% |
| 可交互 p95 | 8919.187 | 4127.689 | **5204.803** | -41.64% | **+26.09%** |
| 首封面 p50 | 9964.380 | 6286.125 | **5410.535** | -45.70% | -13.93% |
| 首封面 p95 | 13523.171 | 8831.697 | **19146.128** | +41.58% | **+116.79%** |
| 首封面 max | — | — | **20627.214** | — | — |
| 十封面墙时 p50 | 2324.765 | 803.669 | **2555.696** | +9.93% | **+218.00%** |
| 十封面墙时 p95 | 5019.426 | 30013.549 | **30022.404** | +498.12% | +0.03% |
| 详情 p50 | 422.728 | 93.338 | **122.076** | -71.12% | +30.79% |
| 详情 p95 | 862.065 | 30013.201 | **30011.860** | +3381.39% | +0.00% |
| 详情超时 | 2/50 | 2/30 | **2/30** | — | 持平 |
| 翻页 p50 | 174.833 | 54.302 | **110.173** | -36.98% | +102.89% |
| 翻页 p95 | 506.626 | 13241.370 | **2505.884** | +394.62% | -81.08% |
| 封面失败 | 68/500 | 30/300 | **46/300** | — | 增加 16 |

说明：

- 低缓存可交互 p50、首封面 p50、翻页 p95 明显改善；但首封面 p95、十封面墙时 p50、翻页 p50 相对 r5 回退，封面失败数高于 r5（46/300 vs 30/300）。
- 详情 2/30 仍为 30 秒超时（`run1 seq2` 30,011.86 ms、`run3 seq2` 30,013.12 ms）；低缓存十封面墙时 p95 30,022 ms 对应 5 次 30 s 级样本（run1 两次、run2 两次、run3 一次），与 r5 的 30,013 ms 持平，未消除。
- 尾部样本：`run1 seq7` 高缓存首封面 31,135 ms、十封面墙时 5,742 ms；`run2 seq3` 高缓存首封面 11,962 ms、十封面墙时 14,720 ms；`run3 seq3` 高缓存首封面 19,063 ms、十封面墙时 13,961 ms；`run3 seq4` 低缓存详情 24,503 ms、首封面 11,431 ms。
- 证据：`perf-step4-r6-gates/performance/after-aggregate.json`、`comparison.json`、`s2-collect.log`、`runs/s2-run-*/evidence/s2-summary.json`。

### 5.6 S6 512 图批处理（3 轮，标准批路径）

| 指标 | Step 2（5 轮） | r5（3 轮） | r6（3 轮） | r6 vs Step 2 | r6 vs r5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| compute p50 (ms) | 21287.004 | 5488.900 | **5472.735** | -74.29% | -0.29% |
| compute p95 (ms) | 25274.208 | 5752.155 | **5768.585** | -77.18% | +0.29% |
| write p50 (ms) | 1671.910 | 1254.709 | **1324.037** | -20.81% | +5.53% |
| total p50 (ms) | 22958.914 | 6766.595 | **6977.435** | -69.61% | +3.12% |
| total p95 (ms) | 27389.240 | 7006.864 | **7092.622** | -74.10% | +1.22% |
| 每对 p95 (ms) | — | — | **0.011** | — | — |
| CPU 核数均值 p50 | — | — | **1.708** | — | — |
| maxRss p50 (KiB) | — | 268748 | **312480** | — | **+16.27%** |
| maxRss p95 (KiB) | — | 309044 | **316364** | — | +2.37% |
| RSS 增量 max (bytes) | 138850304 | 177528832 | **184168448** | +32.64% | +3.74% |

每轮一致：4,088 批、130,816 对、224 匹配、WAL 增量 0、`coverBytes=21,346,234`。三轮 total 分别为 6,977.44 / 6,741.32 / 7,092.62 ms，maxRss 分别为 268,920 / 316,364 / 312,480 KiB。

**结论**：相对 Step 2 大幅改善；相对 r5 compute 基本持平（`-0.29%`），total p50 `+3.12%`，峰值 RSS p50 `+16.27%`、RSS 增量 max `+3.74%`，**不能宣称 S6 内存进一步下降**。

### 5.7 S6 采集器与历史配对 A/B（4 对交错，输出摘要一致）

| 对照 | 指标 | A 中位 | B 中位 | 配对比值 B/A | B 更低次数 |
| --- | --- | ---: | ---: | ---: | ---: |
| 采集器：标准 A vs stream B | 墙时 ms | 6614.48 | 6368.54 | 0.963 | 4/4 |
| | CPU ms | 11203 | 11070.5 | 0.988 | 3/4 |
| | 峰值 RSS KiB | 237728 | 199912 | **0.841** | 4/4 |
| | RSS 增量 bytes | 156575744 | 117823488 | **0.753** | 4/4 |
| 历史配对：r5 A vs r6 B | 墙时 ms | 179.93 | 94.87 | 0.527 | 4/4 |
| | CPU ms | 227 | 125 | 0.551 | 4/4 |
| | 峰值 RSS KiB | 77616 | 58240 | **0.75** | 4/4 |
| | RSS 增量 bytes | 24242176 | 5029888 | **0.207** | 4/4 |

两侧输出摘要一致：采集器 A/B 均为 130,816 对、224 命中、4,088 批，SQLite 键值摘要 `f06852d1…fe645` 相同；历史配对均为 130,816 行、1,295 待办、1,017 产出，摘要 `7867db56…a5db79` 相同。**注意**：`standard`/`stream` 是采集器对照，不代表原产品驱动下的稳定内存收益；Astra 报告已指出 A/A 漂移超 5%，只报告方向。

证据：`perf-step4-r6-gates/performance/s6-512-runs.json`、`s6-512-runs.log`、`step4-s6-ab-summary.json`、`step4-stream.ndjson`、`step4-history.ndjson`、`step4-stream.log`、`step4-history.log`。

## 6. WARNING 与未解决项（必须与改善项分开记录）

1. **S0 event loop p99 未回到 Step 2 水平**：`25.327 ms`（Step 2 `18.606 ms`，`+36.12%`）；最大停顿 `1,422.729 ms`（虽低于 Step 2 的 4,833 ms 与 r5 的 1,628 ms，仍超过 1 秒）；冷启动 >100 ms 样本 58 个、>500 ms 12 个。run3 steady 也出现 `1,194.502 ms` 停顿。
2. **S2 高缓存尾部回退**：`tenCoverWall` p95 `13,960.596 ms`（r5 `579.873 ms`）、`detail` p95 `4,015.732 ms`（r5 `65.644 ms`）、`page` p95 `1,936.754 ms`（r5 `35.097 ms`）、首封面 max `31,134.662 ms`。中位数改善不能覆盖尾部回退。
3. **S2 低缓存尾部与超时未消除**：`firstCover` p95 `19,146.128 ms`（r5 `8,831.697 ms`）、`tenCoverWall` p50 `2,555.696 ms`（r5 `803.669 ms`）、`page` p50 `110.173 ms`（r5 `54.302 ms`）；详情 `2/30` 30 秒超时；封面失败 `46/300`（r5 `30/300`）。
4. **S6 内存未改善**：标准批路径 maxRss p50 `312,480 KiB`（r5 `268,748 KiB`，`+16.27%`）、RSS 增量 max `184,168,448 bytes`（r5 `177,528,832`，`+3.74%`）；total p50 `+3.12%`。采集器 A/B 的内存下降只证明采集器本身，不计作产品收益。
5. **桌面入口预算余量**：BAT 4 轮满足预算，但共享工作树全量串行负载下 P25-01 曾实测 `ready 3147 / cover 5208` 失败；并行改动合并后需复验。
6. **L2 仅机械门**：五项人工审查（架构归属、规则唯一、无补丁链等）仍需席位执行；L2 PASS 不代表完整验收。
7. **环境限制**：性能采集禁外网、图库不可达，S2 高缓存详情 20 次 502、1 次 404 属环境性非 200；未做真实外网图库、真实 HD 下载与真实桌面长时采样。
8. **共享工作树并行改动**：`ResolutionFilterEditor.vue` / `ResolutionNode.vue` 等 7 个 `src/web` 路径在本轮期间被并行修改/新增；run2 的 egress-whitelist 失败来自并行新增文件，需由对应改动责任方修复后再合并验收。

## 7. 本轮未覆盖与边界

- 未运行 L3，未重复全量 Playwright（按派单要求仅跑 L2 + 性能对比）。
- 未修改 `.data/r275.db`、`src/`、`tests/` 或业务代码；未启动/重启/停止生产服务；未修改维护台账。
- 未对 `.data/r275.db` 重新计算 SHA-256（仅复核 mtime 与大小未变）。
- S0/S2/S6 数据为隔离副本与复用资产，不能替代真实生产库长时观测。
- 性能结论只覆盖本轮实测口径；历史 PASS 与历史报告不替代当前实测。

## 8. 证据清单

- 定向测试：`perf-step4-r6-gates/p25/`、`diagnostics/`、`jxl/`、`jxl-missing-dist/`、`p25-no-dist/`
- L2：`perf-step4-r6-gates/l2/run2/validation.json`、`run3/validation.json`、`run3/logs/`、`validate-l2-run3.log`、`hang-1098-run1.json`、`exit-code-run2.txt`、`exit-code-run3.txt`、`run-meta-run2.json`、`run-meta-run3.json`
- 性能汇总：`perf-step4-r6-gates/performance/after-aggregate.json`、`comparison.json`、`s0-eventloop-summary.json`、`step4-s6-ab-summary.json`、`s6-512-runs.json`
- 原始性能日志：`perf-step4-r6-gates/performance/s0-collect.log`、`s2-collect.log`、`s6-512-runs.log`、`desktop-runs.ndjson`、`desktop-runs.log`、`shortcut-runs.ndjson`、`shortcut-runs.log`、`step4-stream.ndjson`、`step4-history.ndjson`
- 原始性能 runs：`D:\tmp\r275-perf-step4-r6-after-20261222\runs\`（`s0-run-1..3`、`s2-run-1..3`、`s6-512-run-1..3`）
- 隔离快照：`D:\tmp\r275-step4-r6-snapshot-20261222`

## 9. 下一步建议（供主控 / Astra 收口）

1. 由 Astra 复核 S2 高缓存 `tenCoverWall/detail/page` p95 与低缓存 `firstCover` p95 的尾部回退，确认与 r6 cover-api 连接限流/取消策略及后台扫描抢占的关系，并决定是否需要回退或调整。
2. 复核 S0 冷启动 `1.4 s` 主线程停顿与 `p99 25.3 ms`，定位剩余同步块（如 `completePortObservation`、队列认领等）。
3. 合并共享工作树并行改动后，在包含全部改动的干净快照上复跑 L2（重点 P25-01 与 egress-whitelist），不得以本轮 run3 快照 PASS 直接覆盖合并后状态。
4. 评估 S6 标准路径峰值 RSS（312,480 KiB）是否可接受；采集器 A/B 的内存收益不得直接计作产品收益。
5. 上述尾部回退与未覆盖项解决前，不进入 L3 / 发布候选验收。
