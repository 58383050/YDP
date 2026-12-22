# R275 发布候选 L3 终局全量门禁（Group）

- 日期：2026-12-20（Asia/Shanghai）
- 席位：Group `group/group`
- 基线 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`
- 结论：**FAIL（未通过）/ 未验收 / 未发布 / 未提交**
- 结论依据：隔离构建、原件与全部结构门禁均通过；全仓 Node 有 `8` 项失败，全量 Playwright E2E 有 `20` 项失败。

## 1. 任务目标与实际范围

按主控本轮指令，在清洁隔离快照中执行发布候选 L3 指定全量门禁：

- 建立不含 `.git`、`.data`、`dist` 与完整 `artifacts` 归档副本的清洁快照，复用 `node_modules`。
- 在快照内执行隔离生产构建、全仓 Node 回归、全量 Playwright 浏览器 E2E。
- 执行原件包检查、批计划、有效排期、B05 批表、读者索引、20KB 体积扫描与 `git diff --check`。
- 将全部客观命令、退出码、通过/失败/跳过数和剩余失败项写入本报告。

本轮只读产品与测试，未修改产品代码、测试、配置或矩阵，未提交、未推送，未启动或重启生产服务，未访问或修改 `.data/r275.db`。仅新增本报告和本轮证据目录，并同步维护台账摘要。

## 2. 基线与隔离

- 初始工作树状态条目：`729`；暂存条目：`0`；基线 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`。
- 隔离快照根：`D:\tmp\r275-final-l3-gate-20261220-230848`。
- 隔离仓库：`D:\tmp\r275-final-l3-gate-20261220-230848\repo`。
- 本轮证据目录：`artifacts/B03/circle-y123-20261218/phase-final-l3-gate/20261220-230848/`。
- 快照排除项：`.git`、`.data`、`dist`、完整 `artifacts` 归档、临时目录、测试结果目录、日志、`config.json` 与 `.env*`。
- 仅复制测试和结构门禁明确依赖的最小证据输入：`artifacts/acceptance`、`artifacts/B01`、`artifacts/B02/refresh-account-uid`、`artifacts/B03/rule-table.md`、`artifacts/B03/fill.json`、三份指定 `artifacts/B03/circle-y123-20261218/` 输入、`artifacts/B05/rule-table.md`、`artifacts/B05/fill.json`、`artifacts/B05/m2-report.md`、`artifacts/B05/m5`、`artifacts/B06/rule-table.md`、`artifacts/B06/fill.json`、`artifacts/B10/fill.json`、`artifacts/B10/m3`。
- 快照输入完整性：`2979` 个文件与工作树逐文件 SHA-256 一致；缺失 `0`、额外 `0`、哈希或大小差异 `0`；`.git`、`.data`、`dist` 均不存在。
- `node_modules` 使用 Junction 复用主工作树依赖，未复制。
- 运行环境：Node `v24.21.0`、npm `11.19.0`、Python `3.10.3`、系统 Chrome `158.0.8127.108`。
- 隔离环境：清除继承的 `R275_*` 与代理环境变量；未设置 `R275_X_COOKIE_FILE`；Node 使用独立数据、临时、图库根；E2E 使用独立数据、截图、临时目录与端口 `15199`。
- Playwright 配置固定使用系统 Chrome、`reuseExistingServer=false`；运行前端口 `15199` 监听数为 `0`，运行后仍为 `0`，未复用现有服务。
- 运行后复核 `src`、`tests`、`tools` 共 `2216` 个文件，快照与主工作树哈希或存在性差异为 `0`。

## 3. 实际命令、退出码与统计

除 `git diff --check` 在主工作树执行外，其余命令均在隔离快照中执行；快照不含 `.git`，因此 `git diff --check` 只能在主工作树读取当前真实 diff。

| 检查 | 实际命令 | 执行目录 | 退出码 | 客观结果 |
| --- | --- | --- | ---: | --- |
| 隔离生产构建 | `npm.cmd run build` | 隔离快照 | **0** | Vite `792 modules transformed`，生成 `dist/web/index.html`；耗时 `16964 ms`；仅有 Sass 旧 API 弃用与 chunk 超过 500 kB 警告 |
| 全仓 Node 回归 | `node --test --test-concurrency=1 --test-timeout=120000` | 隔离快照 | **1** | `4225` tests / `4216` pass / `8` fail / `1` skipped / `0` cancelled / `0` todo；runner duration `1481723.2117 ms`，外层 `1482201 ms` |
| 全量 Playwright E2E | `node_modules\.bin\playwright.cmd test --workers=1 --reporter=line,json` | 隔离快照 | **1** | `507` 项 / `487` expected（通过）/ `20` unexpected（失败）/ `0` skipped / `0` flaky；其中 `17` failed、`3` timedOut；duration `759534.825 ms`，外层 `760503 ms` |
| 原件与包结构检查 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 隔离快照 | **0** | `PASS_PACKAGE_CHECKS_ONLY`；files `102`、G `536`、nonG `572`、do_not_reask `123`、byte_preserved_entries `38`、module_G_coverage `536`、old_implementation_payloads `0`、`functional_tests_executed=false` |
| 批计划 | `node tools/verify-batch-plan.mjs` | 隔离快照 | **0** | `PASS V1–V7`；记录 `1120`、批次 `13`、判断性归属 `64` |
| 有效排期与矩阵结构 | `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | 隔离快照 | **0** | `PASS SCHEDULE`；有效条款 `2313`、来源覆盖 `1187` 行、原始 `1120/1120`、历史后发 `19/19`、最新裁决 `48` 行；S6 为历史过渡 `SKIP`；输出明确标注“非语义审核” |
| B05 批表 | `node tools/verify-batch-table.mjs B05` | 隔离快照 | **0** | `T1–T7 PASS`；表/计划 `153/153`；已实现 `118`、不涉及 `2`、待依赖 `25`、未实现 `8` |
| 读者索引 | `node tools/verify-readers.mjs` | 隔离快照 | **0** | `PASS ZERO-READER keys=2494`；`ZERO_READER 0`、`TEST_ONLY 75` |
| 20KB 体积扫描 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -match '^\.(js\|mjs\|cjs\|jsx\|ts\|tsx\|vue\|css\|scss\|sass\|less\|html)$' -and $_.Length -gt 20000 }` | 隔离快照 | **0** | 无匹配；超限 `0` |
| 工作树空白检查 | `git diff --check` | 主工作树 | **0** | 无输出；无尾随空白或冲突标记 |
| 暂存区空白检查（补充） | `git diff --cached --check` | 主工作树 | **0** | 无输出；暂存区为空 |

## 4. 全仓 Node 剩余失败项

全仓 Node 共 `8` 项失败，逐项如下：

| # | 测试位置 | 客观失败事实 |
| ---: | --- | --- |
| 1 | `tests/integration/b03/1006-error-entry-real-chain.test.mjs:37`（断言 `:55`） | 行记录对象实际多出 `errorCount: 1`，与期望对象严格深比较不一致 |
| 2 | `tests/integration/b03/1006-error-entry-real-chain.test.mjs:75`（断言 `:97`） | 同一通知/行链路的实际对象多出 `errorCount: 1`，与期望对象严格深比较不一致 |
| 3 | `tests/integration/b03/1006-error-entry-real-chain.test.mjs:237`（断言 `:256`） | 未知类型真实失败路径的实际对象多出 `errorCount: 1`，与期望对象严格深比较不一致 |
| 4 | `tests/integration/crawl/failure-stage.test.js:202`（断言 `:168`/`:226`） | `tier：确定保存写点失败须落 failure 事件（不得 events:[]）` 断言失败 |
| 5 | `tests/unit/crawl/615-live-capacity.test.mjs:8`（断言 `:19`） | `false !== true`：当前选择快照边界断言失败 |
| 6 | `tests/unit/crawl/engine.test.js:165`（断言 `:196`） | 续跑取数序列实际为 `['u2','u1']`，期望为 `['u2','u1','u2']` |
| 7 | `tests/unit/crawl/engine.test.js:233` | 续跑次序断言失败：实际把 `cover:90`/`sim:90` 排在 `cover:11`/`cover:12` 之后，期望排在之前 |
| 8 | `tests/unit/platform/egress-whitelist.test.js:91`（断言 `:123`） | `src/web/waterfall/cover-api.js` 其余 `fetch` 数量实际 `3`，期望 `2` |

唯一跳过项：

- `tests/integration/platform/504-gallery-verification.test.mjs:7`：`504 real X cookie through encrypted storage and native worker`。本轮未设置 `R275_X_COOKIE_FILE`，未使用真实 X 凭据，未计作通过。

## 5. 全量 Playwright E2E 剩余失败项

全量 E2E 共 `507` 项，`487` 通过、`20` 失败、`0` 跳过、`0` flaky。20 项失败如下：

| # | 测试位置 | 测试名称 | 客观失败事实 |
| ---: | --- | --- | --- |
| 1 | `tests/e2e/account-buttons-interaction.spec.js:54` | 裁定三 界面操作零出网、只读本地记录 | 30 秒超时（`locator.hover`） |
| 2 | `tests/e2e/account-buttons-interaction.spec.js:269` | 184 菜单点击外部关闭：不跳转、不改账号状态、不误发写请求 | `account-menu` 期望数量 `0`，实际 `1` |
| 3 | `tests/e2e/account-buttons-interaction.spec.js:295` | 184 真实鼠标悬停另一账号即关闭菜单，随后该账号可正常右键打开 | `account-menu` 期望数量 `0`，实际 `1` |
| 4 | `tests/e2e/account-buttons-visual.spec.js:201` | 182 紫点直径 6px 且位于按钮边框内侧、不外溢（G-CAND-190） | 纵向位置断言期望 `<= 213`，实际 `329` |
| 5 | `tests/e2e/account-buttons-visual.spec.js:270` | 184 菜单打开后不遮挡下一账号按钮的真实指针路径（第四阶段基准） | 命中目标期望 `account-button-2`，实际 `null` |
| 6 | `tests/e2e/artist-panel/1046-live-identity.spec.js:6` | 654 真实身份事件同步其他画师，独占查看只加载一次目标瀑布流 | `loads` 数组深比较失败，diff 显示实际侧多 4 行 |
| 7 | `tests/e2e/artist-panel/654-closing-7-ux.spec.js:106` | 654 空库及已有库可导入配置目录，并从本地作品号反查画师 | `scan` 对象 `toMatchObject` 失败，diff 显示实际侧多 3 行 |
| 8 | `tests/e2e/artist-panel/selection.spec.js:137` | 654 solo loads one scoped view without a second refresh | `calls` 数组深比较失败，diff 显示实际侧多 1 行 |
| 9 | `tests/e2e/dashboard/277-grill-reopen.spec.js:4` | 277 D008 关闭重开仪表盘后恢复第二页展开内容与右栏位置 | 右栏 `scrollTop` 期望 `650`，实际 `580` |
| 10 | `tests/e2e/dashboard/results-kpi.spec.js:224` | 452/453/454/455 仅一圈共享外边框、内部 1px 低对比线、外角沿用卡片圆角、外框略明显 | 圆角期望 `6px`，实际 `10px` |
| 11 | `tests/e2e/dashboard/task-scroll.spec.js:132` | 274/E09 仅浏览左栏、未选任务：恢复一次性结束，后续刷新不把位置拉回旧值 | 30 秒超时（`locator.click`） |
| 12 | `tests/e2e/review-workbench-failure.spec.js:49` | 485/492 坏响应反馈（UI）：服务端已提交但响应无法解析 → 结果未知需核对，提供刷新核对入口 | 状态文本期望包含“已解决”，实际为“待核” |
| 13 | `tests/e2e/review-workbench-list.spec.js:23` | 493 工作台功能清单：列表/计数/筛选/备注保存/结论即存/撤销/不可撤销真实反馈 | 未找到 `review-item-feedback`，无法匹配“备注已保存” |
| 14 | `tests/e2e/settings/515-priority-save.spec.js:3` | 515 draft survives guarded exit, a real failure rolls back all groups, and retry saves once | 30 秒超时，`locator.press` 报目标页面/上下文/浏览器已关闭 |
| 15 | `tests/e2e/settings/84-preference-refresh.spec.js:26` | 84 应用后主题、抽屉字段、键位、图库与已打开过的来源优先级就地刷新 | 未找到 `preference-preview` 元素 |
| 16 | `tests/e2e/settings/84-preference-refresh.spec.js:75` | 84 刷新只触及已应用项：未保存的抽屉字段与来源优先级草稿保留 | 未找到 `preference-preview` 元素 |
| 17 | `tests/e2e/shell/654-r13-topbar.spec.js:4` | 654/669/672 R-13 顶栏随画师勾选变更，搜索侧栏不改选中画师 | 顶栏首个按钮可访问名期望“画师列表”，实际“杂图反查” |
| 18 | `tests/e2e/shell/topbar.spec.js:20` | 108/110/458/993/995 单条顶栏：左信息区＋右侧恰七项且全序固定 | `topbar-actions` 按钮期望 `7`，实际 `8` |
| 19 | `tests/e2e/shell/topbar.spec.js:45` | 456 下载与仪表盘相邻（中间无其他项），且各自独立可点 | `topbar-actions` 按钮期望 `7`，实际 `8` |
| 20 | `tests/e2e/shell/topbar.spec.js:125` | 457/459/460/462 窄屏七项单行、仅快捷区横滚、边缘渐隐、滑动吸附、重进回首位 | `topbar-actions` 按钮期望 `7`，实际 `8` |

## 6. 通过项与补充事实

- 隔离生产构建：通过，退出码 `0`，`792` modules，`dist/web/index.html` 存在。
- 原件包检查：通过，退出码 `0`，仅包结构检查；`functional_tests_executed=false`。
- 批计划、有效排期结构、B05 批表、读者索引：全部通过，退出码 `0`。
- 有效排期输出明确说明“候选模式 + 有效矩阵结构校验通过，非语义审核”；该结果不替代逐条语义验收。
- 20KB 扫描：超限 `0`。
- `git diff --check` 与补充 `git diff --cached --check`：均退出 `0`。

## 7. 未解决、缺测与 WARNING

- **剩余失败**：全仓 Node `8` 项失败；全量 E2E `20` 项失败（`17` failed、`3` timedOut）。
- **未计通过**：Node 唯一跳过项为 `504 real X cookie through encrypted storage and native worker`，原因是本轮未设置 `R275_X_COOKIE_FILE`；不计作通过。
- **覆盖缺口**：当前工作树仍不存在 `tests/e2e/phase4/phase4-tag-badge-layer.spec.js`；Playwright 不会发现不存在的 spec，本报告未将其计作通过。
- **构建 WARNING**：Sass 旧 JS API 弃用警告与 chunk 超过 500 kB 警告存在，但构建退出码为 `0`。
- **边界**：本轮按指定命令执行，未另启真实桌面启动与 T+0/T+5/T+10/T+15 实机采样，未执行有效矩阵逐条语义审核，未进行生产部署、提交或推送。即使结构门禁通过，也不能替代 Node、E2E 和业务验收通过。

## 8. 证据路径

- 报告：`artifacts/B03/circle-y123-20261218/report-group-final-l3-gate.md`
- 证据目录：`artifacts/B03/circle-y123-20261218/phase-final-l3-gate/20261220-230848/`
- 快照与完整性：`snapshot-root.txt`、`snapshot-verification.json`、`baseline-head.txt`、`baseline-status.txt`
- 隔离构建：`build-result.json`、`build.combined.log`
- 全仓 Node：`node-full-result.json`、`node-full.stdout.log`、`node-full.stderr.log`、`node-env.json`、`node-failures.json`
- 全量 E2E：`e2e-result.json`、`e2e-results.json`、`e2e.stdout.log`、`e2e.stderr.log`、`e2e-env.json`、`e2e-failures.json`
- 原件与结构门禁：`structure-gates-result.json` 及 `structure-*.stdout.log`、`structure-*.stderr.log`

## 9. 下一步

主控按既有流程将本报告中的 `8` 项 Node 失败和 `20` 项 E2E 失败交 Astra 分类、定位与整改；本轮 Group 不代替 Astra 做根因结论。修复后需重新建立清洁隔离快照，重跑隔离构建、全仓 Node、全量 E2E、原件与结构门禁、20KB 扫描和 `git diff --check`。当前结果不得登记为通过、已验收、已发布或已提交。
