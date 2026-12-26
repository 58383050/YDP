# R275 发布候选最终 L3 门禁事实报告（Group）

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-22（Asia/Shanghai）
- 状态：**L3 自动阶段 FAIL；未验收；未发布；未提交**
- 结论依据：隔离构建、全仓 Node、20 KB、原件哈希和结构门禁均通过；全量 Playwright E2E 为 `512` 项中 `510` 通过、`2` 失败，脚本退出码 `1`。失败在定向复跑中再次出现，不是本轮偶发。
- 本轮证据目录：`artifacts/B03/circle-y123-20261218/final-l3-gates/20261222-152421/`
- 报告内相对路径默认相对 `artifacts/B03/circle-y123-20261218/`。

本轮未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码，未启动、重启或停止生产服务，未覆盖历史报告。仅写入本轮证据目录、本报告，并同步当前台账摘要。

## 1. 结论摘要

1. **L3 自动门禁：FAIL，退出码 `1`。** 在包含当前全部未提交和未跟踪改动的隔离快照上执行 `node tools/validate.mjs l3 --batch B03 ... --keep`；`validation.json` 记录 `durationMs=1972338`，外层耗时 `1,972,576 ms`。
2. **全仓 Node：4268 tests / 4267 pass / 0 fail / 1 skipped / 0 cancelled / 0 todo。** 共发现 `1223` 个 Node 测试文件；唯一跳过项为 `504 real X cookie through encrypted storage and native worker`，未计作通过。
3. **全量 Playwright：512 项 / 510 通过 / 2 失败 / 0 跳过 / 0 flaky。** `validation.json` 的 Playwright 汇总为 `expected=510 unexpected=2 skipped=0`，退出码 `1`。
4. **隔离构建：PASS。** `npm test` 前的隔离构建退出码 `0`，`796 modules transformed`，`dist/web/index.html` 生成；存在 Sass 弃用和 chunk size 警告。
5. **20 KB、原件哈希与结构检查：全部 PASS。** 代码体积扫描 `checked=2070 limit=20000` 无超限；需求包、冻结原件、当前 UI 用户脚本、批计划、有效排期、B03 批表、读者索引、JXL preflight、gallery check、无 detail shell 和决策台账检查均退出 `0`。
6. **L3 脚本未返回 `manual-required`。** 因 Playwright 失败，脚本返回 `fail`（退出码 `1`），未进入脚本的 `manual-required` 分支；真实桌面四轮采样和人工审查仍未执行，不能以本报告替代。

## 2. 发布候选清单、隔离快照与边界

### 2.1 发布候选清单

- 结构化清单：`final-l3-gates/20261222-152421/dispatch-manifest.json`
- 关键字段：`taskType=group-gate`、`model=group/group`、`batch=["B03"]`、`validationLayer="l3"`、`releaseCandidate=true`、`allowProduction=false`、`readOnly=true`。
- 清单校验：`node tools/check-workflow-manifest.mjs .../dispatch-manifest.json` 退出 `0`，输出 `PASS ... task=group-gate model=group/group layer=l3 mutate=0`。

### 2.2 隔离快照

- 隔离工作区：`D:\tmp\r275-l3-Iq0uLd`（本轮使用 `--keep` 保留）。
- 快照来源：当前工作树，包含 `src/web/shell/ResolutionFilterEditor.vue`、`src/web/shell/TopBarActions.vue`、`src/server/native/`、`src/server/perf/`、`src/server/similarity/native/` 及其他最新未提交改动。
- 快照不包含 `.git`、`.data`、`config.json`；`node_modules` 通过 Junction 复用当前仓库依赖；运行使用独立数据目录、临时目录、截图目录、构建目录和空闲端口 `15314`。
- 运行后核对：隔离工作区存在 `dist/web/index.html`、`src/web/shell/ResolutionFilterEditor.vue`、`src/web/shell/TopBarActions.vue` 和 `src/server/native`；不存在 `.git`、`.data`、`config.json`。

### 2.3 输入完整性

- 运行前登记 `3008` 个输入文件的大小与 SHA-256：`pre-run-input-hashes.json`。
- 运行后隔离快照核对：`3` 个路径由 `copyIsolatedRepo` 明确排除（`1`、`advance.js`、`page-restore.js`）；`27` 个 E2E 文件按隔离端口 `15314` 发生预期改写；`artifacts/B10/m3/502-sections.png` 为隔离视觉用例运行时输出；其余 `2977` 个比较输入全部匹配，未发现非预期缺失或差异。
- 运行后当前工作树核对：`3008/3008` 个输入哈希一致，缺失 `0`、差异 `0`（`root-integrity-after.json`）。
- 证据：`snapshot-integrity-summary.json`、`post-run-input-integrity.json`、`root-integrity-after.json`。

### 2.4 生产边界

- `.data/r275.db` 运行前后大小均为 `3,377,401,856` bytes，mtime 均为 `2026-12-22T15:12:09.2998166+08:00`，SHA-256 均为 `26D0B8910A3E864E200848928CF6FAEECB9B2A190CED643B3D3844FB0F3F1ACC`。
- 生产端口 `3001` 运行前后均无监听。
- 隔离 E2E 端口 `15314` 运行后无监听。
- 证据：`baseline.json`、`production-boundary-after.json`。

## 3. 实际命令与结果

正式 L3 命令在仓库根目录执行，由 `tools/validate.mjs` 创建并运行隔离工作区：

```powershell
node tools/validate.mjs l3 --batch B03 `
  --snapshot artifacts/B03/circle-y123-20261218/final-l3-gates/20261222-152421/contract.json `
  --evidence artifacts/B03/circle-y123-20261218/final-l3-gates/20261222-152421/l3 `
  --keep
```

| 项目 | 实际命令/入口 | 结果 | 证据 |
| --- | --- | --- | --- |
| 正式 L3 | 上述 `tools/validate.mjs l3` | **FAIL，退出码 1**；`durationMs=1972338` | `l3/validation.json`、`l3/report.md`、`l3-exit.json`、`l3-console.log` |
| Git 空白检查 | `git diff --check`、`git diff --cached --check` | PASS，均退出 0 | `l3/logs/git-diff-check.log`、`l3/logs/git-diff-cached-check.log` |
| 代码体积 | `tools/validate.mjs` 内部 `code-size` | PASS；`checked=2070`、`limit=20000`、无超限 | `l3/validation.json` |
| 需求包原件 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | PASS，退出 0；`PASS_PACKAGE_CHECKS_ONLY`，files 102、G 536、nonG 572、do_not_reask 123、byte_preserved_entries 38、module_G_coverage 536、old_implementation_payloads 0、zip_compared true、functional_tests_executed false | `l3/logs/package-check.log` |
| 冻结原件 | `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` 哈希核对 | PASS；469175 bytes，SHA-256 `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc` | `l3/validation.json` |
| 当前 UI 用户脚本 | `sources/Yande.re 瀑布流浏览-0.39.2.user.js` 哈希核对 | PASS；723781 bytes，SHA-256 `38f2eba1c310761f4782ef963fffa9f7e1de0dfe0f7ba917dbef24483dd4511e` | `l3/validation.json` |
| 批计划 | `node tools/verify-batch-plan.mjs` | PASS V1–V7，退出 0 | `l3/logs/verify-batch-plan.log` |
| 有效排期/矩阵结构 | `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | PASS，退出 0；有效条款 2313、来源覆盖 1187、原始 1120/1120、历史后发 19/19、最新裁决 48 行；明确非语义审核 | `l3/logs/verify-schedule.log` |
| B03 批表 | `node tools/verify-batch-table.mjs B03` | PASS，退出 0；表/计划 196/196，已实现 196 | `l3/logs/verify-batch-table-B03.log` |
| 读者索引 | `node tools/verify-readers.mjs` | PASS，退出 0；`ZERO-READER keys=2495` | `l3/logs/verify-readers.log` |
| 导出契约 | `node tools/export-contract.mjs --out .../contract.json` | PASS，退出 0；`modules=609 seq=439/30 missing=2`，缺 seq `124,125` | `l3/logs/export-contract.log`、`contract.json` |
| 其他结构门禁 | `verify-decision-ledger`、`scan-no-detail-shell`、`preflight-jxl`、`gallery-check` | 全部 PASS，退出 0 | `l3/logs/` |
| 隔离构建 | `npm test` 前的 `npm run build` | PASS，退出 0；`796 modules transformed`，`✓ built in 15.98s`；有 Sass 弃用和 chunk size 警告 | `l3/logs/build.log` |
| 全仓 Node | `npm test`（`node --test --test-concurrency=1 "tests/**/*.test.js" "tests/**/*.test.mjs"`） | **PASS，退出 0；4268 tests / 4267 pass / 0 fail / 1 skipped / 0 cancelled / 0 todo**；runner `duration_ms=1690329.9077` | `l3/logs/node-test-full.log`、`l3/validation.json` |
| 全量 Playwright | `node .../playwright test <128 specs> --reporter=json` | **FAIL，退出 1；512 项 / 510 pass / 2 fail / 0 skipped / 0 flaky**；端口 15314 | `l3/logs/playwright.log`、`l3/validation.json` |

Node 唯一跳过项：

- `504 real X cookie through encrypted storage and native worker`，日志标记 `# SKIP`；本轮未设置真实 X 凭据，未计作通过。

## 4. Playwright 失败事实

### 4.1 `dashboard/1098-danbooru-cookie-import.spec.js`

- 用例：`1098 imports Danbooru cookies from settings and the Danbooru port card`
- 失败位置：`tests/e2e/dashboard/1098-danbooru-cookie-import.spec.js:92`
- 实际错误：最终 `expect(errors).toEqual([])` 收到一条浏览器控制台错误：
  `Failed to load resource: the server responded with a status of 404 (Not Found)`。
- 业务步骤事实：导入、失效处理、端口绑定、解绑、登录、端口 Cookie 文件导入、刷新保持、解绑后重新导入等步骤均执行到最终断言之前；失败由最终控制台错误断言触发。
- Trace 定位：定向复跑的 `trace.zip` 中，404 响应为 `POST http://127.0.0.1:13896/api/perf/waterfall-ready`，状态 `404 Not Found`。
- 代码位置事实：前端请求位于 `src/web/App.vue:169`；生产组合根 `src/server/http/routes.js:183` 定义了 `/api/perf/waterfall-ready`；隔离 E2E fixture 的路由列表 `tests/e2e/fixtures/waterfall-env.js:110-148` 未注册该路由。
- 结果：该用例在正式 L3 和定向复跑中均失败，不能判为偶发。

### 4.2 `waterfall/697-column-preference.spec.js`

- 用例：`697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表`
- 失败位置：`tests/e2e/waterfall/697-column-preference.spec.js:21`
- 实际错误：`getByRole('option')` 收到 18 项，期望 16 项；多出的两项为 `与 · 全部满足`、`或 · 任一满足`。
- 代码位置事实：新增 `src/web/shell/ResolutionNode.vue:9-10` 的两个 `<option>` 出现在设置抽屉中；该用例使用未限定作用域的全局 `page.getByRole('option')` 断言列数选项。
- 结果：该用例在正式 L3 和定向复跑中均失败，属于当前新增筛选 UI 与既有全局选择器断言的实际冲突；Group 未修改测试或产品代码。

### 4.3 定向复跑

为区分偶发与稳定失败，使用独立隔离工作区再次执行两条失败 spec：

```powershell
node tools/validate.mjs e2e `
  tests/e2e/dashboard/1098-danbooru-cookie-import.spec.js `
  tests/e2e/waterfall/697-column-preference.spec.js `
  --evidence artifacts/B03/circle-y123-20261218/final-l3-gates/20261222-152421/targeted-rerun `
  --keep -- --trace=on
```

- 退出码：`1`；隔离工作区 `D:\tmp\r275-e2e-yy3teK`；隔离端口 `15371`。
- 结果：`2` 项全部 `unexpected`，`0` 通过、`0` 跳过、`0` flaky；与正式 L3 的两项失败一致。
- 证据：`targeted-rerun/validation.json`、`targeted-rerun/logs/playwright.log`、`targeted-rerun-console.log`；Trace 位于隔离工作区 `test-results` 下。

## 5. 人工待审项

由于正式 L3 在 Playwright 阶段返回 `fail`，`tools/validate.mjs` 未返回 `manual-required`，但 `validation.json` 仍登记以下人工门，均未由本轮自动脚本完成：

1. 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
2. 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行；结构 PASS 不代替业务语义验收。
3. 真实桌面快捷方式启动：新进程、运行版本、HTTP 200、首屏可阅读耗时与基本操作。
4. 真实生产只读取证：T+0、T+5、T+10、T+15 健康、建表、候选、抓取、下载、重扫、封面与逐站逐口限流。
5. 生产边界确认：本脚本不自动重启生产，不以隔离副本、脚本退出码或历史 PASS 冒充完整 L3。

## 6. 未解决、缺测与 WARNING

1. **未解决失败：** 全量 Playwright 的 `1098-danbooru-cookie-import` 和 `697-column-preference` 两个用例失败，导致 L3 自动阶段未通过。
2. **Node 跳过项：** `504 real X cookie through encrypted storage and native worker` 缺少真实凭据，未计作通过。
3. **构建 WARNING：** Sass 弃用警告和 chunk size 超过 500 kB 警告存在；构建退出码为 `0`。
4. **L3 人工门未执行：** 真实桌面四轮采样、生产只读 T+0/T+5/T+10/T+15 采样、五项最高要求和 2313 条有效矩阵逐条语义审查仍需后续人工/实机门禁。
5. **结构检查边界：** `verify-schedule` 明确为非语义审核；`export-contract` 仍报告历史 `missing seq: 124,125`，本轮未将其改写成通过。

## 7. 本轮写入与证据索引

- 本报告：`artifacts/B03/circle-y123-20261218/report-group-perf-final-l3.md`
- 证据根：`artifacts/B03/circle-y123-20261218/final-l3-gates/20261222-152421/`
- 发布候选清单：`final-l3-gates/20261222-152421/dispatch-manifest.json`、`manifest-check.log`
- 基线与输入完整性：`baseline.json`、`pre-run-input-hashes.json`、`snapshot-integrity-summary.json`、`post-run-input-integrity.json`、`root-integrity-after.json`
- 正式 L3：`l3/validation.json`、`l3/report.md`、`l3-exit.json`、`l3-console.log`、`l3/logs/`、`contract.json`
- 定向复跑：`targeted-rerun/validation.json`、`targeted-rerun/logs/`、`targeted-rerun-console.log`
- 生产边界：`production-boundary-after.json`

## 8. 下一步

1. 由主控/Astra 处理两个确定性 Playwright 失败：隔离 E2E fixture 的 `/api/perf/waterfall-ready` 路由缺口，以及列数偏好用例的全局 `option` 选择器与新分辨率筛选 UI 的冲突。
2. 失败修复并重新通过全量 Node 与全量 Playwright 后，重新执行完整 `tools/validate.mjs l3` 发布候选门禁。
3. 自动阶段通过后，再安排真实桌面快捷方式启动、四轮实机采样和人工逐条验收；当前版本未验收、未发布、未提交。
