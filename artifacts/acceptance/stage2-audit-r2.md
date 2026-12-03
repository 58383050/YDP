# Stage-2 终局独立审核 r2

## 范围与候选

复核 `stage2-audit-r1.md` 的 F-01 至 F-05、本轮对账改动及直接消费方。源码基线为 `bc21cafeabb8a2169df9bcd24ad29b8035d6392b`。开始复核时 `src`、`tests`、`tools`、`ledger`、`_intake` 和 `sources` 无工作副本差异。

| 审核输入 | SHA-256 |
| --- | --- |
| r1 报告 | `4576530b55b203e37da13354a3e898bbecd2de1e5f0d16782b1742bcf9976893` |
| 终局矩阵 | `6a616fe6c0302328a4d0a7a9431f4ec87ece727f78a7fdaed8219f09092eec6a` |
| 对账报告 | `6c3c310c838af70a3ea568e8519a7fa0990ca8814a6719584ccee88f33776e26` |
| B04 fill.json | `fdcf87a97ee5ee7b96604afb0df332f9e11b369f2ba7b2a22f8fc7f383b429ae` |
| B04 rule-table.md | `178826ee2d37f09f2c180b8cdbec351d059b45ed6871a4fd378a2f96d3b1ad2e` |
| B05 fill.json | `e29afecf5f31d6fe74389e7b0a1ebbef47b02f4041e0a73c6c2361e394ce595e` |
| B05 rule-table.md | `08eedfc762ff72fd1411f080369e2dcd95525063748d4faf0572450d9fe69546` |
| B10 fill.json | `680353137359d19f65fab27387574dbb39fa9610f869c055daf2ea562f9f659e` |
| B10 rule-table.md | `77a10df59b78b465abcd1d9767e7032c91056dd9e2288b61dc41a3c212aa257c` |

## r1 阻断复核

### F-01　关闭本轮判定问题，整体验收差异继续开放

矩阵第 254 行和对账报告第 220 行现将 G-CAND-266 记为「未实现」。原件 `G_CURRENT_EFFECTIVE_CLEAN.json:1616` 要求整体验收逐项核查，`artifacts/B04/evidence/open-deferred.md:37-45` 仍为 `OPEN_DEFERRED`。B04 规则表第 80 行的「已实现」及其证据明确仅覆盖第一段延期登记。终局矩阵保留完整义务的证据缺口。

### F-02　关闭

矩阵第 436 行与 B04 规则表第 262 行现均从「抓取成果」页取证。`results-kpi.spec.js:20` 断言三卡次序、等宽和零间距，第 40 行断言客户端按服务端顺序渲染。`counters-settlement.test.js:273`、`:290` 对独立整批结算和不可核实数据保持 `null` 的断言均通过。生产链为 `src/server/crawl/results.js:140` → `src/web/dashboard/ResultsPage.vue:18` → `src/web/dashboard/BatchKpiCards.vue:53`，与 `TaskRoundSummary.vue:50` 共用 `labels.js:254` 的 `KPI_LABELS`。补跑 Chrome 经真实成果页实读三卡名称及单位，得到「新收录图片页／页」「完整收录作品／个」「部分收录作品／个」。现有用例核对首页卡位和未知状态，统计数据由服务端集成用例验证。

补充探针将三项计数置为 `null/0/null`，三卡仍在，实读 `未知/待核实`、`0 个`、`未知/待核实`。在成果区滚动后 `scrollTop=331`，总览随内容上移。

### F-03　未关闭，保留义务在批次账仍判已实现

`REVIEW.md` §1.1。矩阵六行及 B05 seq 24、696 已改为「未实现」，相应缺口在对账报告逐行登记。同一条 GM-114 正向保留义务仍被以下现行批次行判为「已实现」。两份批次载体逐列一致，问题出在义务切分及运行证据。

| 规则 | 终局矩阵行 | 批次账行 | 剩余证据问题 |
| --- | ---: | --- | --- |
| G-CAND-41 | 37 | `artifacts/B05/rule-table.md:27`，seq 36 | 引用失败的多页 p1 定位用例，并声称定位链实测 |
| G-CAND-43 | 39 | `artifacts/B05/rule-table.md:28`，seq 38 | 无路径复制用例通过，保留定位沿用失败的 seq 24 |
| G-CAND-62 | 58 | `artifacts/B05/rule-table.md:35`，seq 57 | 引用预览及禁止复制用例，保留定位链仍缺运行证据 |
| G-CAND-50 | 46 | `artifacts/B03/rule-table.md:17`，seq 45 | 侧栏负向断言及带版本关联的服务端用例，完整定位证据仍缺 |
| G-CAND-93 | 88 | `artifacts/B06/rule-table.md:23`，seq 87 | 壁纸复制负向单测只覆盖禁令，保留定位链无对应证据 |

复现使用 Playwright 单 worker 的 `38 无路径复制`、`24 卡片定位动作`、`24 多页卡片定位`。前一例通过，后两例等待 `spawnCalls.length === 1` 均实际为 0，断言位于 `tests/e2e/waterfall/waterfall.spec.js:209` 与 `tests/e2e/waterfall/paging.spec.js:152`。另以 `node --input-type=module -` 调用当前 `startWaterfallEnv()`、`seedWaterfall(env)`，向实际 `POST /api/waterfall/reveal` 发送 `{workId: workIds[0], pageKey: null}`。原种子返回 `404 local_file_not_found`、`spawnCalls=0`。用 `env.seed.localFile` 对同一本地文件补 `versionId: env.seed.versionIdOf(workId)` 后，返回 `200 ok=true`、`spawnCalls=1`。对应路径为 `tests/e2e/fixtures/waterfall-env.js:251` → `src/server/waterfall/routes.js:76-84` → `src/server/waterfall/repository.js:148`。

带版本关联时真实路由与 Explorer 调用参数已有证据，当前复跑的浏览器夹具仍缺对应数据关联。批次账须按完整义务更新证据与状态。`ledger/BATCH_PLAN.md` §6.1 允许保留义务引用承载批证据，引用未闭合时须据实登记。B03 seq 45 与 B06 seq 87 当前均无指向 B05 seq 696 的未收口登记。

### F-04　关闭

矩阵第 533 行和对账报告第 264 行将 G-CAND-553 记为「未实现」。B10 seq 532 的 `fill.json` 与 `rule-table.md` 一致，状态为「待依赖」，`depends` 为 `B06`、`B12`。`src/web/shell/SettingsDrawer.vue:37` 只呈现待封面样本变体供货的提示。`tests/e2e/settings/532-display-prefs.spec.js:42-44` 对提示及零个输入／按钮有明确断言。独立执行 `node --test --test-reporter=tap tests/unit/web/532-display-pref-contract.test.mjs` 得 `2 pass / 0 fail`，退出 0。六键存取和五项现役偏好的 SQLite 读写集成用例也通过。

### F-05　矩阵判定已关闭，B04 同项运行锚点仍失效

矩阵第 454、456 行现均引用 `tests/e2e/dashboard/results-kpi.spec.js:224`，对账报告第 127 行说明重判。Chrome 独立复跑该用例及共享外框、辅助行相关断言通过。追加探针使用同一候选构建，四组结果均为零间距、共享外框四边 `1px`、辅助行位于框外且顶部无额外分隔线。

| 主题／宽度 | 两处分隔线 | 内线 RGB | 外框 RGB |
| --- | --- | --- | --- |
| 亮色／1280 px | 左 `[0,1,1]` px | 218/218/218 | 196/196/196 |
| 亮色／420 px | 上 `[0,1,1]` px | 218/218/218 | 196/196/196 |
| 暗色／1280 px | 左 `[0,1,1]` px | 54/54/54 | 74/74/74 |
| 暗色／420 px | 上 `[0,1,1]` px | 54/54/54 | 74/74/74 |

批次证据残留归 `REVIEW.md` §1.1。`artifacts/B04/fill.json:1908`、`:1922` 对应的 seq 453、455 与 `artifacts/B04/rule-table.md:280`、`:282` 仍将本批测试证据锚在 `results-kpi.spec.js:177`。以 `rg -n '452/453/454/455|窗口时长不得被拉长' tests/e2e/dashboard/results-kpi.spec.js` 可复现，`177` 实际是高亮窗口时长断言，边框用例注册在 `224`。这两行与本轮重判的是同一义务段，须同步当前可执行坐标。

## 矩阵与批次账扫描

| 范围 | 已实现 | 未实现 | 不涉及 | 合计 |
| --- | ---: | ---: | ---: | ---: |
| G-CAND | 402 | 128 | 6 | 536 |
| SUP／REQ | 18 | 1 | 0 | 19 |
| 合计 | 420 | 129 | 6 | 555 |

通过 Python CSV 严格模式检查原件前六列、记录顺序、唯一 ID 和三态字段。19 条后发归属与 `ledger/SCHEDULE.md` §6 一致，135 条「未实现／不涉及」明细与对账报告逐 ID、逐状态一致。扫描 1,121 处 `src/` 实现引用及 1,163 处 `tests/` 证据引用，用 Babel AST 查 257 个测试文件、832 个唯一测试坐标。空字段、缺路径、越界行号和失效测试注册均为 0。另运行 `python -B D:/tmp/r275-stage2.py verify`，退出 0，六类检查均为 0。

按 `BATCH_PLAN.json` 与 `rules.jsonl` 核对 13 批 1120 条 seq 的 ID、归属及 `loc/plan/ev/status` 双载体一致性，实测 `BATCH_LEDGER_ROWS=1120 BATCH_DIFF=0`。F-03 与 F-05 的问题由运行结果和现行源码坐标对照发现。

## 独立运行门禁

| 命令或检查 | 独立结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 2,632 项，2,631 通过，0 失败，1 跳过，退出 0，耗时 436.6 秒 |
| `node --test --test-reporter=tap tests/unit/web/532-display-pref-contract.test.mjs` | 2 通过，0 失败，退出 0 |
| `node --test --test-reporter=tap tests/integration/crawl/counters-settlement.test.js tests/integration/waterfall/routes.test.js tests/integration/settings/532-display-prefs.test.mjs` | 14 通过，0 失败，退出 0 |
| `node --test --test-concurrency=1 tests/integration/crawl/results-routes.test.js` | 8 通过，0 失败，退出 0 |
| `node --test --test-concurrency=1 'tests/unit/b12/835-*.test.mjs' 'tests/integration/b12/835-*.test.mjs'` | 31 通过，0 失败，退出 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs Bxx` | B00 至 B12 全部 `PASS BATCH-TABLE`，退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1867`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 个文件、536 条 G，退出 0 |
| `Get-ChildItem src,tests,tools -Recurse -File` 按钩子后缀和 `Length -gt 20000` 过滤 | `CODE_COUNT=0`，1,380 个受控文件，最大 19,957 B。全后缀超限的两份为 JSON 数据字典 |
| `node node_modules/vite/bin/vite.js build --outDir <临时目录>` | 退出 0，输出 3 个构建文件。工作区 `dist/web` 的对应字节有差异，本轮 Chrome 使用独立构建 |
| `node node_modules/@playwright/test/cli.js test --workers=1 --retries=0 --reporter=list` 定向运行 | Chrome 10 通过、2 失败，退出 1。两例失败均为 F-03 定位 |
| `git -c core.whitespace=cr-at-eol diff --check` | 退出 0，按现有 CSV 的 CRLF 口径检查 |

Chrome 以临时真实组合根、临时数据库和图库启动，成果页复用项目既有确定性响应夹具。定向运行选取 `results-kpi.spec.js`、`waterfall.spec.js`、`paging.spec.js` 中的 F-02／F-03／F-05 用例。12 张截图位于 `D:/tmp/r275-stage2-r2-web-ced82c4a89c24c0f83edc777bb118427/confirmed-screenshots`。浏览器取证覆盖本轮相关场景。

## 结论

F-01、F-02、F-04 的判定问题已关闭。F-03 的五条保留义务仍有批次账与矩阵的证据冲突。F-05 的矩阵已有当前通过证据，B04 seq 453、455 仍引用另一用例的断言行。两处均属 `REVIEW.md` §1.1。全仓 Node、555 行结构扫描、13 批双载体生成一致性、四类校验器及代码体积门禁均通过。

STAGE2_AUDIT_R2: FAIL
