# R275 发布候选 L3 终局全量门禁 r2（Group）

- 日期：2026-12-21（Asia/Shanghai）
- 席位：Group `group/group`
- 基线 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`
- 结论：**FAIL（未通过）/ 未验收 / 未发布 / 未提交**
- 结论依据：隔离构建、原件与全部结构门禁均通过；全仓 Node 仍有 `3` 项失败，全量 Playwright E2E 在加载阶段因测试文件语法错误退出，未执行任何用例。

## 1. 任务目标与实际范围

按本轮指令，在清洁隔离快照中执行发布候选 L3 指定门禁：

- 建立不含 `.git`、`.data`、`dist` 与完整 `artifacts` 归档副本的清洁快照，复用 `node_modules`。
- 执行隔离生产构建、全仓 Node 回归与全量 Playwright 浏览器 E2E。
- 执行原件包检查、批计划、有效排期、B05 批表、读者索引、20KB 体积扫描与 `git diff --check`。
- 将全部客观命令、退出码、通过/失败/跳过数和剩余失败项写入本报告。

本轮只读产品与测试，未修改产品代码、测试、配置或矩阵，未提交、未推送，未启动或重启生产服务，未访问或修改 `.data/r275.db`。仅新增本报告、本轮证据目录并同步维护台账摘要。

## 2. 基线与隔离快照

- 初始工作树状态条目：`744`；暂存条目：`0`；基线 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`。
- 隔离快照根：`D:\tmp\r275-final-l3-gate-r2-20261221-002524`。
- 隔离仓库：`D:\tmp\r275-final-l3-gate-r2-20261221-002524\repo`。
- 本轮证据目录：`artifacts/B03/circle-y123-20261218/phase-final-l3-gate-r2/20261221-002524/`。
- 初始快照输入：`2978` 个文件，与工作树逐文件 SHA-256 一致；缺失 `0`、额外 `0`、哈希或大小差异 `0`。
- 初始快照不含 `.git`、`.data`、`dist`；`node_modules` 使用 Junction 复用主工作树依赖。
- Node 首跑发现测试明确依赖的 `3` 份只读历史派单输入未被初版快照带入。补齐后正式输入为 `2981` 个文件，缺失 `0`、额外 `0`、哈希或大小差异 `0`；补齐项记录在 `snapshot-correction.json`。
- 构建与测试运行产生的预期输出共 `4` 个：`dist/web` 下 `3` 个构建文件及 `test-results/.last-run.json`；均与输入完整性核验分开记录。
- 运行后复核主工作树与快照的 `src`、`tests`、`tools` 共 `2216` 个文件，缺失 `0`、额外 `0`、哈希或大小差异 `0`。
- 运行环境：Node `v24.21.0`、npm `11.19.0`、Python `3.10.3`、系统 Chrome `158.0.8127.108`。
- 隔离环境：清除继承的 `R275_*` 与代理环境变量；未设置 `R275_X_COOKIE_FILE`；Node 与 E2E 均使用独立数据、临时、截图和构建目录。
- E2E 固定使用系统 Chrome、`reuseExistingServer=false`、端口 `15199`；运行前监听数为 `0`，运行后监听数为 `0`，未复用现有服务。

## 3. 实际命令、退出码与统计

除 `git diff --check` 在主工作树执行外，其余门禁均在隔离快照中执行；快照不含 `.git`。

| 检查 | 实际命令 | 执行目录 | 退出码 | 客观结果 |
| --- | --- | --- | ---: | --- |
| 隔离生产构建 | `npm.cmd run build` | 隔离快照 | **0** | Vite `792 modules transformed`；生成 `dist/web/index.html`；耗时 `21106 ms`；存在 Sass 旧 API 弃用与 chunk 超过 500 kB 警告 |
| 全仓 Node 回归（正式） | `node --test --test-concurrency=1 --test-timeout=120000` | 隔离快照 | **1** | `4225` tests / `4221` pass / `3` fail / `0` cancelled / `1` skipped / `0` todo；runner duration `1536808.0704 ms`，外层 `1536967 ms` |
| 全量 Playwright E2E | `node_modules\.bin\playwright.cmd test --workers=1 --reporter=line,json` | 隔离快照 | **1** | 加载阶段 `1` 个错误；`0` expected / `0` unexpected / `0` skipped / `0` flaky，未执行任何用例；外层 `9850 ms`，JSON duration `8847.443 ms` |
| 语法复核（补充） | `node --check tests/e2e/settings/515-priority-save.spec.js` | 主工作树 | **1** | `SyntaxError: Unexpected identifier 'ntest'`，首行含字面量 `` `r`n `` |
| 原件与包结构检查 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 隔离快照 | **0** | `PASS_PACKAGE_CHECKS_ONLY`；files `102`、G `536`、nonG `572`、do_not_reask `123`、byte_preserved_entries `38`、module_G_coverage `536`、old_implementation_payloads `0`、`functional_tests_executed=false` |
| 批计划 | `node tools/verify-batch-plan.mjs` | 隔离快照 | **0** | `PASS V1–V7`；记录 `1120`、批次 `13`、判断性归属 `64` |
| 有效排期与矩阵结构 | `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | 隔离快照 | **0** | `PASS SCHEDULE`；有效条款 `2313`、来源覆盖 `1187` 行、原始 `1120/1120`、历史后发 `19/19`、最新裁决 `48` 行；S6 为历史过渡 `SKIP`；明确标注“非语义审核” |
| B05 批表 | `node tools/verify-batch-table.mjs B05` | 隔离快照 | **0** | `T1–T7 PASS`；表/计划 `153/153`；已实现 `118`、不涉及 `2`、待依赖 `25`、未实现 `8` |
| 读者索引 | `node tools/verify-readers.mjs` | 隔离快照 | **0** | `PASS ZERO-READER keys=2494` |
| 20KB 体积扫描 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -match '^\.(js\|mjs\|cjs\|jsx\|ts\|tsx\|vue\|css\|scss\|sass\|less\|html)$' -and $_.Length -gt 20000 }` | 隔离快照 | **0** | 无匹配；超限 `0` |
| 工作树空白检查 | `git diff --check` | 主工作树 | **0** | 无输出 |
| 暂存区空白检查（补充） | `git diff --cached --check` | 主工作树 | **0** | 无输出 |

### 3.1 快照补齐前的首次 Node 运行

首次全仓 Node 在未补齐上述 `3` 份历史派单输入的快照上运行，退出码 `1`，统计为 `4225` tests / `4217` pass / `6` fail / `1` cancelled / `1` skipped。其中 `4` 项失败直接来自缺少历史派单输入，不能作为产品结论；`1` 项 `120s` 超时随后在同一修正快照中单独复跑：

```text
node --test --test-timeout=120000 tests/integration/identity/25-folder-discovery.test.mjs
```

该定向命令退出码 `0`，`22` tests / `22` pass / `0` fail / `0` skipped，耗时 `10426 ms`。随后正式全仓重跑结果以第 3 节“全仓 Node 回归（正式）”为准。

## 4. 全仓 Node 剩余失败项

正式全仓 Node 共 `3` 项失败：

| # | 测试位置 | 测试名称 | 客观失败事实 |
| ---: | --- | --- | --- |
| 1 | `tests/integration/artist-panel/461-verified-home-link.test.mjs:177`（断言 `:180`） | `5/8 SourceButtons 正常按钮渲染已核实主页 href；悬停/按下/无持续选中仍在同一模板` | 模板未匹配 `/@mouseenter="hoverId = item\.id"/`；实际事件绑定为 `@mouseenter="onAccountEnter(item)"` |
| 2 | `tests/unit/b05/461-source-button-states.test.mjs:19`（断言 `:25`） | `461 正常按钮 hover 只改背景：不打开主页、不改尺寸/位置/边框` | 同一模板断言失败：期望内联 `hoverId = item.id`，实际使用 `onAccountEnter(item)` |
| 3 | `tests/integration/crawl/phase6-live-boundary-fanout.test.mjs:87`（断言 `:97`） | `phase6 live 真实边界不得为每个作品重扫全部排队任务（红态）` | `queuedScans=48`，超过 `<=2`；实测 `queuedRows=81744`、`accountCalls=81746`、`progressReads=83447` |

唯一跳过项：

- `tests/integration/platform/504-gallery-verification.test.mjs:7`：`504 real X cookie through encrypted storage and native worker`。本轮未设置 `R275_X_COOKIE_FILE`，未使用真实 X 凭据，不计作通过。

## 5. 全量 Playwright E2E 加载错误

Playwright 报告 `suites=0`、`errors=1`、`expected=0`、`unexpected=0`、`skipped=0`、`flaky=0`，未执行任何用例。

错误位置：

- `tests/e2e/settings/515-priority-save.spec.js:1:57`
- 错误：`SyntaxError: ... Missing semicolon`
- 实际首行在导入分号后出现字面量 `` `r`n ``，随后紧接 `test(...)`；文件内后续位置也存在同类字面量。
- 主工作树与隔离快照中的该文件 SHA-256 相同，排除了快照复制损坏；`node --check` 独立复现退出码 `1`。

由于套件在测试发现/加载阶段终止，本轮未重新得到此前 `20` 项 E2E 失败是否修复的实测结论，不得把“未执行”记为通过。

## 6. 通过项与边界

- 隔离生产构建通过，退出码 `0`，`792` modules，`dist/web/index.html` 存在。
- 原件包检查、批计划、有效排期结构、B05 批表、读者索引全部退出 `0`。
- 有效排期结果明确为结构校验，非语义审核，不替代逐条业务验收。
- 20KB 扫描超限 `0`。
- `git diff --check` 与补充 `git diff --cached --check` 均退出 `0`。
- 本轮未另启真实桌面启动与 T+0/T+5/T+10/T+15 实机采样，未执行有效矩阵逐条语义审核，未进行生产部署、提交或推送。

## 7. 未解决、缺测与 WARNING

- **剩余失败**：全仓 Node `3` 项失败。
- **E2E 阻塞**：测试文件加载语法错误导致全量 E2E 未执行，`0` 项计作通过。
- **未计通过**：Node 唯一跳过项为真实 X cookie 用例，原因是未设置 `R275_X_COOKIE_FILE`。
- **构建 WARNING**：Sass 旧 JS API 弃用与 chunk 超过 500 kB 警告存在，但构建退出码为 `0`。
- **快照修正**：初版快照漏带 `3` 份测试依赖的历史派单输入，已补齐并复核；正式 Node 结果为补齐后的重跑结果。

## 8. 证据路径

- 报告：`artifacts/B03/circle-y123-20261218/report-group-final-l3-gate-r2.md`
- 证据目录：`artifacts/B03/circle-y123-20261218/phase-final-l3-gate-r2/20261221-002524/`
- 快照与完整性：`snapshot-root.txt`、`snapshot-verification.json`、`snapshot-correction.json`、`post-run-integrity.json`、`baseline-head.txt`、`baseline-status.txt`
- 隔离构建：`build-result.json`、`build.stdout.log`、`build.stderr.log`
- 全仓 Node：`node-full-r2-result.json`、`node-full-r2.stdout.log`、`node-full-r2.stderr.log`、`node-full-r2-env.json`、`node-target-25-result.json`
- 全量 E2E：`e2e-result.json`、`e2e-results.json`、`e2e.stdout.log`、`e2e.stderr.log`、`e2e-env.json`
- 原件与结构门禁：`structure-gates-result.json` 及 `structure-*.stdout.log`、`structure-*.stderr.log`

## 9. 下一步

主控按既有流程处理当前 `3` 项 Node 失败与 E2E 加载语法错误，交 Astra 分类、定位与整改；Group 不代替 Astra 做根因结论。修复后须重新建立清洁隔离快照，重跑隔离构建、全仓 Node、全量 E2E、原件与结构门禁、20KB 扫描和 `git diff --check`。当前结果不得登记为通过、已验收、已发布或已提交。
