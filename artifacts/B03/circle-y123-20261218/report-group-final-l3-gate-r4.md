# R275 发布候选 L3 终局全量门禁 r4（Group）

- 日期：2026-12-21（Asia/Shanghai）
- 席位：Group `group/group`
- 基线 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`
- 结论：**FAIL（未通过）/ 未验收 / 未发布 / 未提交**
- 结论依据：隔离构建、全仓 Node、原件包与全部结构门禁通过；全量 Playwright E2E 有 `2` 项失败，发布候选 L3 不能登记为通过。

## 1. 任务目标与实际范围

按本轮指令，在清洁隔离快照中执行发布候选 L3 指定门禁：

- 建立不含 `.git`、`.data`、`dist` 与完整 `artifacts` 归档副本的清洁快照，复用 `node_modules`。
- 在快照中执行隔离生产构建、全仓 Node 回归和全量 Playwright 浏览器 E2E。
- 执行原件包检查、批计划、有效排期、B05 批表、读者索引、20KB 体积扫描和 `git diff --check`。
- 将全部客观命令、退出码、通过/失败/跳过数及剩余失败项写入本报告。

本轮只读产品与测试，未修改产品代码、测试、配置或矩阵；未提交、未推送，未启动或重启生产服务，未修改 `.data/r275.db`。仅新增本轮证据目录与本报告，并按台账要求同步摘要。

## 2. 基线与隔离快照

- 创建本轮证据前的初始工作树条目：`753`；暂存条目：`0`；基线 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`。
- 隔离快照根：`D:\tmp\r275-final-l3-gate-r4-20261221-041010`。
- 隔离仓库：`D:\tmp\r275-final-l3-gate-r4-20261221-041010\repo`。
- 本轮证据目录：`artifacts/B03/circle-y123-20261218/phase-final-l3-gate-r4/20261221-041010/`。
- 初始快照输入：`2984` 个文件（`2373` 个非 `artifacts` 输入 + `611` 个白名单测试夹具），与工作树逐文件 SHA-256 一致；缺失 `0`、额外 `0`、哈希或大小差异 `0`。
- 快照不含 `.git`、`.data`、`dist` 输入和完整 `artifacts` 归档；`artifacts` 顶层仅保留 `7` 个白名单入口；`node_modules` 使用 Junction 复用主工作树依赖。
- 运行后非运行时输入复核：`2373` 个文件，与工作树逐文件 SHA-256 一致；缺失 `0`、差异 `0`、非运行时额外文件 `0`；未发现 `.git`、`.data`、`config.json` 或 `.env*`。
- 运行时输出计数：`dist` `3` 个、`test-results` `1367` 个、`artifacts` `616` 个；这些输出均位于隔离快照，不计作输入一致性通过。
- 运行环境：Node `v24.21.0`、npm `11.19.0`、Python `3.10.3`、系统 Chrome `158.0.8127.108`。
- 隔离环境：清除继承的 `R275_*` 与代理环境变量；未设置 `R275_X_COOKIE_FILE`；Node 与 E2E 均使用独立数据、临时、截图和构建目录。
- E2E 固定使用系统 Chrome（`channel: 'chrome'`）、`reuseExistingServer=false`、端口 `15199`；运行前监听数 `0`，运行后监听数 `0`，未复用现有服务。
- 生产数据库 `.data/r275.db` 最后写入时间仍为 `2026-12-20 10:16:58`。

### 2.1 执行控制与无效预跑

隔离构建的首次包装调用因 PowerShell 将 Sass stderr 弃用警告转为 `NativeCommandError` 而中止，未形成有效退出码；该次原始输出保留为 `invalid-wrapper-build.stdout.log` 与 `invalid-wrapper-build.stderr.log`，不计入正式结果。随后在隔离快照中以正确退出码采集方式重跑 `npm.cmd run build`，正式结果退出码为 `0`。本轮未在主工作树执行构建或测试。

## 3. 实际命令、退出码与统计

除 `git diff --check` 与补充的暂存区检查在主工作树执行外，其余命令均在隔离快照中执行；快照不含 `.git`。

| 检查 | 实际命令 | 执行目录 | 退出码 | 客观结果 |
| --- | --- | --- | ---: | --- |
| 隔离生产构建 | `npm.cmd run build` | 隔离快照 | **0** | Vite `792 modules transformed`；生成 `dist/web/index.html`；外层 `17735 ms`；存在 Sass 旧 API/`@import` 弃用与 chunk 超过 500 kB 警告 |
| 全仓 Node 回归 | `node --test --test-concurrency=1 --test-timeout=120000` | 隔离快照 | **0** | `4225` tests / `4224` pass / `0` fail / `0` cancelled / `1` skipped / `0` todo；runner duration `1474289.8641 ms`，外层 `1474416 ms` |
| 全量 Playwright E2E | `node_modules\.bin\playwright.cmd test --workers=1 --reporter=line,json` | 隔离快照 | **1** | `507` 项 / `505` pass / `2` fail / `0` skipped / `0` flaky；runner duration `571855.801 ms`，外层 `572641 ms`；端口 `15199` 运行后监听 `0` |
| 原件与包结构检查 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 隔离快照 | **0** | `PASS_PACKAGE_CHECKS_ONLY`；files `102`、G `536`、nonG `572`、do_not_reask `123`、byte_preserved_entries `38`、module_G_coverage `536`、old_implementation_payloads `0`、zip_compared `true`、functional_tests_executed `false` |
| 批计划 | `node tools/verify-batch-plan.mjs` | 隔离快照 | **0** | `PASS V1–V7`；记录 `1120`、批次 `13`、判断性归属 `64` |
| 有效排期与矩阵结构 | `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | 隔离快照 | **0** | `PASS SCHEDULE`；有效条款 `2313`、来源覆盖 `1187` 行、原始 `1120/1120`、历史后发 `19/19`、最新裁决 `48` 行；S6 为历史过渡 `SKIP`；非语义审核 |
| B05 批表 | `node tools/verify-batch-table.mjs B05` | 隔离快照 | **0** | `T1–T7 PASS`；表/计划 `153/153`；已实现 `118`、不涉及 `2`、待依赖 `25`、未实现 `8` |
| 读者索引 | `node tools/verify-readers.mjs` | 隔离快照 | **0** | `PASS ZERO-READER keys=2494`；ZERO_READER `0`、TEST_ONLY `75`、通过 `2419` |
| 20KB 体积扫描 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -match '^\.(js\|mjs\|cjs\|jsx\|ts\|tsx\|vue\|css\|scss\|sass\|less\|html)$' -and $_.Length -gt 20000 }` | 隔离快照 | **0** | 无匹配；超限 `0` |
| 工作树空白检查 | `git diff --check` | 主工作树 | **0** | 无输出 |
| 暂存区空白检查（补充） | `git diff --cached --check` | 主工作树 | **0** | 无输出 |

### 3.1 Node 跳过项

唯一跳过项为：

- `tests/integration/platform/504-gallery-verification.test.mjs`：`504 real X cookie through encrypted storage and native worker`。本轮未设置 `R275_X_COOKIE_FILE`，未使用真实 X 凭据，不计作通过。

## 4. 全量 E2E 剩余失败项

Playwright JSON 统计为 `507` 项、`505` 通过、`2` 失败、`0` 跳过、`0` flaky。两项失败均为隔离快照内当前代码的实测结果：

| # | 测试位置 | 测试名称 | 客观失败事实 |
| ---: | --- | --- | --- |
| 1 | `tests/e2e/artist-panel/1046-live-identity.spec.js:6` | `654 真实身份事件同步其他画师，独占查看只加载一次目标瀑布流` | `failed`，耗时 `2622 ms`；请求序列断言失败：期望仅 `[["/api/waterfall","1"]]`，实际额外收到 `["/api/waterfall/refresh", null]`。 |
| 2 | `tests/e2e/artist-panel/selection.spec.js:137` | `654 solo loads one scoped view without a second refresh` | `failed`，耗时 `1030 ms`；请求序列断言失败：期望仅 `["/api/waterfall"]`，实际额外收到 `["/api/waterfall/refresh"]`。 |

与上一轮 r3 的失败清单相比，r3 的 `dashboard/task-scroll.spec.js:132` 与 `waterfall/654-selection-rebuild-top.spec.js:15` 未出现在本轮失败清单；本轮剩余失败为上述两项独占查看/刷新请求断言。以上只记录 Group 观察到的客观失败事实，不作根因结论，也不代替 Astra 的定位与整改。

## 5. 通过项与边界

- 隔离生产构建通过，退出码 `0`，`792 modules`，`dist/web/index.html` 存在。
- 全仓 Node 回归通过，退出码 `0`；`4225` 项中 `4224` 通过、`0` 失败、`1` 跳过。唯一跳过项是未设置真实 X cookie 的用例，未计作通过。
- 原件包、批计划、有效排期、B05 批表、读者索引、20KB 扫描和 `git diff --check` 全部退出 `0`。
- 有效排期结果明确为结构校验，非语义审核，不替代逐条业务验收。
- 全量 Playwright E2E 未通过，不能以构建、Node 或结构门禁通过替代 E2E 通过。
- 本轮未另启真实桌面启动与 T+0/T+5/T+10/T+15 实机采样，未执行有效矩阵逐条语义审核，未进行生产部署、提交或推送。

## 6. 未解决、缺测与 WARNING

- **剩余失败**：全量 E2E `2` 项失败（`1046-live-identity.spec.js` 与 `selection.spec.js` 的独占查看/刷新请求断言）。
- **未计通过**：Node 唯一跳过项为真实 X cookie 用例，原因是未设置 `R275_X_COOKIE_FILE`。
- **构建 WARNING**：Sass 旧 JS API 与 `@import` 弃用警告、chunk 超过 500 kB 警告存在，但正式构建退出码为 `0`。
- **包装预跑**：隔离构建首次 PowerShell 包装调用被 stderr 警告转成的 `NativeCommandError` 中止，原始日志保留为 `invalid-wrapper-build-*`；正式重跑结果以 `build-result.json` 为准。
- **L3 边界**：本报告只覆盖本轮指定的机械构建、Node、Playwright E2E 与结构门禁，不冒充真实桌面四轮采样、逐条语义验收或生产发布结论。

## 7. 证据路径

- 报告：`artifacts/B03/circle-y123-20261218/report-group-final-l3-gate-r4.md`
- 证据目录：`artifacts/B03/circle-y123-20261218/phase-final-l3-gate-r4/20261221-041010/`
- 快照与完整性：`snapshot-root.txt`、`snapshot-verification.json`、`snapshot-manifest.csv`、`post-run-integrity.json`、`post-run-manifest.csv`、`baseline-head.txt`、`baseline-status.txt`、`environment.json`、`status-comparison.json`
- 隔离构建：`build-result.json`、`build.stdout.log`、`build.stderr.log`
- 全仓 Node：`node-full-result.json`、`node-summary.json`、`node-full.stdout.log`、`node-full.stderr.log`、`node-full-env.json`
- 全量 E2E：`e2e-result.json`、`e2e-summary.json`、`e2e-results.json`、`e2e.stdout.log`、`e2e.stderr.log`、`e2e-env.json`
- 原件与结构门禁：`structure-gates-result.json` 及对应 `structure-*.stdout.log`、`structure-*.stderr.log`
- 无效包装预跑留档：`invalid-wrapper-build.stdout.log`、`invalid-wrapper-build.stderr.log`（不计入正式结果）

## 8. 下一步

主控将本轮两项 E2E 失败交 Astra 分类、定位与整改；修复后重新建立清洁隔离快照，重跑隔离构建、全仓 Node、全量 E2E、原件与结构门禁、20KB 扫描和 `git diff --check`。在 E2E 全量通过前，当前版本不得登记为 L3 通过、已验收、已发布或已提交。
