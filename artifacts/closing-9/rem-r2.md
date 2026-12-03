# CLOSING-9 整改 r2

范围为 B04 seq 247、262，依据 `review-r2.md` 的 F-05。

## 逐项证据

| seq | 实现位置 | 可运行证据 |
| --- | --- | --- |
| 247 · F-05 / G-CAND-259 | `src/web/dashboard/PortMonitorPage.vue:28` 优先按读取状态呈现加载或失败提示。成功解析 HTTP 响应后进入 `ready`（第 100 行），此时 `other.length === 0` 才呈现紧凑空态（第 31 行）。第 103 行在尚无成功结果时记录失败，已载数据继续供页面展示。 | `tests/e2e/dashboard/port-monitor.spec.js:156` 挂起首读并核对加载文案及空态元素为 0，放行 HTTP 200 `other: []` 后核对空态原文和端口卡为 0。第 181 行在新文档首读注入 HTTP 503，核对「端口监控数据读取失败」可见，空态元素和端口卡均为 0。 |
| 262 · R-26 | `src/web/dashboard/PortMonitorPage.vue:34` 渲染成功读出的其他来源卡片。 | `tests/e2e/dashboard/port-monitor.spec.js:194` 经真实服务核对 D 7907 与 Y 8377 双卡、来源标识和空态元素为 0。`262-source-ports-and-gallery-import.spec.js` 复验先前交付。 |

seq 247 的成功空态用例恢复了 B04 账目引用的原测试名及验收矩阵引用的第 156 行。

[选择] 加载与失败沿用空态的紧凑文字样式，并通过 `role="status"` 发布状态。相较于两个独立区块，共用一条提示行可保持分组布局。

## 门禁实跑

- 红态保留产品旧实现，由系统 Chrome 运行新增两例，**2 failed**。挂起时空态元素实际为 1，HTTP 503 后找不到读取失败提示。[红态日志](D:/tmp/r275-closing9-rem2-6ccd97b5/red.stdout)
- `node node_modules/vite/bin/vite.js build --emptyOutDir` 在隔离副本独立构建成功，754 个模块，18.54 秒。构建输出含 Sass 弃用及 Vite 包体积提示。[绿态日志](D:/tmp/r275-closing9-rem2-6ccd97b5/green.stdout)
- `node node_modules/@playwright/test/cli.js test --config=playwright.closing9.config.js tests/e2e/dashboard/port-monitor.spec.js tests/e2e/dashboard/262-source-ports-and-gallery-import.spec.js --workers=1 --output=<临时目录> --reporter=list` 使用系统 Chrome 158.0.8127.89，**15 passed / 0 failed**。临时配置复用仓库的 Chrome 项目并接入独立本地测试服务，服务退出返回 HTTP 200。[挂起](<D:/tmp/r275-closing9-rem2-6ccd97b5/green/screens/port-monitor/08-247-其他来源分组：无逐口数据时一行紧凑空态，不生成虚假端口卡-pending.png>) · [成功空态](<D:/tmp/r275-closing9-rem2-6ccd97b5/green/screens/port-monitor/09-247-其他来源分组：无逐口数据时一行紧凑空态，不生成虚假端口卡.png>) · [首读 503](D:/tmp/r275-closing9-rem2-6ccd97b5/green/screens/port-monitor/10-247-G-CAND-259-首读-HTTP-503-显示读取失败.png) · [真实服务双卡](D:/tmp/r275-closing9-rem2-6ccd97b5/green/screens/port-monitor/11-262-R-26-端口监控同步显示-D-7907-与-Y-8377.png)
- `node --test --test-concurrency=1` 在隔离副本退出码 0，**2,654 例 / 2,653 通过 / 0 失败 / 1 跳过**，耗时 457.33 秒。跳过项为既有的 r5 B1「监听不过」环境条件用例。[全仓日志](D:/tmp/r275-closing9-rem2-6ccd97b5/full.stdout)
- 四条校验器退出码均为 0。
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-table.mjs B04` → `PASS BATCH-TABLE B04`
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1874`
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`（536 G 行）。
- 按 pre-commit 代码后缀扫描 `src`、`tests` 得 `CODE_COUNT=0`。本轮两个代码文件分别为 5,495 B、12,113 B。
- `node tools/export-contract.mjs --seqs 247,262 --out <临时目录>/contract.json` 返回 `modules=463 seq=273/2 missing=1 state=22`。工具从文件名前缀索引 seq，未索引 `port-monitor.spec.js` 内的 247 用例。该用例按派单保留在现有规格及账目锚点处，第 156、181 行均有 Chrome 实跑证据。

## 五项自查

1. 功能完整。测试分别检查首读挂起、首读 503、HTTP 200 空列表，以及真实服务非空列表。
2. 模块化。读取状态由端口监控页实例持有，已有卡片接口保持原调用面，测试由浏览器操作公开页面和 HTTP 接口。改动未引入跨模块私有依赖、继承或模块级可变状态。
3. 权威实现。既有 `load()` 处理端口响应，模板按读取状态和同一份 `other` 列表渲染。
4. 公开面和校验。读取状态、列表和现有 HTTP 成功判断均由本页消费。失败处理继续保留已载数据，空态分支覆盖 HTTP 成功空列表输入。
5. 修改空间。用一个状态字段表达读取结果，三种消息共用一个文字样式，空态文案继续引用 `OTHER_EMPTY`。

整改文件保留在工作树，未提交 Git。
