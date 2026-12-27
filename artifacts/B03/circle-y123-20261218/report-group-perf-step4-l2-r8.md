# R275 极限性能优化 Step 4 r8：L2 阶段门禁复核事实报告

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-22
- 状态：**L2 机械门 PASS；全仓 Node 4268/4267/0/1；20 KB、构建、结构检查、egress 静态扫描 PASS；定向 P25 两次均为 7/8 FAIL；依赖方向 14/14 PASS；性能日志 2/2 PASS；桌面入口 JXL 构建后 3/3 PASS；未运行 L3；未重复全量 Playwright；未验收；未发布**
- 隔离快照：`D:\tmp\r275-step4-r8-snapshot-20261222-131301`
- L2 隔离工作区：`D:\tmp\r275-l2-O8TiUp`
- 本轮证据目录：`artifacts/B03/circle-y123-20261218/perf-step4-r8-gates/`
- 报告内证据路径默认相对 `artifacts/B03/circle-y123-20261218/`。

本报告只记录本轮隔离实测事实。本轮未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码，未启动、重启或停止生产服务，未运行 L3，未重复全量 Playwright，未覆盖任何历史报告。

## 1. 结论摘要

1. **L2 阶段门禁：PASS，退出码 0。** `tools/validate.mjs l2 --batch B03 --e2e none` 在隔离副本中完成；wrapper 耗时 `1,658,640.67 ms`，`validation.json` 记录 `durationMs=1,657,686`。
2. **全仓 Node：4268 tests / 4267 pass / 0 fail / 1 skipped / 0 todo。** 共发现 `1223` 个 Node 测试文件，Node 测试耗时 `1,622,967.0108 ms`。唯一跳过项为 `504 real X cookie through encrypted storage and native worker`，需要真实凭据，不计作通过。
3. **结构与构建：全部 PASS。** 全仓代码体积检查 `checked=2070 limit=20000`，无超限；需求包、冻结原件、当前 UI 用户脚本、批次/排期/读者/决策台账/结构扫描均退出 0；隔离构建退出 0，`✓ built in 18.59s`。
4. **egress 静态扫描：4/4 PASS。** 出网白名单、本地原图地址、前端同源请求与 `platform/http-get.js` 无产品判定四项全部通过。
5. **依赖方向：14/14 PASS。** attribution `6/6`、account-health `8/8`，r7 的 `src/server/wiring/view-worker.js` 违规依赖已不再出现。
6. **定向 P25：两次均为 7/8 FAIL，退出码 1。** 两次唯一失败均为 `P25-01` 首封面超过 `4000 ms` 预算：首跑 `4652 ms`，复跑 `4053 ms`。同一测试文件在 L2 全仓 Node 中 8/8 PASS，桌面链路首封面为 `3823 ms`；直接定向失败与全仓通过两项事实同时保留，不能宣称 P25 定向稳定通过。
7. **性能诊断日志：2/2 PASS；桌面入口 JXL：构建后 3/3 PASS。** JXL 首跑发生在隔离构建之前，因缺少 `dist/web` 返回 404，保留为前置条件诊断；快照内构建完成后按原命令复跑 3/3 通过。

## 2. 隔离快照与生产边界

### 2.1 隔离快照

- Windows x64，Node.js `v24.21.0`。
- 快照目录：`D:\tmp\r275-step4-r8-snapshot-20261222-131301`。
- 快照从当前工作树复制，包含未提交和未跟踪的最新改动；不包含 `.data`、生产构建物和大型历史证据，仅复制门禁所需 `artifacts/acceptance` 等材料。
- 快照的 `node_modules` 为指向当前仓库依赖目录的只读复用 junction；源码、测试、工具、来源、台账和需求包均为独立复制，L2 使用独立数据目录、端口和构建物。
- 快照与当前工作树关键输入哈希核对：

| 项目 | 文件数 | 差异 |
| --- | ---: | ---: |
| `src`、`tests`、`tools`、`sources`、`ledger`、`_intake`、关键配置与 `artifacts/acceptance` | 2402 | 0 |

证据：`perf-step4-r8-gates/snapshot-integrity.json`、`perf-step4-r8-gates/snapshot-integrity-after.json`。两次核对均为 `sourceFiles=2402`、`snapshotFiles=2402`、`differing=0`。

### 2.2 生产边界

- `.data/r275.db`：大小 `3,376,607,232` bytes，mtime `2026-12-22 07:01:15 +08:00`，SHA-256 `B621CBCECDB875D0771BF8C6265EA280525D3764C1D2B5DBDE8AB9AF5E645399`，与采集前记录一致，未修改。
- 生产端口 `3001`：无监听。
- 本轮未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码；未启动、重启或停止生产服务。

证据：`perf-step4-r8-gates/production-boundary.json`。

## 3. 定向测试

| 测试 | 命令 | 结果 | 耗时 | 证据 |
| --- | --- | --- | ---: | --- |
| P25 性能测试（首跑） | `node --test tests/integration/b03/perf-step25-red.test.js` | **8 tests / 7 pass / 1 fail / 0 skipped**，退出码 1；`P25-01` 首封面 `4652 ms > 4000 ms` | `29,951.52 ms` | `perf-step4-r8-gates/p25/run-run1.txt`、`exit-code-run1.txt`、`run-meta-run1.json` |
| P25 性能测试（复跑） | `node --test tests/integration/b03/perf-step25-red.test.js` | **8 tests / 7 pass / 1 fail / 0 skipped**，退出码 1；`P25-01` 首封面 `4053 ms > 4000 ms` | `9,836.32 ms` | `perf-step4-r8-gates/p25/run.txt`、`exit-code.txt`、`run-meta.json` |
| 依赖方向 | `node --test tests/unit/attribution/dependency-direction.test.js tests/unit/account-health/dependency-direction.test.js` | **14 tests / 14 pass / 0 fail / 0 skipped**，退出码 0；attribution `6/6`、account-health `8/8` | `473.21 ms` | `perf-step4-r8-gates/dependency/run.txt`、`exit-code.txt`、`run-meta.json` |
| 性能诊断日志 | `node --test tests/unit/perf/diagnostics.test.mjs` | **2 tests / 2 pass / 0 fail / 0 skipped**，退出码 0 | `463.45 ms` | `perf-step4-r8-gates/diagnostics/run.txt`、`exit-code.txt`、`run-meta.json` |
| 桌面入口 JXL（构建前） | `node --test tests/integration/image/80-desktop-entry-jxl.test.mjs` | 2 pass / 1 fail，退出码 1；缺少 `dist/web` 导致首页 404 | `5,225.79 ms` | `perf-step4-r8-gates/jxl/run-prebuild.txt`、`exit-code-prebuild.txt`、`run-meta-prebuild.json` |
| 桌面入口 JXL（构建后） | `node --test tests/integration/image/80-desktop-entry-jxl.test.mjs` | **3 tests / 3 pass / 0 fail / 0 skipped**，退出码 0 | `6,414.89 ms` | `perf-step4-r8-gates/jxl/run.txt`、`exit-code.txt`、`run-meta.json` |
| egress 静态扫描 | `node --test tests/unit/platform/egress-whitelist.test.js` | **4 tests / 4 pass / 0 fail / 0 skipped**，退出码 0 | `509.84 ms` | `perf-step4-r8-gates/egress/run.txt`、`exit-code.txt`、`run-meta.json` |

### 3.1 P25 事实

- 首跑桌面链路：`decision 331 / serverStart 334 / ready 2385 / cards 4631 / cover 4652 ms`。
- 复跑桌面链路：`decision 305 / serverStart 307 / ready 2031 / cards 4036 / cover 4053 ms`。
- 两次直接定向均只有 `P25-01` 失败，其余 `P25-02` 至 `P25-08` 全部通过。
- L2 全仓 Node 中同一 P25 文件实际执行并全部通过：`P25 desktop {"decision":369,"serverStart":372,"ready":1953,"cards":3810,"cover":3823,"listening":1844,"buildMs":300,"waterfall":3322,"frame":3479}`，`P25-01` 至 `P25-08` 均显示通过。
- 结论：P25 首封面耗时在 4 秒预算附近波动；直接定向两次失败，L2 全仓一次通过。该性能项当前不能标记为稳定通过。

### 3.2 依赖方向事实

- attribution 测试文件含 6 项测试，全部通过。
- account-health 测试文件含 8 项测试，全部通过。
- r7 的 `view-worker` 违规依赖失败未复现；当前依赖方向测试退出 0。

## 4. L2 阶段门禁

### 4.1 执行命令

在快照根目录执行：

```powershell
node tools/validate.mjs l2 --batch B03 `
  --snapshot D:\program files\tools\codeg-YDP\artifacts\B03\circle-y123-20261218\perf-step4-r8-gates\l2\contract-run1.json `
  --e2e none `
  --evidence D:\program files\tools\codeg-YDP\artifacts\B03\circle-y123-20261218\perf-step4-r8-gates\l2\run1
```

实际证据目录：`perf-step4-r8-gates/l2/run1/`。

### 4.2 结果

| 项目 | 结果 |
| --- | --- |
| 最终状态 | **PASS** |
| 退出码 | `0`（`perf-step4-r8-gates/l2/exit-code-run1.txt`） |
| wrapper 耗时 | `1,658,640.67 ms`（`perf-step4-r8-gates/l2/run-meta-run1.json`） |
| `validation.json` durationMs | `1,657,686 ms` |
| 代码体积 | PASS，`checked=2070 limit=20000`，无超限 |
| 需求包 / 冻结原件 / 当前 UI 用户脚本 | PASS（`requirement-archive`、`frozen-code`、`current-ui-userscript`） |
| 结构检查 | PASS：`verify-batch-plan`、`verify-schedule`、`verify-readers`、`verify-decision-ledger`、`scan-no-detail-shell`、`preflight-jxl`、`gallery-check`、`package-check`、`verify-batch-table-B03` |
| `export-contract` | PASS；输出 `missing seq: 124,125`（既有结构事实） |
| 测试文件发现 | `1223` 个 Node 测试文件 |
| 隔离构建 | PASS，退出码 0，`✓ built in 18.59s`；存在既有 Sass 弃用与 chunk size 警告，不影响退出码 |
| 全仓 Node 测试 | **4268 tests / 4267 pass / 0 fail / 1 skipped / 0 todo**，Node 耗时 `1,622,967.0108 ms` |
| 唯一跳过项 | `504 real X cookie through encrypted storage and native worker`（需要真实凭据，不计作通过） |
| E2E | 显式 `--e2e none`；本轮未运行全量 Playwright |

证据：`perf-step4-r8-gates/l2/run1/validation.json`、`perf-step4-r8-gates/l2/run1/report.md`、`perf-step4-r8-gates/l2/run1/logs/node-test-full.log`、`perf-step4-r8-gates/l2/run1/logs/build.log`、`perf-step4-r8-gates/l2/validate-l2-run1.log`。

### 4.3 L2 边界

- L2 机械门 PASS 不等于最终验收或发布通过；`validation.json` 仍列出五项最高要求的人工审查项。
- 本轮没有执行 L3、全量 Playwright、真实桌面四轮采样、真实外网或生产服务操作。
- P25 直接定向的波动仍是独立性能事实，不被 L2 全仓 Node 通过覆盖。

## 5. 变更文件与剩余事项

### 5.1 本轮写入

- 报告：`artifacts/B03/circle-y123-20261218/report-group-perf-step4-l2-r8.md`
- 证据：`artifacts/B03/circle-y123-20261218/perf-step4-r8-gates/`
- 未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码。

### 5.2 未解决、缺测和 WARNING

1. **P25 直接定向不稳定：** 两次均为 7/8，`P25-01` 首封面分别 `4652 ms`、`4053 ms`，超过 `4000 ms` 预算；L2 全仓中同项 `3823 ms` 通过。需要由 Astra/主控决定是否继续处理首封面波动，不能把该项写成稳定通过。
2. **跳过项：** `504 real X cookie through encrypted storage and native worker` 因缺少真实凭据跳过，未计作通过。
3. **构建警告：** 存在 Sass 弃用警告和 chunk size 警告，构建退出码为 0。
4. **门禁边界：** 本轮只跑 L2，不替代 L3、全量 Playwright、真实桌面验收或人工语义审查。

### 5.3 下一步

1. 主控/ Astra 复核 P25 首封面在 4 秒边界附近的波动；在性能验收前补做稳定的隔离复测。
2. 保留 L2 PASS 与 P25 定向 7/8 两项事实，由主控决定是否进入后续发布候选门禁。
3. 发布前按 `docs/validation.md` 另行执行正式 L3、全量浏览器和人工验收；本轮不宣称验收或发布。

## 6. 证据索引

- 快照完整性：`perf-step4-r8-gates/snapshot-integrity.json`、`perf-step4-r8-gates/snapshot-integrity-after.json`
- 生产边界：`perf-step4-r8-gates/production-boundary.json`
- P25：`perf-step4-r8-gates/p25/`
- 依赖方向：`perf-step4-r8-gates/dependency/`
- 性能诊断日志：`perf-step4-r8-gates/diagnostics/`
- 桌面入口 JXL：`perf-step4-r8-gates/jxl/`
- egress 静态扫描：`perf-step4-r8-gates/egress/`
- L2：`perf-step4-r8-gates/l2/run1/`、`perf-step4-r8-gates/l2/contract-run1.json`
