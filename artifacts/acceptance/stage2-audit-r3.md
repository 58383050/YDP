# Stage-2 终局独立审核 r3

## 审核范围与候选

比较 r2 报告、当前终局矩阵与对账报告，并核对 B03、B04、B05、B06 的批次账。复核 F-03、F-05、本轮改动及直接消费方。源码基线为 `bc21cafeabb8a2169df9bcd24ad29b8035d6392b`。`git diff --name-only` 与未跟踪文件检查确认 `src/`、`tests/`、`tools/`、`ledger/`、`_intake/`、`sources/` 在该基线上的工作副本无差异。

| 审核输入 | SHA-256 |
| --- | --- |
| r2 报告 | `97a05bee5404ef23de1f2531902b0800d53783c8165f2c07c755199765733de8` |
| 终局矩阵 | `6a616fe6c0302328a4d0a7a9431f4ec87ece727f78a7fdaed8219f09092eec6a` |
| 对账报告 | `4c351620afbe7c14b1b653314666f7a5a5c8cb5b8258f021892b7e4e15e9940b` |
| B03 `fill.json` | `c29e858a8e48a95818dd9205abf12b05f23bb4a6eec68b632e0b67d1772a30dc` |
| B03 `rule-table.md` | `379dffde6b2becafe5624597fc9947c835b7c6df809b38c765f557b0fde9a40d` |
| B04 `fill.json` | `116a3c552ccf1bc899e449ad68d0ff03148a6feb4cefafd7891a623d2f068262` |
| B04 `rule-table.md` | `ea271e16cd9ebd001ddb8ba47b12f4585ac34a924273492f7b56c7685f3c1f7b` |
| B05 `fill.json` | `4295034c5c0ea052918423933498fa53698f212845e3db9489e9cf5e933a55ed` |
| B05 `rule-table.md` | `67ca427dad01e9fb96414d292431ec48f2fcb40d41373b07b80c3ee615dba243` |
| B06 `fill.json` | `2bd67afa203d94f5e47af0ddf535d22cc5f27c3293f9b1cf8a60b23011cc2dea` |
| B06 `rule-table.md` | `9439187db31def889651ed2e8fafef902e5eeb22a4bbf37e2bac147dffdfdcc5` |

## F-03　GM-114 保留义务

**关闭账目阻断。** GM-114 原件 `GM_F07.json:1` 第 7 条要求卡片提供定位已下载原始文件的操作。G-CAND-29、41、43、50、62、93 分别在 `G_CURRENT_EFFECTIVE_CLEAN.json:189,261,273,315,387,567` 保留该义务。现行各账均按这一义务仍缺完整浏览器证据登记。

| 规则 | 矩阵行／状态 | 批次 `fill.json`／`rule-table.md` | 批次状态及落点 |
| --- | --- | --- | --- |
| G-CAND-29 | 25／未实现 | B05 seq 24，第 93／24 行 | 未实现，端点集成通过，浏览器定位失败 |
| G-CAND-41 | 37／未实现 | B05 seq 36，第 114／27 行 | 未实现，无外部打开入口与内置预览已取证，定位缺口指向本批 seq 696 |
| G-CAND-43 | 39／未实现 | B05 seq 38，第 121／28 行 | 未实现，无路径复制已取证，定位缺口指向本批 seq 696 |
| G-CAND-50 | 46／未实现 | B03 seq 45，第 43／17 行 | 待依赖，`depends=["B05"]`，已验侧栏根目录入口缺席，定位指向 B05 seq 696 |
| G-CAND-62 | 58／未实现 | B05 seq 57，第 170／35 行 | 未实现，内置预览与无图像复制已取证，定位缺口指向本批 seq 696 |
| G-CAND-93 | 88／未实现 | B06 seq 87，第 81／23 行 | 待依赖，`depends=["B05"]`，壁纸整理目录复制入口缺席有守卫，定位指向 B05 seq 696 |

承载行 B05 seq 696（`fill.json:850`、`rule-table.md:121`）仍为「未实现」。`stage2-reconcile-report.md:133` 的跨批归属和第 145、148–150、152、157 行明细与账目相符。B03、B06 已核本批禁止项，并按 `ledger/BATCH_PLAN.md` §6.1 登记跨批依赖。终局矩阵使用三态，完整义务缺证据时记「未实现」。

独立 Chrome 复跑中，侧栏禁止入口、内置预览、无外部打开程序、无路径复制与无图像复制五例通过。单卡和多页 p1 的定位用例仍在 `waterfall.spec.js:209`、`paging.spec.js:152` 得到 `Expected: 1 / Received: 0`。使用 `node --input-type=module -` 以 `startWaterfallEnv()` 和 `seedWaterfall(env)` 播种临时库，再对同一 `workId` 发送 `POST /api/waterfall/reveal`。原种子得到 `404 local_file_not_found / spawnCalls=0`，经 `env.seed.localFile` 关联 `env.seed.versionIdOf(workId)` 后得到 `200 ok=true / spawnCalls=1 / explorerSelectionMatches=true`，探针退出 0。定位端点集成用例 `tests/integration/waterfall/routes.test.js:35` 同轮通过。这样核实了保留义务的证据边界和跨批登记。

## F-05　B04 seq 453、455 运行证据

**关闭 r2 的测试锚点阻断。** B04 seq 453、455 的 `ev` 在 `fill.json:1911,1925` 和 `rule-table.md:280,282` 均指向 `tests/e2e/dashboard/results-kpi.spec.js:224`，与终局矩阵第 454、456 行及对账报告第 134 行一致。用 `rg -n '452/453/454/455|窗口时长不得被拉长' tests/e2e/dashboard/results-kpi.spec.js` 对照，`:224` 是组合边框用例注册，`:177` 是高亮时长断言。

新建 Playwright 转换缓存复跑确认，`:224` 的用例实际通过。其断言读取共享外框、卡片内线、圆角及色阶，`:254–260` 对应 seq 453 的 1px 内线和 seq 455 的外框对比。辅助行用例 `:263` 同轮通过。

**W-01，存量实现坐标漂移。** 同两行的 `loc` 仍有旧坐标，`artifacts/B04/fill.json:1909,1923` 分别指到 `BatchKpiCards.vue:127–130` 的计时器清理和 `:116–120` 的尺寸监听。现行样式落在 `BatchKpiCards.vue:151–161`，外框主题取值在 `:82`、样式消费在 `:140–145`。仅在内存中将这两处测试锚点由 224 还原为 177，B04 两份账目的 SHA-256 即与 r2 报告完全一致。矩阵和本轮修正的测试证据均可定位。按 `REVIEW.md` §4.2，`loc` 漂移记为存量观察，r2 的测试证据同步项闭合。

## 555 行矩阵和批次账扫描

| 范围 | 已实现 | 未实现 | 不涉及 | 合计 |
| --- | ---: | ---: | ---: | ---: |
| G-CAND | 402 | 128 | 6 | 536 |
| SUP／REQ | 18 | 1 | 0 | 19 |
| 合计 | 420 | 129 | 6 | 555 |

用 Python CSV 严格模式逐记录对照原件前六列与顺序、唯一编号、验收字段和三态取值，并对照 `ledger/SCHEDULE.md` §6 校验 19 条后发归属。核验 1,121 处源码坐标与 1,163 处测试引用，使用 Babel AST 检查 257 个测试文件的 832 个唯一引用，缺路径、越界及失效测试注册均为 0。对账报告中 135 条「未实现／不涉及」明细的编号及状态与矩阵完全一致。

逐行比较 13 批 `fill.json` 和 `rule-table.md` 的归属、编号、`loc`、`plan`、`ev`、`status`，得到 `BATCH_LEDGER_ROWS=1120 BATCH_DIFF=0`。九条本轮核对行的状态、依赖和测试坐标检查输出 `SCOPED_ROWS=9 PASS`。另运行 `python -B D:/tmp/r275-stage2.py verify`，退出 0，六类检查均为 0。

## 独立门禁

| 命令或检查 | 本轮实测 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B03/B04/B05/B06`，逐批运行 | 各输出 `PASS BATCH-TABLE`，196／315／153／76 行，共 740 行，退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1867`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 个文件、536 条 G，退出 0 |
| `Get-ChildItem src,tests,tools -Recurse -File`，按钩子后缀与 `Length -gt 20000` 过滤 | `CODE_COUNT=0`，1,380 个受控文件，最大 19,957 B（`src/server/identity/repository.js`） |
| `node --test --test-concurrency=1 --test-reporter=tap tests/integration/waterfall/routes.test.js tests/unit/download/87-no-wallpaper-copy.test.js 'tests/unit/b12/835-*.test.mjs' 'tests/integration/b12/835-*.test.mjs' tests/unit/web/532-display-pref-contract.test.mjs` | 36 通过、0 失败、0 跳过，退出 0 |
| `git -c core.whitespace=cr-at-eol diff --check` | 退出 0 |


独立构建在临时目录运行 `node node_modules/vite/bin/vite.js build`，748 模块，退出 0。用 `node node_modules/@playwright/test/cli.js test --workers=1 --retries=0 --reporter=list` 指向临时配置、独立构建和临时数据库，复跑上述 9 例。机器安装的 Chrome 实测 7 通过、2 失败、退出 1，两个失败均为已登记的 F-03 定位证据缺口。9 张截图位于 `D:/tmp/r275-stage2-r3-d9a4777f0f8642fbae9d58c1cec7dcc8/fresh-screenshots`。本轮独立运行定向 Node 用例，完整 Node 套件采用同一源码候选的 r2 报告记录（2,632 项，2,631 通过、0 失败、1 跳过）。

## 结论

r2 两项阻断均关闭，无新增阻断。F-03 已按运行证据同步保留义务和跨批归属。F-05 的两条批次测试锚点已同步，独立运行通过。555 行矩阵扫描、四类校验器及代码体积检查通过。

STAGE2_AUDIT_R3: PASS
