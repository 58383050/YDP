# R275 发布候选 L3 终局全量门禁 r5（Group）

- 日期：2026-12-21（Asia/Shanghai）
- 席位：Group `group/group`
- 基线 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`
- 结论：**PASS（本轮指定机械门禁全部通过）/ 未验收发布 / 未发布 / 未提交**
- 结论依据：隔离生产构建、全仓 Node、全量 Playwright E2E、原件包、全部结构门禁、20KB 扫描与差异检查均退出 `0`；无剩余失败项。Node 唯一跳过项未计作通过。

## 1. 任务目标与实际范围

按本轮指令，在清洁隔离快照中执行发布候选 L3 指定门禁：

- 建立不含 `.git`、`.data`、`dist` 与完整 `artifacts` 归档副本的清洁快照，复用 `node_modules`。
- 在快照中执行隔离生产构建、全仓 Node 回归和全量 Playwright 浏览器 E2E。
- 执行原件包检查、批计划、有效排期、B05 批表、读者索引、20KB 体积扫描和 `git diff --check`。
- 将全部客观命令、退出码、通过/失败/跳过数及剩余事项写入本报告。

本轮只读产品与测试，未修改产品代码、测试、配置或矩阵；未提交、未推送，未启动或重启生产服务，未修改 `.data/r275.db`。仅新增本轮证据目录、本报告并同步台账摘要。

## 2. 基线与隔离快照

- 本轮基线采集时的默认工作树条目：`758`（含已创建的本轮证据目录）；含全部未跟踪文件的条目：`17995`；暂存条目：`0`；基线 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`。收尾时为 `759` 条，仅新增本报告文件，未发现其他增删。
- 正式隔离快照根：`D:\tmp\r275-final-l3-gate-r5-20261221-045404-clean2`。
- 正式隔离仓库：`D:\tmp\r275-final-l3-gate-r5-20261221-045404-clean2\repo`。
- 本轮证据目录：`artifacts/B03/circle-y123-20261218/phase-final-l3-gate-r5/20261221-045404/`。
- 初始快照输入：`2984` 个文件（`2373` 个非 `artifacts` 输入 + `611` 个白名单测试夹具），与工作树逐文件 SHA-256 一致；缺失 `0`、哈希或大小差异 `0`。
- 快照不含 `.git`、`.data`、`dist` 输入和完整 `artifacts` 归档；`artifacts` 仅按 r4 同一白名单保留测试与门禁所需输入；`node_modules` 使用 Junction 复用主工作树依赖。
- 运行后 `2373` 个非 `artifacts` 输入与初始快照及当前工作树逐文件 SHA-256 一致，缺失 `0`、差异 `0`。
- 运行后 `6` 个白名单截图夹具被 E2E 视觉用例更新（`artifacts/B10/m1/532-r1-six-columns.png`、`artifacts/B10/m2/515-draft-warning.png`、`artifacts/B10/m2/516-priorities.png`、`artifacts/B10/m2/530-narrow.png`、`artifacts/B10/m2/533-tabs.png`、`artifacts/B10/m3/502-sections.png`）；均为隔离快照内运行时输出，主工作树同名输入未变化。
- 运行后未发现 `.git`、`.data`、`config.json` 或 `.env*` 输入；端口 `15199` 运行前后监听数均为 `0`。
- 运行环境：Node `v24.21.0`、npm `11.19.0`、Python `3.10.3`、系统 Chrome `158.0.8127.108`。
- 隔离环境清除了继承的 `R275_*` 与代理变量；未设置 `R275_X_COOKIE_FILE`；Node 与 E2E 使用独立数据、临时、截图和构建目录。
- E2E 固定使用系统 Chrome（`channel: 'chrome'`）、`reuseExistingServer=false`、端口 `15199`，未复用现有服务。
- 生产数据库 `.data/r275.db` 最后写入时间保持 `2026-12-20 10:16:58.8822980 +08:00`，与运行前一致。

### 2.1 无效预跑与控制偏差

- 首次快照过滤把嵌套的 `tests/e2e/artifacts` 目录误当归档排除，得到 `2273` 个非 `artifacts` 输入而非完整 `2373` 个。该快照在任何构建或测试前废弃，改用 `...-clean2` 全新快照；留档见 `invalid-snapshot-attempt.json`。
- 首次正式构建包装命令遗漏切换工作目录，误在主工作树执行 `npm.cmd run build`，覆盖主工作树既有忽略目录 `dist`。该结果立即废弃，日志保留为 `invalid-main-cwd-build.*`，不计入正式门禁。正式构建随后在隔离快照中重新执行，退出码 `0`。该偏差未改动产品/测试源文件、未触碰 `.data/r275.db`、未启停生产服务。

## 3. 实际命令、退出码与统计

除 `git diff --check` 与补充的暂存区检查在主工作树执行外，其余命令均在隔离快照中执行；快照不含 `.git`。

| 检查 | 实际命令 | 执行目录 | 退出码 | 客观结果 |
| --- | --- | --- | ---: | --- |
| 隔离生产构建 | `npm.cmd run build` | 隔离快照 | **0** | Vite `792 modules transformed`；生成 `dist/web/index.html`；外层 `18344 ms`；存在 Sass 旧 API/`@import` 弃用与 chunk 超过 500 kB 警告 |
| 全仓 Node 回归 | `node --test --test-concurrency=1 --test-timeout=120000` | 隔离快照 | **0** | `4225` tests / `4224` pass / `0` fail / `0` cancelled / `1` skipped / `0` todo；runner duration `1486276.3237 ms`，外层 `1486429 ms` |
| 全量 Playwright E2E | `node_modules\.bin\playwright.cmd test --workers=1 --reporter=line,json` | 隔离快照 | **0** | `507` 项 / `507` pass / `0` fail / `0` skipped / `0` flaky；runner duration `575690.307 ms`，外层 `576442 ms`；端口 `15199` 运行后监听 `0` |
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

### 3.2 全量 E2E

Playwright JSON 统计为 `507` 项、`507` 通过、`0` 失败、`0` 跳过、`0` flaky，退出码 `0`。r4 剩余的两项失败用例均已在本轮全量套件中实际通过：

- `tests/e2e/artist-panel/1046-live-identity.spec.js`
- `tests/e2e/artist-panel/selection.spec.js`

本轮没有 E2E 失败或跳过项。

## 4. 通过项、边界与剩余事项

- 隔离生产构建通过，退出码 `0`，`792 modules`，`dist/web/index.html` 存在。
- 全仓 Node 回归通过，退出码 `0`；`4225` 项中 `4224` 通过、`0` 失败、`1` 跳过。唯一跳过项是未设置真实 X cookie 的用例，未计作通过。
- 全量 Playwright 浏览器 E2E 通过，退出码 `0`；`507/507` 通过，无失败、无跳过、无 flaky。
- 原件包、批计划、有效排期、B05 批表、读者索引、20KB 扫描、`git diff --check` 与暂存区检查全部退出 `0`。
- 有效排期结果明确为结构校验，非语义审核，不替代逐条业务验收。
- 本轮无剩余测试失败项。
- 未计通过：Node 唯一跳过项为真实 X cookie 用例，原因是未设置 `R275_X_COOKIE_FILE`。
- 构建 WARNING：Sass 旧 JS API 与 `@import` 弃用警告、chunk 超过 500 kB 警告存在，但正式构建退出码为 `0`。
- 过程 WARNING：存在上述废弃快照过滤预跑与主工作树无效构建预跑，均未计入正式结果；正式结果全部来自隔离快照。
- L3 边界：本报告只覆盖本轮指定的机械构建、Node、Playwright E2E 与结构门禁，不冒充真实桌面启动/T+0、T+5、T+10、T+15 实机采样、有效矩阵逐条语义验收或生产发布结论。

## 5. 证据路径

- 报告：`artifacts/B03/circle-y123-20261218/report-group-final-l3-gate-r5.md`
- 证据目录：`artifacts/B03/circle-y123-20261218/phase-final-l3-gate-r5/20261221-045404/`
- 基线与环境：`baseline-head.txt`、`baseline-status.txt`、`baseline-status-default.txt`、`baseline-context.json`、`final-status.txt`、`status-comparison.json`、`environment.json`
- 快照与完整性：`snapshot-root.txt`、`snapshot-verification.json`、`snapshot-manifest.csv`、`post-run-integrity.json`、`post-run-manifest.csv`、`post-run-artifact-changes.json`
- 隔离构建：`build-result.json`、`build.stdout.log`、`build.stderr.log`
- 全仓 Node：`node-full-result.json`、`node-summary.json`、`node-full.stdout.log`、`node-full.stderr.log`、`node-full-env.json`
- 全量 E2E：`e2e-result.json`、`e2e-summary.json`、`e2e-results.json`、`e2e.stdout.log`、`e2e.stderr.log`、`e2e-env.json`
- 原件与结构门禁：`structure-gates-result.json` 及对应 `structure-*.stdout.log`、`structure-*.stderr.log`
- 工作树差异检查：`git-checks-result.json`、`git-*.stdout.log`、`git-*.stderr.log`
- 无效预跑留档：`invalid-snapshot-attempt.json`、`invalid-main-cwd-build.stdout.log`、`invalid-main-cwd-build.stderr.log`、`invalid-main-cwd-build-result.json`（均不计入正式结果）

## 6. 下一步

主控可据本轮客观结果推进发布候选收口与后续真实桌面/逐条语义验收安排。本报告不替代发布审批；当前仍未提交、未推送、未发布。
