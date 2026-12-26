# R275 Clash 端口监听持久同步 L3 发布候选门禁事实报告（Group）

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-22（Asia/Shanghai）
- 状态：**L3 自动阶段 FAIL；未验收；未发布；未提交**
- 结论依据：在包含当前全部改动的隔离快照上，`releaseCandidate=true` 的正式 L3 脚本退出 `1`。隔离构建、20 KB、原件与结构检查通过；全仓 Node 为 `4279 tests / 4276 pass / 2 fail / 1 skipped`，脚本因此在 Node 阶段停止。失败后在同一保留快照补充执行的全量 Playwright 为 `512/512` 通过，但该补充结果不改写正式 L3 FAIL。
- 本轮证据目录：`artifacts/B03/circle-y123-20261218/final-l3-clash-sync/20261222-193640/`
- 报告内相对路径默认相对 `artifacts/B03/circle-y123-20261218/`。

本轮未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码，未启动、重启或停止生产服务，未覆盖历史报告。仅写入本轮证据、本报告并同步当前维护台账。

## 1. 结论摘要

1. **正式 L3 自动阶段：FAIL，退出码 `1`。** 执行 `node tools/validate.mjs l3 --batch B03 ... --keep`，外层耗时 `1,555,487 ms`，`validation.json` 状态为 `fail`。
2. **全仓 Node：4279 tests / 4276 pass / 2 fail / 1 skipped / 0 cancelled / 0 todo。** 失败项为 `517 启动核查在组合根启动链调用` 与 `r10-b05 相似轮驱动只有一个持有处：组合实例字段，无模块级可变副本`；唯一跳过项为 `504 real X cookie through encrypted storage and native worker`，未计作通过。
3. **正式 L3 未进入 Playwright。** `l3/validation.json` 在 `node-test-full` 失败后停止，未登记 `playwright` 命令。
4. **补充全量 Playwright：512 expected / 512 passed / 0 unexpected / 0 skipped / 0 flaky。** 失败后在保留的同一隔离快照补跑 `128` 个 spec，退出码 `0`，耗时 `219,903 ms`，使用隔离端口 `15323`。该结果是失败后的补充实测，不冒充正式 L3 已通过。
5. **隔离构建：PASS。** `npm run build` 退出码 `0`，`796 modules transformed`，`built in 16.35s`；保留 Sass 弃用和 chunk 超过 500 kB 警告。
6. **20 KB、原件哈希与结构检查：PASS。** 代码体积扫描 `checked=2080`、`limit=20000`、`violations=0`；需求包、冻结原件、当前 UI 用户脚本、批计划、有效排期、B03 批表、读者索引、决策台账、JXL preflight、gallery check、无 detail shell、导出契约和 Git 空白检查均退出 `0`。`export-contract` 仍报告缺 seq `124,125`。
7. **人工门未进入。** 正式脚本因自动阶段失败退出 `1`，未返回 `manual-required`。五项人工待审仍全部未完成。

## 2. 发布候选清单、隔离快照与完整性

### 2.1 发布候选清单

- 清单：`final-l3-clash-sync/20261222-193640/dispatch-manifest.json`
- 字段：`taskType=group-gate`、`model=group/group`、`batch=["B03"]`、`validationLayer=l3`、`releaseCandidate=true`、`readOnly=true`、`allowProduction=false`、`mutate=[]`。
- 校验：`node tools/check-workflow-manifest.mjs .../dispatch-manifest.json` 退出 `0`，输出 `PASS ... task=group-gate model=group/group layer=l3 mutate=0`。

### 2.2 隔离快照

- 隔离工作区：`D:\tmp\r275-final-l3-clash-sync-20261222-193640`（使用 `--keep` 保留）。
- 快照来源为当前完整工作树，包含 Clash 端口监听同步实现、测试及其余全部最新工作树改动；不复制 `.git`、`.data`、`config.json` 和生产凭据。
- `node_modules` 通过 Junction 复用；隔离数据、临时、截图和构建物均位于本轮独立路径。
- 正式 L3 使用隔离运行环境；补充 Playwright 使用同一保留快照、独立数据目录和端口 `15323`。

### 2.3 输入与根工作树完整性

- 运行前源工作树登记 `3022` 个输入文件大小与 SHA-256：`pre-run-input-hashes.json`。
- 运行后保留快照 `3032` 个文件：缺失 `0`；变化 `28`（`27` 个 E2E/配置文件的隔离端口改写，加 `1` 个视觉测试输出 `artifacts/B10/m3/502-sections.png`）；新增 `10` 个隔离视觉输出。
- 运行后当前工作树重新登记 `3022` 个输入：缺失 `0`、新增 `0`、变化 `0`，与运行前完全一致。
- 证据：`pre-run-input-hashes.json`、`post-run-input-hashes.json`、`snapshot-integrity-summary.json`、`root-integrity-after.json`、`root-integrity-summary.json`。

### 2.4 生产边界

- `.data/r275.db` 运行前后大小均为 `3,593,854,976` bytes，mtime 均为 `2026-12-22T11:36:31.1658862Z`，SHA-256 均为 `f7236b35e92722896b202d04fb5564b91d143a48d185974202279ecda2eec236`。
- 生产端口 `3001` 运行前后均无监听；隔离验证端口段 `15199–15498` 运行前后均无残留监听。
- 证据：`baseline.json`、`production-boundary-after.json`。

## 3. 实际命令与结果

正式 L3 命令在仓库根目录执行：

```powershell
node tools/validate.mjs l3 --batch B03 `
  --snapshot artifacts/B03/circle-y123-20261218/final-l3-clash-sync/20261222-193640/contract.json `
  --evidence artifacts/B03/circle-y123-20261218/final-l3-clash-sync/20261222-193640/l3 `
  --workdir D:\tmp\r275-final-l3-clash-sync-20261222-193640 `
  --keep
```

| 项目 | 实际入口 | 结果 | 证据 |
| --- | --- | --- | --- |
| 正式 L3 | `node tools/validate.mjs l3` | **FAIL，退出码 1**；`durationMs=1555268` | `l3/validation.json`、`l3/report.md`、`l3-exit.json`、`l3-console.log` |
| Git 空白检查 | `git diff --check`、`git diff --cached --check` | PASS，均退出 0 | `l3/logs/git-diff-check.log`、`l3/logs/git-diff-cached-check.log` |
| 代码体积 | `tools/validate.mjs` 内部 `code-size` | PASS；`checked=2080`、`limit=20000`、`violations=0` | `l3/validation.json` |
| 需求包原件 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | PASS，退出 0；`PASS_PACKAGE_CHECKS_ONLY`，`zip_compared=true`、`old_implementation_payloads=0` | `l3/logs/package-check.log` |
| 冻结原件与当前 UI 脚本 | `tools/validate.mjs` 内部 `verifyOriginalRecord` | PASS，退出 0 | `l3/validation.json` |
| 批计划 | `node tools/verify-batch-plan.mjs` | PASS V1–V7，退出 0 | `l3/logs/verify-batch-plan.log` |
| 有效排期/矩阵结构 | `node tools/verify-schedule.mjs --effective ... --coverage ...` | PASS，退出 0；有效条款 2313、来源覆盖 1187、原始 1120/1120、历史后发 19/19；非语义审核 | `l3/logs/verify-schedule.log` |
| B03 批表 | `node tools/verify-batch-table.mjs B03` | PASS，退出 0；表/计划 196/196 | `l3/logs/verify-batch-table-B03.log` |
| 读者索引 | `node tools/verify-readers.mjs` | PASS，退出 0；`ZERO-READER keys=2520` | `l3/logs/verify-readers.log` |
| 决策台账 | `node tools/verify-decision-ledger.mjs` | PASS，退出 0；15 项 | `l3/logs/verify-decision-ledger.log` |
| 无 detail shell | `node tools/scan-no-detail-shell.mjs` | PASS，退出 0；hits=0 | `l3/logs/scan-no-detail-shell.log` |
| JXL 与 gallery | `preflight:jxl`、`gallery:check` | PASS，均退出 0 | `l3/logs/preflight-jxl.log`、`l3/logs/gallery-check.log` |
| 导出契约 | `node tools/export-contract.mjs --out .../contract.json` | 退出 0；`modules=617 seq=439/30 missing=2`，缺 seq `124,125` | `l3/logs/export-contract.log`、`contract.json` |
| 隔离构建 | `npm run build` | PASS，退出 0；`796 modules transformed`，`built in 16.35s`；有 Sass 与 chunk size 警告 | `l3/logs/build.log` |
| 全仓 Node | `npm test` | **FAIL，退出 1；4279 tests / 4276 pass / 2 fail / 1 skipped / 0 cancelled / 0 todo** | `l3/logs/node-test-full.log`、`l3/validation.json` |
| 正式 L3 Playwright | 未执行 | 正式脚本在 Node 阶段停止，未登记命令 | `l3/validation.json` |
| 补充全量 Playwright | 同一保留快照上 `runPlaywright`，128 specs，端口 15323 | **PASS，退出 0；512 expected / 512 passed / 0 unexpected / 0 skipped / 0 flaky** | `supplemental-e2e/supplemental-e2e-result.json`、`supplemental-e2e/logs/playwright.log` |

## 4. 全仓 Node 失败事实

1. `tests/integration/migration/517-offline-startup-presence.test.js:33` 的 `517 启动核查在组合根启动链调用` 失败。测试要求 `src/server/wiring/startup-jobs.js` 匹配未包 `track` 的 `library.verifyAtStartup(queued.size ? onIndexed : undefined);`；实际第 69 行由 `track('startup.library_verify', () => ...)` 包裹。
2. `tests/integration/server/drive-single-holder.test.js:35` 的 `r10-b05 相似轮驱动只有一个持有处：组合实例字段，无模块级可变副本` 失败。测试要求 `.then(() => similarityDomain.drive.resume())`；实际 `src/server/wiring/startup-jobs.js:111` 由 `track('startup.similarity_resume', () => ...)` 包裹。
3. Node 唯一跳过项：`504 real X cookie through encrypted storage and native worker`，日志标记 `# SKIP`；本轮未设置真实 X 凭据，未计作通过。

Group 只记录断言与源码现状，不判定应修改测试还是产品实现。

## 5. 人工待审项

正式脚本因 Node 失败未进入人工门；以下人工项均未完成：

1. 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
2. 2313 条有效义务逐条语义审查：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替业务语义验收。
3. 真实桌面快捷方式启动：新进程、运行版本、HTTP 200、首屏可阅读耗时与基本操作。
4. 真实生产只读取证：T+0、T+5、T+10、T+15 健康、建表、候选、抓取、下载、重扫、封面与逐站逐口限流。
5. 生产边界确认：本脚本不自动重启生产，不以隔离副本、脚本退出码或历史 PASS 冒充完整 L3。

## 6. 未解决、缺测与 WARNING

1. **正式 L3 阻塞：** 两项全仓 Node 断言失败，导致正式脚本未执行 Playwright 和人工门。
2. **Node 跳过项：** 504 真实 X cookie 用例缺少真实凭据，未计作通过。
3. **构建 WARNING：** Sass 弃用警告及 chunk 超过 500 kB 警告存在；构建退出码为 `0`。
4. **结构边界：** `verify-schedule` 为非语义审核；`export-contract` 仍报告缺 seq `124,125`。
5. **补充 E2E 边界：** 512/512 是正式 L3 失败后的同快照补充结果，不能改写正式 L3 自动阶段 FAIL，也不能替代人工验收。

## 7. 本轮写入与下一步

- 本轮新增：本报告、`final-l3-clash-sync/20261222-193640/` 证据目录，并同步当前维护台账。
- 未修改：`src/`、`tests/`、`.data/r275.db`、生产服务。
- 下一步：由主控将两项 Node 失败交 Astra 分类与处置；完成整改后重建包含最新改动的干净隔离快照，重跑完整 `releaseCandidate=true` L3，再进入人工门。当前不得登记为 L3 通过、已验收或已发布。
