# R275 发布候选最终 L3 门禁事实报告（r2，Group）

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-22（Asia/Shanghai）
- 状态：**L3 自动阶段 PASS，脚本返回 `manual-required`（退出码 `3`）；未验收；未发布；未提交**
- 结论依据：在包含全部最新改动的隔离快照上，隔离构建、全仓 Node、全量 Playwright E2E、20 KB 扫描、原件哈希和结构检查全部通过；脚本因真实桌面与人工审查项返回退出码 `3`。
- 本轮证据目录：`artifacts/B03/circle-y123-20261218/final-l3-gates-r2/20261222-160431/`
- 报告内相对路径默认相对 `artifacts/B03/circle-y123-20261218/`。

本轮未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码，未启动、重启或停止生产服务，未覆盖历史报告。仅写入本轮证据目录、本报告，并同步当前台账摘要。

## 1. 结论摘要

1. **L3 自动阶段：PASS，`manual-required`，退出码 `3`。** 在隔离快照上执行 `node tools/validate.mjs l3 --batch B03 ... --keep`；`validation.json` 记录 `durationMs=2022678`，外层耗时 `2,022,835 ms`。
2. **全仓 Node：4268 tests / 4267 pass / 0 fail / 1 skipped / 0 cancelled / 0 todo。** 共发现 `1223` 个 Node 测试文件；唯一跳过项为 `504 real X cookie through encrypted storage and native worker`，未计作通过。
3. **全量 Playwright E2E：512 项 / 512 通过 / 0 失败 / 0 跳过 / 0 flaky。** `validation.json` 的 Playwright 汇总为 `expected=512 unexpected=0 skipped=0 flaky=0`，退出码 `0`，耗时 `237,649 ms`。
4. **隔离构建：PASS。** 隔离快照内 `npm run build` 退出码 `0`，`796 modules transformed`，`dist/web/index.html` 生成；存在 Sass 弃用警告和 chunk size 超过 500 kB 警告。
5. **20 KB、原件哈希与结构检查：全部 PASS。** 代码体积扫描 `checked=2070 limit=20000`、`violations=0`；需求包、冻结原件、当前 UI 用户脚本、批计划、有效排期、B03 批表、读者索引、决策台账、JXL preflight、gallery check、无 detail shell 和导出契约检查均退出 `0`。
6. **人工门尚未执行。** 脚本返回 `manual-required`（退出码 `3`）；真实桌面快捷方式启动、真实生产只读四轮 T+0/T+5/T+10/T+15 采样、五项最高要求和 2313 条有效矩阵逐条语义审查未由本轮自动脚本完成。

## 2. 发布候选清单、隔离快照与边界

### 2.1 发布候选清单

- 结构化清单：`final-l3-gates-r2/20261222-160431/dispatch-manifest.json`
- 关键字段：`taskType=group-gate`、`model=group/group`、`batch=["B03"]`、`validationLayer="l3"`、`releaseCandidate=true`、`allowProduction=false`、`readOnly=true`。
- 清单校验：`node tools/check-workflow-manifest.mjs .../dispatch-manifest.json` 退出 `0`，输出 `PASS ... task=group-gate model=group/group layer=l3 mutate=0`。

### 2.2 隔离快照

- 隔离工作区：`D:\tmp\r275-final-l3-r2-20261222-160431`（本轮使用 `--keep` 保留）。
- 快照来源：当前工作树，包含两条已修复的 Playwright spec 及全部最新未提交、未跟踪改动。
- 快照确认包含：
  - `dist/web/index.html`（445 bytes）；
  - `src/web/shell/ResolutionNode.vue`、`src/web/shell/ResolutionFilterEditor.vue`；
  - `tests/e2e/dashboard/1098-danbooru-cookie-import.spec.js`，其中第 26 行已注册 `**/api/perf/waterfall-ready` 路由；
  - `tests/e2e/waterfall/697-column-preference.spec.js`，其中第 21 行已将列数选项断言限定在 `[role="listbox"]` 内。
- 快照不包含 `.git`、`.data`、`config.json`；`node_modules` 通过 Junction 复用当前仓库依赖。
- 隔离运行使用独立数据目录、临时目录、截图目录、构建目录和空闲端口 `15418`；E2E 运行后无残留监听。

### 2.3 输入完整性

- 运行前登记 `3012` 个输入文件的大小与 SHA-256：`pre-run-input-hashes.json`。
- 运行后隔离快照核对：`0` 个缺失；`2984` 个输入保持一致；`28` 个变化均为预期项（`27` 个 E2E/配置文件的隔离端口改写，加 `1` 个视觉测试输出 `artifacts/B10/m3/502-sections.png`）；另新增 `10` 个隔离视觉测试输出文件。快照文件数由 `3012` 增至 `3022`。
- 运行后当前工作树核对：`3012/3012` 个输入哈希一致，缺失 `0`、差异 `0`（`root-integrity-after.json`、`root-integrity-summary.json`）。
- 证据：`pre-run-input-hashes.json`、`post-run-input-hashes.json`、`snapshot-integrity-summary.json`、`root-integrity-after.json`、`root-integrity-summary.json`。

### 2.4 生产边界

- `.data/r275.db` 运行前后大小均为 `3,377,401,856` bytes，mtime 均为 `2026-12-22T07:12:09.2998166Z`，SHA-256 均为 `26d0b8910a3e864e200848928cf6faeecb9b2a190ced643b3d3844fb0f3f1acc`。
- 生产端口 `3001` 运行前后均无监听；隔离验证端口段 `15199–15498` 运行前后均无监听。
- 证据：`baseline.json`、`production-boundary-after.json`。

## 3. 实际命令与结果

正式 L3 命令在仓库根目录执行，由 `tools/validate.mjs` 创建并运行隔离工作区：

```powershell
node tools/validate.mjs l3 --batch B03 `
  --snapshot artifacts/B03/circle-y123-20261218/final-l3-gates-r2/20261222-160431/contract.json `
  --evidence artifacts/B03/circle-y123-20261218/final-l3-gates-r2/20261222-160431/l3 `
  --workdir D:\tmp\r275-final-l3-r2-20261222-160431 `
  --keep
```

| 项目 | 实际命令/入口 | 结果 | 证据 |
| --- | --- | --- | --- |
| 正式 L3 | 上述 `tools/validate.mjs l3` | **PASS（自动阶段），`manual-required`，退出码 3**；`durationMs=2022678` | `l3/validation.json`、`l3/report.md`、`l3-exit.json`、`l3-console.log` |
| Git 空白检查 | `git diff --check`、`git diff --cached --check` | PASS，均退出 0 | `l3/logs/git-diff-check.log`、`l3/logs/git-diff-cached-check.log` |
| 代码体积 | `tools/validate.mjs` 内部 `code-size` | PASS；`checked=2070`、`limit=20000`、`violations=0` | `l3/validation.json` |
| 需求包原件 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | PASS，退出 0；`PASS_PACKAGE_CHECKS_ONLY`，files 102、G 536、nonG 572、do_not_reask 123、byte_preserved_entries 38、module_G_coverage 536、old_implementation_payloads 0、zip_compared true、functional_tests_executed false | `l3/logs/package-check.log` |
| 需求包哈希 | `_intake/R275_D018_package.zip` 哈希核对 | PASS；1,037,045 bytes，SHA-256 `7015faa2e05bcfa9e81d1739eb7e4615b8b870d8b2277df4334464b04b0558ec` | `l3/validation.json` |
| 冻结原件 | `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` 哈希核对 | PASS；469,175 bytes，SHA-256 `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc` | `l3/validation.json` |
| 当前 UI 用户脚本 | `sources/Yande.re 瀑布流浏览-0.39.2.user.js` 哈希核对 | PASS；723,781 bytes，SHA-256 `38f2eba1c310761f4782ef963fffa9f7e1de0dfe0f7ba917dbef24483dd4511e` | `l3/validation.json` |
| 批计划 | `node tools/verify-batch-plan.mjs` | PASS V1–V7，退出 0 | `l3/logs/verify-batch-plan.log` |
| 有效排期/矩阵结构 | `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | PASS，退出 0；有效条款 2313、来源覆盖 1187 行、原始 1120/1120、历史后发 19/19、最新裁决 48 行；明确非语义审核 | `l3/logs/verify-schedule.log` |
| B03 批表 | `node tools/verify-batch-table.mjs B03` | PASS，退出 0；表/计划 196/196，已实现 196 | `l3/logs/verify-batch-table-B03.log` |
| 读者索引 | `node tools/verify-readers.mjs` | PASS，退出 0；`ZERO-READER keys=2495` | `l3/logs/verify-readers.log` |
| 导出契约 | `node tools/export-contract.mjs --out .../contract.json` | PASS，退出 0；`modules=609 seq=439/30 missing=2`，缺 seq `124,125` | `l3/logs/export-contract.log`、`contract.json` |
| 其他结构门禁 | `verify-decision-ledger`、`scan-no-detail-shell`、`preflight-jxl`、`gallery-check` | 全部 PASS，退出 0 | `l3/logs/` |
| 隔离构建 | `npm run build` | PASS，退出 0；`796 modules transformed`，`✓ built in 16.24s`；有 Sass 弃用和 chunk size 警告 | `l3/logs/build.log` |
| 全仓 Node | `npm test`（`node --test --test-concurrency=1 "tests/**/*.test.js" "tests/**/*.test.mjs"`） | **PASS，退出 0；4268 tests / 4267 pass / 0 fail / 1 skipped / 0 cancelled / 0 todo**；runner `duration_ms=1750685.3076` | `l3/logs/node-test-full.log`、`l3/validation.json` |
| 全量 Playwright | `node .../playwright test <128 specs> --reporter=json` | **PASS，退出 0；512 expected / 512 pass / 0 unexpected / 0 skipped / 0 flaky**；端口 15418 | `l3/logs/playwright.log`、`l3/validation.json` |

Node 唯一跳过项：

- `504 real X cookie through encrypted storage and native worker`，日志标记 `# SKIP`；本轮未设置真实 X 凭据，未计作通过。

## 4. 两条历史失败 Playwright spec 的当前事实

- 全量 Playwright 的 `128` 个 spec 包含 `tests/e2e/dashboard/1098-danbooru-cookie-import.spec.js` 与 `tests/e2e/waterfall/697-column-preference.spec.js`；本轮全量套件 `512/512` 通过，未出现失败或 flaky。
- 隔离快照中，`1098-danbooru-cookie-import.spec.js:26` 已注册 `**/api/perf/waterfall-ready` 路由；`697-column-preference.spec.js:21` 已将列数选项断言限定在 `[role="listbox"]` 内。
- 本轮未另做定向复跑；正式全量 Playwright 已覆盖两条 spec 并通过。

## 5. 人工待审项

`validation.json` 登记以下人工门，均未由本轮自动脚本完成：

1. 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
2. 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替业务语义验收。
3. 真实桌面快捷方式启动：新进程、运行版本、HTTP 200、首屏可阅读耗时与基本操作。
4. 真实生产只读取证：T+0、T+5、T+10、T+15 健康、建表、候选、抓取、下载、重扫、封面与逐站逐口限流。
5. 生产边界确认：本脚本不自动重启生产，不以隔离副本、脚本退出码或历史 PASS 冒充完整 L3。

## 6. 未解决、缺测与 WARNING

1. **无自动测试失败。** 全仓 Node 为 `0` 失败；全量 Playwright 为 `0` 失败、`0` flaky。
2. **Node 跳过项：** `504 real X cookie through encrypted storage and native worker` 缺少真实凭据，未计作通过。
3. **构建 WARNING：** Sass 弃用警告和 chunk size 超过 500 kB 警告存在；构建退出码为 `0`。
4. **L3 人工门未执行：** 真实桌面快捷方式启动、生产只读 T+0/T+5/T+10/T+15 采样、五项最高要求和 2313 条有效矩阵逐条语义审查仍需后续人工/实机门禁。
5. **结构检查边界：** `verify-schedule` 明确为非语义审核；`export-contract` 仍报告历史 `missing seq: 124,125`，本轮未将其改写成通过。

## 7. 本轮写入与证据索引

- 本报告：`artifacts/B03/circle-y123-20261218/report-group-perf-final-l3-r2.md`
- 证据根：`artifacts/B03/circle-y123-20261218/final-l3-gates-r2/20261222-160431/`
- 发布候选清单：`final-l3-gates-r2/20261222-160431/dispatch-manifest.json`、`manifest-check.log`
- 基线与输入完整性：`baseline.json`、`pre-run-input-hashes.json`、`post-run-input-hashes.json`、`snapshot-integrity-summary.json`、`root-integrity-after.json`、`root-integrity-summary.json`
- 正式 L3：`l3/validation.json`、`l3/report.md`、`l3-exit.json`、`l3-console.log`、`l3/logs/`、`contract.json`
- 生产边界：`production-boundary-after.json`

## 8. 下一步

1. 由主控按当前授权安排人工门：真实桌面快捷方式启动、真实生产只读 T+0/T+5/T+10/T+15 采样、五项最高要求及 2313 条有效矩阵逐条语义审查。
2. 人工门完成前保持未验收、未发布、未提交状态；自动阶段结果不替代人工验收。
