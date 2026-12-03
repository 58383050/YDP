# CLOSING-9 独立审核 r3

审核范围为 `review-r2.md` 的 F-05、`rem-r2.md` 的整改差异及其直接消费方，涉及 B04 seq 247、262。候选为 HEAD `d11abac6f6a90ff2f25c98a281ed0539c04c0c5e` 上的当前工作树，含未提交改动。审核运行副本与工作树的 1,621 个文件逐项 SHA-256 一致，清单指纹为 `8fa95d212aa98438f7a8e8a8e4c3b2756e5c1bcdadc6e9d69fd6f2ee8dd60496`。[指纹脚本](D:/tmp/r275-closing9-r3-23b55ae3985a/fingerprint.py)

## F-05 闭合

G-CAND-259 的 PT29=B 依据为 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:1580`。R-26 依据为 `artifacts/B12/rulings.md:367`。系统 Chrome 对四种输入的实测如下。

| 场景 | 实测结果 | 用例及实现 |
| --- | --- | --- |
| 首次 GET 挂起 | 显示「正在读取端口监控数据」，空态元素为 0。 | `tests/e2e/dashboard/port-monitor.spec.js:156`，`src/web/dashboard/PortMonitorPage.vue:28`、`:63`。[截图](<D:/tmp/r275-closing9-r3-23b55ae3985a/screens/port-monitor/08-247-其他来源分组：无逐口数据时一行紧凑空态，不生成虚假端口卡-pending.png>) |
| 首次 GET 返回 HTTP 503 | 显示「端口监控数据读取失败」，空态元素与端口卡均为 0。 | `tests/e2e/dashboard/port-monitor.spec.js:181`，`src/web/dashboard/PortMonitorPage.vue:93`、`:103`。[截图](D:/tmp/r275-closing9-r3-23b55ae3985a/screens/port-monitor/10-247-G-CAND-259-首读-HTTP-503-显示读取失败.png) |
| 夹具返回 HTTP 200、`other: []` | 紧凑空态显示「其他来源：暂无可监控端口」，读取提示和端口卡均为 0。 | `tests/e2e/dashboard/port-monitor.spec.js:156`，`src/web/dashboard/PortMonitorPage.vue:31`、`:100`。[截图](<D:/tmp/r275-closing9-r3-23b55ae3985a/screens/port-monitor/09-247-其他来源分组：无逐口数据时一行紧凑空态，不生成虚假端口卡.png>) |
| 真实本地服务返回 HTTP 200 | D 7907 与 Y 8377 同时显示，状态均为「当前未知」，空态元素为 0。独立读取接口，两口的 `events` 均为 `[]`。 | `tests/e2e/dashboard/port-monitor.spec.js:194`、`tests/e2e/dashboard/262-source-ports-and-gallery-import.spec.js:22`，`src/server/crawl/port-observer.js:246`、`:277`。[截图](D:/tmp/r275-closing9-r3-23b55ae3985a/screens/port-monitor/11-262-R-26-端口监控同步显示-D-7907-与-Y-8377.png) |

`artifacts/acceptance/G_需求到新实现_验收矩阵.csv:248` 再次指到 `port-monitor.spec.js:156` 的 seq 247 用例。该用例名同时与 `artifacts/B04/fill.json:469`、`artifacts/B04/rule-table.md:74` 对齐。R-26 由独立的双卡用例覆盖。seq 262 原规则 G-CAND-276 的任务来源进度投影由 `tests/integration/crawl/task-routes.test.js:133` 定向实跑覆盖。

## 独立验证

构建、服务、测试输出和截图使用隔离临时目录。临时 Playwright 配置复用仓库的 `channel: 'chrome'`，连接以空白数据目录启动的本轮本地服务。系统 Chrome 版本为 `158.0.8127.89`。测试结束后，服务退出接口返回 `200 {"ok":true}`。[运行脚本](D:/tmp/r275-closing9-r3-23b55ae3985a/browser-audit.mjs)

| 验证 | 实际输出 |
| --- | --- |
| `node node_modules/vite/bin/vite.js build --emptyOutDir` | 退出 0，754 个模块，15.44 秒。Sass 弃用与 Vite 包体积提示未影响构建。[标准输出](D:/tmp/r275-closing9-r3-23b55ae3985a/browser.stdout) · [标准错误](D:/tmp/r275-closing9-r3-23b55ae3985a/browser.stderr) |
| `node node_modules/@playwright/test/cli.js test --config=playwright.audit.config.js tests/e2e/dashboard/port-monitor.spec.js tests/e2e/dashboard/262-source-ports-and-gallery-import.spec.js --workers=1 --output=<临时目录>/playwright-results --reporter=list` | 退出 0，15 通过、0 失败，16.2 秒。[实跑日志](D:/tmp/r275-closing9-r3-23b55ae3985a/browser.stdout) |
| `node --test --test-concurrency=1 --test-name-pattern '133/244/249/262' tests/integration/crawl/task-routes.test.js` | 退出 0，1 通过、0 失败。[日志](D:/tmp/r275-closing9-r3-23b55ae3985a/task-route.log) |
| `Get-ChildItem src,tests -Recurse -File`，按提交钩子的代码后缀筛查 `Length -gt 20000` | 1,384 个代码文件，`CODE_COUNT=0`。页面 5,495 B，端口监控 spec 12,113 B，`main.js` 19,772 B。 |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7`。[日志](D:/tmp/r275-closing9-r3-23b55ae3985a/verify-batch-plan.log) |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。[日志](D:/tmp/r275-closing9-r3-23b55ae3985a/verify-schedule.log) |
| `node tools/verify-batch-table.mjs B04` | 退出 0，`PASS BATCH-TABLE B04`。[日志](D:/tmp/r275-closing9-r3-23b55ae3985a/verify-batch-table.log) |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=1874`。[日志](D:/tmp/r275-closing9-r3-23b55ae3985a/verify-readers.log) |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`，536 G 行。[日志](D:/tmp/r275-closing9-r3-23b55ae3985a/verify-package.log) |

## 五项判据与结论

1. **功能完整。** F-05 涉及的首读挂起、失败和成功空态均有 Chrome 实测，原验收锚点有效，R-26 双卡在真实本地服务通过。
2. **模块化。** `DashboardPage.vue:19` 装配端口监控页。页面实例持有读取状态并消费现有 HTTP 响应、卡片属性与 store 导出函数。核查本轮差异与直接消费方，深引用、跨层内部字段写入、继承与模块级可变状态新增均为 0，文件体积门禁通过。
3. **禁止补丁套补丁。** 首读、可见性恢复和抓取更新共用 `PortMonitorPage.vue:90` 的 `load()`。同一模板消费该方法写入的状态和列表。
4. **禁止无对象判定与校验。** 读取状态三值均由真实组件读取路径产生。空列表守卫消费 HTTP 成功响应，夹具验证其分支，真实服务验证 R-26 固定端口可用时的卡片分支。
5. **修改空间。** 读取状态集中在页面实例，三种消息共用紧凑样式，空态文案仍来自 `labels.js:103` 的 `OTHER_EMPTY`。

F-05 闭合，本轮新增阻断 0 项。

CLOSING9_AUDIT_R3: PASS
