# Stage-2 终局独立审核 r1

源码基线为 `bc21cafeabb8a2169df9bcd24ad29b8035d6392b`。审核对象为当前工作副本，`src`、`tests`、`tools`、`ledger` 和 `_intake` 无工作树差异。

- 验收矩阵 SHA-256 为 `82404aac8eae0c894ac91b4e599a17b220356c3dd62f1ef736ee83aed8da5dc9`。
- 对账报告 SHA-256 为 `330e622d0f06efb9822921043c8fa60df78b85477603fe1ebc2ee15d14297ff0`。

## 全量矩阵扫描

独立扫描用 Python CSV 严格模式校验记录及原件前六列，并用 Babel AST 查找测试注册调用。对账脚本 `python -B D:/tmp/r275-stage2.py verify` 也已独立运行，退出 0。

| 范围 | 已实现 | 未实现 | 不涉及 | 总数 |
| --- | ---: | ---: | ---: | ---: |
| G-CAND | 406 | 123 | 7 | 536 |
| SUP 与 REQ | 18 | 1 | 0 | 19 |
| 合计 | 424 | 124 | 7 | 555 |

原件 536 条的顺序和前六列逐字一致。后发 ID 集合完整，555 个 ID 无重复。三种状态之外的行、空判定字段、失效源码坐标、缺失或禁用的测试注册锚点均为 0。扫描到 1,110 处 `src/` 引用和 1,156 处测试证据引用，后者含 257 个文件、830 个唯一坐标。

另用独立脚本把 19 条后发归属与 `ledger/SCHEDULE.md` §6 逐 ID 比较，并把对账报告中的 131 条「未实现／不涉及」明细与矩阵逐 ID、逐状态比较，差异均为 0。这里检查的是记录一致性与坐标可解析性。原文义务和证据的对应关系由下文逐条核实。

## 批次账与门禁

独立逐 seq 比较 B00–B12 的 `fill.json` 与 `rule-table.md`，核对四列 `loc/plan/ev/status`、ID 和归属集合，输出 `ROWS 1120 MISMATCHES 0`。各批状态分布与对账报告一致。

| 命令或检查 | 独立结果 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs Bxx` | B00–B12 全部 `PASS BATCH-TABLE`，退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1867`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 个包内文件、536 条 G，退出 0 |
| `Get-ChildItem src,tests,tools -Recurse -File` 后按钩子后缀及 `Length -gt 20000` 过滤 | 共 1,418 个文件，1,380 个受控代码文件，`CODE_COUNT=0`，最大代码文件 19,957 B |
| `node --test --test-concurrency=1 --test-reporter=tap` | 2,632 项，2,630 通过，1 失败，1 跳过，退出 1。失败为 B10 seq 532，见 F-04 |
| `node node_modules/vite/bin/vite.js build --outDir <临时目录>/web` | 退出 0。Chrome 定向复跑使用该构建和临时应用数据 |

全后缀扫描的 `ALL_COUNT=2` 来自 `src/server/pinyin-table.json`（266,981 B）和 `src/server/tag-cn.json`（388,749 B）。项目 20 KB 钩子按代码后缀判定。

## 原文义务与证据抽查

- G-CAND-01（seq 1）。对照原件的自然月递进、到期复显、找到来源或已经处理时不再提醒。生产路径为 `src/server/notifications/routes.js:27` 调用提醒服务，`src/server/notifications/snooze.js:28` 持久化，`src/web/artist-panel/SourceReminders.vue:48` 接入 UI。对应通知领域、真实接口和前端计时用例均通过。
- B12 seq 835（PF-007）。按后发 R-02 检查作品线索解析，而后以真实作者证据决定归属。调用链为 `src/server/identity/identify.js:11` → `src/server/identity/input-resolve.js:258`，使用注入的来源客户端取证。独立运行包括八类等价输入、短链跳转、挑战页、明示 UID 冲突、重复输入和人工待核。重复输入只落一份绑定，歧义及未知分支未被当成可靠归属。此 seq 在 B12 批次账中，不计入 555 行分母。
- SUP-01、SUP-02 与 SUP-11。核对 `ledger/DECISION_LEDGER.md` 的后发断言，按真实取消勾选后的已存在轮次完成、重新勾选后的完成轮复用、真实清零前后五类持久快照分别抽查。三个场景的 Node 集成用例通过。`src/server/similarity/round-store.js:8` 以注入数据库为状态载体，复用经导出工厂和调用契约连接。
- G-CAND-03（seq 3）。按原件抽查跨来源已核实主页定位、错误状态与不改绑义务。界面按钮和账户读面已存在，矩阵「未实现」如实保留整段工作的证据缺口。
- G-CAND-131、132（seq 124、125）。原始 V5 及其他旧源码的交接边界已被后发工程决定收紧为独立新工程和唯一授权冻结脚本。此两行适用依据为 `_intake/extracted/R275_D018/06_后发工程决定与裁决/R275_后发工程决定.md:5`，当前产品验收记「不涉及」有据。
- G-CAND-269、270、279、280（seq 256、257、265、266）。核对原件的访谈阶段顺序、阶段预览限制、功能内容定案和早期分页规划。运行期义务由相应现行 G 行继续承载。G-CAND-266 的最终区域复检另须履行，见 F-01。

定向 Node 共 21 个文件，`node --test --test-concurrency=1 --test-reporter=tap` 退出 0，70 通过、0 失败、0 跳过。范围为 `835-*.test.mjs`、SUP-01/02/11/13 的单元与集成用例、G-CAND-01 的提醒单元和接口／界面计时用例，以及 `counters-settlement.test.js`、`611-normal-visit-tags.test.mjs`、`tests/integration/waterfall/routes.test.js`。

## Chrome 定向复跑

使用当前候选独立构建的页面、系统 Chrome、临时数据库和库目录。以 `node node_modules/@playwright/test/cli.js test --workers=1 --retries=0 --reporter=list` 运行定向用例，结果为 **10 通过、5 失败，退出 1**。SUP-13 同库重启和 S04 主题基线通过，确认对账报告中前一轮的符号链接及冻结原件缺失两项属于镜像和环境差异。

五个失败为单卡／多页 p1 定位、S04 壳负向组合用例、旋转后的卡片覆盖层及 REQ-D019-1 预览旋转。定位保留义务见 F-03。S04 壳用例的 `locator('header')` 同时匹配顶栏与扩展设置头部，报 strict mode violation。旋转覆盖层用例缺少预期的 `posts-image-wh`，预览旋转用例等待 `preview-image` 超时。此三处复跑结果支持矩阵对相应证据缺口的保留。

## 阻断项

### F-01　有效整体验收义务误判不涉及

**问题类别**为需求义务缺失或失真（`REVIEW.md` §1.1）。矩阵第 254 行 `G-CAND-266`（B04 seq 253）与对账报告第 205 行将 S04 截图差异复检记为「不涉及」。原件 `G_CURRENT_EFFECTIVE_CLEAN.json:1616` 明确把真实应用的区域逐项核查留到整体验收。B04 登记文件 `artifacts/B04/evidence/open-deferred.md:37` 至第 45 行仍规定复检前保持 `OPEN_DEFERRED`。

复核命令为 `rg -n 'G-CAND-266|OPEN_DEFERRED|复检时机' artifacts/acceptance artifacts/B04/evidence/open-deferred.md`。实际结果同时命中矩阵第 254 行「不涉及」、对账报告第 205 行，以及登记第 45 行「复检前该区域保持 OPEN_DEFERRED」。登记证据覆盖了先前的延期动作。当前证据缺在整体验收阶段的真实区域逐项对照。以原件承认的当前来源边界核对复检结果，并据证据重判该行。

### F-02　通过的用例引用了另一页面，漏掉当前义务段

**问题类别**为实际证据与需求义务不匹配（`REVIEW.md` §1.1）。矩阵第 436 行 `G-CAND-456`（B04 seq 435，`artifacts/B04/fill.json:1781` 同步）引用 `tests/e2e/dashboard/task-last-round.spec.js:17`。该用例在「抓取任务」中展开选中画师最近一轮，断言最近一轮的来源摘要及 KPI。原件 `G_CURRENT_EFFECTIVE_CLEAN.json:3881` 至第 3884 行要求独立「抓取成果」的当前整批次卡复用三项指标配置、独立计算数值，并保留卡位和布局。

`rg -n 'task-group-head-lastRound|batch-kpi-card' tests/e2e/dashboard/task-last-round.spec.js tests/e2e/dashboard/results-kpi.spec.js` 显示前一个用例从第 19 行进入最近一轮，后一个用例从第 22 行读取批次卡。矩阵另一锚点 `tests/integration/crawl/counters-settlement.test.js:273` 验证整批统计与批次 ID。当前生产连接可从 `src/server/crawl/results.js:140` 经 `src/web/dashboard/ResultsPage.vue:18` 追至 `src/web/dashboard/BatchKpiCards.vue:53`，三项文案与单位取 `src/web/dashboard/labels.js:254`。独立 Chrome 复跑中，最近一轮用例和成果页的卡序、服务端顺序消费、共享边框用例均通过。应将成果页的实际卡位断言和整批独立统计证据回指本行，再核对其余义务段是否已有对应断言。

### F-03　同一定位义务在终局矩阵及批次账的证据口径不一致

**问题类别**为保留义务缺少匹配的运行证据（`REVIEW.md` §1.1）。矩阵第 25 行 G-CAND-29（B05 seq 24）如实把 GM-114 的已下载原图定位记为「未实现」。同一正向义务被第 37、39、46、58、88 行 G-CAND-41、43、50、62、93 分别明文保留，五行均记「已实现」。原件在 `G_CURRENT_EFFECTIVE_CLEAN.json:264`、`:276`、`:318`、`:390`、`:570`。B05 GM-114 的 seq 696 又以 `artifacts/B05/fill.json:854` 的历史通过结果支持「已实现」。

当前 Chrome 串行复跑中，`tests/e2e/waterfall/waterfall.spec.js:187` 的「38 无路径复制」通过。`waterfall.spec.js:202` 的单卡定位和 `tests/e2e/waterfall/paging.spec.js:129` 的多页 p1 定位均失败。回环诊断以 `node --input-type=module -` 调用同一 `startWaterfallEnv()`、`seedWaterfall(env)`，向 `POST /api/waterfall/reveal` 发送 `{workId: workIds[0], pageKey: null}`。该用例种子返回 `404 {"error":"local_file_not_found"} spawnCalls=0`。以现有写者 `env.seed.localFile` 为同一 `artistA/100 artistA.png` 记录补上 `versionId: env.seed.versionIdOf(workId)` 后，同样请求返回 `200 {"ok":true,...} spawnCalls=1`。这与 `tests/e2e/fixtures/waterfall-env.js:251` 的种子、`src/server/waterfall/routes.js:76` 的真实端点、`src/server/waterfall/repository.js:148` 的定位裁决一致。现有 Node 端点用例在写入版本关联后断言真实路由成功，尚需与有效种子的浏览器点击证据合用。

此项阻断这些行的证据判定。复跑定位用例并统一核对所有显式保留 GM-114 的矩阵行和 seq 696。现有结果定位到至少一个用例的种子缺口，产品端点在带版本关联时已返回成功。

### F-04　统一显示偏好提前结转，当前全仓测试门禁失败

**问题类别**为有效义务缺失及证据与判定相反（`REVIEW.md` §1.1）。矩阵第 533 行 G-CAND-553、`artifacts/B10/fill.json:95` 和 `artifacts/B10/rule-table.md:25` 都宣布六项共享显示偏好已经实现。其中样本图开关属于现行规则的明示义务。当前 `src/web/shell/SettingsDrawer.vue:37` 只显示「样本图：待封面样本变体供货接入」。回填所引用的 `tests/e2e/settings/532-display-prefs.spec.js:42` 至第 44 行正好断言该提示和零个输入／按钮。服务端集成用例的枚举仅证明该键可以保存，无法证明图库会使用它。

`node --test --test-reporter=tap tests/unit/web/532-display-pref-contract.test.mjs` 实测 1 通过、1 失败，退出 1。第 8 行断言失败，实际「已实现」，预期「待依赖」。全仓串行独立复现为唯一失败。对账报告第 260 行所列的 0 失败与当前候选执行结果不一致。须按实际供货与消费者核对状态，并以同一候选重跑该用例和全仓门禁。

### F-05　成果页内线与外围对比通过复跑，矩阵仍只引用旧失败

**问题类别**为终态证据失真（`REVIEW.md` §1.1）。矩阵第 454、456 行的 G-CAND-474、476 和对账报告第 219、220 行的「未实现」依据均为同一个浏览器用例失败。现候选重新构建后，`tests/e2e/dashboard/results-kpi.spec.js:224` 的共享外框、低对比内线和外框更明显断言已通过。两个规则原文见 `G_CURRENT_EFFECTIVE_CLEAN.json:4066`、`:4086`。

同一构建上，以 Playwright Chrome 打开临时应用 `/#/dashboard` 的「抓取成果」，用现有 `installResultsRoutes(page)` 提供受控数据，切换明暗主题及 1280／420 px 宽度。四个组合的卡间距均为 0，三卡在相邻方向的边线宽度均为 `[0px,1px,1px]`，宽屏使用左边线，窄屏使用上边线。浅色时内线 RGB 为 218/218/218、外框为 196/196/196、背景为 `#e9eef6`。深色时内线为 54/54/54、外框为 74/74/74、背景为 `#252525`。对应实现见 `src/web/dashboard/BatchKpiCards.vue:80`、`:140` 至第 161 行和 `src/web/dashboard/DashboardPage.vue:78`。时间行在外框之外且无额外分隔线、无可信时间时整条隐藏的三个定向用例也通过（`results-kpi.spec.js:188`、`:204`、`:263`）。应回填当前可跑证据并核对相关保留义务，再判终态。

## 结论

本轮确认五类阻断。候选矩阵的义务切分、证据回指及终态须按 F-01 至 F-05 复核，其中 F-04 还造成当前全仓 Node 门禁失败。555 行结构与锚点扫描、13 批双载体一致性、四类校验器、代码体积和需求包离线核查均通过。

STAGE2_AUDIT_R1: FAIL
